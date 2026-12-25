import { describe, expect, it } from 'vitest';
import { builtinChannels, builtinRoles, builtinSkills } from '../src/host/seed';
import { builtinGenerationSkills } from '../src/host/generation-skills';
import { makeSkillFolder } from '../src/host/skill-folder';
import {
  buildBriefPrompt, buildBriefSystemPrompt, buildExecutionFallbackPrompt, buildExecutionPrompt,
  buildSkillAuthoringPrompt, buildSkillAuthoringSystemPrompt,
} from '../src/host/session-prompt';
import { BRIEF_SAVE_TOOL_NAME, EXECUTION_COMPLETE_TOOL_NAME, SKILL_SAVE_TOOL_NAME } from '../src/shared/constants';

const now = '2026-03-03T08:00:00.000Z';

describe('session prompt context builders', () => {
  it('includes the idea, role description/setting, stable Skills and chosen channels in the brief prompt', () => {
    const role = builtinRoles(now)[0];
    const skills = builtinSkills(now);
    const channels = builtinChannels(now);
    const prompt = buildBriefPrompt({ idea: '  一个研究问题  ', role, skills, channels: [channels[0]] });
    expect(prompt.startsWith('我的创作想法、背景、诉求与方向如下：\n一个研究问题')).toBe(true);
    expect(prompt).toContain('## 领域 Bot：大模型研究');
    expect(prompt).toContain(role.description);
    expect(prompt).toContain(role.instructions);
    expect(prompt).toContain('### 来源核查');
    expect(prompt).toContain('### 小红书语感');
    expect(prompt).toContain('小红书图文');
    expect(prompt).toContain(BRIEF_SAVE_TOOL_NAME);
    expect(prompt).toContain('不要自行启动执行会话');
    expect(buildBriefSystemPrompt()).toContain(BRIEF_SAVE_TOOL_NAME);
    expect(buildBriefSystemPrompt()).toContain('任务书需要回到雕龙阁确认');
  });

  it('degrades gracefully when descriptions are empty, no Skills/channels are bound, or stable content is missing', () => {
    const role = { ...builtinRoles(now)[0], description: '   ', instructions: '  ' };
    const skill = {
      ...builtinSkills(now)[0],
      stableVersion: 999,
      draftFiles: makeSkillFolder('source-check', '用于测试；在测试场景使用。', '# 草稿正文\n\n草稿正文。'),
    };
    const note = builtinChannels(now)[0];
    const brief = buildBriefPrompt({ idea: '想法', role, skills: [skill], channels: [] });
    expect(brief).toContain('## 领域 Bot：大模型研究\n\n## 已绑定的 Skill（stable）');
    expect(brief).toContain('### 来源核查\n（这个 Skill 当前没有正文。）');
    expect(brief).toMatch(/## 本次指定的交付平台\s+## 你的任务/);
    const emptySkills = buildBriefPrompt({ idea: '想法', role, skills: [], channels: [note] });
    expect(emptySkills).toContain('（本次没有绑定 Skill。）');
    const noDescription = buildBriefPrompt({ idea: 'x', role: { ...role, description: '', instructions: '你是协作 Bot。' }, skills: [], channels: [note] });
    expect(noDescription).toContain('## 领域 Bot：大模型研究\n\n你是协作 Bot。');
    const execution = buildExecutionFallbackPrompt({ idea: '原始想法', role, skills: [skill], channels: [note], brief: { title: ' 任务书标题 ', content: ' 任务书正文 ' } });
    expect(execution).toContain('### 任务书标题\n任务书正文');
    expect(execution).toContain('## 我最初的想法与背景');
    expect(execution).toContain('## 本次要交付的平台');
    expect(execution).toContain('这个 Skill 当前没有正文');
    expect(execution).toContain('## 领域 Bot：大模型研究');
    expect(execution).toContain(EXECUTION_COMPLETE_TOOL_NAME);
    const executionEmpty = buildExecutionFallbackPrompt({ idea: '  ', role, skills: [], channels: [], brief: { title: 't', content: 'c' } });
    expect(executionEmpty).toContain('（本次没有绑定 Skill。）');
    expect(executionEmpty).toContain('### t\nc');
  });

  it('asks for a sharp, compact brief instead of a nine-section fill-in template', () => {
    const role = builtinRoles(now)[0];
    const prompt = buildBriefPrompt({ idea: '  一个值得写清的观点  ', role, skills: [], channels: [builtinChannels(now)[0]] });
    const system = buildBriefSystemPrompt();
    // 旧版“任务书至少写清楚”的 9 项固定目录会让真实输出机械展开九节；新提示要求按任务组织、先立核心判断。
    expect(prompt).not.toContain('任务书至少写清楚');
    expect(prompt).toContain('先立主心骨');
    expect(prompt).toContain('不必逐条凑成固定目录');
    expect(prompt).toContain('800–1600 个中文字');
    expect(prompt).toContain('不要用工具逐字统计');
    expect(prompt).toContain('立刻调用工具保存一份完整版本');
    expect(prompt).toContain('不要重复 title 写成 H1');
    expect(prompt).toContain('不要把 Skill 正文整段抄进任务书');
    expect(prompt).toContain('不要把我的想法替换成四平八稳的行业综述');
    expect(prompt).toContain('只改相关部分并保留仍然成立的内容');
    expect(prompt).toContain('不要在未成功时声称已保存');
    expect(prompt).toContain('不要复述整份任务书');
    expect(system).toContain('不要套用固定目录或写空泛套话');
    expect(system).toContain('核心判断与结构成形后直接保存');
    expect(system).toContain('只改相关部分并保留仍然成立的内容');
    expect(system).toContain('工具返回失败时按错误修正并重试');
  });

  it('points to mounted native Skills and asks the model to load them through the skill tool', () => {
    const role = builtinRoles(now)[0];
    const skills = builtinSkills(now).slice(0, 2);
    const context = {
      idea: '一个值得写清的观点',
      role,
      skills,
      channels: [builtinChannels(now)[0]],
    };
    const brief = buildBriefPrompt(context, { nativeSkills: true });
    expect(brief).toContain('## 已绑定的 Skill（DSH 原生）');
    expect(brief).toContain('`source-check`（来源核查）');
    expect(brief).toContain('先调用 DSH 的 `skill` 工具加载本次绑定的全部 Skill');
    expect(brief).not.toContain('## 已绑定的 Skill（stable）');
    expect(brief).not.toContain('#### SKILL.md');
    expect(brief).not.toContain('一条事实对应至少一个来源卡');
    const execution = buildExecutionPrompt({ briefFile: '/tmp/creator-studio/briefs/c1.md' }, { nativeSkills: true });
    expect(execution).toContain('/tmp/creator-studio/briefs/c1.md');
    expect(execution).toContain('DSH 的 `skill` 工具');
    expect(execution).toContain(EXECUTION_COMPLETE_TOOL_NAME);
    expect(execution).not.toContain('## 已绑定的 Skill（DSH 原生）');
    expect(execution).not.toContain('#### SKILL.md');
    const empty = buildBriefPrompt({ ...context, skills: [] }, { nativeSkills: true });
    expect(empty).toContain('## 已绑定的 Skill（DSH 原生）\n（本次没有绑定 Skill。）');
  });

  it('builds a short execution message pointing at the Markdown brief and the completion tool', () => {
    const attachments = [
      { id: 'a1', kind: 'image', name: '参考图.png', mediaType: 'image/png', uploadBytes: 10, createdAt: now },
      { id: 'a2', kind: 'file', name: '资料.pdf', mediaType: 'application/pdf', uploadBytes: 20, createdAt: now },
    ] as any;
    const native = buildExecutionPrompt({ briefFile: '/sessions/s1/briefs/c1.md', attachments }, { nativeSkills: true });
    expect(native).toContain('# 开始执行');
    expect(native).toContain('/sessions/s1/briefs/c1.md');
    expect(native).toContain('请完整阅读任务书文件');
    expect(native).toContain('直接按任务书执行');
    expect(native).toContain('DSH 的 `skill` 工具');
    expect(native).toContain(EXECUTION_COMPLETE_TOOL_NAME);
    expect(native).toContain('## 本次附件（2）');
    expect(native).toContain('图片：参考图.png');
    expect(native).toContain('文件：资料.pdf');
    expect(native).not.toContain('## 本次要交付的平台');
    expect(native).not.toContain('## 已绑定的 Skill（stable）');

    const mounted = buildExecutionPrompt({ briefFile: '/cwd/brief.md' }, { skillFilesAvailable: true });
    expect(mounted).toContain('`.dsh/skills/<slug>/SKILL.md`');
    expect(mounted).toContain('当前工作目录');
    expect(mounted).not.toContain(EXECUTION_COMPLETE_TOOL_NAME + ' 之后');

    const bare = buildExecutionPrompt({ briefFile: '/cwd/brief.md' });
    expect(bare).not.toContain('`skill` 工具');
    expect(bare).not.toContain('本次附件');
  });

  it('names only the bound generation Skills in the brief prompt and keeps API details out of the brief', () => {
    const image = builtinGenerationSkills(now).find(skill => skill.slug === 'image-generation')!;
    const prompt = buildBriefPrompt({
      idea: '做一张带产品截图的封面', role: builtinRoles(now)[0], skills: [image], channels: [builtinChannels(now)[0]],
    }, { nativeSkills: true });
    expect(prompt).toContain('### 生成类 Skill 的使用方式');
    expect(prompt).toContain('本次已绑定的生成 Skill：`image-generation`（图像生成）。');
    expect(prompt).toContain('使用 `image-generation` Skill');
    for (const slug of ['video-generation', 'audio-generation', '3d-generation']) expect(prompt).not.toContain(slug);
    expect(prompt).not.toContain('始终可用');
    expect(prompt).toContain('不要在任务书里展开模型 ID、API 字段、调用步骤或长提示词模板');
    expect(prompt).toContain('只需写清用途、数量、规格 / 风格与在流程中的位置');
    expect(prompt).not.toContain('doubao-seedream-5-5-261028');
    expect(prompt).toContain('Markdown 文件');
    expect(buildBriefSystemPrompt()).toContain('只点名本次实际绑定的对应 Skill');

    const withoutGeneration = buildBriefPrompt({
      idea: '只写一篇文字稿', role: builtinRoles(now)[0], skills: builtinSkills(now), channels: [builtinChannels(now)[0]],
    });
    expect(withoutGeneration).not.toContain('生成类 Skill 的使用方式');
    expect(withoutGeneration).not.toContain('image-generation');
    expect(withoutGeneration).not.toContain('video-generation');
  });

  it('builds authoring prompts for a new Skill and for an existing draft with or without stable content', () => {
    const newPrompt = buildSkillAuthoringPrompt({});
    expect(newPrompt).toContain('我想创建一个新的 Skill');
    expect(newPrompt).toContain('Agent Skills 标准');
    expect(newPrompt).toContain('YAML frontmatter');
    const newSystem = buildSkillAuthoringSystemPrompt();
    expect(newSystem).toContain('这是一次新建 Skill 的会话');
    expect(newSystem).toContain(SKILL_SAVE_TOOL_NAME);
    expect(newSystem).toContain('https://agentskills.io/specification');
    expect(newSystem).toContain('必须等于 Skill 文件夹名（slug）');
    expect(newSystem).toContain('description');
    expect(newSystem).toContain('metadata');
    expect(newSystem).toContain('每次保存都要包含完整的文件夹');
    const skill = builtinSkills(now)[0];
    const existing = buildSkillAuthoringPrompt({ skill });
    expect(existing).toContain(`我想继续迭代 Skill「${skill.name}」`);
    expect(existing).toContain(`文件夹 ${skill.slug}/`);
    expect(existing).toContain(skill.description);
    expect(existing).toContain('当前 stable：');
    expect(existing).toContain('references/source-card-template.md');
    expect(existing).toContain('name: source-check');
    expect(buildSkillAuthoringSystemPrompt(skill)).toContain(`id: ${skill.id}`);
    expect(buildSkillAuthoringSystemPrompt(skill)).toContain(`slug: ${skill.slug}`);
    const noStable = buildSkillAuthoringPrompt({
      skill: {
        ...skill,
        stableVersion: 999,
        draftFiles: makeSkillFolder('source-check', '新说明；在测试时使用。', '# 新草稿\n\n新草稿内容。'),
      },
    });
    expect(noStable).toContain('当前草稿：\nSkill 文件夹 source-check/');
    expect(noStable).toContain('# 新草稿\n\n新草稿内容。');
    expect(noStable).toContain('（当前没有 stable 内容。）');
  });
});
