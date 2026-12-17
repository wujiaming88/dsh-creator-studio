import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  ActionRequest,
  ActionResponse,
  Activity,
  Approval,
  ChannelPack,
  ExportFile,
  ExportMediaFile,
  ExportRecord,
  GenerationSessionTrace,
  MediaCapability,
  MediaGeneration,
  ModelProfile,
  Project,
  RoleProfile,
  Skill,
  StudioData,
  TextModelSelection,
  TokenUsage,
  Workflow,
  WorkflowStep,
  ExecutionCatalog,
} from '../shared/types';
import { charCount, countErrors, clip, evaluateProject } from './generator';
import { generateWithModel, parseJsonObject } from './model-generation';
import { LlmCallError, type LlmBridge } from './llm';
import { AgentSessionError, type AgentSessionBridge } from './agent-session';
import { buildPublishExport } from './publish-export';
import { buildZip } from './publish-archive';
import { MediaCallError, mediaExtension, mediaMime, type MediaBridge, type MediaCall, type MediaSubmission } from './media';
import { createSeedData } from './seed';
import { createRun, defaultWorkflows, findWorkflow, isWorkflowKind, refreshRun, workflowForProject } from './workflow';
import { unavailableExecutionCatalog, type ExecutionBridge } from './execution';
import { DSH_ENVIRONMENT_ID } from '../shared/constants';

export type IdFactory = (prefix: string) => string;

export interface StudioEngineOptions {
  rootDir: string;
  /** Injectable clock for deterministic tests and reproducible audits. */
  now?: () => number;
  makeId?: IdFactory;
  /** Optional bridge to DSH's model services. Absent means text generation is unavailable. */
  llm?: LlmBridge | null;
  /** Optional real DSH Agent Session boundary used for all generation and Skill evaluation. */
  agentSessions?: AgentSessionBridge | null;
  /** Optional direct REST bridge for the initial Ark media Skills. */
  media?: MediaBridge | null;
  /** Optional bridge to the host's execution environments and Agent directory. */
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

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function asText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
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

function isStudioData(value: unknown): boolean {
  const item = record(value);
  return (
    item.version === 5 &&
    Array.isArray(item.roles) &&
    (item.roles as any[]).every(role => (
      role && typeof role.id === 'string' && typeof role.name === 'string'
      && typeof role.instructions === 'string' && Array.isArray(role.skillIds)
      && typeof role.execution?.environmentId === 'string'
      && (role.execution.agentId === null || typeof role.execution.agentId === 'string')
    )) &&
    Array.isArray(item.skills) &&
    Array.isArray(item.channels) &&
    (item.channels as any[]).every(channel => (
      channel && typeof channel.id === 'string' && typeof channel.name === 'string'
      && typeof channel.platform === 'string' && typeof channel.format === 'string'
      && typeof channel.context === 'string' && typeof channel.color === 'string'
    )) &&
    Array.isArray(item.workflows) &&
    Array.isArray(item.models) &&
    Array.isArray(item.projects) &&
    Array.isArray(item.runs) &&
    Array.isArray(item.activities) &&
    Array.isArray(item.exports)
  );
}

function safeFilePart(value: string): string {
  const base = path.basename(value);
  if (!base || base !== value || base.includes('..')) throw new StudioError('导出文件名不安全。');
  return base;
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

const MEDIA_LABELS: Record<MediaCapability, string> = { image: '图像', video: '视频', audio: '音频', '3d': '3D' };

function asStudioError(error: unknown): Error {
  if (error instanceof MediaCallError) return new StudioError(error.message, error.code);
  if (error instanceof Error) return error;
  return new StudioError('媒体生成失败，请稍后重试。', 'MEDIA_ERROR');
}

function totalSessionUsage(sessions: GenerationSessionTrace[]): TokenUsage | undefined {
  const usages = sessions.map(session => session.usage).filter((usage): usage is TokenUsage => Boolean(usage));
  if (!usages.length) return undefined;
  const inputTokens = usages.reduce((sum, usage) => sum + Number(usage.inputTokens ?? 0), 0);
  const outputTokens = usages.reduce((sum, usage) => sum + Number(usage.outputTokens ?? 0), 0);
  const totalTokens = usages.reduce((sum, usage) => sum + Number(usage.totalTokens ?? (usage.inputTokens + usage.outputTokens)), 0);
  return { inputTokens, outputTokens, totalTokens };
}

export class StudioEngine {
  readonly rootDir: string;
  readonly stateFile: string;
  readonly exportsDir: string;
  readonly mediaDir: string;
  private readonly clock: () => number;
  private readonly makeId: IdFactory;
  private readonly llm: LlmBridge | null;
  private readonly agentSessions: AgentSessionBridge | null;
  private readonly media: MediaBridge | null;
  private readonly execution: ExecutionBridge | null;
  private data: StudioData | null = null;
  private initPromise: Promise<void> | null = null;
  private pending: Promise<unknown> = Promise.resolve();

  constructor(options: StudioEngineOptions) {
    this.rootDir = options.rootDir;
    this.stateFile = path.join(options.rootDir, 'studio.json');
    this.exportsDir = path.join(options.rootDir, 'exports');
    this.mediaDir = path.join(options.rootDir, 'media');
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? defaultMakeId;
    this.llm = options.llm ?? null;
    this.agentSessions = options.agentSessions ?? null;
    this.media = options.media ?? null;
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
        throw new StudioError('本地工作区数据文件不是有效的 JSON。', 'CORRUPT_STATE');
      }
      if (!isStudioData(parsed)) throw new StudioError('本地工作区数据文件结构不受支持。', 'CORRUPT_STATE');
      this.data = parsed as StudioData;
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw new StudioError(`读取本地工作区失败：${(error as Error).message}`, 'IO_ERROR');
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
    this.pending = run.then(
      () => undefined,
      () => undefined,
    );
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

  private log(data: StudioData, kind: Activity['kind'], text: string, projectId?: string): void {
    data.activities.unshift({
      id: this.makeId('act'),
      kind,
      text,
      at: this.now(),
      ...(projectId ? { projectId } : {}),
    });
    data.activities = data.activities.slice(0, 60);
  }

  private project(data: StudioData, payload: Record<string, unknown>): Project {
    const id = requiredText(payload.projectId, '项目 ID');
    const project = data.projects.find(item => item.id === id);
    if (!project) throw new StudioError('找不到这篇内容，请刷新后重试。', 'NOT_FOUND');
    return project;
  }

  private skill(data: StudioData, payload: Record<string, unknown>): Skill {
    const id = requiredText(payload.skillId, 'Skill ID');
    const skill = data.skills.find(item => item.id === id);
    if (!skill) throw new StudioError('找不到这个 Skill，请刷新后重试。', 'NOT_FOUND');
    return skill;
  }

  private syncRun(data: StudioData, project: Project): void {
    const index = data.runs.findIndex(run => run.id === project.runId);
    if (index >= 0) {
      data.runs[index] = refreshRun(
        data.runs[index],
        project,
        this.now(),
        project.workflowSnapshot ?? findWorkflow(data.workflows, project.workflowId),
      );
    }
  }

  private channelIds(data: StudioData, value: unknown): string[] {
    const ids = asStringArray(value);
    if (!ids.length) throw new StudioError('至少选择一个发布渠道。', 'VALIDATION_ERROR');
    const unknown = ids.find(id => !data.channels.some(channel => channel.id === id));
    if (unknown) throw new StudioError(`未找到渠道：${unknown}`, 'VALIDATION_ERROR');
    return [...new Set(ids)];
  }

  private workflow(data: StudioData, value: unknown): Workflow {
    const id = requiredText(value, '流程 ID');
    const workflow = findWorkflow(data.workflows, id);
    if (!workflow) throw new StudioError('找不到这条创作流，请刷新后重试。', 'NOT_FOUND');
    return workflow;
  }

  private projectWorkflow(data: StudioData, project: Project): Workflow {
    const workflow = project.workflowSnapshot
      ?? findWorkflow(data.workflows, project.workflowId)
      ?? data.workflows[0];
    if (!workflow) throw new StudioError('工作区没有可用的创作流。', 'CORRUPT_STATE');
    return workflow;
  }

  private revalidate(data: StudioData, project: Project): void {
    const now = this.now();
    project.review = evaluateProject(project, data.channels, now);
    project.status = countErrors(project.review) ? 'needs_changes' : 'in_review';
    project.approval = null;
    delete project.exportId;
    project.updatedAt = now;
    this.syncRun(data, project);
  }

  private async applyAction(data: StudioData, type: string, payload: Record<string, unknown>): Promise<unknown> {
    switch (type) {
      case 'project.create':
        return this.createProject(data, payload);
      case 'project.generate':
        return this.generateProject(data, payload);
      case 'project.regenerateVariant':
        return this.regenerateVariant(data, payload);
      case 'project.review':
        return this.reviewProject(data, payload);
      case 'project.updateMaster':
        return this.updateMaster(data, payload);
      case 'project.updateVariant':
        return this.updateVariant(data, payload);
      case 'project.requestChanges':
        return this.requestChanges(data, payload);
      case 'project.approve':
        return this.approveProject(data, payload);
      case 'project.export':
        return this.exportProject(data, payload);
      case 'project.attachMedia':
        return this.attachMedia(data, payload);
      case 'project.detachMedia':
        return this.detachMedia(data, payload);
      case 'skill.saveDraft':
        return this.saveSkillDraft(data, payload);
      case 'skill.publish':
        return this.publishSkill(data, payload);
      case 'skill.rollback':
        return this.rollbackSkill(data, payload);
      case 'skill.create':
        return this.createSkill(data, payload);
      case 'skill.update':
        return this.updateSkill(data, payload);
      case 'skill.delete':
        return this.deleteSkill(data, payload);
      case 'skill.compare':
        return this.compareSkill(data, payload);
      case 'role.save':
        return this.saveRole(data, payload);
      case 'workflow.save':
        return this.saveWorkflow(data, payload);
      case 'workflow.create':
        return this.createWorkflow(data, payload);
      case 'workflow.delete':
        return this.deleteWorkflow(data, payload);
      case 'channel.save':
        return this.saveChannel(data, payload);
      case 'channel.delete':
        return this.deleteChannel(data, payload);
      case 'model.catalog':
        return this.modelCatalog();
      case 'model.text.save':
        return this.saveTextModel(data, payload);
      case 'model.save':
        return this.saveModel(data, payload);
      case 'media.generate':
        return this.generateMedia(data, payload);
      case 'media.refresh':
        return this.refreshMedia(data, payload);
      default:
        throw new StudioError(`未知操作：${type}`, 'UNKNOWN_ACTION');
    }
  }

  private createProject(data: StudioData, payload: Record<string, unknown>): unknown {
    const title = requiredText(payload.title, '标题');
    const channelIds = this.channelIds(data, payload.channelIds);
    const now = this.now();
    const workflow = payload.workflowId === undefined
      ? data.workflows[0]
      : this.workflow(data, payload.workflowId);
    if (!workflow) throw new StudioError('工作区没有可用的创作流。', 'CORRUPT_STATE');
    const project: Project = {
      id: this.makeId('prj'),
      title: clip(title, 120),
      brief: asText(payload.brief).trim(),
      angle: asText(payload.angle).trim(),
      channelIds,
      status: 'idea',
      createdAt: now,
      updatedAt: now,
      master: { thesis: '', body: '', sources: [], updatedAt: now },
      variants: [],
      review: null,
      approval: null,
      workflowId: workflow.id,
    };
    data.projects.unshift(project);
    this.log(data, 'project', `新建选题《${project.title}》。`, project.id);
    return { projectId: project.id, workflowId: workflow.id };
  }

  private async generateProject(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const project = this.project(data, payload);
    if (payload.channelIds !== undefined) project.channelIds = this.channelIds(data, payload.channelIds);
    if (!project.channelIds.length) throw new StudioError('至少选择一个发布渠道。', 'VALIDATION_ERROR');
    if (project.channelIds.some(id => !data.channels.some(channel => channel.id === id))) {
      throw new StudioError('渠道配置已变化，请重新选择渠道。', 'VALIDATION_ERROR');
    }
    const previousWorkflow = payload.workflowId === undefined
      ? this.projectWorkflow(data, project)
      : this.workflow(data, payload.workflowId);
    const workflow = structuredClone(previousWorkflow);
    const now = this.now();
    const selection = data.settings.textModel;
    if (!selection) throw new StudioError('尚未选择文本模型。请先在「模型与渠道」选择 DSH 模型。', 'MODEL_NOT_CONFIGURED');
    if (!this.agentSessions) throw new StudioError('DSH Agent Session 服务当前不可用，请检查 DSH 运行环境后重试。', 'MODEL_UNAVAILABLE');
    let master: Project['master'];
    let variants: Project['variants'];
    let generation: Project['generation'];
    try {
      const generated = await generateWithModel({
        title: project.title,
        brief: project.brief,
        angle: project.angle,
        channelIds: project.channelIds,
        channels: data.channels,
        workflow,
        roles: data.roles,
        skills: data.skills,
        provider: selection.provider,
        model: selection.model,
        modelLabel: selection.label,
        bridge: this.agentSessions,
        now,
        makeId: this.makeId,
      });
      master = generated.master;
      variants = generated.variants;
      generation = {
        workflowId: workflow.id,
        workflowName: workflow.name,
        workflowRevision: workflow.revision,
        provider: selection.provider,
        model: selection.model,
        modelLabel: selection.label,
        ...(generated.usage ? { usage: generated.usage } : {}),
        sessions: generated.sessions,
        generatedAt: now,
      };
    } catch (error) {
      if (error instanceof LlmCallError || error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`模型生成失败：${errorMessage(error)}`, 'MODEL_ERROR');
    }

    project.master = master;
    project.variants = variants.map(variant => ({ ...variant, stale: false }));
    project.workflowId = workflow.id;
    project.workflowSnapshot = structuredClone(workflow);
    project.generation = generation;
    project.masterRevision = (project.masterRevision ?? 0) + 1;
    project.review = evaluateProject(project, data.channels, now);
    project.status = countErrors(project.review) ? 'needs_changes' : 'in_review';
    project.approval = null;
    delete project.exportId;
    project.updatedAt = now;
    const run = createRun(project, now, this.makeId, workflow);
    data.runs.unshift(run);
    project.runId = run.id;
    this.log(
      data,
      'review',
      `《${project.title}》已由「${generation.modelLabel ?? 'DSH 模型'}」通过 ${generation.sessions?.length ?? 0} 个 DSH Agent Session 生成 ${project.variants.length} 篇渠道稿${project.status === 'needs_changes' ? '，需要修改' : ''}。`,
      project.id,
    );
    return { projectId: project.id, runId: run.id, workflowId: workflow.id };
  }

  private async regenerateVariant(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const project = this.project(data, payload);
    const channelId = requiredText(payload.channelId, '渠道 ID');
    if (!project.channelIds.includes(channelId)) {
      throw new StudioError('这个渠道不在当前内容里，不能单独生成。', 'INVALID_STATE');
    }
    const channel = data.channels.find(item => item.id === channelId);
    if (!channel) throw new StudioError('找不到这个渠道包。', 'NOT_FOUND');
    const workflow = structuredClone(this.projectWorkflow(data, project));
    const now = this.now();
    const selection = data.settings.textModel;
    if (!selection) throw new StudioError('尚未选择文本模型。请先在「模型与渠道」选择 DSH 模型。', 'MODEL_NOT_CONFIGURED');
    if (!this.agentSessions) throw new StudioError('DSH Agent Session 服务当前不可用，请检查 DSH 运行环境后重试。', 'MODEL_UNAVAILABLE');
    let variant: Project['variants'][number] | undefined;
    try {
      const generated = await generateWithModel({
        title: project.title,
        brief: project.brief,
        angle: project.angle,
        channelIds: [channelId],
        channels: data.channels,
        workflow,
        roles: data.roles,
        skills: data.skills,
        provider: selection.provider,
        model: selection.model,
        modelLabel: selection.label,
        bridge: this.agentSessions,
        now,
        makeId: this.makeId,
        existingMaster: { thesis: project.master.thesis, body: project.master.body },
      });
      variant = generated.variants[0];
      const previousGeneration = project.generation;
      const mergedSessions = [
        ...(previousGeneration?.sessions ?? []).filter(session => !generated.sessions.some(item => item.kind === session.kind)),
        ...generated.sessions,
      ];
      const mergedUsage = totalSessionUsage(mergedSessions);
      project.generation = {
        workflowId: workflow.id,
        ...(previousGeneration ?? {}),
        workflowName: workflow.name,
        workflowRevision: workflow.revision,
        provider: selection.provider,
        model: selection.model,
        modelLabel: selection.label,
        ...(mergedUsage ? { usage: mergedUsage } : {}),
        sessions: mergedSessions,
        generatedAt: now,
      };
    } catch (error) {
      if (error instanceof LlmCallError || error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`模型生成失败：${errorMessage(error)}`, 'MODEL_ERROR');
    }
    if (!variant) throw new StudioError('渠道稿生成失败。', 'MODEL_ERROR');
    project.variants = project.variants.map(item => item.channelId === channelId ? { ...variant, stale: false } : item);
    project.workflowId = workflow.id;
    project.workflowSnapshot = structuredClone(workflow);
    project.updatedAt = now;
    this.revalidate(data, project);
    const remaining = project.variants.filter(item => item.stale).length;
    this.log(
      data,
      'review',
      `《${project.title}》重新生成了「${channel.name}」渠道稿${remaining ? `，仍有 ${remaining} 篇渠道稿已过期` : ''}。`,
      project.id,
    );
    return { projectId: project.id, channelId, variantId: variant.id, remainingStale: remaining };
  }

  private reviewProject(data: StudioData, payload: Record<string, unknown>): unknown {
    const project = this.project(data, payload);
    if (project.status === 'idea') throw new StudioError('请先生成初稿，再运行审稿。', 'INVALID_STATE');
    const now = this.now();
    const previous = project.status;
    project.review = evaluateProject(project, data.channels, now);
    if (countErrors(project.review)) {
      project.status = 'needs_changes';
      project.approval = null;
      delete project.exportId;
    } else if (previous === 'needs_changes') {
      project.status = 'in_review';
      project.approval = null;
    }
    project.updatedAt = now;
    this.syncRun(data, project);
    this.log(data, 'review', `《${project.title}》重新审稿：${project.review.summary}`, project.id);
    return { projectId: project.id };
  }

  private updateMaster(data: StudioData, payload: Record<string, unknown>): unknown {
    const project = this.project(data, payload);
    const now = this.now();
    if (payload.title !== undefined) project.title = clip(requiredText(payload.title, '标题'), 120);
    if (payload.brief !== undefined) project.brief = asText(payload.brief).trim();
    if (payload.angle !== undefined) project.angle = clip(asText(payload.angle).trim(), 240);
    if (payload.thesis !== undefined) project.master.thesis = asText(payload.thesis).trim();
    if (payload.body !== undefined) project.master.body = asText(payload.body).trim();
    project.master.updatedAt = now;
    project.updatedAt = now;
    if (project.status === 'idea') {
      this.log(data, 'project', `更新选题《${project.title}》的简报。`, project.id);
      return { projectId: project.id };
    }
    for (const variant of project.variants) variant.stale = true;
    project.masterRevision = (project.masterRevision ?? 0) + 1;
    this.revalidate(data, project);
    this.log(data, 'project', `更新《${project.title}》的母稿；${project.variants.length} 篇渠道稿已过期。`, project.id);
    return { projectId: project.id };
  }

  private updateVariant(data: StudioData, payload: Record<string, unknown>): unknown {
    const project = this.project(data, payload);
    const variantId = requiredText(payload.variantId, '渠道稿 ID');
    const variant = project.variants.find(item => item.id === variantId);
    if (!variant) throw new StudioError('找不到这篇渠道稿。', 'NOT_FOUND');
    const now = this.now();
    if (payload.title !== undefined) variant.title = asText(payload.title).trim();
    if (payload.body !== undefined) variant.body = asText(payload.body).trim();
    if (payload.hashtags !== undefined) {
      variant.hashtags = asStringArray(payload.hashtags).map(tag => (tag.startsWith('#') ? tag : `#${tag}`));
    }
    variant.updatedAt = now;
    this.revalidate(data, project);
    this.log(data, 'project', `更新《${project.title}》的渠道稿，原确认已失效。`, project.id);
    return { projectId: project.id, variantId };
  }

  private attachMedia(data: StudioData, payload: Record<string, unknown>): unknown {
    const project = this.project(data, payload);
    if (project.status === 'idea') throw new StudioError('请先生成渠道稿，再挂载素材。', 'INVALID_STATE');
    const channelId = requiredText(payload.channelId, '渠道 ID');
    if (!project.channelIds.includes(channelId)) throw new StudioError('这个渠道不在当前内容里。', 'VALIDATION_ERROR');
    const channel = data.channels.find(item => item.id === channelId);
    if (!channel) throw new StudioError('找不到这个渠道。', 'NOT_FOUND');
    const mediaId = requiredText(payload.mediaId, '素材 ID');
    const media = data.media.find(item => item.id === mediaId);
    if (!media || media.status !== 'succeeded' || !media.fileName) {
      throw new StudioError('只能挂载生成成功的素材。', 'VALIDATION_ERROR');
    }
    const attachments = project.attachments ?? [];
    if (attachments.some(item => item.channelId === channelId && item.mediaId === mediaId)) {
      return { projectId: project.id, channelId, mediaId };
    }
    const now = this.now();
    project.attachments = [...attachments, { mediaId, channelId, addedAt: now }];
    project.updatedAt = now;
    this.revalidate(data, project);
    this.log(
      data,
      'media',
      `为《${project.title}》的「${channel.name}」添加了${MEDIA_LABELS[media.capability]}素材。`,
      project.id,
    );
    return { projectId: project.id, channelId, mediaId };
  }

  private detachMedia(data: StudioData, payload: Record<string, unknown>): unknown {
    const project = this.project(data, payload);
    const channelId = requiredText(payload.channelId, '渠道 ID');
    if (!project.channelIds.includes(channelId)) throw new StudioError('这个渠道不在当前内容里。', 'VALIDATION_ERROR');
    const channel = data.channels.find(item => item.id === channelId);
    if (!channel) throw new StudioError('找不到这个渠道。', 'NOT_FOUND');
    const mediaId = requiredText(payload.mediaId, '素材 ID');
    const attachments = project.attachments ?? [];
    if (!attachments.some(item => item.channelId === channelId && item.mediaId === mediaId)) {
      throw new StudioError('这个素材还没有绑定到当前渠道。', 'NOT_FOUND');
    }
    const media = data.media.find(item => item.id === mediaId);
    const now = this.now();
    project.attachments = attachments.filter(item => !(item.channelId === channelId && item.mediaId === mediaId));
    project.updatedAt = now;
    this.revalidate(data, project);
    this.log(
      data,
      'media',
      `从《${project.title}》的「${channel.name}」移除了${media ? MEDIA_LABELS[media.capability] : '渠道'}素材。`,
      project.id,
    );
    return { projectId: project.id, channelId, mediaId };
  }

  private requestChanges(data: StudioData, payload: Record<string, unknown>): unknown {
    const project = this.project(data, payload);
    if (project.status !== 'in_review') {
      throw new StudioError('只有等待确认的内容可以退回修改。', 'INVALID_STATE');
    }
    const now = this.now();
    project.status = 'needs_changes';
    project.approval = null;
    delete project.exportId;
    project.updatedAt = now;
    this.syncRun(data, project);
    this.log(data, 'review', `《${project.title}》被退回修改。`, project.id);
    return { projectId: project.id };
  }

  private approveProject(data: StudioData, payload: Record<string, unknown>): unknown {
    const project = this.project(data, payload);
    if (project.status !== 'in_review') {
      throw new StudioError('当前内容不在等待确认状态，请先重新审稿。', 'INVALID_STATE');
    }
    if (countErrors(project.review)) {
      throw new StudioError('仍有硬问题未解决，不能通过人工确认。', 'REVIEW_BLOCKED');
    }
    if (!project.review) throw new StudioError('请先运行审稿，再人工确认。', 'REVIEW_REQUIRED');
    const now = this.now();
    const approval: Approval = {
      by: asText(payload.by).trim() || '本地创作者',
      at: now,
      note: asText(payload.note).trim(),
    };
    project.approval = approval;
    project.status = 'approved';
    project.updatedAt = now;
    this.syncRun(data, project);
    this.log(data, 'approval', `《${project.title}》已由${approval.by}确认，可以导出。`, project.id);
    return { projectId: project.id };
  }

  private async exportProject(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const project = this.project(data, payload);
    if (project.status !== 'approved') {
      throw new StudioError('请先完成人工确认，再导出发布包。', 'INVALID_STATE');
    }
    const now = this.now();
    const exportId = this.makeId('export');
    const version = data.exports.filter(item => item.projectId === project.id).length + 1;
    const selectedChannels = clone(data.channels.filter(channel => project.channelIds.includes(channel.id)));
    const exportedMedia = await this.collectExportMedia(data, project, selectedChannels, exportId);
    const mediaFiles = exportedMedia.map(item => item.file);
    const publishOutputs = buildPublishExport({
      exportId,
      version,
      exportedAt: now,
      project,
      channels: selectedChannels,
      media: mediaFiles.map(file => ({ channelId: file.channelId, fileName: file.fileName, capability: file.capability })),
    });
    const publishFiles: ExportFile[] = publishOutputs.map(({ text: _text, ...file }) => file);
    const approval = clone(project.approval);
    const baseBundle = {
      format: 'dsh-creator-studio.export',
      formatVersion: 1,
      exportedAt: now,
      project: clone(project),
      channels: selectedChannels,
      approval,
      review: clone(project.review),
      workflow: clone(project.workflowSnapshot ?? this.projectWorkflow(data, project)),
      generation: clone(project.generation ?? null),
    };
    const bundle = {
      ...baseBundle,
      contentHash: sha256(JSON.stringify(baseBundle)),
      generator: project.isSample ? 'sample-content' : 'dsh-llm',
    };
    const fileText = `${JSON.stringify(bundle, null, 2)}\n`;
    const fileName = `${exportId}.json`;
    await mkdir(this.exportsDir, { recursive: true });
    await writeFile(path.join(this.exportsDir, safeFilePart(fileName)), fileText, 'utf8');
    for (const publishFile of publishOutputs) {
      await writeFile(path.join(this.exportsDir, safeFilePart(publishFile.fileName)), publishFile.text, 'utf8');
    }
    for (const exported of exportedMedia) {
      await writeFile(path.join(this.exportsDir, safeFilePart(exported.file.fileName)), exported.bytes);
    }
    const bytes = Buffer.byteLength(fileText, 'utf8');
    const record: ExportRecord = {
      id: exportId,
      projectId: project.id,
      title: project.title,
      version,
      hash: sha256(fileText),
      createdAt: now,
      fileName,
      bytes,
      publishFiles,
      mediaFiles,
    };
    project.status = 'exported';
    project.exportId = exportId;
    project.updatedAt = now;
    data.exports.unshift(record);
    this.syncRun(data, project);
    this.log(data, 'export', `《${project.title}》已导出发布包 v${record.version}。`, project.id);
    return { projectId: project.id, exportId };
  }

  private async collectExportMedia(
    data: StudioData,
    project: Project,
    channels: ChannelPack[],
    exportId: string,
  ): Promise<Array<{ file: ExportMediaFile; bytes: Buffer }>> {
    const outputs: Array<{ file: ExportMediaFile; bytes: Buffer }> = [];
    for (const channel of channels) {
      let index = 0;
      for (const attachment of (project.attachments ?? []).filter(item => item.channelId === channel.id)) {
        index += 1;
        const media = data.media.find(item => item.id === attachment.mediaId);
        if (!media || media.status !== 'succeeded' || !media.fileName) {
          throw new StudioError('绑定的素材已不可用，请移除后重新导出。', 'INVALID_STATE');
        }
        const sourceName = safeFilePart(media.fileName);
        let bytes: Buffer;
        try {
          bytes = await readFile(path.join(this.mediaDir, sourceName));
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
            throw new StudioError('绑定的素材文件不存在，请重新挂载后再导出。', 'NOT_FOUND');
          }
          throw new StudioError(`读取素材文件失败：${errorMessage(error)}`, 'IO_ERROR');
        }
        const fileName = `${exportId}-${safeFilePart(channel.id)}-${String(index).padStart(2, '0')}-${sourceName}`;
        outputs.push({
          file: {
            key: `${channel.id}:${media.id}`,
            mediaId: media.id,
            channelId: channel.id,
            channelName: channel.name,
            capability: media.capability,
            fileName,
            mime: media.mime || mediaMime(media.capability, media.format),
            bytes: bytes.byteLength,
          },
          bytes,
        });
      }
    }
    return outputs;
  }

  private saveSkillDraft(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload);
    const content = asText(payload.content).trim();
    if (!content) throw new StudioError('Skill 内容不能为空。', 'VALIDATION_ERROR');
    skill.draft = content;
    const now = this.now();
    skill.updatedAt = now;
    this.log(data, 'skill', `保存「${skill.name}」的草稿。`);
    return { skillId: skill.id };
  }

  private publishSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload);
    const now = this.now();
    const stable = skill.versions.find(version => version.version === skill.stableVersion);
    if (!stable) throw new StudioError('Skill 的稳定版本记录缺失，无法发布。', 'CORRUPT_STATE');
    const content = skill.draft.trim();
    if (!content) throw new StudioError('Skill 内容不能为空。', 'VALIDATION_ERROR');
    if (content === stable.content.trim()) throw new StudioError('草稿与 stable 没有差异，无需发布。', 'INVALID_STATE');
    const nextVersion = Math.max(...skill.versions.map(version => version.version)) + 1;
    skill.versions.push({
      version: nextVersion,
      content,
      note: asText(payload.note).trim() || '发布新版本',
      createdAt: now,
    });
    skill.stableVersion = nextVersion;
    skill.stableHistory.push(nextVersion);
    skill.draft = content;
    skill.updatedAt = now;
    this.log(data, 'skill', `「${skill.name}」发布为 stable v${nextVersion}。`);
    return { skillId: skill.id, version: nextVersion };
  }

  private rollbackSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload);
    if (skill.stableHistory.length <= 1) {
      throw new StudioError('没有可回滚的上一稳定版本。', 'INVALID_STATE');
    }
    const history = skill.stableHistory;
    history.pop();
    const previous = history[history.length - 1];
    const version = skill.versions.find(item => item.version === previous);
    if (!version) throw new StudioError('Skill 的历史版本记录缺失。', 'CORRUPT_STATE');
    skill.stableVersion = previous;
    skill.draft = version.content;
    skill.updatedAt = this.now();
    this.log(data, 'skill', `「${skill.name}」回滚到 v${previous}。`);
    return { skillId: skill.id, version: previous };
  }

  private createSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const name = clip(requiredText(payload.name, 'Skill 名称'), 60);
    const description = clip(asText(payload.description).trim(), 300);
    const category = clip(asText(payload.category).trim() || '自定义', 30);
    const content = requiredText(payload.content, 'Skill 内容');
    const now = this.now();
    const skill: Skill = {
      id: this.makeId('skill'),
      name,
      description,
      category,
      icon: 'skill',
      color: ['#3B82F6', '#7C5CFF', '#F25F7A', '#D97706', '#0EA5A4', '#8B5CF6'][data.skills.length % 6],
      draft: content,
      stableVersion: 1,
      stableHistory: [1],
      versions: [{ version: 1, content, note: '初始版本', createdAt: now }],
      updatedAt: now,
    };
    data.skills.unshift(skill);
    this.log(data, 'skill', `新建 Skill「${skill.name}」。`);
    return { skillId: skill.id };
  }

  private updateSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload.skillId !== undefined ? payload : { ...payload, skillId: payload.id });
    if (payload.name !== undefined) skill.name = clip(requiredText(payload.name, 'Skill 名称'), 60);
    if (payload.description !== undefined) skill.description = clip(asText(payload.description).trim(), 300);
    if (payload.category !== undefined) skill.category = clip(asText(payload.category).trim() || '自定义', 30);
    skill.updatedAt = this.now();
    this.log(data, 'skill', `更新 Skill「${skill.name}」的名称与说明。`);
    return { skillId: skill.id };
  }

  private deleteSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload);
    if (skill.media) {
      throw new StudioError('初始媒体 Skill 是真实媒体生成入口，不能删除。', 'INVALID_STATE');
    }
    const boundRole = data.roles.find(role => role.skillIds.includes(skill.id));
    if (boundRole) {
      throw new StudioError(`Skill「${skill.name}」仍被岗位「${boundRole.name}」使用，请先解除绑定再删除。`, 'INVALID_STATE');
    }
    data.skills = data.skills.filter(item => item.id !== skill.id);
    this.log(data, 'skill', `删除 Skill「${skill.name}」。`);
    return { skillId: skill.id };
  }

  private compareCandidate(skill: Skill, value: unknown, fallback: 'stable' | 'draft'): { label: string; content: string; version?: number } {
    const source = value === undefined || value === null || value === '' ? fallback : value;
    if (source === 'draft') {
      return { label: '草稿', content: skill.draft.trim() };
    }
    const stable = skill.versions.find(version => version.version === skill.stableVersion);
    const versionNumber = source === 'stable' ? skill.stableVersion : Number(source);
    if (!Number.isInteger(versionNumber)) {
      throw new StudioError('Skill 对比版本无效。', 'VALIDATION_ERROR');
    }
    const version = skill.versions.find(item => item.version === versionNumber);
    if (!version) throw new StudioError(`找不到 Skill 版本 v${versionNumber}。`, 'NOT_FOUND');
    const label = versionNumber === skill.stableVersion ? `稳定版 v${versionNumber}` : `历史版本 v${versionNumber}`;
    return { label, content: version.content.trim(), version: versionNumber };
  }

  private async compareSkill(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const skill = this.skill(data, payload);
    const task = clip(requiredText(payload.input, '测试任务'), 8000);
    const candidateA = this.compareCandidate(skill, payload.a, 'stable');
    const candidateB = this.compareCandidate(skill, payload.b, 'draft');
    if (!candidateA.content || !candidateB.content) {
      throw new StudioError('参与对比的 Skill 内容不能为空。', 'VALIDATION_ERROR');
    }
    if (candidateA.content === candidateB.content) {
      throw new StudioError('两个候选版本内容相同，请修改草稿或选择其他版本后再对比。', 'INVALID_STATE');
    }
    const selection = data.settings.textModel;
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
      const systemFor = (candidate: { label: string; content: string }) => [
        '你是雕龙阁用于 Skill 调试的 DSH Agent Session。下面是一份待对比的 Skill，请把它当作本次测试任务的完整工作方法。',
        `## 待测 Skill：${skill.name}（${candidate.label}）\n${candidate.content}`,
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
        const judgeUser = [
          `测试任务：\n${task}`,
          `A（${candidateA.label}）输出：\n${resultA.text}`,
          `B（${candidateB.label}）输出：\n${resultB.text}`,
          '请返回评审 JSON。',
        ].join('\n\n');
        const judgeResult = await call('skill-judge', judgeSystem, judgeUser);
        const parsed = record(parseJsonObject(judgeResult.text));
        const winner = asText(parsed.winner).trim();
        if (!['A', 'B', 'tie'].includes(winner)) {
          throw new StudioError('评审结果缺少有效的 winner（A / B / tie）。', 'MODEL_OUTPUT_INVALID');
        }
        const scoreA = Number((record(parsed.scores)).A);
        const scoreB = Number((record(parsed.scores)).B);
        if (!Number.isFinite(scoreA) || !Number.isFinite(scoreB)) {
          throw new StudioError('评审结果缺少有效的 scores.A / scores.B。', 'MODEL_OUTPUT_INVALID');
        }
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
      const usageSessions: GenerationSessionTrace[] = [
        { kind: 'research', sessionId: resultA.sessionId, usage: resultA.usage },
        { kind: 'research', sessionId: resultB.sessionId, usage: resultB.usage },
        ...(judge?.sessionId ? [{ kind: 'research' as const, sessionId: judge.sessionId, usage: judge.usage }] : []),
      ];
      const result = {
        skillId: skill.id,
        stableVersion: skill.stableVersion,
        input: task,
        criteria,
        candidates: { a: candidateView(candidateA, resultA), b: candidateView(candidateB, resultB) },
        judge,
        usage: totalSessionUsage(usageSessions),
      };
      this.log(data, 'skill', `调试 Skill「${skill.name}」：${candidateA.label} vs ${candidateB.label}${judge ? `，DSH 评审：${judge.winner === 'tie' ? '持平' : judge.winner + ' 更优'}` : ''}。`);
      return result;
    } catch (error) {
      if (error instanceof StudioError) throw error;
      if (error instanceof LlmCallError || error instanceof AgentSessionError) throw new StudioError(error.message, error.code);
      throw new StudioError(`Skill 调试失败：${errorMessage(error)}`, 'MODEL_ERROR');
    }
  }

  private saveWorkflow(data: StudioData, payload: Record<string, unknown>): unknown {
    const existing = this.workflow(data, payload.workflowId ?? payload.id);
    const now = this.now();
    const next = structuredClone(existing);
    if (payload.name !== undefined) next.name = clip(requiredText(payload.name, '流程名称'), 60);
    if (payload.description !== undefined) next.description = clip(asText(payload.description).trim(), 200);
    if (payload.steps !== undefined) {
      if (!Array.isArray(payload.steps)) throw new StudioError('流程步骤格式不正确。', 'VALIDATION_ERROR');
      const rawSteps = payload.steps.map(item => record(item));
      const seen = new Set<string>();
      const steps: WorkflowStep[] = rawSteps.map(raw => {
        const kind = raw.kind;
        if (!isWorkflowKind(kind)) throw new StudioError('未知的流程步骤类型。', 'VALIDATION_ERROR');
        if (seen.has(kind)) throw new StudioError('流程步骤不能重复。', 'VALIDATION_ERROR');
        seen.add(kind);
        const title = clip(requiredText(raw.title, '步骤标题'), 44);
        const roleId = asText(raw.roleId).trim();
        if (roleId && !data.roles.some(role => role.id === roleId)) {
          throw new StudioError('流程步骤引用了不存在的岗位。', 'VALIDATION_ERROR');
        }
        return {
          id: kind,
          kind,
          title,
          ...(roleId ? { roleId } : {}),
          instruction: clip(asText(raw.instruction).trim(), 2000),
        };
      });
      const required = ['research', 'master', 'adapt', 'review', 'confirm', 'export'];
      if (steps.length !== required.length || required.some(kind => !seen.has(kind))) {
        throw new StudioError('创作流必须保留完整六个阶段。', 'VALIDATION_ERROR');
      }
      if (steps.some((step, index) => step.kind !== required[index])) {
        throw new StudioError('创作流按固定依赖顺序执行：调研 → 母稿起草 → 渠道改写 → 自动审稿 → 人工确认 → 导出。', 'VALIDATION_ERROR');
      }
      next.steps = steps;
    }
    if (next.steps.some((step, index) => step.kind !== ['research', 'master', 'adapt', 'review', 'confirm', 'export'][index])) {
      throw new StudioError('创作流按固定依赖顺序执行：调研 → 母稿起草 → 渠道改写 → 自动审稿 → 人工确认 → 导出。', 'VALIDATION_ERROR');
    }
    next.revision += 1;
    next.updatedAt = now;
    data.workflows = data.workflows.map(workflow => workflow.id === next.id ? next : workflow);
    this.log(data, 'workflow', `更新创作流「${next.name}」为 v${next.revision}。`);
    return { workflowId: next.id, revision: next.revision };
  }

  private createWorkflow(data: StudioData, payload: Record<string, unknown>): unknown {
    const source = payload.fromWorkflowId === undefined
      ? data.workflows[0]
      : this.workflow(data, payload.fromWorkflowId);
    if (!source) throw new StudioError('工作区没有可用于新建的创作流。', 'CORRUPT_STATE');
    const now = this.now();
    const name = clip(asText(payload.name).trim() || `${source.name} · 副本`, 60);
    const workflow: Workflow = {
      id: this.makeId('flow'),
      name,
      description: clip(asText(payload.description).trim() || source.description, 200),
      steps: structuredClone(source.steps),
      revision: 1,
      updatedAt: now,
    };
    data.workflows.push(workflow);
    this.log(data, 'workflow', `新建创作流「${workflow.name}」（基于「${source.name}」）。`);
    return { workflowId: workflow.id };
  }

  private deleteWorkflow(data: StudioData, payload: Record<string, unknown>): unknown {
    const workflow = this.workflow(data, payload.workflowId ?? payload.id);
    if (data.workflows.length <= 1) {
      throw new StudioError('至少保留一条创作流，不能删除最后一条。', 'INVALID_STATE');
    }
    data.workflows = data.workflows.filter(item => item.id !== workflow.id);
    const fallback = data.workflows[0];
    for (const project of data.projects) {
      if (project.workflowId === workflow.id && !project.workflowSnapshot) {
        project.workflowId = fallback.id;
        project.updatedAt = this.now();
        this.syncRun(data, project);
      }
    }
    this.log(data, 'workflow', `删除创作流「${workflow.name}」。`);
    return { workflowId: workflow.id };
  }

  private async modelCatalog(): Promise<unknown> {
    if (!this.llm) return { available: false, providers: [], default: null, failures: [] };
    return this.llm.catalog();
  }

  private saveChannel(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = asText(payload.id).trim();
    const existing = id ? data.channels.find(channel => channel.id === id) : undefined;
    if (id && !existing) throw new StudioError('找不到这个渠道，请刷新后重试。', 'NOT_FOUND');
    const now = this.now();
    const channel: ChannelPack = existing ?? {
      id: this.makeId('channel'),
      name: '',
      platform: '',
      format: '',
      color: ['#F25F7A', '#4F6BED', '#0EA5A4', '#D97706', '#7C5CFF', '#8B5CF6'][data.channels.length % 6],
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
    this.log(data, 'channel', `${existing ? '更新' : '新建'}渠道「${channel.name}」为 r${channel.revision}。`);
    return { channelId: channel.id };
  }

  private deleteChannel(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = requiredText(payload.channelId ?? payload.id, '渠道 ID');
    const channel = data.channels.find(item => item.id === id);
    if (!channel) throw new StudioError('找不到这个渠道。', 'NOT_FOUND');
    const usedBy = data.projects.filter(project => project.channelIds.includes(channel.id));
    if (usedBy.length) {
      throw new StudioError(`渠道「${channel.name}」仍被 ${usedBy.length} 个内容项目使用，不能删除。`, 'INVALID_STATE');
    }
    data.channels = data.channels.filter(item => item.id !== channel.id);
    this.log(data, 'channel', `删除渠道「${channel.name}」。`);
    return { channelId: channel.id };
  }

  private saveTextModel(data: StudioData, payload: Record<string, unknown>): unknown {
    const provider = requiredText(payload.provider, '模型服务');
    const model = requiredText(payload.model, '模型');
    const label = clip(asText(payload.label).trim() || model, 100);
    const textModel: TextModelSelection = { provider, model, label };
    data.settings.textModel = textModel;
    this.log(data, 'model', `选择 DSH 文本模型「${label}」。`);
    return { textModel };
  }

  private saveModel(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = asText(payload.id).trim();
    const existing = id ? data.models.find(model => model.id === id) : undefined;
    if (id && !existing) throw new StudioError('找不到这个模型档案。', 'NOT_FOUND');
    const now = this.now();
    const capability = asText(payload.capability, existing?.capability ?? 'image').trim() as ModelProfile['capability'];
    if (!['image', 'video', 'audio', '3d'].includes(capability)) {
      throw new StudioError('文本模型请在「模型与渠道」选择 DSH 模型。', 'VALIDATION_ERROR');
    }
    const profile: ModelProfile = existing ?? {
      id: this.makeId('model'),
      name: '',
      provider: '',
      capability,
      status: 'not_configured',
      description: '',
      note: '',
      revision: 0,
      updatedAt: now,
    };
    if (payload.name !== undefined || !existing) profile.name = clip(requiredText(payload.name, '模型名称'), 60);
    if (payload.provider !== undefined || !existing) profile.provider = clip(requiredText(payload.provider, '服务提供方'), 80);
    if (payload.capability !== undefined) profile.capability = capability;
    if (payload.model !== undefined) profile.model = clip(asText(payload.model).trim(), 120);
    if (payload.endpoint !== undefined) profile.endpoint = clip(asText(payload.endpoint).trim(), 300);
    if (payload.credentialRef !== undefined) profile.credentialRef = clip(asText(payload.credentialRef).trim(), 100) || undefined;
    if (payload.description !== undefined) profile.description = clip(asText(payload.description).trim(), 300);
    if (payload.note !== undefined) profile.note = clip(asText(payload.note).trim(), 300);
    profile.status = profile.model ? 'preview' : 'not_configured';
    profile.revision = (profile.revision ?? 0) + 1;
    profile.updatedAt = now;
    if (!profile.note) profile.note = profile.model ? '已保存模型档案，可由同类型媒体 Skill 调用。' : '尚未配置模型。';
    if (!existing) {
      profile.description = profile.description || '媒体模型档案';
      data.models.push(profile);
    }
    this.log(data, 'model', `${existing ? '更新' : '新建'}「${profile.name}」模型档案为 r${profile.revision}。`);
    return { modelId: profile.id };
  }

  private saveRole(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = asText(payload.id).trim();
    const existing = id ? data.roles.find(role => role.id === id) : undefined;
    if (id && !existing) throw new StudioError('找不到这个岗位，请刷新后重试。', 'NOT_FOUND');
    const now = this.now();
    const role = existing ?? ({
      id: this.makeId('role'),
      name: '',
      instructions: '',
      skillIds: [],
      revision: 0,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
    } satisfies RoleProfile);
    if (payload.name !== undefined) role.name = requiredText(payload.name, '岗位名称');
    if (payload.instructions !== undefined) role.instructions = clip(asText(payload.instructions).trim(), 6000);
    if (payload.skillIds !== undefined) {
      const ids = [...new Set(asStringArray(payload.skillIds))];
      const unknown = ids.find(skillId => !data.skills.some(skill => skill.id === skillId));
      if (unknown) throw new StudioError(`找不到绑定的 Skill：${unknown}`, 'VALIDATION_ERROR');
      role.skillIds = ids;
    }
    if (payload.execution !== undefined) {
      const raw = record(payload.execution);
      const environmentId = asText(raw.environmentId).trim() || DSH_ENVIRONMENT_ID;
      if (environmentId !== DSH_ENVIRONMENT_ID) {
        throw new StudioError('当前只支持 DSH 执行环境。', 'VALIDATION_ERROR');
      }
      const agentId = asText(raw.agentId).trim() || null;
      if (agentId && agentId.length > 120) {
        throw new StudioError('Agent 标识格式不正确。', 'VALIDATION_ERROR');
      }
      role.execution = { environmentId, agentId };
    }
    if (!role.name) throw new StudioError('岗位名称不能为空。', 'VALIDATION_ERROR');
    if (!role.instructions.trim()) throw new StudioError('岗位的职责与定位不能为空。', 'VALIDATION_ERROR');
    role.revision += 1;
    role.updatedAt = now;
    if (!existing) data.roles.push(role);
    this.log(data, 'role', `${existing ? '更新' : '新建'}岗位「${role.name}」为 v${role.revision}。`);
    return { roleId: role.id };
  }

  private mediaModelFor(data: StudioData, capability: MediaCapability): ModelProfile {
    const profile = data.models.find(model => model.capability === capability && Boolean(model.model?.trim()));
    const label = MEDIA_LABELS[capability];
    if (!profile) {
      throw new StudioError(`还没有可用的${label}模型。请先在「模型与渠道」填写同类型模型档案的模型 ID。`, 'MEDIA_NOT_CONFIGURED');
    }
    if (!profile.endpoint?.trim()) {
      throw new StudioError(`模型「${profile.name}」还没有配置 API 端点。`, 'MEDIA_NOT_CONFIGURED');
    }
    if (!profile.credentialRef?.trim()) {
      throw new StudioError(`模型「${profile.name}」还没有配置凭据引用。`, 'MEDIA_CREDENTIAL_MISSING');
    }
    return profile;
  }

  private mediaImageUrl(value: unknown): string {
    const text = asText(value).trim();
    if (!text) throw new StudioError('3D 生成需要一张参考图的公网 URL。', 'VALIDATION_ERROR');
    if (text.length > 8192) throw new StudioError('参考图 URL 过长。', 'VALIDATION_ERROR');
    let parsed: URL;
    try {
      parsed = new URL(text);
    } catch {
      throw new StudioError('参考图 URL 不是有效的链接。', 'VALIDATION_ERROR');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new StudioError('参考图 URL 只支持 http 或 https。', 'VALIDATION_ERROR');
    }
    return text;
  }

  private mediaCall(record: Pick<MediaGeneration, 'capability' | 'provider' | 'model' | 'endpoint' | 'credentialRef' | 'prompt' | 'sourceImageUrl' | 'taskId'>): MediaCall {
    return {
      capability: record.capability,
      provider: record.provider,
      model: record.model,
      endpoint: record.endpoint,
      credentialRef: record.credentialRef,
      prompt: record.prompt,
      ...(record.sourceImageUrl ? { imageUrl: record.sourceImageUrl } : {}),
      ...(record.taskId ? { taskId: record.taskId } : {}),
    };
  }

  private async generateMedia(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const skill = this.skill(data, payload);
    const spec = skill.media;
    if (!spec) throw new StudioError('这个 Skill 不是可执行的媒体 Skill。', 'VALIDATION_ERROR');
    if (!this.media) throw new StudioError('媒体生成服务当前不可用，请检查插件宿主服务。', 'MEDIA_UNAVAILABLE');
    const profile = this.mediaModelFor(data, spec.capability);
    let prompt: string;
    if (spec.capability === '3d') {
      prompt = asText(payload.prompt).trim().slice(0, 4000) || '从参考图生成 3D 模型';
    } else {
      prompt = requiredText(payload.prompt, '提示词');
      if (prompt.length > 4000) throw new StudioError('提示词不能超过 4000 个字符。', 'VALIDATION_ERROR');
    }
    const sourceImageUrl = spec.capability === '3d' ? this.mediaImageUrl(payload.imageUrl) : undefined;
    const call: MediaCall = {
      capability: spec.capability,
      provider: profile.provider,
      model: profile.model!.trim(),
      endpoint: profile.endpoint!.trim(),
      credentialRef: profile.credentialRef!.trim(),
      prompt,
      ...(sourceImageUrl ? { imageUrl: sourceImageUrl } : {}),
    };
    let submission: MediaSubmission;
    try {
      submission = await this.media.submit(call);
    } catch (error) {
      throw asStudioError(error);
    }
    const now = this.now();
    const record: MediaGeneration = {
      id: this.makeId('media'),
      skillId: skill.id,
      skillName: skill.name,
      capability: spec.capability,
      provider: call.provider,
      model: call.model,
      modelLabel: profile.name,
      endpoint: call.endpoint,
      credentialRef: call.credentialRef,
      prompt,
      ...(sourceImageUrl ? { sourceImageUrl } : {}),
      status: submission.status,
      ...(submission.taskId ? { taskId: submission.taskId } : {}),
      ...(submission.format ? { format: submission.format } : {}),
      ...(submission.mime ? { mime: submission.mime } : {}),
      createdAt: now,
      updatedAt: now,
    };
    if (submission.status === 'succeeded') {
      if (!submission.fileUrl) throw new StudioError('媒体生成结果缺少下载地址。', 'MEDIA_OUTPUT_INVALID');
      await this.storeMedia(record, call, submission);
    } else if (submission.status === 'failed') {
      record.error = submission.error || '媒体生成失败。';
      record.completedAt = now;
    }
    data.media.unshift(record);
    if (record.status === 'succeeded') {
      this.log(data, 'media', `使用「${skill.name}」生成${MEDIA_LABELS[spec.capability]}，已保存到媒体库。`);
    }
    return { mediaId: record.id, status: record.status };
  }

  private async refreshMedia(data: StudioData, payload: Record<string, unknown>): Promise<unknown> {
    const mediaId = requiredText(payload.mediaId, '媒体记录 ID');
    const record = data.media.find(item => item.id === mediaId);
    if (!record) throw new StudioError('找不到这条媒体生成记录。', 'NOT_FOUND');
    if (record.status !== 'pending') return { mediaId: record.id, status: record.status };
    if (!this.media) throw new StudioError('媒体生成服务当前不可用，请检查插件宿主服务。', 'MEDIA_UNAVAILABLE');
    if (!record.taskId) throw new StudioError('这条生成记录缺少任务 ID，无法刷新。', 'INVALID_STATE');
    const call = this.mediaCall(record);
    let submission: MediaSubmission;
    try {
      submission = await this.media.poll({ ...call, taskId: record.taskId });
    } catch (error) {
      throw asStudioError(error);
    }
    const now = this.now();
    if (submission.status === 'pending') {
      record.updatedAt = now;
      return { mediaId: record.id, status: 'pending' };
    }
    if (submission.status === 'failed') {
      record.status = 'failed';
      record.error = submission.error || '媒体任务生成失败。';
      record.completedAt = now;
      record.updatedAt = now;
      this.log(data, 'media', `「${record.skillName}」生成失败。`);
      return { mediaId: record.id, status: 'failed' };
    }
    if (!submission.fileUrl) throw new StudioError('媒体任务已完成，但没有返回下载地址。', 'MEDIA_OUTPUT_INVALID');
    await this.storeMedia(record, call, submission);
    this.log(data, 'media', `「${record.skillName}」生成完成，已保存到媒体库。`);
    return { mediaId: record.id, status: record.status };
  }

  private async storeMedia(record: MediaGeneration, call: MediaCall, submission: MediaSubmission): Promise<void> {
    if (!this.media || !submission.fileUrl) throw new StudioError('媒体生成结果缺少下载地址。', 'MEDIA_OUTPUT_INVALID');
    let artifact: { bytes: Uint8Array; contentType?: string };
    try {
      artifact = await this.media.download(call, submission.fileUrl);
    } catch (error) {
      throw asStudioError(error);
    }
    const format = submission.format ?? record.format;
    const extension = mediaExtension(record.capability, format);
    const base = record.id.replace(/[^a-zA-Z0-9_-]/g, '_') || 'media';
    const fileName = `${base}.${extension}`;
    await mkdir(this.mediaDir, { recursive: true });
    await writeFile(path.join(this.mediaDir, fileName), artifact.bytes);
    const completedAt = this.now();
    const contentType = artifact.contentType?.split(';')[0]?.trim();
    record.status = 'succeeded';
    record.fileName = fileName;
    record.format = format ?? extension;
    record.mime = submission.mime ?? (contentType || mediaMime(record.capability, format));
    record.bytes = artifact.bytes.byteLength;
    if (submission.width !== undefined) record.width = submission.width;
    if (submission.height !== undefined) record.height = submission.height;
    if (submission.durationMs !== undefined) record.durationMs = submission.durationMs;
    if (submission.usage) record.usage = submission.usage;
    if (submission.taskId) record.taskId = submission.taskId;
    record.completedAt = completedAt;
    record.updatedAt = completedAt;
    delete record.error;
  }

  async readMedia(mediaId: string): Promise<{ record: MediaGeneration; bytes: Buffer; contentType: string }> {
    await this.init();
    await this.pending;
    const record = (this.data as StudioData).media.find(item => item.id === mediaId);
    if (!record || !record.fileName) throw new StudioError('找不到这个媒体文件。', 'NOT_FOUND');
    const fileName = safeFilePart(record.fileName);
    let bytes: Buffer;
    try {
      bytes = await readFile(path.join(this.mediaDir, fileName));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new StudioError('媒体文件不存在。', 'NOT_FOUND');
      throw new StudioError(`读取媒体文件失败：${errorMessage(error)}`, 'IO_ERROR');
    }
    return { record: clone(record), bytes, contentType: record.mime || mediaMime(record.capability, record.format) };
  }

  async readExport(exportId: string): Promise<{ record: ExportRecord; text: string }> {
    await this.init();
    const record = clone((this.data as StudioData).exports.find(item => item.id === exportId));
    if (!record) throw new StudioError('找不到这个导出包。', 'NOT_FOUND');
    const safeName = safeFilePart(record.fileName);
    const text = await readFile(path.join(this.exportsDir, safeName), 'utf8');
    return { record, text };
  }

  async readExportFile(exportId: string, fileKey: string): Promise<{ record: ExportRecord; file: ExportFile; text: string }> {
    await this.init();
    const record = clone((this.data as StudioData).exports.find(item => item.id === exportId));
    if (!record) throw new StudioError('找不到这个导出包。', 'NOT_FOUND');
    const file = record.publishFiles?.find(item => item.key === fileKey);
    if (!file) throw new StudioError('找不到这个发布文件。', 'NOT_FOUND');
    const safeName = safeFilePart(file.fileName);
    let text: string;
    try {
      text = await readFile(path.join(this.exportsDir, safeName), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new StudioError('发布文件不存在。', 'NOT_FOUND');
      throw new StudioError(`读取发布文件失败：${errorMessage(error)}`, 'IO_ERROR');
    }
    return { record, file: clone(file), text };
  }

  private async readExportStored(name: string, missingMessage: string): Promise<Buffer> {
    const safeName = safeFilePart(name);
    try {
      return await readFile(path.join(this.exportsDir, safeName));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new StudioError(missingMessage, 'NOT_FOUND');
      throw new StudioError(`读取发布包文件失败：${errorMessage(error)}`, 'IO_ERROR');
    }
  }

  async readExportMedia(exportId: string, mediaKey: string): Promise<{ record: ExportRecord; file: ExportMediaFile; bytes: Buffer }> {
    await this.init();
    const record = clone((this.data as StudioData).exports.find(item => item.id === exportId));
    if (!record) throw new StudioError('找不到这个导出包。', 'NOT_FOUND');
    const file = record.mediaFiles?.find(item => item.key === mediaKey);
    if (!file) throw new StudioError('找不到这个发布包素材。', 'NOT_FOUND');
    const bytes = await this.readExportStored(file.fileName, '发布包素材不存在。');
    return { record, file: clone(file), bytes };
  }

  async readExportArchive(exportId: string): Promise<{ record: ExportRecord; bytes: Buffer }> {
    await this.init();
    const record = clone((this.data as StudioData).exports.find(item => item.id === exportId));
    if (!record) throw new StudioError('找不到这个导出包。', 'NOT_FOUND');
    if (!record.publishFiles?.length) throw new StudioError('这个导出没有可打包的发布文件。', 'NOT_FOUND');
    const entries: Array<{ name: string; data: Buffer }> = [];
    for (const file of record.publishFiles) {
      entries.push({ name: file.fileName, data: await this.readExportStored(file.fileName, '发布文件不存在。') });
    }
    for (const file of record.mediaFiles ?? []) {
      entries.push({ name: file.fileName, data: await this.readExportStored(file.fileName, '发布包素材不存在。') });
    }
    entries.push({ name: record.fileName, data: await this.readExportStored(record.fileName, '导出校验文件不存在。') });
    return { record, bytes: buildZip(entries, record.createdAt) };
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof StudioError) return error.message;
  if (error instanceof Error) return error.message;
  return String(error);
}

export type { ChannelPack };
