// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { uiSnapshot, UI_NOW, setUiMainConversation } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

const roleOptions = [
  { label: '大模型研究', description: '适合研究型内容。' },
  { label: '云原生技术', description: '适合工程实践。' },
];
const channelOptions = [
  { label: '小红书图文', description: '图文笔记。' },
  { label: 'X thread', description: '英文短线程。' },
];

function makePending(questions: any[], options: any = {}) {
  let card = { channel: 'waterfall', closed: false, ...(options.card ?? {}) };
  const listeners = new Set<() => void>();
  return {
    kind: options.kind ?? 'question',
    key: options.key ?? 'question:main-session:call-1',
    questions,
    snapshot: () => card,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    answer: vi.fn(options.answer ?? (async () => undefined)),
    setCard(patch: any) {
      card = { ...card, ...patch };
      for (const listener of [...listeners]) listener();
    },
  };
}

function makeStore(pending: any = null) {
  let current = new Map();
  if (pending) current.set('main-session', pending);
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set(next: any) {
      current = new Map();
      if (next) current.set('main-session', next);
      for (const listener of [...listeners]) listener();
    },
  };
}

function askSnapshot() {
  const snapshot = uiSnapshot();
  setUiMainConversation(snapshot, {
    sessionId: 'main-session', agentPreset: 'main', model: null,
    createdAt: UI_NOW, updatedAt: UI_NOW,
  });
  return snapshot;
}

function renderAsk(pending: any, store: any = makeStore(pending), snapshot = askSnapshot()) {
  const view = render(
    <C.CreatePage
      snapshot={snapshot}
      runAction={vi.fn()}
      onOpenSession={vi.fn()}
      dshClient={{ uiSession: { pendingInteractions: store } }}
    />,
  );
  return { view, store, snapshot };
}

describe('CreatePage ask_user_question dialog', () => {
  it('shows the pending question for the main Bot and submits one Bot plus multiple platforms', async () => {
    const pending = makePending([
      { id: 'role', header: '选 Bot', question: '这次由哪个 Bot 负责？', options: roleOptions },
      { id: 'channels', header: '选平台', question: '这份内容准备发到哪里？', multiSelect: true, options: channelOptions },
    ]);
    renderAsk(pending);
    const dialog = await screen.findByRole('dialog', { name: '主 Bot 想确认一下' });
    expect(within(dialog).getByText('选 Bot')).toBeTruthy();
    expect(within(dialog).getByText('这次由哪个 Bot 负责？')).toBeTruthy();
    expect(within(dialog).getByText('可多选')).toBeTruthy();
    const submit = within(dialog).getByRole('button', { name: '提交选择' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    expect(within(dialog).getByRole('group', { name: '这份内容准备发到哪里？' }).className).toContain('cs-askOptions');

    fireEvent.click(within(dialog).getByRole('radio', { name: '大模型研究' }));
    expect(within(dialog).getByRole('radio', { name: '大模型研究' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(within(dialog).getByRole('checkbox', { name: 'X thread' }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: '小红书图文' }));
    expect(within(dialog).getByRole('checkbox', { name: 'X thread' }).getAttribute('aria-checked')).toBe('true');
    expect(submit.disabled).toBe(false);

    fireEvent.click(submit);
    await waitFor(() => expect(pending.answer).toHaveBeenCalledWith({
      answers: [
        { id: 'role', selected: ['大模型研究'] },
        { id: 'channels', selected: ['X thread', '小红书图文'] },
      ],
    }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '主 Bot 想确认一下' })).toBeNull());
  });

  it('lets a custom answer override single select and supplement multi select, including option-less questions', async () => {
    const pending = makePending([
      { id: 'role', question: '这次由哪个 Bot 负责？', options: roleOptions },
      { id: 'channels', question: '发给哪些平台？', multiSelect: true, options: channelOptions },
      { id: 'note', question: '还有什么要补充？' },
    ]);
    renderAsk(pending);
    const dialog = await screen.findByRole('dialog', { name: '主 Bot 想确认一下' });
    fireEvent.click(within(dialog).getByRole('radio', { name: '大模型研究' }));
    fireEvent.change(within(dialog).getByLabelText('这次由哪个 Bot 负责？ 的其他回答'), { target: { value: '  云原生技术  ' } });
    expect(within(dialog).getByRole('radio', { name: '大模型研究' }).getAttribute('aria-checked')).toBe('false');
    fireEvent.click(within(dialog).getByRole('checkbox', { name: '小红书图文' }));
    fireEvent.change(within(dialog).getByLabelText('发给哪些平台？ 的其他回答'), { target: { value: 'V2EX' } });
    fireEvent.change(within(dialog).getByLabelText('还有什么要补充？ 的其他回答'), { target: { value: '优先讲取舍。' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '提交选择' }));
    await waitFor(() => expect(pending.answer).toHaveBeenCalledWith({
      answers: [
        { id: 'role', selected: [], custom: '云原生技术' },
        { id: 'channels', selected: ['小红书图文'], custom: 'V2EX' },
        { id: 'note', selected: [], custom: '优先讲取舍。' },
      ],
    }));
  });

  it('toggles multi-select choices back off', async () => {
    const pending = makePending([
      { id: 'channels', question: '发给哪些平台？', multiSelect: true, options: channelOptions },
    ]);
    renderAsk(pending);
    const dialog = await screen.findByRole('dialog', { name: '主 Bot 想确认一下' });
    const option = within(dialog).getByRole('checkbox', { name: 'X thread' });
    fireEvent.click(option);
    expect(option.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(option);
    expect(option.getAttribute('aria-checked')).toBe('false');
    expect((within(dialog).getByRole('button', { name: '提交选择' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('skips through the footer button and through closing the dialog, and accepts RPC answers', async () => {
    const questions = [
      { id: 'role', header: '选 Bot', question: '这次由哪个 Bot 负责？', options: roleOptions },
      { id: 'note', question: '还有什么要补充？' },
    ];
    const skipped = makePending(questions);
    const first = renderAsk(skipped);
    let dialog = await screen.findByRole('dialog', { name: '主 Bot 想确认一下' });
    fireEvent.click(within(dialog).getByRole('button', { name: '跳过' }));
    await waitFor(() => expect(skipped.answer).toHaveBeenCalledWith({
      answers: [{ id: 'role', selected: [] }, { id: 'note', selected: [] }],
    }));
    first.view.unmount();

    const viaClose = makePending(questions, { card: { channel: 'rpc' } });
    renderAsk(viaClose);
    dialog = await screen.findByRole('dialog', { name: '主 Bot 想确认一下' });
    fireEvent.click(within(dialog).getByRole('button', { name: '关闭' }));
    await waitFor(() => expect(viaClose.answer).toHaveBeenCalledWith({
      answers: [{ id: 'role', selected: [] }, { id: 'note', selected: [] }],
    }));
  });

  it('waits for the answer channel, surfaces a failed answer and allows retrying', async () => {
    const pending = makePending([
      { id: 'role', header: '选 Bot', question: '这次由哪个 Bot 负责？', options: roleOptions },
    ], {
      card: { channel: 'none' },
      answer: vi.fn()
        .mockRejectedValueOnce(new Error('暂时无法送达'))
        .mockResolvedValueOnce(undefined),
    });
    renderAsk(pending);
    const dialog = await screen.findByRole('dialog', { name: '主 Bot 想确认一下' });
    expect(within(dialog).getByText('主 Bot 的提问正在连接，请稍候…')).toBeTruthy();
    expect((within(dialog).getByRole('button', { name: '提交选择' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(within(dialog).getByRole('button', { name: '跳过' }));
    expect(pending.answer).not.toHaveBeenCalled();
    expect(await within(dialog).findByText('主 Bot 的提问正在连接，请稍后再试。')).toBeTruthy();

    act(() => { pending.setCard({ channel: 'waterfall' }); });
    fireEvent.click(within(dialog).getByRole('radio', { name: '大模型研究' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '提交选择' }));
    expect(await within(dialog).findByText('暂时无法送达')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: '提交选择' })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: '提交选择' }));
    await waitFor(() => expect(pending.answer).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '主 Bot 想确认一下' })).toBeNull());
  });

  it('ignores non-question pending interactions, follows store updates and hides closed cards', async () => {
    const plan = makePending([{ id: 'plan', question: '查看方案？', options: [{ label: '批准' }] }], { kind: 'plan-review', key: 'plan-1' });
    const { store } = renderAsk(plan);
    expect(screen.queryByRole('dialog', { name: '主 Bot 想确认一下' })).toBeNull();

    const question = makePending([
      { id: 'role', question: '这次由哪个 Bot 负责？', options: roleOptions },
    ], { key: 'question-2' });
    act(() => { store.set(question); });
    expect(await screen.findByRole('dialog', { name: '主 Bot 想确认一下' })).toBeTruthy();
    act(() => { question.setCard({ closed: true }); });
    expect(screen.queryByRole('dialog', { name: '主 Bot 想确认一下' })).toBeNull();
  });

  it('does not show a stale pending question for another session or without a session id', () => {
    const pending = makePending([{ id: 'role', question: '这次由哪个 Bot 负责？', options: roleOptions }]);
    const otherSession = new Map([['another-session', pending]]);
    const store = { getSnapshot: () => otherSession, subscribe: () => () => {} };
    const { view } = renderAsk(pending, store);
    expect(screen.queryByRole('dialog', { name: '主 Bot 想确认一下' })).toBeNull();
    view.unmount();

    cleanup();
    const snapshot = askSnapshot();
    snapshot.mainConversations = [];
    snapshot.activeMainConversationId = null;
    renderAsk(pending, makeStore(pending), snapshot);
    expect(screen.queryByRole('dialog', { name: '主 Bot 想确认一下' })).toBeNull();
  });
});
