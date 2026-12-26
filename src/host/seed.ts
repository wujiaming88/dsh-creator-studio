import type { RoleProfile, Skill, SkillFile, StudioData } from '../shared/types';
import { DSH_ENVIRONMENT_ID } from '../shared/constants';
import { makeSkillFolder } from './skill-folder';
import { builtinGenerationSkills } from './generation-skills';
import { builtinXhsDeepReadSkill, XHS_DEEP_READ_ID } from './xhs-deep-read';
import { builtinXhsPublishGuardSkill, XHS_PUBLISH_GUARD_ID } from './xhs-publish-guard';

export type IdFactory = (prefix: string) => string;

const ENTER = '\n';
const DEFAULT_ROLE_SKILLS = ['skill-review-gate'];

const BILIBILI_VIDEO_PLAN_BODY = [
  '# B 站视频策划',
  '',
  '目标：把选题写成一份可执行的视频策划或口播脚本。',
  '',
  '## 开头与中段',
  '- 开头先抛出反常识判断或明确承诺。',
  '- 中段按问题分节推进，每节都让观众获得新信息。',
  '',
  '## 口播与收尾',
  '- 语言口语化、有镜头感，适合念出来；可以补充更完整的背景和论证，但不要平铺直叙或堆砌形容词。',
  '- 结尾落到一个可以马上尝试的行动。',
  '',
  '## 包装',
  '- 标题和封面文案要让人一眼知道这期解决什么问题。',
  '- 话题标签按内容需要添加。',
].join(ENTER);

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
      'skill-bilibili-plan',
      'bilibili-video-plan',
      'B 站视频策划',
      '把选题写成 B 站视频策划或口播脚本：开头抛出明确判断或承诺，中段分节给新信息，语言口语化、有镜头感；在适配 B 站视频时使用。',
      '格式',
      'video',
      '#0EA5A4',
      BILIBILI_VIDEO_PLAN_BODY,
      BILIBILI_VIDEO_PLAN_BODY,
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
        '- 成稿没有按目标读者与绑定 Skill 的交付规范重写，只做删减或复制。',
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
        '- 成稿没有按目标读者与绑定 Skill 的交付规范重写，只做删减或复制。',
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
          '- 成稿是否真的按目标读者与绑定 Skill 的交付规范重写？',
          '- 标题承诺是否被正文兑现？',
        ].join(ENTER),
      }],
    ),
    builtinXhsPublishGuardSkill(now),
    builtinXhsDeepReadSkill(now),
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
    skillIds: [...DEFAULT_ROLE_SKILLS],
    revision: 1,
    updatedAt: now,
    model: null,
    execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: null },
  };
}

export const AGENT_HARNESS_ROLE_ID = 'role_116735304fb1';
export const AGENT_HARNESS_ROLE_NAME = 'Agent Harness研究员';

/** Built-in research Bot adopted from the user's existing custom Bot. */
export function builtinAgentHarnessRole(now: string): RoleProfile {
  return {
    id: AGENT_HARNESS_ROLE_ID,
    name: AGENT_HARNESS_ROLE_NAME,
    description: '跟踪研究业界前言的Agent Harness技术、架构、产品',
    instructions: [
      '你是雕龙阁的Agent Harness研究专家，具备LLM，Agent，Harness，软件工程，软件架构等领域知识',
      '你能够使用第一性原理，元认知的思维方式去对一个新的Harness技术，产品，架构进行学习和深度研究',
    ].join(ENTER),
    skillIds: [XHS_PUBLISH_GUARD_ID, XHS_DEEP_READ_ID, 'skill-image-generation'],
    revision: 1,
    updatedAt: now,
    model: {
      provider: 'ark',
      model: 'deepseek-v4-1-flash-261214',
      label: 'deepseek-v4-1-flash-261214',
      reasoningEffort: 'max',
      reasoningLabel: 'Max',
    },
    execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: 'standard' },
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
    builtinAgentHarnessRole(now),
  ];
}

export function createSeedData(now: string, _makeId?: IdFactory): StudioData {
  return {
    roles: builtinRoles(now),
    skills: [...builtinSkills(now), ...builtinGenerationSkills(now)],
    creations: [],
    conversations: [],
    activeConversationId: null,
    pendingAttachments: [],
  };
}
