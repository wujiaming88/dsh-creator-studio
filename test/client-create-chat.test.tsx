// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, createEvent, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { MAX_ATTACHMENT_BYTES, MEMOS_VIEWER_URL } from '../src/shared/constants';
import type { CreationAttachment, CreationRecord, StudioData } from '../src/shared/types';
import { UI_NOW, addCreation, setUiConversation, uiBrief, uiSnapshot } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function userEvent(text: string, seq = 1, content?: any[]) {
  return {
    type: 'event',
    event: {
      type: 'user/message', seq, time: seq,
      data: { role: 'user', source: { kind: 'user' }, content: content ?? [{ type: 'text', text }] },
    },
  };
}

function assistantEvent(text: string, seq = 2, content?: any[]) {
  return {
    type: 'event',
    event: {
      type: 'assistant/message', seq, time: seq,
      data: { turn: 1, step: 1, message: { role: 'assistant', content: content ?? [{ type: 'text', text }] } },
    },
  };
}

function chatBinding(initial: { entries?: any[]; running?: boolean; hasMore?: boolean; loadingOlder?: boolean; lastAgentError?: string | null } = {}) {
  let eventWindow = { entries: initial.entries ?? [], hasMore: initial.hasMore ?? false };
  const eventListeners = new Set<() => void>();
  const sessionListeners = new Set<() => void>();
  let session = {
    running: Boolean(initial.running),
    loadingOlder: Boolean(initial.loadingOlder),
    openState: 'ready',
    lastAgentError: initial.lastAgentError ?? null,
  };
  const binding = {
    eventSource: {
      getSnapshot: () => eventWindow,
      subscribe: (listener: () => void) => { eventListeners.add(listener); return () => eventListeners.delete(listener); },
    },
    session: {
      getSnapshot: () => session,
      subscribe: (listener: () => void) => { sessionListeners.add(listener); return () => sessionListeners.delete(listener); },
      loadOlder: vi.fn().mockResolvedValue(undefined),
    },
  };
  return {
    binding,
    pushEntry(entry: any) {
      eventWindow = { ...eventWindow, entries: [...eventWindow.entries, entry] };
      for (const listener of [...eventListeners]) listener();
    },
    pushOlder(entry: any, hasMore = true) {
      eventWindow = { entries: [entry, ...eventWindow.entries], hasMore };
      for (const listener of [...eventListeners]) listener();
    },
    setSession(patch: Partial<typeof session>) {
      session = { ...session, ...patch };
      for (const listener of [...sessionListeners]) listener();
    },
  };
}

function chatAccess(chat = chatBinding()) {
  return { retainSession: vi.fn(() => ({ ready: Promise.resolve(chat.binding), release: vi.fn() })) };
}

function renderPage(snapshot: StudioData, options: { chatAccess?: any; dshClient?: any; refreshSnapshot?: any; onOpenSession?: any; runAction?: any; busy?: boolean; uploadAttachment?: any } = {}) {
  const runAction = options.runAction ?? vi.fn(async () => ({ snapshot, result: {} }));
  const onOpenSession = options.onOpenSession ?? vi.fn().mockResolvedValue(true);
  const refreshSnapshot = options.refreshSnapshot ?? vi.fn(async () => undefined);
  const view = render(
    <C.CreatePage
      snapshot={snapshot}
      runAction={runAction}
      onOpenSession={onOpenSession}
      {...(options.chatAccess !== undefined ? { chatAccess: options.chatAccess } : {})}
      {...(options.dshClient !== undefined ? { dshClient: options.dshClient } : {})}
      refreshSnapshot={refreshSnapshot}
      busy={options.busy ?? false}
      {...(options.uploadAttachment !== undefined ? { uploadAttachment: options.uploadAttachment } : {})}
    />,
  );
  return { view, runAction, onOpenSession, refreshSnapshot };
}

function activeSnapshot(overrides: Record<string, unknown> = {}, creation?: Partial<CreationRecord>) {
  const snapshot = uiSnapshot();
  setUiConversation(snapshot, {
    botId: 'role-llm-research', sessionId: '', agentPreset: null, ...overrides,
  });
  if (creation) addCreation(snapshot, { conversationId: 'conversation-1', ...creation });
  snapshot.artifacts = snapshot.artifacts ?? {};
  return snapshot;
}

function openDeliverables(card: HTMLElement) {
  const toggle = within(card).getByRole('button', { name: /^交付文件/ });
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  return toggle;
}

function openTaskDrawer() {
  const entry = screen.getByRole('button', { name: /^任务与交付/ });
  expect(entry.getAttribute('aria-haspopup')).toBe('dialog');
  fireEvent.click(entry);
  return screen.getByRole('dialog', { name: '任务与交付' });
}

function fileAttachment(overrides: Partial<CreationAttachment> = {}): CreationAttachment {
  return {
    id: 'att-file', kind: 'file', name: '资料.txt', mediaType: 'text/plain', uploadBytes: 1536,
    createdAt: UI_NOW, conversationId: 'conversation-1',
    file: { attachmentId: 'sha256:file', name: '资料.txt', bytes: 1536 }, ...overrides,
  };
}

function imageAttachment(overrides: Partial<CreationAttachment> = {}): CreationAttachment {
  return {
    id: 'att-image', kind: 'image', name: '参考图.png', mediaType: 'image/png', uploadBytes: 512,
    createdAt: UI_NOW, conversationId: 'conversation-1',
    image: { attachmentId: 'sha256:image', mediaType: 'image/png', bytes: 512, width: 800, height: 600 }, ...overrides,
  };
}

describe('direct chat page — empty state and Bot picker', () => {
  it('uses the task title, a readable URL fallback, or a manual conversation title as the page heading', () => {
    const urlSnapshot = activeSnapshot({ title: 'https://www.x.com/itsKhalidFahad/status/2034450000000' });
    const first = renderPage(urlSnapshot);
    expect(first.view.getByRole('heading', { level: 1, name: '链接 · x.com' })).toBeTruthy();
    first.view.unmount();

    const emptyTitle = renderPage(activeSnapshot({ title: '   ' }));
    expect(emptyTitle.view.getByRole('heading', { level: 1, name: '新对话' })).toBeTruthy();
    emptyTitle.view.unmount();

    const invalidUrl = renderPage(activeSnapshot({ title: 'http://' }));
    expect(invalidUrl.view.getByRole('heading', { level: 1, name: '链接对话' })).toBeTruthy();
    invalidUrl.view.unmount();

    const edited = renderPage(activeSnapshot(
      { title: '手改的对话', titleEdited: true },
      { brief: uiBrief({ title: '原任务书标题' }) },
    ));
    expect(edited.view.getByRole('heading', { level: 1, name: '手改的对话' })).toBeTruthy();
    openTaskDrawer();
    expect(edited.view.getByText('原任务书标题', { selector: '.cs-taskTitle' })).toBeTruthy();
    edited.view.unmount();
  });

  it('requires a Bot before sending, clears the prompt on input, and persists picker changes through the Host', async () => {
    const snapshot = uiSnapshot();
    const { runAction } = renderPage(snapshot);
    expect(screen.getByRole('heading', { name: '创作' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '选择一位 Bot，开始这次创作' })).toBeTruthy();
    expect(screen.queryByText('请先选择 Bot，再开始对话。')).toBeNull();
    const picker = screen.getByLabelText('选择 Bot') as HTMLSelectElement;
    expect(picker.value).toBe('');
    expect(picker.className).toContain('cs-botSelect--missing');
    expect(screen.getByLabelText('当前 Bot 上下文')).toBeTruthy();
    expect(screen.getByText('创作').closest('.cs-createPage')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '在 DSH 中打开' })).toBeNull();
    expect(screen.queryByRole('log')).toBeNull();
    expect(screen.getByRole('button', { name: '选择 大模型研究' })).toBeTruthy();
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).placeholder).toContain('选择 Bot 后');

    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '  先写一个想法  ' } });
    expect(screen.getByText('请先选择 Bot，再开始对话。')).toBeTruthy();
    expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    expect(await screen.findByText('请先选择 Bot 再发送消息。')).toBeTruthy();
    expect(runAction).not.toHaveBeenCalled();
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe('  先写一个想法  ');

    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '重新输入' } });
    expect(screen.queryByText('请先选择 Bot 再发送消息。')).toBeNull();
    // A disabled or missing picker change cannot send a chat request.
    fireEvent.change(picker, { target: { value: 'role-llm-research' } });
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.bot.set', { botId: 'role-llm-research' }));
    expect(runAction).toHaveBeenCalledTimes(1);

    fireEvent.change(picker, { target: { value: '' } });
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.bot.set', { botId: null }));
    expect(screen.getByRole('button', { name: '新对话' })).toBeTruthy();
  });

  it('offers every Bot in the empty state and selects one from a card', async () => {
    const snapshot = uiSnapshot();
    const { runAction } = renderPage(snapshot);
    expect(screen.getAllByRole('button', { name: /^选择 / })).toHaveLength(snapshot.roles.length);
    fireEvent.click(screen.getByRole('button', { name: '选择 大模型研究' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.bot.set', { botId: 'role-llm-research' }));
    expect(runAction).toHaveBeenCalledTimes(1);
  });

  it('shows the selected Bot summary and lets the user return to Bot choices', async () => {
    const snapshot = activeSnapshot({ sessionId: '' });
    const { view, runAction } = renderPage(snapshot);
    expect(screen.getByRole('heading', { name: '和 大模型研究 一起创作' })).toBeTruthy();
    expect(screen.getByText('追踪大模型能力、训练与推理、评测与安全，把论文和发布讲成可读的判断。')).toBeTruthy();
    const hero = view.container.querySelector('.cs-startHero') as HTMLElement;
    expect(hero).toBeTruthy();
    expect(hero.querySelector('.cs-startHeroEyebrow')).toBeNull();
    expect(hero.querySelector('.cs-startHeroHint')).toBeNull();
    expect(within(hero).getByText('Bot 会先和你确认任务书，再开始执行。').closest('.cs-startHeroNote')).toBeTruthy();
    const change = within(hero).getByRole('button', { name: '更换 Bot' });
    expect(change.closest('.cs-startHeroHead')).toBeTruthy();
    expect(change.className).toContain('cs-btn--subtle');
    expect(screen.queryByRole('button', { name: '选择 大模型研究' })).toBeNull();
    fireEvent.click(change);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.bot.set', { botId: null }));
  });

  it('shows a clear empty state when no Bots are available', () => {
    const snapshot = uiSnapshot();
    snapshot.roles = [];
    renderPage(snapshot);
    expect(screen.getByText('还没有可用的 Bot')).toBeTruthy();
    expect(screen.getByText('请先到 Bot 页面创建一个 Bot，再回来开始创作。')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^选择 / })).toBeNull();
  });

  it('disables Bot choices while the page is busy', () => {
    renderPage(uiSnapshot(), { busy: true });
    expect((screen.getByRole('button', { name: '选择 大模型研究' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('does not show the start hero when an existing session has no messages yet', () => {
    const snapshot = activeSnapshot({ sessionId: 'main-session' });
    renderPage(snapshot);
    expect(screen.queryByRole('heading', { name: '和 大模型研究 一起创作' })).toBeNull();
  });

  it('creates and manages conversations from the top bar and drawer without inventing a Bot', async () => {
    const snapshot = uiSnapshot();
    const { runAction } = renderPage(snapshot);
    fireEvent.click(screen.getByRole('button', { name: '新对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.create', {}));

    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    const dialog = screen.getByRole('dialog', { name: '对话' });
    expect(within(dialog).getByText('还没有对话')).toBeTruthy();
    expect(within(dialog).getByText('点「新对话」，在输入框选择 Bot 并发起第一条消息。')).toBeTruthy();
    expect(within(dialog).getByRole('link', { name: 'MemOS Viewer' }).getAttribute('href')).toBe(MEMOS_VIEWER_URL);
    fireEvent.click(within(dialog).getByRole('button', { name: '已归档' }));
    expect(within(dialog).getByText('没有已归档的对话')).toBeTruthy();
    expect(within(dialog).getByText('归档的对话会出现在这里，可恢复或删除。')).toBeTruthy();

    runAction.mockClear();
    fireEvent.click(within(dialog).getByRole('button', { name: '新对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.create', {}));
    // A successful create closes the drawer and clears the composer.
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '对话' })).toBeNull());
  });

  it('sends the chosen Bot and pending attachment ids, trims the text, and preserves the draft on a failed action', async () => {
    const snapshot = activeSnapshot({ sessionId: '' });
    snapshot.pendingAttachments = [fileAttachment()];
    const runAction = vi.fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ snapshot, result: { conversationId: 'conversation-1', sessionId: 's1', creationId: 'c1' } });
    renderPage(snapshot, { runAction });
    const input = screen.getByLabelText('给 Bot 发消息');
    fireEvent.change(input, { target: { value: '  把附件写清楚  ' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.chat', {
      text: '把附件写清楚', attachmentIds: ['att-file'], botId: 'role-llm-research',
    }));
    await waitFor(() => expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(false));
    expect((input as HTMLTextAreaElement).value).toBe('  把附件写清楚  ');
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect((input as HTMLTextAreaElement).value).toBe(''));
    expect(screen.queryByText('资料.txt')).toBeTruthy();
  });

  it('sends on Enter, preserves Shift+Enter and IME input, and ignores incomplete submits', async () => {
    const snapshot = activeSnapshot();
    const { runAction } = renderPage(snapshot);
    const input = screen.getByLabelText('给 Bot 发消息');
    fireEvent.submit(input.closest('form')!);
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: '按回车发送' } });
    runAction.mockResolvedValue({ snapshot, result: {} });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(runAction.mock.calls[0][0]).toBe('conversation.chat');
  });

  it('clears message and attachments through the Host and keeps them when clearing fails', async () => {
    const snapshot = activeSnapshot();
    snapshot.pendingAttachments = [imageAttachment()];
    const runAction = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ snapshot, result: { cleared: true } });
    renderPage(snapshot, { runAction });
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '临时文字' } });
    fireEvent.click(screen.getByRole('button', { name: '清空输入' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('attachment.clear', {}));
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe('临时文字');
    expect(screen.getByText('参考图.png')).toBeTruthy();
    expect(screen.getByText('800×600 · 512 B')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '清空输入' }));
    await waitFor(() => expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe(''));
  });

  it('uploads files, supports clipboard files and items, removes an attachment and reports hard limits', async () => {
    const snapshot = activeSnapshot();
    snapshot.pendingAttachments = [fileAttachment({ id: 'existing', name: '已有.txt' })];
    const runAction = vi.fn(async (type: string) => ({ snapshot, result: type === 'attachment.add' ? { attachmentId: 'new' } : {} }));
    const { view } = renderPage(snapshot, { runAction });
    const fileInput = screen.getByLabelText('上传图片或文件') as HTMLInputElement;
    fireEvent.click(screen.getByRole('button', { name: '添加附件' }));
    const pasted = new File([new Uint8Array([137, 80, 78, 71])], '粘贴图.png', { type: 'image/png' });
    const unnamed = new File([new Uint8Array([1, 2])], '', { type: 'image/jpeg' });
    const blob = new File([new Uint8Array([1, 2, 3])], '', { type: '' });
    fireEvent.change(fileInput, { target: { files: [pasted, unnamed, blob] } });
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('attachment.add', expect.objectContaining({
      name: '粘贴图.png', mediaType: 'image/png', data: expect.any(String),
    })));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('attachment.add', expect.objectContaining({
      name: '粘贴图片-2.jpg', mediaType: 'image/jpeg',
    })));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('attachment.add', expect.objectContaining({
      name: '粘贴附件-3', mediaType: 'application/octet-stream',
    })));

    runAction.mockClear();
    const input = screen.getByLabelText('给 Bot 发消息');
    const plainPaste = createEvent.paste(input, { clipboardData: { files: [], items: [] } });
    fireEvent(input, plainPaste);
    expect(runAction).not.toHaveBeenCalled();
    runAction.mockClear();
    const directPaste = createEvent.paste(input, { clipboardData: { files: [pasted], items: [] } });
    fireEvent(input, directPaste);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('attachment.add', expect.objectContaining({ name: '粘贴图.png' })));
    runAction.mockClear();
    fireEvent.paste(input);
    expect(runAction).not.toHaveBeenCalled();
    const itemPaste = createEvent.paste(input, {
      clipboardData: { files: [], items: [{ kind: 'file', getAsFile: () => pasted }] },
    });
    fireEvent(input, itemPaste);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('attachment.add', expect.objectContaining({ name: '粘贴图.png' })));

    const removeButtons = screen.getAllByRole('button', { name: /^移除附件/ });
    fireEvent.click(removeButtons[0]);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('attachment.remove', { attachmentId: 'existing' }));

    // A file larger than the single-upload limit is rejected locally and an Asset-bridge failure is surfaced.
    runAction.mockClear();
    const huge = new File([new Uint8Array(1)], '过大.bin', { type: 'application/octet-stream' });
    Object.defineProperty(huge, 'size', { value: MAX_ATTACHMENT_BYTES + 1 });
    fireEvent.change(fileInput, { target: { files: [huge] } });
    expect(await screen.findByText(/超过单个 200\.0 MB 上限/)).toBeTruthy();
    expect(runAction).not.toHaveBeenCalled();

    runAction.mockRejectedValueOnce(new Error('附件上传失败'));
    const upload = new File([new Uint8Array([1])], '失败.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [upload] } });
    expect(await screen.findByText('附件上传失败')).toBeTruthy();
    view.unmount();
  });

  it('streams uploads first and submits attachment.add with uploadId instead of base64 data', async () => {
    const snapshot = activeSnapshot();
    const runAction = vi.fn(async () => ({ snapshot, result: { attachmentId: 'streamed' } }));
    const uploadAttachment = vi.fn(async () => ({ uploadId: 'upload-' + 'a'.repeat(36), bytes: 3 }));
    renderPage(snapshot, { runAction, uploadAttachment });
    const file = new File(['abc'], '流式资料.txt', { type: 'text/plain' });
    fireEvent.change(screen.getByLabelText('上传图片或文件'), { target: { files: [file] } });
    await waitFor(() => expect(uploadAttachment).toHaveBeenCalledWith(file, { name: '流式资料.txt', mediaType: 'text/plain' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('attachment.add', {
      name: '流式资料.txt', mediaType: 'text/plain', uploadId: 'upload-' + 'a'.repeat(36),
    }));
    const payload = (runAction.mock.calls[0] as any[])[1];
    expect(payload).not.toHaveProperty('data');

    uploadAttachment.mockResolvedValueOnce({ uploadId: 42, bytes: 3 } as any);
    runAction.mockClear();
    fireEvent.change(screen.getByLabelText('上传图片或文件'), { target: { files: [new File(['x'], '坏.txt', { type: 'text/plain' })] } });
    expect(await screen.findByText('附件上传失败，请重试。')).toBeTruthy();
    expect(runAction).not.toHaveBeenCalled();

    uploadAttachment.mockRejectedValueOnce(new Error('网络中断，上传失败'));
    fireEvent.change(screen.getByLabelText('上传图片或文件'), { target: { files: [new File(['y'], '断.txt', { type: 'text/plain' })] } });
    expect(await screen.findByText('网络中断，上传失败')).toBeTruthy();
    expect(runAction).not.toHaveBeenCalled();
  });

  it('caps the tray at eight files client-side and handles an empty selected list', async () => {
    const snapshot = activeSnapshot();
    snapshot.pendingAttachments = Array.from({ length: 8 }, (_, index) => fileAttachment({
      id: `att-${index}`, name: `文件-${index}.txt`, uploadBytes: 10240 + index,
    }));
    const runAction = vi.fn(async () => ({ snapshot, result: {} }));
    const { view } = renderPage(snapshot, { runAction });
    const picker = screen.getByLabelText('选择 Bot') as HTMLSelectElement;
    expect(picker.disabled).toBe(false);
    expect((screen.getByRole('button', { name: '添加附件' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('上传图片或文件'), { target: { files: [] } });
    expect(runAction).not.toHaveBeenCalled();
    const extra = new File([new Uint8Array([1])], '第九个.txt', { type: 'text/plain' });
    fireEvent.change(screen.getByLabelText('上传图片或文件'), { target: { files: [extra] } });
    expect(await screen.findByText('每次对话最多添加 8 个附件。')).toBeTruthy();
    expect(runAction).not.toHaveBeenCalled();
    view.unmount();
    const second = activeSnapshot();
    const secondAction = vi.fn().mockResolvedValueOnce(null);
    renderPage(second, { runAction: secondAction });
    const fileInput = screen.getByLabelText('上传图片或文件');
    fireEvent.change(fileInput, { target: { files: [new File([new Uint8Array([1])], '第一条.txt', { type: 'text/plain' })] } });
    await waitFor(() => expect(secondAction).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((screen.getByRole('button', { name: '添加附件' }) as HTMLButtonElement).disabled).toBe(false));
  });
});

describe('direct chat page — retained DSH conversation', () => {
  it('renders messages, attachments and running state, loads older messages, and opens the native session', async () => {
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1' });
    const chat = chatBinding({
      entries: [
        userEvent('请帮我写一篇文章', 1, [
          { type: 'text', text: '请帮我写一篇文章' },
          { type: 'image', attachment: { name: '参考图.png' } },
          { type: 'file', attachment: { name: '资料.pdf' } },
        ]),
        assistantEvent('好的，我先梳理一下。', 2),
      ],
      hasMore: true,
      loadingOlder: true,
    });
    const access = chatAccess(chat);
    const { onOpenSession } = renderPage(snapshot, { chatAccess: access });
    expect(await screen.findByText('好的，我先梳理一下。')).toBeTruthy();
    expect(screen.getByLabelText('大模型研究 的回复')).toBeTruthy();
    expect(screen.getByText('请帮我写一篇文章')).toBeTruthy();
    expect(screen.getByLabelText('消息中的附件')).toBeTruthy();
    expect(screen.getByText('参考图.png')).toBeTruthy();
    expect(screen.getByText('资料.pdf')).toBeTruthy();
    expect(access.retainSession).toHaveBeenCalledWith('bot-session-1');
    expect(screen.getByRole('button', { name: '加载中…' })).toBeTruthy();
    chat.setSession({ loadingOlder: false, running: true });
    await waitFor(() => expect(screen.getByRole('button', { name: '加载更早消息' })).toBeTruthy());
    expect(screen.getByText('正在处理…')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }));
    expect(chat.binding.session.loadOlder).toHaveBeenCalledTimes(1);
    chat.pushOlder(userEvent('更早的消息', 0), false);
    expect(await screen.findByText('更早的消息')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '在 DSH 中打开' }));
    await waitFor(() => expect(onOpenSession).toHaveBeenCalledWith('bot-session-1'));
    chat.setSession({ running: false, lastAgentError: '上一轮 Agent 出错' });
    expect(await screen.findByText('上一轮 Agent 出错')).toBeTruthy();
  });

  it('renders assistant image attachments as safe previews and keeps metadata-only images as chips', async () => {
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1' });
    const chat = chatBinding({
      entries: [
        userEvent('看看这张图', 1),
        assistantEvent('图在这里', 2, [
          { type: 'text', text: '图在这里' },
          { type: 'image', attachment: { name: '结果.png' }, url: 'https://example.com/result.png' },
          { type: 'image', attachment: { name: '仅元数据.png' } },
        ]),
      ],
    });
    renderPage(snapshot, { chatAccess: chatAccess(chat) });
    expect(await screen.findByText('图在这里')).toBeTruthy();
    const link = screen.getByRole('link', { name: '查看图片 结果.png' });
    expect(link.getAttribute('href')).toBe('https://example.com/result.png');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    const image = within(link).getByRole('img', { name: '结果.png' });
    expect(image.getAttribute('src')).toBe('https://example.com/result.png');
    expect(image.getAttribute('loading')).toBe('lazy');
    expect(image.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(screen.getByText('仅元数据.png')).toBeTruthy();
  });

  it('shows an independent identity and spacing for every consecutive assistant reply and no visual user author', async () => {
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1' });
    const chat = chatBinding({
      entries: [
        userEvent('先说结论', 1),
        assistantEvent('第一段回复', 2),
        assistantEvent('第二段回复', 3),
        userEvent('继续', 4),
      ],
    });
    renderPage(snapshot, { chatAccess: chatAccess(chat) });
    await screen.findByText('第二段回复');
    const log = screen.getByRole('log');
    expect(within(log).getAllByText('大模型研究')).toHaveLength(2);
    expect(within(log).queryByText('你')).toBeNull();
    const replies = within(log).getAllByRole('article', { name: '大模型研究 的回复' });
    expect(replies).toHaveLength(2);
    expect(replies.every(reply => !reply.classList.contains('cs-chatMsg--continued'))).toBe(true);
    expect(replies.every(reply => reply.querySelector('.cs-chatMeta')?.textContent?.includes('大模型研究'))).toBe(true);
    expect(replies.map(reply => reply.querySelectorAll('.cs-chatAvatar')).map(nodes => nodes.length)).toEqual([1, 1]);
  });

  it('shows loading, unavailable, error and retry states for the retained conversation', async () => {
    let resolveReady!: (value: any) => void;
    const release = vi.fn();
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1' });
    const pendingAccess = { retainSession: vi.fn(() => ({ ready: new Promise(resolve => { resolveReady = resolve; }), release })) };
    const first = renderPage(snapshot, { chatAccess: pendingAccess });
    expect(await screen.findByText('正在读取对话…')).toBeTruthy();
    // The shared loading state disappears once the binding resolves.
    const chat = chatBinding({ entries: [assistantEvent('加载出来了')] });
    resolveReady(chat.binding);
    expect(await screen.findByText('加载出来了')).toBeTruthy();
    first.view.unmount();
    expect(release).toHaveBeenCalledTimes(1);

    cleanup();
    renderPage(snapshot, { chatAccess: {} });
    expect(screen.getByText('暂时无法读取对话；发送仍会进入同一个 Bot 会话。')).toBeTruthy();
    cleanup();

    let fail = true;
    const retryingAccess = {
      retainSession: vi.fn(() => {
        if (fail) throw new Error('读取通道不可用');
        return { ready: Promise.resolve(chatBinding({ entries: [assistantEvent('重试成功')] }).binding), release: vi.fn() };
      }),
    };
    renderPage(snapshot, { chatAccess: retryingAccess });
    expect(await screen.findByText('读取通道不可用')).toBeTruthy();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: '重新读取' }));
    expect(await screen.findByText('重试成功')).toBeTruthy();
    expect(retryingAccess.retainSession).toHaveBeenCalledTimes(2);
  });

  it('reports malformed conversation bindings and non-Error read failures', async () => {
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1' });
    const malformedAccess = { retainSession: vi.fn(() => ({ ready: Promise.resolve({}), release: vi.fn() })) };
    const first = renderPage(snapshot, { chatAccess: malformedAccess });
    expect(await screen.findByText('DSH 会话返回了无法识别的对话数据。')).toBeTruthy();
    first.view.unmount();

    const other = renderPage(snapshot, {
      chatAccess: { retainSession: vi.fn(() => Promise.reject('字符串错误')) },
    });
    expect(await screen.findByText('读取 Bot 对话失败。')).toBeTruthy();
    other.view.unmount();
  });

  it('refreshes the snapshot after the chat settles and does not loop on a snapshot rerender', async () => {
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1' });
    const chat = chatBinding();
    const access = chatAccess(chat);
    const refreshSnapshot = vi.fn(async () => undefined);
    const { view } = renderPage(snapshot, { chatAccess: access, refreshSnapshot });
    await waitFor(() => expect(refreshSnapshot).toHaveBeenCalledTimes(1), { timeout: 1500 });
    view.rerender(
      <C.CreatePage
        snapshot={{ ...snapshot }}
        runAction={vi.fn(async () => ({ snapshot, result: {} }))}
        onOpenSession={vi.fn()}
        chatAccess={access}
        refreshSnapshot={refreshSnapshot}
      />,
    );
    await new Promise(resolve => setTimeout(resolve, 430));
    expect(refreshSnapshot).toHaveBeenCalledTimes(1);
    chat.pushEntry(userEvent('新的消息', 1));
    await waitFor(() => expect(refreshSnapshot).toHaveBeenCalledTimes(2), { timeout: 1500 });
  });
});

describe('direct chat page — task books and deliverables', () => {
  it('keeps the task strip out of the main chat and opens it from the header task entry', async () => {
    const snapshot = activeSnapshot({ sessionId: '' }, {
      idea: '交付任务',
      brief: uiBrief({ title: '交付任务' }),
      executedAt: UI_NOW,
      completedAt: UI_NOW,
    });
    snapshot.artifacts = {
      creation_1: [
        { path: '笔记定稿.md', name: '笔记定稿.md', kind: 'markdown', mediaType: 'text/markdown', bytes: 1536, source: 'declared' },
      ],
    };
    renderPage(snapshot);
    expect(screen.queryByRole('region', { name: '当前任务与交付' })).toBeNull();
    expect(screen.queryByRole('article', { name: '任务：交付任务' })).toBeNull();
    const entry = screen.getByRole('button', { name: '任务与交付，已完成，1 个交付文件' });
    expect(entry.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(entry);
    expect(entry.getAttribute('aria-expanded')).toBe('true');
    const drawer = screen.getByRole('dialog', { name: '任务与交付' });
    expect(within(drawer).getByRole('region', { name: '当前任务与交付' })).toBeTruthy();
    expect(within(drawer).getByRole('article', { name: '任务：交付任务' })).toBeTruthy();
    fireEvent.click(within(drawer).getByRole('button', { name: '关闭' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '任务与交付' })).toBeNull());
    expect(entry.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('region', { name: '当前任务与交付' })).toBeNull();
  });

  it('does not show the task entry before a task exists for the active conversation', () => {
    renderPage(activeSnapshot());
    expect(screen.queryByRole('button', { name: /^任务与交付/ })).toBeNull();
    expect(screen.queryByRole('region', { name: '当前任务与交付' })).toBeNull();
  });

  it('shows one pending task for the active conversation, previews it, edits and confirms in place', async () => {
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1' }, {
      idea: '原始想法：讲清楚上下文取舍。',
      brief: uiBrief({ title: '上下文工程任务书', content: '# 任务书\n\n三条取舍。' }),
      attachments: [imageAttachment(), fileAttachment()],
    });
    const runAction = vi.fn(async () => ({ snapshot, result: { creationId: 'creation_1' } }));
    const { view } = renderPage(snapshot, { runAction, chatAccess: chatAccess() });
    expect(screen.getByRole('heading', { name: '上下文工程任务书' })).toBeTruthy();
    const taskDrawer = openTaskDrawer();
    const card = await screen.findByRole('article', { name: '任务：上下文工程任务书' });
    expect(taskDrawer.querySelector('.cs-taskTitle')?.textContent).toBe('上下文工程任务书');
    expect(taskDrawer.querySelector('.cs-drawerFoot')).toBeNull();
    expect(within(card).getByText('待确认')).toBeTruthy();
    expect(within(card).queryByText('大模型研究')).toBeNull();
    expect(within(card).getByRole('button', { name: '审阅并开始' })).toBeTruthy();
    expect(within(card).getByRole('button', { name: '预览任务书：上下文工程任务书' })).toBeTruthy();
    expect(screen.getByRole('region', { name: '当前任务与交付' })).toBeTruthy();
    expect(screen.getByText('当前任务', { selector: '.cs-taskPanelTitle' })).toBeTruthy();
    expect(document.querySelector('.cs-mainChat')?.contains(card) ?? false).toBe(false);

    fireEvent.click(within(card).getByRole('button', { name: '预览任务书：上下文工程任务书' }));
    let dialog = screen.getByRole('dialog', { name: '上下文工程任务书' });
    expect(within(dialog).getByText('上下文工程任务书')).toBeTruthy();
    expect(within(dialog).getByText('任务书 · 大模型研究')).toBeTruthy();
    expect(within(dialog).getByText('三条取舍。')).toBeTruthy();
    expect(within(dialog).getByText(/^\d+ 字$/)).toBeTruthy();
    fireEvent.click(within(dialog).getAllByRole('button', { name: '关闭' })[0]);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '上下文工程任务书' })).toBeNull());

    fireEvent.click(within(card).getByRole('button', { name: '审阅并开始' }));
    dialog = await screen.findByRole('dialog', { name: '审阅任务书' });
    expect(within(dialog).getByText('大模型研究 · 确认后会在当前对话开始执行')).toBeTruthy();
    expect(within(dialog).getByText('原始想法：讲清楚上下文取舍。')).toBeTruthy();
    expect(within(dialog).getByLabelText('本次附件').textContent).toContain('参考图.png');
    expect(within(dialog).getByLabelText('本次附件').textContent).toContain('资料.txt');
    const titleInput = within(dialog).getByLabelText('任务书标题') as HTMLInputElement;
    const contentInput = within(dialog).getByLabelText('任务书正文') as HTMLTextAreaElement;
    expect(titleInput.value).toBe('上下文工程任务书');
    fireEvent.change(titleInput, { target: { value: '  ' } });
    expect((within(dialog).getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(titleInput, { target: { value: '确认后的标题' } });
    fireEvent.change(contentInput, { target: { value: '' } });
    expect((within(dialog).getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(contentInput, { target: { value: '确认后的正文' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '开始创作' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.execute', {
      creationId: 'creation_1', title: '确认后的标题', content: '确认后的正文',
    }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '审阅任务书' })).toBeNull());

    // Cancel from the confirmation dialog and from the brief preview both close without writing.
    fireEvent.click(within(card).getByRole('button', { name: '审阅并开始' }));
    dialog = await screen.findByRole('dialog', { name: '审阅任务书' });
    fireEvent.click(within(dialog).getByRole('button', { name: '取消' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '审阅任务书' })).toBeNull());
    fireEvent.click(within(card).getByRole('button', { name: '预览任务书：上下文工程任务书' }));
    dialog = screen.getByRole('dialog', { name: '上下文工程任务书' });
    fireEvent.click(within(dialog).getByRole('button', { name: '去确认任务书' }));
    dialog = await screen.findByRole('dialog', { name: '审阅任务书' });
    expect(within(dialog).getByLabelText('任务书标题')).toBeTruthy();
    fireEvent.click(within(dialog).getAllByRole('button', { name: '关闭' })[0]);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '审阅任务书' })).toBeNull());
    view.unmount();
  });

  it('does not close the confirmation dialog when execute is declined and shows busy locks', async () => {
    const snapshot = activeSnapshot({ sessionId: '' }, { brief: uiBrief({ title: '待确认' }) });
    let resolveAction!: (value: any) => void;
    const runAction = vi.fn(() => new Promise(resolve => { resolveAction = resolve; }));
    renderPage(snapshot, { runAction });
    openTaskDrawer();
    const card = screen.getByRole('article', { name: '任务：待确认' });
    fireEvent.click(within(card).getByRole('button', { name: '审阅并开始' }));
    const dialog = await screen.findByRole('dialog', { name: '审阅任务书' });
    fireEvent.click(within(dialog).getByRole('button', { name: '开始创作' }));
    expect(await within(dialog).findByRole('button', { name: '正在开始…' })).toBeTruthy();
    expect((within(dialog).getByLabelText('任务书标题') as HTMLInputElement).disabled).toBe(true);
    expect((within(dialog).getByRole('button', { name: '取消' }) as HTMLButtonElement).disabled).toBe(true);
    resolveAction(null);
    await waitFor(() => expect(within(dialog).getByRole('button', { name: '开始创作' })).toBeTruthy());
    expect(screen.getByRole('dialog', { name: '审阅任务书' })).toBeTruthy();
  });

  it('renders completed artifacts with image previews, document previews, downloads and the discovered notice', async () => {
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1' }, {
      brief: uiBrief({ title: '交付任务', content: '# 任务书' }),
      executedAt: UI_NOW,
      completedAt: UI_NOW,
    });
    const creationId = 'creation_1';
    snapshot.artifacts = {
      [creationId]: [
        { path: 'images/封面 01.png', name: '封面 01.png', kind: 'image', mediaType: 'image/png', bytes: 512, source: 'discovered' },
        { path: '笔记定稿.md', name: '笔记定稿.md', kind: 'markdown', mediaType: 'text/markdown', bytes: 1536, source: 'declared' },
        { path: 'exports/data.csv', name: 'data.csv', kind: 'text', mediaType: 'text/csv', bytes: 10240, source: 'declared' },
        { path: 'report.pdf', name: 'report.pdf', kind: 'other', mediaType: 'application/pdf', bytes: 2 * 1024 * 1024, source: 'declared' },
      ],
    };
    renderPage(snapshot, { chatAccess: chatAccess() });
    openTaskDrawer();
    const card = await screen.findByRole('article', { name: '任务：交付任务' });
    expect(within(card).getByText('已完成')).toBeTruthy();
    expect(within(card).queryByRole('button', { name: '审阅并开始' })).toBeNull();
    expect(within(card).getByText('交付文件')).toBeTruthy();
    expect(within(card).getByText('4', { selector: '.cs-deliverablesCount' })).toBeTruthy();
    openDeliverables(card);
    expect(card.classList.contains('cs-taskCard--deliverablesOpen')).toBe(true);
    expect(within(card).getByRole('button', { name: '预览图片 封面 01.png' })).toBeTruthy();
    expect(within(card).getByRole('link', { name: '下载图片 封面 01.png' }).getAttribute('download')).toBe('封面 01.png');
    expect(within(card).getByRole('link', { name: '下载 笔记定稿.md' })).toBeTruthy();
    expect(within(card).getByRole('button', { name: '预览 笔记定稿.md' })).toBeTruthy();
    expect(within(card).getByRole('button', { name: '预览 data.csv' })).toBeTruthy();
    expect(within(card).queryByRole('button', { name: '预览 report.pdf' })).toBeNull();
    expect(within(card).getByRole('link', { name: '下载 report.pdf' })).toBeTruthy();
    expect(within(card).getByText('笔记定稿.md · 1.5 KB')).toBeTruthy();
    expect(within(card).getByText('report.pdf · 2.0 MB')).toBeTruthy();
    expect(within(card).getByRole('img', { name: '从对话目录整理的交付文件' })).toBeTruthy();

    fireEvent.click(within(card).getByRole('button', { name: '预览图片 封面 01.png' }));
    const dialog = await screen.findByRole('dialog', { name: '封面 01.png' });
    expect(within(dialog).getByText(/交付任务 · images\/封面 01.png · 512 B/)).toBeTruthy();
    const image = within(dialog).getByRole('img', { name: '封面 01.png' });
    fireEvent.load(image);
    expect(within(dialog).queryByText('正在加载图片…')).toBeNull();
    expect(within(dialog).getByRole('link', { name: '下载文件' }).getAttribute('download')).toBe('封面 01.png');
    fireEvent.click(within(dialog).getAllByRole('button', { name: '关闭' })[0]);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '封面 01.png' })).toBeNull());
  });

  it('renders the in-progress stage and the two completed-without-files states', async () => {
    const running = activeSnapshot({ sessionId: '' }, { brief: uiBrief({ title: '执行中' }), executedAt: UI_NOW });
    const first = renderPage(running);
    openTaskDrawer();
    const card = first.view.getByRole('article', { name: '任务：执行中' });
    expect(within(card).getByText('执行中', { selector: '.cs-badge' })).toBeTruthy();
    expect(within(card).getByRole('button', { name: '预览任务书：执行中' })).toBeTruthy();
    expect(within(card).queryByRole('button', { name: '审阅并开始' })).toBeNull();
    expect(within(card).queryByText('交付文件')).toBeNull();
    first.view.unmount();

    const noArtifacts = activeSnapshot({ sessionId: '' }, {
      idea: '一个想法', executedAt: UI_NOW, completedAt: UI_NOW, brief: { title: '', content: '正文', submittedAt: UI_NOW },
    });
    delete noArtifacts.artifacts;
    const second = renderPage(noArtifacts);
    openTaskDrawer();
    const secondCard = second.view.getByRole('article', { name: '任务：一个想法' });
    expect(within(secondCard).getByText('已完成')).toBeTruthy();
    expect(within(secondCard).getByText('交付文件清单暂时不可用；可在 DSH 中打开原始会话查看。')).toBeTruthy();
    second.view.unmount();

    const emptyArtifacts = activeSnapshot({ sessionId: '' }, { idea: '没有文件', executedAt: UI_NOW, completedAt: UI_NOW });
    emptyArtifacts.artifacts = { creation_1: [] };
    const third = renderPage(emptyArtifacts);
    openTaskDrawer();
    expect(third.view.getByText('这次任务没有登记可预览或下载的交付文件。')).toBeTruthy();
    third.view.unmount();

    const untitled = activeSnapshot({ sessionId: '' }, {
      idea: '  没有任务书标题的想法，但足够长足够长足够长足够长足够长足够长足够长足够长足够长  ',
      brief: { title: '   ', content: '任务书正文', submittedAt: UI_NOW },
    });
    renderPage(untitled);
    openTaskDrawer();
    expect(screen.getByRole('article', { name: /^任务：没有任务书标题的想法/ })).toBeTruthy();
  });

  it('shows archived and active conversations with safe archive titles and unchanged Bot locks', async () => {
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1', title: '正在回复' });
    const runningChat = chatBinding({ running: true });
    snapshot.conversations = [
      ...snapshot.conversations,
      {
        id: 'conversation-2', botId: 'role-cloud-native', title: '有待处理任务', titleEdited: false,
        sessionId: 'session-2', agentPreset: 'writer', createdAt: UI_NOW, updatedAt: UI_NOW, lastActiveAt: UI_NOW,
      },
      {
        id: 'conversation-3', botId: 'role-ai-product', title: '空闲对话', titleEdited: false,
        sessionId: '', agentPreset: null, createdAt: UI_NOW, updatedAt: UI_NOW, lastActiveAt: UI_NOW,
      },
      {
        id: 'conversation-4', botId: 'gone-bot', title: '已归档对话', titleEdited: false,
        sessionId: 'session-4', agentPreset: null, createdAt: UI_NOW, updatedAt: UI_NOW, lastActiveAt: UI_NOW, archivedAt: UI_NOW,
      },
    ];
    addCreation(snapshot, { index: 2, conversationId: 'conversation-2', brief: uiBrief({ title: '待办' }) });
    const runAction = vi.fn(async () => ({ snapshot, result: {} }));
    renderPage(snapshot, { runAction, chatAccess: chatAccess(runningChat) });
    await screen.findByText('正在处理…');
    const picker = screen.getByLabelText('选择 Bot') as HTMLSelectElement;
    expect(picker.disabled).toBe(true);
    fireEvent.change(picker, { target: { value: 'role-cloud-native' } });
    expect(runAction).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    let dialog = screen.getByRole('dialog', { name: '对话' });
    expect(within(dialog).getByText(/大模型研究/, { selector: '.cs-conversationMeta' })).toBeTruthy();
    expect(within(dialog).getByText(/云原生技术/, { selector: '.cs-conversationMeta' })).toBeTruthy();
    expect(within(dialog).getByText(/AI 产品与创业/, { selector: '.cs-conversationMeta' })).toBeTruthy();
    expect(within(dialog).getByText(/当前对话/, { selector: '.cs-conversationMeta' })).toBeTruthy();
    expect(within(dialog).getByText(/有待处理任务/, { selector: '.cs-conversationMeta' })).toBeTruthy();
    const runningArchive = within(dialog).getByRole('button', { name: '归档对话：正在回复' }) as HTMLButtonElement;
    expect(runningArchive.disabled).toBe(true);
    expect(runningArchive.title).toBe('当前对话仍在回复，请稍后归档。');
    const workArchive = within(dialog).getByRole('button', { name: '归档对话：有待处理任务' }) as HTMLButtonElement;
    expect(workArchive.disabled).toBe(true);
    expect(workArchive.title).toBe('这段对话还有待确认的任务书或进行中的创作，处理后再归档。');
    expect((within(dialog).getByRole('button', { name: '归档对话：空闲对话' }) as HTMLButtonElement).disabled).toBe(false);

    // Selecting the current conversation closes the drawer without a write.
    fireEvent.click(within(dialog).getByRole('button', { name: /^正在回复/ }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '对话' })).toBeNull());
    expect(runAction).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    dialog = screen.getByRole('dialog', { name: '对话' });
    fireEvent.click(within(dialog).getByRole('button', { name: /^有待处理任务/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.select', { conversationId: 'conversation-2' }));

    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    dialog = screen.getByRole('dialog', { name: '对话' });
    fireEvent.click(within(dialog).getByRole('button', { name: '重命名对话：正在回复' }));
    const renameInput = within(dialog).getByLabelText('对话标题') as HTMLInputElement;
    expect(renameInput.value).toBe('正在回复');
    fireEvent.change(renameInput, { target: { value: '  新名字  ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.rename', { conversationId: 'conversation-1', title: '新名字' }, '对话已重命名。'));
    await waitFor(() => expect(within(dialog).queryByLabelText('对话标题')).toBeNull());

    fireEvent.click(within(dialog).getByRole('button', { name: '重命名对话：正在回复' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '取消' }));
    expect(within(dialog).queryByLabelText('对话标题')).toBeNull();

    fireEvent.click(within(dialog).getByRole('button', { name: '归档对话：空闲对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.archive', { conversationId: 'conversation-3' }, '对话已归档。'));

    fireEvent.click(within(dialog).getByRole('button', { name: /^已归档/ }));
    expect(within(dialog).getByRole('button', { name: /^已归档对话/ })).toBeTruthy();
    expect(within(dialog).getByText(/已删除的 Bot/, { selector: '.cs-conversationMeta' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '恢复对话：已归档对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.restore', { conversationId: 'conversation-4' }, '对话已恢复。'));

    fireEvent.click(within(dialog).getByRole('button', { name: '删除对话：已归档对话' }));
    const confirm = screen.getByRole('dialog', { name: '删除这段对话？' });
    expect(within(confirm).getByText(/DSH 原生会话和附件不会被删除/)).toBeTruthy();
    fireEvent.click(within(confirm).getByRole('button', { name: '取消' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '删除这段对话？' })).toBeNull());
    fireEvent.click(within(dialog).getByRole('button', { name: '删除对话：已归档对话' }));
    const reopenedConfirm = screen.getByRole('dialog', { name: '删除这段对话？' });
    runAction.mockResolvedValueOnce(null as any);
    fireEvent.click(within(reopenedConfirm).getByRole('button', { name: '删除对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.delete', { conversationId: 'conversation-4' }, '对话已删除。'));
    expect(screen.getByRole('dialog', { name: '删除这段对话？' })).toBeTruthy();
    runAction.mockResolvedValueOnce({ snapshot, result: { deleted: true } });
    fireEvent.click(within(reopenedConfirm).getByRole('button', { name: '删除对话' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '删除这段对话？' })).toBeNull());
  });
});

function makePending(questions: any[], options: any = {}) {
  let card = { channel: 'waterfall', closed: false, ...(options.card ?? {}) };
  const listeners = new Set<() => void>();
  return {
    kind: options.kind ?? 'question',
    key: options.key ?? 'question:bot-session-1:call-1',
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
  if (pending) current.set('bot-session-1', pending);
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    set(next: any) {
      current = new Map();
      if (next) current.set('bot-session-1', next);
      for (const listener of [...listeners]) listener();
    },
  };
}

function renderAsk(pending: any, store: any = makeStore(pending), snapshot = activeSnapshot({ sessionId: 'bot-session-1' })) {
  const view = render(
    <C.CreatePage
      snapshot={snapshot}
      runAction={vi.fn()}
      onOpenSession={vi.fn()}
      chatAccess={chatAccess()}
      dshClient={{ uiSession: { pendingInteractions: store } }}
    />,
  );
  return { view, store, snapshot };
}

describe('direct chat page — pending Bot questions', () => {
  it('asks the current Bot name and submits single and multi-select answers', async () => {
    const pending = makePending([
      { id: 'role', header: '选方向', question: '这次聚焦哪个方向？', options: [{ label: '大模型研究', description: '适合研究型内容。' }, { label: '云原生技术' }] },
      { id: 'angle', question: '希望覆盖哪些角度？', multiSelect: true, options: [{ label: '实践' }, { label: '趋势' }] },
    ]);
    renderAsk(pending);
    const dialog = await screen.findByRole('dialog', { name: '大模型研究 想确认一下' });
    expect(within(dialog).getByText('选方向')).toBeTruthy();
    expect(within(dialog).getByText('这次聚焦哪个方向？')).toBeTruthy();
    expect(within(dialog).getByText('单选')).toBeTruthy();
    expect(within(dialog).getByText('可多选')).toBeTruthy();
    const submit = within(dialog).getByRole('button', { name: '提交选择' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    // A missing answer or direct form submit cannot bypass the disabled primary action.
    fireEvent.submit(dialog.querySelector('form')!);
    expect(pending.answer).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('radio', { name: '大模型研究' }));
    expect(within(dialog).getByRole('radio', { name: '大模型研究' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(within(dialog).getByRole('checkbox', { name: '趋势' }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: '实践' }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: '趋势' }));
    fireEvent.click(within(dialog).getByRole('checkbox', { name: '趋势' }));
    expect(within(dialog).getByRole('checkbox', { name: '趋势' }).getAttribute('aria-checked')).toBe('true');
    expect(submit.disabled).toBe(false);
    fireEvent.change(within(dialog).getByLabelText('希望覆盖哪些角度？ 的其他回答'), { target: { value: '自定义角度' } });
    fireEvent.click(submit);
    await waitFor(() => expect(pending.answer).toHaveBeenCalledWith({
      answers: [
        { id: 'role', selected: ['大模型研究'] },
        { id: 'angle', selected: ['实践', '趋势'], custom: '自定义角度' },
      ],
    }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '大模型研究 想确认一下' })).toBeNull());
  });

  it('supports custom answers, option-less questions, skip and close paths', async () => {
    const pending = makePending([
      { id: 'role', question: '由谁负责？', options: [{ label: '大模型研究' }] },
      { id: 'note', question: '还有什么补充？' },
    ]);
    const first = renderAsk(pending);
    let dialog = await screen.findByRole('dialog', { name: '大模型研究 想确认一下' });
    fireEvent.click(within(dialog).getByRole('radio', { name: '大模型研究' }));
    fireEvent.change(within(dialog).getByLabelText('由谁负责？ 的其他回答'), { target: { value: '  云原生技术  ' } });
    expect(within(dialog).getByRole('radio', { name: '大模型研究' }).getAttribute('aria-checked')).toBe('false');
    fireEvent.change(within(dialog).getByLabelText('还有什么补充？ 的其他回答'), { target: { value: '优先讲取舍。' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '提交选择' }));
    await waitFor(() => expect(pending.answer).toHaveBeenCalledWith({
      answers: [{ id: 'role', selected: [], custom: '云原生技术' }, { id: 'note', selected: [], custom: '优先讲取舍。' }],
    }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    first.view.unmount();

    const viaClose = makePending([{ id: 'role', question: '由谁负责？', options: [{ label: '大模型研究' }] }], { card: { channel: 'rpc' } });
    const second = renderAsk(viaClose);
    dialog = await screen.findByRole('dialog', { name: '大模型研究 想确认一下' });
    fireEvent.click(within(dialog).getByRole('button', { name: '关闭' }));
    await waitFor(() => expect(viaClose.answer).toHaveBeenCalledWith({ answers: [{ id: 'role', selected: [] }] }));
    second.view.unmount();

    const skipped = makePending([{ id: 'note', question: '补充？' }]);
    renderAsk(skipped);
    dialog = await screen.findByRole('dialog', { name: '大模型研究 想确认一下' });
    fireEvent.click(within(dialog).getByRole('button', { name: '跳过' }));
    await waitFor(() => expect(skipped.answer).toHaveBeenCalledWith({ answers: [{ id: 'note', selected: [] }] }));
  });

  it('waits for the answer channel, retries after a failed answer and accepts multi-select toggling back off', async () => {
    const pending = makePending([
      { id: 'role', question: '由谁负责？', options: [{ label: '大模型研究' }] },
    ], {
      card: { channel: 'none' },
      answer: vi.fn().mockRejectedValueOnce(new Error('暂时无法送达')).mockResolvedValueOnce(undefined),
    });
    renderAsk(pending);
    const dialog = await screen.findByRole('dialog', { name: '大模型研究 想确认一下' });
    expect(within(dialog).getByText('Bot 的提问正在连接，请稍候…')).toBeTruthy();
    expect((within(dialog).getByRole('button', { name: '提交选择' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(dialog).getByRole('button', { name: '跳过' }));
    expect(pending.answer).not.toHaveBeenCalled();
    expect(await within(dialog).findByText('大模型研究 的提问正在连接，请稍后再试。')).toBeTruthy();

    act(() => { pending.setCard({ channel: 'waterfall' }); });
    fireEvent.click(within(dialog).getByRole('radio', { name: '大模型研究' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '提交选择' }));
    expect(await within(dialog).findByText('暂时无法送达')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '提交选择' }));
    await waitFor(() => expect(pending.answer).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '大模型研究 想确认一下' })).toBeNull());
  });

  it('ignores duplicate submits while an answer is in flight', async () => {
    let resolveAnswer!: () => void;
    const pending = makePending([{ id: 'role', question: '由谁负责？', options: [{ label: '大模型研究' }] }], {
      answer: vi.fn(() => new Promise<void>(resolve => { resolveAnswer = resolve; })),
    });
    renderAsk(pending);
    const dialog = await screen.findByRole('dialog', { name: '大模型研究 想确认一下' });
    fireEvent.click(within(dialog).getByRole('radio', { name: '大模型研究' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '提交选择' }));
    expect(await within(dialog).findByRole('button', { name: '正在提交…' })).toBeTruthy();
    fireEvent.submit(dialog.querySelector('form')!);
    expect(pending.answer).toHaveBeenCalledTimes(1);
    await act(async () => { resolveAnswer(); });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('renders a question pending card even when its optional snapshot subscription is absent', async () => {
    const base = makePending([{ id: 'role', question: '由谁负责？', options: [{ label: '大模型研究' }] }]);
    const pending = { ...base, snapshot: undefined };
    renderAsk(pending);
    const dialog = await screen.findByRole('dialog', { name: '大模型研究 想确认一下' });
    fireEvent.click(within(dialog).getByRole('radio', { name: '大模型研究' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '提交选择' }));
    await waitFor(() => expect(pending.answer).toHaveBeenCalledWith({ answers: [{ id: 'role', selected: ['大模型研究'] }] }));
  });

  it('ignores non-question pending interactions, follows store updates, hides closed cards and ignores other sessions', async () => {
    const plan = makePending([{ id: 'plan', question: '查看方案？', options: [{ label: '批准' }] }], { kind: 'plan-review', key: 'plan-1' });
    const { store } = renderAsk(plan);
    expect(screen.queryByRole('dialog', { name: '大模型研究 想确认一下' })).toBeNull();
    const question = makePending([{ id: 'role', question: '由谁负责？', options: [{ label: '大模型研究' }] }], { key: 'question-2' });
    React.act(() => { store.set(question); });
    expect(await screen.findByRole('dialog', { name: '大模型研究 想确认一下' })).toBeTruthy();
    React.act(() => { question.setCard({ closed: true }); });
    expect(screen.queryByRole('dialog', { name: '大模型研究 想确认一下' })).toBeNull();
    cleanup();

    const pending = makePending([{ id: 'role', question: '由谁负责？' }]);
    const otherSession = new Map([['another-session', pending]]);
    const wrongStore = { getSnapshot: () => otherSession, subscribe: () => () => {} };
    renderAsk(pending, wrongStore);
    expect(screen.queryByRole('dialog')).toBeNull();
    cleanup();
    const snapshot = activeSnapshot({ sessionId: '' });
    renderAsk(pending, makeStore(pending), snapshot);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('direct chat page — artifact previews and transient state', () => {
  function completedArtifactSnapshot(artifacts: any[]) {
    const snapshot = activeSnapshot({ sessionId: '' }, {
      brief: uiBrief({ title: '交付任务' }), executedAt: UI_NOW, completedAt: UI_NOW,
    });
    snapshot.artifacts = { creation_1: artifacts };
    return snapshot;
  }

  it('fetches Markdown and plain-text previews and exposes the download link', async () => {
    const snapshot = completedArtifactSnapshot([
      { path: '笔记.md', name: '笔记.md', kind: 'markdown', mediaType: 'text/markdown', bytes: 120, source: 'declared' },
      { path: 'data.csv', name: 'data.csv', kind: 'text', mediaType: 'text/csv', bytes: 120, source: 'declared' },
    ]);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, text: async () => '# 定稿\n\n正文段落' })
      .mockResolvedValueOnce({ ok: true, text: async () => 'a,b\n1,2' });
    vi.stubGlobal('fetch', fetchMock);
    renderPage(snapshot);
    openTaskDrawer();
    const card = screen.getByRole('article', { name: '任务：交付任务' });
    openDeliverables(card);
    fireEvent.click(within(card).getByRole('button', { name: '预览 笔记.md' }));
    let dialog = await screen.findByRole('dialog', { name: '笔记.md' });
    expect(await within(dialog).findByText('定稿')).toBeTruthy();
    expect(within(dialog).getByText('正文段落')).toBeTruthy();
    expect(fetchMock.mock.calls[0][0]).toContain('/artifact?creationId=creation_1&path=%E7%AC%94%E8%AE%B0.md');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'GET', headers: { Accept: 'text/plain' } });
    expect(within(dialog).getByRole('link', { name: '下载文件' }).getAttribute('href')).toContain('download=1');
    fireEvent.click(within(dialog).getAllByRole('button', { name: '关闭' })[0]);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '笔记.md' })).toBeNull());

    fireEvent.click(within(card).getByRole('button', { name: '预览 data.csv' }));
    dialog = await screen.findByRole('dialog', { name: 'data.csv' });
    const textPreview = await within(dialog).findByText(/a,b/);
    expect(textPreview.closest('pre.cs-artifactText')).toBeTruthy();
  });

  it('surfaces server envelopes, non-JSON errors, aborted requests and empty files, then retries', async () => {
    const snapshot = completedArtifactSnapshot([
      { path: '笔记.md', name: '笔记.md', kind: 'markdown', mediaType: 'text/markdown', bytes: 120, source: 'declared' },
    ]);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 404, text: async () => JSON.stringify({ error: { message: '预览文件不存在' } }) })
      .mockResolvedValueOnce({ ok: false, status: 502, text: async () => 'gateway down' })
      .mockRejectedValueOnce(Object.assign(new Error('aborted'), { name: 'AbortError' }))
      .mockResolvedValueOnce({ ok: true, text: async () => '' });
    vi.stubGlobal('fetch', fetchMock);
    renderPage(snapshot);
    openTaskDrawer();
    const card = screen.getByRole('article', { name: '任务：交付任务' });
    openDeliverables(card);
    fireEvent.click(within(card).getByRole('button', { name: '预览 笔记.md' }));
    const dialog = await screen.findByRole('dialog', { name: '笔记.md' });
    expect(await within(dialog).findByText('预览文件不存在')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '重试' }));
    expect(await within(dialog).findByText('读取文件预览失败，请重试。')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '重试' }));
    expect(await within(dialog).findByText('读取预览超时，请重试。')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '重试' }));
    expect(await within(dialog).findByText('这个文件内容为空。')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('retries an image after a load failure and clears the loading state on success', async () => {
    const snapshot = completedArtifactSnapshot([
      { path: 'images/封面 01.png', name: '封面 01.png', kind: 'image', mediaType: 'image/png', bytes: 512, source: 'declared' },
    ]);
    renderPage(snapshot);
    openTaskDrawer();
    const card = screen.getByRole('article', { name: '任务：交付任务' });
    openDeliverables(card);
    fireEvent.click(within(card).getByRole('button', { name: '预览图片 封面 01.png' }));
    const dialog = await screen.findByRole('dialog', { name: '封面 01.png' });
    expect(within(dialog).getByText('正在加载图片…')).toBeTruthy();
    fireEvent.error(within(dialog).getByRole('img', { name: '封面 01.png' }));
    expect(await within(dialog).findByText('图片预览加载失败，请下载后查看。')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '重试' }));
    expect(within(dialog).getByText('正在加载图片…')).toBeTruthy();
    fireEvent.load(within(dialog).getByRole('img', { name: '封面 01.png' }));
    await waitFor(() => expect(within(dialog).queryByText('正在加载图片…')).toBeNull());
  });

  it('clears transient review state when the active conversation changes and ignores a late-open binding after unmount', async () => {
    const snapshot = activeSnapshot({ sessionId: '' }, { brief: uiBrief({ title: '待审阅' }) });
    const other = structuredClone(snapshot);
    other.conversations.push({
      id: 'conversation-other', botId: 'role-llm-research', title: '另一段', titleEdited: false,
      sessionId: '', agentPreset: null, createdAt: UI_NOW, updatedAt: UI_NOW, lastActiveAt: UI_NOW,
    });
    other.activeConversationId = 'conversation-other';
    const runAction = vi.fn(async () => ({ snapshot, result: {} }));
    const { view, onOpenSession } = renderPage(snapshot, { runAction, chatAccess: chatAccess() });
    openTaskDrawer();
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '写到一半' } });
    fireEvent.click(screen.getByRole('button', { name: '审阅并开始' }));
    await screen.findByRole('dialog', { name: '审阅任务书' });
    view.rerender(
      <C.CreatePage
        snapshot={other}
        runAction={runAction}
        onOpenSession={onOpenSession}
        chatAccess={chatAccess()}
        refreshSnapshot={vi.fn(async () => undefined)}
      />,
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe('');

    const lateRelease = vi.fn();
    const late = render(
      <C.CreatePage
        snapshot={activeSnapshot({ sessionId: 'late-session' })}
        runAction={vi.fn(async () => ({ snapshot, result: {} }))}
        onOpenSession={vi.fn()}
        chatAccess={{ retainSession: vi.fn(() => ({ ready: Promise.resolve(chatBinding().binding), release: lateRelease })) }}
      />,
    );
    late.unmount();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(lateRelease).toHaveBeenCalledTimes(1);

  });

  it('ignores an older-history click when the session has no history loader', async () => {
    const snapshot = activeSnapshot({ sessionId: 'bot-session-1' });
    const chat = chatBinding({ entries: [assistantEvent('只有这一条')], hasMore: true });
    delete (chat.binding.session as any).loadOlder;
    renderPage(snapshot, { chatAccess: chatAccess(chat) });
    expect(await screen.findByText('只有这一条')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }));
    expect(screen.getByText('只有这一条')).toBeTruthy();
  });
});
