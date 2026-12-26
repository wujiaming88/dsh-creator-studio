import { afterEach, describe, expect, it } from 'vitest';
import { createSkillSaveTool } from '../src/host/skill-tool';
import { createBriefSaveTool } from '../src/host/brief-tool';
import { createExecutionCompleteTool } from '../src/host/execution-tool';
import { BRIEF_SAVE_TOOL_NAME, EXECUTION_COMPLETE_TOOL_NAME, SKILL_SAVE_TOOL_NAME } from '../src/shared/constants';
import { makeStudioFixture, type StudioFixture } from './support';
import { makeSkillFolder, skillMdOf } from '../src/host/skill-folder';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

describe('Skill authoring save tool', () => {
  it('declares a strict raw JSON Schema tool visible to all sessions', async () => {
    const f = await fixture();
    const tool = createSkillSaveTool(f.engine);
    expect(tool.name).toBe(SKILL_SAVE_TOOL_NAME);
    expect(tool.description).toContain('雕龙阁');
    expect(tool).toMatchObject({ host: 'independent', timeoutMs: 30000 });
    expect(tool.description).toContain('agentskills.io');
    expect(tool.parameters).toMatchObject({ type: 'object', required: ['files'], additionalProperties: false });
    expect(Object.keys(tool.parameters.properties)).toEqual(['skillId', 'slug', 'name', 'category', 'files']);
    expect(tool.parameters.properties.files.items.required).toEqual(['path', 'content']);
    expect(tool.parameters.properties.files.items.additionalProperties).toBe(false);
    expect(tool.output.schema).toMatchObject({ type: 'object', required: ['skillId', 'created', 'slug'], additionalProperties: false });
    expect(tool.isConcurrencySafe({})).toBe(false);
    expect(tool.execute).toBeTypeOf('function');
    expect(tool.output.render).toBeTypeOf('function');
  });

  it('creates and then updates a Skill through the same engine action as the UI', async () => {
    const f = await fixture();
    const tool = createSkillSaveTool(f.engine);
    const firstFiles = makeSkillFolder('evidence-map', '把零散材料放回它要回答的问题里；在整理证据时使用。', '# 证据地图\n\n- 先写下正在回答的问题。', [
      { path: 'references/evidence.md', content: '# 证据位置\n\n- 每条证据写明来源。' },
    ]);
    const created = await tool.execute({
      slug: 'evidence-map', name: '证据地图', category: '核实', files: firstFiles,
    }, {});
    expect(created).toEqual({ skillId: expect.any(String), created: true, slug: 'evidence-map' });
    let saved = (await f.engine.snapshot()).skills.find(skill => skill.id === created.skillId)!;
    expect(saved).toMatchObject({ slug: 'evidence-map', name: '证据地图', description: '把零散材料放回它要回答的问题里；在整理证据时使用。', category: '核实', stableVersion: 1 });
    expect(saved.draftFiles.map(file => file.path)).toEqual(['SKILL.md', 'references/evidence.md']);
    const createdText = tool.output.render({}, created)[0];
    expect(createdText).toEqual({ type: 'text', text: expect.stringContaining('已创建并保存符合 Agent Skills 标准的 Skill 文件夹 evidence-map/') });
    expect(createdText.text).toContain(created.skillId);

    const nextFiles = makeSkillFolder('evidence-map', '把零散材料放回它要回答的问题里；在整理证据时使用。', '# 证据地图\n\n- 先写下问题。\n- 再放证据。');
    const updated = await tool.execute({ skillId: created.skillId, files: nextFiles }, {});
    expect(updated).toEqual({ skillId: created.skillId, created: false, slug: 'evidence-map' });
    saved = (await f.engine.snapshot()).skills.find(skill => skill.id === created.skillId)!;
    expect(skillMdOf(saved.draftFiles)).toContain('再放证据');
    expect(skillMdOf(saved.versions[0].files)).not.toContain('再放证据');
    expect(saved.draftFiles.map(file => file.path)).toEqual(['SKILL.md']);
    const updatedText = tool.output.render({}, updated)[0];
    expect(updatedText.text).toContain('已保存 Skill 文件夹 evidence-map/ 的草稿');
    expect(updatedText.text).toContain(created.skillId);
  });

  it('rejects non-object arguments and surfaces engine validation errors', async () => {
    const f = await fixture();
    const tool = createSkillSaveTool(f.engine);
    await expect(tool.execute(null, {})).rejects.toThrow('需要一个对象参数');
    await expect(tool.execute([], {})).rejects.toThrow('需要一个对象参数');
    await expect(tool.execute({ slug: 'missing-folder', name: '缺文件夹' }, {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(tool.execute({ skillId: 'missing', files: makeSkillFolder('x', '测试用说明；在测试场景使用。', '# X\n\n正文。') }, {})).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(tool.execute({ slug: 'legacy-content', name: '旧格式', content: '# 旧格式正文' }, {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('task-brief save tool', () => {
  async function start(f: StudioFixture) {
    await f.engine.dispatch({ type: 'conversation.create', payload: {} });
    const response = await f.engine.dispatch({
      type: 'conversation.chat',
      payload: { text: '想写一篇上下文工程的文章。', botId: 'role-llm-research' },
    });
    return response.result as { creationId: string; sessionId: string; conversationId: string };
  }

  it('declares a strict schema and resolves the brief session from the calling agent', async () => {
    const f = await fixture();
    const tool = createBriefSaveTool(f.engine);
    expect(tool.name).toBe(BRIEF_SAVE_TOOL_NAME);
    expect(tool.description).toContain('任务书');
    expect(tool.parameters).toMatchObject({ type: 'object', required: ['title', 'content'], additionalProperties: false });
    expect(tool.output.schema).toMatchObject({ required: ['creationId', 'title'], additionalProperties: false });
    expect(tool.output.render({}, { creationId: 'c', title: '标题' })[0].text).toContain('在当前对话的任务卡里确认或修改');
    expect(tool.isConcurrencySafe({})).toBe(false);
    const started = await start(f);
    const saved = await tool.execute({ title: '上下文工程不是塞更多材料', content: '# 任务书\n\n## 目标\n写清楚取舍。' }, { agent: { session: { id: started.sessionId } } });
    expect(saved).toEqual({ creationId: started.creationId, title: '上下文工程不是塞更多材料' });
    const record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record.brief).toMatchObject({ title: '上下文工程不是塞更多材料', content: '# 任务书\n\n## 目标\n写清楚取舍。' });
  });

  it('uses the header/session fallback ids and refuses calls outside brief sessions', async () => {
    const f = await fixture();
    const tool = createBriefSaveTool(f.engine);
    const started = await start(f);
    const saved = await tool.execute({ title: '从 header 来', content: '正文' }, { agent: { session: { header: { id: started.sessionId } } } });
    expect(saved.creationId).toBe(started.creationId);
    await expect(tool.execute({ title: '来自别的会话', content: '正文' }, { agent: { session: { id: 'other-session' } } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(tool.execute({ title: '没有会话', content: '正文' }, {})).rejects.toThrow('无法识别当前 DSH 会话');
    await expect(tool.execute(null, { agent: { session: { id: started.sessionId } } })).rejects.toThrow('需要一个对象参数');
    await expect(tool.execute({ title: '仅 fallback', content: '正文' }, { agent: { id: 'not-our-session' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(tool.execute({ title: '缺正文', content: '' }, { agent: { session: { id: started.sessionId } } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('execution completion tool', () => {
  async function startExecution(f: StudioFixture) {
    await f.engine.dispatch({ type: 'conversation.create', payload: {} });
    const started = await f.engine.dispatch({
      type: 'conversation.chat',
      payload: { text: '想写一篇上下文工程的文章。', botId: 'role-llm-research' },
    });
    const sessionId = (started.result as { sessionId: string }).sessionId;
    const creationId = (started.result as { creationId: string }).creationId;
    await f.engine.dispatch({ type: 'brief.submit', payload: { sessionId, title: '任务书标题', content: '任务书正文' } });
    await f.engine.dispatch({
      type: 'creation.execute',
      payload: { creationId, title: '任务书标题', content: '任务书正文' },
    });
    return { creationId, sessionId };
  }

  it('declares a strict tool and reports completion idempotently through the calling session', async () => {
    const f = await fixture();
    const tool = createExecutionCompleteTool(f.engine);
    expect(tool.name).toBe(EXECUTION_COMPLETE_TOOL_NAME);
    expect(tool.description).toContain('全部交付物都已完成、自检通过时');
    expect(tool.parameters).toMatchObject({ type: 'object', additionalProperties: false });
    expect(tool.parameters.properties.deliverables).toMatchObject({ type: 'array', maxItems: 80 });
    expect(tool.parameters.required).toBeUndefined();
    expect(tool.output.schema).toMatchObject({
      required: ['creationId', 'title', 'completedAt', 'alreadyCompleted', 'deliverableCount'],
      additionalProperties: false,
    });
    expect(tool).toMatchObject({ host: 'independent', timeoutMs: 30000 });
    expect(tool.isConcurrencySafe({})).toBe(false);
    const { creationId, sessionId } = await startExecution(f);
    const first = await tool.execute({}, { agent: { session: { id: sessionId } } });
    expect(first).toMatchObject({ creationId, title: '任务书标题', alreadyCompleted: false });
    expect((first as any).completedAt).toBeTruthy();
    expect(tool.output.render({}, first)[0].text).toContain('已将创作《任务书标题》标记为完成');
    const record = (await f.engine.snapshot()).creations.find(item => item.id === creationId)!;
    expect(record.completedAt).toBe((first as any).completedAt);

    const second = await tool.execute({}, { agent: { session: { header: { id: sessionId } } } });
    expect(second).toMatchObject({ creationId, title: '任务书标题', alreadyCompleted: true });
    expect(tool.output.render({}, second)[0].text).toContain('此前已标记完成');
  });

  it('records declared deliverables in session order and exposes them through the snapshot', async () => {
    const f = await fixture();
    const tool = createExecutionCompleteTool(f.engine);
    const { creationId, sessionId } = await startExecution(f);
    const sessionDir = path.join(f.dir, 'sessions', sessionId);
    await mkdir(path.join(sessionDir, 'images'), { recursive: true });
    await writeFile(path.join(sessionDir, '笔记定稿.md'), '# 定稿\n', 'utf8');
    await writeFile(path.join(sessionDir, 'images', '01-cover.png'), 'fake-png', 'utf8');
    // Files in a running session are not exposed as final deliverables yet.
    expect((await f.engine.snapshot()).artifacts?.[creationId]).toBeUndefined();
    const first = await tool.execute(
      { deliverables: ['笔记定稿.md', 'images/01-cover.png', '笔记定稿.md'] },
      { agent: { session: { id: sessionId } } },
    );
    expect(first).toMatchObject({ creationId, alreadyCompleted: false, deliverableCount: 2 });
    let snapshot = await f.engine.snapshot();
    expect(snapshot.artifacts?.[creationId].map(artifact => artifact.path)).toEqual(['笔记定稿.md', 'images/01-cover.png']);
    expect(snapshot.artifacts?.[creationId].map(artifact => artifact.kind)).toEqual(['markdown', 'image']);
    expect(snapshot.artifacts?.[creationId].every(artifact => artifact.source === 'declared')).toBe(true);

    const second = await tool.execute({}, { agent: { session: { id: sessionId } } });
    expect(second).toMatchObject({ alreadyCompleted: true, deliverableCount: 2 });
    snapshot = await f.engine.snapshot();
    expect(snapshot.artifacts?.[creationId]).toHaveLength(2);
  });

  it('rejects unsafe declared deliverables without completing the creation', async () => {
    const f = await fixture();
    const tool = createExecutionCompleteTool(f.engine);
    const { creationId, sessionId } = await startExecution(f);
    await expect(tool.execute(
      { deliverables: ['../outside.md'] },
      { agent: { session: { id: sessionId } } },
    )).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(tool.execute(
      { deliverables: ['missing.md'] },
      { agent: { session: { id: sessionId } } },
    )).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const record = (await f.engine.snapshot()).creations.find(item => item.id === creationId)!;
    expect(record.completedAt).toBeUndefined();
  });

  it('rejects malformed arguments, missing sessions, unconfirmed sessions and archived conversations', async () => {
    const f = await fixture();
    const tool = createExecutionCompleteTool(f.engine);
    const { creationId, sessionId } = await startExecution(f);
    await expect(tool.execute(null, { agent: { session: { id: sessionId } } })).rejects.toThrow('需要一个对象参数');
    await expect(tool.execute([], { agent: { session: { id: sessionId } } })).rejects.toThrow('需要一个对象参数');
    await expect(tool.execute({}, {})).rejects.toThrow('无法识别当前 DSH 会话');
    await expect(tool.execute({}, { agent: { id: 'unknown' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    // A conversation whose brief has not been confirmed is not in execution.
    const second = await f.engine.dispatch({ type: 'conversation.create', payload: {} });
    const secondConversationId = (second.result as { conversationId: string }).conversationId;
    const unconfirmed = await f.engine.dispatch({
      type: 'conversation.chat',
      payload: { text: '另一个创作', botId: 'role-llm-research' },
    });
    const unconfirmedSession = (unconfirmed.result as { sessionId: string }).sessionId;
    await expect(tool.execute({}, { agent: { session: { id: unconfirmedSession } } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await f.engine.dispatch({
      type: 'brief.submit',
      payload: { sessionId: unconfirmedSession, title: '尚未确认的任务书', content: '尚未确认的正文' },
    });
    await expect(f.engine.dispatch({ type: 'conversation.archive', payload: { conversationId: secondConversationId } }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });

    await tool.execute({}, { agent: { session: { id: sessionId } } });
    const firstConversation = (await f.engine.snapshot()).conversations.find(item => item.sessionId === sessionId)!;
    await f.engine.dispatch({ type: 'conversation.archive', payload: { conversationId: firstConversation.id } });
    await expect(tool.execute({}, { agent: { session: { id: sessionId } } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('writes confirmed Markdown briefs on submit and execution and injects the current file path/skills', async () => {
    const f = await fixture();
    const { creationId, sessionId } = await startExecution(f);
    const file = path.join(f.dir, 'briefs', `${creationId}.md`);
    expect(await readFile(file, 'utf8')).toBe('# 任务书标题\n\n任务书正文\n');
    const boundSkillIds = [
      'skill-source-check', 'skill-editorial-angle', 'skill-xhs-voice',
      'skill-review-gate', 'skill-cover-brief', 'skill-video-outline',
    ];
    expect(sessionId).toBeTruthy();
    const launch = f.sessions.conversationLaunches[0];
    expect(launch.skills.map(skill => skill.id)).toEqual(boundSkillIds);
    expect(launch.skills.some(skill => skill.id.includes('generation'))).toBe(false);
    const executionFollowup = f.sessions.followups.at(-1)!;
    expect(executionFollowup.sessionId).toBe(sessionId);
    expect(executionFollowup.text).toContain(file);
    expect(executionFollowup.text).toContain('[用户已确认任务书，开始执行]');

    // A new conversation is a new creation; editing its brief before confirmation is reflected on execution.
    await f.engine.dispatch({ type: 'conversation.create', payload: {} });
    const second = await f.engine.dispatch({
      type: 'conversation.chat',
      payload: { text: '第二个创作', botId: 'role-llm-research' },
    });
    const secondId = (second.result as { creationId: string }).creationId;
    const secondSession = (second.result as { sessionId: string }).sessionId;
    await f.engine.dispatch({ type: 'brief.submit', payload: { sessionId: secondSession, title: '第一版', content: '第一版正文' } });
    const saved = await f.engine.dispatch({ type: 'brief.submit', payload: { sessionId: secondSession, title: '定稿标题', content: '定稿正文' } });
    expect(saved.result).toMatchObject({ creationId: secondId, title: '定稿标题' });
    const secondFile = path.join(f.dir, 'briefs', `${secondId}.md`);
    expect(await readFile(secondFile, 'utf8')).toBe('# 定稿标题\n\n定稿正文\n');
    await f.engine.dispatch({ type: 'creation.execute', payload: { creationId: secondId, title: '执行时再改的标题', content: '执行时再改的正文' } });
    expect(await readFile(secondFile, 'utf8')).toBe('# 执行时再改的标题\n\n执行时再改的正文\n');
    expect(f.sessions.followups.at(-1)!.text).toContain(secondFile);
  });
});
