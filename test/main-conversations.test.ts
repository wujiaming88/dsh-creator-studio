import { afterEach, describe, expect, it } from 'vitest';
import { makeStudioFixture, type StudioFixture } from './support';
import { createMainTools } from '../src/host/main-tools';
import { MAIN_SNAPSHOT_TOOL_NAME } from '../src/shared/constants';
import { TEST_REASONING_MODEL, TEST_TEXT_MODEL } from './deterministic-model';
import type { MainConversation, StudioData } from '../src/shared/types';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

async function act(engine: StudioFixture['engine'], type: string, payload: Record<string, unknown> = {}): Promise<any> {
  return (await engine.dispatch({ type, payload })).result;
}

async function snapshot(f: StudioFixture): Promise<StudioData> {
  return f.engine.snapshot();
}

function activeMain(snap: StudioData): MainConversation | undefined {
  return snap.mainConversations.find(item => item.id === snap.activeMainConversationId);
}

function conversation(snap: StudioData, id: string): MainConversation {
  return snap.mainConversations.find(item => item.id === id)!;
}

async function addFile(engine: StudioFixture['engine'], name = '资料.txt'): Promise<{ attachmentId: string }> {
  return act(engine, 'creation.attachment.add', {
    name,
    mediaType: 'text/plain',
    data: Buffer.from('参考资料：上下文需要取舍。\n', 'utf8').toString('base64'),
  });
}

async function startTask(engine: StudioFixture['engine'], mainSessionId: string) {
  return act(engine, 'main.task.start', {
    mainSessionId,
    idea: '写一篇关于上下文工程的文章，面向工程团队。',
    roleId: 'role-llm-research',
    channelIds: ['xiaohongshu'],
  }) as Promise<{ jobId: string; creationId: string; sessionId: string }>;
}

async function saveBrief(engine: StudioFixture['engine'], sessionId: string, title = '上下文工程') {
  return act(engine, 'brief.submit', { sessionId, title, content: '# 任务书\n\n正文。' });
}

describe('main Bot conversation lifecycle', () => {
  it('creates a local blank conversation lazily, reuses an empty draft, and auto-titles it from the first message', async () => {
    const f = await fixture();
    expect((await snapshot(f)).mainConversations).toEqual([]);
    expect((await snapshot(f)).activeMainConversationId).toBeNull();

    const first = await act(f.engine, 'main.conversation.create');
    expect(first.created).toBe(true);
    expect(f.sessions.mainLaunches).toHaveLength(0);
    let snap = await snapshot(f);
    expect(activeMain(snap)).toMatchObject({
      id: first.conversationId,
      title: '新对话',
      titleEdited: false,
      sessionId: '',
      model: null,
    });

    const again = await act(f.engine, 'main.conversation.create');
    expect(again).toEqual({ conversationId: first.conversationId, created: false });
    expect((await snapshot(f)).mainConversations).toHaveLength(1);
    expect(f.sessions.mainLaunches).toHaveLength(0);

    await act(f.engine, 'main.chat', { text: '帮我把这段访谈整理成一篇有观点的文章' });
    snap = await snapshot(f);
    expect(f.sessions.mainLaunches).toHaveLength(1);
    expect(activeMain(snap)).toMatchObject({
      id: first.conversationId,
      sessionId: 'creator-studio-main-1',
      title: '帮我把这段访谈整理成一篇有观点的文章',
    });

    const next = await act(f.engine, 'main.conversation.create');
    expect(next.created).toBe(true);
    expect(next.conversationId).not.toBe(first.conversationId);
    snap = await snapshot(f);
    expect(snap.mainConversations).toHaveLength(2);
    expect(activeMain(snap)).toMatchObject({ id: next.conversationId, title: '新对话', sessionId: '' });
    expect(conversation(snap, first.conversationId)).toMatchObject({ sessionId: 'creator-studio-main-1' });
    expect(f.sessions.mainLaunches).toHaveLength(1);
  });

  it('switches conversations with separate DSH sessions, models, and followups', async () => {
    const f = await fixture();
    await act(f.engine, 'main.chat', { text: '对话 A' });
    const a = activeMain(await snapshot(f))!;
    expect(a.sessionId).toBe('creator-studio-main-1');

    const createdB = await act(f.engine, 'main.conversation.create');
    const b = conversation(await snapshot(f), createdB.conversationId);
    await act(f.engine, 'main.model.save', { model: TEST_TEXT_MODEL });
    await act(f.engine, 'main.chat', { text: '对话 B' });
    expect(f.sessions.mainLaunches).toHaveLength(2);
    expect(f.sessions.mainLaunches[1]).toMatchObject({
      provider: TEST_TEXT_MODEL.provider,
      model: TEST_TEXT_MODEL.model,
    });
    let snap = await snapshot(f);
    expect(conversation(snap, b.id)).toMatchObject({
      sessionId: 'creator-studio-main-2',
      model: { provider: TEST_TEXT_MODEL.provider, model: TEST_TEXT_MODEL.model },
      title: '对话 B',
    });
    expect(conversation(snap, a.id)).toMatchObject({ sessionId: 'creator-studio-main-1', model: null });

    await act(f.engine, 'main.conversation.select', { conversationId: a.id });
    snap = await snapshot(f);
    expect(snap.activeMainConversationId).toBe(a.id);
    await act(f.engine, 'main.chat', { text: '继续 A' });
    expect(f.sessions.followups.at(-1)).toMatchObject({ sessionId: 'creator-studio-main-1', text: '继续 A' });

    await act(f.engine, 'main.conversation.select', { conversationId: b.id });
    await act(f.engine, 'main.chat', { text: '继续 B' });
    expect(f.sessions.followups.at(-1)).toMatchObject({ sessionId: 'creator-studio-main-2', text: '继续 B' });
    snap = await snapshot(f);
    expect(conversation(snap, a.id).title).toBe('对话 A');
    expect(conversation(snap, b.id).title).toBe('对话 B');
  });

  it('renames with a manual title and never overwrites it with later messages', async () => {
    const f = await fixture();
    const created = await act(f.engine, 'main.conversation.create');
    const renamed = await act(f.engine, 'main.conversation.rename', {
      conversationId: created.conversationId,
      title: '  年度   选题 \n 规划  ',
    });
    expect(renamed).toEqual({ conversationId: created.conversationId, title: '年度 选题 规划' });
    let snap = await snapshot(f);
    expect(activeMain(snap)).toMatchObject({ title: '年度 选题 规划', titleEdited: true });

    await act(f.engine, 'main.chat', { text: '这是第一条消息但不会改名' });
    snap = await snapshot(f);
    expect(activeMain(snap)).toMatchObject({ title: '年度 选题 规划', titleEdited: true });

    await expect(act(f.engine, 'main.conversation.rename', {
      conversationId: created.conversationId,
      title: '   ',
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(act(f.engine, 'main.conversation.rename', {
      conversationId: 'missing',
      title: '不存在',
    })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('scopes main snapshot tools and task mutations to the caller conversation', async () => {
    const f = await fixture();
    const aSession = (await act(f.engine, 'main.start')).sessionId as string;
    const a = activeMain(await snapshot(f))!;
    const task = await startTask(f.engine, aSession);
    await saveBrief(f.engine, task.sessionId, 'A 的待确认任务');

    const createdB = await act(f.engine, 'main.conversation.create');
    const b = conversation(await snapshot(f), createdB.conversationId);
    const bSession = (await act(f.engine, 'main.start')).sessionId as string;
    expect(bSession).toBe('creator-studio-main-2');

    let snap = await snapshot(f);
    expect(snap.jobs).toHaveLength(1);
    expect(snap.approvals).toHaveLength(1);
    expect(snap.jobs[0].mainSessionId).toBe(aSession);
    expect(snap.approvals[0].mainSessionId).toBe(aSession);

    const tools = createMainTools(f.engine);
    const snapshotTool = tools.find(tool => tool.name === MAIN_SNAPSHOT_TOOL_NAME)!;
    const scopedB = await snapshotTool.execute({}, { agent: { session: { id: bSession } } }) as any;
    expect(scopedB.main).toMatchObject({ conversationId: b.id, sessionId: bSession, title: '新对话' });
    expect(scopedB.jobs).toEqual([]);
    expect(scopedB.approvals).toEqual([]);
    const scopedA = await snapshotTool.execute({}, { agent: { session: { id: aSession } } }) as any;
    expect(scopedA.main).toMatchObject({ conversationId: a.id, sessionId: aSession });
    expect(scopedA.jobs).toHaveLength(1);
    expect(scopedA.approvals).toHaveLength(1);

    await expect(act(f.engine, 'main.job.status', {
      mainSessionId: bSession,
      jobId: task.jobId,
    })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(act(f.engine, 'main.task.revise', {
      mainSessionId: bSession,
      creationId: task.creationId,
      message: '从另一个对话改任务',
    })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(act(f.engine, 'main.task.revise', {
      mainSessionId: aSession,
      creationId: task.creationId,
      message: '在所属对话里改任务',
    })).resolves.toMatchObject({ creationId: task.creationId, sent: true });

    snap = await snapshot(f);
    expect(snap.approvals[0].status).toBe('superseded');
    expect(f.sessions.followups.at(-1)).toMatchObject({ sessionId: task.sessionId });
  });

  it('refuses execution-time supplements from a different main conversation', async () => {
    const f = await fixture();
    const aSession = (await act(f.engine, 'main.start')).sessionId as string;
    const task = await startTask(f.engine, aSession);
    await saveBrief(f.engine, task.sessionId, 'A 的执行中任务');
    const approval = (await snapshot(f)).approvals.find(item => item.creationId === task.creationId && item.status === 'pending')!;
    await act(f.engine, 'main.approval.decide', { approvalId: approval.id, approved: true });

    await act(f.engine, 'main.conversation.create');
    const bSession = (await act(f.engine, 'main.start')).sessionId as string;
    await expect(act(f.engine, 'main.task.revise', {
      mainSessionId: bSession,
      creationId: task.creationId,
      message: '从另一个对话追加要求',
    })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(f.sessions.steers).toHaveLength(0);

    await expect(act(f.engine, 'main.task.revise', {
      mainSessionId: aSession,
      creationId: task.creationId,
      message: '在所属对话追加要求',
    })).resolves.toMatchObject({ creationId: task.creationId, sent: true, target: 'execution' });
    expect(f.sessions.steers).toHaveLength(1);
    expect(f.sessions.steers[0].sessionId).toBe((await snapshot(f)).jobs.find(item => item.kind === 'execution' && item.creationId === task.creationId)?.workerSessionId);
    expect(f.sessions.followups.at(-1)).toMatchObject({ sessionId: aSession });
  });

  it('routes job events and approval decisions to the owning conversation even when another is active', async () => {
    const f = await fixture();
    const aSession = (await act(f.engine, 'main.start')).sessionId as string;
    const a = activeMain(await snapshot(f))!;
    const task = await startTask(f.engine, aSession);
    await saveBrief(f.engine, task.sessionId, 'A 的待确认任务');

    const createdB = await act(f.engine, 'main.conversation.create');
    const bSession = (await act(f.engine, 'main.start')).sessionId as string;
    expect(activeMain(await snapshot(f))!.id).toBe(createdB.conversationId);
    expect(f.sessions.followups.some(item => item.sessionId === aSession && item.text.includes('任务书《A 的待确认任务》已保存'))).toBe(true);
    await act(f.engine, 'main.task.revise', {
      mainSessionId: aSession,
      creationId: task.creationId,
      message: '请按补充要求调整',
    });
    const before = f.sessions.followups.length;

    f.sessions.emitWorker(task.sessionId, { kind: 'error', message: '模拟任务书失败' });
    await snapshot(f);
    const failureNotice = f.sessions.followups.slice(before);
    expect(failureNotice).toHaveLength(1);
    expect(failureNotice[0]).toMatchObject({ sessionId: aSession });
    expect(failureNotice[0].text).toContain('模拟任务书失败');
    expect(failureNotice[0].text).not.toContain(bSession);

    // The worker event failed the job; start another approval for the same conversation.
    const second = await startTask(f.engine, aSession);
    await saveBrief(f.engine, second.sessionId, 'A 的第二个任务');
    const snap = await snapshot(f);
    const approval = snap.approvals.find(item => item.creationId === second.creationId && item.status === 'pending')!;
    expect(approval.mainSessionId).toBe(aSession);
    const beforeReject = f.sessions.followups.length;
    await act(f.engine, 'main.approval.decide', { approvalId: approval.id, approved: false });
    const rejection = f.sessions.followups.slice(beforeReject);
    expect(rejection).toHaveLength(1);
    expect(rejection[0].sessionId).toBe(aSession);
    expect(rejection[0].text).toContain('用户拒绝了确认卡');
    expect(conversation(await snapshot(f), a.id).sessionId).toBe(aSession);
  });

  it('archives only idle conversations, restores and reselects them, and routes fallback selection', async () => {
    const f = await fixture();
    const aSession = (await act(f.engine, 'main.start')).sessionId as string;
    const a = activeMain(await snapshot(f))!;
    const task = await startTask(f.engine, aSession);
    await saveBrief(f.engine, task.sessionId, 'A 的任务');
    const pending = (await snapshot(f)).approvals[0];

    const createdB = await act(f.engine, 'main.conversation.create');
    const b = conversation(await snapshot(f), createdB.conversationId);
    await act(f.engine, 'main.start');
    const bSession = activeMain(await snapshot(f))!.sessionId;

    await act(f.engine, 'main.conversation.select', { conversationId: a.id });
    await expect(act(f.engine, 'main.conversation.archive', { conversationId: a.id }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    await act(f.engine, 'main.approval.decide', { approvalId: pending.id, approved: false });
    await act(f.engine, 'main.conversation.select', { conversationId: b.id });
    const archivedA = await act(f.engine, 'main.conversation.archive', { conversationId: a.id });
    expect(archivedA.activeConversationId).toBe(b.id);
    let snap = await snapshot(f);
    expect(activeMain(snap)!.id).toBe(b.id);
    expect(conversation(snap, a.id).archivedAt).toBeTruthy();
    await expect(act(f.engine, 'main.conversation.select', { conversationId: a.id }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(act(f.engine, 'main.conversation.delete', { conversationId: a.id }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });

    // An empty active conversation can be archived and then falls back to null.
    await act(f.engine, 'main.conversation.archive', { conversationId: b.id });
    snap = await snapshot(f);
    expect(snap.activeMainConversationId).toBeNull();
    expect(activeMain(snap)).toBeUndefined();

    await act(f.engine, 'main.conversation.restore', { conversationId: a.id });
    await act(f.engine, 'main.conversation.select', { conversationId: a.id });
    snap = await snapshot(f);
    expect(activeMain(snap)!.id).toBe(a.id);
    expect(conversation(snap, a.id).archivedAt).toBeUndefined();
    expect(conversation(snap, b.id).archivedAt).toBeTruthy();
    expect(bSession).toBe('creator-studio-main-2');
  });

  it('requires archiving before deleting a started conversation and only deletes conversations without task history', async () => {
    const f = await fixture();
    const aSession = (await act(f.engine, 'main.start')).sessionId as string;
    const a = activeMain(await snapshot(f))!;
    const task = await startTask(f.engine, aSession);
    await saveBrief(f.engine, task.sessionId, '有历史的任务');

    // A started conversation with no jobs can only be deleted after archiving.
    const createdB = await act(f.engine, 'main.conversation.create');
    const b = conversation(await snapshot(f), createdB.conversationId);
    await act(f.engine, 'main.start');
    await expect(act(f.engine, 'main.conversation.delete', { conversationId: b.id }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    await act(f.engine, 'main.conversation.archive', { conversationId: b.id });
    const deleted = await act(f.engine, 'main.conversation.delete', { conversationId: b.id });
    expect(deleted).toEqual({ conversationId: b.id, deleted: true });
    let snap = await snapshot(f);
    expect(conversation(snap, b.id)).toBeUndefined();
    expect(snap.activeMainConversationId).toBe(a.id);

    // A conversation with task history cannot be hard-deleted even after archiving.
    const pending = snap.approvals.find(item => item.status === 'pending')!;
    await act(f.engine, 'main.approval.decide', { approvalId: pending.id, approved: false });
    await act(f.engine, 'main.conversation.archive', { conversationId: a.id });
    await expect(act(f.engine, 'main.conversation.delete', { conversationId: a.id }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    snap = await snapshot(f);
    expect(snap.mainConversations).toHaveLength(1);
    expect(conversation(snap, a.id).archivedAt).toBeTruthy();

    // An unstarted blank conversation can be cleaned up directly.
    const blank = await act(f.engine, 'main.conversation.create');
    expect(activeMain(await snapshot(f))!.id).toBe(blank.conversationId);
    await expect(act(f.engine, 'main.conversation.delete', { conversationId: blank.conversationId }))
      .resolves.toEqual({ conversationId: blank.conversationId, deleted: true });
    snap = await snapshot(f);
    expect(snap.mainConversations).toHaveLength(1);
    expect(snap.activeMainConversationId).toBeNull();
  });

  it('rehomes jobs and approvals when a failed main-session resume is replaced', async () => {
    const f = await fixture();
    const first = await act(f.engine, 'main.start');
    const conversationId = activeMain(await snapshot(f))!.id;
    const task = await startTask(f.engine, first.sessionId);
    await saveBrief(f.engine, task.sessionId, '替换前的任务');

    f.sessions.failNextResume = true;
    const replaced = await act(f.engine, 'main.start');
    expect(replaced).toMatchObject({ sessionId: 'creator-studio-main-2', resumed: false, replaced: true });
    const snap = await snapshot(f);
    expect(snap.mainConversations).toHaveLength(1);
    expect(activeMain(snap)).toMatchObject({ id: conversationId, sessionId: 'creator-studio-main-2' });
    expect(snap.jobs).toHaveLength(1);
    expect(snap.jobs[0]).toMatchObject({ id: task.jobId, mainSessionId: 'creator-studio-main-2' });
    expect(snap.approvals).toHaveLength(1);
    expect(snap.approvals[0]).toMatchObject({ status: 'pending', mainSessionId: 'creator-studio-main-2' });

    // The old DSH session is no longer accepted by main tools.
    await expect(act(f.engine, 'main.job.status', {
      mainSessionId: first.sessionId,
      jobId: task.jobId,
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });
    const scoped = await act(f.engine, 'main.job.status', {
      mainSessionId: 'creator-studio-main-2',
      jobId: task.jobId,
    });
    expect(scoped.job.id).toBe(task.jobId);
  });

  it('keeps pending attachments with their conversation and clears only that tray', async () => {
    const f = await fixture();
    const fileA = await addFile(f.engine, 'A.txt');
    let snap = await snapshot(f);
    expect(snap.creationDraft?.attachments.map(item => item.name)).toEqual(['A.txt']);

    await act(f.engine, 'main.chat', { text: '对话 A', attachmentIds: [fileA.attachmentId] });
    const a = activeMain(await snapshot(f))!;
    const createdB = await act(f.engine, 'main.conversation.create');
    const b = conversation(await snapshot(f), createdB.conversationId);
    snap = await snapshot(f);
    expect(snap.creationDraft?.attachments ?? []).toEqual([]);

    const fileB = await addFile(f.engine, 'B.txt');
    snap = await snapshot(f);
    expect(snap.creationDraft?.attachments.map(item => item.name)).toEqual(['B.txt']);

    await act(f.engine, 'main.conversation.select', { conversationId: a.id });
    snap = await snapshot(f);
    expect(snap.creationDraft?.attachments.map(item => item.name)).toEqual(['A.txt']);
    await expect(act(f.engine, 'main.chat', {
      text: '不能拿 B 的附件',
      attachmentIds: [fileB.attachmentId],
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await act(f.engine, 'creation.draft.clear');
    await act(f.engine, 'main.conversation.select', { conversationId: b.id });
    snap = await snapshot(f);
    expect(snap.creationDraft?.attachments.map(item => item.name)).toEqual(['B.txt']);
    await expect(act(f.engine, 'creation.attachment.remove', { attachmentId: fileA.attachmentId }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
    await act(f.engine, 'creation.attachment.remove', { attachmentId: fileB.attachmentId });
    expect((await snapshot(f)).creationDraft).toBeNull();
  });

  it('blocks archive for a running job and treats archive / restore as idempotent', async () => {
    const f = await fixture();
    const aSession = (await act(f.engine, 'main.start')).sessionId as string;
    const a = activeMain(await snapshot(f))!;
    await startTask(f.engine, aSession);

    await expect(act(f.engine, 'main.conversation.archive', { conversationId: a.id }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });

    const createdB = await act(f.engine, 'main.conversation.create');
    const archivedFirst = await act(f.engine, 'main.conversation.archive', { conversationId: createdB.conversationId });
    expect(archivedFirst.archivedAt).toBeTruthy();
    expect(archivedFirst.activeConversationId).toBe(a.id);
    const archivedAgain = await act(f.engine, 'main.conversation.archive', { conversationId: createdB.conversationId });
    expect(archivedAgain.archivedAt).toBe(archivedFirst.archivedAt);
    let snap = await snapshot(f);
    expect(activeMain(snap)!.id).toBe(a.id);

    await act(f.engine, 'main.conversation.restore', { conversationId: createdB.conversationId });
    await act(f.engine, 'main.conversation.restore', { conversationId: createdB.conversationId });
    snap = await snapshot(f);
    expect(conversation(snap, createdB.conversationId).archivedAt).toBeUndefined();
    expect(snap.activeMainConversationId).toBe(a.id);
  });

  it('routes reasoning effort to the first launch and preserves another conversation draft tray after send', async () => {
    const f = await fixture();
    const createdA = await act(f.engine, 'main.conversation.create');
    const a = conversation(await snapshot(f), createdA.conversationId);
    const fileA = await addFile(f.engine, 'A.txt');
    await act(f.engine, 'main.model.save', { model: TEST_REASONING_MODEL });
    expect(f.sessions.mainLaunches).toHaveLength(0);

    await act(f.engine, 'main.chat', { text: '带推理等级的首条消息', attachmentIds: [fileA.attachmentId] });
    expect(f.sessions.mainLaunches).toHaveLength(1);
    expect(f.sessions.mainLaunches[0]).toMatchObject({
      provider: TEST_REASONING_MODEL.provider,
      model: TEST_REASONING_MODEL.model,
      reasoningEffort: 'high',
    });
    let snap = await snapshot(f);
    expect(conversation(snap, a.id).model).toMatchObject({ reasoningEffort: 'high' });
    expect(snap.creationDraft?.attachments.map(item => item.name)).toEqual(['A.txt']);
    const createdB = await act(f.engine, 'main.conversation.create');
    await addFile(f.engine, 'B.txt');
    await act(f.engine, 'main.conversation.select', { conversationId: a.id });
    await startTask(f.engine, conversation(snap, a.id).sessionId);
    snap = await snapshot(f);
    expect(snap.creationDraft?.attachments ?? []).toEqual([]);

    await act(f.engine, 'main.conversation.select', { conversationId: createdB.conversationId });
    snap = await snapshot(f);
    expect(snap.creationDraft?.attachments.map(item => item.name)).toEqual(['B.txt']);
    expect(conversation(snap, a.id).sessionId).toBe('creator-studio-main-1');
  });

  it('deletes draft trays per conversation and keeps only remaining attachments or legacy draft text', async () => {
    const f = await fixture();
    const createdA = await act(f.engine, 'main.conversation.create');
    await addFile(f.engine, 'A.txt');
    await act(f.engine, 'main.start');
    const createdB = await act(f.engine, 'main.conversation.create');
    await addFile(f.engine, 'B.txt');
    await act(f.engine, 'main.conversation.delete', { conversationId: createdB.conversationId });
    let snap = await snapshot(f);
    expect(snap.activeMainConversationId).toBe(createdA.conversationId);
    expect(snap.creationDraft?.attachments.map(item => item.name)).toEqual(['A.txt']);

    await act(f.engine, 'creation.draft.save', { idea: 'A 的草稿文字', roleId: null, channelIds: [] });
    await act(f.engine, 'main.conversation.archive', { conversationId: createdA.conversationId });
    await act(f.engine, 'main.conversation.delete', { conversationId: createdA.conversationId });
    snap = await snapshot(f);
    expect(snap.activeMainConversationId).toBeNull();
    expect(snap.creationDraft).toMatchObject({ idea: 'A 的草稿文字', attachments: [] });

    const g = await fixture();
    const createdD = await act(g.engine, 'main.conversation.create');
    await addFile(g.engine, 'D.txt');
    await act(g.engine, 'main.conversation.delete', { conversationId: createdD.conversationId });
    expect((await snapshot(g)).creationDraft).toBeNull();

    const h = await fixture();
    const createdE = await act(h.engine, 'main.conversation.create');
    await act(h.engine, 'main.conversation.delete', { conversationId: createdE.conversationId });
    expect((await snapshot(h)).creationDraft).toBeNull();
  });
});
