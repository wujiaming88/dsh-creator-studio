import type {
  ChannelPack,
  MasterDraft,
  RoleProfile,
  Skill,
  SourceCard,
  TokenUsage,
  Variant,
  Workflow,
} from '../shared/types';
import type { IdFactory } from './generator';
import { clip, firstSentence } from './generator';
import type { LlmBridge } from './llm';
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
  bridge: LlmBridge;
  now: string;
  makeId: IdFactory;
  /** When regenerating one channel, keep this master's judgment and facts. */
  existingMaster?: { thesis: string; body: string };
}

export interface ModelGenerationOutput {
  master: MasterDraft;
  variants: Variant[];
  usage?: TokenUsage;
}

function stableSkillContent(skill: Skill): string {
  const stable = skill.versions.find(version => version.version === skill.stableVersion);
  return (stable?.content ?? skill.draft ?? '').trim();
}

/**
 * Only automatic editorial steps feed the prompt; confirm/export remain human gates.
 * Every referenced role and bound Skill contributes its current stable text.
 */
export function buildModelPrompt(input: Omit<ModelGenerationInput, 'bridge' | 'now' | 'makeId'>): { system: string; user: string } {
  const { workflow, roles, skills, channels, channelIds } = input;
  const editorialSteps = workflow.steps.filter(step => step.kind === 'research' || step.kind === 'master' || step.kind === 'adapt' || step.kind === 'review');
  const stepLines = editorialSteps.map((step, index) => {
    const role = roles.find(item => item.id === step.roleId);
    const roleLabel = role ? `${role.name}${role.tagline ? ` · ${role.tagline}` : ''}` : '未指定岗位';
    const bound = role
      ? role.skillIds.map(id => skills.find(skill => skill.id === id)).filter((skill): skill is Skill => Boolean(skill))
      : [];
    const skillBlocks = bound.map(skill => {
      const content = stableSkillContent(skill);
      return content ? `【Skill / ${skill.name}（stable v${skill.stableVersion}）】\n${clip(content, 2600)}` : '';
    }).filter(Boolean);
    const roleInstructions = role?.instructions?.trim();
    return [
      `### 步骤 ${index + 1} · ${step.title}（${step.kind}）`,
      `岗位：${roleLabel}`,
      roleInstructions ? `岗位指令：\n${roleInstructions}` : '',
      step.instruction?.trim() ? `本步要求：\n${step.instruction.trim()}` : '',
      ...skillBlocks,
    ].filter(Boolean).join('\n');
  }).join('\n\n');

  const channelLines = channelIds.map(id => {
    const channel = channels.find(item => item.id === id);
    if (!channel) return `- ${id}`;
    return [
      `- channelId: ${channel.id} | ${channel.name}（${channel.format}）`,
      `  标题最多 ${channel.maxTitle} 字；正文 ${channel.minBody}–${channel.maxBody} 字；至少 ${channel.minHashtags} 个话题标签。`,
      channel.ruleLines.length ? `  规则：${channel.ruleLines.join('；')}` : '',
    ].filter(Boolean).join('\n');
  }).join('\n');

  const system = [
    '你是 Creator Studio 的内容生成引擎。请严格依据给定的工作流、岗位指令与绑定 Skill，把选题简报写成一版可直接审阅的中文母稿和每个渠道的独立稿件。',
    '不要调用工具。只返回一个 JSON 对象，不要输出 Markdown 代码块、解释或 JSON 之外的任何文字。',
    '输出 JSON 结构：',
    '{"thesis":"一句话核心判断","body":"母稿正文，段落之间空一行","sources":[{"title":"来源标题","note":"来源要点","url":"可选链接"}],"variants":[{"channelId":"必须与下方 channelId 一致","title":"渠道标题","body":"渠道正文，段落之间空一行","hashtags":["#话题"]}]}',
    '要求：事实与观点分开；未提供的具体事实不要编造，缺少依据时在正文中明确，并在 sources 里说明来源为项目简报。每个渠道都必须有一条 variant，遵守各自标题、正文长度和标签要求。',
  ].join('\n');

  const user = [
    `选题标题：${input.title}`,
    `内容简报：\n${input.brief.trim() || '（未填写，围绕标题写一版可继续编辑的初稿）'}`,
    `核心角度：${input.angle.trim() || '（未指定，由你提炼一个清晰判断）'}`,
    `当前工作流：${workflow.name} · v${workflow.revision}\n${workflow.description}`,
    `包含渠道：\n${channelLines}`,
    `工作流步骤、岗位与 Skill：\n${stepLines || '（没有额外指令，按通用内容编辑标准完成）'}`,
    input.existingMaster
      ? `已有母稿（必须保留其中的核心判断与事实，只改写指定渠道，不要改写母稿）：\n核心判断：${input.existingMaster.thesis}\n${input.existingMaster.body}`
      : '',
  ].join('\n\n');

  return { system, user };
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
    throw new LlmCallError('模型返回的内容不是合法 JSON，未写回项目。请重试或切换到本地模板。', 'MODEL_OUTPUT_INVALID');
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

export async function generateWithModel(input: ModelGenerationInput): Promise<ModelGenerationOutput> {
  const { system, user } = buildModelPrompt(input);
  const result = await input.bridge.generate({
    provider: input.provider,
    model: input.model,
    system,
    user,
    temperature: 0.45,
    maxTokens: 3200,
  });
  const parsed = doc(parseJsonObject(result.text));
  const thesis = textOf(parsed.thesis);
  const body = textOf(parsed.body);
  if (!thesis) throw new LlmCallError('模型没有返回核心判断（thesis），未写回项目。', 'MODEL_OUTPUT_INVALID');
  if (!body) throw new LlmCallError('模型没有返回母稿正文（body），未写回项目。', 'MODEL_OUTPUT_INVALID');

  const rawVariants = Array.isArray(parsed.variants) ? parsed.variants : [];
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
      throw new LlmCallError(`模型返回的内容缺少「${channel?.name ?? channelId}」渠道稿，未写回项目。请重试或切换本地模板。`, 'MODEL_OUTPUT_INVALID');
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
    master: {
      thesis,
      body,
      sources: normalizeSources(parsed.sources, input.brief, input.makeId),
      updatedAt: input.now,
    },
    variants,
    ...(result.usage ? { usage: result.usage } : {}),
  };
}

export { stableSkillContent };
