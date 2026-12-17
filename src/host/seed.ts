import type {
  Activity,
  ChannelPack,
  ModelProfile,
  Project,
  RoleProfile,
  Skill,
  StudioData,
  Workflow,
} from '../shared/types';
import { buildContent, countErrors, evaluateProject } from './generator';
import { builtinMediaModels, builtinMediaSkills } from './media-library';
import { createRun, defaultWorkflows, refreshRun } from './workflow';
import { DSH_ENVIRONMENT_ID } from '../shared/constants';

export type IdFactory = (prefix: string) => string;

const ENTER = '\n';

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
      ].join('\n'),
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
      ].join('\n'),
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
      ].join('\n'),
      revision: 1,
      updatedAt: now,
    },
  ];
}

function versionedSkill(
  id: string,
  name: string,
  description: string,
  category: string,
  icon: string,
  color: string,
  content: string,
  draft: string,
  now: string,
): Skill {
  return {
    id,
    name,
    description,
    category,
    icon,
    color,
    draft,
    stableVersion: 1,
    stableHistory: [1],
    versions: [{ version: 1, content, note: '初始版本', createdAt: now }],
    updatedAt: now,
  };
}

export function builtinSkills(now: string): Skill[] {
  return [
    versionedSkill(
      'skill-source-check',
      '来源核查',
      '把简报拆成可追溯的来源卡，区分事实、观点与待核实项。',
      '调研',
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
      ].join(ENTER),
      now,
    ),
    versionedSkill(
      'skill-editorial-angle',
      '母稿结构',
      '用一个核心判断搭出可编辑、可验证的母稿结构。',
      '写作',
      'pen',
      '#7C5CFF',
      [
        '# 母稿结构',
        '',
        '- 先写一句核心判断。',
        '- 用三个层次展开：场景、方法、验证。',
        '- 结尾必须给出下一步行动。',
      ].join(ENTER),
      [
        '# 母稿结构',
        '',
        '- 先写一句核心判断。',
        '- 用三个层次展开：场景、方法、验证。',
        '- 结尾必须给出下一步行动。',
      ].join(ENTER),
      now,
    ),
    versionedSkill(
      'skill-xhs-voice',
      '小红书语感',
      '让图文笔记更像一次真诚分享，而不是把长文切碎。',
      '渠道',
      'book',
      '#F25F7A',
      [
        '# 小红书语感',
        '',
        '- 标题写具体收获，不写空泛口号。',
        '- 第一段告诉读者「读完能带走什么」。',
        '- 每 2–3 行留一个呼吸位，结尾给一个可回答的问题。',
      ].join(ENTER),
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
      '审稿红线',
      '只审不改，用硬问题和建议两级结果把住确认前的最后一道门。',
      '审稿',
      'shield',
      '#D97706',
      [
        '# 审稿红线',
        '',
        '## 硬问题',
        '- 渠道不存在，或缺少该渠道的稿件。',
        '- 标题或正文为空。',
        '- 渠道稿基于旧母稿，尚未重新生成。',
        '',
        '## 建议',
        '- 绝对化表达改成有条件判断。',
        '- 没有来源卡时明确提示。',
      ].join(ENTER),
      [
        '# 审稿红线',
        '',
        '## 硬问题',
        '- 渠道不存在，或缺少该渠道的稿件。',
        '- 标题或正文为空。',
        '- 渠道稿基于旧母稿，尚未重新生成。',
        '',
        '## 建议',
        '- 绝对化表达改成有条件判断。',
        '- 没有来源卡时明确提示。',
        '- 建议只提示，不阻塞人工确认。',
      ].join(ENTER),
      now,
    ),
    versionedSkill(
      'skill-cover-brief',
      '封面简报',
      '把标题压缩成一句封面主文案和两句辅助信息。',
      '视觉',
      'image',
      '#0EA5A4',
      ['# 封面简报', '', '- 主文案一句话，不超过 16 字。', '- 辅助信息只保留一个数字或对象。', '- 画面留出标题区，不用文字堆满。'].join(ENTER),
      ['# 封面简报', '', '- 主文案一句话，不超过 16 字。', '- 辅助信息只保留一个数字或对象。', '- 画面留出标题区，不用文字堆满。'].join(ENTER),
      now,
    ),
    versionedSkill(
      'skill-video-outline',
      '视频分镜',
      '把一篇母稿改写成有开场、章节和行动清单的口播结构。',
      '视频',
      'video',
      '#8B5CF6',
      ['# 视频分镜', '', '- 开场 10 秒只讲一个反常识判断。', '- 中段用三个问题推进。', '- 结尾邀请观众做一个小实验。'].join(ENTER),
      ['# 视频分镜', '', '- 开场 10 秒只讲一个反常识判断。', '- 中段用三个问题推进。', '- 结尾邀请观众做一个小实验。'].join(ENTER),
      now,
    ),
    ...builtinMediaSkills(now),
  ];
}

export function builtinRoles(now: string): RoleProfile[] {
  return [
    {
      id: 'role-researcher',
      name: '调研编辑',
      instructions: [
        '你负责在动笔前把简报拆成事实、观点与待核实项，是团队里把零散信息变成可核查线索的人。',
        '先读项目简报和来源卡。区分事实、观点和推论。',
        '每个未解决问题都要显式写出来，不让未经检验的判断混进母稿。',
      ].join(ENTER),
      skillIds: ['skill-source-check'],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
    },
    {
      id: 'role-editor',
      name: '主编',
      instructions: [
        '你负责定角度、搭骨架、写母稿：把选题变成一个清晰可传播的核心判断，并搭建可以被改写的母稿结构。',
        '用一个判断统领全篇。先结构后润色。',
        '在母稿里留下可以验证的行动建议。',
      ].join(ENTER),
      skillIds: ['skill-editorial-angle', 'skill-source-check'],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
    },
    {
      id: 'role-writer',
      name: '渠道写手',
      instructions: [
        '你负责把一个观点说对每个平台的语感：根据渠道定位与规则上下文改写母稿，而不是简单截短或复制粘贴。',
        '先读渠道上下文，再动笔。保留核心判断，改变表达节奏。',
        '不要把其他平台的结尾和互动话术照搬过来。',
      ].join(ENTER),
      skillIds: ['skill-xhs-voice', 'skill-video-outline'],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
    },
    {
      id: 'role-reviewer',
      name: '审稿官',
      instructions: [
        '你负责在人工确认前把问题说清楚：只审不改，用硬问题与建议两级结果守住质量线。',
        '只指出问题，不直接改稿。硬问题必须阻塞确认。',
        '建议只提示，不替创作者做决定。',
      ].join(ENTER),
      skillIds: ['skill-review-gate'],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
    },
    {
      id: 'role-visual',
      name: '视觉制作',
      instructions: [
        '你负责把观点变成一眼能懂的封面，包括封面简报、配图规划与素材槽位，不接管文字判断。',
        '先读标题与核心判断。每张图只承担一个信息任务。',
        '需要配图时调用「图像生成 · Seedream 5.5」，先检查生成结果再采用。',
      ].join(ENTER),
      skillIds: ['skill-cover-brief'],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
    },
    {
      id: 'role-video',
      name: '短视频制作',
      instructions: [
        '你负责从文字脚本走向镜头与节奏，把适合视频的母稿拆成开场、章节、字幕点与结尾行动。',
        '先判断这个选题是否适合视频。每一节只回答一个问题。',
        '用镜头目标而不是形容词写分镜。',
      ].join(ENTER),
      skillIds: ['skill-video-outline'],
      revision: 1,
      updatedAt: now,
      execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
    },
  ];
}

export function builtinModels(now = ''): ModelProfile[] {
  return [
    ...builtinMediaModels(now),
  ];
}

export function createSeedData(now: string, makeId: IdFactory): StudioData {
  const channels = builtinChannels(now);
  const workflows = defaultWorkflows(now);
  const data: StudioData = {
    version: 5,
    roles: builtinRoles(now),
    skills: builtinSkills(now),
    channels,
    models: builtinModels(now),
    workflows,
    settings: { textModel: null },
    projects: [],
    runs: [],
    activities: [],
    exports: [],
    media: [],
  };

  const pushActivity = (kind: Activity['kind'], text: string, projectId?: string) => {
    data.activities.push({
      id: makeId('act'),
      kind,
      text,
      at: now,
      ...(projectId ? { projectId } : {}),
    });
  };

  const sample = (
    id: string,
    title: string,
    brief: string,
    angle: string,
    channelIds: string[],
    stage: 'idea' | 'in_review' | 'approved',
  ): void => {
    const workflow: Workflow = workflows[0];
    const project: Project = {
      id,
      title,
      brief,
      angle,
      channelIds,
      status: 'idea',
      createdAt: now,
      updatedAt: now,
      master: { thesis: '', body: '', sources: [], updatedAt: now },
      variants: [],
      review: null,
      approval: null,
      isSample: true,
      workflowId: workflow.id,
    };
    if (stage !== 'idea') {
      const content = buildContent({ ...project, channels, now, makeId });
      project.master = content.master;
      project.variants = content.variants;
      project.review = evaluateProject(project, channels, now);
      project.status = countErrors(project.review) ? 'needs_changes' : 'in_review';
      project.workflowSnapshot = structuredClone(workflow);
      project.generation = {
        workflowId: workflow.id,
        workflowName: workflow.name,
        workflowRevision: workflow.revision,
        generatedAt: now,
      };
      project.masterRevision = 1;
      const run = createRun(project, now, makeId, workflow);
      project.runId = run.id;
      data.runs.push(run);
      if (stage === 'approved' && !countErrors(project.review)) {
        project.status = 'approved';
        project.approval = { by: '本地创作者', at: now, note: '内容结构清晰，同意进入导出。' };
        data.runs = data.runs.map(item => (item.id === run.id ? refreshRun(item, project, now, workflow) : item));
      }
    }
    data.projects.push(project);
  };

  sample(
    'project-skill-loop',
    '为什么内容团队开始给 Skill 发版本',
    '从一次审稿口径变更讲起，拆解 Skill 草稿、稳定版和回滚为什么比「改一句提示词」更适合团队协作。',
    '让 Skill 像内容一样有版本，团队才敢持续迭代。',
    ['xiaohongshu', 'x'],
    'in_review',
  );
  sample(
    'project-book-series',
    '把一本书拆成 7 天选题库',
    '从一本书的核心观点出发，演示如何拆出一周的选题、标题和内容角度，适合做系列内容。',
    '系列内容的关键不是每天找灵感，而是先把一个问题拆成七个层次。',
    ['xiaohongshu', 'bilibili'],
    'approved',
  );
  sample(
    'project-xhs-sameness',
    '小红书图文为什么越来越像？',
    '观察同一个热点的几篇笔记，拆解模板化表达的原因，并给出 3 个让内容重新有辨识度的具体做法。',
    '像，是因为大家从同一个热词出发；不一样，要从自己的观察和取舍开始。',
    ['xiaohongshu', 'x'],
    'idea',
  );

  pushActivity('review', '《为什么内容团队开始给 Skill 发版本》通过自动校验，等待人工确认。', 'project-skill-loop');
  pushActivity('approval', '《把一本书拆成 7 天选题库》已由本地创作者确认。', 'project-book-series');
  pushActivity('skill', '「小红书语感」有一版新草稿，等待发布到 stable。');
  pushActivity('project', '新建选题《小红书图文为什么越来越像？》。', 'project-xhs-sameness');

  return data;
}
