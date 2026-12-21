// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { MainConversation, MainJob, StudioData } from '../src/shared/types';
import { setUiMainConversation, uiSnapshot, UI_NOW } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

function conversation(overrides: Partial<MainConversation> = {}): MainConversation {
  return {
    id: 'conversation-a',
    title: '季度复盘',
    titleEdited: false,
    sessionId: 'main-a',
    agentPreset: 'main',
    model: null,
    createdAt: UI_NOW,
    updatedAt: UI_NOW,
    lastActiveAt: UI_NOW,
    ...overrides,
  };
}

function snapshotWith(conversations: MainConversation[], activeId: string | null): StudioData {
  const snapshot = uiSnapshot();
  snapshot.mainConversations = conversations;
  snapshot.activeMainConversationId = activeId;
  snapshot.jobs = [];
  snapshot.approvals = [];
  snapshot.creations = [];
  return snapshot;
}

function job(overrides: Partial<MainJob> = {}): MainJob {
  return {
    id: 'job-a',
    kind: 'brief',
    status: 'completed',
    title: '季度复盘',
    mainSessionId: 'main-a',
    createdAt: UI_NOW,
    updatedAt: UI_NOW,
    ...overrides,
  };
}

function chatAccess() {
  const binding = {
    eventSource: { getSnapshot: () => ({ entries: [], hasMore: false }), subscribe: () => () => {} },
    session: {
      getSnapshot: () => ({ running: false, loadingOlder: false, openState: 'ready', lastAgentError: null }),
      subscribe: () => () => {},
      loadOlder: vi.fn().mockResolvedValue(undefined),
    },
  };
  return { retainSession: vi.fn(() => ({ ready: Promise.resolve(binding), release: vi.fn() })) };
}

function renderPage(snapshot: StudioData, runAction: any, chat = chatAccess()) {
  function PageHarness() {
    const [current, setCurrent] = React.useState(snapshot);
    const dispatch = React.useCallback(async (type: string, payload?: Record<string, unknown>, successMessage?: string) => {
      const response = await runAction(type, payload, successMessage);
      if (response?.snapshot) setCurrent(response.snapshot);
      return response;
    }, []);
    return <C.CreatePage snapshot={current} runAction={dispatch} onOpenSession={vi.fn()} mainChat={chat} />;
  }
  render(<PageHarness />);
  return { chat };
}

function openConversationDrawer() {
  fireEvent.click(screen.getByRole('button', { name: '主 Bot 对话列表' }));
  return screen.getByRole('dialog', { name: '主 Bot 对话' });
}

describe('CreatePage · main Bot conversation lifecycle UI', () => {
  it('shows the conversation drawer empty state when no conversation exists yet', () => {
    renderPage(snapshotWith([], null), vi.fn(async () => ({ snapshot: snapshotWith([], null), result: {} })));
    const drawer = openConversationDrawer();
    expect(within(drawer).getByText('进行中')).toBeTruthy();
    expect(within(drawer).getByText('还没有主 Bot 对话')).toBeTruthy();
    expect(within(drawer).getByText('点「新对话」，或在输入框发送第一条消息开始。')).toBeTruthy();
    expect(within(drawer).getByRole('button', { name: '新对话' })).toBeTruthy();
  });

  it('offers 新对话 in the header and clears unsent input when a blank conversation is opened', async () => {
    const a = conversation({ id: 'a', title: '旧的任务对话', sessionId: 'main-a' });
    const b = conversation({ id: 'b', title: '新对话', sessionId: '', titleEdited: false });
    const snapshot = snapshotWith([a], 'a');
    const next = snapshotWith([b, a], 'b');
    const runAction = vi.fn(async (type: string) => (
      type === 'main.conversation.create'
        ? { snapshot: next, result: { conversationId: 'b', created: true } }
        : { snapshot, result: {} }
    ));
    renderPage(snapshot, runAction);

    const input = screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: '这段文字不应出现在新对话' } });
    expect(input.value).toBe('这段文字不应出现在新对话');

    fireEvent.click(screen.getByRole('button', { name: /^新对话$/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.create', {}, '已开启新对话。'));
    await waitFor(() => expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe(''));
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).placeholder).toContain('给主 Bot 发消息');
    expect(screen.getByTitle('当前对话：新对话')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '在 DSH 中打开' })).toBeNull();
  });

  it('switches conversations from the conversation drawer and rebinds the retained main session', async () => {
    const a = conversation({ id: 'a', title: '季度复盘', sessionId: 'main-a' });
    const b = conversation({ id: 'b', title: '竞品观察', sessionId: 'main-b' });
    const snapshot = snapshotWith([a, b], 'a');
    const next = snapshotWith([a, b], 'b');
    const runAction = vi.fn(async (type: string) => (
      type === 'main.conversation.select' ? { snapshot: next, result: { conversationId: 'b' } } : { snapshot, result: {} }
    ));
    const { chat } = renderPage(snapshot, runAction);
    await waitFor(() => expect(chat.retainSession).toHaveBeenCalledWith('main-a'));

    const drawer = openConversationDrawer();
    expect(within(drawer).getByText('进行中 2')).toBeTruthy();
    expect(within(drawer).getByText('季度复盘')).toBeTruthy();
    expect(within(drawer).getByText('竞品观察')).toBeTruthy();
    fireEvent.click(within(drawer).getByRole('button', { name: /^竞品观察/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.select', { conversationId: 'b' }, undefined));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '主 Bot 对话' })).toBeNull());
    await waitFor(() => expect(chat.retainSession).toHaveBeenCalledWith('main-b'));
    expect(screen.getByTitle('当前对话：竞品观察')).toBeTruthy();
  });

  it('renames a conversation inline and keeps save disabled for a blank title', async () => {
    const a = conversation({ id: 'a', title: '季度复盘', sessionId: 'main-a' });
    const snapshot = snapshotWith([a], 'a');
    const renamed = snapshotWith([{ ...a, title: '年度内容计划', titleEdited: true }], 'a');
    const runAction = vi.fn(async (type: string) => (
      type === 'main.conversation.rename'
        ? { snapshot: renamed, result: { conversationId: 'a', title: '年度内容计划' } }
        : { snapshot, result: {} }
    ));
    renderPage(snapshot, runAction);
    const drawer = openConversationDrawer();
    fireEvent.click(within(drawer).getByRole('button', { name: '重命名对话：季度复盘' }));
    const titleInput = within(drawer).getByRole('textbox', { name: '对话标题' }) as HTMLInputElement;
    expect(titleInput.value).toBe('季度复盘');
    fireEvent.change(titleInput, { target: { value: '   ' } });
    expect((within(drawer).getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(titleInput, { target: { value: '年度内容计划' } });
    fireEvent.click(within(drawer).getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.rename', {
      conversationId: 'a',
      title: '年度内容计划',
    }, '已重命名对话。'));
    expect(await within(drawer).findByText('年度内容计划')).toBeTruthy();
    expect(screen.getByTitle('当前对话：年度内容计划')).toBeTruthy();
  });

  it('disables archiving for a conversation with active work and explains why', () => {
    const a = conversation({ id: 'a', title: '进行中的季度复盘', sessionId: 'main-a' });
    const snapshot = snapshotWith([a], 'a');
    snapshot.jobs = [job({ status: 'running' })];
    renderPage(snapshot, vi.fn(async () => ({ snapshot, result: {} })));
    const drawer = openConversationDrawer();
    const archive = within(drawer).getByRole('button', { name: '归档对话：进行中的季度复盘' }) as HTMLButtonElement;
    expect(archive.disabled).toBe(true);
    expect(archive.getAttribute('title')).toContain('进行中的任务或待确认事项');
  });

  it('archives an idle conversation, shows archived rows, restores them, and confirms only history-free deletion', async () => {
    const a = conversation({ id: 'a', title: '已完成的对话', sessionId: 'main-a' });
    const b = conversation({ id: 'b', title: '当前空闲对话', sessionId: 'main-b' });
    const c = conversation({ id: 'c', title: '待删除的空对话', sessionId: '', archivedAt: UI_NOW });
    let state = snapshotWith([a, b, c], 'b');
    state.jobs = [job({ status: 'completed', mainSessionId: 'main-a' })];
    const runAction = vi.fn(async (type: string, payload: Record<string, unknown> = {}) => {
      if (type === 'main.conversation.archive') {
        state = snapshotWith([
          { ...a, archivedAt: UI_NOW },
          b,
          c,
        ], 'b');
        state.jobs = [job({ status: 'completed', mainSessionId: 'main-a' })];
        return { snapshot: state, result: { conversationId: payload.conversationId, activeConversationId: 'b' } };
      }
      if (type === 'main.conversation.restore') {
        state = snapshotWith([a, b, c], 'b');
        state.jobs = [job({ status: 'completed', mainSessionId: 'main-a' })];
        return { snapshot: state, result: { conversationId: 'a' } };
      }
      if (type === 'main.conversation.delete') {
        state = snapshotWith([a, b], 'b');
        state.jobs = [job({ status: 'completed', mainSessionId: 'main-a' })];
        return { snapshot: state, result: { conversationId: payload.conversationId, deleted: true } };
      }
      return { snapshot: state, result: {} };
    });
    renderPage(state, runAction);
    let drawer = openConversationDrawer();
    fireEvent.click(within(drawer).getByRole('button', { name: '归档对话：已完成的对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.archive', { conversationId: 'a' }, '已归档；可在「已归档」里恢复。'));
    await waitFor(() => expect(within(drawer).queryByText('已完成的对话')).toBeNull());

    fireEvent.click(within(drawer).getByRole('button', { name: /^已归档/ }));
    expect(await within(drawer).findByText('已完成的对话')).toBeTruthy();
    expect((within(drawer).getByRole('button', { name: '删除对话：已完成的对话' }) as HTMLButtonElement).disabled).toBe(true);
    expect((within(drawer).getByRole('button', { name: '删除对话：待删除的空对话' }) as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(within(drawer).getByRole('button', { name: '恢复对话：已完成的对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.restore', { conversationId: 'a' }, '已恢复到进行中的对话。'));
    expect(await within(drawer).findByText('已完成的对话')).toBeTruthy();

    fireEvent.click(within(drawer).getByRole('button', { name: /^已归档/ }));
    fireEvent.click(await within(drawer).findByRole('button', { name: '删除对话：待删除的空对话' }));
    const confirm = screen.getByRole('dialog', { name: '删除这段对话？' });
    expect(within(confirm).getByText(/DSH 原生会话不会被删除/)).toBeTruthy();
    fireEvent.click(within(confirm).getByRole('button', { name: '删除对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.delete', { conversationId: 'c' }, '已删除空对话记录。'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '删除这段对话？' })).toBeNull());
    drawer = screen.getByRole('dialog', { name: '主 Bot 对话' });
    expect(within(drawer).queryByText('待删除的空对话')).toBeNull();
    expect(within(drawer).getByText('没有已归档的对话')).toBeTruthy();
  });

  it('keeps drawer state stable on failed conversation actions and covers blank-title and current-row guards', async () => {
    const a = conversation({ id: 'a', title: '当前任务', sessionId: 'main-a' });
    const b = conversation({ id: 'b', title: '竞品观察', sessionId: 'main-b' });
    const c = conversation({ id: 'c', title: '已归档草稿', sessionId: '', archivedAt: UI_NOW });
    const runAction = vi.fn(async (..._args: unknown[]) => null);
    renderPage(snapshotWith([a, b, c], 'a'), runAction);
    const drawer = openConversationDrawer();

    fireEvent.click(within(drawer).getByRole('button', { name: /^新对话$/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.create', {}, '已开启新对话。'));
    await waitFor(() => expect((within(drawer).getByRole('button', { name: /^新对话$/ }) as HTMLButtonElement).disabled).toBe(false));

    fireEvent.click(within(drawer).getByRole('button', { name: /^竞品观察/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.select', { conversationId: 'b' }, undefined));
    await waitFor(() => expect((within(drawer).getByRole('button', { name: /^竞品观察/ }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByRole('dialog', { name: '主 Bot 对话' })).toBeTruthy();

    fireEvent.click(within(drawer).getByRole('button', { name: '重命名对话：当前任务' }));
    const input = within(drawer).getByRole('textbox', { name: '对话标题' }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '未保存的标题' } });
    fireEvent.click(within(drawer).getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.rename', {
      conversationId: 'a',
      title: '未保存的标题',
    }, '已重命名对话。'));
    await waitFor(() => expect((within(drawer).getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(false));
    const renameCalls = runAction.mock.calls.filter(([type]) => type === 'main.conversation.rename').length;
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.submit(input.closest('form') as HTMLFormElement);
    expect(runAction.mock.calls.filter(([type]) => type === 'main.conversation.rename')).toHaveLength(renameCalls);
    fireEvent.click(within(drawer).getByRole('button', { name: '取消' }));

    fireEvent.click(within(drawer).getByRole('button', { name: '归档对话：当前任务' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.archive', { conversationId: 'a' }, '已归档；可在「已归档」里恢复。'));
    await waitFor(() => expect((within(drawer).getByRole('button', { name: '归档对话：当前任务' }) as HTMLButtonElement).disabled).toBe(false));

    fireEvent.click(within(drawer).getByRole('button', { name: /^已归档/ }));
    fireEvent.click(await within(drawer).findByRole('button', { name: '恢复对话：已归档草稿' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.restore', { conversationId: 'c' }, '已恢复到进行中的对话。'));
    await waitFor(() => expect((within(drawer).getByRole('button', { name: '恢复对话：已归档草稿' }) as HTMLButtonElement).disabled).toBe(false));
    expect(within(drawer).getByText('已归档草稿')).toBeTruthy();

    fireEvent.click(within(drawer).getByRole('button', { name: '删除对话：已归档草稿' }));
    const confirm = screen.getByRole('dialog', { name: '删除这段对话？' });
    fireEvent.click(within(confirm).getByRole('button', { name: '删除对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.conversation.delete', { conversationId: 'c' }, '已删除空对话记录。'));
    expect(screen.getByRole('dialog', { name: '删除这段对话？' })).toBeTruthy();
    fireEvent.click(within(confirm).getByRole('button', { name: '取消' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '删除这段对话？' })).toBeNull());

    fireEvent.click(within(drawer).getByRole('button', { name: /^进行中/ }));
    fireEvent.click(within(drawer).getByTitle('当前对话'));
    expect(screen.queryByRole('dialog', { name: '主 Bot 对话' })).toBeNull();
  });
});
