import { afterEach, describe, expect, it } from 'vitest';
import { createMainTools, callingSessionId } from '../src/host/main-tools';
import { makeSkillFolder } from '../src/host/skill-folder';
import {
  MAIN_JOB_STATUS_TOOL_NAME, MAIN_REQUEST_PUBLISH_TOOL_NAME, MAIN_SKILL_COMPARE_TOOL_NAME,
  MAIN_SKILL_FOLLOWUP_TOOL_NAME, MAIN_SKILL_START_TOOL_NAME, MAIN_SNAPSHOT_TOOL_NAME,
  MAIN_TASK_REVISE_TOOL_NAME, MAIN_TASK_START_TOOL_NAME,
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

function execFor(sessionId: string) {
  return { agent: { session: { id: sessionId } } };
}

async function mainAndTools() {
  const f = await fixture();
  const started = (await f.engine.dispatch({ type: 'main.start' })).result as { sessionId: string };
  const tools = createMainTools(f.engine);
  const byName = (name: string) => tools.find(tool => tool.name === name)!;
  return { f, sessionId: started.sessionId, tools, byName, exec: execFor(started.sessionId) };
}

describe('main tool registry and helpers', () => {
  it('registers exactly the eight main tools with schemas, output and execute functions', async () => {
    const { tools } = await mainAndTools();
    expect(tools).toHaveLength(8);
    expect(tools.map(tool => tool.name)).toEqual([
      MAIN_SNAPSHOT_TOOL_NAME, MAIN_TASK_START_TOOL_NAME, MAIN_TASK_REVISE_TOOL_NAME, MAIN_JOB_STATUS_TOOL_NAME,
      MAIN_SKILL_START_TOOL_NAME, MAIN_SKILL_FOLLOWUP_TOOL_NAME, MAIN_SKILL_COMPARE_TOOL_NAME, MAIN_REQUEST_PUBLISH_TOOL_NAME,
    ]);
    expect(tools.filter(tool => /memory/i.test(tool.name))).toEqual([]);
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

});

describe('main snapshot and content task tools', () => {
  it('returns the directory, jobs and approvals without legacy memories', async () => {
    const { f, sessionId, byName, exec } = await mainAndTools();
    const result = await byName(MAIN_SNAPSHOT_TOOL_NAME).execute({}, exec);
    expect(result).toMatchObject({
      main: { sessionId, model: null },
    });
    expect(result.roles[0]).toHaveProperty('id');
    expect(result.channels[0]).toHaveProperty('platform');
    expect(result.skills[0]).toHaveProperty('draftChanged');
    expect(Array.isArray(result.jobs)).toBe(true);
    expect(Array.isArray(result.approvals)).toBe(true);
    expect(result).not.toHaveProperty('memories');
    expect(result).not.toHaveProperty('candidateMemoryCount');
    expect(await f.engine.snapshot()).not.toHaveProperty('memories');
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
    expect(revised).toMatchObject({ creationId: started.creationId, sent: true, target: 'brief' });
    expect(f.sessions.followups.at(-1)?.text).toContain('改得更具体。');
    expect((await f.engine.snapshot()).jobs.find(job => job.id === started.jobId)?.status).toBe('running');
    expect((await f.engine.snapshot()).approvals.find(approval => approval.creationId === started.creationId)?.status).toBe('superseded');
    const active = (await f.engine.snapshot());
    expect(sessionId).toBe(active.mainConversations.find(item => item.id === active.activeMainConversationId)?.sessionId);
  });

  it('routes tool revise to execution steer and renders the no-reconfirmation message', async () => {
    const { f, byName, exec } = await mainAndTools();
    const started = await byName(MAIN_TASK_START_TOOL_NAME).execute({
      idea: '写一篇关于上下文工程的文章。', roleId: 'role-llm-research', channelIds: ['xiaohongshu'],
    }, exec);
    await f.engine.dispatch({ type: 'brief.submit', payload: { sessionId: started.sessionId, title: '任务书', content: '# 正文' } });
    const approval = (await f.engine.snapshot()).approvals.find(item => item.kind === 'execute' && item.creationId === started.creationId)!;
    const approved = (await f.engine.dispatch({ type: 'main.approval.decide', payload: { approvalId: approval.id, approved: true } })).result as any;
    const execution = (await f.engine.snapshot()).jobs.find(item => item.kind === 'execution' && item.creationId === started.creationId)!;
    expect(execution.workerSessionId).toBe(approved.executionSessionId);

    const appended = await byName(MAIN_TASK_REVISE_TOOL_NAME).execute({ creationId: started.creationId, message: '补充来源年份。' }, exec);
    expect(appended).toMatchObject({ creationId: started.creationId, sent: true, target: 'execution' });
    expect(f.sessions.steers.at(-1)).toMatchObject({ sessionId: approved.executionSessionId });
    expect(f.sessions.steers.at(-1)?.text).toContain('补充来源年份。');
    const rendered = byName(MAIN_TASK_REVISE_TOOL_NAME).output.render({}, appended)[0].text;
    expect(rendered).toContain('补充要求已追加到正在执行的 Bot');
    expect(rendered).toContain('没有重写任务书、没有新建任务或确认卡');
    expect(rendered).toContain('无需重新确认');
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

describe('Skill tool wrappers', () => {
  it('covers skill followup, compare and publication wrappers through generic execute', async () => {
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
    };
    for (const tool of tools) {
      if (tool.name === MAIN_SNAPSHOT_TOOL_NAME) continue;
      const text = tool.output.render({}, samples[tool.name])[0].text;
      expect(typeof text).toBe('string');
      expect(text.length).toBeGreaterThan(0);
    }
    await expect(byName(MAIN_TASK_START_TOOL_NAME).execute(null, exec)).rejects.toThrow('需要一个对象参数');
    await expect(byName(MAIN_TASK_START_TOOL_NAME).execute({}, {})).rejects.toThrow('无法识别当前 DSH 会话');
    await expect(byName(MAIN_SNAPSHOT_TOOL_NAME).execute(null, exec)).rejects.toThrow('需要一个对象参数');
    await expect(byName(MAIN_SNAPSHOT_TOOL_NAME).execute({}, {})).rejects.toThrow('无法识别当前 DSH 会话');
  });
});
