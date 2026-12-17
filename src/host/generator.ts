import type {
  ChannelPack,
  MasterDraft,
  Project,
  ReviewIssue,
  ReviewResult,
  SourceCard,
  Variant,
} from '../shared/types';

export type IdFactory = (prefix: string) => string;

export interface BuildContentInput {
  title: string;
  brief: string;
  angle: string;
  channelIds: string[];
  channels: ChannelPack[];
  now: string;
  makeId: IdFactory;
}

const BANNED_PATTERN = /全网第一|绝对有效|100%|保证有效|最有效/;

export function charCount(text: string): number {
  return Array.from(text).length;
}

export function clip(text: string, max: number): string {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  if (max <= 0) return '';
  return `${chars.slice(0, max - 1).join('')}…`;
}

export function firstSentence(text: string, max = 80): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  const sentence = normalized.split(/[。！？!?.\n]/)[0]?.trim() || normalized;
  return clip(sentence, max);
}

function paragraphs(text: string): string[] {
  return text
    .split(/\n+/)
    .map(line => line.trim())
    .filter(Boolean);
}

function thesisFor(title: string, brief: string): string {
  const lead = firstSentence(brief, 58);
  if (lead) return lead;
  return `把「${clip(title, 28)}」从“听起来有道理”推进到“今天就能试一次”。`;
}

function hashtagsFor(channelId: string): string[] {
  if (channelId === 'xiaohongshu') return ['#内容创作', '#AI工作流', '#效率工具'];
  if (channelId === 'x') return ['#CreatorEconomy', '#Workflow'];
  return [];
}

function sourceCards(brief: string, makeId: IdFactory): SourceCard[] {
  const urls = brief.match(/https?:\/\/[^\s)）]+/g) ?? [];
  const cards: SourceCard[] = urls.slice(0, 3).map((url, index) => ({
    id: makeId('src'),
    title: `项目简报中的参考链接 ${index + 1}`,
    note: '来自项目简报，导出前请人工核实原始来源。',
    url,
  }));
  cards.push({
    id: makeId('src'),
    title: '项目简报',
    note: firstSentence(brief, 90) || '由创作者提供的选题背景。',
  });
  return cards;
}

/**
 * Builds deterministic content for seeded sample projects and test fixtures.
 * It is not exposed as a user-selectable generation engine: all new text
 * generation goes through the DSH text model path in studio.ts.
 */
export function buildContent(input: BuildContentInput): {
  master: MasterDraft;
  variants: Variant[];
} {
  const topic = clip(input.title.trim() || '未命名选题', 48);
  const brief = input.brief.trim() || `围绕「${topic}」把核心判断、依据和下一步动作讲清楚。`;
  const thesis = thesisFor(topic, input.angle.trim() || brief);
  const lead = firstSentence(brief, 92);
  const opening = lead && lead !== thesis
    ? `先把背景说清楚：${lead}`
    : `围绕「${topic}」，先把问题放回具体场景。`;
  const master: MasterDraft = {
    thesis,
    body: [
      opening,
      '可以从三个问题开始拆：',
      '01. 场景：这项变化具体发生在谁身上，解决哪一个真实问题？',
      '02. 方法：把过程写清楚，让读者能复用，而不是只记住一个漂亮的结论。',
      '03. 验证：用一次小规模试跑，检查它是否真的节省时间或提高质量。',
      `如果只带走一句话：${thesis}`,
      '现在，挑一个今天就能开始的小动作，把判断交给真实反馈。',
    ].join('\n\n'),
    sources: sourceCards(brief, input.makeId),
    updatedAt: input.now,
  };

  const variants: Variant[] = input.channelIds.map(channelId => {
    const channel = input.channels.find(item => item.id === channelId);
    const hashtags = hashtagsFor(channelId);
    let title = topic;
    let body: string;

    if (channelId === 'xiaohongshu') {
      title = clip(topic, channel?.maxTitle ?? 20);
      body = [
        `最近在复盘「${topic}」，把可以带走的 3 点放在这里。`,
        '',
        `01｜先确认场景：不追着热词跑，先找到真实的人与问题。`,
        `02｜再拆方法：${clip(thesis, 50)}`,
        '03｜做一次小验证：把动作缩小到今天就能完成，再决定要不要放大。',
        '',
        `我的判断：${lead}`,
        '',
        '你准备先试哪一步？评论区聊聊。',
      ].join('\n');
    } else if (channelId === 'x') {
      title = clip(topic, channel?.maxTitle ?? 80);
      body = clip(
        [
          `1/ ${clip(thesis, 55)}`,
          '2/ 先辨认场景，再谈工具与流程。',
          '3/ 把方法拆成可以复用的步骤，而不是一次性的技巧。',
          '4/ 用小实验验证，而不是等待一个完美方案。',
          '',
          '你正在解决哪一步？',
        ].join('\n'),
        channel?.maxBody ?? 280,
      );
    } else if (channelId === 'bilibili') {
      title = clip(`【深度拆解】${topic}`, channel?.maxTitle ?? 80);
      body = [
        `【开场】如果把「${topic}」只当成一个热词，我们很容易错过它真正改变的工作方式。`,
        `【问题】${lead}`,
        `【拆解】第一层，先看场景与约束；第二层，看方法能否复用到下一天；第三层，用行动验证判断，而不是用情绪证明立场。${thesis}`,
        '【行动清单】写下你正在处理的一个具体任务，挑出一处最耗时的环节，用一次小实验替换它，并记录开始前后的时间与结果。',
        '【结尾】把这期内容转给你的协作伙伴，一起试试这一个小动作。',
      ].join('\n');
    } else {
      title = clip(topic, channel?.maxTitle ?? 60);
      body = `${lead}\n\n${thesis}\n\n01. 先看真实场景。\n02. 再拆可复用的方法。\n03. 用小实验验证判断。`;
    }

    if (channel) {
      let guard = 0;
      while (charCount(body) < channel.minBody && guard < 20) {
        body = `${body}\n\n补充说明：${brief}`;
        guard += 1;
      }
      if (charCount(body) > channel.maxBody) body = clip(body, channel.maxBody);
      while (hashtags.length < channel.minHashtags) hashtags.push(`#话题${hashtags.length + 1}`);
    }

    return {
      id: input.makeId('var'),
      channelId,
      title,
      body,
      hashtags,
      updatedAt: input.now,
    };
  });

  return { master, variants };
}

/**
 * Deterministic one-channel adaptation of an existing master. Used when the
 * master was edited and only one downstream channel needs regenerating.
 */
export function buildVariantFromMaster(input: {
  topic: string;
  thesis: string;
  brief: string;
  masterBody: string;
  channelId: string;
  channel?: ChannelPack;
  now: string;
  makeId: IdFactory;
}): Variant {
  const topic = clip(input.topic.trim() || '未命名选题', 48);
  const thesis = input.thesis.trim() || thesisFor(topic, input.brief);
  const lead = firstSentence(input.masterBody || input.brief, 92) || thesis;
  const channel = input.channel;
  const hashtags = hashtagsFor(input.channelId);
  let title = topic;
  let body: string;

  if (input.channelId === 'xiaohongshu') {
    title = clip(topic, channel?.maxTitle ?? 20);
    body = [
      `最近在复盘「${topic}」，把可以带走的 3 点放在这里。`,
      '',
      `01｜先确认场景：不追着热词跑，先找到真实的人与问题。`,
      `02｜再拆方法：${clip(thesis, 50)}`,
      '03｜做一次小验证：把动作缩小到今天就能完成，再决定要不要放大。',
      '',
      `我的判断：${lead}`,
      '',
      '你准备先试哪一步？评论区聊聊。',
    ].join('\n');
  } else if (input.channelId === 'x') {
    title = clip(topic, channel?.maxTitle ?? 80);
    body = clip(
      [
        `1/ ${clip(thesis, 55)}`,
        '2/ 先辨认场景，再谈工具与流程。',
        '3/ 把方法拆成可以复用的步骤，而不是一次性的技巧。',
        '4/ 用小实验验证，而不是等待一个完美方案。',
        '',
        '你正在解决哪一步？',
      ].join('\n'),
      channel?.maxBody ?? 280,
    );
  } else if (input.channelId === 'bilibili') {
    title = clip(`【深度拆解】${topic}`, channel?.maxTitle ?? 80);
    body = [
      `【开场】如果把「${topic}」只当成一个热词，我们很容易错过它真正改变的工作方式。`,
      `【问题】${lead}`,
      `【拆解】第一层，先看场景与约束；第二层，看方法能否复用到下一天；第三层，用行动验证判断，而不是用情绪证明立场。${thesis}`,
      '【行动清单】写下你正在处理的一个具体任务，挑出一处最耗时的环节，用一次小实验替换它，并记录开始前后的时间与结果。',
      '【结尾】把这期内容转给你的协作伙伴，一起试试这一个小动作。',
    ].join('\n');
  } else {
    title = clip(topic, channel?.maxTitle ?? 60);
    body = `${lead}\n\n${thesis}\n\n01. 先看真实场景。\n02. 再拆可复用的方法。\n03. 用小实验验证判断。`;
  }

  if (channel) {
    let guard = 0;
    while (charCount(body) < channel.minBody && guard < 20) {
      body = `${body}\n\n补充说明：${input.brief}`;
      guard += 1;
    }
    if (charCount(body) > channel.maxBody) body = clip(body, channel.maxBody);
    while (hashtags.length < channel.minHashtags) hashtags.push(`#话题${hashtags.length + 1}`);
  }

  return {
    id: input.makeId('var'),
    channelId: input.channelId,
    title,
    body,
    hashtags,
    updatedAt: input.now,
    stale: false,
  };
}

export function evaluateProject(project: Project, channels: ChannelPack[], now: string): ReviewResult {
  const issues: ReviewIssue[] = [];
  const pushIssue = (
    level: ReviewIssue['level'],
    code: string,
    message: string,
    suggestion: string,
    channelId?: string,
  ) => {
    issues.push({
      id: `${level}-${code}-${channelId ?? 'master'}-${issues.length + 1}`,
      level,
      code,
      message,
      suggestion,
      ...(channelId ? { channelId } : {}),
    });
  };

  if (!project.channelIds.length) {
    pushIssue('error', 'missing_channels', '还没有选择发布渠道', '至少选择一个渠道，再生成渠道稿。');
  }
  if (!project.master.thesis.trim()) {
    pushIssue('error', 'missing_thesis', '母稿缺少核心判断', '用一句话写清楚这篇内容想让读者记住什么。');
  }
  if (!project.master.body.trim()) {
    pushIssue('error', 'empty_master', '母稿正文为空', '先补充论点、依据与行动建议。');
  }

  for (const channelId of project.channelIds) {
    const channel = channels.find(item => item.id === channelId);
    const variant = project.variants.find(item => item.channelId === channelId);
    if (!channel) {
      pushIssue('error', 'unknown_channel', `渠道 ${channelId} 尚未配置`, '在渠道配置中启用该渠道，或移除它。', channelId);
      continue;
    }
    if (!variant) {
      pushIssue('error', 'missing_variant', `缺少「${channel.name}」渠道稿`, '重新生成，或为这个渠道补一篇稿。', channelId);
      continue;
    }
    if (variant.stale) {
      pushIssue('error', 'stale_variant', `「${channel.name}」渠道稿基于旧母稿`, '母稿已修改，重新生成这个渠道稿后再确认。', channelId);
    }
    const title = variant.title.trim();
    const body = variant.body.trim();
    if (!title) pushIssue('error', 'missing_title', `「${channel.name}」缺少标题`, '补一个具体、可读的标题。', channelId);
    if (!body) pushIssue('error', 'empty_variant', `「${channel.name}」正文为空`, '补充正文后再送审。', channelId);
    if (charCount(title) > channel.maxTitle) {
      pushIssue(
        'error',
        'title_too_long',
        `「${channel.name}」标题超过 ${channel.maxTitle} 字`,
        `当前 ${charCount(title)} 字，请删减到限制内。`,
        channelId,
      );
    }
    if (charCount(body) > 0 && charCount(body) < channel.minBody) {
      pushIssue(
        'error',
        'body_too_short',
        `「${channel.name}」正文低于 ${channel.minBody} 字`,
        `再补充一个依据或行动建议，当前 ${charCount(body)} 字。`,
        channelId,
      );
    }
    if (charCount(body) > channel.maxBody) {
      pushIssue(
        'error',
        'body_too_long',
        `「${channel.name}」正文超过 ${channel.maxBody} 字`,
        `删减重复表达，当前 ${charCount(body)} 字。`,
        channelId,
      );
    }
    if (variant.hashtags.length < channel.minHashtags) {
      pushIssue(
        'error',
        'hashtag_too_few',
        `「${channel.name}」至少需要 ${channel.minHashtags} 个话题标签`,
        `当前 ${variant.hashtags.length} 个，请补足后再确认。`,
        channelId,
      );
    }
    if (BANNED_PATTERN.test(`${title}\n${body}`)) {
      pushIssue(
        'warning',
        'absolute_claim',
        `「${channel.name}」出现绝对化表达`,
        '建议改成有条件的判断，或补充可核实的依据。',
        channelId,
      );
    }
  }

  if (!project.master.sources.length) {
    pushIssue('warning', 'no_sources', '母稿还没有来源卡', '至少记录一条来源或明确标注为个人观点。');
  }

  const errors = issues.filter(issue => issue.level === 'error').length;
  const warnings = issues.length - errors;
  const score = Math.max(0, 100 - errors * 25 - warnings * 5);
  const summary = errors
    ? `发现 ${errors} 个硬问题${warnings ? `、${warnings} 个提醒` : ''}。修改后重新审稿。`
    : warnings
      ? `硬问题已清零，还有 ${warnings} 个提醒，可以进入人工确认。`
      : '全部检查通过，可以进入人工确认。';

  return { issues, reviewedAt: now, summary, score };
}

export function countErrors(review: ReviewResult | null): number {
  return review?.issues.filter(issue => issue.level === 'error').length ?? 0;
}

export function countWarnings(review: ReviewResult | null): number {
  return review?.issues.filter(issue => issue.level === 'warning').length ?? 0;
}

export function linesOf(text: string): string[] {
  return paragraphs(text);
}
