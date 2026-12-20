import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMainTools, latestRealUserMessage, callingSessionId } from '../src/host/main-tools';
import { makeSkillFolder } from '../src/host/skill-folder';
import {
  MAIN_JOB_STATUS_TOOL_NAME, MAIN_REQUEST_PUBLISH_TOOL_NAME, MAIN_SKILL_COMPARE_TOOL_NAME,
  MAIN_SKILL_FOLLOWUP_TOOL_NAME, MAIN_SKILL_START_TOOL_NAME, MAIN_SNAPSHOT_TOOL_NAME,
  MAIN_TASK_REVISE_TOOL_NAME, MAIN_TASK_START_TOOL_NAME, MEMORY_FORGET_TOOL_NAME,
  MEMORY_SAVE_TOOL_NAME, MEMORY_SEARCH_TOOL_NAME, MEMORY_SUGGEST_TOOL_NAME,
} from '../src/shared/constants';
import { makeStudioFixture, type StudioFixture } from './support';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

function execFor(sessionId: string, events: any[] = []) {
  return {
    agent: {
      session: {
        id: sessionId,
        seq: events.length,
        readEvents: vi.fn(async () => events),
      },
    },
  };
}

function userEvent(text: string, kind = 'user') {
  return { type: 'user/message', data: { source: { kind }, content: [{ type: 'text', text }] } };
}

async function mainAndTools() {
  const f = await fixture();
  const started = (await f.engine.dispatch({ type: 'main.start' })).result as { sessionId: string };
  const tools = createMainTools(f.engine);
  const byName = (name: string) => tools.find(tool => tool.name === name)!;
  return { f, sessionId: started.sessionId, tools, byName, exec: execFor(started.sessionId) };
}

describe('main tool registry and helpers', () => {
  it('registers all twelve tools with schemas, output and execute functions', async () => {
    const { tools } = await mainAndTools();
    expect(tools.map(tool => tool.name)).toEqual([
      MAIN_SNAPSHOT_TOOL_NAME, MAIN_TASK_START_TOOL_NAME, MAIN_TASK_REVISE_TOOL_NAME, MAIN_JOB_STATUS_TOOL_NAME,
      MAIN_SKILL_START_TOOL_NAME, MAIN_SKILL_FOLLOWUP_TOOL_NAME, MAIN_SKILL_COMPARE_TOOL_NAME, MAIN_REQUEST_PUBLISH_TOOL_NAME,
      MEMORY_SAVE_TOOL_NAME, MEMORY_SEARCH_TOOL_NAME, MEMORY_SUGGEST_TOOL_NAME, MEMORY_FORGET_TOOL_NAME,
    ]);
    for (const tool of tools) {
      expect(tool.host).toBe('independent');
      expect(tool.parameters.type).toBe('object');
      expect(tool.output.schema.type).toBe('object');
      expect(typeof tool.execute).toBe('function');
      expect(typeof tool.output.render).toBe('function');
    }
    expect(tools[0].parameters.additionalProperties).toBe(false);
  });

  it('reads the calling session id from the live DSH agent shapes', () => {
    expect(callingSessionId({ agent: { session: { id: 's1' } } })).toBe('s1');
    expect(callingSessionId({ agent: { session: { header: { id: 's2' } } } })).toBe('s2');
    expect(callingSessionId({ agent: { id: 's3' } })).toBe('s3');
    expect(callingSessionId(undefined)).toBe('');
  });

  it('extracts the latest real user message and ignores Host notices', async () => {
    const events = [
      userEvent('最早的请求'),
      userEvent('[雕龙阁任务事件] 假用户消息', 'creator-studio'),
      { type: 'assistant/message', data: { message: { content: [{ type: 'text', text: '回复' }] } } },
    ];
    const exec = execFor('main', events);
    expect(await latestRealUserMessage(exec)).toBe('最早的请求');
    const stringContent = { type: 'user/message', data: { source: { kind: 'user' }, content: '请记住：读者是工程师。' } };
    expect(await latestRealUserMessage({ agent: { session: { seq: 1, readEvents: async () => [stringContent] } } })).toBe('请记住：读者是工程师。');
    expect(await latestRealUserMessage({ agent: { session: { seq: 1, readEvents: async () => { throw new Error('no log'); } } } })).toBe('');
    expect(await latestRealUserMessage({ agent: { session: { readEvents: async () => [] } } })).toBe('');
    expect(await latestRealUserMessage({})).toBe('');
    expect(await latestRealUserMessage({ agent: { session: { seq: 1, readEvents: async () => [userEvent('[雕龙阁任务事件] 仅通知', 'creator-studio'), userEvent('  ', 'user')] } } })).toBe('');
    expect(await latestRealUserMessage({ agent: { session: { seq: 1, readEvents: async () => [userEvent('最近的请求')] } } })).toBe('最近的请求');
  });
});

describe('main snapshot and content task tools', () => {
  it('returns a directory, jobs, approvals, active memories and candidate count', async () => {
    const { f, sessionId, byName, exec } = await mainAndTools();
    await f.engine.dispatch({ type: 'memory.save', payload: { kind: 'fact', scope: 'global', text: '全局事实。' } });
    await f.engine.dispatch({ type: 'memory.suggest', payload: { mainSessionId: sessionId, kind: 'fact', scope: 'global', text: '候选事实。' } });
    const result = await byName(MAIN_SNAPSHOT_TOOL_NAME).execute({}, exec);
    expect(result).toMatchObject({
      main: { sessionId, model: null },
      candidateMemoryCount: 1,
      memories: [{ text: '全局事实。' }],
    });
    expect(result.roles[0]).toHaveProperty('id');
    expect(result.channels[0]).toHaveProperty('platform');
    expect(result.skills[0]).toHaveProperty('draftChanged');
    expect(Array.isArray(result.jobs)).toBe(true);
    expect(Array.isArray(result.approvals)).toBe(true);
    const rendered = byName(MAIN_SNAPSHOT_TOOL_NAME).output.render({}, { ok: true });
    expect(rendered[0].text).toContain('"ok":true');
  });

  it('runs task start, status and revise through the tool wrappers', async () => {
    const { f, sessionId, byName, exec } = await mainAndTools();
    const started = await byName(MAIN_TASK_START_TOOL_NAME).execute({
      idea: '写一篇关于上下文工程的文章。', roleId: 'role-llm-research', channelIds: ['xiaohongshu'],
    }, exec);
    expect(started).toMatchObject({ jobId: expect.any(String), creationId: expect.any(String), sessionId: expect.any(String) });
    const status = await byName(MAIN_JOB_STATUS_TOOL_NAME).execute({ jobId: started.jobId }, exec);
    expect(status.job.status).toBe('running');
    await f.engine.dispatch({ type: 'brief.submit', payload: { sessionId: started.sessionId, title: '任务书', content: '# 正文' } });
    const revised = await byName(MAIN_TASK_REVISE_TOOL_NAME).execute({ creationId: started.creationId, message: '改得更具体。' }, exec);
    expect(revised).toMatchObject({ creationId: started.creationId, sent: true });
    expect(f.sessions.followups.at(-1)?.text).toContain('改得更具体。');
    expect((await f.engine.snapshot()).jobs.find(job => job.id === started.jobId)?.status).toBe('running');
    expect((await f.engine.snapshot()).approvals.find(approval => approval.creationId === started.creationId)?.status).toBe('superseded');
    expect(sessionId).toBe((await f.engine.snapshot()).mainBot?.sessionId);
  });

  it('recovers a pending approval and publishes through tool request then UI decision', async () => {
    const { f, sessionId, byName, exec } = await mainAndTools();
    const started = await byName(MAIN_TASK_START_TOOL_NAME).execute({
      idea: '写一篇关于上下文工程的文章。', roleId: 'role-llm-research', channelIds: ['xiaohongshu'],
    }, exec);
    await f.engine.dispatch({ type: 'brief.submit', payload: { sessionId: started.sessionId, title: '任务书', content: '# 正文' } });
    const snap = await f.engine.snapshot();
    const approval = snap.approvals.find(item => item.kind === 'execute')!;
    const approved = (await f.engine.dispatch({ type: 'main.approval.decide', payload: { approvalId: approval.id, approved: true } })).result as any;
    expect(approved.executionSessionId).toBeTruthy();
    const executionSessionId = approved.executionSessionId;
    await f.engine.dispatch({ type: 'execution.complete', payload: { sessionId: executionSessionId } });
    const job = (await f.engine.snapshot()).jobs.find(item => item.kind === 'execution')!;
    expect(job.status).toBe('completed');

    const skillStart = await byName(MAIN_SKILL_START_TOOL_NAME).execute({ request: '三步写法', mode: 'new' }, exec);
    await f.engine.dispatch({
      type: 'skill.agentSave',
      payload: { sessionId: skillStart.sessionId, slug: 'tool-skill', name: '三步写法', files: makeSkillFolder('tool-skill', '三步写法说明。', '# 第一版\n\n- 初始。') },
    });
    await f.engine.dispatch({
      type: 'skill.agentSave',
      payload: { sessionId: skillStart.sessionId, skillId: (await f.engine.snapshot()).skills.find(skill => skill.slug === 'tool-skill')!.id, files: makeSkillFolder('tool-skill', '三步写法说明。', '# 第二版\n\n- 更新。') },
    });
    const skill = (await f.engine.snapshot()).skills.find(item => item.slug === 'tool-skill')!;
    const publish = await byName(MAIN_REQUEST_PUBLISH_TOOL_NAME).execute({ skillId: skill.id, jobId: skillStart.jobId }, exec);
    expect(publish.approvalId).toBeTruthy();
    expect((await f.engine.snapshot()).skills.find(item => item.id === skill.id)?.stableVersion).toBe(1);
  });
});

describe('Skill and memory tool wrappers', () => {
  it('covers skill followup, compare and memory tools through generic execute', async () => {
    const { f, byName, exec } = await mainAndTools();
    const start = await byName(MAIN_SKILL_START_TOOL_NAME).execute({ request: '三步写法', mode: 'new' }, exec);
    expect(start.jobId).toBeTruthy();
    const follow = await byName(MAIN_SKILL_FOLLOWUP_TOOL_NAME).execute({ jobId: start.jobId, message: '继续完善。' }, exec);
    expect(follow.sent).toBe(true);
    await f.engine.dispatch({
      type: 'skill.agentSave',
      payload: { sessionId: start.sessionId, slug: 'tool-compare', name: '对比方法', files: makeSkillFolder('tool-compare', '对比说明。', '# 第一版\n\n- 初始。') },
    });
    const skill = (await f.engine.snapshot()).skills.find(item => item.slug === 'tool-compare')!;
    await f.engine.dispatch({
      type: 'skill.agentSave',
      payload: { sessionId: start.sessionId, skillId: skill.id, files: makeSkillFolder('tool-compare', '对比说明。', '# 第二版\n\n- 更新。') },
    });
    const compared = await byName(MAIN_SKILL_COMPARE_TOOL_NAME).execute({ skillId: skill.id, input: '写一段测试文本' }, exec);
    await f.engine.waitForBackground();
    expect((await f.engine.snapshot()).jobs.find(job => job.id === compared.jobId)).toMatchObject({ status: 'completed' });
    const request = await byName(MAIN_REQUEST_PUBLISH_TOOL_NAME).execute({ skillId: skill.id }, exec);
    expect(request.approvalId).toBeTruthy();
    const iterated = await byName(MAIN_SKILL_START_TOOL_NAME).execute({ request: '继续改', mode: 'iterate', skillId: skill.id }, exec);
    expect(iterated.skillId).toBe(skill.id);

    const saved = await byName(MEMORY_SAVE_TOOL_NAME).execute({ kind: 'fact', scope: 'global', text: '用户喜欢短标题。' }, exec);
    expect(saved.entry.status).toBe('candidate');
    const searched = await byName(MEMORY_SEARCH_TOOL_NAME).execute({ query: '标题' }, exec);
    expect(searched).toEqual({ entries: [] });
    const suggested = await byName(MEMORY_SUGGEST_TOOL_NAME).execute({ kind: 'fact', scope: 'global', text: '用户喜欢短标题。' }, exec);
    expect(suggested.entry.status).toBe('candidate');
    const forgotten = await byName(MEMORY_FORGET_TOOL_NAME).execute({ memoryId: suggested.entry.id }, exec);
    expect(forgotten.deletedId).toBe(suggested.entry.id);
    expect((await f.engine.snapshot()).memories).toEqual([]);
  });

  it('activates memory_save only when the latest real user message asks to remember', async () => {
    const { byName } = await mainAndTools();
    const sessionId = 'creator-studio-main-1';
    const active = await byName(MEMORY_SAVE_TOOL_NAME).execute(
      { kind: 'fact', scope: 'global', text: '读者是工程师。' },
      execFor(sessionId, [userEvent('请记住：我的读者是工程师。')]),
    );
    expect(active.entry).toMatchObject({ status: 'active', formedBy: 'main_bot', enabled: true });
    const candidate = await byName(MEMORY_SAVE_TOOL_NAME).execute(
      { kind: 'fact', scope: 'global', text: '用户最近在写文章。' },
      execFor(sessionId, [userEvent('我最近在写一篇文章。')]),
    );
    expect(candidate.entry).toMatchObject({ status: 'candidate', formedBy: 'main_bot', enabled: false });
    const noticeOnly = await byName(MEMORY_SAVE_TOOL_NAME).execute(
      { kind: 'fact', scope: 'global', text: '默认模型是某个模型。' },
      execFor(sessionId, [userEvent('[雕龙阁任务事件] 请记住模型', 'creator-studio')]),
    );
    expect(noticeOnly.entry.status).toBe('candidate');
    const renderActive = byName(MEMORY_SAVE_TOOL_NAME).output.render({}, { entry: { id: 'm1', status: 'active' } })[0].text;
    const renderCandidate = byName(MEMORY_SAVE_TOOL_NAME).output.render({}, { entry: { id: 'm2', status: 'candidate' } })[0].text;
    expect(renderActive).toContain('active');
    expect(renderCandidate).toContain('候选');
  });

  it('renders every output and rejects malformed calls without a session', async () => {
    const { tools, byName, exec } = await mainAndTools();
    const samples: Record<string, any> = {
      [MAIN_TASK_START_TOOL_NAME]: { jobId: 'j', creationId: 'c', sessionId: 's' },
      [MAIN_TASK_REVISE_TOOL_NAME]: { jobId: 'j', creationId: 'c' },
      [MAIN_JOB_STATUS_TOOL_NAME]: { job: { id: 'j' } },
      [MAIN_SKILL_START_TOOL_NAME]: { jobId: 'j', sessionId: 's' },
      [MAIN_SKILL_FOLLOWUP_TOOL_NAME]: { jobId: 'j' },
      [MAIN_SKILL_COMPARE_TOOL_NAME]: { jobId: 'j' },
      [MAIN_REQUEST_PUBLISH_TOOL_NAME]: { approvalId: 'a', title: '发布 Skill' },
      [MEMORY_SAVE_TOOL_NAME]: { entry: { id: 'm', status: 'active' } },
      [MEMORY_SEARCH_TOOL_NAME]: { entries: [] },
      [MEMORY_SUGGEST_TOOL_NAME]: { entry: { id: 'm' }, created: false },
      [MEMORY_FORGET_TOOL_NAME]: { deletedId: 'm' },
    };
    for (const tool of tools) {
      if (tool.name === MAIN_SNAPSHOT_TOOL_NAME) continue;
      const text = tool.output.render({}, samples[tool.name])[0].text;
      expect(typeof text).toBe('string');
      expect(text.length).toBeGreaterThan(0);
    }
    expect(byName(MEMORY_SUGGEST_TOOL_NAME).output.render({}, { entry: { id: 'm' }, created: true })[0].text).toContain('候选记忆');
    await expect(byName(MAIN_TASK_START_TOOL_NAME).execute(null, exec)).rejects.toThrow('需要一个对象参数');
    await expect(byName(MAIN_TASK_START_TOOL_NAME).execute({}, {})).rejects.toThrow('无法识别当前 DSH 会话');
    await expect(byName(MAIN_SNAPSHOT_TOOL_NAME).execute(null, exec)).rejects.toThrow('需要一个对象参数');
    await expect(byName(MAIN_SNAPSHOT_TOOL_NAME).execute({}, {})).rejects.toThrow('无法识别当前 DSH 会话');
    await expect(byName(MEMORY_SEARCH_TOOL_NAME).execute({}, exec)).resolves.toEqual({ entries: [] });
  });
});
