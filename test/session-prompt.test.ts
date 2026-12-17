import { describe, expect, it } from 'vitest';
import { builtinChannels, builtinRoles, builtinSkills } from '../src/host/seed';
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
    expect(prompt).toContain('## 领域岗位：大模型研究');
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
    const skill = { ...builtinSkills(now)[0], stableVersion: 999, draft: ' 草稿正文 ' };
    const note = builtinChannels(now)[0];
    const brief = buildBriefPrompt({ idea: '想法', role, skills: [skill], channels: [] });
    expect(brief).toContain('## 领域岗位：大模型研究\n\n## 已绑定的 Skill（stable）');
    expect(brief).toContain('### 来源核查\n（这个 Skill 当前没有正文。）');
    expect(brief).toMatch(/## 本次指定的交付渠道\s+## 你的任务/);
    const emptySkills = buildBriefPrompt({ idea: '想法', role, skills: [], channels: [note] });
    expect(emptySkills).toContain('（本次没有绑定 Skill。）');
    const noDescription = buildBriefPrompt({ idea: 'x', role: { ...role, description: '', instructions: '你是主理人。' }, skills: [], channels: [note] });
    expect(noDescription).toContain('## 领域岗位：大模型研究\n\n你是主理人。');
    const execution = buildExecutionPrompt({ idea: '原始想法', role, skills: [skill], channels: [note], brief: { title: ' 任务书标题 ', content: ' 任务书正文 ' } });
    expect(execution).toContain('### 任务书标题\n任务书正文');
    expect(execution).toContain('## 我最初的想法与背景');
    expect(execution).toContain('## 本次要交付的渠道');
    expect(execution).toContain('这个 Skill 当前没有正文');
    expect(execution).toContain('## 领域岗位：大模型研究');
    const executionEmpty = buildExecutionPrompt({ idea: '  ', role, skills: [], channels: [], brief: { title: 't', content: 'c' } });
    expect(executionEmpty).toContain('（本次没有绑定 Skill。）');
    expect(executionEmpty).toContain('### t\nc');
  });

  it('builds authoring prompts for a new Skill and for an existing draft with or without stable content', () => {
    const newPrompt = buildSkillAuthoringPrompt({});
    expect(newPrompt).toContain('我想创建一个新的 Skill');
    expect(buildSkillAuthoringSystemPrompt()).toContain('这是一次新建 Skill 的会话');
    expect(buildSkillAuthoringSystemPrompt()).toContain(SKILL_SAVE_TOOL_NAME);
    const skill = builtinSkills(now)[0];
    const existing = buildSkillAuthoringPrompt({ skill });
    expect(existing).toContain(`我想继续迭代 Skill「${skill.name}」`);
    expect(existing).toContain(skill.description);
    expect(existing).toContain('当前 stable：');
    expect(buildSkillAuthoringSystemPrompt(skill)).toContain(`id: ${skill.id}`);
    const noStable = buildSkillAuthoringPrompt({ skill: { ...skill, draft: ' 新草稿 ', stableVersion: 999 } });
    expect(noStable).toContain('当前草稿：\n新草稿');
    expect(noStable).toContain('（当前没有 stable 内容。）');
  });
});
