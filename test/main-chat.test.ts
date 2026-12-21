import { afterEach, describe, expect, it } from 'vitest';
import { makeStudioFixture, type StudioFixture } from './support';
import { createMainTools } from '../src/host/main-tools';
import {
  MAIN_SNAPSHOT_TOOL_NAME,
  MAIN_TASK_START_TOOL_NAME,
} from '../src/shared/constants';

function activeMain(snap: any) {
  return snap.mainConversations.find((item: any) => item.id === snap.activeMainConversationId);
}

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

async function addFile(engine: StudioFixture['engine'], name = '资料.txt') {
  return act(engine, 'creation.attachment.add', {
    name,
    mediaType: 'text/plain',
    data: Buffer.from('参考资料：上下文需要取舍。\n', 'utf8').toString('base64'),
  }) as Promise<{ attachmentId: string }>;
}

describe('main.chat — the creative page composer and main Bot session', () => {
  it('starts a fresh main session from the first message and lets the next task inherit pending attachments', async () => {
    const f = await fixture();
    const added = await addFile(f.engine);
    await act(f.engine, 'creation.draft.save', {
      idea: '旧输入不会进入新会话',
      roleId: 'role-llm-research',
      channelIds: ['x'],
    });

    const sent = await act(f.engine, 'main.chat', {
      text: '请用附件写一篇上下文工程文章',
      attachmentIds: [added.attachmentId],
    });
    expect(sent).toEqual({ sessionId: 'creator-studio-main-1', resumed: false, attachmentCount: 1 });
    expect(f.sessions.mainLaunches).toHaveLength(1);
    expect(f.sessions.mainLaunches[0]).toMatchObject({ greeting: '请用附件写一篇上下文工程文章' });
    expect(f.sessions.mainLaunches[0].attachments?.map(item => item.id)).toEqual([added.attachmentId]);
    expect(f.sessions.followups).toHaveLength(0);

    const snap = await f.engine.snapshot();
    expect(activeMain(snap)?.sessionId).toBe('creator-studio-main-1');
    expect(snap.creationDraft).toMatchObject({ idea: '', roleId: null, channelIds: [] });
    expect(snap.creationDraft?.attachments.map(item => item.id)).toEqual([added.attachmentId]);

    const tools = createMainTools(f.engine);
    const exec = { agent: { session: { id: activeMain(snap)!.sessionId } } };
    const snapshotTool = tools.find(tool => tool.name === MAIN_SNAPSHOT_TOOL_NAME);
    const snapshotValue = await snapshotTool.execute({}, exec);
    expect(snapshotValue.pendingAttachments).toEqual([
      { id: added.attachmentId, name: '资料.txt', kind: 'file' },
    ]);

    const startTool = tools.find(tool => tool.name === MAIN_TASK_START_TOOL_NAME);
    expect(startTool.parameters.properties.attachmentIds.type).toBe('array');
    const started = await startTool.execute({
      idea: '写一篇上下文工程文章',
      roleId: 'role-llm-research',
      channelIds: ['xiaohongshu'],
    }, exec);
    expect(f.sessions.briefLaunches.at(-1)?.attachments?.map(item => item.id)).toEqual([added.attachmentId]);
    expect((await f.engine.snapshot()).creationDraft).toBeNull();
    expect(started.creationId).toBeTruthy();
  });

  it('continues an existing main session through followup, supports explicit attachment ids, and rolls back a failed delivery', async () => {
    const f = await fixture();
    const started = await act(f.engine, 'main.start');
    const added = await addFile(f.engine);
    await act(f.engine, 'creation.draft.save', {
      idea: '保留的草稿文字',
      roleId: 'role-cloud-native',
      channelIds: ['x'],
    });

    const first = await act(f.engine, 'main.chat', { text: '只聊文字，不用附件', attachmentIds: [] });
    expect(first).toMatchObject({ sessionId: started.sessionId, resumed: true, attachmentCount: 0 });
    expect(f.sessions.mainLaunches).toHaveLength(2);
    expect(f.sessions.mainLaunches[1].sessionId).toBe(started.sessionId);
    expect(f.sessions.followups.at(-1)).toMatchObject({ sessionId: started.sessionId, text: '只聊文字，不用附件' });
    expect(f.sessions.followups.at(-1)?.attachments).toEqual([]);
    let snap = await f.engine.snapshot();
    expect(snap.creationDraft).toMatchObject({ idea: '', roleId: null, channelIds: [] });
    expect(snap.creationDraft?.attachments.map(item => item.id)).toEqual([added.attachmentId]);

    const second = await act(f.engine, 'main.chat', { text: '这次把附件一起带上' });
    expect(second).toMatchObject({ sessionId: started.sessionId, resumed: true, attachmentCount: 1 });
    expect(f.sessions.followups.at(-1)?.attachments?.map(item => item.id)).toEqual([added.attachmentId]);

    await act(f.engine, 'creation.draft.save', {
      idea: '如果发送失败必须保留',
      roleId: 'role-llm-research',
      channelIds: ['xiaohongshu'],
    });
    const beforeFailure = await f.engine.snapshot();
    f.sessions.followupSucceeds = false;
    await expect(act(f.engine, 'main.chat', { text: '这一条发不出去' }))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    f.sessions.followupSucceeds = true;
    snap = await f.engine.snapshot();
    expect(snap.creationDraft).toEqual(beforeFailure.creationDraft);
    expect(activeMain(snap)).toEqual(activeMain(beforeFailure));

    const originalFollowup = f.sessions.followup;
    (f.sessions as any).followup = undefined;
    await expect(act(f.engine, 'main.chat', { text: '没有会话桥' })).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    f.sessions.followup = originalFollowup;
  });

  it('replaces a failed main resume with the first chat message instead of sending a separate greeting', async () => {
    const f = await fixture();
    await act(f.engine, 'main.start');
    f.sessions.failNextResume = true;
    const result = await act(f.engine, 'main.chat', { text: '用新的会话继续' });
    expect(result).toMatchObject({ sessionId: 'creator-studio-main-2', resumed: false });
    expect(f.sessions.mainLaunches.at(-1)?.greeting).toBe('用新的会话继续');
    expect(f.sessions.followups).toHaveLength(0);
  });

  it('validates empty text and unknown attachment ids before starting a session', async () => {
    const f = await fixture();
    await expect(act(f.engine, 'main.chat', { text: '   ' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(act(f.engine, 'main.chat', { text: '有附件', attachmentIds: ['missing'] }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(f.sessions.mainLaunches).toHaveLength(0);
  });
});
