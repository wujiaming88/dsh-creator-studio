import type {
  ChannelPack,
  GenerationSessionTrace,
  MasterDraft,
  RoleProfile,
  Skill,
  SourceCard,
  TokenUsage,
  Variant,
  Workflow,
  WorkflowStep,
} from '../shared/types';
import type { IdFactory } from './generator';
import { clip, firstSentence } from './generator';
import type { AgentSessionBridge, AgentSessionResult } from './agent-session';
import { LlmCallError } from './llm';

export interface ModelGenerationInput {
  title: string;
  brief: string;
  angle: string;
  channelIds: string[];
  channels: ChannelPack[];
  workflow: Workflow;
  roles: RoleProfile[];
  skills: Skill[];
  provider: string;
  model: string;
  modelLabel: string;
  bridge: AgentSessionBridge;
  now: string;
  makeId: IdFactory;
  /** When regenerating one channel, keep this master's judgment and facts and run only the adapt step. */
  existingMaster?: { thesis: string; body: string };
}

export interface ModelGenerationOutput {
  master: MasterDraft;
  variants: Variant[];
  usage?: TokenUsage;
  sessions: GenerationSessionTrace[];
}

function stableSkillContent(skill: Skill): string {
  const stable = skill.versions.find(version => version.version === skill.stableVersion);
  return (stable?.content ?? skill.draft ?? '').trim();
}

interface StepContext {
  step?: WorkflowStep;
  role?: RoleProfile;
  skills: Skill[];
}

function stepContext(input: Pick<ModelGenerationInput, 'workflow' | 'roles' | 'skills'>, kind: WorkflowStep['kind']): StepContext {
  const step = input.workflow.steps.find(item => item.kind === kind);
  const role = step?.roleId ? input.roles.find(item => item.id === step.roleId) : undefined;
  const skills = role
    ? role.skillIds.map(id => input.skills.find(skill => skill.id === id)).filter((skill): skill is Skill => Boolean(skill))
    : [];
  return { step, role, skills };
}

function roleContext(input: Pick<ModelGenerationInput, 'workflow' | 'roles' | 'skills'>, kind: WorkflowStep['kind']): { context: StepContext; system: string } {
  const context = stepContext(input, kind);
  const { step, role, skills } = context;
  const parts = [
    `你是雕龙阁工作流「${input.workflow.name}」中的${role ? `「${role.name}」岗位` : '自动步骤'}。这是一次真实的 DSH Agent Session；请按下面的职责、Skill 和步骤要求完成工作。`,
    role?.instructions?.trim()
      ? `## 职责与定位\n${role.instructions.trim()}`
      : '## 职责与定位\n按本步骤要求完成工作。',
    step?.instruction?.trim() ? `## 本步骤要求\n${step.instruction.trim()}` : '',
  ];
  for (const skill of skills) {
    const content = stableSkillContent(skill);
    if (content) parts.push(`## 绑定 Skill：${skill.name}（stable v${skill.stableVersion}）\n${clip(content, 3200)}`);
  }
  return { context, system: parts.join('\n\n') };
}

function channelContext(channels: ChannelPack[], channelIds: string[]): string {
  return channelIds.map(id => {
    const channel = channels.find(item => item.id === id);
    if (!channel) return `### ${id}\n（渠道档案缺失）`;
    return [
      `### channelId: ${channel.id} | ${channel.name}`,
      `平台：${channel.platform}；产物：${channel.format}`,
      channel.context.trim(),
    ].join('\n');
  }).join('\n\n');
}

export function parseJsonObject(raw: string): unknown {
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
    throw new LlmCallError('模型返回的内容不是合法 JSON，未写回项目。请重试。', 'MODEL_OUTPUT_INVALID');
  }
}

function doc(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function textOf(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(item => textOf(item)).filter(Boolean).join('\n\n');
  return '';
}

function textArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(item => typeof item === 'string' ? item.trim() : '').filter(Boolean);
}

function normalizeSources(raw: unknown, brief: string, makeId: IdFactory): SourceCard[] {
  const sources = Array.isArray(raw) ? raw : [];
  const cards: SourceCard[] = [];
  for (const item of sources.slice(0, 5)) {
    const entry = doc(item);
    const title = textOf(entry.title) || '项目简报';
    const note = textOf(entry.note) || textOf(entry.summary) || firstSentence(brief, 90) || '由创作者提供的选题背景。';
    const url = textOf(entry.url);
    cards.push({
      id: makeId('src'),
      title: clip(title, 100),
      note: clip(note, 500),
      ...(url ? { url } : {}),
    });
  }
  if (!cards.length) {
    cards.push({
      id: makeId('src'),
      title: '项目简报',
      note: firstSentence(brief, 90) || '由创作者提供的选题背景。',
    });
  }
  return cards;
}

function totalUsage(usages: Array<TokenUsage | undefined>): TokenUsage | undefined {
  const present = usages.filter((usage): usage is TokenUsage => Boolean(usage));
  if (!present.length) return undefined;
  const inputTokens = present.reduce((sum, usage) => sum + Number(usage.inputTokens ?? 0), 0);
  const outputTokens = present.reduce((sum, usage) => sum + Number(usage.outputTokens ?? 0), 0);
  const totalTokens = present.reduce((sum, usage) => sum + Number(usage.totalTokens ?? (usage.inputTokens + usage.outputTokens)), 0);
  return { inputTokens, outputTokens, totalTokens };
}

function trace(kind: WorkflowStep['kind'], role: RoleProfile | undefined, result: AgentSessionResult): GenerationSessionTrace {
  return {
    kind,
    ...(role ? { roleId: role.id, roleName: role.name } : {}),
    sessionId: result.sessionId,
    ...(result.agentPreset ? { agentPreset: result.agentPreset } : {}),
    ...(result.durationMs !== undefined ? { durationMs: result.durationMs } : {}),
    ...(result.usage ? { usage: result.usage } : {}),
  };
}

async function runStep(input: ModelGenerationInput, context: StepContext, task: 'research' | 'master' | 'adapt', system: string, user: string): Promise<AgentSessionResult> {
  if (!input.bridge) {
    throw new LlmCallError('DSH Agent Session 服务当前不可用，未写回项目。', 'MODEL_UNAVAILABLE');
  }
  const role = context.role;
  const environment = role?.execution?.environmentId;
  if (environment && environment !== 'dsh') {
    throw new LlmCallError(`岗位「${role?.name ?? ''}」绑定了不支持的执行环境「${environment}」，未写回项目。`, 'VALIDATION_ERROR');
  }
  return input.bridge.run({
    task,
    agentPreset: role?.execution?.agentId ?? null,
    provider: input.provider,
    model: input.model,
    system,
    user,
  });
}

/**
 * Run the automatic editorial steps through real DSH Agent Sessions:
 * research → master (create only) → adapt. Each step uses the role configured
 * on the workflow step: its Agent preset, 职责定位 and bound stable Skills.
 * Review / confirm / export remain the existing deterministic + human gates.
 */
export async function generateWithModel(input: ModelGenerationInput): Promise<ModelGenerationOutput> {
  const sessions: GenerationSessionTrace[] = [];
  const usages: Array<TokenUsage | undefined> = [];

  const researchContext = roleContext(input, 'research');
  const masterContext = roleContext(input, 'master');
  const adaptContext = roleContext(input, 'adapt');

  let researchNotes = '';
  let master: MasterDraft;
  if (!input.existingMaster) {
    if (researchContext.context.step) {
      // The research step is part of the fixed six-stage workflow; run it even when the step has no role.
      const researchSystem = [
        researchContext.system,
        '## 输出约定',
        '本步骤的产出是给主编继续使用的内部研究记录，不是最终发布稿。',
        '这是内容生产任务，不是软件工程任务；所需材料已全部在本提示中给出。直接基于选题、岗位职责与 Skill 完成，不需要读取本地文件、查看应用数据或调用工具；不要修改雕龙阁的业务数据。',
        '输出中文纯文本（可用 Markdown 列表），把已知事实、待核实项、潜在反例和可用来源分开写；不要输出 JSON。',
      ].join('\n\n');
      const researchUser = [
        `选题标题：${input.title}`,
        `内容简报：\n${input.brief.trim() || '（未填写，围绕标题写一版可继续编辑的初稿）'}`,
        `核心角度：${input.angle.trim() || '（未指定，由你提炼一个清晰判断）'}`,
        `当前工作流：${input.workflow.name} · v${input.workflow.revision}\n${input.workflow.description}`,
        '请完成本步骤「调研」并输出可直接交给主编的研究记录。',
      ].join('\n\n');
      const research = await runStep(input, researchContext.context, 'research', researchSystem, researchUser);
      researchNotes = clip(research.text.trim(), 6000);
      sessions.push(trace('research', researchContext.context.role, research));
      usages.push(research.usage);
    }

    if (!masterContext.context.step) {
      throw new LlmCallError('当前工作流缺少「母稿起草」步骤，未写回项目。', 'VALIDATION_ERROR');
    }
    const masterSystem = [
      masterContext.system,
      '## 输出约定',
      '这是内容生产任务，不是软件工程任务；所需材料已全部在本提示中给出。直接基于选题、岗位职责、Skill 与前序调研完成，不需要读取本地文件、查看应用数据或调用工具。',
      '只输出一个 JSON 对象，不要输出 Markdown 代码块或 JSON 之外的任何文字。',
      '结构：{"thesis":"一句话核心判断","body":"母稿正文，段落之间空一行","sources":[{"title":"来源标题","note":"来源要点","url":"可选链接"}]}',
      '事实与观点分开；未提供的具体事实不要编造，缺少依据时在正文中明确，并在 sources 里说明来源为项目简报。',
    ].join('\n\n');
    const masterUser = [
      `选题标题：${input.title}`,
      `内容简报：\n${input.brief.trim() || '（未填写，围绕标题写一版可继续编辑的初稿）'}`,
      `核心角度：${input.angle.trim() || '（未指定，由你提炼一个清晰判断）'}`,
      `当前工作流：${input.workflow.name} · v${input.workflow.revision}\n${input.workflow.description}`,
      `前序调研记录：\n${researchNotes || '（没有额外调研记录，按简报完成）'}`,
      '请完成本步骤「母稿起草」。',
    ].join('\n\n');
    const masterResult = await runStep(input, masterContext.context, 'master', masterSystem, masterUser);
    const parsed = doc(parseJsonObject(masterResult.text));
    const thesis = textOf(parsed.thesis);
    const body = textOf(parsed.body);
    if (!thesis) throw new LlmCallError('模型没有返回核心判断（thesis），未写回项目。', 'MODEL_OUTPUT_INVALID');
    if (!body) throw new LlmCallError('模型没有返回母稿正文（body），未写回项目。', 'MODEL_OUTPUT_INVALID');
    master = {
      thesis,
      body,
      sources: normalizeSources(parsed.sources, input.brief, input.makeId),
      updatedAt: input.now,
    };
    sessions.push(trace('master', masterContext.context.role, masterResult));
    usages.push(masterResult.usage);
  } else {
    master = {
      thesis: input.existingMaster.thesis,
      body: input.existingMaster.body,
      sources: [],
      updatedAt: input.now,
    };
  }

  if (!adaptContext.context.step) {
    throw new LlmCallError('当前工作流缺少「渠道改写」步骤，未写回项目。', 'VALIDATION_ERROR');
  }
  const channels = channelContext(input.channels, input.channelIds);
  const adaptSystem = [
    adaptContext.system,
    '## 渠道定位与规则上下文',
    channels,
    '## 输出约定',
    '这是内容生产任务，不是软件工程任务；所需材料已全部在本提示中给出。直接基于母稿、岗位职责、Skill 与渠道上下文完成，不需要读取本地文件、查看应用数据或调用工具。',
    '只输出一个 JSON 对象，不要输出 Markdown 代码块或 JSON 之外的任何文字。',
    '结构：{"variants":[{"channelId":"必须与下方 channelId 一致","title":"渠道标题","body":"渠道正文，段落之间空一行","hashtags":["#话题"]}]}',
    '每个选中的渠道都要有一条 variant。遵守上面的渠道定位与规则上下文；事实与观点分开，不编造未提供的事实。',
  ].join('\n\n');
  const adaptUser = [
    `选题标题：${input.title}`,
    `内容简报：\n${input.brief.trim() || '（未填写）'}`,
    `已有母稿（必须保留其中的核心判断与事实，只改写指定渠道，不要改写母稿）：\n核心判断：${master.thesis}\n${master.body}`,
    `本次需要改写的 channelId：${input.channelIds.join('、')}`,
    '请完成本步骤「渠道改写」并返回 JSON。',
  ].join('\n\n');
  const adaptResult = await runStep(input, adaptContext.context, 'adapt', adaptSystem, adaptUser);
  sessions.push(trace('adapt', adaptContext.context.role, adaptResult));
  usages.push(adaptResult.usage);

  const parsedAdapt = doc(parseJsonObject(adaptResult.text));
  const rawVariants = Array.isArray(parsedAdapt.variants) ? parsedAdapt.variants : [];
  const byChannel = new Map<string, Record<string, unknown>>();
  for (const raw of rawVariants) {
    const entry = doc(raw);
    const channelId = textOf(entry.channelId);
    if (channelId) byChannel.set(channelId, entry);
  }
  const variants: Variant[] = input.channelIds.map(channelId => {
    const entry = byChannel.get(channelId);
    const channel = input.channels.find(item => item.id === channelId);
    if (!entry) {
      throw new LlmCallError(`模型返回的内容缺少「${channel?.name ?? channelId}」渠道稿，未写回项目。请重试。`, 'MODEL_OUTPUT_INVALID');
    }
    const hashtags = textArray(entry.hashtags).map(tag => (tag.startsWith('#') ? tag : `#${tag}`));
    const title = textOf(entry.title);
    const variantBody = textOf(entry.body);
    if (!title || !variantBody) {
      throw new LlmCallError(`模型返回的「${channel?.name ?? channelId}」渠道稿缺少标题或正文，未写回项目。`, 'MODEL_OUTPUT_INVALID');
    }
    return {
      id: input.makeId('var'),
      channelId,
      title,
      body: variantBody,
      hashtags,
      updatedAt: input.now,
      stale: false,
    };
  });

  return {
    master,
    variants,
    ...(totalUsage(usages) ? { usage: totalUsage(usages) } : {}),
    sessions,
  };
}

export { stableSkillContent };
