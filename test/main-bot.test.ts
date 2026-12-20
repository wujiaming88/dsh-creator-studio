import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine } from '../src/host/studio';
import { AgentSessionError } from '../src/host/agent-session';
import { makeSkillFolder } from '../src/host/skill-folder';
import { makeStudioFixture, type StudioFixture } from './support';
import type { MainJob, StudioData } from '../src/shared/types';
import { TEST_TEXT_MODEL } from './deterministic-model';

const TEST_ROUTE = { provider: TEST_TEXT_MODEL.provider, model: TEST_TEXT_MODEL.model, label: TEST_TEXT_MODEL.label };
const fixtures: StudioFixture[] = [];
const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-main-'));
  dirs.push(dir);
  return dir;
}

async function resultOf<T = any>(engine: StudioEngine, type: string, payload: Record<string, unknown>): Promise<T> {
  return (await engine.dispatch({ type, payload })).result as T;
}

async function snapshot(engine: StudioEngine): Promise<StudioData> {
  return engine.snapshot();
}

function job(snap: StudioData, id: string): MainJob {
  return snap.jobs.find(item => item.id === id)!;
}

async function startMain(engine: StudioEngine): Promise<string> {
  return (await resultOf(engine, 'main.start', {})).sessionId as string;
}

async function startTask(engine: StudioEngine, mainSessionId: string) {
  return resultOf<{ jobId: string; creationId: string; sessionId: string }>(engine, 'main.task.start', {
    mainSessionId,
    idea: '写一篇关于上下文工程的文章，面向工程团队。',
    roleId: 'role-llm-research',
    channelIds: ['xiaohongshu'],
  });
}

async function saveBrief(engine: StudioEngine, sessionId: string, title = '上下文工程') {
  return resultOf(engine, 'brief.submit', { sessionId, title, content: '# 任务书\n\n正文。' });
}

async function publishDraft(engine: StudioEngine, mainSessionId: string, skillId: string, slug: string, body = '# 方法\n\n- 先核实。\n- 再写作。') {
  return resultOf(engine, 'main.skill.start', { mainSessionId, mode: 'new', request: '做一个可复用的方法' }).then(async (started: any) => {
    const sessionId = started.sessionId as string;
    await resultOf(engine, 'skill.agentSave', {
      sessionId,
      slug,
      name: '测试方法',
      files: makeSkillFolder(slug, '测试方法说明。', '# 第一版\n\n- 初始。'),
    });
    const snap = await snapshot(engine);
    const skill = snap.skills.find(item => item.slug === slug)!;
    await resultOf(engine, 'skill.agentSave', {
      sessionId,
      skillId: skill.id,
      files: makeSkillFolder(slug, '测试方法说明。', body),
    });
    return { skillId: skill.id, sessionId, jobId: started.jobId as string };
  });
}

describe('main Bot lifecycle', () => {
  it('starts, resumes, replaces a failed resume, keeps its own model route and can follow up', async () => {
    const f = await fixture();
    const first = await resultOf(f.engine, 'main.start', {});
    expect(first).toMatchObject({ sessionId: 'creator-studio-main-1', resumed: false, replaced: false });
    expect(f.sessions.mainLaunches).toHaveLength(1);
    expect(f.sessions.mainLaunches[0].greeting).toContain('雕龙阁');

    const snap = await snapshot(f.engine);
    expect(snap.mainBot).toMatchObject({ sessionId: 'creator-studio-main-1', model: null });
    const resumed = await resultOf(f.engine, 'main.start', {});
    expect(resumed).toMatchObject({ sessionId: 'creator-studio-main-1', resumed: true, replaced: false });
    expect(f.sessions.mainLaunches).toHaveLength(2);
    expect(f.sessions.mainLaunches[1].sessionId).toBe('creator-studio-main-1');

    const model = await resultOf(f.engine, 'main.model.save', {
      model: { provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'high', reasoningLabel: 'High' },
    });
    expect(model).toEqual({ model: { provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'high', reasoningLabel: 'High' }, applied: true });
    expect(f.sessions.selectedModels.at(-1)).toMatchObject({ sessionId: 'creator-studio-main-1', route: { provider: 'test', model: 'deterministic', reasoningEffort: 'high' } });
    const nullModel = await resultOf(f.engine, 'main.model.save', { model: null });
    expect(nullModel).toEqual({ model: null, applied: false });

    f.sessions.failNextResume = true;
    const replaced = await resultOf(f.engine, 'main.start', {});
    expect(replaced).toMatchObject({ sessionId: 'creator-studio-main-2', resumed: false, replaced: true });
    const after = await snapshot(f.engine);
    expect(after.mainBot?.sessionId).toBe('creator-studio-main-2');
    expect(after.mainBot?.model).toBeNull();
    expect(f.sessions.mainLaunches.at(-1)?.sessionId).toBeUndefined();

    expect(await f.sessions.followup!(after.mainBot!.sessionId, '[测试]')).toBe(true);
    expect(await f.sessions.selectModel!(after.mainBot!.sessionId, { provider: 'test', model: 'deterministic' })).toBe(true);
  });

  it('reports model errors and missing bridges without swallowing the cause', async () => {
    const f = await fixture();
    await expect(resultOf(f.engine, 'main.model.save', { model: null })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await startMain(f.engine);
    await expect(resultOf(f.engine, 'main.model.save', {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'main.model.save', { model: { provider: '', model: 'm' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const noBridge = new StudioEngine({ rootDir: await tempDir() });
    await expect(resultOf(noBridge, 'main.start', {})).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
  });

  it('rejects calls from any session other than the current main Bot', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const forbidden = { mainSessionId: 'some-worker-session', idea: 'x', roleId: 'role-llm-research', channelIds: ['xiaohongshu'] };
    await expect(resultOf(f.engine, 'main.task.start', forbidden)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(resultOf(f.engine, 'main.skill.start', { mainSessionId: 'not-main', request: 'x' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(resultOf(f.engine, 'main.request.publish', { mainSessionId: 'not-main', skillId: 's' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(resultOf(f.engine, 'memory.search', { mainSessionId: 'not-main' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(resultOf(f.engine, 'main.job.status', { mainSessionId: 'not-main' })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect((await snapshot(f.engine)).mainBot?.sessionId).toBe(mainSessionId);
  });
});

describe('content task closed loop', () => {
  it('runs brief -> revise -> deny -> revise -> approve -> complete without duplicating execution', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const before = await snapshot(f.engine);
    const started = await startTask(f.engine, mainSessionId);
    expect(f.sessions.briefLaunches).toHaveLength(1);
    expect(f.sessions.briefLaunches[0].idea).toContain('上下文工程');
    expect((await snapshot(f.engine)).creationDraft).toEqual(before.creationDraft);
    expect(job(await snapshot(f.engine), started.jobId).status).toBe('running');

    f.sessions.emitWorker(started.sessionId, { kind: 'idle', text: '我想先确认读者是谁？' });
    await snapshot(f.engine);
    let snap = await snapshot(f.engine);
    expect(job(snap, started.jobId)).toMatchObject({ status: 'waiting', lastEvent: '我想先确认读者是谁？' });

    await saveBrief(f.engine, started.sessionId);
    snap = await snapshot(f.engine);
    expect(job(snap, started.jobId).status).toBe('awaiting_confirmation');
    const firstApproval = snap.approvals.find(item => item.kind === 'execute' && item.creationId === started.creationId)!;
    expect(firstApproval.contentDigest).toMatch(/^[a-f0-9]{64}$/);
    expect(f.sessions.followups.at(-1)?.text).toContain('任务书《上下文工程》已保存');

    await resultOf(f.engine, 'main.task.revise', { mainSessionId, creationId: started.creationId, message: '把读者改成工程团队负责人' });
    expect(f.sessions.followups.at(-1)?.text).toContain('把读者改成工程团队负责人');
    snap = await snapshot(f.engine);
    expect(snap.approvals.find(item => item.id === firstApproval.id)?.status).toBe('superseded');
    expect(job(snap, started.jobId).status).toBe('running');

    await saveBrief(f.engine, started.sessionId, '上下文工程（修订）');
    snap = await snapshot(f.engine);
    const secondApproval = snap.approvals.find(item => item.kind === 'execute' && item.status === 'pending')!;
    expect(secondApproval.id).not.toBe(firstApproval.id);

    const denied = await resultOf(f.engine, 'main.approval.decide', { approvalId: secondApproval.id, approved: false });
    expect(denied).toMatchObject({ status: 'rejected' });
    snap = await snapshot(f.engine);
    expect(job(snap, started.jobId)).toMatchObject({ status: 'waiting' });
    expect(snap.creations.find(item => item.id === started.creationId)?.executionSessionId).toBeUndefined();
    expect(f.sessions.executionLaunches).toHaveLength(0);
    expect(snap.memories?.filter(entry => entry.kind === 'decision')).toHaveLength(0);
    await expect(resultOf(f.engine, 'main.approval.decide', { approvalId: secondApproval.id, approved: true })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    await resultOf(f.engine, 'main.task.revise', { mainSessionId, creationId: started.creationId, message: '继续' });
    await saveBrief(f.engine, started.sessionId, '上下文工程（最终）');
    snap = await snapshot(f.engine);
    const third = snap.approvals.find(item => item.kind === 'execute' && item.status === 'pending')!;
    const approved = await resultOf(f.engine, 'main.approval.decide', { approvalId: third.id, approved: true });
    expect(approved).toMatchObject({ status: 'approved', creationId: started.creationId });
    expect(f.sessions.executionLaunches).toHaveLength(1);
    snap = await snapshot(f.engine);
    expect(job(snap, started.jobId).status).toBe('completed');
    const execJob = snap.jobs.find(item => item.kind === 'execution' && item.creationId === started.creationId)!;
    expect(execJob.status).toBe('running');
    expect(execJob.workerSessionId).toBe(snap.creations.find(item => item.id === started.creationId)?.executionSessionId);
    expect(snap.memories?.some(entry => entry.kind === 'decision' && entry.scope === 'bot' && entry.formedBy === 'host_decision' && entry.enabled)).toBe(true);
    await expect(resultOf(f.engine, 'main.approval.decide', { approvalId: third.id, approved: true })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    await resultOf(f.engine, 'execution.complete', { sessionId: execJob.workerSessionId });
    snap = await snapshot(f.engine);
    expect(job(snap, execJob.id).status).toBe('completed');
    expect(f.sessions.followups.some(item => item.text.includes('执行任务'))).toBe(true);
    await resultOf(f.engine, 'execution.complete', { sessionId: execJob.workerSessionId });
    expect(job(await snapshot(f.engine), execJob.id).status).toBe('completed');
  });

  it('records worker failures and ignores stale watcher generations and bogus events', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const started = await startTask(f.engine, mainSessionId);
    expect(await resultOf(f.engine, 'main.job.worker_event', { jobId: started.jobId, generation: 0, event: { kind: 'idle', text: 'x' } })).toEqual({ ignored: true });
    f.sessions.emitWorker(started.sessionId, { kind: 'error', message: '模型服务不可用' });
    await snapshot(f.engine);
    const snap = await snapshot(f.engine);
    expect(job(snap, started.jobId)).toMatchObject({ status: 'failed', error: '模型服务不可用' });
    expect(f.sessions.followups.at(-1)?.text).toContain('模型服务不可用');

    const other = await startMain(f.engine);
    const s2 = await startTask(f.engine, other);
    f.sessions.emitWorker(s2.sessionId, { kind: 'aborted' });
    await snapshot(f.engine);
    expect(job(await snapshot(f.engine), s2.jobId)).toMatchObject({ status: 'failed', error: '工作会话已中止。' });
    expect(await resultOf(f.engine, 'main.job.status', { mainSessionId: other, jobId: s2.jobId })).toMatchObject({ job: { id: s2.jobId } });
    await expect(resultOf(f.engine, 'main.job.status', { mainSessionId: other, jobId: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect((await resultOf(f.engine, 'main.job.status', {})).jobs.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects malformed task requests without creating a job', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    await expect(resultOf(f.engine, 'main.task.start', { mainSessionId, idea: '', roleId: 'role-llm-research', channelIds: ['xiaohongshu'] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'main.task.start', { mainSessionId, idea: 'x', roleId: 'missing', channelIds: ['xiaohongshu'] })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'main.task.start', { mainSessionId, idea: 'x', roleId: 'role-llm-research', channelIds: [] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'main.task.start', { mainSessionId, idea: 'x', roleId: 'role-llm-research', channelIds: ['missing'] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'main.task.revise', { mainSessionId, creationId: 'missing', message: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect((await snapshot(f.engine)).jobs).toHaveLength(0);
    expect((await snapshot(f.engine)).creations).toHaveLength(0);
  });
});

describe('skill task closed loop', () => {
  it('new -> save -> follow up -> save -> compare -> publish approval, and never auto-binds', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const started = await resultOf(f.engine, 'main.skill.start', { mainSessionId, mode: 'new', request: '做一个三步写法的方法' });
    expect(started.skillId).toBeUndefined();
    expect(f.sessions.authoringLaunches.at(-1)?.request).toContain('三步写法');
    expect(job(await snapshot(f.engine), started.jobId).status).toBe('running');

    f.sessions.emitWorker(started.sessionId, { kind: 'idle', text: '希望方法叫什么名字？' });
    await snapshot(f.engine);
    expect(job(await snapshot(f.engine), started.jobId).status).toBe('waiting');
    await resultOf(f.engine, 'main.skill.followup', { mainSessionId, jobId: started.jobId, message: '叫「三步写法」' });
    expect(f.sessions.followups.at(-1)?.text).toContain('叫「三步写法」');
    expect(job(await snapshot(f.engine), started.jobId).status).toBe('running');

    const firstFolder = makeSkillFolder('three-step', '三步写法说明。', '# 第一版\n\n- 初始。');
    await resultOf(f.engine, 'skill.agentSave', { sessionId: started.sessionId, slug: 'three-step', name: '三步写法', files: firstFolder });
    let snap = await snapshot(f.engine);
    const skill = snap.skills.find(item => item.slug === 'three-step')!;
    expect(job(snap, started.jobId).status).toBe('completed');
    expect(snap.roles.some(role => role.skillIds.includes(skill.id))).toBe(false);

    const secondFolder = makeSkillFolder('three-step', '三步写法说明。', '# 第二版\n\n- 先核实。\n- 再写作。\n- 最后检查。');
    await resultOf(f.engine, 'skill.agentSave', { sessionId: started.sessionId, skillId: skill.id, files: secondFolder });
    snap = await snapshot(f.engine);
    expect(snap.skills.find(item => item.id === skill.id)?.draftFiles).toEqual(secondFolder);

    const compareStarted = await resultOf(f.engine, 'main.skill.compare', { mainSessionId, skillId: skill.id, input: '写一段关于上下文工程的话' });
    await f.engine.waitForBackground();
    snap = await snapshot(f.engine);
    const compareJob = job(snap, compareStarted.jobId);
    expect(compareJob.status).toBe('completed');
    expect(compareJob.compare).toMatchObject({ judge: { winner: 'A' } });
    expect(snap.skills.find(item => item.id === skill.id)?.draftFiles).toEqual(secondFolder);

    const request = await resultOf(f.engine, 'main.request.publish', { mainSessionId, skillId: skill.id, jobId: started.jobId });
    snap = await snapshot(f.engine);
    const approval = snap.approvals.find(item => item.id === request.approvalId)!;
    expect(approval).toMatchObject({ kind: 'publish', status: 'pending', skillId: skill.id });
    expect(approval.contentDigest).toMatch(/^[a-f0-9]{64}$/);
    const published = await resultOf(f.engine, 'main.approval.decide', { approvalId: approval.id, approved: true });
    expect(published).toMatchObject({ status: 'approved', skillId: skill.id, version: 2 });
    snap = await snapshot(f.engine);
    expect(snap.skills.find(item => item.id === skill.id)?.stableVersion).toBe(2);
    expect(snap.memories?.some(entry => entry.kind === 'decision' && entry.scope === 'skill' && entry.scopeId === skill.id && entry.formedBy === 'host_decision')).toBe(true);
    await expect(resultOf(f.engine, 'main.request.publish', { mainSessionId, skillId: skill.id })).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('handles invalid Skill requests, declines publish, and records compare failures', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    await expect(resultOf(f.engine, 'main.skill.start', { mainSessionId, mode: 'bad', request: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'main.skill.start', { mainSessionId, mode: 'new', skillId: 'x', request: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'main.skill.start', { mainSessionId, mode: 'iterate', request: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'main.skill.followup', { mainSessionId, jobId: 'missing', message: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const briefJob = await startTask(f.engine, mainSessionId);
    await expect(resultOf(f.engine, 'main.skill.followup', { mainSessionId, jobId: briefJob.jobId, message: 'x' })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    const { skillId } = await publishDraft(f.engine, mainSessionId, 'decline-skill', 'decline-skill');
    const request = await resultOf(f.engine, 'main.request.publish', { mainSessionId, skillId });
    const declined = await resultOf(f.engine, 'main.approval.decide', { approvalId: request.approvalId, approved: false });
    expect(declined).toMatchObject({ status: 'rejected' });
    let snap = await snapshot(f.engine);
    expect(snap.skills.find(item => item.id === skillId)?.stableVersion).toBe(1);

    f.sessions.run = async () => { throw new Error('对比服务炸了'); };
    const failed = await resultOf(f.engine, 'main.skill.compare', { mainSessionId, skillId, input: '再测一次' });
    await f.engine.waitForBackground();
    snap = await snapshot(f.engine);
    expect(job(snap, failed.jobId)).toMatchObject({ status: 'failed', error: 'Skill 调试失败：对比服务炸了' });
    expect(snap.skills.find(item => item.id === skillId)?.draftFiles.some(file => file.content.includes('第二版') || file.content.includes('第三版') || file.content.includes('新'))).toBe(false);
  });

  it('invalidates pending publish cards on Skill changes, rollback and legacy publish', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const { skillId, sessionId } = await publishDraft(f.engine, mainSessionId, 'invalidate-skill', 'invalidate-skill');
    const first = await resultOf(f.engine, 'main.request.publish', { mainSessionId, skillId });
    await resultOf(f.engine, 'skill.agentSave', {
      sessionId, skillId,
      files: makeSkillFolder('invalidate-skill', '测试方法说明。', '# 第三版\n\n- 又改了。'),
    });
    let snap = await snapshot(f.engine);
    expect(snap.approvals.find(item => item.id === first.approvalId)?.status).toBe('superseded');
    const second = await resultOf(f.engine, 'main.request.publish', { mainSessionId, skillId });
    await resultOf(f.engine, 'skill.publish', { skillId });
    snap = await snapshot(f.engine);
    expect(snap.approvals.find(item => item.id === second.approvalId)?.status).toBe('superseded');
    expect(snap.skills.find(item => item.id === skillId)?.stableVersion).toBe(2);

    await resultOf(f.engine, 'skill.agentSave', {
      sessionId, skillId,
      files: makeSkillFolder('invalidate-skill', '测试方法说明。', '# 第四版\n\n- 回滚前再改。'),
    });
    const third = await resultOf(f.engine, 'main.request.publish', { mainSessionId, skillId });
    expect(third.approvalId).toBeTruthy();
    await resultOf(f.engine, 'skill.rollback', { skillId });
    snap = await snapshot(f.engine);
    expect(snap.approvals.find(item => item.id === third.approvalId)?.status).toBe('superseded');
  });
});

describe('approval integrity and recovery', () => {
  it('marks a card superseded when the brief or Skill draft changed without invalidation', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const started = await startTask(f.engine, mainSessionId);
    await saveBrief(f.engine, started.sessionId, '原任务书');
    let snap = await snapshot(f.engine);
    const approval = snap.approvals.find(item => item.kind === 'execute' && item.status === 'pending')!;
    const data = JSON.parse(await readFile(path.join(f.dir, 'studio.json'), 'utf8')) as StudioData;
    const yes = data.creations.find(item => item.id === started.creationId)!;
    yes.brief = { title: '被改写', content: '别的内容', submittedAt: yes.brief!.submittedAt };
    const root = await tempDir();
    await writeFile(path.join(root, 'studio.json'), JSON.stringify(data), 'utf8');
    const loaded = new StudioEngine({ rootDir: root, agentSessions: f.sessions });
    const stale = await resultOf(loaded, 'main.approval.decide', { approvalId: approval.id, approved: true });
    expect(stale).toMatchObject({ status: 'superseded', stale: true });
    expect((await snapshot(loaded)).creations.find(item => item.id === started.creationId)?.executionSessionId).toBeUndefined();

    const g = await fixture();
    const mainId = await startMain(g.engine);
    const { skillId } = await publishDraft(g.engine, mainId, 'stale-skill', 'stale-skill');
    const req = await resultOf(g.engine, 'main.request.publish', { mainSessionId: mainId, skillId });
    const skillData = JSON.parse(await readFile(path.join(g.dir, 'studio.json'), 'utf8')) as StudioData;
    const skill = skillData.skills.find(item => item.id === skillId)!;
    skill.draftFiles = makeSkillFolder('stale-skill', '测试方法说明。', '# 已经换掉\n\n- 新内容。');
    const root2 = await tempDir();
    await writeFile(path.join(root2, 'studio.json'), JSON.stringify(skillData), 'utf8');
    const loaded2 = new StudioEngine({ rootDir: root2, agentSessions: g.sessions });
    expect(await resultOf(loaded2, 'main.approval.decide', { approvalId: req.approvalId, approved: true })).toMatchObject({ status: 'superseded', stale: true });
  });

  it('keeps a pending card and completed jobs across reload, marks running jobs interrupted, and never auto-retries', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const awaiting = await startTask(f.engine, mainSessionId);
    await saveBrief(f.engine, awaiting.sessionId);
    const running = await startTask(f.engine, mainSessionId);
    await f.engine.snapshot();
    const reloaded = new StudioEngine({ rootDir: f.dir });
    const snap = await snapshot(reloaded);
    expect(job(snap, awaiting.jobId).status).toBe('awaiting_confirmation');
    expect(snap.approvals.some(item => item.kind === 'execute' && item.status === 'pending' && item.creationId === awaiting.creationId)).toBe(true);
    expect(job(snap, running.jobId)).toMatchObject({ status: 'interrupted' });
    expect(job(snap, running.jobId).error).toContain('重新加载');
    expect(f.sessions.executionLaunches).toHaveLength(0);
  });

  it('reports corrupt memory independently and leaves the original memory file untouched', async () => {
    const dir = await tempDir();
    await writeFile(path.join(dir, 'memory.json'), '{not json', 'utf8');
    await expect(new StudioEngine({ rootDir: dir }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    expect(await readFile(path.join(dir, 'memory.json'), 'utf8')).toBe('{not json');
  });
});

describe('memory actions through the Host', () => {
  it('supports UI add/update/confirm/pin/pause/delete, explicit remember, suggestions and search filtering', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const added = await resultOf(f.engine, 'memory.save', { kind: 'preference', scope: 'global', text: '文章标题尽量短。' });
    expect(added.entry).toMatchObject({ status: 'active', enabled: true, pinned: false, formedBy: 'user' });
    const id = added.entry.id as string;
    await resultOf(f.engine, 'memory.update', { memoryId: id, pinned: true });
    expect((await snapshot(f.engine)).memories?.find(entry => entry.id === id)).toMatchObject({ pinned: true });
    await resultOf(f.engine, 'memory.update', { memoryId: id, enabled: false });
    expect(await resultOf(f.engine, 'memory.search', { mainSessionId, query: '标题' })).toEqual({ entries: [] });
    await resultOf(f.engine, 'memory.update', { memoryId: id, enabled: true });

    const replacement = await resultOf(f.engine, 'memory.update', { memoryId: id, text: '文章标题不超过二十字。' });
    expect(replacement.entry).toMatchObject({ text: '文章标题不超过二十字。' });
    expect(replacement.entry.supersedes).toEqual([id]);
    let snap = await snapshot(f.engine);
    expect(snap.memories?.find(entry => entry.id === id)?.supersededBy).toBe(replacement.entry.id);
    expect(await resultOf(f.engine, 'memory.search', { mainSessionId, query: '标题' })).toMatchObject({ entries: [{ id: replacement.entry.id }] });

    const explicit = await resultOf(f.engine, 'memory.save', { mainSessionId, userMessage: '请记住：我的读者主要是工程团队。', kind: 'fact', scope: 'project', scopeId: '上下文专栏', text: '读者主要是工程团队。' });
    expect(explicit.entry).toMatchObject({ status: 'active', formedBy: 'main_bot', enabled: true });
    const inferred = await resultOf(f.engine, 'memory.save', { mainSessionId, userMessage: '我最近在写一个专栏。', kind: 'fact', scope: 'project', scopeId: '上下文专栏', text: '用户在写一个专栏。', pinned: true });
    expect(inferred.entry).toMatchObject({ status: 'candidate', formedBy: 'main_bot', enabled: false, pinned: false });
    const suggestion = await resultOf(f.engine, 'memory.suggest', { mainSessionId, kind: 'preference', scope: 'global', text: '用户喜欢直接给结论。' });
    expect(suggestion.entry).toMatchObject({ status: 'candidate', formedBy: 'main_bot', enabled: false });
    expect(await resultOf(f.engine, 'memory.suggest', { mainSessionId, kind: 'preference', scope: 'global', text: '用户喜欢直接给结论。' })).toMatchObject({ created: false });
    const confirmed = await resultOf(f.engine, 'memory.confirm', { memoryId: suggestion.entry.id });
    expect(confirmed.entry).toMatchObject({ status: 'active', enabled: true });

    const scoped = await resultOf(f.engine, 'memory.search', { mainSessionId, scope: 'project', scopeId: '上下文专栏', query: '工程团队' });
    expect(scoped.entries).toHaveLength(1);
    expect((await resultOf(f.engine, 'memory.search', { mainSessionId, limit: 1 })).entries).toHaveLength(1);
    const exported = await resultOf(f.engine, 'memory.export', {});
    expect(exported.export.version).toBe(1);
    expect(exported.export.entries.length).toBeGreaterThan(3);
    await expect(resultOf(f.engine, 'memory.import', { data: { version: 1, entries: [{ id: 'bad' }] } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'memory.update', { memoryId: 'missing', pinned: true })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'memory.confirm', { memoryId: id })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    const removed = await resultOf(f.engine, 'memory.remove', { memoryId: replacement.entry.id });
    expect(removed.deletedId).toBe(replacement.entry.id);
    snap = await snapshot(f.engine);
    expect(snap.memories?.find(entry => entry.id === id)?.supersededBy).toBeUndefined();
  });
});

describe('main Bot error paths and maintenance', () => {
  it('validates revision and follow-up bridges and refuses revise after execution', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const manual = await resultOf(f.engine, 'creation.start', {
      idea: '手动画的想法', roleId: 'role-llm-research', channelIds: ['xiaohongshu'],
    });
    await expect(resultOf(f.engine, 'main.task.revise', { mainSessionId, creationId: manual.creationId, message: '改' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    const task = await startTask(f.engine, mainSessionId);
    const original = f.sessions.followup!;
    f.sessions.followup = async () => false;
    await expect(resultOf(f.engine, 'main.task.revise', { mainSessionId, creationId: task.creationId, message: '改' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    f.sessions.followup = async () => { throw new Error('连接断开'); };
    await expect(resultOf(f.engine, 'main.task.revise', { mainSessionId, creationId: task.creationId, message: '改' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    f.sessions.followup = undefined;
    await expect(resultOf(f.engine, 'main.task.revise', { mainSessionId, creationId: task.creationId, message: '改' })).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    f.sessions.followup = original;

    await saveBrief(f.engine, task.sessionId);
    const approval = (await snapshot(f.engine)).approvals.find(item => item.creationId === task.creationId && item.status === 'pending')!;
    await resultOf(f.engine, 'main.approval.decide', { approvalId: approval.id, approved: true });
    await expect(resultOf(f.engine, 'main.task.revise', { mainSessionId, creationId: task.creationId, message: '太晚了' })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    f.sessions.followup = undefined;
    await expect(resultOf(f.engine, 'main.skill.followup', { mainSessionId, jobId: 'missing', message: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const skillTask = await resultOf(f.engine, 'main.skill.start', { mainSessionId, mode: 'new', request: '新方法' });
    f.sessions.followup = original;
    await expect(resultOf(f.engine, 'main.skill.followup', { mainSessionId, jobId: skillTask.jobId, message: 'x', skillId: 'whatever' })).resolves.toMatchObject({ sent: true });
    f.sessions.followup = undefined;
    await expect(resultOf(f.engine, 'main.skill.followup', { mainSessionId, jobId: skillTask.jobId, message: 'x' })).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    f.sessions.followup = async () => false;
    await expect(resultOf(f.engine, 'main.skill.followup', { mainSessionId, jobId: skillTask.jobId, message: 'x' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    f.sessions.followup = async () => { throw new Error('no'); };
    await expect(resultOf(f.engine, 'main.skill.followup', { mainSessionId, jobId: skillTask.jobId, message: 'x' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    f.sessions.followup = original;

    await resultOf(f.engine, 'skill.agentSave', { sessionId: skillTask.sessionId, slug: 'follow-by-id', name: '按 Skill 继续', files: makeSkillFolder('follow-by-id', '说明。', '# 方法\n\n- 一。') });
    await expect(resultOf(f.engine, 'main.skill.followup', { mainSessionId, skillId: 'missing', message: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('rejects equal A/B candidates, handles judge-less compare results and compare control messages', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const started = await resultOf(f.engine, 'main.skill.start', { mainSessionId, mode: 'new', request: '对比方法' });
    await resultOf(f.engine, 'skill.agentSave', { sessionId: started.sessionId, slug: 'compare-errors', name: '对比错误', files: makeSkillFolder('compare-errors', '说明。', '# 第一版\n\n- 初始。') });
    const skill = (await snapshot(f.engine)).skills.find(item => item.slug === 'compare-errors')!;
    await expect(resultOf(f.engine, 'main.skill.compare', { mainSessionId, skillId: skill.id, input: '测试' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await resultOf(f.engine, 'skill.agentSave', { sessionId: started.sessionId, skillId: skill.id, files: makeSkillFolder('compare-errors', '说明。', '# 第二版\n\n- 更新。') });
    const noJudge = await resultOf(f.engine, 'main.skill.compare', { mainSessionId, skillId: skill.id, input: '测试', judge: false });
    await f.engine.waitForBackground();
    let snap = await snapshot(f.engine);
    expect(job(snap, noJudge.jobId)).toMatchObject({ status: 'completed', compare: { judge: null }, summary: 'A/B 已完成：未启用评审' });
    await expect(resultOf(f.engine, 'main.skill.compare_failed', { jobId: noJudge.jobId, error: '已经结束' })).resolves.toMatchObject({ ignored: true });
    await expect(resultOf(f.engine, 'main.skill.compare_done', { jobId: 'missing', result: {} })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'main.skill.compare_failed', { jobId: 'missing', error: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const withJudge = await resultOf(f.engine, 'main.skill.compare', { mainSessionId, skillId: skill.id, input: '再测' });
    await f.engine.waitForBackground();
    snap = await snapshot(f.engine);
    expect(job(snap, withJudge.jobId).status).toBe('completed');
  });

  it('invalidates older publish cards when a new publish request arrives', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const { skillId } = await publishDraft(f.engine, mainSessionId, 'double-publish', 'double-publish');
    const first = await resultOf(f.engine, 'main.request.publish', { mainSessionId, skillId });
    const second = await resultOf(f.engine, 'main.request.publish', { mainSessionId, skillId });
    const snap = await snapshot(f.engine);
    expect(snap.approvals.find(item => item.id === first.approvalId)?.status).toBe('superseded');
    expect(snap.approvals.find(item => item.id === second.approvalId)?.status).toBe('pending');
    await expect(resultOf(f.engine, 'main.approval.decide', { approvalId: 'missing', approved: true })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'main.approval.decide', { approvalId: second.approvalId, approved: 'yes' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('ignores late worker events after confirmation and tolerates missing or broken watchers', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const task = await startTask(f.engine, mainSessionId);
    f.sessions.emitWorker(task.sessionId, { kind: 'idle', text: '先确认' });
    await snapshot(f.engine);
    await saveBrief(f.engine, task.sessionId);
    f.sessions.emitWorker(task.sessionId, { kind: 'idle', text: '迟到' });
    await snapshot(f.engine);
    expect(job(await snapshot(f.engine), task.jobId)).toMatchObject({ status: 'awaiting_confirmation' });

    const g = await fixture();
    const main2 = await startMain(g.engine);
    const originalWatch = g.sessions.watch;
    (g.sessions as any).watch = undefined;
    await expect(startTask(g.engine, main2)).resolves.toMatchObject({ jobId: expect.any(String) });
    (g.sessions as any).watch = () => { throw new Error('watch broken'); };
    await expect(startTask(g.engine, main2)).resolves.toMatchObject({ jobId: expect.any(String) });
    (g.sessions as any).watch = originalWatch;
  });

  it('reports model apply failure and maps generic launch errors', async () => {
    const f = await fixture();
    await startMain(f.engine);
    const originalSelect = f.sessions.selectModel!;
    f.sessions.selectModel = async () => { throw new Error('closed'); };
    await expect(resultOf(f.engine, 'main.model.save', { model: TEST_ROUTE })).resolves.toMatchObject({ applied: false });
    f.sessions.selectModel = undefined;
    await expect(resultOf(f.engine, 'main.model.save', { model: TEST_ROUTE })).resolves.toMatchObject({ applied: false });
    f.sessions.selectModel = originalSelect;

    const g = await fixture();
    const originalLaunch = g.sessions.launchMain!;
    (g.sessions as any).launchMain = async () => { throw new Error('完全没起来'); };
    await expect(resultOf(g.engine, 'main.start', {})).rejects.toMatchObject({ code: 'MODEL_ERROR', message: '启动主 Bot 失败：完全没起来' });
    (g.sessions as any).launchMain = originalLaunch;
    await startMain(g.engine);
    (g.sessions as any).launchMain = async () => { throw new AgentSessionError('别的问题', 'OTHER'); };
    await expect(resultOf(g.engine, 'main.start', {})).rejects.toMatchObject({ code: 'OTHER' });
    (g.sessions as any).launchMain = originalLaunch;
  });

  it('trims old jobs and approvals when loading an oversized state and converts unexpected memory errors', async () => {
    const f = await fixture();
    const mainSessionId = await startMain(f.engine);
    const task = await startTask(f.engine, mainSessionId);
    await saveBrief(f.engine, task.sessionId);
    const data = JSON.parse(await readFile(path.join(f.dir, 'studio.json'), 'utf8')) as StudioData;
    const baseJob = data.jobs[0];
    const baseApproval = data.approvals[0];
    data.jobs = Array.from({ length: 101 }, (_, index) => ({ ...baseJob, id: `job_trim_${index}` }));
    data.approvals = Array.from({ length: 101 }, (_, index) => ({ ...baseApproval, id: `approval_trim_${index}` }));
    const dir = await tempDir();
    await writeFile(path.join(dir, 'studio.json'), JSON.stringify(data), 'utf8');
    const loaded = new StudioEngine({ rootDir: dir });
    await resultOf(loaded, 'brief.submit', { sessionId: task.sessionId, title: '裁剪任务书', content: '# 正文' });
    const snap = await snapshot(loaded);
    expect(snap.jobs).toHaveLength(100);
    expect(snap.approvals).toHaveLength(100);

    (loaded as any).memoryStore.search = async () => { throw new Error('意外错误'); };
    await expect(resultOf(loaded, 'memory.search', { query: 'x' })).rejects.toThrow('意外错误');
  });
});
