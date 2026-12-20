import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  ActionRequest,
  ActionResponse,
  ChannelPack,
  CreationAttachment,
  CreationDraft,
  CreationRecord,
  ExecutionCatalog,
  MainApproval,
  MainBotState,
  MainJob,
  MainJobKind,
  MemoryEntry,
  RoleProfile,
  Skill,
  SkillFile,
  StudioData,
  TextModelSelection,
  TokenUsage,
} from '../shared/types';
import { AgentSessionError, type AgentSessionBridge } from './agent-session';
import { isImageMediaType, type AttachmentBridge } from './attachments';
import { unavailableExecutionCatalog, type ExecutionBridge } from './execution';
import type { LlmBridge } from './llm';
import { createSeedData } from './seed';
import { builtinGenerationSkills } from './generation-skills';
import {
  prepareSkillFolder,
  prepareUploadedSkillFolder,
  renderSkillFolderForPrompt,
  skillFilesEqual,
  SkillFolderError,
} from './skill-folder';
import { DSH_ENVIRONMENT_ID, MAX_ATTACHMENT_BYTES, MAX_CREATION_ATTACHMENTS } from '../shared/constants';
import { MemoryError, MemoryStore, hasExplicitRememberCue } from './memory';
import {
  buildMainBotContext,
  buildMainBotSystemPrompt,
  buildMainGreeting,
} from './session-prompt';

export type IdFactory = (prefix: string) => string;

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
  /** DSH native durable attachment service; absent disables uploads. */
  attachments?: AttachmentBridge | null;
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
const CHANNEL_COLORS = ['#F25F7A', '#4F6BED', '#0EA5A4', '#D97706', '#7C5CFF', '#8B5CF6'];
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

function validSkill(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    typeof item.id === 'string' && typeof item.slug === 'string'
    && typeof item.name === 'string' && typeof item.description === 'string'
    && typeof item.category === 'string' && typeof item.icon === 'string' && typeof item.color === 'string'
    && validSkillFiles(item.draftFiles) && typeof item.stableVersion === 'number'
    && Array.isArray(item.stableHistory) && item.stableHistory.every((version: unknown) => typeof version === 'number')
    && Array.isArray(item.versions) && item.versions.every((version: unknown) => {
      const row = recordShape(version);
      return Boolean(row) && typeof row!.version === 'number' && validSkillFiles(row!.files)
        && typeof row!.note === 'string' && typeof row!.createdAt === 'string';
    })
    && typeof item.updatedAt === 'string'
  );
}

function validSkillFiles(value: unknown): value is SkillFile[] {
  return Array.isArray(value) && value.every(file => {
    const item = recordShape(file);
    return Boolean(item) && typeof item!.path === 'string' && typeof item!.content === 'string';
  });
}

function validModelSelection(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    typeof item.provider === 'string' && item.provider.length > 0
    && typeof item.model === 'string' && item.model.length > 0
    && typeof item.label === 'string'
    && (item.reasoningEffort === undefined || typeof item.reasoningEffort === 'string')
    && (item.reasoningLabel === undefined || typeof item.reasoningLabel === 'string')
  );
}

function validRole(value: unknown, requireModel = true): boolean {
  const item = recordShape(value);
  if (!item) return false;
  const execution = recordShape(item.execution);
  return (
    typeof item.id === 'string' && typeof item.name === 'string' && typeof item.description === 'string'
    && typeof item.instructions === 'string' && Array.isArray(item.skillIds)
    && item.skillIds.every((id: unknown) => typeof id === 'string')
    && typeof item.revision === 'number' && typeof item.updatedAt === 'string'
    && Boolean(execution) && typeof execution!.environmentId === 'string'
    && (execution!.agentId === null || typeof execution!.agentId === 'string')
    && (!requireModel || item.model === null || validModelSelection(item.model))
  );
}

function validChannel(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    typeof item.id === 'string' && typeof item.name === 'string' && typeof item.platform === 'string'
    && typeof item.format === 'string' && typeof item.color === 'string' && typeof item.context === 'string'
    && typeof item.revision === 'number' && typeof item.updatedAt === 'string'
  );
}

function validBrief(value: unknown): boolean {
  if (value === null) return true;
  const item = recordShape(value);
  if (!item) return false;
  return typeof item.title === 'string' && typeof item.content === 'string' && typeof item.submittedAt === 'string';
}

function validCreationAttachment(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  const base = (
    typeof item.id === 'string' && typeof item.name === 'string'
    && typeof item.mediaType === 'string' && typeof item.uploadBytes === 'number'
    && item.uploadBytes >= 0 && typeof item.createdAt === 'string'
    && (item.kind === 'image' || item.kind === 'file')
  );
  if (!base) return false;
  if (item.kind === 'image') {
    const image = recordShape(item.image);
    if (!image) return false;
    const dims = recordShape(image.originalDimensions);
    return (
      typeof image.attachmentId === 'string' && typeof image.mediaType === 'string'
      && typeof image.bytes === 'number' && typeof image.width === 'number' && typeof image.height === 'number'
      && (image.name === undefined || typeof image.name === 'string')
      && (image.originalDimensions === undefined || (typeof dims?.width === 'number' && typeof dims?.height === 'number'))
    );
  }
  const file = recordShape(item.file);
  return Boolean(file)
    && typeof file!.attachmentId === 'string' && typeof file!.name === 'string' && typeof file!.bytes === 'number';
}

function validCreationDraft(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    typeof item.idea === 'string'
    && (item.roleId === null || typeof item.roleId === 'string')
    && Array.isArray(item.channelIds) && item.channelIds.every(id => typeof id === 'string')
    && Array.isArray(item.attachments) && item.attachments.every(validCreationAttachment)
    && typeof item.createdAt === 'string' && typeof item.updatedAt === 'string'
  );
}

function validCreation(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    typeof item.id === 'string' && typeof item.idea === 'string'
    && typeof item.roleId === 'string' && typeof item.roleName === 'string'
    && Array.isArray(item.channelIds) && item.channelIds.every((id: unknown) => typeof id === 'string')
    && Array.isArray(item.channelNames) && item.channelNames.every((name: unknown) => typeof name === 'string')
    && Array.isArray(item.attachments) && item.attachments.every(validCreationAttachment)
    && typeof item.briefSessionId === 'string'
    && (item.briefAgentPreset === null || typeof item.briefAgentPreset === 'string')
    && validBrief(item.brief)
    && (item.executionSessionId === undefined || typeof item.executionSessionId === 'string')
    && (item.executionAgentPreset === undefined || item.executionAgentPreset === null || typeof item.executionAgentPreset === 'string')
    && (item.executedAt === undefined || typeof item.executedAt === 'string')
    && (item.completedAt === undefined || typeof item.completedAt === 'string')
    && (item.archivedAt === undefined || typeof item.archivedAt === 'string')
    && typeof item.createdAt === 'string' && typeof item.updatedAt === 'string'
  );
}

const MAIN_JOB_KINDS: MainJobKind[] = ['brief', 'execution', 'skill_authoring', 'skill_iteration', 'skill_compare'];
const MAIN_JOB_STATUSES = ['running', 'waiting', 'awaiting_confirmation', 'completed', 'failed', 'interrupted'];
const MAIN_APPROVAL_KINDS = ['execute', 'publish'];
const MAIN_APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'superseded'];

function validMainBot(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    typeof item.sessionId === 'string' && item.sessionId.length > 0
    && (item.agentPreset === null || typeof item.agentPreset === 'string')
    && (item.model === null || validModelSelection(item.model))
    && typeof item.createdAt === 'string' && typeof item.updatedAt === 'string'
  );
}

function validMainJob(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    typeof item.id === 'string' && item.id.length > 0
    && MAIN_JOB_KINDS.includes(item.kind as MainJobKind)
    && MAIN_JOB_STATUSES.includes(item.status as string)
    && typeof item.title === 'string' && typeof item.mainSessionId === 'string'
    && ['workerSessionId', 'creationId', 'roleId', 'roleName', 'skillId', 'skillName', 'summary', 'error', 'lastEvent', 'completedAt']
      .every(key => item[key] === undefined || typeof item[key] === 'string')
    && (item.compare === undefined || item.compare !== null)
    && typeof item.createdAt === 'string' && typeof item.updatedAt === 'string'
  );
}

function validMainApproval(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    typeof item.id === 'string' && item.id.length > 0
    && MAIN_APPROVAL_KINDS.includes(item.kind as string)
    && MAIN_APPROVAL_STATUSES.includes(item.status as string)
    && typeof item.title === 'string' && typeof item.detail === 'string'
    && typeof item.contentDigest === 'string' && /^[a-f0-9]{64}$/.test(item.contentDigest)
    && ['creationId', 'skillId', 'jobId', 'decidedAt'].every(key => item[key] === undefined || typeof item[key] === 'string')
    && typeof item.createdAt === 'string'
  );
}

function validLegacyCollections(item: Record<string, unknown>): boolean {
  return (
    Array.isArray(item.roles) && item.roles.every((role: unknown) => validRole(role, true))
    && Array.isArray(item.skills) && item.skills.every(validSkill)
    && Array.isArray(item.channels) && item.channels.every(validChannel)
    && Array.isArray(item.creations) && item.creations.every(validCreation)
    && (item.creationDraft === null || validCreationDraft(item.creationDraft))
  );
}

function isStudioData(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    item.version === 9
    && validLegacyCollections(item)
    && (item.mainBot === null || validMainBot(item.mainBot))
    && Array.isArray(item.jobs) && item.jobs.every(validMainJob)
    && Array.isArray(item.approvals) && item.approvals.every(validMainApproval)
  );
}

/** v8 had the four collections + draft; v9 adds the main Bot session, jobs and approvals. */
function isLegacyV8Data(value: unknown): boolean {
  const item = recordShape(value);
  return Boolean(item) && item!.version === 8 && validLegacyCollections(item!);
}

function upgradeLegacyV8(value: unknown): StudioData | null {
  if (!isLegacyV8Data(value)) return null;
  const legacy = value as Record<string, any>;
  const upgraded = {
    version: 9,
    roles: legacy.roles,
    skills: legacy.skills,
    channels: legacy.channels,
    creations: legacy.creations,
    mainBot: null,
    jobs: [],
    approvals: [],
    creationDraft: legacy.creationDraft,
  };
  return isStudioData(upgraded) ? upgraded as StudioData : null;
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

function digestText(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

function briefDigest(creation: Pick<CreationRecord, 'brief'>): string {
  return digestText(JSON.stringify([creation.brief?.title ?? '', creation.brief?.content ?? '']));
}

function skillDraftDigest(skill: Pick<Skill, 'draftFiles'>): string {
  const files = [...skill.draftFiles].sort((a, b) => a.path.localeCompare(b.path));
  return digestText(JSON.stringify(files));
}

export class StudioEngine {
  readonly rootDir: string;
  readonly stateFile: string;
  private readonly clock: () => number;
  private readonly makeId: IdFactory;
  private readonly llm: LlmBridge | null;
  private readonly agentSessions: AgentSessionBridge | null;
  private readonly execution: ExecutionBridge | null;
  private readonly attachmentStore: AttachmentBridge | null;
  private readonly memoryStore: MemoryStore;
  private notices: string[] = [];
  private readonly watchGeneration = new Map<string, number>();
  private readonly background = new Set<Promise<void>>();
  private data: StudioData | null = null;
  private initPromise: Promise<void> | null = null;
  private pending: Promise<unknown> = Promise.resolve();

  constructor(options: StudioEngineOptions) {
    this.rootDir = options.rootDir;
    this.stateFile = path.join(options.rootDir, 'studio.json');
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? defaultMakeId;
    this.llm = options.llm ?? null;
    this.agentSessions = options.agentSessions ?? null;
    this.execution = options.execution ?? null;
    this.attachmentStore = options.attachments ?? null;
    this.memoryStore = new MemoryStore({
      rootDir: options.rootDir,
      ...(options.now ? { now: options.now } : {}),
      ...(options.makeId ? { makeId: options.makeId } : {}),
    });
  }

  private now(): string {
    return new Date(this.clock()).toISOString();
  }

  async init(): Promise<void> {
    if (this.data) return;
    if (!this.initPromise) this.initPromise = this.load();
    await this.initPromise;
  }

  private async load(): Promise<void> {
    await mkdir(this.rootDir, { recursive: true });
    try {
      await this.memoryStore.init();
    } catch (error) {
      if (error instanceof MemoryError) throw new StudioError(error.message, error.code);
      throw new StudioError(`读取本地记忆失败：${(error as Error).message}`, 'IO_ERROR');
    }
    try {
      const raw = await readFile(this.stateFile, 'utf8');
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new StudioError('本地数据文件不是有效的 JSON。', 'CORRUPT_STATE');
      }
      const upgraded = isStudioData(parsed) ? parsed as StudioData : upgradeLegacyV8(parsed);
      if (!upgraded) throw new StudioError('本地数据文件结构不受支持，请备份后重置数据。', 'CORRUPT_STATE');
      const migrated = (parsed as { version?: unknown })?.version === 8;
      let changed = this.ensureGenerationSkills(upgraded);
      const recovered = this.markInterruptedJobs(upgraded);
      if (migrated || changed || recovered) await this.persist(upgraded);
      this.data = upgraded;
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw new StudioError(`读取本地数据失败：${(error as Error).message}`, 'IO_ERROR');
      }
      const seeded = createSeedData(this.now(), this.makeId);
      await this.persist(seeded);
      this.data = seeded;
    }
  }

  /**
   * In-process watchers do not survive a Host reload. Keep the task and its
   * worker session id, but surface that live feedback must be re-checked.
   */
  private markInterruptedJobs(data: StudioData): boolean {
    let changed = false;
    const now = this.now();
    for (const job of data.jobs) {
      if (job.status !== 'running' && job.status !== 'waiting') continue;
      job.status = 'interrupted';
      job.error = '雕龙阁已重新加载，没有保留这次任务的实时监听。原工作会话仍在 DSH 中，可打开会话检查，或重新发起任务。';
      job.updatedAt = now;
      changed = true;
    }
    return changed;
  }

  private async persist(data: StudioData): Promise<void> {
    await mkdir(this.rootDir, { recursive: true });
    const temp = `${this.stateFile}.${process.pid}.tmp`;
    await writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    await rename(temp, this.stateFile);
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
    return {
      ...clone(data),
      executionCatalog: await this.executionCatalog(),
      memories: this.memoryStore.list(),
    };
  }

  async snapshot(): Promise<StudioData> {
    await this.init();
    await this.pending;
    return this.view(this.data as StudioData);
  }

  async dispatch(action: ActionRequest): Promise<ActionResponse> {
    return this.enqueue(async () => {
      await this.init();
      const next = clone(this.data as StudioData);
      this.notices = [];
      let result: unknown;
      try {
        result = await this.applyAction(next, action.type, record(action.payload));
        await this.persist(next);
        this.data = next;
      } catch (error) {
        this.notices = [];
        throw error;
      }
      const notices = this.notices;
      this.notices = [];
      const snapshot = await this.view(next);
      for (const text of notices) await this.deliverMainNotice(text);
      return { snapshot, result: result === undefined ? null : result };
    });
  }

  private notifyMain(text: string): void {
    if (!this.data?.mainBot) return;
    this.notices.push(text);
  }

  private async deliverMainNotice(text: string): Promise<void> {
    const sessionId = this.data?.mainBot?.sessionId;
    if (!sessionId || typeof this.agentSessions?.followup !== 'function') return;
    try {
      await this.agentSessions.followup(sessionId, `[雕龙阁任务事件] ${text}`);
    } catch {
      // The job record is authoritative; a missed live notice is visible in snapshot.
    }
  }

  private skill(data: StudioData, payload: Record<string, unknown>): Skill {
    const id = requiredText(payload.skillId ?? payload.id, 'Skill ID');
    const skill = data.skills.find(item => item.id === id);
    if (!skill) throw new StudioError('找不到这个 Skill，请刷新后重试。', 'NOT_FOUND');
    return skill;
  }

  private supersedePendingPublish(data: StudioData, skillId: string, now: string): void {
    for (const approval of data.approvals) {
      if (approval.kind === 'publish' && approval.status === 'pending' && approval.skillId === skillId) {
        approval.status = 'superseded';
        approval.decidedAt = now;
      }
    }
  }

  private async applyAction(data: StudioData, type: string, payload: Record<string, unknown>): Promise<unknown> {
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
      case 'channel.save':
        return this.saveChannel(data, payload);
      case 'channel.delete':
        return this.deleteChannel(data, payload);
      case 'model.catalog':
        return this.modelCatalog();
      case 'creation.start':
        return this.startBrief(data, payload);
      case 'brief.submit':
        return this.submitBrief(data, payload);
      case 'creation.execute':
        return this.startExecution(data, payload);
      case 'creation.draft.save':
        return this.saveDraft(data, payload);
      case 'creation.draft.clear':
        return this.clearDraft(data);
      case 'creation.attachment.add':
        return this.addAttachment(data, payload);
      case 'creation.attachment.remove':
        return this.removeAttachment(data, payload);
      case 'creation.complete':
        return this.completeCreation(data, payload);
      case 'execution.complete':
        return this.completeExecution(data, payload);
      case 'creation.reopen':
        return this.reopenCreation(data, payload);
      case 'creation.archive':
        return this.archiveCreation(data, payload);
      case 'creation.restore':
        return this.restoreCreation(data, payload);
      case 'creation.delete':
        return this.deleteCreation(data, payload);
      case 'creation.reuse':
        return this.reuseCreation(data, payload);
      case 'main.start':
        return this.startMainBot(data);
      case 'main.model.save':
        return this.saveMainModel(data, payload);
      case 'main.task.start':
        return this.mainTaskStart(data, payload);
      case 'main.task.revise':
        return this.mainTaskRevise(data, payload);
      case 'main.job.status':
        return this.mainJobStatus(data, payload);
      case 'main.job.worker_event':
        return this.mainWorkerEvent(data, payload);
      case 'main.skill.start':
        return this.mainSkillStart(data, payload);
      case 'main.skill.followup':
        return this.mainSkillFollowup(data, payload);
      case 'main.skill.compare':
        return this.mainSkillCompare(data, payload);
      case 'main.skill.compare_done':
        return this.mainCompareDone(data, payload);
      case 'main.skill.compare_failed':
        return this.mainCompareFailed(data, payload);
      case 'main.request.publish':
        return this.mainRequestPublish(data, payload);
      case 'main.approval.decide':
        return this.decideMainApproval(data, payload);
      case 'memory.save':
        return this.memorySave(data, payload);
      case 'memory.update':
        return this.memoryUpdate(data, payload);
      case 'memory.remove':
        return this.memoryRemove(data, payload);
      case 'memory.confirm':
        return this.memoryConfirm(data, payload);
      case 'memory.search':
        return this.memorySearch(payload);
      case 'memory.suggest':
        return this.memorySuggest(data, payload);
      case 'memory.export':
        return { export: this.memoryStore.exportData() };
      case 'memory.import':
        return this.memoryImport(payload);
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

  /** Persist the current composer selection (one local draft). */
  private saveDraft(data: StudioData, payload: Record<string, unknown>): unknown {
    const now = this.now();
    const idea = clip(asText(payload.idea).trim(), 8000);
    const roleValue = asText(payload.roleId).trim();
    const roleId = roleValue && data.roles.some(role => role.id === roleValue) ? roleValue : null;
    const channelIds = [...new Set(asStringArray(payload.channelIds))].filter(id => data.channels.some(channel => channel.id === id));
    const attachments = data.creationDraft?.attachments ?? [];
    if (!idea && !attachments.length) throw new StudioError('草稿需要先写下想法或添加附件。', 'VALIDATION_ERROR');
    const draft: CreationDraft = {
      idea,
      roleId,
      channelIds,
      attachments,
      createdAt: data.creationDraft?.createdAt ?? now,
      updatedAt: now,
    };
    data.creationDraft = draft;
    return { draft: clone(draft) };
  }

  private clearDraft(data: StudioData): unknown {
    data.creationDraft = null;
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
    const mediaType = (asText(payload.mediaType).trim().toLowerCase() || 'application/octet-stream').slice(0, 100);
    const encoded = asText(payload.data);
    if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) {
      throw new StudioError(`附件「${name}」的内容不是有效的上传数据。`, 'VALIDATION_ERROR');
    }
    const bytes = Buffer.from(encoded, 'base64');
    if (bytes.length > MAX_ATTACHMENT_BYTES) {
      throw new StudioError(`附件「${name}」超过单个 ${MAX_ATTACHMENT_BYTES / (1024 * 1024)} MB 上限。`, 'VALIDATION_ERROR');
    }
    const existingCount = data.creationDraft?.attachments.length ?? 0;
    if (existingCount >= MAX_CREATION_ATTACHMENTS) {
      throw new StudioError(`每次创作最多添加 ${MAX_CREATION_ATTACHMENTS} 个附件。`, 'VALIDATION_ERROR');
    }
    const now = this.now();
    let attachment: CreationAttachment;
    try {
      if (isImageMediaType(mediaType)) {
        const ref = await this.attachmentStore.saveImage({ data: new Uint8Array(bytes), mediaType, name });
        attachment = {
          id: this.makeId('attachment'),
          kind: 'image',
          name: clip(ref.name ?? name, 240),
          mediaType: ref.mediaType,
          uploadBytes: bytes.length,
          createdAt: now,
          image: clone(ref),
        };
      } else {
        const ref = await this.attachmentStore.saveFile({ data: new Uint8Array(bytes), name });
        attachment = {
          id: this.makeId('attachment'),
          kind: 'file',
          name: clip(ref.name ?? name, 240),
          mediaType,
          uploadBytes: bytes.length,
          createdAt: now,
          file: clone(ref),
        };
      }
    } catch (error) {
      throw new StudioError(`附件「${name}」无法使用：${(error as Error).message}`, 'VALIDATION_ERROR');
    }
    const draft: CreationDraft = data.creationDraft ?? {
      idea: '',
      roleId: null,
      channelIds: [],
      attachments: [],
      createdAt: now,
      updatedAt: now,
    };
    draft.attachments.push(attachment);
    draft.updatedAt = now;
    data.creationDraft = draft;
    return { attachmentId: attachment.id, attachment: clone(attachment) };
  }

  private removeAttachment(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = requiredText(payload.attachmentId, '附件 ID');
    const draft = data.creationDraft;
    const attachment = draft?.attachments.find(item => item.id === id);
    if (!draft || !attachment) throw new StudioError('找不到这个附件，请刷新后重试。', 'NOT_FOUND');
    draft.attachments = draft.attachments.filter(item => item.id !== id);
    draft.updatedAt = this.now();
    if (!draft.idea.trim() && !draft.attachments.length) data.creationDraft = null;
    return { attachmentId: id };
  }

  private completeCreation(data: StudioData, payload: Record<string, unknown>): unknown {
    const creation = this.creationRecord(data, payload);
    if (creation.archivedAt) throw new StudioError('已归档的创作请先恢复，再标记完成。', 'INVALID_STATE');
    if (!creation.executionSessionId) throw new StudioError('还没有开始执行，不能标记为已完成。', 'INVALID_STATE');
    if (!creation.completedAt) {
      creation.completedAt = this.now();
      creation.updatedAt = creation.completedAt;
    }
    return { creationId: creation.id, completedAt: creation.completedAt };
  }

  /** DSH execution-completion tool path: derive the creation from the calling execution session. */
  private completeExecution(data: StudioData, payload: Record<string, unknown>): unknown {
    const sessionId = requiredText(payload.sessionId, '执行会话');
    const creation = data.creations.find(item => item.executionSessionId === sessionId);
    if (!creation) throw new StudioError('当前会话不是雕龙阁的执行会话，不能标记创作完成。', 'NOT_FOUND');
    const alreadyCompleted = Boolean(creation.completedAt);
    const result = this.completeCreation(data, { creationId: creation.id }) as { creationId: string; completedAt: string };
    this.syncExecutionCompleted(data, creation, result.completedAt, alreadyCompleted);
    return { ...result, title: creation.brief?.title ?? '', alreadyCompleted };
  }

  private reopenCreation(data: StudioData, payload: Record<string, unknown>): unknown {
    const creation = this.creationRecord(data, payload);
    if (creation.archivedAt) throw new StudioError('已归档的创作请先恢复，再继续迭代。', 'INVALID_STATE');
    if (!creation.completedAt) throw new StudioError('这次创作当前没有标记为已完成。', 'INVALID_STATE');
    delete creation.completedAt;
    creation.updatedAt = this.now();
    return { creationId: creation.id };
  }

  private archiveCreation(data: StudioData, payload: Record<string, unknown>): unknown {
    const creation = this.creationRecord(data, payload);
    if (!creation.archivedAt) {
      creation.archivedAt = this.now();
      creation.updatedAt = creation.archivedAt;
    }
    return { creationId: creation.id, archivedAt: creation.archivedAt };
  }

  private restoreCreation(data: StudioData, payload: Record<string, unknown>): unknown {
    const creation = this.creationRecord(data, payload);
    if (creation.archivedAt) {
      delete creation.archivedAt;
      creation.updatedAt = this.now();
    }
    return { creationId: creation.id };
  }

  private deleteCreation(data: StudioData, payload: Record<string, unknown>): unknown {
    const creation = this.creationRecord(data, payload);
    if (!creation.archivedAt) throw new StudioError('请先归档这次创作，再删除记录。', 'INVALID_STATE');
    data.creations = data.creations.filter(item => item.id !== creation.id);
    return { creationId: creation.id, deleted: true };
  }

  /** Load an existing record's idea, Bot, platforms and attachments into a fresh draft. */
  private reuseCreation(data: StudioData, payload: Record<string, unknown>): unknown {
    const creation = this.creationRecord(data, payload);
    const current = data.creationDraft;
    if (current && (current.idea.trim() || current.attachments.length)) {
      throw new StudioError('已有草稿，请先清空或开始创作，再复用这条记录。', 'INVALID_STATE');
    }
    const now = this.now();
    const roleId = data.roles.some(role => role.id === creation.roleId) ? creation.roleId : null;
    const channelIds = creation.channelIds.filter(id => data.channels.some(channel => channel.id === id));
    const draft: CreationDraft = {
      idea: creation.idea,
      roleId,
      channelIds,
      attachments: clone(creation.attachments ?? []),
      createdAt: now,
      updatedAt: now,
    };
    data.creationDraft = draft;
    return { creationId: creation.id, draft: clone(draft) };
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
    data.roles = data.roles.filter(item => item.id !== role.id);
    if (data.creationDraft?.roleId === role.id) data.creationDraft.roleId = null;
    return { roleId: role.id };
  }

  private saveChannel(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = asText(payload.id ?? payload.channelId).trim();
    const existing = id ? data.channels.find(channel => channel.id === id) : undefined;
    if (id && !existing) throw new StudioError('找不到这个平台，请刷新后重试。', 'NOT_FOUND');
    const now = this.now();
    const channel: ChannelPack = existing ?? {
      id: this.makeId('channel'),
      name: '',
      platform: '',
      format: '',
      color: CHANNEL_COLORS[data.channels.length % CHANNEL_COLORS.length],
      context: '',
      revision: 0,
      updatedAt: now,
    };
    if (payload.name !== undefined || !existing) channel.name = clip(requiredText(payload.name, '平台名称'), 60);
    if (payload.platform !== undefined || !existing) channel.platform = clip(requiredText(payload.platform, '平台'), 60);
    if (payload.format !== undefined || !existing) channel.format = clip(requiredText(payload.format, '产物形态'), 60);
    if (payload.context !== undefined || !existing) channel.context = clip(requiredText(payload.context, '平台规则上下文'), 4000);
    if (payload.color !== undefined) channel.color = clip(asText(payload.color).trim() || channel.color, 30);
    channel.revision += 1;
    channel.updatedAt = now;
    if (!existing) data.channels.push(channel);
    return { channelId: channel.id, revision: channel.revision };
  }

  private deleteChannel(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = requiredText(payload.channelId ?? payload.id, '平台 ID');
    const channel = data.channels.find(item => item.id === id);
    if (!channel) throw new StudioError('找不到这个平台，请刷新后重试。', 'NOT_FOUND');
    if (data.channels.length <= 1) throw new StudioError('至少保留一个平台，不能删除最后一个。', 'INVALID_STATE');
    data.channels = data.channels.filter(item => item.id !== channel.id);
    if (data.creationDraft) data.creationDraft.channelIds = data.creationDraft.channelIds.filter(id => id !== channel.id);
    return { channelId: channel.id };
  }

  private publishSkill(data: StudioData, payload: Record<string, unknown>, fromMainApproval = false): unknown {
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
    this.supersedePendingPublish(data, skill.id, now);
    if (!fromMainApproval) {
      const job = data.jobs.find(item => item.skillId === skill.id && (item.kind === 'skill_authoring' || item.kind === 'skill_iteration'));
      if (job) this.notifyMain(`用户已在 Skill 页面直接发布 Skill「${skill.name}」为稳定 v${nextVersion}。请知悉，不需要再请求确认。`);
    }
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
    this.supersedePendingPublish(data, skill.id, now);
    return { skillId: skill.id, version: previous };
  }

  private deleteSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload);
    const bound = data.roles.find(role => role.skillIds.includes(skill.id));
    if (bound) throw new StudioError(`Skill 仍被 Bot「${bound.name}」使用，请先解绑后再删除。`, 'INVALID_STATE');
    this.supersedePendingPublish(data, skill.id, this.now());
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
      this.supersedePendingPublish(data, existing.id, now);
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
      this.supersedePendingPublish(data, existing.id, now);
      this.syncSkillSaved(data, payload, existing, false, now);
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
    this.syncSkillSaved(data, payload, skill, true, now);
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
   * The four generation Skills are built-in base capabilities: they are always
   * available to brief and execution sessions in addition to the Bot-bound
   * Skills. If a user edited/published one in Studio, that current copy wins.
   */
  private sessionSkills(data: StudioData, role: RoleProfile): Skill[] {
    const result: Skill[] = [];
    const add = (skill: Skill | undefined) => {
      if (!skill) return;
      if (result.some(item => item.id === skill.id || item.slug === skill.slug)) return;
      result.push(skill);
    };
    for (const builtin of builtinGenerationSkills(this.now())) {
      add(data.skills.find(skill => skill.id === builtin.id) ?? data.skills.find(skill => skill.slug === builtin.slug) ?? builtin);
    }
    for (const bound of this.roleSkills(data, role)) add(bound);
    return result;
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

  private briefFilePath(creationId: string): string {
    return path.join(this.rootDir, 'briefs', `${creationId}.md`);
  }

  private async writeBriefFile(creationId: string, title: string, content: string): Promise<string> {
    const file = this.briefFilePath(creationId);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `# ${title.trim()}\n\n${content.trim()}\n`, 'utf8');
    return file;
  }

  private sessionBridge(): AgentSessionBridge {
    if (!this.agentSessions) throw new StudioError('DSH 会话服务当前不可用，请检查 DSH 运行环境后重试。', 'MODEL_UNAVAILABLE');
    return this.agentSessions;
  }

  /** The Bot's saved model + reasoning route; an empty object follows DSH defaults. */
  private roleRoute(role: RoleProfile): { provider?: string; model?: string; reasoningEffort?: string } {
    const selection = role.model;
    if (!selection) return {};
    return {
      provider: selection.provider,
      model: selection.model,
      ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
    };
  }

  /** Stage one: start a native DSH task-brief session from the user's idea. */
  private async startBrief(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const idea = clip(requiredText(payload.idea, '创作想法'), 8000);
    const roleId = requiredText(payload.roleId, 'Bot');
    const role = data.roles.find(item => item.id === roleId);
    if (!role) throw new StudioError('找不到这个 Bot，请刷新后重试。', 'NOT_FOUND');
    const channelIds = [...new Set(asStringArray(payload.channelIds))];
    if (!channelIds.length) throw new StudioError('请至少选择一个平台。', 'VALIDATION_ERROR');
    const channels: ChannelPack[] = channelIds.map(id => {
      const channel = data.channels.find(item => item.id === id);
      if (!channel) throw new StudioError('选择的平台不存在，请刷新后重试。', 'VALIDATION_ERROR');
      return channel;
    });
    const pool = data.creationDraft?.attachments ?? [];
    const attachmentIds = payload.attachmentIds === undefined
      ? pool.map(attachment => attachment.id)
      : [...new Set(asStringArray(payload.attachmentIds))];
    const attachments: CreationAttachment[] = [];
    for (const id of attachmentIds) {
      const attachment = pool.find(item => item.id === id);
      if (!attachment) throw new StudioError('附件已更新，请刷新草稿后重试。', 'VALIDATION_ERROR');
      attachments.push(clone(attachment));
    }
    const sessions = this.sessionBridge();
    let result: { sessionId: string; agentPreset: string | null };
    try {
      result = await sessions.launchBrief({
        idea,
        role,
        skills: this.sessionSkills(data, role),
        channels,
        attachments: clone(attachments),
        ...this.roleRoute(role),
        agentPreset: role.execution.agentId,
      });
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`启动任务书会话失败：${(error as Error).message}`, 'MODEL_ERROR');
    }
    const now = this.now();
    const creation: CreationRecord = {
      id: this.makeId('creation'),
      idea,
      roleId: role.id,
      roleName: role.name,
      channelIds: channels.map(channel => channel.id),
      channelNames: channels.map(channel => channel.name),
      attachments: clone(attachments),
      briefSessionId: result.sessionId,
      briefAgentPreset: result.agentPreset ?? role.execution.agentId ?? null,
      brief: null,
      createdAt: now,
      updatedAt: now,
    };
    data.creations.unshift(creation);
    data.creations = data.creations.slice(0, MAX_CREATIONS);
    data.creationDraft = null;
    return { creationId: creation.id, sessionId: creation.briefSessionId };
  }

  /** Tool-only write path: the task-brief Agent submits or updates its draft. */
  private async submitBrief(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const sessionId = requiredText(payload.sessionId, '任务书会话');
    const creation = data.creations.find(item => item.briefSessionId === sessionId);
    if (!creation) throw new StudioError('当前会话不是雕龙阁任务书会话，无法保存任务书。', 'NOT_FOUND');
    if (creation.executionSessionId) {
      throw new StudioError('这次创作已确认并启动执行会话；如需新的调整，请回到雕龙阁发起新的创作。', 'INVALID_STATE');
    }
    const title = clip(requiredText(payload.title, '任务书标题'), 120);
    const content = clip(requiredText(payload.content, '任务书正文'), 16000);
    const now = this.now();
    creation.brief = { title, content, submittedAt: now };
    creation.updatedAt = now;
    await this.writeBriefFile(creation.id, title, content);
    this.syncBriefReady(data, creation, now);
    return { creationId: creation.id, title };
  }

  /** Stage two: the user confirmed or edited the task brief; start execution. */
  private async startExecution(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const creationId = requiredText(payload.creationId, '创作 ID');
    const creation = data.creations.find(item => item.id === creationId);
    if (!creation) throw new StudioError('找不到这次创作，请刷新后重试。', 'NOT_FOUND');
    if (creation.executionSessionId) throw new StudioError('这次创作已经启动执行会话，请直接在会话里继续。', 'INVALID_STATE');
    const title = clip(requiredText(payload.title, '任务书标题'), 120);
    const content = clip(requiredText(payload.content, '任务书正文'), 16000);
    const role = data.roles.find(item => item.id === creation.roleId);
    if (!role) throw new StudioError('这次创作使用的 Bot 已被删除，请重新发起创作。', 'NOT_FOUND');
    const channels: ChannelPack[] = creation.channelIds.map(id => {
      const channel = data.channels.find(item => item.id === id);
      if (!channel) throw new StudioError('这次创作选择的平台已被删除，请重新发起创作。', 'NOT_FOUND');
      return channel;
    });
    const briefFile = await this.writeBriefFile(creation.id, title, content);
    const sessions = this.sessionBridge();
    let result: { sessionId: string; agentPreset: string | null };
    try {
      result = await sessions.launchExecution({
        idea: creation.idea,
        brief: { title, content },
        briefFile,
        role,
        skills: this.sessionSkills(data, role),
        channels,
        attachments: clone(creation.attachments ?? []),
        ...this.roleRoute(role),
        agentPreset: role.execution.agentId,
      });
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`启动执行会话失败：${(error as Error).message}`, 'MODEL_ERROR');
    }
    const now = this.now();
    creation.brief = { title, content, submittedAt: creation.brief?.submittedAt ?? now };
    creation.executionSessionId = result.sessionId;
    creation.executionAgentPreset = result.agentPreset;
    creation.executedAt = now;
    creation.updatedAt = now;
    this.syncExecutionStarted(data, creation, result.sessionId, now);
    return { creationId: creation.id, sessionId: creation.executionSessionId };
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

  private assertMainCaller(data: StudioData, value: unknown): string {
    const sessionId = requiredText(value, '主 Bot 会话');
    if (!data.mainBot || data.mainBot.sessionId !== sessionId) {
      throw new StudioError('只有当前雕龙阁主 Bot 会话可以执行这个操作。', 'FORBIDDEN');
    }
    return sessionId;
  }

  private trimMainRecords(data: StudioData): void {
    if (data.jobs.length > 100) data.jobs = data.jobs.slice(0, 100);
    if (data.approvals.length > 100) data.approvals = data.approvals.slice(0, 100);
  }

  /** Register the in-process idle watcher for one worker turn. */
  private armWorkerWatch(jobId: string, sessionId: string): void {
    const watch = this.agentSessions?.watch;
    if (!watch) return;
    const generation = (this.watchGeneration.get(jobId) ?? 0) + 1;
    this.watchGeneration.set(jobId, generation);
    try {
      watch.call(this.agentSessions, sessionId, event => {
        void this.dispatch({ type: 'main.job.worker_event', payload: { jobId, generation, event } }).catch(() => {});
      });
    } catch {
      // Watching is supplemental; tool callbacks and snapshot remain authoritative.
    }
  }

  private async startMainBot(data: StudioData): Promise<unknown> {
    const sessions = this.sessionBridge();
    if (typeof sessions.launchMain !== 'function') {
      throw new StudioError('当前 DSH 不支持主 Bot 会话。', 'MODEL_UNAVAILABLE');
    }
    const selected = data.mainBot?.model ?? null;
    const route = selected ? {
      provider: selected.provider,
      model: selected.model,
      ...(selected.reasoningEffort ? { reasoningEffort: selected.reasoningEffort } : {}),
    } : {};
    const systemText = [buildMainBotSystemPrompt(), buildMainBotContext(data, this.memoryStore.core({}, 2600))].join('\n\n');
    let result: { sessionId: string; agentPreset: string | null; resumed: boolean };
    const hadMainBot = Boolean(data.mainBot);
    let replacement = false;
    try {
      if (data.mainBot) {
        try {
          result = await sessions.launchMain({ ...route, sessionId: data.mainBot.sessionId, systemText, greeting: buildMainGreeting() });
        } catch (error) {
          if (error instanceof AgentSessionError && error.code === 'SESSION_RESUME_FAILED') {
            result = await sessions.launchMain({ ...route, systemText, greeting: buildMainGreeting() });
            replacement = true;
          } else {
            throw error;
          }
        }
      } else {
        result = await sessions.launchMain({ ...route, systemText, greeting: buildMainGreeting() });
        replacement = true;
      }
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`启动主 Bot 失败：${(error as Error).message}`, 'MODEL_ERROR');
    }
    const now = this.now();
    if (data.mainBot && !replacement) {
      data.mainBot.sessionId = result.sessionId;
      data.mainBot.agentPreset = result.agentPreset;
      data.mainBot.updatedAt = now;
    } else {
      data.mainBot = {
        sessionId: result.sessionId,
        agentPreset: result.agentPreset,
        model: data.mainBot?.model ?? null,
        createdAt: now,
        updatedAt: now,
      };
    }
    return { sessionId: data.mainBot.sessionId, resumed: hadMainBot && !replacement, replaced: hadMainBot && replacement };
  }

  private async saveMainModel(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    if (!data.mainBot) throw new StudioError('请先启动主 Bot，再设置它的模型。', 'INVALID_STATE');
    if (!Object.prototype.hasOwnProperty.call(payload, 'model')) throw new StudioError('缺少主 Bot 模型配置。', 'VALIDATION_ERROR');
    const model = parseRoleModel(payload.model);
    const now = this.now();
    data.mainBot.model = model;
    data.mainBot.updatedAt = now;
    let applied = false;
    if (model && typeof this.agentSessions?.selectModel === 'function') {
      try {
        applied = await this.agentSessions.selectModel(data.mainBot.sessionId, {
          provider: model.provider,
          model: model.model,
          ...(model.reasoningEffort ? { reasoningEffort: model.reasoningEffort } : {}),
        });
      } catch {
        applied = false;
      }
    }
    return { model: model ? clone(model) : null, applied };
  }

  private async mainTaskStart(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const mainSessionId = this.assertMainCaller(data, payload.mainSessionId);
    const previousDraft = data.creationDraft;
    const result = await this.startBrief(data, {
      idea: payload.idea,
      roleId: payload.roleId,
      channelIds: payload.channelIds,
      attachmentIds: [],
    }) as { creationId: string; sessionId: string };
    data.creationDraft = previousDraft;
    const creation = data.creations.find(item => item.id === result.creationId);
    if (!creation) throw new StudioError('找不到刚创建的任务。', 'CORRUPT_STATE');
    const now = this.now();
    const firstLine = creation.idea.split(/\r?\n/).map(line => line.trim()).find(Boolean) ?? creation.idea;
    const job: MainJob = {
      id: this.makeId('job'),
      kind: 'brief',
      status: 'running',
      title: clip(`任务书 · ${firstLine}`, 100),
      mainSessionId,
      workerSessionId: creation.briefSessionId,
      creationId: creation.id,
      roleId: creation.roleId,
      roleName: creation.roleName,
      summary: '任务书会话已启动，等待工作 Bot 保存任务书。',
      createdAt: now,
      updatedAt: now,
    };
    data.jobs.unshift(job);
    this.trimMainRecords(data);
    this.armWorkerWatch(job.id, creation.briefSessionId);
    return { creationId: creation.id, jobId: job.id, sessionId: creation.briefSessionId };
  }

  private async mainTaskRevise(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    this.assertMainCaller(data, payload.mainSessionId);
    const creationId = requiredText(payload.creationId, '创作 ID');
    const creation = data.creations.find(item => item.id === creationId);
    if (!creation) throw new StudioError('找不到这次创作，请刷新后重试。', 'NOT_FOUND');
    if (creation.executionSessionId) throw new StudioError('这次创作已经启动执行，不能再修改任务书。', 'INVALID_STATE');
    const job = data.jobs.find(item => item.kind === 'brief' && item.creationId === creation.id);
    if (!job) throw new StudioError('这个创作不是主 Bot 发起的任务。', 'NOT_FOUND');
    const message = clip(requiredText(payload.message, '修改意见'), 8000);
    if (typeof this.agentSessions?.followup !== 'function') {
      throw new StudioError('当前 DSH 会话桥不支持发送消息。', 'MODEL_UNAVAILABLE');
    }
    let delivered = false;
    try {
      delivered = await this.agentSessions.followup(
        creation.briefSessionId,
        `[主 Bot 转达用户修改意见]\n${message}\n\n请按此修改任务书，完成后再次调用 creator_studio_brief_save 保存完整任务书。`,
      );
    } catch {
      delivered = false;
    }
    if (!delivered) throw new StudioError('任务书会话当前不可用，请重新发起任务或在原会话中继续。', 'INVALID_STATE');
    const now = this.now();
    job.status = 'running';
    job.updatedAt = now;
    job.summary = '已收到修改意见，正在更新任务书。';
    delete job.error;
    for (const approval of data.approvals) {
      if (approval.kind === 'execute' && approval.status === 'pending' && approval.creationId === creation.id) {
        approval.status = 'superseded';
        approval.decidedAt = now;
      }
    }
    this.armWorkerWatch(job.id, creation.briefSessionId);
    return { jobId: job.id, creationId: creation.id, sent: true };
  }

  private mainJobStatus(data: StudioData, payload: Record<string, unknown>): unknown {
    if (payload.mainSessionId !== undefined) this.assertMainCaller(data, payload.mainSessionId);
    const jobId = asText(payload.jobId).trim();
    if (jobId) {
      const job = data.jobs.find(item => item.id === jobId);
      if (!job) throw new StudioError('找不到这个主 Bot 任务，请刷新后重试。', 'NOT_FOUND');
      return { job: clone(job) };
    }
    return { jobs: clone(data.jobs), approvals: clone(data.approvals) };
  }

  private async mainWorkerEvent(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const jobId = asText(payload.jobId).trim();
    const generation = Number(payload.generation);
    const event = record(payload.event);
    if (!jobId || (this.watchGeneration.get(jobId) ?? 0) !== generation) return { ignored: true };
    const job = data.jobs.find(item => item.id === jobId);
    if (!job || (job.status !== 'running' && job.status !== 'waiting')) return { ignored: true };
    const now = this.now();
    if (event.kind === 'error' || event.kind === 'aborted') {
      const message = event.kind === 'aborted' ? '工作会话已中止。' : clip(asText(event.message).trim() || '工作会话运行失败。', 500);
      job.status = 'failed';
      job.error = message;
      job.lastEvent = message;
      job.updatedAt = now;
      this.notifyMain(`任务「${job.title}」的工作会话失败：${message} 请向用户说明，并询问是否重试或调整。`);
      return { jobId: job.id, status: job.status };
    }
    const text = clip(asText(event.text).trim(), 800);
    job.status = 'waiting';
    job.updatedAt = now;
    job.lastEvent = text || '工作会话本轮已停下，等待你的回复。';
    job.summary = text || '工作会话本轮已停下，等待你的回复。';
    this.notifyMain(`任务「${job.title}」的工作会话本轮已停下${text ? `：${text}` : '，正在等待你的回复'}。若它在向用户确认或提问，请转达用户；收到用户回答后，用对应的主 Bot 工具继续发送。`);
    return { jobId: job.id, status: job.status };
  }

  private async mainSkillStart(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const mainSessionId = this.assertMainCaller(data, payload.mainSessionId);
    const request = clip(requiredText(payload.request, 'Skill 需求'), 8000);
    const mode = asText(payload.mode).trim();
    if (mode && mode !== 'new' && mode !== 'iterate') throw new StudioError('Skill 模式无效。', 'VALIDATION_ERROR');
    const skillId = asText(payload.skillId).trim();
    if (mode === 'new' && skillId) throw new StudioError('新建 Skill 不能传 skillId。', 'VALIDATION_ERROR');
    if (mode === 'iterate' && !skillId) throw new StudioError('迭代 Skill 需要指定 skillId。', 'VALIDATION_ERROR');
    const skill = skillId ? this.skill(data, { skillId }) : undefined;
    const result = await this.startSkillAuthoring(data, {
      request,
      ...(skill ? { skillId: skill.id } : {}),
    }) as { sessionId: string; skillId?: string };
    const now = this.now();
    const job: MainJob = {
      id: this.makeId('job'),
      kind: skill ? 'skill_iteration' : 'skill_authoring',
      status: 'running',
      title: clip(skill ? `迭代 Skill · ${skill.name}` : '新建 Skill', 100),
      mainSessionId,
      workerSessionId: result.sessionId,
      ...(skill ? { skillId: skill.id, skillName: skill.name } : {}),
      summary: 'Skill 工作会话已启动。',
      createdAt: now,
      updatedAt: now,
    };
    data.jobs.unshift(job);
    this.trimMainRecords(data);
    this.armWorkerWatch(job.id, result.sessionId);
    return { jobId: job.id, sessionId: result.sessionId, ...(skill ? { skillId: skill.id } : {}) };
  }

  private async mainSkillFollowup(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    this.assertMainCaller(data, payload.mainSessionId);
    const jobId = asText(payload.jobId).trim();
    const skillId = asText(payload.skillId).trim();
    let job: MainJob | undefined;
    if (jobId) job = data.jobs.find(item => item.id === jobId);
    else if (skillId) job = data.jobs.find(item => item.skillId === skillId && (item.kind === 'skill_authoring' || item.kind === 'skill_iteration'));
    if (!job) throw new StudioError('找不到这个 Skill 工作会话，请刷新后重试。', 'NOT_FOUND');
    if (job.kind !== 'skill_authoring' && job.kind !== 'skill_iteration') throw new StudioError('这个任务不是 Skill 工作会话。', 'INVALID_STATE');
    if (!job.workerSessionId) throw new StudioError('这个 Skill 任务没有可用的工作会话。', 'INVALID_STATE');
    const message = clip(requiredText(payload.message, '修改意见'), 8000);
    if (typeof this.agentSessions?.followup !== 'function') {
      throw new StudioError('当前 DSH 会话桥不支持发送消息。', 'MODEL_UNAVAILABLE');
    }
    let delivered = false;
    try {
      delivered = await this.agentSessions.followup(job.workerSessionId, `[主 Bot 转达用户反馈]\n${message}\n\n请按用户反馈继续处理；修改完成后再次调用 creator_studio_skill_save 保存完整文件夹。`);
    } catch {
      delivered = false;
    }
    if (!delivered) throw new StudioError('Skill 工作会话当前不可用，请在原会话中继续。', 'INVALID_STATE');
    const now = this.now();
    job.status = 'running';
    job.updatedAt = now;
    job.summary = '已收到用户反馈，正在继续处理。';
    delete job.error;
    this.armWorkerWatch(job.id, job.workerSessionId);
    return { jobId: job.id, sent: true };
  }

  private async mainSkillCompare(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const mainSessionId = this.assertMainCaller(data, payload.mainSessionId);
    const skill = this.skill(data, payload);
    const task = clip(requiredText(payload.input, '测试任务'), 8000);
    const candidateA = this.compareCandidate(skill, payload.a, 'stable');
    const candidateB = this.compareCandidate(skill, payload.b, 'draft');
    if (skillFilesEqual(candidateA.files, candidateB.files)) {
      throw new StudioError('两个候选版本内容相同，请修改草稿或选择其他版本后再对比。', 'INVALID_STATE');
    }
    const now = this.now();
    const job: MainJob = {
      id: this.makeId('job'),
      kind: 'skill_compare',
      status: 'running',
      title: clip(`Skill 对比 · ${skill.name}`, 100),
      mainSessionId,
      skillId: skill.id,
      skillName: skill.name,
      summary: 'A/B 对比测试后台运行中。',
      createdAt: now,
      updatedAt: now,
    };
    data.jobs.unshift(job);
    this.trimMainRecords(data);
    const args: Record<string, unknown> = {
      skillId: skill.id,
      input: task,
      ...(payload.a !== undefined ? { a: payload.a } : {}),
      ...(payload.b !== undefined ? { b: payload.b } : {}),
      ...(payload.judge !== undefined ? { judge: payload.judge } : {}),
      ...(payload.criteria !== undefined ? { criteria: payload.criteria } : {}),
    };
    let tracked: Promise<void>;
    tracked = new Promise<void>(resolve => setTimeout(resolve, 0))
      .then(() => this.runSkillCompareJob(job.id, args))
      .catch(() => {})
      .finally(() => { this.background.delete(tracked); });
    this.background.add(tracked);
    return { jobId: job.id, status: 'running' };
  }

  private async runSkillCompareJob(jobId: string, payload: Record<string, unknown>): Promise<void> {
    try {
      const result = await this.compareSkill(this.data as StudioData, payload);
      await this.dispatch({ type: 'main.skill.compare_done', payload: { jobId, result } });
    } catch (error) {
      await this.dispatch({ type: 'main.skill.compare_failed', payload: { jobId, error: errorMessage(error) } }).catch(() => {});
    }
  }

  private mainCompareDone(data: StudioData, payload: Record<string, unknown>): unknown {
    const job = data.jobs.find(item => item.id === asText(payload.jobId).trim());
    if (!job) throw new StudioError('找不到这个 A/B 任务。', 'NOT_FOUND');
    const result = record(payload.result);
    const judge = record(result.judge);
    const now = this.now();
    const conclusion = clip(asText(judge.summary).trim() || (asText(judge.winner).trim() ? `评审结果 ${asText(judge.winner).trim()}` : '未启用评审'), 200);
    job.status = 'completed';
    job.compare = clone(result);
    job.summary = `A/B 已完成${conclusion ? `：${conclusion}` : ''}`;
    job.completedAt = now;
    job.updatedAt = now;
    delete job.error;
    this.notifyMain(`Skill「${job.skillName ?? ''}」的 A/B 已完成：${conclusion || '已生成对比结果'}。结果已保存在任务里，没有写回 Skill。请向用户汇报结论，并询问是否继续修改草稿或发布。`);
    return { jobId: job.id, status: job.status };
  }

  private mainCompareFailed(data: StudioData, payload: Record<string, unknown>): unknown {
    const job = data.jobs.find(item => item.id === asText(payload.jobId).trim());
    if (!job) throw new StudioError('找不到这个 A/B 任务。', 'NOT_FOUND');
    if (job.status !== 'running') return { jobId: job.id, ignored: true };
    const now = this.now();
    const message = clip(asText(payload.error).trim() || 'A/B 对比失败。', 500);
    job.status = 'failed';
    job.error = message;
    job.updatedAt = now;
    this.notifyMain(`Skill「${job.skillName ?? ''}」的 A/B 失败：${message} 没有写回 Skill；请向用户说明并询问是否重试。`);
    return { jobId: job.id, status: job.status };
  }

  private mainRequestPublish(data: StudioData, payload: Record<string, unknown>): unknown {
    this.assertMainCaller(data, payload.mainSessionId);
    const skill = this.skill(data, payload);
    const stable = skill.versions.find(version => version.version === skill.stableVersion);
    if (!stable) throw new StudioError('Skill 的稳定版本记录缺失，无法发布。', 'CORRUPT_STATE');
    if (!skill.draftFiles.length) throw new StudioError('Skill 内容不能为空。', 'VALIDATION_ERROR');
    if (skillFilesEqual(skill.draftFiles, stable.files)) {
      throw new StudioError('草稿与 stable 没有差异，无需发布。', 'INVALID_STATE');
    }
    const now = this.now();
    for (const approval of data.approvals) {
      if (approval.kind === 'publish' && approval.status === 'pending' && approval.skillId === skill.id) {
        approval.status = 'superseded';
        approval.decidedAt = now;
      }
    }
    const requestedJobId = asText(payload.jobId).trim();
    const related = (requestedJobId ? data.jobs.find(job => job.id === requestedJobId) : undefined)
      ?? data.jobs.find(job => job.skillId === skill.id && (job.kind === 'skill_authoring' || job.kind === 'skill_iteration'));
    const approval: MainApproval = {
      id: this.makeId('approval'),
      kind: 'publish',
      status: 'pending',
      title: `发布 Skill《${clip(skill.name, 60)}》`,
      detail: `将草稿发布为稳定版本（当前 stable v${skill.stableVersion}）。`,
      contentDigest: skillDraftDigest(skill),
      createdAt: now,
      skillId: skill.id,
      ...(related ? { jobId: related.id } : {}),
    };
    data.approvals.unshift(approval);
    this.trimMainRecords(data);
    return { approvalId: approval.id, title: approval.title };
  }

  private async decideMainApproval(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const approvalId = requiredText(payload.approvalId, '确认卡 ID');
    const approval = data.approvals.find(item => item.id === approvalId);
    if (!approval) throw new StudioError('找不到这张确认卡，请刷新后重试。', 'NOT_FOUND');
    if (approval.status !== 'pending') throw new StudioError('这张确认卡已经处理，请刷新页面。', 'INVALID_STATE');
    if (typeof payload.approved !== 'boolean') throw new StudioError('请明确批准或拒绝这张确认卡。', 'VALIDATION_ERROR');
    const now = this.now();
    if (!payload.approved) {
      approval.status = 'rejected';
      approval.decidedAt = now;
      if (approval.jobId) {
        const job = data.jobs.find(item => item.id === approval.jobId);
        if (job && job.kind === 'brief' && job.status === 'awaiting_confirmation') {
          job.status = 'waiting';
          job.updatedAt = now;
          job.summary = '用户暂未确认执行；任务书仍可继续修改。';
        }
      }
      this.notifyMain(`用户拒绝了确认卡「${approval.title}」。没有执行下一步；任务书或草稿仍然保留，可以根据用户后续意见继续调整。`);
      return { approvalId: approval.id, status: approval.status };
    }
    if (approval.kind === 'execute') {
      const creation = data.creations.find(item => item.id === approval.creationId);
      if (!creation) throw new StudioError('这次创作已不存在，无法执行。', 'NOT_FOUND');
      if (!creation.brief) throw new StudioError('任务书尚未保存，无法执行。', 'INVALID_STATE');
      if (briefDigest(creation) !== approval.contentDigest) {
        approval.status = 'superseded';
        approval.decidedAt = now;
        this.notifyMain(`确认卡「${approval.title}」对应的任务书已经变化，旧卡已失效，未启动执行。请让用户查看最新任务书并重新确认。`);
        return { approvalId: approval.id, status: approval.status, stale: true };
      }
      approval.status = 'approved';
      approval.decidedAt = now;
      const started = await this.startExecution(data, {
        creationId: creation.id,
        title: creation.brief.title,
        content: creation.brief.content,
      }) as { sessionId: string };
      const job = data.jobs.find(item => item.kind === 'brief' && item.creationId === creation.id);
      if (job) {
        try {
          await this.memoryStore.save({
            kind: 'decision',
            scope: 'bot',
            scopeId: creation.roleId,
            text: `已确认任务《${clip(creation.brief.title, 100)}》（Bot：${creation.roleName}；平台：${creation.channelNames.join('、')}）。`,
            status: 'active',
            pinned: false,
            enabled: true,
          }, {
            ...(data.mainBot ? { sourceSessionId: data.mainBot.sessionId } : {}),
            sourceJobId: job.id,
            formedBy: 'host_decision',
          });
        } catch {
          // Remembering a confirmed decision is best-effort and must never block execution.
        }
      }
      return { approvalId: approval.id, status: approval.status, executionSessionId: started.sessionId, creationId: creation.id };
    }
    const skill = this.skill(data, { skillId: approval.skillId });
    if (skillDraftDigest(skill) !== approval.contentDigest) {
      approval.status = 'superseded';
      approval.decidedAt = now;
      this.notifyMain(`确认卡「${approval.title}」对应的 Skill 草稿已经变化，旧卡已失效，未发布。请让用户查看最新草稿并重新确认。`);
      return { approvalId: approval.id, status: approval.status, stale: true };
    }
    approval.status = 'approved';
    approval.decidedAt = now;
    const published = this.publishSkill(data, { skillId: skill.id }, true) as { version: number };
    const relatedJob = (approval.jobId ? data.jobs.find(job => job.id === approval.jobId) : undefined)
      ?? data.jobs.find(job => job.skillId === skill.id && (job.kind === 'skill_authoring' || job.kind === 'skill_iteration'));
    try {
      await this.memoryStore.save({
        kind: 'decision',
        scope: 'skill',
        scopeId: skill.id,
        text: `已确认发布 Skill《${clip(skill.name, 100)}》为稳定 v${published.version}。`,
        status: 'active',
        pinned: false,
        enabled: true,
      }, {
        ...(data.mainBot ? { sourceSessionId: data.mainBot.sessionId } : {}),
        ...(relatedJob ? { sourceJobId: relatedJob.id } : {}),
        formedBy: 'host_decision',
      });
    } catch {
      // Recording the confirmed decision must never turn a completed publish into a failure.
    }
    this.notifyMain(`用户已确认发布 Skill「${skill.name}」，现已是稳定版 v${published.version}。请告诉用户；如需要，可以回顾这次改动。`);
    return { approvalId: approval.id, status: approval.status, skillId: skill.id, version: published.version };
  }

  private syncBriefReady(data: StudioData, creation: CreationRecord, now: string): void {
    const job = data.jobs.find(item => item.kind === 'brief' && item.creationId === creation.id);
    if (!job) return;
    const title = creation.brief?.title ?? '任务书';
    job.status = 'awaiting_confirmation';
    job.updatedAt = now;
    job.summary = `任务书《${clip(title, 80)}》已保存，等待用户确认。`;
    delete job.error;
    for (const approval of data.approvals) {
      if (approval.kind === 'execute' && approval.status === 'pending' && approval.creationId === creation.id) {
        approval.status = 'superseded';
        approval.decidedAt = now;
      }
    }
    const approval: MainApproval = {
      id: this.makeId('approval'),
      kind: 'execute',
      status: 'pending',
      title: `开始创作《${clip(title, 80)}》`,
      detail: `Bot：${creation.roleName} · 平台：${creation.channelNames.join('、')}`,
      contentDigest: briefDigest(creation),
      createdAt: now,
      creationId: creation.id,
      jobId: job.id,
    };
    data.approvals.unshift(approval);
    this.trimMainRecords(data);
    this.notifyMain(`任务书《${title}》已保存，等待用户在雕龙阁「主 Bot」页确认开始创作。请提醒用户确认；用户点击前不要启动执行。`);
  }

  private syncExecutionStarted(data: StudioData, creation: CreationRecord, sessionId: string, now: string): void {
    const briefJob = data.jobs.find(item => item.kind === 'brief' && item.creationId === creation.id);
    if (!briefJob) return;
    const title = creation.brief?.title ?? '任务书';
    briefJob.status = 'completed';
    briefJob.completedAt = briefJob.completedAt ?? now;
    briefJob.updatedAt = now;
    briefJob.summary = `任务书《${clip(title, 80)}》已确认并进入执行。`;
    delete briefJob.error;
    for (const approval of data.approvals) {
      if (approval.kind === 'execute' && approval.status === 'pending' && approval.creationId === creation.id) {
        approval.status = 'superseded';
        approval.decidedAt = now;
      }
    }
    const existing = data.jobs.find(item => item.kind === 'execution' && item.creationId === creation.id);
    const job: MainJob = existing ?? {
      id: this.makeId('job'),
      kind: 'execution',
      status: 'running',
      title: clip(`执行 · ${title}`, 100),
      mainSessionId: briefJob.mainSessionId,
      workerSessionId: sessionId,
      creationId: creation.id,
      roleId: creation.roleId,
      roleName: creation.roleName,
      summary: '执行会话已启动。',
      createdAt: now,
      updatedAt: now,
    };
    if (existing) {
      existing.status = 'running';
      existing.workerSessionId = sessionId;
      existing.updatedAt = now;
      existing.summary = '执行会话已启动。';
      delete existing.error;
      delete existing.completedAt;
    } else {
      data.jobs.unshift(job);
    }
    this.trimMainRecords(data);
    this.armWorkerWatch(job.id, sessionId);
    this.notifyMain(`用户已确认《${title}》，已启动 Bot「${creation.roleName}」的执行会话。执行完成后你会收到通知。`);
  }

  private syncExecutionCompleted(data: StudioData, creation: CreationRecord, completedAt: string | undefined, alreadyCompleted: boolean): void {
    const job = data.jobs.find(item => item.kind === 'execution' && item.creationId === creation.id);
    if (!job || job.status === 'completed') return;
    const title = creation.brief?.title ?? '执行任务';
    job.status = 'completed';
    job.completedAt = completedAt ?? this.now();
    job.updatedAt = job.completedAt;
    job.summary = `任务《${clip(title, 80)}》已标记完成。`;
    delete job.error;
    if (!alreadyCompleted) {
      this.notifyMain(`执行任务《${title}》已由工作会话标记完成。请向用户汇报实际交付物和未解决项；稿件与产物仍在原生会话里。`);
    }
  }

  private syncSkillSaved(data: StudioData, payload: Record<string, unknown>, skill: Skill, created: boolean, now: string): void {
    const sessionId = asText(payload.sessionId).trim();
    if (!sessionId) return;
    const job = data.jobs.find(item => item.workerSessionId === sessionId && (item.kind === 'skill_authoring' || item.kind === 'skill_iteration'));
    if (!job) return;
    job.skillId = skill.id;
    job.skillName = skill.name;
    job.status = 'completed';
    job.completedAt = now;
    job.updatedAt = now;
    delete job.error;
    job.summary = `已保存 Skill 草稿「${skill.name}」${created ? '（新建）' : '（更新）'}，stable v${skill.stableVersion}。`;
    this.notifyMain(`Skill 草稿「${skill.name}」已保存${created ? '（新建）' : '（更新）'}。如用户要发布，调用 creator_studio_main_request_publish 创建确认卡；用户要修改就继续向同一工作会话转达反馈。`);
  }

  private async memorySave(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const fromMainTool = payload.mainSessionId !== undefined;
    if (fromMainTool) this.assertMainCaller(data, payload.mainSessionId);
    const input: Record<string, unknown> = { ...payload };
    delete input.mainSessionId;
    delete input.sourceJobId;
    delete input.userMessage;
    let formedBy: 'user' | 'main_bot' = fromMainTool ? 'main_bot' : 'user';
    if (fromMainTool) {
      // The tool layer forwards the latest real user message. Only an explicit
      // remember request activates a main-Bot memory; everything else is a candidate.
      const explicit = hasExplicitRememberCue(asText(payload.userMessage));
      input.status = explicit ? 'active' : 'candidate';
      input.enabled = explicit;
      if (!explicit) input.pinned = false;
      formedBy = 'main_bot';
    }
    try {
      return await this.memoryStore.save(input, {
        ...(asText(payload.mainSessionId).trim() ? { sourceSessionId: asText(payload.mainSessionId).trim() } : {}),
        ...(asText(payload.sourceJobId).trim() ? { sourceJobId: asText(payload.sourceJobId).trim() } : {}),
        formedBy,
      });
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }

  private async memoryUpdate(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    if (payload.mainSessionId !== undefined) this.assertMainCaller(data, payload.mainSessionId);
    const memoryId = requiredText(payload.memoryId ?? payload.id, '记忆 ID');
    const patch: Record<string, unknown> = { ...payload };
    delete patch.memoryId;
    delete patch.id;
    delete patch.mainSessionId;
    try {
      return { entry: await this.memoryStore.update(memoryId, patch) };
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }

  private async memoryRemove(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    if (payload.mainSessionId !== undefined) this.assertMainCaller(data, payload.mainSessionId);
    try {
      return await this.memoryStore.remove(requiredText(payload.memoryId ?? payload.id, '记忆 ID'));
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }

  private async memoryConfirm(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    if (payload.mainSessionId !== undefined) this.assertMainCaller(data, payload.mainSessionId);
    try {
      return await this.memoryStore.confirm(requiredText(payload.memoryId ?? payload.id, '记忆 ID'));
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }

  private async memorySearch(payload: Record<string, unknown>): Promise<unknown> {
    if (payload.mainSessionId !== undefined) this.assertMainCaller(this.data as StudioData, payload.mainSessionId);
    try {
      const entries = await this.memoryStore.search(payload.query ?? '', {
        ...(payload.scope !== undefined ? { scope: payload.scope } : {}),
        ...(payload.scopeId !== undefined ? { scopeId: payload.scopeId } : {}),
        ...(payload.limit !== undefined ? { limit: payload.limit } : {}),
      });
      return { entries };
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }

  private async memorySuggest(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    if (payload.mainSessionId !== undefined) this.assertMainCaller(data, payload.mainSessionId);
    const input: Record<string, unknown> = { ...payload };
    delete input.mainSessionId;
    delete input.sourceJobId;
    try {
      return await this.memoryStore.suggest(input, {
        ...(asText(payload.mainSessionId).trim() ? { sourceSessionId: asText(payload.mainSessionId).trim() } : {}),
        ...(asText(payload.sourceJobId).trim() ? { sourceJobId: asText(payload.sourceJobId).trim() } : {}),
        formedBy: 'main_bot',
      });
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }

  private async memoryImport(payload: Record<string, unknown>): Promise<unknown> {
    try {
      return await this.memoryStore.importEntries(payload.data ?? payload.export ?? payload, payload.mode);
    } catch (error) {
      memoryErrorToStudio(error);
    }
  }

  /** Wait for Host-scheduled A/B jobs; used by tests and shutdown coordinators. */
  async waitForBackground(): Promise<void> {
    while (this.background.size) await Promise.allSettled([...this.background]);
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function memoryErrorToStudio(error: unknown): never {
  if (error instanceof MemoryError) throw new StudioError(error.message, error.code);
  throw error;
}

export type { ChannelPack };
