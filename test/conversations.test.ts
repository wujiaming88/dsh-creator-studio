import { afterEach, describe, expect, it } from 'vitest';
import { makeStudioFixture, type StudioFixture } from './support';
import { TEST_TEXT_MODEL } from './deterministic-model';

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
  return act(engine, 'attachment.add', {
    name,
    mediaType: 'text/plain',
    data: Buffer.from('参考资料：上下文需要取舍。\n', 'utf8').toString('base64'),
  }) as Promise<{ attachmentId: string }>;
}

async function start(f: StudioFixture, text = '请用附件写一篇上下文工程文章') {
  const sent = await act(f.engine, 'conversation.chat', { text, botId: 'role-llm-research' });
  return sent as { conversationId: string; sessionId: string; creationId: string; resumed: boolean; replaced: boolean; attachmentCount: number };
}

async function submitBrief(engine: StudioFixture['engine'], sessionId: string, title = '任务书标题', content = '任务书正文') {
  return act(engine, 'brief.submit', { sessionId, title, content });
}

describe('Bot conversations — start, select and continue', () => {
  it('requires a Bot before sending and keeps the active placeholder in sync with the picker', async () => {
    const f = await fixture();
    await expect(act(f.engine, 'conversation.chat', { text: '还没有选 Bot' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: '请先选择 Bot 再发送消息。' });
    expect(f.sessions.conversationLaunches).toHaveLength(0);
    const chosen = await act(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    expect(chosen).toEqual({ conversationId: expect.any(String), botId: 'role-llm-research' });
    let snap = await f.engine.snapshot();
    expect(snap.conversations).toHaveLength(1);
    expect(snap.conversations[0]).toMatchObject({ botId: 'role-llm-research', sessionId: '', title: '新对话' });
    expect(snap.activeConversationId).toBe(snap.conversations[0].id);
    await expect(act(f.engine, 'conversation.bot.set', { botId: 'missing-bot' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await act(f.engine, 'conversation.bot.set', { botId: null });
    snap = await f.engine.snapshot();
    expect(snap.conversations[0].botId).toBeNull();
    await expect(act(f.engine, 'conversation.select', { conversationId: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('starts one session from the first message, binds the Bot, creates one creation and clears only the sent attachments', async () => {
    const f = await fixture();
    const added = await addFile(f.engine);
    const sent = await start(f);
    expect(sent).toMatchObject({
      sessionId: 'creator-studio-test-1', resumed: false, replaced: false, attachmentCount: 1,
    });
    expect(f.sessions.conversationLaunches).toHaveLength(1);
    expect(f.sessions.conversationLaunches[0]).toMatchObject({
      greeting: '请用附件写一篇上下文工程文章',
      provider: 'test',
      model: 'deterministic',
    });
    expect(f.sessions.conversationLaunches[0].attachments?.map(item => item.id)).toEqual([added.attachmentId]);
    expect(f.sessions.followups).toHaveLength(0);
    expect(f.sessions.conversationLaunches[0].skills.map(skill => skill.id)).toEqual(['skill-review-gate']);

    const snap = await f.engine.snapshot();
    const conversation = snap.conversations[0];
    expect(conversation).toMatchObject({
      id: sent.conversationId, botId: 'role-llm-research', sessionId: sent.sessionId,
      title: '请用附件写一篇上下文工程文章', agentPreset: 'writer',
    });
    expect(snap.creations).toHaveLength(1);
    expect(snap.creations[0]).toMatchObject({
      id: sent.creationId, conversationId: conversation.id, idea: '请用附件写一篇上下文工程文章',
      roleId: 'role-llm-research', attachments: [{ id: added.attachmentId }],
    });
    expect(snap.creations[0].brief).toBeNull();
    expect(snap.pendingAttachments).toEqual([]);

    // Once started, this conversation cannot switch Bots and the picker no longer changes it.
    await expect(act(f.engine, 'conversation.bot.set', { botId: 'role-cloud-native' }))
      .rejects.toMatchObject({ code: 'INVALID_STATE', message: expect.stringContaining('不能再切换 Bot') });
    await expect(act(f.engine, 'conversation.chat', { text: '换一个 Bot', botId: 'role-cloud-native' }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('continues in the same session and keeps unsent draft attachments out of the sent creation', async () => {
    const f = await fixture();
    const sent = await start(f, '先聊文字');
    const remaining = await addFile(f.engine, '留给下一轮.txt');
    const next = await act(f.engine, 'conversation.chat', { text: '这次带附件' });
    expect(next).toMatchObject({
      conversationId: sent.conversationId, sessionId: sent.sessionId, creationId: sent.creationId,
      resumed: true, replaced: false, attachmentCount: 1,
    });
    expect(f.sessions.followups.at(-1)).toMatchObject({
      sessionId: sent.sessionId, text: '这次带附件', attachments: [{ id: remaining.attachmentId }],
    });
    let snap = await f.engine.snapshot();
    expect(snap.conversations).toHaveLength(1);
    expect(snap.creations).toHaveLength(1);
    expect(snap.creations[0].idea).toBe('先聊文字');
    expect(snap.creations[0].attachments).toEqual([]);
    expect(snap.pendingAttachments).toEqual([]);

    const added = await addFile(f.engine, '未发送.txt');
    await act(f.engine, 'conversation.chat', { text: '只聊文字，不用附件', attachmentIds: [] });
    snap = await f.engine.snapshot();
    expect(snap.pendingAttachments.map(item => item.id)).toEqual([added.attachmentId]);
    expect(snap.creations[0].attachments).toEqual([]);
    // Other conversations cannot see or consume this pending attachment.
    const other = await act(f.engine, 'conversation.create');
    snap = await f.engine.snapshot();
    expect(snap.activeConversationId).toBe(other.conversationId);
    expect(snap.pendingAttachments).toEqual([]);
    await act(f.engine, 'conversation.select', { conversationId: sent.conversationId });
    snap = await f.engine.snapshot();
    expect(snap.pendingAttachments.map(item => item.id)).toEqual([added.attachmentId]);
    const after = await act(f.engine, 'conversation.chat', { text: '把留住的附件带上' });
    expect(after.attachmentCount).toBe(1);
  });

  it('replaces a failed resume with a new session greeting and preserves the creation and title', async () => {
    const f = await fixture();
    const sent = await start(f, '用旧会话继续');
    await act(f.engine, 'brief.submit', { sessionId: sent.sessionId, title: '标题', content: '正文' });
    f.sessions.failNextResume = true;
    const result = await act(f.engine, 'conversation.chat', { text: '用新的会话继续' });
    expect(result).toMatchObject({
      conversationId: sent.conversationId,
      sessionId: 'creator-studio-test-2',
      creationId: sent.creationId,
      resumed: false,
      replaced: true,
    });
    expect(f.sessions.conversationLaunches.at(-1)).toMatchObject({ greeting: '用新的会话继续' });
    expect(f.sessions.followups).toHaveLength(0);
    const snap = await f.engine.snapshot();
    expect(snap.conversations[0]).toMatchObject({ sessionId: 'creator-studio-test-2', title: '用旧会话继续' });
    expect(snap.creations).toHaveLength(1);
    expect(snap.creations[0]).toMatchObject({ id: sent.creationId, brief: { title: '标题' } });
  });

  it('reports a failed follow-up without changing the conversation and keeps pending attachments', async () => {
    const f = await fixture();
    const sent = await start(f, '已有会话');
    const added = await addFile(f.engine, '失败时保留.txt');
    const before = await f.engine.snapshot();
    f.sessions.followupSucceeds = false;
    await expect(act(f.engine, 'conversation.chat', { text: '这一条发不出去' }))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE', message: expect.stringContaining('无法接收消息') });
    f.sessions.followupSucceeds = true;
    const after = await f.engine.snapshot();
    expect(after.conversations).toEqual(before.conversations);
    expect(after.creations).toEqual(before.creations);
    expect(after.pendingAttachments.map(item => item.id)).toEqual([added.attachmentId]);

    const original = f.sessions.followup;
    (f.sessions as any).followup = undefined;
    await expect(act(f.engine, 'conversation.chat', { text: '没有会话桥' }))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    f.sessions.followup = original;
    expect(sent.sessionId).toBeTruthy();
  });

  it('validates text and attachment ids before touching a session', async () => {
    const f = await fixture();
    await expect(act(f.engine, 'conversation.chat', { text: '   ', botId: 'role-llm-research' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(act(f.engine, 'conversation.chat', { text: '有附件', botId: 'role-llm-research', attachmentIds: ['missing'] }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(f.sessions.conversationLaunches).toHaveLength(0);
    expect((await f.engine.snapshot()).conversations).toHaveLength(0);
  });
});

describe('conversation-level model override', () => {
  const CUSTOM_MODEL = {
    provider: 'test', model: 'alternate', label: '备选模型',
    reasoningEffort: 'low', reasoningLabel: 'Low',
  };

  it('overrides the model for one conversation, keeps the Bot default, and uses it for chat and execution', async () => {
    const f = await fixture();
    const chosen = await act(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    const saved = await act(f.engine, 'conversation.model.set', {
      conversationId: chosen.conversationId, model: CUSTOM_MODEL,
    });
    expect(saved).toEqual({
      conversationId: chosen.conversationId,
      modelOverride: { mode: 'custom', model: CUSTOM_MODEL },
    });
    let snap = await f.engine.snapshot();
    expect(snap.conversations[0].modelOverride).toEqual({ mode: 'custom', model: CUSTOM_MODEL });
    expect(snap.roles.find(role => role.id === 'role-llm-research')?.model).toEqual(TEST_TEXT_MODEL);

    const sent = await start(f);
    expect(f.sessions.conversationLaunches[0]).toMatchObject({
      provider: 'test', model: 'alternate', reasoningEffort: 'low',
    });
    await expect(act(f.engine, 'conversation.model.set', {
      conversationId: chosen.conversationId, model: null,
    })).rejects.toMatchObject({
      code: 'INVALID_STATE',
      message: expect.stringContaining('不能再修改模型'),
    });

    await submitBrief(f.engine, sent.sessionId);
    await act(f.engine, 'creation.execute', { creationId: sent.creationId, title: '任务', content: '正文' });
    expect(f.sessions.conversationLaunches.at(-1)).toMatchObject({
      sessionId: sent.sessionId, provider: 'test', model: 'alternate', reasoningEffort: 'low',
    });
    snap = await f.engine.snapshot();
    expect(snap.roles.find(role => role.id === 'role-llm-research')?.model).toEqual(TEST_TEXT_MODEL);
  });

  it('supports an explicit DSH default, resetting to the Bot default, and switching Bot clears the override', async () => {
    const f = await fixture();
    const chosen = await act(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    const saved = await act(f.engine, 'conversation.model.set', {
      conversationId: chosen.conversationId, model: null,
    });
    expect(saved).toEqual({
      conversationId: chosen.conversationId,
      modelOverride: { mode: 'default' },
    });
    let snap = await f.engine.snapshot();
    expect(snap.conversations[0].modelOverride).toEqual({ mode: 'default' });

    const reset = await act(f.engine, 'conversation.model.set', { conversationId: chosen.conversationId });
    expect(reset).toEqual({ conversationId: chosen.conversationId, modelOverride: null });
    snap = await f.engine.snapshot();
    expect(snap.conversations[0].modelOverride).toBeUndefined();

    await act(f.engine, 'conversation.model.set', { conversationId: chosen.conversationId, model: CUSTOM_MODEL });
    await act(f.engine, 'conversation.bot.set', { botId: 'role-cloud-native' });
    snap = await f.engine.snapshot();
    expect(snap.conversations[0]).toMatchObject({ botId: 'role-cloud-native' });
    expect(snap.conversations[0].modelOverride).toBeUndefined();

    await act(f.engine, 'conversation.model.set', { conversationId: chosen.conversationId, model: CUSTOM_MODEL });
    await act(f.engine, 'conversation.bot.set', { botId: 'role-cloud-native' });
    snap = await f.engine.snapshot();
    expect(snap.conversations[0].modelOverride).toEqual({ mode: 'custom', model: CUSTOM_MODEL });
  });

  it('uses an explicit DSH default route when starting the conversation and supports the active placeholder without an id', async () => {
    const f = await fixture();
    const chosen = await act(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    await act(f.engine, 'conversation.model.set', { conversationId: chosen.conversationId, model: null });
    await start(f);
    const launch = f.sessions.conversationLaunches[0];
    expect(launch).not.toHaveProperty('provider');
    expect(launch).not.toHaveProperty('model');
    expect(launch).not.toHaveProperty('reasoningEffort');

    const g = await fixture();
    const active = await act(g.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    const saved = await act(g.engine, 'conversation.model.set', { model: CUSTOM_MODEL });
    expect(saved).toEqual({
      conversationId: active.conversationId,
      modelOverride: { mode: 'custom', model: CUSTOM_MODEL },
    });
  });

  it('rejects model changes without a Bot, on archived conversations and for missing conversations; chat can switch Bot and clear the override', async () => {
    const f = await fixture();
    const placeholder = await act(f.engine, 'conversation.create');
    await expect(act(f.engine, 'conversation.model.set', {
      conversationId: placeholder.conversationId, model: null,
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: '请先选择 Bot 再选择模型。' });

    await act(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    await act(f.engine, 'conversation.model.set', { model: CUSTOM_MODEL });
    const sent = await act(f.engine, 'conversation.chat', { text: '首条消息', botId: 'role-cloud-native' });
    expect(f.sessions.conversationLaunches[0]).toMatchObject({ provider: 'test', model: 'deterministic' });
    expect(f.sessions.conversationLaunches[0]).not.toHaveProperty('reasoningEffort');
    let snap = await f.engine.snapshot();
    expect(snap.conversations.find(item => item.id === sent.conversationId)).toMatchObject({ botId: 'role-cloud-native' });
    expect(snap.conversations.find(item => item.id === sent.conversationId)?.modelOverride).toBeUndefined();

    const archived = await act(f.engine, 'conversation.create');
    await act(f.engine, 'conversation.archive', { conversationId: archived.conversationId });
    await expect(act(f.engine, 'conversation.model.set', {
      conversationId: archived.conversationId, model: null,
    })).rejects.toMatchObject({ code: 'INVALID_STATE', message: expect.stringContaining('已归档') });
    await expect(act(f.engine, 'conversation.model.set', {
      conversationId: 'missing-conversation', model: null,
    })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('Bot conversations — brief, execution and completion in the same session', () => {
  it('saves a reusable brief before confirmation, then sends confirmation to the same session and blocks brief rewrites', async () => {
    const f = await fixture();
    const sent = await start(f);
    await submitBrief(f.engine, sent.sessionId, '初稿', '初稿正文');
    const saved = await submitBrief(f.engine, sent.sessionId, '定稿标题', '定稿正文');
    expect(saved).toMatchObject({ creationId: sent.creationId, title: '定稿标题' });
    let snap = await f.engine.snapshot();
    expect(snap.creations[0].brief).toMatchObject({ title: '定稿标题', content: '定稿正文' });
    expect(snap.creations[0].executedAt).toBeUndefined();

    await expect(act(f.engine, 'creation.execute', { creationId: sent.creationId, title: '', content: '正文' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const executed = await act(f.engine, 'creation.execute', {
      creationId: sent.creationId, title: '确认标题', content: '确认正文',
    });
    expect(executed).toMatchObject({ creationId: sent.creationId, sessionId: sent.sessionId, replaced: false });
    expect(f.sessions.conversationLaunches).toHaveLength(2);
    expect(f.sessions.conversationLaunches[1]).toMatchObject({ sessionId: sent.sessionId });
    expect(f.sessions.followups).toHaveLength(1);
    expect(f.sessions.followups[0].sessionId).toBe(sent.sessionId);
    expect(f.sessions.followups[0].text).toContain('[用户已确认任务书，开始执行]');
    expect(f.sessions.followups[0].text).toContain(`${sent.creationId}.md`);
    snap = await f.engine.snapshot();
    expect(snap.conversations[0].sessionId).toBe(sent.sessionId);
    expect(snap.creations[0].brief).toMatchObject({ title: '确认标题', content: '确认正文' });
    expect(snap.creations[0].executedAt).toBeTruthy();

    await expect(submitBrief(f.engine, sent.sessionId, '又想改', '不允许'))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(act(f.engine, 'creation.execute', { creationId: sent.creationId, title: '再次', content: '再次正文' }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    // A normal follow-up after execution stays in the same session.
    const follow = await act(f.engine, 'conversation.chat', { text: '这一节再具体一点' });
    expect(follow).toMatchObject({ sessionId: sent.sessionId, creationId: sent.creationId, resumed: true });
    expect(f.sessions.followups.at(-1)?.text).toBe('这一节再具体一点');
  });

  it('completes the creation in the same session and then allows follow-up edits and archive', async () => {
    const f = await fixture();
    const sent = await start(f);
    await expect(act(f.engine, 'execution.complete', { sessionId: sent.sessionId }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    await submitBrief(f.engine, sent.sessionId);
    await act(f.engine, 'creation.execute', { creationId: sent.creationId, title: '任务', content: '正文' });
    const completed = await act(f.engine, 'execution.complete', { sessionId: sent.sessionId });
    expect(completed).toMatchObject({ creationId: sent.creationId, completedAt: expect.any(String) });
    // Completion is idempotent; the conversation is still the same editable chat.
    const again = await act(f.engine, 'execution.complete', { sessionId: sent.sessionId });
    expect(again.completedAt).toBe(completed.completedAt);
    expect((await f.engine.snapshot()).creations[0].completedAt).toBe(completed.completedAt);
    const archived = await act(f.engine, 'conversation.archive', { conversationId: sent.conversationId });
    expect(archived.archivedAt).toBeTruthy();
  });

  it('replaces a failed resume with the execution prompt as the new session first message', async () => {
    const f = await fixture();
    const sent = await start(f);
    await submitBrief(f.engine, sent.sessionId);
    f.sessions.failNextResume = true;
    const executed = await act(f.engine, 'creation.execute', {
      creationId: sent.creationId, title: '新标题', content: '新正文',
    });
    expect(executed).toMatchObject({ sessionId: 'creator-studio-test-2', replaced: true });
    expect(f.sessions.conversationLaunches.at(-1)?.greeting).toContain('[用户已确认任务书，开始执行]');
    expect(f.sessions.followups).toHaveLength(0);
    const snap = await f.engine.snapshot();
    expect(snap.conversations[0]).toMatchObject({ sessionId: 'creator-studio-test-2' });
    expect(snap.creations[0]).toMatchObject({ id: sent.creationId, executedAt: expect.any(String) });
  });

  it('rejects execution for an unknown creation, a missing Bot or a conversation without a session', async () => {
    const f = await fixture();
    await expect(act(f.engine, 'creation.execute', { creationId: 'missing', title: 't', content: 'c' }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
    const placeholder = await act(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    const snap = await f.engine.snapshot();
    expect(snap.activeConversationId).toBe(placeholder.conversationId);
    // No creation exists before the first message; brief.submit reports no creation for a sessionless record.
    await expect(act(f.engine, 'brief.submit', { sessionId: 'no-session', title: 't', content: 'c' }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('Bot conversations — rename, archive, restore and delete', () => {
  it('creates a new conversation after a started one and reuses only an empty placeholder', async () => {
    const f = await fixture();
    const first = await act(f.engine, 'conversation.create');
    expect(first.created).toBe(true);
    expect(f.sessions.conversationLaunches).toHaveLength(0);
    const second = await act(f.engine, 'conversation.create');
    expect(second).toMatchObject({ conversationId: first.conversationId, created: false });
    const sent = await start(f);
    const third = await act(f.engine, 'conversation.create');
    expect(third.created).toBe(true);
    expect(third.conversationId).not.toBe(sent.conversationId);
    let snap = await f.engine.snapshot();
    expect(snap.conversations).toHaveLength(2);
    expect(snap.activeConversationId).toBe(third.conversationId);
    expect(snap.conversations.find(item => item.id === third.conversationId)).toMatchObject({ botId: null, sessionId: '' });
    // The previous conversation is still selectable.
    await act(f.engine, 'conversation.select', { conversationId: sent.conversationId });
    snap = await f.engine.snapshot();
    expect(snap.activeConversationId).toBe(sent.conversationId);
  });

  it('renames only valid conversations and marks titleEdited', async () => {
    const f = await fixture();
    const sent = await start(f, '原标题');
    const renamed = await act(f.engine, 'conversation.rename', { conversationId: sent.conversationId, title: '  新标题  ' });
    expect(renamed.title).toBe('新标题');
    await expect(act(f.engine, 'conversation.rename', { conversationId: sent.conversationId, title: '   ' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(act(f.engine, 'conversation.rename', { conversationId: 'missing', title: '标题' }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
    const snap = await f.engine.snapshot();
    expect(snap.conversations[0]).toMatchObject({ title: '新标题', titleEdited: true });
  });

  it('protects active work from archiving and restores archived conversations without changing the Bot', async () => {
    const f = await fixture();
    const sent = await start(f);
    await submitBrief(f.engine, sent.sessionId);
    await expect(act(f.engine, 'conversation.archive', { conversationId: sent.conversationId }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    const placeholder = await act(f.engine, 'conversation.create');
    const archived = await act(f.engine, 'conversation.archive', { conversationId: placeholder.conversationId });
    expect(archived.archivedAt).toBeTruthy();
    let snap = await f.engine.snapshot();
    expect(snap.activeConversationId).toBe(sent.conversationId);
    // Archived conversations cannot be selected or used; selecting while archived is rejected.
    await expect(act(f.engine, 'conversation.select', { conversationId: placeholder.conversationId }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    // Archiving an already archived conversation is idempotent.
    const twice = await act(f.engine, 'conversation.archive', { conversationId: placeholder.conversationId });
    expect(twice.archivedAt).toBe(archived.archivedAt);
    await act(f.engine, 'conversation.restore', { conversationId: placeholder.conversationId });
    snap = await f.engine.snapshot();
    expect(snap.conversations.find(item => item.id === placeholder.conversationId)?.archivedAt).toBeUndefined();
    expect(snap.conversations.find(item => item.id === placeholder.conversationId)?.botId).toBeNull();
    await act(f.engine, 'conversation.restore', { conversationId: placeholder.conversationId });
  });

  it('allows selecting another conversation while one has active work, but blocks deleting unarchived sessions', async () => {
    const f = await fixture();
    const first = await start(f, '第一段对话');
    const second = await act(f.engine, 'conversation.create');
    expect(second.created).toBe(true);
    await act(f.engine, 'conversation.select', { conversationId: first.conversationId });
    await expect(act(f.engine, 'conversation.delete', { conversationId: first.conversationId }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    const placeholder = await act(f.engine, 'conversation.create');
    const deleted = await act(f.engine, 'conversation.delete', { conversationId: placeholder.conversationId });
    expect(deleted).toEqual({ conversationId: placeholder.conversationId, deleted: true });
    const snap = await f.engine.snapshot();
    expect(snap.conversations.some(item => item.id === placeholder.conversationId)).toBe(false);
    expect(snap.activeConversationId).toBe(first.conversationId);
  });

  it('deletes an archived conversation, its creation and only its pending attachments but leaves Bot references visible', async () => {
    const f = await fixture();
    const sent = await start(f);
    await submitBrief(f.engine, sent.sessionId);
    await act(f.engine, 'creation.execute', { creationId: sent.creationId, title: '任务', content: '正文' });
    await act(f.engine, 'execution.complete', { sessionId: sent.sessionId });
    await act(f.engine, 'conversation.create');
    const extra = await start(f, '另一段对话');
    const untouched = await addFile(f.engine, '另一段对话的附件.txt');
    await act(f.engine, 'conversation.archive', { conversationId: sent.conversationId });
    expect((await f.engine.snapshot()).pendingAttachments.some(item => item.id === untouched.attachmentId)).toBe(true);
    const deleted = await act(f.engine, 'conversation.delete', { conversationId: sent.conversationId });
    expect(deleted.deleted).toBe(true);
    let snap = await f.engine.snapshot();
    expect(snap.conversations.some(item => item.id === sent.conversationId)).toBe(false);
    expect(snap.creations.some(item => item.id === sent.creationId)).toBe(false);
    expect(snap.creations.some(item => item.id === extra.creationId)).toBe(true);
    expect(snap.pendingAttachments.some(item => item.id === untouched.attachmentId)).toBe(true);
    // The Bot remains because another conversation still uses it; deleting unused Bots stays blocked or allowed elsewhere.
    await expect(act(f.engine, 'role.delete', { roleId: 'role-llm-research' }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    // Deleting the last archived conversation removes its portable state while the DSH session itself is untouched.
    await submitBrief(f.engine, extra.sessionId);
    await act(f.engine, 'creation.execute', { creationId: extra.creationId, title: '任务2', content: '正文2' });
    await act(f.engine, 'execution.complete', { sessionId: extra.sessionId });
    await act(f.engine, 'conversation.archive', { conversationId: extra.conversationId });
    await act(f.engine, 'conversation.delete', { conversationId: extra.conversationId });
    snap = await f.engine.snapshot();
    expect(snap.conversations).toEqual([]);
    expect(snap.activeConversationId).toBeNull();
  });
});
