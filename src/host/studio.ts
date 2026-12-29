import { createHash, randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Readable } from 'node:stream';
import type {
  ActionRequest,
  ActionResponse,
  CreationArtifact,
  CreationAttachment,
  CreationRecord,
  Conversation,
  ExecutionCatalog,
  ExecutionRuntimeId,
  RoleProfile,
  RuntimeCatalog,
  RuntimeConversationConfig,
  Skill,
  SkillFile,
  StudioData,
  TaskBrief,
  TextModelSelection,
  TokenUsage,
} from '../shared/types';
import { AgentSessionError, type AgentSessionBridge } from './agent-session';
import { isImageMediaType, type AttachmentBridge } from './attachments';
import { unavailableExecutionCatalog, type ExecutionBridge } from './execution';
import type { LlmBridge } from './llm';
import {
  builtinAgentHarnessRole,
  createSeedData,
  RETIRED_BUILTIN_SKILL_IDS,
  RETIRED_BUILTIN_SKILL_SLUGS,
} from './seed';
import { builtinGenerationSkills } from './generation-skills';
import { builtinXhsDeepReadSkill } from './xhs-deep-read';
import { builtinXhsPublishGuardSkill } from './xhs-publish-guard';
import {
  prepareSkillFolder,
  prepareUploadedSkillFolder,
  renderSkillFolderForPrompt,
  skillFilesEqual,
  SkillFolderError,
} from './skill-folder';
import {
  DSH_ENVIRONMENT_ID,
  MAX_ATTACHMENT_BYTES, MAX_CREATION_ATTACHMENTS, MAX_JSON_ATTACHMENT_BYTES,
} from '../shared/constants';
import { readUpload, saveUploadStream, type StoredUpload } from './uploads';
import { StudioDatabase } from './db/studio-db';
import { studioDataSchema } from '../shared/schemas';
import { actionPayloadSchemas } from '../shared/action-schemas';
import {
  buildBotExecutionPrompt,
} from './session-prompt';
import {
  collectCreationArtifacts,
  resolveDeclaredArtifacts,
  resolveListedArtifact,
  writeArtifactManifest,
} from './artifacts';

export type IdFactory = (prefix: string) => string;

export type ArtifactFileInfo = { artifact: CreationArtifact; absolutePath: string };

/** Remote policy and immutable-file publishing; absent hooks preserve local behavior. */
export interface StudioRuntimeHooks {
  /** Opt-in extensions used only by independently coordinated runtimes. */
  allowPresetSelection?: boolean;
  allowExplicitConversationIds?: boolean;
  assertAction?(data: StudioData, type: string, payload: Record<string, unknown>): void;
  /** Return only a validated durable receipt; undefined means a new operation. */
  replay?(data: StudioData, type: string, payload: Record<string, unknown>): { result: unknown } | undefined;
  isAbandoned?(creationId: string): boolean;
  writeBriefFile?(creationId: string, title: string, content: string): Promise<string>;
  writeArtifactManifest?(sessionDir: string, paths: string[], now: string): Promise<void>;
  collectArtifacts?(sessionDir: string): Promise<CreationArtifact[] | undefined>;
  artifactFileInfo?(data: StudioData, creationId: string, path: string): Promise<ArtifactFileInfo>;
  commit?(sqlite: Database.Database, next: StudioData, result: unknown, type: string, payload: Record<string, unknown>): void;
}

export interface StudioDispatchOptions {
  commit?: (sqlite: Database.Database, next: StudioData, result: unknown) => void;
}

/** Digest of the saved brief, including its submission version (not the edited execution payload). */
export function briefDigest(brief: TaskBrief): string {
  return createHash('sha256').update(JSON.stringify([brief.title, brief.content, brief.submittedAt])).digest('hex');
}

export interface StudioEngineOptions {
  rootDir: string;
  /** Injectable clock for deterministic tests and reproducible audits. */
  now?: () => number;
  makeId?: IdFactory;
  /** Bridge to DSH's model directory. Absent means the model picker is unavailable. */
  llm?: LlmBridge | null;
  /** Real DSH Agent Sessions: Skill A/B runner and native creation / authoring launcher. */
  agentSessions?: AgentSessionBridge | null;
  /** Optional bridge to the host's Agent preset directory. */
  execution?: ExecutionBridge | null;
  /** Optional session-level runtime catalog (remote Codex / Claude Code ACP). */
  runtimeCatalog?: (() => Promise<RuntimeCatalog>) | null;
  /** DSH native durable attachment service; absent disables uploads. */
  attachments?: AttachmentBridge | null;
  runtime?: StudioRuntimeHooks;
}

export class StudioError extends Error {
  readonly code: string;

  constructor(message: string, code = 'STUDIO_ERROR') {
    super(message);
    this.name = 'StudioError';
    this.code = code;
  }
}

const clone = <T>(value: T): T => structuredClone(value);
const defaultMakeId: IdFactory = prefix => `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
const SKILL_COLORS = ['#3B82F6', '#7C5CFF', '#F25F7A', '#D97706', '#0EA5A4', '#8B5CF6'];
const MAX_CREATIONS = 100;

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function asText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function clip(value: string, max: number): string {
  return value.length > max ? value.slice(0, max).trim() : value;
}

function requiredText(value: unknown, label: string): string {
  const text = asText(value).trim();
  if (!text) throw new StudioError(`${label}不能为空。`, 'VALIDATION_ERROR');
  return text;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string').map(item => item.trim()).filter(Boolean);
}

function recordShape(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function parseRoleModel(value: unknown): TextModelSelection | null {
  if (value === null || value === undefined) return null;
  const item = recordShape(value);
  if (!item) throw new StudioError('Bot 模型配置格式不正确。', 'VALIDATION_ERROR');
  const provider = clip(requiredText(item.provider, '模型服务'), 120);
  const model = clip(requiredText(item.model, '模型'), 200);
  const label = clip(asText(item.label).trim() || model, 100);
  if (item.reasoningEffort !== undefined && item.reasoningEffort !== null && typeof item.reasoningEffort !== 'string') {
    throw new StudioError('推理等级格式不正确。', 'VALIDATION_ERROR');
  }
  const reasoningEffort = asText(item.reasoningEffort).trim();
  if (reasoningEffort.length > 80) throw new StudioError('推理等级格式不正确。', 'VALIDATION_ERROR');
  if (!reasoningEffort) return { provider, model, label };
  const reasoningLabel = clip(asText(item.reasoningLabel).trim(), 100) || reasoningEffort;
  return { provider, model, label, reasoningEffort, reasoningLabel };
}

function parseJsonObject(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        // Reported below with one consistent message.
      }
    }
    throw new StudioError('评审结果不是合法的 JSON。', 'MODEL_OUTPUT_INVALID');
  }
}

function totalUsage(usages: Array<TokenUsage | undefined>): TokenUsage | undefined {
  const present = usages.filter((usage): usage is TokenUsage => Boolean(usage));
  if (!present.length) return undefined;
  return present.reduce<TokenUsage>((sum, usage) => ({
    inputTokens: sum.inputTokens + Number(usage.inputTokens ?? 0),
    outputTokens: sum.outputTokens + Number(usage.outputTokens ?? 0),
    totalTokens: (sum.totalTokens ?? 0) + Number(usage.totalTokens ?? (usage.inputTokens + usage.outputTokens)),
  }), { inputTokens: 0, outputTokens: 0, totalTokens: 0 });
}

export class StudioEngine {
  readonly rootDir: string;
  private readonly clock: () => number;
  private readonly makeId: IdFactory;
  private readonly llm: LlmBridge | null;
  private readonly agentSessions: AgentSessionBridge | null;
  private readonly execution: ExecutionBridge | null;
  private readonly runtimeCatalogProvider: (() => Promise<RuntimeCatalog>) | null;
  private readonly attachmentStore: AttachmentBridge | null;
  private readonly runtime: StudioRuntimeHooks;
  private database: StudioDatabase | null = null;
  private data: StudioData | null = null;
  private initPromise: Promise<void> | null = null;
  private pending: Promise<unknown> = Promise.resolve();
  private closed = false;

  constructor(options: StudioEngineOptions) {
    this.rootDir = options.rootDir;
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? defaultMakeId;
    this.llm = options.llm ?? null;
    this.agentSessions = options.agentSessions ?? null;
    this.execution = options.execution ?? null;
    this.runtimeCatalogProvider = options.runtimeCatalog ?? null;
    this.attachmentStore = options.attachments ?? null;
    this.runtime = options.runtime ?? {};
  }

  private now(): string {
    return new Date(this.clock()).toISOString();
  }

  private assertOpen(): void {
    if (this.closed) throw new StudioError('本地工作区已关闭，请重新启用雕龙阁。', 'INVALID_STATE');
  }

  async init(): Promise<void> {
    this.assertOpen();
    if (this.data) return;
    if (!this.initPromise) this.initPromise = this.load();
    await this.initPromise;
  }

  private async load(): Promise<void> {
    let database: StudioDatabase;
    try {
      database = new StudioDatabase(this.rootDir);
    } catch (error) {
      throw new StudioError(`无法打开本地数据库：${(error as Error).message}`, 'CORRUPT_STATE');
    }
    this.database = database;
    try {
      if (database.fresh) {
        const seeded = createSeedData(this.now(), this.makeId);
        database.write(seeded);
        this.data = seeded;
        return;
      }
      let stored: StudioData;
      try {
        stored = database.read();
      } catch (error) {
        throw new StudioError(`本地数据库结构无效：${(error as Error).message}`, 'CORRUPT_STATE');
      }
      try {
        const changedRemoved = this.removeRetiredSkills(stored);
        const changedGeneration = this.ensureGenerationSkills(stored);
        const changedXhs = this.ensureXhsPublishGuardSkill(stored);
        const changedDeepRead = this.ensureXhsDeepReadSkill(stored);
        const changedHarness = this.ensureAgentHarnessRole(stored);
        if (changedRemoved || changedGeneration || changedXhs || changedDeepRead || changedHarness) await this.persist(stored);
      } catch (error) {
        throw new StudioError(`本地数据库无法保存：${(error as Error).message}`, 'IO_ERROR');
      }
      this.data = stored;
    } catch (error) {
      this.database = null;
      database.close();
      throw error;
    }
  }

  private async persist(data: StudioData, commit?: (sqlite: Database.Database) => void): Promise<void> {
    if (!this.database) throw new StudioError('本地数据库尚未初始化。', 'INVALID_STATE');
    this.database.write(data, commit);
  }

  /** The same SQLite handle used by business writes; no local schema migration. */
  async controlDatabase(): Promise<Database.Database> {
    this.assertOpen();
    await this.init();
    this.assertOpen();
    return this.database!.sqlite;
  }

  private collectArtifacts(sessionDir: string): Promise<CreationArtifact[] | undefined> {
    return this.runtime.collectArtifacts ? this.runtime.collectArtifacts(sessionDir) : collectCreationArtifacts(sessionDir);
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.pending.then(task, task);
    this.pending = run.then(() => undefined, () => undefined);
    return run;
  }

  private async executionCatalog(): Promise<ExecutionCatalog> {
    if (!this.execution) return unavailableExecutionCatalog();
    try {
      return await this.execution.catalog();
    } catch (error) {
      return unavailableExecutionCatalog(`执行环境目录读取失败：${(error as Error).message}`);
    }
  }

  private async view(data: StudioData): Promise<StudioData> {
    const artifacts: Record<string, CreationArtifact[]> = {};
    for (const creation of data.creations) {
      const conversation = data.conversations.find(item => item.id === creation.conversationId);
      if (!conversation || !conversation.sessionId || conversation.archivedAt || !creation.executedAt || !creation.completedAt || this.runtime.isAbandoned?.(creation.id)) continue;
      const listed = await this.collectArtifacts(this.sessionDirectory(conversation.sessionId));
      if (listed !== undefined) artifacts[creation.id] = listed;
    }
    const view: StudioData = {
      ...clone(data),
      executionCatalog: await this.executionCatalog(),
      ...(this.runtimeCatalogProvider ? { runtimeCatalog: await this.runtimeCatalogProvider().catch(() => undefined) } : {}),
    };
    // The persisted tray can hold pending attachments from several
    // conversations; each snapshot exposes only the active conversation's tray.
    view.pendingAttachments = view.pendingAttachments.filter(
      attachment => (attachment.conversationId ?? null) === (view.activeConversationId ?? null),
    );
    if (Object.keys(artifacts).length) view.artifacts = artifacts;
    return view;
  }

  async snapshot(conversationId?: string): Promise<StudioData> {
    this.assertOpen();
    await this.init();
    this.assertOpen();
    await this.pending;
    this.assertOpen();
    const data = clone(this.data as StudioData);
    if (conversationId !== undefined) {
      this.requireConversation(data, conversationId);
      data.activeConversationId = conversationId;
    }
    return this.view(data);
  }

  private sessionDirectory(sessionId: string): string {
    return path.join(this.rootDir, 'sessions', sessionId);
  }

  /**
   * Resolve one allow-listed delivery file from the conversation workspace.
   * The HTTP layer streams the returned absolute path after re-validating it.
   */
  /** Stream a browser upload to a private temporary file; attachment.add consumes it by uploadId. */
  async saveUploadStream(stream: Readable): Promise<StoredUpload> {
    this.assertOpen();
    await this.init();
    this.assertOpen();
    await this.pending;
    try {
      return await saveUploadStream(this.rootDir, stream, MAX_ATTACHMENT_BYTES);
    } catch (error) {
      const code = typeof (error as { code?: unknown })?.code === 'string' ? (error as { code: string }).code : '';
      if (code === 'PAYLOAD_TOO_LARGE' || code === 'VALIDATION_ERROR' || code === 'NOT_FOUND') {
        throw new StudioError(errorMessage(error), code);
      }
      throw new StudioError('上传附件失败，请重试。', 'IO_ERROR');
    }
  }

  async artifactFileInfo(creationId: string, relativePath: string): Promise<{ artifact: CreationArtifact; absolutePath: string }> {
    this.assertOpen();
    await this.init();
    this.assertOpen();
    await this.pending;
    this.assertOpen();
    const creation = this.data?.creations.find(item => item.id === creationId);
    if (!creation) throw new StudioError('找不到这次创作，请刷新后重试。', 'NOT_FOUND');
    const conversation = this.data?.conversations.find(item => item.id === creation.conversationId);
    if (!conversation?.sessionId) throw new StudioError('这段对话还没有开始执行，没有可读取的交付文件。', 'INVALID_STATE');
    if (conversation.archivedAt || !creation.executedAt || !creation.completedAt || this.runtime.isAbandoned?.(creation.id)) {
      throw new StudioError('当前创作不允许读取交付文件。', 'INVALID_STATE');
    }
    try {
      if (this.runtime.artifactFileInfo) return await this.runtime.artifactFileInfo(clone(this.data!), creationId, relativePath);
      return await resolveListedArtifact(this.sessionDirectory(conversation.sessionId), relativePath);
    } catch (error) {
      const message = errorMessage(error);
      throw new StudioError(message, /不存在|找不到/.test(message) ? 'NOT_FOUND' : 'VALIDATION_ERROR');
    }
  }

  async dispatch(action: ActionRequest, options?: StudioDispatchOptions): Promise<ActionResponse & { viewUnavailable?: boolean }> {
    this.assertOpen();
    return this.enqueue(async () => {
      this.assertOpen();
      await this.init();
      this.assertOpen();
      const next = clone(this.data as StudioData);
      let result: unknown;
      try {
        const rawPayload = record(action.payload);
        const payloadSchema = actionPayloadSchemas[action.type];
        let payload = rawPayload;
        if (payloadSchema) {
          const parsed = payloadSchema.safeParse(rawPayload);
          if (!parsed.success) {
            throw new StudioError(`操作参数格式不正确：${parsed.error.issues[0]?.message ?? '未知字段'}`, 'VALIDATION_ERROR');
          }
          payload = parsed.data;
        }
        this.runtime.assertAction?.(clone(next), action.type, payload);
        const receipt = this.runtime.replay?.(clone(next), action.type, payload);
        if (receipt) return this.actionResponse(next, receipt.result);
        result = await this.applyAction(next, action.type, payload);
        this.assertOpen();
        await this.persist(next, sqlite => {
          this.runtime.assertAction?.(clone(next), action.type, payload);
          this.runtime.commit?.(sqlite, next, result, action.type, payload);
          options?.commit?.(sqlite, next, result);
        });
        this.data = next;
      } catch (error) {
        throw error;
      }
      return this.actionResponse(next, result);
    });
  }

  private async actionResponse(data: StudioData, result: unknown): Promise<ActionResponse & { viewUnavailable?: boolean }> {
    try {
      return { snapshot: await this.view(data), result: result === undefined ? null : result };
    } catch {
      // Durable receipt must not become a retryable action failure.
      const snapshot = clone(data);
      snapshot.pendingAttachments = snapshot.pendingAttachments.filter(item => (item.conversationId ?? null) === (snapshot.activeConversationId ?? null));
      return { snapshot, result: result === undefined ? null : result, viewUnavailable: true };
    }
  }

  private skill(data: StudioData, payload: Record<string, unknown>): Skill {
    const id = requiredText(payload.skillId ?? payload.id, 'Skill ID');
    const skill = data.skills.find(item => item.id === id);
    if (!skill) throw new StudioError('找不到这个 Skill，请刷新后重试。', 'NOT_FOUND');
    return skill;
  }

  private async applyAction(data: StudioData, type: string, payload: Record<string, unknown>): Promise<unknown> {
    // Independent-runtime extensions are deliberately not part of the local
    // action/schema registry; the ordinary switch below remains unchanged.
    if (type === 'conversation.preset.set' && this.runtime.allowPresetSelection) {
      return this.setConversationPreset(data, payload);
    }
    switch (type) {
      case 'role.save':
        return this.saveRole(data, payload);
      case 'role.delete':
        return this.deleteRole(data, payload);
      case 'skill.publish':
        return this.publishSkill(data, payload);
      case 'skill.rollback':
        return this.rollbackSkill(data, payload);
      case 'skill.delete':
        return this.deleteSkill(data, payload);
      case 'skill.agentSave':
        return this.agentSaveSkill(data, payload);
      case 'skill.upload':
        return this.uploadSkill(data, payload);
      case 'skill.compare':
        return this.compareSkill(data, payload);
      case 'skill.authoring.start':
        return this.startSkillAuthoring(data, payload);
      case 'model.catalog':
        return this.modelCatalog();
      case 'brief.submit':
        return this.submitBrief(data, payload);
      case 'creation.execute':
        return this.startExecution(data, payload);
      case 'attachment.add':
        return this.addAttachment(data, payload);
      case 'attachment.remove':
        return this.removeAttachment(data, payload);
      case 'attachment.clear':
        return this.clearAttachments(data, payload);
      case 'execution.complete':
        return this.completeExecution(data, payload);
      case 'conversation.create':
        return this.createConversationAction(data, payload);
      case 'conversation.select':
        return this.selectConversation(data, payload);
      case 'conversation.bot.set':
        return this.setConversationBot(data, payload);
      case 'conversation.model.set':
        return this.setConversationModel(data, payload);
      case 'conversation.runtime.set':
        return this.setConversationRuntime(data, payload);
      case 'conversation.chat':
        return this.chat(data, payload);
      case 'conversation.rename':
        return this.renameConversation(data, payload);
      case 'conversation.archive':
        return this.archiveConversation(data, payload);
      case 'conversation.restore':
        return this.restoreConversation(data, payload);
      case 'conversation.delete':
        return this.deleteConversation(data, payload);
      default:
        throw new StudioError(`未知操作：${type}`, 'UNKNOWN_ACTION');
    }
  }

  private async modelCatalog(): Promise<unknown> {
    if (!this.llm) return { available: false, providers: [], default: null, failures: [] };
    return this.llm.catalog();
  }

  private creationRecord(data: StudioData, payload: Record<string, unknown>): CreationRecord {
    const id = requiredText(payload.creationId, '创作 ID');
    const creation = data.creations.find(item => item.id === id);
    if (!creation) throw new StudioError('找不到这次创作，请刷新后重试。', 'NOT_FOUND');
    return creation;
  }

  private clearAttachments(data: StudioData, payload: Record<string, unknown>): unknown {
    const activeId = payload.conversationId !== undefined ? this.targetConversation(data, payload).id : data.activeConversationId;
    data.pendingAttachments = data.pendingAttachments.filter(
      attachment => Boolean(attachment.conversationId) && attachment.conversationId !== activeId,
    );
    return { cleared: true };
  }

  /**
   * Save one uploaded image or file durably through DSH's attachment store.
   * PNG / JPEG / WebP / GIF become native image blocks; every other file is a
   * verbatim file block whose read-only path the model can inspect on demand.
   */
  private async addAttachment(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    if (!this.attachmentStore) {
      throw new StudioError('DSH 附件服务当前不可用，无法添加上传附件。', 'ATTACHMENTS_UNAVAILABLE');
    }
    const name = clip(asText(payload.name).trim(), 240) || '未命名附件';
    const uploadId = asText(payload.uploadId).trim();
    let bytes: Uint8Array;
    if (uploadId) {
      try {
        bytes = await readUpload(this.rootDir, uploadId, MAX_ATTACHMENT_BYTES);
      } catch (error) {
        const code = typeof (error as { code?: unknown })?.code === 'string' ? (error as { code: string }).code : '';
        if (code === 'VALIDATION_ERROR' || code === 'NOT_FOUND' || code === 'PAYLOAD_TOO_LARGE') {
          throw new StudioError(errorMessage(error), code);
        }
        throw new StudioError('读取上传附件失败，请重试。', 'IO_ERROR');
      }
    } else {
      const encoded = asText(payload.data);
      if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) {
        throw new StudioError(`附件「${name}」的内容不是有效的上传数据。`, 'VALIDATION_ERROR');
      }
      const decoded = Buffer.from(encoded, 'base64');
      if (decoded.length > MAX_JSON_ATTACHMENT_BYTES) {
        throw new StudioError(`附件「${name}」超过旧版 JSON 上传上限（${MAX_JSON_ATTACHMENT_BYTES / (1024 * 1024)} MB），请使用流式上传。`, 'VALIDATION_ERROR');
      }
      bytes = new Uint8Array(decoded);
    }
    return this.addAttachmentBytes(data, payload, bytes);
  }

  private async addAttachmentBytes(data: StudioData, payload: Record<string, unknown>, bytes: Uint8Array): Promise<unknown> {
    const store = this.attachmentStore;
    if (!store) {
      throw new StudioError('DSH 附件服务当前不可用，无法添加上传附件。', 'ATTACHMENTS_UNAVAILABLE');
    }
    const name = clip(asText(payload.name).trim(), 240) || '未命名附件';
    const mediaType = (asText(payload.mediaType).trim().toLowerCase() || 'application/octet-stream').slice(0, 100);
    if (bytes.length > MAX_ATTACHMENT_BYTES) {
      throw new StudioError(`附件「${name}」超过单个 ${MAX_ATTACHMENT_BYTES / (1024 * 1024)} MB 上限。`, 'VALIDATION_ERROR');
    }
    const conversation = this.targetConversation(data, payload);
    const conversationId = conversation.id;
    const existingCount = data.pendingAttachments.filter(
      attachment => (attachment.conversationId ?? null) === (conversationId ?? null),
    ).length;
    if (existingCount >= MAX_CREATION_ATTACHMENTS) {
      throw new StudioError(`每次创作最多添加 ${MAX_CREATION_ATTACHMENTS} 个附件。`, 'VALIDATION_ERROR');
    }
    const now = this.now();
    let attachment: CreationAttachment;
    try {
      if (isImageMediaType(mediaType)) {
        const ref = await store.saveImage({ data: new Uint8Array(bytes), mediaType, name });
        attachment = {
          id: this.makeId('attachment'),
          kind: 'image',
          name: clip(ref.name ?? name, 240),
          mediaType: ref.mediaType,
          uploadBytes: bytes.length,
          createdAt: now,
          ...(conversationId ? { conversationId } : {}),
          image: clone(ref),
        };
      } else {
        const ref = await store.saveFile({ data: new Uint8Array(bytes), name });
        attachment = {
          id: this.makeId('attachment'),
          kind: 'file',
          name: clip(ref.name ?? name, 240),
          mediaType,
          uploadBytes: bytes.length,
          createdAt: now,
          ...(conversationId ? { conversationId } : {}),
          file: clone(ref),
        };
      }
    } catch (error) {
      throw new StudioError(`附件「${name}」无法使用：${(error as Error).message}`, 'VALIDATION_ERROR');
    }
    data.pendingAttachments.push(attachment);
    return { attachmentId: attachment.id, attachment: clone(attachment) };
  }

  private removeAttachment(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = requiredText(payload.attachmentId, '附件 ID');
    const attachment = data.pendingAttachments.find(item => item.id === id);
    if (!attachment) throw new StudioError('找不到这个附件，请刷新后重试。', 'NOT_FOUND');
    const conversationId = payload.conversationId !== undefined ? this.targetConversation(data, payload).id : data.activeConversationId;
    if ((attachment.conversationId ?? null) !== (conversationId ?? null)) {
      throw new StudioError('这个附件属于其他对话，请切换回原对话后移除。', 'NOT_FOUND');
    }
    data.pendingAttachments = data.pendingAttachments.filter(item => item.id !== id);
    return { attachmentId: id };
  }

  private completeCreation(data: StudioData, payload: Record<string, unknown>): unknown {
    const creation = this.creationRecord(data, payload);
    this.assertNotAbandoned(creation);
    const conversation = data.conversations.find(item => item.id === creation.conversationId);
    if (!conversation || conversation.archivedAt) throw new StudioError('已归档的对话不能标记完成，请先恢复对话。', 'INVALID_STATE');
    if (!creation.executedAt) throw new StudioError('还没有确认任务书并开始执行，不能标记为已完成。', 'INVALID_STATE');
    if (!creation.completedAt) {
      creation.completedAt = this.now();
      creation.updatedAt = creation.completedAt;
    }
    return { creationId: creation.id, completedAt: creation.completedAt };
  }

  /** DSH completion-tool path: derive the task from the calling Bot conversation session. */
  private async completeExecution(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const sessionId = requiredText(payload.sessionId, '对话会话');
    const conversation = this.conversationBySession(data, sessionId);
    if (!conversation || conversation.archivedAt) {
      throw new StudioError('当前会话不是可用的雕龙阁 Bot 对话，不能标记创作完成。', 'NOT_FOUND');
    }
    const creation = this.creationForConversation(data, conversation.id);
    if (!creation || !creation.executedAt) {
      throw new StudioError('当前对话还没有确认任务书并开始执行，不能标记创作完成。', 'INVALID_STATE');
    }
    const alreadyCompleted = Boolean(creation.completedAt);
    const result = this.completeCreation(data, { creationId: creation.id }) as { creationId: string; completedAt: string };
    const sessionDir = this.sessionDirectory(sessionId);
    if (payload.deliverables !== undefined) {
      if (!Array.isArray(payload.deliverables) || payload.deliverables.some(item => typeof item !== 'string')) {
        throw new StudioError('交付文件路径必须是字符串数组。', 'VALIDATION_ERROR');
      }
      try {
        const paths = this.runtime.writeArtifactManifest ? payload.deliverables as string[] : await resolveDeclaredArtifacts(sessionDir, payload.deliverables as string[]);
        if (this.runtime.writeArtifactManifest) await this.runtime.writeArtifactManifest(sessionDir, paths, this.now());
        else await writeArtifactManifest(sessionDir, paths, this.now());
      } catch (error) {
        throw new StudioError(errorMessage(error), 'VALIDATION_ERROR');
      }
    }
    // Remote indices refer only to committed revisions; do not read the old
    // pointer before the transaction publishes this completion.
    const artifacts = this.runtime.collectArtifacts ? undefined : await this.collectArtifacts(sessionDir);
    return { ...result, title: creation.brief?.title ?? '', alreadyCompleted, deliverableCount: artifacts?.length ?? (Array.isArray(payload.deliverables) ? payload.deliverables.length : 0) };
  }

  private saveRole(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = asText(payload.roleId ?? payload.id).trim();
    const existing = id ? data.roles.find(role => role.id === id) : undefined;
    if (id && !existing) throw new StudioError('找不到这个 Bot，请刷新后重试。', 'NOT_FOUND');
    const now = this.now();
    const role: RoleProfile = existing ?? {
      id: this.makeId('role'),
      name: '',
      description: '',
      instructions: '',
      skillIds: [],
      revision: 0,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
      model: null,
    };
    if (payload.name !== undefined || !existing) role.name = clip(requiredText(payload.name, 'Bot 名称'), 60);
    if (payload.description !== undefined) role.description = clip(asText(payload.description).trim(), 160);
    if (payload.instructions !== undefined || !existing) role.instructions = clip(requiredText(payload.instructions, '领域设定'), 4000);
    if (payload.skillIds !== undefined) {
      const ids = [...new Set(asStringArray(payload.skillIds))];
      for (const skillId of ids) {
        if (!data.skills.some(skill => skill.id === skillId)) throw new StudioError('绑定的 Skill 不存在。', 'VALIDATION_ERROR');
      }
      role.skillIds = ids;
    }
    const rawExecution = record(payload.execution);
    if (payload.execution !== undefined) {
      const environmentId = asText(rawExecution.environmentId, DSH_ENVIRONMENT_ID).trim() || DSH_ENVIRONMENT_ID;
      if (environmentId !== DSH_ENVIRONMENT_ID) throw new StudioError('当前只支持 DSH 执行环境。', 'VALIDATION_ERROR');
      const agentId = asText(rawExecution.agentId).trim() || null;
      if (agentId && agentId.length > 120) throw new StudioError('Agent 标识格式不正确。', 'VALIDATION_ERROR');
      role.execution = { environmentId, agentId };
    }
    if (payload.model !== undefined || !existing) role.model = parseRoleModel(payload.model);
    role.revision += 1;
    role.updatedAt = now;
    if (!existing) data.roles.push(role);
    return { roleId: role.id, revision: role.revision };
  }

  private deleteRole(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = requiredText(payload.roleId ?? payload.id, 'Bot ID');
    const role = data.roles.find(item => item.id === id);
    if (!role) throw new StudioError('找不到这个 Bot，请刷新后重试。', 'NOT_FOUND');
    if (data.roles.length <= 1) throw new StudioError('至少保留一个 Bot，不能删除最后一个。', 'INVALID_STATE');
    if (data.conversations.some(conversation => conversation.botId === role.id)) {
      throw new StudioError('这个 Bot 还有对话记录，请先在对话列表中归档并删除这些对话，再删除 Bot。', 'INVALID_STATE');
    }
    data.roles = data.roles.filter(item => item.id !== role.id);
    return { roleId: role.id };
  }

  private publishSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload);
    const now = this.now();
    const stable = skill.versions.find(version => version.version === skill.stableVersion);
    if (!stable) throw new StudioError('Skill 的稳定版本记录缺失，无法发布。', 'CORRUPT_STATE');
    const files = clone(skill.draftFiles);
    if (!files.length) throw new StudioError('Skill 内容不能为空。', 'VALIDATION_ERROR');
    if (skillFilesEqual(files, stable.files)) throw new StudioError('草稿与 stable 没有差异，无需发布。', 'INVALID_STATE');
    const nextVersion = Math.max(...skill.versions.map(version => version.version)) + 1;
    skill.versions.push({ version: nextVersion, files, note: asText(payload.note).trim() || '发布新版本', createdAt: now });
    skill.stableVersion = nextVersion;
    skill.stableHistory.push(nextVersion);
    skill.draftFiles = clone(files);
    skill.updatedAt = now;
    return { skillId: skill.id, version: nextVersion };
  }

  private rollbackSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload);
    if (skill.stableHistory.length <= 1) throw new StudioError('没有可回滚的上一稳定版本。', 'INVALID_STATE');
    skill.stableHistory.pop();
    const previous = skill.stableHistory[skill.stableHistory.length - 1];
    const version = skill.versions.find(item => item.version === previous);
    if (!version) throw new StudioError('Skill 的历史版本记录缺失。', 'CORRUPT_STATE');
    skill.stableVersion = previous;
    skill.draftFiles = clone(version.files);
    const now = this.now();
    skill.updatedAt = now;
    return { skillId: skill.id, version: previous };
  }

  private deleteSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload);
    const bound = data.roles.find(role => role.skillIds.includes(skill.id));
    if (bound) throw new StudioError(`Skill 仍被 Bot「${bound.name}」使用，请先解绑后再删除。`, 'INVALID_STATE');
    data.skills = data.skills.filter(item => item.id !== skill.id);
    return { skillId: skill.id };
  }

  /**
   * Manual Skill upload. The complete folder goes through the same Agent
   * Skills validator as Agent-authored skills; a valid upload is immediately
   * usable. A new slug starts as stable v1; an existing slug is appended as a
   * new stable version (no extra publish step). Invalid folders leave state untouched.
   */
  private uploadSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    let prepared;
    try {
      prepared = prepareUploadedSkillFolder(payload.files);
    } catch (error) {
      if (error instanceof SkillFolderError) throw new StudioError(error.message, 'VALIDATION_ERROR');
      throw error;
    }
    const now = this.now();
    const existing = data.skills.find(skill => skill.slug === prepared.slug);
    if (existing) {
      const stable = existing.versions.find(version => version.version === existing.stableVersion);
      if (!stable) throw new StudioError('Skill 的稳定版本记录缺失，无法上传更新。', 'CORRUPT_STATE');
      existing.draftFiles = clone(prepared.files);
      existing.description = prepared.description;
      existing.updatedAt = now;
      if (skillFilesEqual(stable.files, prepared.files)) {
        return { skillId: existing.id, created: false, updated: false, version: existing.stableVersion, slug: existing.slug };
      }
      const nextVersion = Math.max(...existing.versions.map(version => version.version)) + 1;
      existing.versions.push({ version: nextVersion, files: clone(prepared.files), note: '通过上传更新', createdAt: now });
      existing.stableVersion = nextVersion;
      existing.stableHistory.push(nextVersion);
      return { skillId: existing.id, created: false, updated: true, version: nextVersion, slug: existing.slug };
    }
    const skill: Skill = {
      id: this.makeId('skill'),
      slug: prepared.slug,
      name: prepared.slug,
      description: prepared.description,
      category: '上传',
      icon: 'skill',
      color: SKILL_COLORS[data.skills.length % SKILL_COLORS.length],
      draftFiles: clone(prepared.files),
      stableVersion: 1,
      stableHistory: [1],
      versions: [{ version: 1, files: clone(prepared.files), note: '通过上传创建', createdAt: now }],
      updatedAt: now,
    };
    data.skills.unshift(skill);
    return { skillId: skill.id, created: true, updated: true, version: 1, slug: skill.slug };
  }

  /**
   * The only write path for Agent-authored Skills. A new Skill starts as stable
   * v1 so it can be bound immediately; later Agent saves rewrite the draft only.
   * Every call submits a complete Agent Skills folder whose root SKILL.md
   * frontmatter name must equal the immutable folder slug.
   */
  private agentSaveSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = asText(payload.skillId ?? payload.id).trim();
    const existing = id ? data.skills.find(skill => skill.id === id) : undefined;
    if (id && !existing) throw new StudioError('找不到这个 Skill，请刷新后重试。', 'NOT_FOUND');
    const now = this.now();
    const prepare = (slugValue: unknown, filesValue: unknown) => {
      try {
        return prepareSkillFolder(filesValue, asText(slugValue).trim());
      } catch (error) {
        if (error instanceof SkillFolderError) throw new StudioError(error.message, 'VALIDATION_ERROR');
        throw error;
      }
    };
    if (existing) {
      const requestedSlug = payload.slug === undefined ? existing.slug : asText(payload.slug).trim();
      if (requestedSlug !== existing.slug) {
        throw new StudioError('Skill 文件夹名（slug）创建后不能修改；请新建 Skill 或保留原名。', 'INVALID_STATE');
      }
      if (!Array.isArray(payload.files)) {
        throw new StudioError('更新 Skill 时必须传入完整 files 文件夹；不能只提交正文。', 'VALIDATION_ERROR');
      }
      const prepared = prepare(existing.slug, payload.files);
      if (payload.name !== undefined) existing.name = clip(requiredText(payload.name, 'Skill 名称'), 60);
      if (payload.category !== undefined) existing.category = clip(asText(payload.category).trim() || '自定义', 30);
      existing.description = prepared.description;
      existing.draftFiles = prepared.files;
      existing.updatedAt = now;
      return { skillId: existing.id, created: false, slug: existing.slug };
    }
    const prepared = prepare(payload.slug, payload.files);
    const name = clip(requiredText(payload.name, 'Skill 名称'), 60);
    const category = clip(asText(payload.category).trim() || '自定义', 30);
    const skill: Skill = {
      id: this.makeId('skill'),
      slug: prepared.slug,
      name,
      description: prepared.description,
      category,
      icon: 'skill',
      color: SKILL_COLORS[data.skills.length % SKILL_COLORS.length],
      draftFiles: prepared.files,
      stableVersion: 1,
      stableHistory: [1],
      versions: [{ version: 1, files: clone(prepared.files), note: '由 Agent 创建', createdAt: now }],
      updatedAt: now,
    };
    data.skills.unshift(skill);
    return { skillId: skill.id, created: true, slug: skill.slug };
  }

  private compareCandidate(skill: Skill, value: unknown, fallback: 'stable' | 'draft'): { label: string; files: SkillFile[]; version?: number } {
    const source = value === undefined || value === null || value === '' ? fallback : value;
    if (source === 'draft') return { label: '草稿', files: skill.draftFiles };
    const stable = skill.versions.find(version => version.version === skill.stableVersion);
    if (!stable) throw new StudioError('Skill 的稳定版本记录缺失。', 'CORRUPT_STATE');
    const versionNumber = source === 'stable' ? skill.stableVersion : Number(source);
    if (!Number.isInteger(versionNumber)) throw new StudioError('Skill 对比版本无效。', 'VALIDATION_ERROR');
    const version = skill.versions.find(item => item.version === versionNumber);
    if (!version) throw new StudioError(`找不到 Skill 版本 v${versionNumber}。`, 'NOT_FOUND');
    const label = versionNumber === skill.stableVersion ? `稳定版 v${versionNumber}` : `历史版本 v${versionNumber}`;
    return { label, files: version.files, version: versionNumber };
  }

  private async compareSkill(_data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const skill = this.skill(_data, payload);
    const task = clip(requiredText(payload.input, '测试任务'), 8000);
    const candidateA = this.compareCandidate(skill, payload.a, 'stable');
    const candidateB = this.compareCandidate(skill, payload.b, 'draft');
    if (!candidateA.files.length || !candidateB.files.length) throw new StudioError('参与对比的 Skill 内容不能为空。', 'VALIDATION_ERROR');
    if (skillFilesEqual(candidateA.files, candidateB.files)) throw new StudioError('两个候选版本内容相同，请修改草稿或选择其他版本后再对比。', 'INVALID_STATE');
    const sessions = this.sessionBridge();
    const judgeEnabled = payload.judge !== false;
    const criteria = clip(asText(payload.criteria).trim() || '目标达成、清晰度、可执行性、与 Skill 约束的一致性', 1500);
    const call = (taskKind: 'skill-a' | 'skill-b' | 'skill-judge', system: string, user: string) => sessions.run({
      task: taskKind,
      agentPreset: null,
      system,
      user,
    });
    try {
      const systemFor = (candidate: { label: string; files: SkillFile[] }) => [
        '你是雕龙阁用于 Skill 调试的 DSH Agent Session。下面是一份待对比的 Skill，请把它当作本次测试任务的完整工作方法。',
        `## 待测 Skill：${skill.name}（${candidate.label}）\n文件夹：${skill.slug}/`,
        renderSkillFolderForPrompt(skill.slug, candidate.files),
        '这是内容评测任务，不是软件工程任务；所需材料已全部在本提示中给出。请直接完成测试任务并输出结果，不需要读取本地文件、查看应用数据或调用工具；不要复述 Skill，也不要把工作过程包装成汇报。',
      ].join('\n\n');
      const userFor = (label: string) => [`测试任务：\n${task}`, `请用「${label}」这份 Skill 完成这次测试任务。`].join('\n\n');
      const resultA = await call('skill-a', systemFor(candidateA), userFor(candidateA.label));
      const resultB = await call('skill-b', systemFor(candidateB), userFor(candidateB.label));
      let judge: any = null;
      if (judgeEnabled) {
        const judgeSystem = [
          '你是严格的 Skill 评测员。你需要对比同一测试任务下，两份 Skill 引导出的实际结果。',
          '这是内容评测任务，不是软件工程任务；所需材料已全部在本提示中给出。只根据下面两份结果直接评审，不需要读取本地文件、查看应用数据或调用工具。',
          `评估标准：${criteria}`,
          '只根据两份结果本身评判，不要因为标签或篇幅长短而偏袒。只返回一个 JSON 对象，不要输出 Markdown 代码块或额外文字。',
          '结构：{"winner":"A"|"B"|"tie","scores":{"A":0-10,"B":0-10},"summary":"一句话结论","reasonsA":["..."],"reasonsB":["..."]}',
        ].join('\n\n');
        const judgeUser = [`测试任务：\n${task}`, `A（${candidateA.label}）输出：\n${resultA.text}`, `B（${candidateB.label}）输出：\n${resultB.text}`, '请返回评审 JSON。'].join('\n\n');
        const judgeResult = await call('skill-judge', judgeSystem, judgeUser);
        const parsed = record(parseJsonObject(judgeResult.text));
        const winner = asText(parsed.winner).trim();
        if (!['A', 'B', 'tie'].includes(winner)) throw new StudioError('评审结果缺少有效的 winner（A / B / tie）。', 'MODEL_OUTPUT_INVALID');
        const scoreA = Number(record(parsed.scores).A);
        const scoreB = Number(record(parsed.scores).B);
        if (!Number.isFinite(scoreA) || !Number.isFinite(scoreB)) throw new StudioError('评审结果缺少有效的 scores.A / scores.B。', 'MODEL_OUTPUT_INVALID');
        judge = {
          winner,
          scores: { A: scoreA, B: scoreB },
          summary: asText(parsed.summary).trim(),
          reasonsA: asStringArray(parsed.reasonsA),
          reasonsB: asStringArray(parsed.reasonsB),
          usage: judgeResult.usage,
          sessionId: judgeResult.sessionId,
          durationMs: judgeResult.durationMs,
        };
      }
      const candidateView = (candidate: { label: string; version?: number }, result: any) => ({
        label: candidate.label,
        ...(candidate.version !== undefined ? { version: candidate.version } : {}),
        output: result.text,
        usage: result.usage,
        sessionId: result.sessionId,
        agentPreset: result.agentPreset,
        durationMs: result.durationMs,
      });
      return {
        skillId: skill.id,
        stableVersion: skill.stableVersion,
        input: task,
        criteria,
        candidates: { a: candidateView(candidateA, resultA), b: candidateView(candidateB, resultB) },
        judge,
        usage: totalUsage([resultA.usage, resultB.usage, judge?.usage]),
      };
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`Skill 调试失败：${(error as Error).message}`, 'MODEL_ERROR');
    }
  }

  private roleSkills(data: StudioData, role: RoleProfile): Skill[] {
    return role.skillIds.map(id => data.skills.find(skill => skill.id === id)).filter((skill): skill is Skill => Boolean(skill));
  }

  /**
   * v0.24.0 removes the retired bilibili-video-plan and review-redlines
   * built-ins from existing v5 libraries as well as from new seeds. Match
   * both id and slug so edited copies cannot survive; detach every Bot that
   * still references one of them.
   */
  private removeRetiredSkills(data: StudioData): boolean {
    const ids = new Set<string>(RETIRED_BUILTIN_SKILL_IDS);
    const slugs = new Set<string>(RETIRED_BUILTIN_SKILL_SLUGS);
    const removed = data.skills.filter(skill => ids.has(skill.id) || slugs.has(skill.slug));
    let changed = false;
    if (removed.length) {
      for (const skill of removed) ids.add(skill.id);
      data.skills = data.skills.filter(skill => !removed.includes(skill));
      changed = true;
    }
    let changedAt: string | undefined;
    for (const role of data.roles) {
      const skillIds = role.skillIds.filter(id => !ids.has(id));
      if (skillIds.length === role.skillIds.length) continue;
      role.skillIds = skillIds;
      role.revision += 1;
      if (changedAt === undefined) changedAt = this.now();
      role.updatedAt = changedAt;
      changed = true;
    }
    return changed;
  }

  private ensureGenerationSkills(data: StudioData): boolean {
    let changed = false;
    for (const builtin of builtinGenerationSkills(this.now())) {
      if (data.skills.some(skill => skill.id === builtin.id)) continue;
      if (data.skills.some(skill => skill.slug === builtin.slug)) continue;
      data.skills.push(builtin);
      changed = true;
    }
    return changed;
  }

  /**
   * v0.19.1 adds the built-in Xiaohongshu publish-compliance Skill to existing
   * v4 databases without bumping the data version. A same-id or same-slug Skill
   * is left untouched so user edits and uploads keep priority.
   */
  private ensureXhsPublishGuardSkill(data: StudioData): boolean {
    const builtin = builtinXhsPublishGuardSkill(this.now());
    if (data.skills.some(skill => skill.id === builtin.id || skill.slug === builtin.slug)) return false;
    data.skills.push(builtin);
    return true;
  }

  /**
   * v0.21.0 adds the xhs-deep-read writing Skill and the Agent Harness
   * researcher Bot to existing v5 databases. Same-id / same-slug Skills and
   * same-id / same-name Bots are left untouched, so user edits keep priority.
   */
  private ensureXhsDeepReadSkill(data: StudioData): boolean {
    const builtin = builtinXhsDeepReadSkill(this.now());
    if (data.skills.some(skill => skill.id === builtin.id || skill.slug === builtin.slug)) return false;
    data.skills.push(builtin);
    return true;
  }

  private ensureAgentHarnessRole(data: StudioData): boolean {
    const builtin = builtinAgentHarnessRole(this.now());
    if (data.roles.some(role => role.id === builtin.id || role.name.trim() === builtin.name)) return false;
    if (!builtin.skillIds.every(id => data.skills.some(skill => skill.id === id))) return false;
    data.roles.push(builtin);
    return true;
  }

  private briefFilePath(creationId: string): string {
    return path.join(this.rootDir, 'briefs', `${creationId}.md`);
  }

  private async writeBriefFile(creationId: string, title: string, content: string): Promise<string> {
    if (this.runtime.writeBriefFile) return this.runtime.writeBriefFile(creationId, title, content);
    const file = this.briefFilePath(creationId);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `# ${title.trim()}\n\n${content.trim()}\n`, 'utf8');
    return file;
  }

  private sessionBridge(): AgentSessionBridge {
    if (!this.agentSessions) throw new StudioError('DSH 会话服务当前不可用，请检查 DSH 运行环境后重试。', 'MODEL_UNAVAILABLE');
    return this.agentSessions;
  }

  /** Turn a saved model selection into a DSH launch route; null follows DSH defaults. */
  private modelRoute(selection: TextModelSelection | null): { provider?: string; model?: string; reasoningEffort?: string } {
    if (!selection) return {};
    return {
      provider: selection.provider,
      model: selection.model,
      ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
    };
  }

  /** The model a conversation actually uses: explicit override first, otherwise the Bot's saved default. */
  private conversationModel(conversation: Conversation, role: RoleProfile): TextModelSelection | null {
    const override = conversation.modelOverride;
    if (!override) return role.model;
    return override.mode === 'default' ? null : override.model;
  }

  private conversationRoute(conversation: Conversation, role: RoleProfile): { provider?: string; model?: string; reasoningEffort?: string } {
    return this.modelRoute(this.conversationModel(conversation, role));
  }

  private conversationAttachments(data: StudioData, conversationId: string | null): CreationAttachment[] {
    return data.pendingAttachments.filter(
      attachment => (attachment.conversationId ?? null) === (conversationId ?? null),
    );
  }

  /** Resolve the attachment pool for one conversation; undefined picks all of its pending files. */
  private chooseAttachments(data: StudioData, value: unknown, conversationId: string): { attachments: CreationAttachment[]; ids: string[] } {
    const pool = this.conversationAttachments(data, conversationId);
    const ids = value === undefined
      ? pool.map(attachment => attachment.id)
      : [...new Set(asStringArray(value))];
    const attachments = ids.map(id => {
      const attachment = pool.find(item => item.id === id);
      if (!attachment) throw new StudioError('附件已更新，请刷新后重试。', 'VALIDATION_ERROR');
      return clone(attachment);
    });
    return { attachments, ids };
  }

  private activeConversation(data: StudioData): Conversation | undefined {
    if (!data.activeConversationId) return undefined;
    return data.conversations.find(item => item.id === data.activeConversationId && !item.archivedAt);
  }

  private requireConversation(data: StudioData, id: unknown): Conversation {
    const value = requiredText(id, '对话 ID');
    const conversation = data.conversations.find(item => item.id === value);
    if (!conversation) throw new StudioError('找不到这段对话，请刷新后重试。', 'NOT_FOUND');
    return conversation;
  }

  private conversationBySession(data: StudioData, sessionId: string): Conversation | undefined {
    return data.conversations.find(item => item.sessionId === sessionId);
  }

  private creationForConversation(data: StudioData, conversationId: string): CreationRecord | undefined {
    return data.creations.find(item => item.conversationId === conversationId);
  }

  private nextConversationTitle(text: string): string {
    return clip(text.replace(/\s+/g, ' ').trim() || '新对话', 32);
  }

  private createConversation(data: StudioData, id?: string): Conversation {
    const now = this.now();
    const conversation: Conversation = {
      id: id ?? this.makeId('conversation'),
      botId: null,
      title: '新对话',
      titleEdited: false,
      sessionId: '',
      agentPreset: null,
      createdAt: now,
      updatedAt: now,
      lastActiveAt: now,
    };
    data.conversations.unshift(conversation);
    data.activeConversationId = conversation.id;
    return conversation;
  }

  private ensureActiveConversation(data: StudioData): Conversation {
    const active = this.activeConversation(data);
    if (active) return active;
    return this.createConversation(data);
  }

  private targetConversation(data: StudioData, payload: Record<string, unknown>): Conversation {
    const conversation = payload.conversationId !== undefined
      ? this.requireConversation(data, payload.conversationId)
      : this.ensureActiveConversation(data);
    if (conversation.archivedAt) throw new StudioError('这段对话已归档，请先恢复后再操作。', 'INVALID_STATE');
    const creation = this.creationForConversation(data, conversation.id);
    if (creation) this.assertNotAbandoned(creation);
    return conversation;
  }

  private assertNotAbandoned(creation: CreationRecord): void {
    if (this.runtime.isAbandoned?.(creation.id)) throw new StudioError('这次创作已放弃，请新建对话。', 'INVALID_STATE');
  }

  private conversationHasActiveWork(data: StudioData, conversation: Conversation): boolean {
    const creation = this.creationForConversation(data, conversation.id);
    if (!creation) return false;
    return Boolean((creation.brief || creation.executedAt) && !creation.completedAt && !this.runtime.isAbandoned?.(creation.id));
  }

  private fallbackActiveConversation(data: StudioData): string | null {
    const candidates = data.conversations
      .filter(item => !item.archivedAt)
      .sort((left, right) => right.lastActiveAt.localeCompare(left.lastActiveAt) || right.updatedAt.localeCompare(left.updatedAt));
    return candidates[0]?.id ?? null;
  }

  private adoptUnownedAttachments(data: StudioData, conversationId: string): void {
    for (const attachment of data.pendingAttachments) {
      if (!attachment.conversationId) attachment.conversationId = conversationId;
    }
  }

  private createConversationAction(data: StudioData, payload: Record<string, unknown>): unknown {
    if (payload.conversationId !== undefined && this.runtime.allowExplicitConversationIds) {
      const id = requiredText(payload.conversationId, '对话 ID');
      if (!/^[A-Za-z0-9_-]{1,160}$/.test(id)) throw new StudioError('对话 ID 格式不正确。', 'VALIDATION_ERROR');
      if (data.conversations.some(item => item.id === id)) throw new StudioError('对话 ID 已存在，请刷新后重试。', 'CONFLICT');
      const created = this.createConversation(data, id);
      return { conversationId: created.id, created: true };
    }
    const active = this.activeConversation(data);
    if (payload.reusePlaceholder !== false && active && !active.sessionId && !this.creationForConversation(data, active.id)
      && !this.conversationAttachments(data, active.id).length) {
      const now = this.now();
      active.botId = null;
      active.title = '新对话';
      active.titleEdited = false;
      active.updatedAt = now;
      active.lastActiveAt = now;
      return { conversationId: active.id, created: false };
    }
    const created = this.createConversation(data);
    return { conversationId: created.id, created: true };
  }

  private selectConversation(data: StudioData, payload: Record<string, unknown>): unknown {
    const conversation = this.requireConversation(data, payload.conversationId);
    if (conversation.archivedAt) {
      throw new StudioError('这段对话已归档，请先恢复后再打开。', 'INVALID_STATE');
    }
    data.activeConversationId = conversation.id;
    this.adoptUnownedAttachments(data, conversation.id);
    conversation.lastActiveAt = this.now();
    return { conversationId: conversation.id };
  }

  private setConversationBot(data: StudioData, payload: Record<string, unknown>): unknown {
    const conversation = payload.conversationId !== undefined
      ? this.requireConversation(data, payload.conversationId)
      : this.ensureActiveConversation(data);
    if (conversation.archivedAt) throw new StudioError('已归档的对话不能切换 Bot，请先恢复对话。', 'INVALID_STATE');
    if (conversation.sessionId) throw new StudioError('这段对话已经开始，不能再切换 Bot；如需更换 Bot，请新建对话。', 'INVALID_STATE');
    const previousBotId = conversation.botId;
    const raw = asText(payload.botId).trim();
    if (!raw) {
      conversation.botId = null;
    } else {
      const role = data.roles.find(item => item.id === raw);
      if (!role) throw new StudioError('找不到这个 Bot，请刷新后重试。', 'NOT_FOUND');
      conversation.botId = role.id;
    }
    if (conversation.botId !== previousBotId) delete conversation.modelOverride;
    conversation.updatedAt = this.now();
    return { conversationId: conversation.id, botId: conversation.botId };
  }

  private setConversationModel(data: StudioData, payload: Record<string, unknown>): unknown {
    const conversation = payload.conversationId !== undefined
      ? this.requireConversation(data, payload.conversationId)
      : this.ensureActiveConversation(data);
    if (conversation.archivedAt) throw new StudioError('已归档的对话不能修改模型，请先恢复对话。', 'INVALID_STATE');
    if (conversation.sessionId) throw new StudioError('这段对话已经开始，不能再修改模型；如需更换模型，请新建对话。', 'INVALID_STATE');
    if ((conversation.runtime ?? 'dsh') !== 'dsh') throw new StudioError('当前对话使用 ACP 运行时，请通过运行时模型设置选择模型。', 'INVALID_STATE');
    if (!conversation.botId) throw new StudioError('请先选择 Bot 再选择模型。', 'VALIDATION_ERROR');
    if (!data.roles.some(role => role.id === conversation.botId)) {
      throw new StudioError('这段对话使用的 Bot 已被删除，请新建对话重新选择 Bot。', 'NOT_FOUND');
    }
    if (payload.model === undefined) {
      delete conversation.modelOverride;
    } else if (payload.model === null) {
      conversation.modelOverride = { mode: 'default' };
    } else {
      const selected = parseRoleModel(payload.model);
      if (!selected) throw new StudioError('模型配置格式不正确。', 'VALIDATION_ERROR');
      conversation.modelOverride = { mode: 'custom', model: selected };
    }
    conversation.updatedAt = this.now();
    return { conversationId: conversation.id, modelOverride: conversation.modelOverride ?? null };
  }

  private async setConversationRuntime(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const conversation = payload.conversationId !== undefined
      ? this.requireConversation(data, payload.conversationId)
      : this.ensureActiveConversation(data);
    if (conversation.archivedAt) throw new StudioError('已归档的对话不能修改执行运行时，请先恢复对话。', 'INVALID_STATE');
    if (conversation.sessionId) throw new StudioError('这段对话已经开始，不能再修改执行运行时；如需更换运行时，请新建对话。', 'INVALID_STATE');
    const runtime = String(payload.runtime ?? '') as ExecutionRuntimeId;
    if (!['dsh', 'codex', 'claude-code'].includes(runtime)) throw new StudioError('不支持的执行运行时。', 'VALIDATION_ERROR');
    if (runtime === 'dsh') {
      conversation.runtime = 'dsh';
      delete conversation.runtimeConfig;
      conversation.updatedAt = this.now();
      return { conversationId: conversation.id, runtime: 'dsh', runtimeConfig: null };
    }
    if (!this.runtimeCatalogProvider) throw new StudioError('当前环境不支持 Codex / Claude Code 运行时。', 'VALIDATION_ERROR');
    const catalog = await this.runtimeCatalogProvider();
    const info = catalog.runtimes.find(item => item.id === runtime);
    if (!info) throw new StudioError('找不到所选执行运行时。', 'NOT_FOUND');
    if (!info.available) throw new StudioError(info.message || `${info.name} 运行时当前不可用，请先在远端配置页准备运行时。`, 'INVALID_STATE');
    const pick = (value: unknown, options: Array<{ id: string }> | undefined, fallback: string | undefined, label: string): string | undefined => {
      const requested = typeof value === 'string' && value.trim() ? value.trim() : undefined;
      if (requested && options?.length && !options.some(option => option.id === requested)) {
        throw new StudioError(`${label}「${requested}」不在 ${info.name} 当前提供的选项中。`, 'VALIDATION_ERROR');
      }
      const chosen = requested ?? fallback;
      if (chosen && options?.length && !options.some(option => option.id === chosen)) return options[0].id;
      return chosen;
    };
    const previous = conversation.runtime === runtime ? conversation.runtimeConfig : undefined;
    const model = pick(payload.model, info.models, previous?.model ?? info.defaultModelId, '模型');
    const reasoningEffort = pick(payload.reasoningEffort, info.efforts, previous?.reasoningEffort ?? info.defaultEffort, '推理强度');
    const mode = pick(payload.mode, info.modes, previous?.mode ?? info.defaultMode, '权限模式');
    const runtimeConfig: RuntimeConversationConfig = {
      ...(model ? { model } : {}),
      ...(reasoningEffort ? { reasoningEffort } : {}),
      ...(mode ? { mode } : {}),
    };
    conversation.runtime = runtime;
    conversation.runtimeConfig = runtimeConfig;
    conversation.updatedAt = this.now();
    return { conversationId: conversation.id, runtime, runtimeConfig };
  }

  private setConversationPreset(data: StudioData, payload: Record<string, unknown>): unknown {
    const conversation = this.targetConversation(data, payload);
    if (conversation.sessionId) throw new StudioError('这段对话已经开始，不能再修改 Agent 预设。', 'INVALID_STATE');
    if ((conversation.runtime ?? 'dsh') !== 'dsh') throw new StudioError('当前对话使用 ACP 运行时，没有 DSH Agent 预设。', 'INVALID_STATE');
    if (payload.agentPreset !== null && (typeof payload.agentPreset !== 'string' || !payload.agentPreset.trim() || payload.agentPreset.length > 160)) {
      throw new StudioError('Agent 预设格式不正确。', 'VALIDATION_ERROR');
    }
    conversation.agentPreset = payload.agentPreset === null ? null : (payload.agentPreset as string).trim();
    conversation.updatedAt = this.now();
    return { conversationId: conversation.id, agentPreset: conversation.agentPreset };
  }

  private async chat(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const text = clip(requiredText(payload.text, '消息'), 8000);
    const conversation = this.targetConversation(data, payload);
    if (conversation.archivedAt) throw new StudioError('这段对话已归档，请先恢复后再发送消息。', 'INVALID_STATE');
    const requestedBot = asText(payload.botId).trim();
    if (conversation.sessionId) {
      if (requestedBot && requestedBot !== conversation.botId) {
        throw new StudioError('这段对话已经绑定 Bot，不能再切换；如需更换 Bot，请新建对话。', 'INVALID_STATE');
      }
    } else if (requestedBot) {
      if (!data.roles.some(role => role.id === requestedBot)) throw new StudioError('找不到这个 Bot，请刷新后重试。', 'NOT_FOUND');
      if (conversation.botId !== requestedBot) delete conversation.modelOverride;
      conversation.botId = requestedBot;
    }
    if (!conversation.botId) throw new StudioError('请先选择 Bot 再发送消息。', 'VALIDATION_ERROR');
    const role = data.roles.find(item => item.id === conversation.botId);
    if (!role) throw new StudioError('这段对话使用的 Bot 已被删除，请新建对话重新选择 Bot。', 'NOT_FOUND');
    const sessions = this.sessionBridge();
    if (typeof sessions.followup !== 'function') {
      throw new StudioError('当前 DSH 不支持向 Bot 发送消息。', 'MODEL_UNAVAILABLE');
    }
    const chosen = this.chooseAttachments(data, payload.attachmentIds, conversation.id);
    const route = this.conversationRoute(conversation, role);
    const skills = this.roleSkills(data, role);
    const runtimeSelection = { runtime: (conversation.runtime ?? 'dsh') as ExecutionRuntimeId, ...(conversation.runtimeConfig ? { runtimeConfig: conversation.runtimeConfig } : {}) };
    let result: { sessionId: string; agentPreset: string | null; resumed: boolean };
    let replaced = false;
    let resumed = false;
    try {
      if (!conversation.sessionId) {
        result = await sessions.launchConversation({
          ...route,
          ...runtimeSelection,
          agentPreset: conversation.agentPreset ?? role.execution.agentId,
          role,
          skills,
          greeting: text,
          attachments: chosen.attachments,
        });
      } else {
        const previousSessionId = conversation.sessionId;
        try {
          result = await sessions.launchConversation({
            ...route,
            ...runtimeSelection,
            sessionId: previousSessionId,
            agentPreset: conversation.agentPreset ?? role.execution.agentId,
            role,
            skills,
          });
        } catch (error) {
          if (!(error instanceof AgentSessionError) || error.code !== 'SESSION_RESUME_FAILED') throw error;
          result = await sessions.launchConversation({
            ...route,
            ...runtimeSelection,
            agentPreset: role.execution.agentId,
            role,
            skills,
            greeting: text,
            attachments: chosen.attachments,
          });
          replaced = true;
        }
        if (!replaced && result.resumed) {
          resumed = true;
          let delivered = false;
          try {
            delivered = await sessions.followup(result.sessionId, text, chosen.attachments);
          } catch {
            delivered = false;
          }
          if (!delivered) {
            throw new StudioError('Bot 会话暂时无法接收消息，请稍后重试。', 'MODEL_UNAVAILABLE');
          }
        }
      }
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`启动 Bot 会话失败：${(error as Error).message}`, 'MODEL_ERROR');
    }
    const now = this.now();
    conversation.sessionId = result.sessionId;
    conversation.agentPreset = result.agentPreset;
    conversation.updatedAt = now;
    conversation.lastActiveAt = now;
    if (!conversation.titleEdited && conversation.title === '新对话') {
      conversation.title = this.nextConversationTitle(text);
    }
    let creation = this.creationForConversation(data, conversation.id);
    if (!creation) {
      creation = {
        id: this.makeId('creation'),
        conversationId: conversation.id,
        idea: text,
        roleId: role.id,
        roleName: role.name,
        attachments: clone(chosen.attachments),
        brief: null,
        createdAt: now,
        updatedAt: now,
      };
      data.creations.unshift(creation);
      if (data.creations.length > MAX_CREATIONS) data.creations = data.creations.slice(0, MAX_CREATIONS);
    }
    const sentIds = new Set(chosen.ids);
    data.pendingAttachments = data.pendingAttachments.filter(
      attachment => !(sentIds.has(attachment.id) && (attachment.conversationId ?? null) === conversation.id),
    );
    return {
      conversationId: conversation.id,
      sessionId: conversation.sessionId,
      creationId: creation.id,
      resumed,
      replaced,
      attachmentCount: chosen.attachments.length,
    };
  }

  private renameConversation(data: StudioData, payload: Record<string, unknown>): unknown {
    const conversation = this.requireConversation(data, payload.conversationId);
    const title = clip(requiredText(payload.title, '对话标题').replace(/\s+/g, ' '), 60);
    const now = this.now();
    conversation.title = title;
    conversation.titleEdited = true;
    conversation.updatedAt = now;
    conversation.lastActiveAt = now;
    return { conversationId: conversation.id, title };
  }

  private archiveConversation(data: StudioData, payload: Record<string, unknown>): unknown {
    const conversation = this.requireConversation(data, payload.conversationId);
    if (conversation.archivedAt) {
      return { conversationId: conversation.id, archivedAt: conversation.archivedAt };
    }
    if (this.conversationHasActiveWork(data, conversation)) {
      throw new StudioError('这段对话还有待确认的任务书或进行中的创作，处理后再归档。', 'INVALID_STATE');
    }
    const now = this.now();
    conversation.archivedAt = now;
    conversation.updatedAt = now;
    if (data.activeConversationId === conversation.id) {
      data.activeConversationId = this.fallbackActiveConversation(data);
    }
    return {
      conversationId: conversation.id,
      archivedAt: now,
      activeConversationId: data.activeConversationId,
    };
  }

  private restoreConversation(data: StudioData, payload: Record<string, unknown>): unknown {
    const conversation = this.requireConversation(data, payload.conversationId);
    if (conversation.archivedAt) {
      delete conversation.archivedAt;
      conversation.updatedAt = this.now();
    }
    return { conversationId: conversation.id };
  }

  private deleteConversation(data: StudioData, payload: Record<string, unknown>): unknown {
    const conversation = this.requireConversation(data, payload.conversationId);
    if (conversation.sessionId && !conversation.archivedAt) {
      throw new StudioError('请先归档这段对话，再删除。', 'INVALID_STATE');
    }
    const wasActive = data.activeConversationId === conversation.id;
    data.conversations = data.conversations.filter(item => item.id !== conversation.id);
    data.creations = data.creations.filter(item => item.conversationId !== conversation.id);
    data.pendingAttachments = data.pendingAttachments.filter(
      attachment => (attachment.conversationId ?? null) !== conversation.id,
    );
    if (wasActive) data.activeConversationId = this.fallbackActiveConversation(data);
    return { conversationId: conversation.id, deleted: true };
  }

  /** Tool-only write path: the Bot submits or updates the task brief for its own conversation. */
  private async submitBrief(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const sessionId = requiredText(payload.sessionId, '对话会话');
    const conversation = this.conversationBySession(data, sessionId);
    if (!conversation || conversation.archivedAt) {
      throw new StudioError('当前会话不是可用的雕龙阁 Bot 对话，无法保存任务书。', 'NOT_FOUND');
    }
    const creation = this.creationForConversation(data, conversation.id);
    if (!creation) throw new StudioError('当前对话还没有可保存任务书的创作任务。', 'NOT_FOUND');
    this.assertNotAbandoned(creation);
    if (creation.executedAt) {
      throw new StudioError('任务书已确认并开始执行；请在同一个对话里继续提出补充要求，不要重写任务书。', 'INVALID_STATE');
    }
    const title = clip(requiredText(payload.title, '任务书标题'), 120);
    const content = clip(requiredText(payload.content, '任务书正文'), 16000);
    const now = this.now();
    creation.brief = { title, content, submittedAt: now };
    creation.updatedAt = now;
    await this.writeBriefFile(creation.id, title, content);
    return { creationId: creation.id, title };
  }

  /** User confirmed or edited the task brief; continue in the same DSH conversation. */
  private async startExecution(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const creation = this.creationRecord(data, payload);
    this.assertNotAbandoned(creation);
    const conversation = data.conversations.find(item => item.id === creation.conversationId);
    if (!conversation) throw new StudioError('这次创作归属的对话不存在。', 'CORRUPT_STATE');
    if (conversation.archivedAt) throw new StudioError('这段对话已归档，请先恢复后再开始创作。', 'INVALID_STATE');
    if (creation.executedAt) throw new StudioError('这次创作已经开始执行，请直接在对话里继续。', 'INVALID_STATE');
    if (!creation.brief) throw new StudioError('请先保存并审阅任务书，再开始创作。', 'INVALID_STATE');
    if (payload.expectedBriefDigest !== undefined && payload.expectedBriefDigest !== briefDigest(creation.brief)) {
      throw new StudioError('任务书已更新，请重新审阅后再确认。', 'CONFLICT');
    }
    if (!conversation.sessionId) throw new StudioError('这段对话还没有开始，请先发送一条消息再确认任务书。', 'INVALID_STATE');
    const title = clip(requiredText(payload.title, '任务书标题'), 120);
    const content = clip(requiredText(payload.content, '任务书正文'), 16000);
    const role = data.roles.find(item => item.id === creation.roleId);
    if (!role) throw new StudioError('这次创作使用的 Bot 已被删除，请新建对话重新开始。', 'NOT_FOUND');
    const briefFile = await this.writeBriefFile(creation.id, title, content);
    const sessions = this.sessionBridge();
    if (typeof sessions.followup !== 'function') throw new StudioError('当前 DSH 不支持继续 Bot 对话。', 'MODEL_UNAVAILABLE');
    const route = this.conversationRoute(conversation, role);
    const skills = this.roleSkills(data, role);
    const runtimeSelection = { runtime: (conversation.runtime ?? 'dsh') as ExecutionRuntimeId, ...(conversation.runtimeConfig ? { runtimeConfig: conversation.runtimeConfig } : {}) };
    const prompt = buildBotExecutionPrompt({ briefFile });
    let result: { sessionId: string; agentPreset: string | null; resumed: boolean };
    let replaced = false;
    try {
      try {
        result = await sessions.launchConversation({
          ...route,
          ...runtimeSelection,
          sessionId: conversation.sessionId,
          agentPreset: conversation.agentPreset ?? role.execution.agentId,
          role,
          skills,
        });
        if (!result.resumed) throw new AgentSessionError('Bot 会话没有恢复，无法继续执行。', 'SESSION_RESUME_FAILED');
        let delivered = false;
        try {
          delivered = await sessions.followup(result.sessionId, prompt);
        } catch {
          delivered = false;
        }
        if (!delivered) throw new StudioError('当前对话暂时无法接收执行指令，请稍后重试。', 'MODEL_UNAVAILABLE');
      } catch (error) {
        if (!(error instanceof AgentSessionError) || error.code !== 'SESSION_RESUME_FAILED') throw error;
        result = await sessions.launchConversation({
          ...route,
          ...runtimeSelection,
          agentPreset: role.execution.agentId,
          role,
          skills,
          greeting: prompt,
        });
        replaced = true;
      }
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`启动执行失败：${(error as Error).message}`, 'MODEL_ERROR');
    }
    const now = this.now();
    creation.brief = { title, content, submittedAt: creation.brief?.submittedAt ?? now };
    creation.executedAt = now;
    creation.updatedAt = now;
    conversation.sessionId = result.sessionId;
    conversation.agentPreset = result.agentPreset;
    conversation.updatedAt = now;
    conversation.lastActiveAt = now;
    return { creationId: creation.id, sessionId: conversation.sessionId, executedAt: now, replaced };
  }

  private async startSkillAuthoring(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const skillId = asText(payload.skillId ?? payload.id).trim();
    const skill = skillId ? this.skill(data, { skillId }) : undefined;
    const sessions = this.sessionBridge();
    try {
      const result = await sessions.launchSkillAuthoring({
        ...(skill ? { skill } : {}),
        agentPreset: null,
        ...(typeof payload.request === 'string' && payload.request.trim() ? { request: payload.request.trim() } : {}),
      });
      return { sessionId: result.sessionId, ...(skill ? { skillId: skill.id } : {}) };
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`启动 Skill 创作会话失败：${(error as Error).message}`, 'MODEL_ERROR');
    }
  }

  /** Release the local database when the Host unloads this plugin. */
  close(): void {
    if (this.closed) return;
    this.closed = true;
    const database = this.database;
    this.database = null;
    this.data = null;
    this.initPromise = null;
    database?.close();
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
