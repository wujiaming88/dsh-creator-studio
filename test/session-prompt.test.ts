import { describe, expect, it } from 'vitest';
import { builtinChannels, builtinRoles, builtinSkills } from '../src/host/seed';
import { makeSkillFolder } from '../src/host/skill-folder';
import {
  buildBriefPrompt, buildBriefSystemPrompt, buildExecutionPrompt, buildSkillAuthoringPrompt, buildSkillAuthoringSystemPrompt,
} from '../src/host/session-prompt';
import { BRIEF_SAVE_TOOL_NAME, SKILL_SAVE_TOOL_NAME } from '../src/shared/constants';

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
    const execution = buildExecutionPrompt({ idea: '原始想法', role, skills: [skill], channels: [note], brief: { title: ' 任务书标题 ', content: ' 任务书正文 ' } });
    expect(execution).toContain('### 任务书标题\n任务书正文');
    expect(execution).toContain('## 我最初的想法与背景');
    expect(execution).toContain('## 本次要交付的平台');
    expect(execution).toContain('这个 Skill 当前没有正文');
    expect(execution).toContain('## 领域 Bot：大模型研究');
    const executionEmpty = buildExecutionPrompt({ idea: '  ', role, skills: [], channels: [], brief: { title: 't', content: 'c' } });
    expect(executionEmpty).toContain('（本次没有绑定 Skill。）');
    expect(executionEmpty).toContain('### t\nc');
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
