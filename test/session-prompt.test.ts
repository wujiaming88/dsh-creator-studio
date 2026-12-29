import { describe, expect, it } from 'vitest';
import { builtinRoles, builtinSkills } from '../src/host/seed';
import { builtinGenerationSkills } from '../src/host/generation-skills';
import { makeSkillFolder } from '../src/host/skill-folder';
import {
  buildBotConversationSystemPrompt,
  buildBotExecutionPrompt,
  buildSkillAuthoringPrompt,
  buildSkillAuthoringSystemPrompt,
} from '../src/host/session-prompt';
import { BRIEF_SAVE_TOOL_NAME, EXECUTION_COMPLETE_TOOL_NAME, SKILL_SAVE_TOOL_NAME } from '../src/shared/constants';

const now = '2026-03-03T08:00:00.000Z';

describe('unified Bot conversation prompt', () => {
  it('includes the Bot identity, setting, brief/execute rules and both tool names', () => {
    const role = builtinRoles(now)[0];
    const prompt = buildBotConversationSystemPrompt({ role, skills: builtinSkills(now), nativeSkills: true });
    expect(prompt).toContain(`你是雕龙阁的 Bot「${role.name}」`);
    expect(prompt).toContain('## Bot：大模型研究');
    expect(prompt).toContain(role.description);
    expect(prompt).toContain(role.instructions);
    expect(prompt).toContain('不要把任务派给其他 Bot');
    expect(prompt).toContain('用户确认前不要执行');
    expect(prompt).toContain('同一条 DSH 会话');
    expect(prompt).toContain(BRIEF_SAVE_TOOL_NAME);
    expect(prompt).toContain(EXECUTION_COMPLETE_TOOL_NAME);
    expect(prompt).not.toContain('主 Bot');
    expect(prompt).not.toContain('子 Bot');
    expect(prompt).toContain('先立主心骨');
    expect(prompt).toContain('800–1600 个中文字');
    expect(prompt).not.toContain('任务书至少写清楚');
    expect(prompt).toContain('只改相关部分并保留仍然成立的内容');
    expect(prompt).toContain('不要把 Skill 正文整段照抄给用户');
  });

  it('uses a native Skill catalog and loading instruction, not full Skill text', () => {
    const role = builtinRoles(now)[0];
    const all = builtinSkills(now);
    const skills = [all[0], all[1]];
    const prompt = buildBotConversationSystemPrompt({ role, skills, nativeSkills: true });
    expect(prompt).toContain('## 已绑定的 Skill（DSH 原生）');
    expect(prompt).toContain('`xhs-publish-guard`（小红书发布合规与限流应对）');
    expect(prompt).toContain('`xhs-deep-read`（链接深读 · 小红书图文）');
    expect(prompt).toContain('调用 DSH 的 `skill` 工具');
    expect(prompt).not.toContain('## 已绑定的 Skill（stable）');
    expect(prompt).not.toContain('#### SKILL.md');
    expect(prompt).not.toContain('不要边看原文边逐句换同义词');
  });

  it('inlines stable Skill folders for presets without the native skill tool', () => {
    const role = builtinRoles(now)[0];
    const all = builtinSkills(now);
    const skills = [all[0], all[1]];
    const prompt = buildBotConversationSystemPrompt({ role, skills, nativeSkills: false });
    expect(prompt).toContain('## 已绑定的 Skill（stable）');
    expect(prompt).toContain('### 小红书发布合规与限流应对');
    expect(prompt).toContain('### 链接深读 · 小红书图文');
    expect(prompt).toContain('先阅读上面已绑定 Skill 的内容');
    expect(prompt).not.toContain('## 已绑定的 Skill（DSH 原生）');
  });

  it('labels the session runtime and its mounted Skill catalog for Codex and Claude Code', () => {
    const role = builtinRoles(now)[0];
    const skills = builtinSkills(now).slice(0, 1);
    const codex = buildBotConversationSystemPrompt({ role, skills, nativeSkills: true, runtime: 'codex' });
    expect(codex).toContain('同一条 Codex 会话');
    expect(codex).toContain('## 已绑定的 Skill（Codex 项目 Skill）');
    expect(codex).toContain('Codex 项目 Skill（.codex/skills）');
    expect(codex).toContain('Codex 的 Skill 能力');
    expect(codex).not.toContain('DSH 原生 Skill');
    const claude = buildBotConversationSystemPrompt({ role, skills, nativeSkills: true, runtime: 'claude-code' });
    expect(claude).toContain('同一条 Claude Code 会话');
    expect(claude).toContain('## 已绑定的 Skill（Claude Code 项目 Skill）');
    expect(claude).toContain('Claude Code 项目 Skill（.claude/skills）');
    expect(claude).toContain('Claude Code 的 Skill 能力');
    const inline = buildBotConversationSystemPrompt({ role, skills, nativeSkills: false, runtime: 'codex' });
    expect(inline).toContain('## 已绑定的 Skill（stable）');
    expect(inline).not.toContain('.codex/skills');
  });

  it('degrades gracefully with empty descriptions, no Skills and missing stable content', () => {
    const base = builtinRoles(now)[0];
    const role = { ...base, description: '   ', instructions: '  ' };
    const missing = {
      ...builtinSkills(now)[0],
      stableVersion: 999,
      draftFiles: makeSkillFolder('xhs-publish-guard', '用于测试；在测试场景使用。', '# 草稿正文\n\n草稿正文。'),
    };
    const prompt = buildBotConversationSystemPrompt({ role, skills: [missing], nativeSkills: false });
    expect(prompt).toContain('## Bot：大模型研究');
    expect(prompt).toContain('### 小红书发布合规与限流应对\n（这个 Skill 当前没有正文。）');
    expect(buildBotConversationSystemPrompt({ role: base, skills: [], nativeSkills: true }))
      .toContain('## 已绑定的 Skill（DSH 原生）\n（本次没有绑定 Skill。）');
    const noDescription = buildBotConversationSystemPrompt({ role: { ...base, description: '', instructions: '你是协作 Bot。' }, skills: [] });
    expect(noDescription).toContain('## Bot：大模型研究\n\n你是协作 Bot。');
    expect(noDescription).toContain('（本次没有绑定 Skill。）');
  });

  it('names only the bound generation Skills and keeps API details out of the brief guidance', () => {
    const image = builtinGenerationSkills(now).find(skill => skill.slug === 'image-generation')!;
    const prompt = buildBotConversationSystemPrompt({ role: builtinRoles(now)[0], skills: [image], nativeSkills: true });
    expect(prompt).toContain('### 生成类 Skill 的使用方式');
    expect(prompt).toContain('本次已绑定的生成 Skill：`image-generation`（图像生成）。');
    expect(prompt).toContain('使用 `image-generation` Skill');
    for (const slug of ['video-generation', 'audio-generation', '3d-generation']) expect(prompt).not.toContain(slug);
    expect(prompt).toContain('不要在任务书里展开模型 ID、API 字段、调用步骤或长提示词模板');
    expect(prompt).not.toContain('doubao-seedream-5-5-261028');
    // xhs-deep-read is a method Skill whose own description mentions the image-generation Skill by slug.
    const nonGeneration = builtinSkills(now).filter(skill => skill.slug !== 'xhs-deep-read');
    const plain = buildBotConversationSystemPrompt({ role: builtinRoles(now)[0], skills: nonGeneration, nativeSkills: true });
    expect(plain).not.toContain('生成类 Skill 的使用方式');
    expect(plain).not.toContain('image-generation');
  });

  it('builds the Host confirmation message for the same session', () => {
    const attachments = [
      { id: 'a1', kind: 'image', name: '参考图.png', mediaType: 'image/png', uploadBytes: 10, createdAt: now },
      { id: 'a2', kind: 'file', name: '资料.pdf', mediaType: 'application/pdf', uploadBytes: 20, createdAt: now },
    ] as any;
    const prompt = buildBotExecutionPrompt({ briefFile: '/sessions/s1/briefs/c1.md', attachments });
    expect(prompt.startsWith('[用户已确认任务书，开始执行]')).toBe(true);
    expect(prompt).toContain('/sessions/s1/briefs/c1.md');
    expect(prompt).toContain('请完整阅读任务书文件');
    expect(prompt).toContain('直接按任务书执行');
    expect(prompt).toContain(EXECUTION_COMPLETE_TOOL_NAME);
    expect(prompt).toContain('## 本次附件（2）');
    expect(prompt).toContain('图片：参考图.png');
    expect(prompt).toContain('文件：资料.pdf');
    expect(prompt).toContain('沿用当前会话中的 Bot 设定与已绑定的 Skill');
  });
});

describe('Skill authoring prompts', () => {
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
    expect(newSystem).toContain('每次保存都要包含完整的文件夹');
    const skill = builtinSkills(now).find(candidate => candidate.slug === 'xhs-publish-guard')!;
    const existing = buildSkillAuthoringPrompt({ skill });
    expect(existing).toContain(`我想继续迭代 Skill「${skill.name}」`);
    expect(existing).toContain(`文件夹 ${skill.slug}/`);
    expect(existing).toContain(skill.description);
    expect(existing).toContain('当前 stable：');
    expect(existing).toContain('references/review-checklist.md');
    expect(existing).toContain('name: xhs-publish-guard');
    expect(buildSkillAuthoringSystemPrompt(skill)).toContain(`id: ${skill.id}`);
    expect(buildSkillAuthoringSystemPrompt(skill)).toContain(`slug: ${skill.slug}`);
    const noStable = buildSkillAuthoringPrompt({
      skill: {
        ...skill,
        stableVersion: 999,
        draftFiles: makeSkillFolder('xhs-publish-guard', '新说明；在测试时使用。', '# 新草稿\n\n新草稿内容。'),
      },
    });
    expect(noStable).toContain('当前草稿：\nSkill 文件夹 xhs-publish-guard/');
    expect(noStable).toContain('# 新草稿\n\n新草稿内容。');
    expect(noStable).toContain('（当前没有 stable 内容。）');
  });
});
