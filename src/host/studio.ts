import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  ActionRequest,
  ActionResponse,
  Activity,
  Approval,
  ChannelPack,
  ExportRecord,
  Project,
  RoleProfile,
  Skill,
  StudioData,
} from '../shared/types';
import { buildContent, charCount, countErrors, clip, evaluateProject } from './generator';
import { createSeedData } from './seed';
import { createRun, refreshRun } from './workflow';

export type IdFactory = (prefix: string) => string;

export interface StudioEngineOptions {
  rootDir: string;
  /** Injectable clock for deterministic tests and reproducible audits. */
  now?: () => number;
  makeId?: IdFactory;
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

function isStudioData(value: unknown): value is StudioData {
  const item = record(value);
  return (
    item.version === 1 &&
    Array.isArray(item.roles) &&
    Array.isArray(item.skills) &&
    Array.isArray(item.channels) &&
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

const ROLE_COLORS = ['#3B82F6', '#7C5CFF', '#F25F7A', '#D97706', '#0EA5A4', '#8B5CF6', '#EC4899'];

export class StudioEngine {
  readonly rootDir: string;
  readonly stateFile: string;
  readonly exportsDir: string;
  private readonly clock: () => number;
  private readonly makeId: IdFactory;
  private data: StudioData | null = null;
  private initPromise: Promise<void> | null = null;
  private pending: Promise<unknown> = Promise.resolve();

  constructor(options: StudioEngineOptions) {
    this.rootDir = options.rootDir;
    this.stateFile = path.join(options.rootDir, 'studio.json');
    this.exportsDir = path.join(options.rootDir, 'exports');
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? defaultMakeId;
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
      this.data = parsed;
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

  async snapshot(): Promise<StudioData> {
    await this.init();
    await this.pending;
    return clone(this.data as StudioData);
  }

  async dispatch(action: ActionRequest): Promise<ActionResponse> {
    return this.enqueue(async () => {
      await this.init();
      const next = clone(this.data as StudioData);
      const result = await this.applyAction(next, action.type, record(action.payload));
      await this.persist(next);
      this.data = next;
      return { snapshot: clone(next), result: result === undefined ? null : result };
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
    if (index >= 0) data.runs[index] = refreshRun(data.runs[index], project, this.now());
  }

  private channelIds(data: StudioData, value: unknown): string[] {
    const ids = asStringArray(value);
    if (!ids.length) throw new StudioError('至少选择一个发布渠道。', 'VALIDATION_ERROR');
    const unknown = ids.find(id => !data.channels.some(channel => channel.id === id));
    if (unknown) throw new StudioError(`未找到渠道：${unknown}`, 'VALIDATION_ERROR');
    return [...new Set(ids)];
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
      case 'skill.saveDraft':
        return this.saveSkillDraft(data, payload);
      case 'skill.publish':
        return this.publishSkill(data, payload);
      case 'skill.rollback':
        return this.rollbackSkill(data, payload);
      case 'skill.debug':
        return this.debugSkill(data, payload);
      case 'role.save':
        return this.saveRole(data, payload);
      default:
        throw new StudioError(`未知操作：${type}`, 'UNKNOWN_ACTION');
    }
  }

  private createProject(data: StudioData, payload: Record<string, unknown>): unknown {
    const title = requiredText(payload.title, '标题');
    const channelIds = this.channelIds(data, payload.channelIds);
    const now = this.now();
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
    };
    data.projects.unshift(project);
    this.log(data, 'project', `新建选题《${project.title}》。`, project.id);
    return { projectId: project.id };
  }

  private generateProject(data: StudioData, payload: Record<string, unknown>): unknown {
    const project = this.project(data, payload);
    if (payload.channelIds !== undefined) project.channelIds = this.channelIds(data, payload.channelIds);
    if (!project.channelIds.length) throw new StudioError('至少选择一个发布渠道。', 'VALIDATION_ERROR');
    if (project.channelIds.some(id => !data.channels.some(channel => channel.id === id))) {
      throw new StudioError('渠道配置已变化，请重新选择渠道。', 'VALIDATION_ERROR');
    }
    const now = this.now();
    const content = buildContent({
      title: project.title,
      brief: project.brief,
      angle: project.angle,
      channelIds: project.channelIds,
      channels: data.channels,
      now,
      makeId: this.makeId,
    });
    project.master = content.master;
    project.variants = content.variants;
    project.review = evaluateProject(project, data.channels, now);
    project.status = countErrors(project.review) ? 'needs_changes' : 'in_review';
    project.approval = null;
    delete project.exportId;
    project.updatedAt = now;
    const run = createRun(project, now, this.makeId);
    data.runs.unshift(run);
    project.runId = run.id;
    this.log(
      data,
      'review',
      `《${project.title}》已生成 ${project.variants.length} 篇渠道稿，${countErrors(project.review) ? '需要修改' : '等待人工确认'}。`,
      project.id,
    );
    return { projectId: project.id, runId: run.id };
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
    this.revalidate(data, project);
    this.log(data, 'project', `更新《${project.title}》的母稿，原确认已失效。`, project.id);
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
      throw new StudioError('请先完成人工确认，再导出内容包。', 'INVALID_STATE');
    }
    const now = this.now();
    const exportId = this.makeId('export');
    const approval = clone(project.approval);
    const baseBundle = {
      format: 'dsh-creator-studio.export',
      formatVersion: 1,
      exportedAt: now,
      project: clone(project),
      channels: clone(data.channels.filter(channel => project.channelIds.includes(channel.id))),
      approval,
      review: clone(project.review),
    };
    const bundle = {
      ...baseBundle,
      contentHash: sha256(JSON.stringify(baseBundle)),
      generator: 'studio-local-preview-engine',
    };
    const fileText = `${JSON.stringify(bundle, null, 2)}\n`;
    const fileName = `${exportId}.json`;
    await mkdir(this.exportsDir, { recursive: true });
    await writeFile(path.join(this.exportsDir, safeFilePart(fileName)), fileText, 'utf8');
    const bytes = Buffer.byteLength(fileText, 'utf8');
    const record: ExportRecord = {
      id: exportId,
      projectId: project.id,
      title: project.title,
      version: data.exports.filter(item => item.projectId === project.id).length + 1,
      hash: sha256(fileText),
      createdAt: now,
      fileName,
      bytes,
    };
    project.status = 'exported';
    project.exportId = exportId;
    project.updatedAt = now;
    data.exports.unshift(record);
    this.syncRun(data, project);
    this.log(data, 'export', `《${project.title}》已导出内容包 v${record.version}。`, project.id);
    return { projectId: project.id, exportId };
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
    this.log(data, 'skill', `「${skill.name}」发布为 stable v${nextVersion}（仅更新本地 Skill 配置，不参与初稿生成）。`);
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

  private debugSkill(data: StudioData, payload: Record<string, unknown>): unknown {
    const skill = this.skill(data, payload);
    const sample = asText(payload.sample).trim() || '在这里粘贴一段样例输入。';
    const stable = skill.versions.find(version => version.version === skill.stableVersion);
    const stableContent = stable?.content.trim() ?? '';
    const suppliedContent = typeof payload.content === 'string' && payload.content.trim() ? payload.content : null;
    const previewContent = suppliedContent !== null ? suppliedContent : skill.draft;
    const editingDraft = suppliedContent !== null && previewContent !== skill.draft;
    const draftChanged = previewContent.trim() !== stableContent;
    const savedDraftChanged = skill.draft.trim() !== stableContent;
    const previewCharacters = charCount(previewContent);
    const rules = previewContent.split('\n').filter(line => line.trim().startsWith('-')).length;
    const sourceDetail = editingDraft
      ? `stable v${skill.stableVersion} · 当前编辑内容有未保存改动`
      : `stable v${skill.stableVersion} · 草稿${savedDraftChanged ? '有改动' : '与稳定版一致'}`;
    const contentLabel = editingDraft ? '当前编辑草稿（未保存）' : savedDraftChanged ? '已保存草稿' : '稳定版';
    return {
      skillId: skill.id,
      mode: 'local_preview',
      stableVersion: skill.stableVersion,
      draftChanged,
      sampleCharacters: charCount(sample),
      previewCharacters,
      trace: [
        { step: '载入 Skill', detail: sourceDetail },
        { step: '读取样例输入', detail: `${charCount(sample)} 个字符` },
        { step: '内容统计', detail: `${previewCharacters} 个字符 · ${rules} 条以「-」开头的列表项（仅统计）` },
        { step: '完成本地预览', detail: '未调用模型、未写入项目、未生成导出文件' },
      ],
      output: `本地预览已载入「${skill.name}」${contentLabel}，只完成字符与列表项统计，不判断可读性或内容质量，也不代表真实模型推理。真实 DSH 会话调试尚未接入。`,
    };
  }

  private saveRole(data: StudioData, payload: Record<string, unknown>): unknown {
    const id = asText(payload.id).trim();
    const existing = id ? data.roles.find(role => role.id === id) : undefined;
    if (id && !existing) throw new StudioError('找不到这个岗位，请刷新后重试。', 'NOT_FOUND');
    const now = this.now();
    const role = existing ?? ({
      id: this.makeId('role'),
      name: '',
      tagline: '',
      description: '',
      color: ROLE_COLORS[data.roles.length % ROLE_COLORS.length],
      initials: '新',
      instructions: '',
      skillIds: [],
      tools: [],
      revision: 0,
      updatedAt: now,
    } satisfies RoleProfile);
    if (payload.name !== undefined) role.name = requiredText(payload.name, '岗位名称');
    if (payload.tagline !== undefined) role.tagline = asText(payload.tagline).trim();
    if (payload.description !== undefined) role.description = asText(payload.description).trim();
    if (payload.instructions !== undefined) role.instructions = asText(payload.instructions).trim();
    if (payload.color !== undefined) role.color = asText(payload.color).trim() || role.color;
    if (payload.initials !== undefined) {
      role.initials = clip(asText(payload.initials).trim() || role.name.slice(0, 1), 2);
    } else if (!existing) {
      role.initials = clip(asText(payload.name).trim().slice(0, 1), 2);
    }
    if (payload.skillIds !== undefined) {
      const ids = [...new Set(asStringArray(payload.skillIds))];
      const unknown = ids.find(skillId => !data.skills.some(skill => skill.id === skillId));
      if (unknown) throw new StudioError(`找不到绑定的 Skill：${unknown}`, 'VALIDATION_ERROR');
      role.skillIds = ids;
    }
    if (payload.tools !== undefined) role.tools = [...new Set(asStringArray(payload.tools))];
    if (!role.name) throw new StudioError('岗位名称不能为空。', 'VALIDATION_ERROR');
    role.revision += 1;
    role.updatedAt = now;
    if (!existing) data.roles.push(role);
    this.log(data, 'role', `${existing ? '更新' : '新建'}岗位「${role.name}」为 v${role.revision}。`);
    return { roleId: role.id };
  }

  async readExport(exportId: string): Promise<{ record: ExportRecord; text: string }> {
    await this.init();
    const record = clone((this.data as StudioData).exports.find(item => item.id === exportId));
    if (!record) throw new StudioError('找不到这个导出包。', 'NOT_FOUND');
    const safeName = safeFilePart(record.fileName);
    const text = await readFile(path.join(this.exportsDir, safeName), 'utf8');
    return { record, text };
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof StudioError) return error.message;
  if (error instanceof Error) return error.message;
  return String(error);
}

export type { ChannelPack };
