// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { buildMainComposerMessage, mainChatMessages } from '../src/client/main-chat';
import type { StudioData } from '../src/shared/types';
import { uiSnapshot, UI_NOW, setUiMainConversation } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

function mainSnapshot(): StudioData {
  const snapshot = uiSnapshot();
  setUiMainConversation(snapshot, {
    sessionId: 'main-session', agentPreset: 'main', model: null,
    createdAt: UI_NOW, updatedAt: UI_NOW,
  });
  return snapshot;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function userEvent(text: string, extra: Record<string, unknown> = {}) {
  return {
    type: 'event',
    event: {
      type: 'user/message', seq: 1, time: 1,
      data: { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text }], ...extra },
    },
  };
}

function assistantEvent(text: string, content: unknown[] = [{ type: 'text', text }], seq = 2) {
  return {
    type: 'event',
    event: {
      type: 'assistant/message', seq, time: seq,
      data: { turn: 1, step: 1, message: { role: 'assistant', content } },
    },
  };
}

function chatBinding(entries: any[] = [], options: { hasMore?: boolean } = {}) {
  let eventWindow = { entries, hasMore: Boolean(options.hasMore) };
  const eventListeners = new Set<() => void>();
  const sessionListeners = new Set<() => void>();
  let session = { running: false, loadingOlder: false, openState: 'ready', lastAgentError: null as string | null };
  const loadOlder = vi.fn().mockResolvedValue(undefined);
  const binding = {
    eventSource: {
      getSnapshot: () => eventWindow,
      subscribe: (listener: () => void) => {
        eventListeners.add(listener);
        return () => eventListeners.delete(listener);
      },
    },
    session: {
      getSnapshot: () => session,
      subscribe: (listener: () => void) => {
        sessionListeners.add(listener);
        return () => sessionListeners.delete(listener);
      },
      loadOlder,
    },
  };
  return {
    binding,
    loadOlder,
    pushEntry(entry: any) {
      eventWindow = { ...eventWindow, entries: [...eventWindow.entries, entry] };
      for (const listener of [...eventListeners]) listener();
    },
    setSession(patch: Partial<typeof session>) {
      session = { ...session, ...patch };
      for (const listener of [...sessionListeners]) listener();
    },
  };
}

function renderChat(chat: any, snapshot = mainSnapshot(), runAction = vi.fn(async () => ({ snapshot, result: {} }))) {
  const onOpenSession = vi.fn().mockResolvedValue(true);
  const view = render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={onOpenSession} mainChat={chat} />);
  return { view, runAction, onOpenSession };
}

describe('main-chat projection', () => {
  it('keeps visible user and assistant text while hiding internal prompts, notices, tool-only turns and other sources', () => {
    const image = { attachmentId: 'sha256:img', mediaType: 'image/png', bytes: 20, width: 2, height: 2, name: '参考图.png' };
    const file = { attachmentId: 'sha256:file', name: '资料.txt', bytes: 12 };
    const entries: any[] = [
      { type: 'transient', event: { type: 'assistant/live-chunk', seq: 1, time: 0, data: { chunk: { delta: '流式中' } } } },
      userEvent('[雕龙阁主 Bot 启动] 内部启动指令'),
      userEvent('[雕龙阁任务事件] 工作会话完成'),
      userEvent('<memos_context>长期记忆</memos_context>', { source: { kind: 'memory' } }),
      { type: 'event', event: { type: 'system/message', seq: 3, time: 1, data: { content: [{ type: 'text', text: '系统消息' }] } } },
      {
        type: 'event',
        event: {
          type: 'user/message', seq: 4, time: 1,
          data: {
            role: 'user', source: { kind: 'creator-studio' },
            content: [
              { type: 'text', text: '  请参考这些材料  ' },
              { type: 'image', attachment: image },
              { type: 'file', attachment: file },
            ],
          },
        },
      },
      assistantEvent('', [{ type: 'reasoning', text: '思考中' }, { type: 'tool-call', id: 't1', name: 'snapshot', arguments: '{}' }]),
      { type: 'event', event: { type: 'assistant/message', seq: 6, time: 2, data: { message: { content: [{ type: 'text', text: '  我来安排。\n' }] } } } },
    ];
    expect(mainChatMessages(entries)).toEqual([
      { key: 'user-4', role: 'user', text: '请参考这些材料', attachments: [{ name: '参考图.png', kind: 'image' }, { name: '资料.txt', kind: 'file' }] },
      { key: 'assistant-6', role: 'assistant', text: '我来安排。', attachments: [] },
    ]);
    expect(mainChatMessages([])).toEqual([]);
    expect(mainChatMessages([null, 42, [], { type: 'event', event: null }, { type: 'event', event: [] }])).toEqual([]);
    expect(mainChatMessages([
      {
        type: 'event',
        event: {
          type: 'user/message',
          data: {
            role: 'user',
            content: [
              { type: 'text', text: '没有序号的消息' },
              { type: 'image', attachment: {} },
              { type: 'file', attachment: { name: '   ' } },
            ],
          },
        },
      },
      { type: 'event', event: { type: 'user/message', data: { source: { kind: 'user' }, content: '不是数组' } } },
    ])).toEqual([
      { key: 'user-0', role: 'user', text: '没有序号的消息', attachments: [{ name: '图片', kind: 'image' }, { name: '附件', kind: 'file' }] },
    ]);
  });

  it('adds optional Bot and platform choices only when the user made them', () => {
    expect(buildMainComposerMessage('  原始消息  ')).toBe('原始消息');
    expect(buildMainComposerMessage('原始消息', { roleName: '  大模型研究  ' })).toBe('【本次指定】Bot：大模型研究\n\n原始消息');
    expect(buildMainComposerMessage('原始消息', { channelNames: ['小红书图文', 'X thread'] }))
      .toBe('【本次指定】平台：小红书图文、X thread\n\n原始消息');
    expect(buildMainComposerMessage('原始消息', { roleName: '云原生技术', channelNames: ['   ', 'X thread'] }))
      .toBe('【本次指定】Bot：云原生技术；平台：X thread\n\n原始消息');
    expect(buildMainComposerMessage('原始消息', { roleName: '  ', channelNames: [] })).toBe('原始消息');
  });
});

describe('CreatePage retained main Bot conversation', () => {
  it('waits for the retained session, renders messages, loads older history, follows running and error updates', async () => {
    const ready = deferred<any>();
    const chat = chatBinding([], { hasMore: true });
    const reference = { ready: ready.promise, release: vi.fn() };
    const retainSession = vi.fn(() => reference);
    const { view } = renderChat({ retainSession });
    expect(screen.getByText('正在读取对话…')).toBeTruthy();
    await waitFor(() => expect(retainSession).toHaveBeenCalledWith('main-session'));

    ready.resolve(chat.binding);
    expect(screen.queryByText('说说你想创作什么')).toBeNull();
    expect(await screen.findByRole('button', { name: '加载更早消息' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }));
    expect(chat.loadOlder).toHaveBeenCalledTimes(1);

    chat.pushEntry(userEvent('请写一篇上下文工程文章'));
    expect(await screen.findByText('请写一篇上下文工程文章')).toBeTruthy();
    chat.pushEntry({
      type: 'event',
      event: {
        type: 'user/message', seq: 3, time: 3,
        data: {
          role: 'user', source: { kind: 'user' },
          content: [
            { type: 'text', text: '带附件的消息' },
            { type: 'file', attachment: { attachmentId: 'sha256:file', name: '资料.txt', bytes: 12 } },
          ],
        },
      },
    });
    expect(await screen.findByText('带附件的消息')).toBeTruthy();
    expect(screen.getByText('资料.txt')).toBeTruthy();
    chat.pushEntry(assistantEvent('好的，我来安排。'));
    expect(await screen.findByText('好的，我来安排。')).toBeTruthy();

    chat.setSession({ running: true });
    expect(await screen.findByText('主 Bot 正在处理…')).toBeTruthy();
    chat.setSession({ running: false, lastAgentError: '上一次执行没有完成。' });
    expect(await screen.findByText('上一次执行没有完成。')).toBeTruthy();

    view.unmount();
    expect(reference.release).toHaveBeenCalledTimes(1);
  });

  it('shows a synchronous retain error, retries, and releases each reference', async () => {
    const chat = chatBinding();
    const release = vi.fn();
    const retainSession = vi.fn()
      .mockImplementationOnce(() => { throw new Error('同步读取失败'); })
      .mockReturnValue({ ready: Promise.resolve(chat.binding), release });
    renderChat({ retainSession });
    expect(await screen.findByText('同步读取失败')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重新读取' }));
    await waitFor(() => expect(retainSession).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('textbox', { name: '给主 Bot 发消息' })).toBeTruthy();
    expect(screen.queryByRole('log')).toBeNull();
    expect(release).not.toHaveBeenCalled();

    cleanup();
    const rejected = chatBinding();
    const releaseRejected = vi.fn();
    const retainRejected = vi.fn(() => ({ ready: Promise.reject(new Error('异步读取失败')), release: releaseRejected }));
    const rejectedView = renderChat({ retainSession: retainRejected }).view;
    expect(await screen.findByText('异步读取失败')).toBeTruthy();
    rejectedView.unmount();
    expect(releaseRejected).toHaveBeenCalledTimes(1);
  });

  it('keeps the empty conversation compact and the start composer prominent until messages arrive', async () => {
    const chat = chatBinding();
    renderChat({ retainSession: () => ({ ready: Promise.resolve(chat.binding), release: vi.fn() }) });
    await waitFor(() => expect((screen.getByRole('textbox', { name: '给主 Bot 发消息' }) as HTMLTextAreaElement).disabled).toBe(false));
    // A blank conversation has no log or decorative copy: the composer is the only stage content.
    expect(screen.queryByRole('log')).toBeNull();
    expect(screen.queryByText('说说你想创作什么')).toBeNull();
    const input = screen.getByRole('textbox', { name: '给主 Bot 发消息' });
    expect(input.getAttribute('rows')).toBe('5');
    expect(screen.getByRole('form', { name: '主 Bot 消息输入' }).className).toContain('cs-chatComposer--start');

    chat.pushEntry(userEvent('做一篇小红书图文'));
    expect(await screen.findByText('做一篇小红书图文')).toBeTruthy();
    expect(screen.getByRole('log', { name: '主 Bot 消息' })).toBeTruthy();
    expect(input.getAttribute('rows')).toBe('2');
    expect(screen.getByRole('form', { name: '主 Bot 消息输入' }).className).not.toContain('cs-chatComposer--start');
  });

  it('labels roles and keeps consecutive Bot replies in separate message cards', async () => {
    const chat = chatBinding();
    renderChat({ retainSession: () => ({ ready: Promise.resolve(chat.binding), release: vi.fn() }) });
    await waitFor(() => expect(screen.getByLabelText('给主 Bot 发消息')).toBeTruthy());
    chat.pushEntry(userEvent('先写一篇上下文工程文章'));
    chat.pushEntry(assistantEvent('第一条回复：先确认方向。', undefined, 2));
    chat.pushEntry(assistantEvent('第二条回复：任务书已经准备好。', undefined, 3));

    const user = await screen.findByRole('article', { name: '你的消息' });
    expect(within(user).getByText('你')).toBeTruthy();
    expect(within(user).queryByText('主 Bot')).toBeNull();
    const replies = screen.getAllByRole('article', { name: '主 Bot 的回复' });
    expect(replies).toHaveLength(2);
    for (const reply of replies) {
      expect(reply.className).toContain('cs-chatMsg--assistant');
      expect(within(reply).getByText('主 Bot')).toBeTruthy();
      expect(reply.querySelector('.cs-chatAvatar')).toBeTruthy();
      expect(reply.querySelector('.cs-chatBubble')).toBeTruthy();
    }
    expect(within(replies[0]).getByText('第一条回复：先确认方向。')).toBeTruthy();
    expect(within(replies[1]).getByText('第二条回复：任务书已经准备好。')).toBeTruthy();
    expect(within(replies[1]).queryByText('第一条回复：先确认方向。')).toBeNull();
  });

  it('shows an unavailable-session notice only when a main session exists and no client bridge is present', async () => {
    const snapshot = mainSnapshot();
    const runAction = vi.fn(async () => ({ snapshot, result: {} }));
    render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);
    expect(await screen.findByText('暂时无法读取对话；发送仍会进入同一个主 Bot 会话。')).toBeTruthy();
    expect(screen.queryByText('说说你想创作什么')).toBeNull();

    cleanup();
    const noSession = uiSnapshot();
    const retainSession = vi.fn();
    renderChat({ retainSession }, noSession);
    expect(screen.getByRole('textbox', { name: '给主 Bot 发消息' })).toBeTruthy();
    expect(retainSession).not.toHaveBeenCalled();
  });

  it('renders rich assistant Markdown safely instead of exposing raw markup', async () => {
    const chat = chatBinding();
    renderChat({ retainSession: () => ({ ready: Promise.resolve(chat.binding), release: vi.fn() }) });
    await waitFor(() => expect(screen.getByLabelText('给主 Bot 发消息')).toBeTruthy());
    chat.pushEntry(assistantEvent([
      '## 方案',
      '',
      '**重点** 和 [文档](https://example.com/docs)',
      '',
      '| 指标 | 数值 |',
      '| :--- | ---: |',
      '| 速度 | 快 |',
      '',
      '```ts',
      'const n = 1;',
      '```',
      '',
      '[坏链接](javascript:alert(1))',
    ].join('\n')));
    expect(await screen.findByRole('heading', { level: 3, name: '方案' })).toBeTruthy();
    expect(screen.getByText('重点')).toBeTruthy();
    expect(screen.getByRole('link', { name: '文档' }).getAttribute('href')).toBe('https://example.com/docs');
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByLabelText('ts 代码块').textContent).toContain('const n = 1;');
    expect(screen.queryByText('**重点**')).toBeNull();
    expect(screen.queryByRole('link', { name: '坏链接' })).toBeNull();
  });

  it('lets the user open the native session and dismiss a late session update after unmount', async () => {
    const ready = deferred<any>();
    const chat = chatBinding();
    const reference = { ready: ready.promise, release: vi.fn() };
    const { view, onOpenSession } = renderChat({ retainSession: () => reference });
    fireEvent.click(screen.getByRole('button', { name: '在 DSH 中打开' }));
    await waitFor(() => expect(onOpenSession).toHaveBeenCalledWith('main-session'));
    const eventSnapshot = chat.binding.eventSource.getSnapshot();
    expect(eventSnapshot.entries).toEqual([]);
    view.unmount();
    ready.resolve(chat.binding);
    await new Promise(resolve => setTimeout(resolve, 0));
  });

  it('handles asynchronous session lookup, refusing a late reference after unmount and surfacing rejection', async () => {
    const pending = deferred<any>();
    const release = vi.fn();
    const retainSession = vi.fn()
      .mockReturnValueOnce(pending.promise)
      .mockImplementationOnce(async () => { throw new Error('会话列表暂不可用'); });
    const { view } = renderChat({ retainSession });
    await waitFor(() => expect(retainSession).toHaveBeenCalledWith('main-session'));
    view.unmount();
    pending.resolve({ ready: Promise.resolve(chatBinding().binding), release });
    await waitFor(() => expect(release).toHaveBeenCalledTimes(1));

    cleanup();
    renderChat({ retainSession });
    expect(await screen.findByText('会话列表暂不可用')).toBeTruthy();
  });
});
