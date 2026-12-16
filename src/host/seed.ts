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
import { createRun, defaultWorkflows, refreshRun } from './workflow';

export type IdFactory = (prefix: string) => string;

const ENTER = '\n';

export function builtinChannels(): ChannelPack[] {
  return [
    {
      id: 'xiaohongshu',
      name: '小红书图文',
      platform: '小红书',
      format: '图文笔记',
      tagline: '短标题 · 强收获 · 话题标签',
      description: '适合把一篇母稿压缩成可以收藏和转发的图文笔记。',
      color: '#F25F7A',
      maxTitle: 20,
      minBody: 60,
      maxBody: 1000,
      minHashtags: 3,
      ruleLines: ['标题不超过 20 字', '正文 60–1000 字', '至少 3 个话题标签', '先给读者收获，再展开方法'],
    },
    {
      id: 'x',
      name: 'X thread',
      platform: 'X',
      format: '短帖串',
      tagline: '观点先行 · 短句节奏',
      description: '把核心判断拆成可以连续阅读的短帖，保留清晰的个人视角。',
      color: '#4F6BED',
      maxTitle: 80,
      minBody: 60,
      maxBody: 280,
      minHashtags: 1,
      ruleLines: ['标题不超过 80 字', '正文 60–280 字', '至少 1 个话题标签', '每条只放一个判断'],
    },
    {
      id: 'bilibili',
      name: 'B 站视频策划',
      platform: '哔哩哔哩',
      format: '视频脚本',
      tagline: '开场钩子 · 章节结构 · 行动清单',
      description: '把观点展开成有开场、拆解和结尾行动的口播脚本。',
      color: '#0EA5A4',
      maxTitle: 60,
      minBody: 120,
      maxBody: 5000,
      minHashtags: 0,
      ruleLines: ['标题不超过 60 字', '正文 120–5000 字', '允许无话题标签', '每段都要推进一个问题'],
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
        '- 标题超出渠道限制。',
        '- 正文为空或过短。',
        '- 话题标签数量不足。',
        '',
        '## 建议',
        '- 绝对化表达改成有条件判断。',
        '- 没有来源卡时明确提示。',
      ].join(ENTER),
      [
        '# 审稿红线',
        '',
        '## 硬问题',
        '- 标题超出渠道限制。',
        '- 正文为空或过短。',
        '- 话题标签数量不足。',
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
  ];
}

export function builtinRoles(now: string): RoleProfile[] {
  return [
    {
      id: 'role-researcher',
      name: '调研编辑',
      tagline: '把零散信息变成可核查的线索',
      description: '在动笔前把简报拆成事实、观点与待核实项，不让未经检验的判断混进母稿。',
      color: '#3B82F6',
      initials: '研',
      instructions: ['先读项目简报和来源卡。', '区分事实、观点和推论。', '每个未解决问题都要显式写出来。'].join(ENTER),
      skillIds: ['skill-source-check'],
      tools: ['项目简报', '来源卡', '待核实清单'],
      revision: 3,
      updatedAt: now,
    },
    {
      id: 'role-editor',
      name: '主编',
      tagline: '定角度、搭骨架、写母稿',
      description: '把选题变成一个清晰可传播的核心判断，并搭建可以被改写的母稿结构。',
      color: '#7C5CFF',
      initials: '编',
      instructions: ['用一个判断统领全篇。', '先结构后润色。', '在母稿里留下可以验证的行动建议。'].join(ENTER),
      skillIds: ['skill-editorial-angle', 'skill-source-check'],
      tools: ['母稿编辑', '来源卡', '版本对比'],
      revision: 4,
      updatedAt: now,
    },
    {
      id: 'role-writer',
      name: '渠道写手',
      tagline: '同一个观点，说对每个平台的语感',
      description: '根据渠道规则改写母稿，而不是简单截短或复制粘贴。',
      color: '#F25F7A',
      initials: '写',
      instructions: ['先读渠道规则，再动笔。', '保留核心判断，改变表达节奏。', '不要把其他平台的结尾照搬过来。'].join(ENTER),
      skillIds: ['skill-xhs-voice', 'skill-video-outline'],
      tools: ['渠道包', '渠道稿', '话题标签'],
      revision: 2,
      updatedAt: now,
    },
    {
      id: 'role-reviewer',
      name: '审稿官',
      tagline: '只审不改，把问题说清楚',
      description: '在人工确认前执行确定性检查，用硬问题与建议两级结果守住质量线。',
      color: '#D97706',
      initials: '审',
      instructions: ['只指出问题，不直接改稿。', '硬问题必须阻塞确认。', '建议只提示，不替创作者做决定。'].join(ENTER),
      skillIds: ['skill-review-gate'],
      tools: ['确定性检查', '审稿清单', '确认前门禁'],
      revision: 2,
      updatedAt: now,
    },
    {
      id: 'role-visual',
      name: '视觉制作',
      tagline: '把观点变成一眼能懂的封面',
      description: '负责封面简报、配图规划与素材槽位，不接管文字判断。',
      color: '#0EA5A4',
      initials: '视',
      instructions: ['先读标题与核心判断。', '每张图只承担一个信息任务。', '生成图片前先确认图片模型槽位是否已连接。'].join(ENTER),
      skillIds: ['skill-cover-brief'],
      tools: ['封面简报', '图片能力槽（未连接）'],
      revision: 1,
      updatedAt: now,
    },
    {
      id: 'role-video',
      name: '短视频制作',
      tagline: '从文字脚本走向镜头与节奏',
      description: '把适合视频的母稿拆成开场、章节、字幕点与结尾行动，为后续视频能力预留结构。',
      color: '#8B5CF6',
      initials: '影',
      instructions: ['先判断这个选题是否适合视频。', '每一节只回答一个问题。', '用镜头目标而不是形容词写分镜。'].join(ENTER),
      skillIds: ['skill-video-outline'],
      tools: ['视频脚本', '分镜清单', '视频能力槽（未连接）'],
      revision: 1,
      updatedAt: now,
    },
  ];
}

export function builtinModels(): ModelProfile[] {
  return [
    {
      id: 'model-local-text',
      name: 'Studio 本地模板',
      provider: '本机 · 离线',
      capability: 'text',
      status: 'ready',
      description: '不联网、可复现的离线模板。',
      note: '适合先验证流程，或在没有可用模型时使用。',
      revision: 1,
      updatedAt: '',
    },
    {
      id: 'model-cover-slot',
      name: '封面图能力槽',
      provider: '未连接',
      capability: 'image',
      status: 'not_configured',
      description: '用于管理与记录图片模型档案。',
      note: '当前只保存配置，尚未接入图片生成。',
      revision: 1,
      updatedAt: '',
    },
    {
      id: 'model-video-slot',
      name: '视频能力槽',
      provider: '未连接',
      capability: 'video',
      status: 'not_configured',
      description: '用于管理与记录视频模型档案。',
      note: '当前只保存配置，尚未接入视频生成。',
      revision: 1,
      updatedAt: '',
    },
  ];
}

export function createSeedData(now: string, makeId: IdFactory): StudioData {
  const channels = builtinChannels();
  const workflows = defaultWorkflows(now);
  const data: StudioData = {
    version: 2,
    roles: builtinRoles(now),
    skills: builtinSkills(now),
    channels,
    models: builtinModels(),
    workflows,
    settings: { generationEngine: 'local', textModel: null },
    projects: [],
    runs: [],
    activities: [],
    exports: [],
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
        engine: 'local',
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
