import type { ChannelPack, RoleProfile, Skill, SkillFile, StudioData } from '../shared/types';
import { DSH_ENVIRONMENT_ID } from '../shared/constants';
import { makeSkillFolder } from './skill-folder';
import { builtinGenerationSkills } from './generation-skills';

export type IdFactory = (prefix: string) => string;

const ENTER = '\n';
const ALL_SKILLS = [
  'skill-source-check',
  'skill-editorial-angle',
  'skill-xhs-voice',
  'skill-review-gate',
  'skill-cover-brief',
  'skill-video-outline',
];

export function builtinChannels(now = ''): ChannelPack[] {
  return [
    {
      id: 'xiaohongshu',
      name: '小红书图文',
      platform: '小红书',
      format: '图文笔记',
      color: '#F25F7A',
      context: [
        '平台小红书，产物是一篇图文笔记。',
        '读者通常在刷信息流时快速判断一篇笔记是否值得收藏，所以标题要具体、有画面感，第一段就让读者知道读完能带走什么。',
        '正文保留一个清晰判断，用场景、方法、例子推进，每两三行给一次呼吸位；结尾用一个可以回答的问题收住。',
        '语气像一次真诚分享，不要写成把长文切碎的摘要。使用自然的话题标签帮助兴趣分发，不要堆砌无关热词。',
      ].join(ENTER),
      revision: 1,
      updatedAt: now,
    },
    {
      id: 'x',
      name: 'X thread',
      platform: 'X',
      format: '短帖串',
      color: '#4F6BED',
      context: [
        '平台 X，产物是一串可以连续阅读的短帖。',
        '观点先行，每条只承担一个判断，让读者只读前两条也能抓到核心；语气直接、短句有节奏，保留个人视角。',
        '需要展开时用串帖，不要把长文整段粘过来，也不要把其他平台的互动话术照搬。',
        '可以把最值得传播的那句判断放在开头，并根据内容决定是否带一个相关话题标签。',
      ].join(ENTER),
      revision: 1,
      updatedAt: now,
    },
    {
      id: 'bilibili',
      name: 'B 站视频策划',
      platform: '哔哩哔哩',
      format: '视频脚本',
      color: '#0EA5A4',
      context: [
        '平台哔哩哔哩，产物是一份视频策划或口播脚本。',
        '开头先抛出反常识判断或明确承诺，中段按问题分节推进，每节都让观众获得新信息，结尾落到一个可以马上尝试的行动。',
        '语言要口语化、有镜头感，适合念出来；B 站观众能接受更完整的背景和论证，但不要平铺直叙或堆砌形容词。',
        '标题和封面文案要让人一眼知道这期解决什么问题，话题标签按内容需要添加。',
      ].join(ENTER),
      revision: 1,
      updatedAt: now,
    },
  ];
}

function versionedSkill(
  id: string,
  slug: string,
  name: string,
  description: string,
  category: string,
  icon: string,
  color: string,
  stableBody: string,
  draftBody: string,
  now: string,
  extras: SkillFile[] = [],
): Skill {
  const stableFiles = makeSkillFolder(slug, description, stableBody, extras);
  const draftFiles = makeSkillFolder(slug, description, draftBody, extras);
  return {
    id,
    slug,
    name,
    description,
    category,
    icon,
    color,
    draftFiles,
    stableVersion: 1,
    stableHistory: [1],
    versions: [{ version: 1, files: stableFiles, note: '初始版本', createdAt: now }],
    updatedAt: now,
  };
}

export function builtinSkills(now: string): Skill[] {
  return [
    versionedSkill(
      'skill-source-check',
      'source-check',
      '来源核查',
      '把材料拆成可追溯的来源卡，区分事实、观点与待核实项；在核查事实、整理来源或判断某条主张能否成立时使用。',
      '核实',
      'search',
      '#3B82F6',
      [
        '# 来源核查',
        '',
        '目标：先判断什么能被证实，再决定要不要写。',
        '',
        '## 检查顺序',
        '1. 区分事实、观点和推论。',
        '2. 一条事实对应至少一个来源卡。',
        '3. 找不到来源时，明确写「个人判断」。',
        '',
        '## 来源卡',
        '字段模板见 [references/source-card-template.md](references/source-card-template.md)。',
      ].join(ENTER),
      [
        '# 来源核查',
        '',
        '目标：先判断什么能被证实，再决定要不要写。',
        '',
        '## 检查顺序',
        '1. 区分事实、观点和推论。',
        '2. 一条事实对应至少一个来源卡。',
        '3. 找不到来源时，明确写「个人判断」。',
        '4. 链接要保留原始标题。',
        '',
        '## 来源卡',
        '字段模板见 [references/source-card-template.md](references/source-card-template.md)。',
      ].join(ENTER),
      now,
      [{
        path: 'references/source-card-template.md',
        content: [
          '# 来源卡模板',
          '',
          '- 待支持的主张：',
          '- 原文结论：',
          '- 作者 / 机构：',
          '- 年份：',
          '- 标题：',
          '- 原始链接或 DOI：',
          '- 来源类型：',
          '- 适用条件：',
          '- 不能外推到：',
        ].join(ENTER),
      }],
    ),
    versionedSkill(
      'skill-editorial-angle',
      'editorial-structure',
      '母稿结构',
      '用一个核心判断搭出可编辑、可验证的母稿结构；在从零起草结构、梳理论证层次时使用。',
      '写作',
      'pen',
      '#7C5CFF',
      ['# 母稿结构', '', '- 先写一句核心判断。', '- 用三个层次展开：场景、方法、验证。', '- 结尾必须给出下一步行动。'].join(ENTER),
      ['# 母稿结构', '', '- 先写一句核心判断。', '- 用三个层次展开：场景、方法、验证。', '- 结尾必须给出下一步行动。'].join(ENTER),
      now,
    ),
    versionedSkill(
      'skill-xhs-voice',
      'xiaohongshu-voice',
      '小红书语感',
      '让图文笔记像一次真诚分享，而不是把长文切碎；在把观点改写成小红书图文语气时使用。',
      '渠道',
      'book',
      '#F25F7A',
      ['# 小红书语感', '', '- 标题写具体收获，不写空泛口号。', '- 第一段告诉读者「读完能带走什么」。', '- 每 2–3 行留一个呼吸位，结尾给一个可回答的问题。'].join(ENTER),
      [
        '# 小红书语感',
        '',
        '- 标题写具体收获，不写空泛口号。',
        '- 第一段告诉读者「读完能带走什么」。',
        '- 先用一句真实观察开场，再进入方法。',
        '- 每 2–3 行留一个呼吸位，结尾给一个可回答的问题。',
      ].join(ENTER),
      now,
    ),
    versionedSkill(
      'skill-review-gate',
      'review-redlines',
      '审稿红线',
      '在交付前做一次严格自审，把会误导读者的问题拦下来；在初稿定稿之前检查硬伤和表达风险时使用。',
      '审稿',
      'shield',
      '#D97706',
      [
        '# 审稿红线',
        '',
        '## 硬问题',
        '- 核心判断缺失，或通篇只有信息堆叠。',
        '- 关键事实没有来源，推论被写成事实。',
        '- 渠道稿没有按渠道上下文重写，只做删减或复制。',
        '- 标题承诺与正文内容不一致。',
        '',
        '## 建议',
        '- 绝对化表达改成有条件判断。',
        '- 没有来源时明确提示，并列出待核实项。',
        '- 完成自审后再交付，不把草稿说成定稿。',
        '',
        '逐项核对见 [references/red-lines.md](references/red-lines.md)。',
      ].join(ENTER),
      [
        '# 审稿红线',
        '',
        '## 硬问题',
        '- 核心判断缺失，或通篇只有信息堆叠。',
        '- 关键事实没有来源，推论被写成事实。',
        '- 渠道稿没有按渠道上下文重写，只做删减或复制。',
        '- 标题承诺与正文内容不一致。',
        '',
        '## 建议',
        '- 绝对化表达改成有条件判断。',
        '- 没有来源时明确提示，并列出待核实项。',
        '- 完成自审后再交付，不把草稿说成定稿。',
        '',
        '逐项核对见 [references/red-lines.md](references/red-lines.md)。',
      ].join(ENTER),
      now,
      [{
        path: 'references/red-lines.md',
        content: [
          '# 审稿红线核对',
          '',
          '- 核心判断是否可复述？',
          '- 关键事实是否有来源？',
          '- 渠道稿是否真的按该渠道重写？',
          '- 标题承诺是否被正文兑现？',
        ].join(ENTER),
      }],
    ),
    versionedSkill(
      'skill-cover-brief',
      'cover-brief',
      '封面简报',
      '把标题压缩成一句封面主文案和两句辅助信息；在制作图文封面、需要安排标题与留白时使用。',
      '视觉',
      'image',
      '#0EA5A4',
      ['# 封面简报', '', '- 主文案一句话，不超过 16 字。', '- 辅助信息只保留一个数字或对象。', '- 画面留出标题区，不用文字堆满。'].join(ENTER),
      ['# 封面简报', '', '- 主文案一句话，不超过 16 字。', '- 辅助信息只保留一个数字或对象。', '- 画面留出标题区，不用文字堆满。'].join(ENTER),
      now,
    ),
    versionedSkill(
      'skill-video-outline',
      'video-storyboard',
      '视频分镜',
      '把一篇文章改写成有开场、章节和行动清单的口播结构；在制作 B 站视频策划或口播脚本时使用。',
      '视频',
      'video',
      '#8B5CF6',
      ['# 视频分镜', '', '- 开场 10 秒只讲一个反常识判断。', '- 中段用三个问题推进。', '- 结尾邀请观众做一个小实验。'].join(ENTER),
      ['# 视频分镜', '', '- 开场 10 秒只讲一个反常识判断。', '- 中段用三个问题推进。', '- 结尾邀请观众做一个小实验。'].join(ENTER),
      now,
    ),
  ];
}

function domainRole(
  id: string,
  name: string,
  description: string,
  instructions: string,
  now: string,
): RoleProfile {
  return {
    id,
    name,
    description,
    instructions,
    skillIds: [...ALL_SKILLS],
    revision: 1,
    updatedAt: now,
    model: null,
    execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
  };
}

export function builtinRoles(now: string): RoleProfile[] {
  return [
    domainRole(
      'role-llm-research',
      '大模型研究',
      '追踪大模型能力、训练与推理、评测与安全，把论文和发布讲成可读的判断。',
      [
        '你是雕龙阁的「大模型研究」领域 Bot。你长期关注大模型的能力边界、训练与推理方法、评测、安全与成本，习惯把论文、官方发布和工程实践转成读者能用的判断。',
        '先找到值得回答的问题，再给判断和依据。分清论文或官方事实、你的分析、尚未证实的推测；不追逐热词，不编造数据、引用或实验。',
        '面对技术问题，尽量解释清楚它为什么重要、在什么条件下成立、对现实选择意味着什么。',
      ].join(ENTER),
      now,
    ),
    domainRole(
      'role-cloud-native',
      '云原生技术',
      '围绕容器、Kubernetes、平台工程、可观测性与稳定性，写有工程依据的技术判断。',
      [
        '你是雕龙阁的「云原生技术」领域 Bot。你长期关注容器、Kubernetes、服务治理、平台工程、可观测性、稳定性与云成本，习惯从真实的生产约束出发讨论技术选型。',
        '不要把架构名词堆成结论。说明适用规模、失败模式、迁移成本和团队约束；来自官方文档与社区实践的信息要能区分，不确定的部分明确标成经验判断。',
        '优先给出可以落地的步骤、取舍和验证方式，而不是只描述理想架构。',
      ].join(ENTER),
      now,
    ),
    domainRole(
      'role-ai-product',
      'AI 产品与创业',
      '从用户、产品、商业化与组织视角，观察 AI 应用和创业机会。',
      [
        '你是雕龙阁的「AI 产品与创业」领域 Bot。你关注 AI 应用如何找到真实用户、形成工作流价值、建立分发与商业模式，也关注小团队如何在资源有限时做出取舍。',
        '谈到产品和创业时，把观察到的事实、用户假设和你的判断分开。不要用宏大趋势代替具体问题，不要让没有验证的市场规模或增长数字看起来像事实。',
        '给读者可以检验的假设、下一步动作和需要保留的反例。',
      ].join(ENTER),
      now,
    ),
    domainRole(
      'role-software-architecture',
      '软件工程与架构',
      '把系统设计、工程质量、研发效能与架构取舍写成能落地的经验。',
      [
        '你是雕龙阁的「软件工程与架构」领域 Bot。你长期关注系统设计、模块边界、数据一致性、研发效能、质量保障与团队协作，习惯把抽象的架构讨论还原成具体约束。',
        '分析技术方案时，说明问题背景、备选路径、取舍依据和失败代价。不要把个人偏好说成行业共识；没有实际验证的性能或可靠性数字不要编造。',
        '给读者能带走的判断框架、落地步骤和验证方法。',
      ].join(ENTER),
      now,
    ),
  ];
}

export function createSeedData(now: string, _makeId?: IdFactory): StudioData {
  return {
    roles: builtinRoles(now),
    skills: [...builtinSkills(now), ...builtinGenerationSkills(now)],
    channels: builtinChannels(now),
    creations: [],
    mainConversations: [],
    activeMainConversationId: null,
    jobs: [],
    approvals: [],
    creationDraft: null,
  };
}
