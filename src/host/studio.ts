import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  ActionRequest,
  ActionResponse,
  ChannelPack,
  CreationRecord,
  ExecutionCatalog,
  RoleProfile,
  Skill,
  SkillFile,
  StudioData,
  TextModelSelection,
  TokenUsage,
} from '../shared/types';
import { AgentSessionError, type AgentSessionBridge } from './agent-session';
import { unavailableExecutionCatalog, type ExecutionBridge } from './execution';
import type { LlmBridge } from './llm';
import { createSeedData } from './seed';
import {
  prepareSkillFolder,
  renderSkillFolderForPrompt,
  skillFilesEqual,
  SkillFolderError,
} from './skill-folder';
import { DSH_ENVIRONMENT_ID } from '../shared/constants';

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

function validRole(value: unknown): boolean {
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

function validCreation(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  return (
    typeof item.id === 'string' && typeof item.idea === 'string'
    && typeof item.roleId === 'string' && typeof item.roleName === 'string'
    && Array.isArray(item.channelIds) && item.channelIds.every((id: unknown) => typeof id === 'string')
    && Array.isArray(item.channelNames) && item.channelNames.every((name: unknown) => typeof name === 'string')
    && typeof item.briefSessionId === 'string'
    && (item.briefAgentPreset === null || typeof item.briefAgentPreset === 'string')
    && validBrief(item.brief)
    && (item.executionSessionId === undefined || typeof item.executionSessionId === 'string')
    && (item.executionAgentPreset === undefined || item.executionAgentPreset === null || typeof item.executionAgentPreset === 'string')
    && (item.executedAt === undefined || typeof item.executedAt === 'string')
    && typeof item.createdAt === 'string' && typeof item.updatedAt === 'string'
  );
}

function isStudioData(value: unknown): boolean {
  const item = recordShape(value);
  if (!item) return false;
  const settings = recordShape(item.settings);
  const textModel = settings && settings.textModel !== null ? recordShape(settings.textModel) : null;
  return (
    item.version === 6
    && Array.isArray(item.roles) && item.roles.every(validRole)
    && Array.isArray(item.skills) && item.skills.every(validSkill)
    && Array.isArray(item.channels) && item.channels.every(validChannel)
    && Array.isArray(item.creations) && item.creations.every(validCreation)
    && Boolean(settings)
    && (settings!.textModel === null || Boolean(textModel)
      && typeof textModel!.provider === 'string' && typeof textModel!.model === 'string' && typeof textModel!.label === 'string')
  );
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
  readonly stateFile: string;
  private readonly clock: () => number;
  private readonly makeId: IdFactory;
  private readonly llm: LlmBridge | null;
  private readonly agentSessions: AgentSessionBridge | null;
  private readonly execution: ExecutionBridge | null;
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
      const raw = await readFile(this.stateFile, 'utf8');
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new StudioError('本地数据文件不是有效的 JSON。', 'CORRUPT_STATE');
      }
      if (!isStudioData(parsed)) throw new StudioError('本地数据文件结构不受支持，请备份后重置数据。', 'CORRUPT_STATE');
      this.data = parsed as StudioData;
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
    return { ...clone(data), executionCatalog: await this.executionCatalog() };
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
      const result = await this.applyAction(next, action.type, record(action.payload));
      await this.persist(next);
      this.data = next;
      return { snapshot: await this.view(next), result: result === undefined ? null : result };
    });
  }

  private skill(data: StudioData, payload: Record<string, unknown>): Skill {
    const id = requiredText(payload.skillId ?? payload.id, 'Skill ID');
    const skill = data.skills.find(item => item.id === id);
    if (!skill) throw new StudioError('找不到这个 Skill，请刷新后重试。', 'NOT_FOUND');
    return skill;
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
      case 'model.text.save':
        return this.saveTextModel(data, payload);
      case 'creation.start':
        return this.startBrief(data, payload);
      case 'brief.submit':
        return this.submitBrief(data, payload);
      case 'creation.execute':
        return this.startExecution(data, payload);
      default:
        throw new StudioError(`未知操作：${type}`, 'UNKNOWN_ACTION');
    }
  }

  private async modelCatalog(): Promise<unknown> {
    if (!this.llm) return { available: false, providers: [], default: null, failures: [] };
    return this.llm.catalog();
  }

  private saveTextModel(data: StudioData, payload: Record<string, unknown>): unknown {
    const provider = requiredText(payload.provider, '模型服务');
    const model = requiredText(payload.model, '模型');
    const label = clip(asText(payload.label).trim() || model, 100);
    const textModel: TextModelSelection = { provider, model, label };
    data.settings.textModel = textModel;
    return { textModel };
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
    return { roleId: role.id };
  }

  private saveChannel(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = asText(payload.id ?? payload.channelId).trim();
    const existing = id ? data.channels.find(channel => channel.id === id) : undefined;
    if (id && !existing) throw new StudioError('找不到这个渠道，请刷新后重试。', 'NOT_FOUND');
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
    if (payload.name !== undefined || !existing) channel.name = clip(requiredText(payload.name, '渠道名称'), 60);
    if (payload.platform !== undefined || !existing) channel.platform = clip(requiredText(payload.platform, '平台'), 60);
    if (payload.format !== undefined || !existing) channel.format = clip(requiredText(payload.format, '产物形态'), 60);
    if (payload.context !== undefined || !existing) channel.context = clip(requiredText(payload.context, '渠道规则上下文'), 4000);
    if (payload.color !== undefined) channel.color = clip(asText(payload.color).trim() || channel.color, 30);
    channel.revision += 1;
    channel.updatedAt = now;
    if (!existing) data.channels.push(channel);
    return { channelId: channel.id, revision: channel.revision };
  }

  private deleteChannel(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = requiredText(payload.channelId ?? payload.id, '渠道 ID');
    const channel = data.channels.find(item => item.id === id);
    if (!channel) throw new StudioError('找不到这个渠道，请刷新后重试。', 'NOT_FOUND');
    if (data.channels.length <= 1) throw new StudioError('至少保留一个渠道，不能删除最后一个。', 'INVALID_STATE');
    data.channels = data.channels.filter(item => item.id !== channel.id);
    return { channelId: channel.id };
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
    skill.updatedAt = this.now();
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
    const selection = _data.settings.textModel;
    if (!selection) throw new StudioError('尚未选择文本模型。请先在「模型与渠道」选择 DSH 模型。', 'MODEL_NOT_CONFIGURED');
    if (!this.agentSessions) throw new StudioError('DSH Agent Session 服务当前不可用，请检查 DSH 运行环境后重试。', 'MODEL_UNAVAILABLE');
    const judgeEnabled = payload.judge !== false;
    const criteria = clip(asText(payload.criteria).trim() || '目标达成、清晰度、可执行性、与 Skill 约束的一致性', 1500);
    const call = (taskKind: 'skill-a' | 'skill-b' | 'skill-judge', system: string, user: string) => this.agentSessions!.run({
      task: taskKind,
      agentPreset: null,
      provider: selection.provider,
      model: selection.model,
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

  private sessionSetup(data: StudioData): { selection: TextModelSelection; sessions: AgentSessionBridge } {
    const selection = data.settings.textModel;
    if (!selection) throw new StudioError('尚未选择文本模型。请先在「模型与渠道」选择 DSH 模型。', 'MODEL_NOT_CONFIGURED');
    if (!this.agentSessions) throw new StudioError('DSH 会话服务当前不可用，请检查 DSH 运行环境后重试。', 'MODEL_UNAVAILABLE');
    return { selection, sessions: this.agentSessions };
  }

  /** Stage one: start a native DSH task-brief session from the user's idea. */
  private async startBrief(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const idea = clip(requiredText(payload.idea, '创作想法'), 8000);
    const roleId = requiredText(payload.roleId, 'Bot');
    const role = data.roles.find(item => item.id === roleId);
    if (!role) throw new StudioError('找不到这个 Bot，请刷新后重试。', 'NOT_FOUND');
    const channelIds = [...new Set(asStringArray(payload.channelIds))];
    if (!channelIds.length) throw new StudioError('请至少选择一个渠道。', 'VALIDATION_ERROR');
    const channels: ChannelPack[] = channelIds.map(id => {
      const channel = data.channels.find(item => item.id === id);
      if (!channel) throw new StudioError('选择的渠道不存在，请刷新后重试。', 'VALIDATION_ERROR');
      return channel;
    });
    const { selection, sessions } = this.sessionSetup(data);
    let result: { sessionId: string; agentPreset: string | null };
    try {
      result = await sessions.launchBrief({
        idea,
        role,
        skills: this.roleSkills(data, role),
        channels,
        provider: selection.provider,
        model: selection.model,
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
      briefSessionId: result.sessionId,
      briefAgentPreset: result.agentPreset ?? role.execution.agentId ?? null,
      brief: null,
      createdAt: now,
      updatedAt: now,
    };
    data.creations.unshift(creation);
    data.creations = data.creations.slice(0, MAX_CREATIONS);
    return { creationId: creation.id, sessionId: creation.briefSessionId };
  }

  /** Tool-only write path: the task-brief Agent submits or updates its draft. */
  private submitBrief(data: StudioData, payload: Record<string, unknown>): unknown {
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
      if (!channel) throw new StudioError('这次创作选择的渠道已被删除，请重新发起创作。', 'NOT_FOUND');
      return channel;
    });
    const { selection, sessions } = this.sessionSetup(data);
    let result: { sessionId: string; agentPreset: string | null };
    try {
      result = await sessions.launchExecution({
        idea: creation.idea,
        brief: { title, content },
        role,
        skills: this.roleSkills(data, role),
        channels,
        provider: selection.provider,
        model: selection.model,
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
    return { creationId: creation.id, sessionId: creation.executionSessionId };
  }

  private async startSkillAuthoring(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const skillId = asText(payload.skillId ?? payload.id).trim();
    const skill = skillId ? this.skill(data, { skillId }) : undefined;
    const { selection, sessions } = this.sessionSetup(data);
    try {
      const result = await sessions.launchSkillAuthoring({
        ...(skill ? { skill } : {}),
        provider: selection.provider,
        model: selection.model,
        agentPreset: null,
      });
      return { sessionId: result.sessionId, ...(skill ? { skillId: skill.id } : {}) };
    } catch (error) {
      if (error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`启动 Skill 创作会话失败：${(error as Error).message}`, 'MODEL_ERROR');
    }
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export type { ChannelPack };
