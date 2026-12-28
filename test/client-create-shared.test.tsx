// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { StudioData } from '../src/shared/types';
import { UI_NOW, addCreation, setUiConversation, uiBrief, uiSnapshot } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function chatProp(overrides: Record<string, any> = {}) {
  return {
    phase: 'ready',
    messages: [],
    hasMore: false,
    running: false,
    error: '',
    sessionError: '',
    loadingOlder: false,
    retry: vi.fn(),
    loadOlder: vi.fn(),
    ...overrides,
  };
}

function baseSnapshot(overrides: Record<string, any> = {}, creation?: Record<string, any>) {
  const snapshot = uiSnapshot();
  setUiConversation(snapshot, { botId: 'role-llm-research', sessionId: '', agentPreset: null, ...overrides });
  if (creation) addCreation(snapshot, { conversationId: 'conversation-1', ...creation });
  snapshot.artifacts = snapshot.artifacts ?? {};
  return snapshot;
}

function completedArtifactSnapshot(artifacts: any[]) {
  const snapshot = baseSnapshot({ sessionId: '' }, {
    brief: uiBrief({ title: '交付任务' }), executedAt: UI_NOW, completedAt: UI_NOW,
  });
  snapshot.artifacts = { creation_1: artifacts };
  return snapshot;
}

function renderWorkspace(overrides: Record<string, any> = {}) {
  const snapshot = overrides.snapshot ?? baseSnapshot();
  const runAction = overrides.runAction ?? vi.fn(async () => ({ snapshot, result: {} }));
  const chat = overrides.chat ?? chatProp();
  const props = { snapshot, runAction, chat, ...overrides };
  const view = render(<C.CreateWorkspace {...props} />);
  return { view, runAction, snapshot, chat, props };
}

function openTaskDrawer() {
  fireEvent.click(screen.getByRole('button', { name: /^任务与交付/ }));
  return screen.getByRole('dialog', { name: '任务与交付' });
}

function openDeliverables(card: HTMLElement) {
  const toggle = within(card).getByRole('button', { name: /^交付文件/ });
  fireEvent.click(toggle);
  return toggle;
}

function otherConversation() {
  return {
    id: 'conversation-2', botId: 'role-llm-research', title: '另一段对话', titleEdited: false,
    sessionId: '', agentPreset: null, createdAt: UI_NOW, updatedAt: UI_NOW, lastActiveAt: UI_NOW,
  };
}

describe('shared CreateWorkspace — draft controller and local wrapper', () => {
  it('keeps a controlled draft across conversation switches and new conversations, clearing only on send / clear success', async () => {
    const snapshot = baseSnapshot();
    const other = structuredClone(snapshot);
    other.conversations.push(otherConversation() as any);
    other.activeConversationId = 'conversation-2';
    const runAction = vi.fn(async () => ({ snapshot, result: {} }));
    function Harness(props: any) {
      const [text, setText] = React.useState('写到一半');
      return (
        <C.CreateWorkspace
          snapshot={props.snapshot}
          runAction={runAction}
          chat={chatProp()}
          draftController={{ text, setText }}
        />
      );
    }
    const view = render(<Harness snapshot={snapshot} />);
    const input = () => screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement;
    expect(input().value).toBe('写到一半');
    view.rerender(<Harness snapshot={other} />);
    expect(input().value).toBe('写到一半');

    fireEvent.click(screen.getByRole('button', { name: '新对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.create', {}));
    await waitFor(() => expect(input().value).toBe('写到一半'));

    runAction.mockResolvedValueOnce({ snapshot, result: {} });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.chat', expect.objectContaining({ text: '写到一半' })));
    await waitFor(() => expect(input().value).toBe(''));

    fireEvent.change(input(), { target: { value: '再写一点' } });
    expect(input().value).toBe('再写一点');
    runAction.mockResolvedValueOnce({ snapshot, result: {} });
    fireEvent.click(screen.getByRole('button', { name: '清空输入' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('attachment.clear', {}));
    await waitFor(() => expect(input().value).toBe(''));
  });

  it('keeps the uncontrolled draft across rerenders but clears it when the active conversation changes', () => {
    const snapshot = baseSnapshot();
    const other = structuredClone(snapshot);
    other.conversations.push(otherConversation() as any);
    other.activeConversationId = 'conversation-2';
    const runAction = vi.fn(async () => ({ snapshot, result: {} }));
    const chat = chatProp();
    const view = render(<C.CreateWorkspace snapshot={snapshot} runAction={runAction} chat={chat} />);
    const input = () => screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement;
    fireEvent.change(input(), { target: { value: '本地草稿' } });
    expect(input().value).toBe('本地草稿');
    view.rerender(<C.CreateWorkspace snapshot={snapshot} runAction={runAction} chat={chat} />);
    expect(input().value).toBe('本地草稿');
    view.rerender(<C.CreateWorkspace snapshot={other} runAction={runAction} chat={chat} />);
    expect(input().value).toBe('');
  });

  it('forwards locationPicker from the local CreatePage wrapper and exposes both exports', () => {
    expect(typeof C.CreatePage).toBe('function');
    expect(typeof C.CreateWorkspace).toBe('function');
    const snapshot = uiSnapshot();
    render(
      <C.CreatePage
        snapshot={snapshot}
        runAction={vi.fn()}
        onOpenSession={vi.fn()}
        locationPicker={<button type="button">本地工作位置</button>}
      />,
    );
    expect(screen.getByRole('button', { name: '本地工作位置' })).toBeTruthy();
  });
});

describe('shared CreateWorkspace — slots and lock flags', () => {
  it('renders locationPicker before the Bot select even without a conversation or Bot, and extraContext after', () => {
    const snapshot = uiSnapshot();
    renderWorkspace({
      snapshot,
      locationPicker: <button type="button">选择工作位置</button>,
      extraContext: <div data-testid="extra-context">预设</div>,
    });
    const context = screen.getByLabelText('当前 Bot 上下文');
    const picker = within(context).getByRole('button', { name: '选择工作位置' });
    const bot = within(context).getByLabelText('选择 Bot');
    const extra = within(context).getByTestId('extra-context');
    expect(picker.compareDocumentPosition(bot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bot.compareDocumentPosition(extra) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps locationPicker accessible with an active conversation and Bot', () => {
    renderWorkspace({
      snapshot: baseSnapshot(),
      locationPicker: <button type="button">远端位置</button>,
    });
    const context = screen.getByLabelText('当前 Bot 上下文');
    const picker = within(context).getByRole('button', { name: '远端位置' });
    const bot = within(context).getByLabelText('选择 Bot');
    expect(picker.compareDocumentPosition(bot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders composerNotices, extraComposerActions and taskExtras inside their slots', () => {
    const snapshot = baseSnapshot({ sessionId: '' }, { brief: uiBrief({ title: '带扩展的任务' }) });
    renderWorkspace({
      snapshot,
      composerNotices: <div data-testid="composer-notice">远端待核对</div>,
      extraComposerActions: <button type="button">停止</button>,
      taskExtras: <div data-testid="task-extra">终止记录</div>,
    });
    const form = screen.getByLabelText('给 Bot 的消息输入');
    const notice = within(form).getByTestId('composer-notice');
    const input = within(form).getByLabelText('给 Bot 发消息');
    expect(notice.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const bar = form.querySelector('.cs-composerBar') as HTMLElement;
    expect(bar.contains(screen.getByRole('button', { name: '停止' }))).toBe(true);

    const dialog = openTaskDrawer();
    const panel = within(dialog).getByRole('region', { name: '当前任务与交付' });
    const extra = within(dialog).getByTestId('task-extra');
    expect(panel.compareDocumentPosition(extra) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('composerDisabled locks composer input, attachments, clear and send without blocking conversation create or select', async () => {
    const snapshot = baseSnapshot();
    snapshot.conversations.push(otherConversation() as any);
    const runAction = vi.fn(async () => ({ snapshot, result: {} }));
    const chat = chatProp();
    const view = render(<C.CreateWorkspace snapshot={snapshot} runAction={runAction} chat={chat} />);
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '待发送草稿' } });
    view.rerender(<C.CreateWorkspace snapshot={snapshot} runAction={runAction} chat={chat} composerDisabled />);
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '添加附件' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText('上传图片或文件') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '清空输入' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: /^本次会话模型：/ }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.submit(screen.getByLabelText('给 Bot 的消息输入'));
    expect(runAction).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '新对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.create', {}));
    runAction.mockClear();
    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    const dialog = screen.getByRole('dialog', { name: '对话' });
    fireEvent.click(within(dialog).getByRole('button', { name: /^另一段对话/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.select', { conversationId: 'conversation-2' }));
  });

  it('specLocked locks the Bot and model selectors without blocking conversation create or select', async () => {
    const snapshot = baseSnapshot();
    snapshot.conversations.push(otherConversation() as any);
    const runAction = vi.fn(async () => ({ snapshot, result: {} }));
    render(<C.CreateWorkspace snapshot={snapshot} runAction={runAction} chat={chatProp()} specLocked />);
    expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /^本次会话模型：/ }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(false);
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '仍可输入' } });
    expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: '新对话' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.create', {}));
    runAction.mockClear();
    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    const dialog = screen.getByRole('dialog', { name: '对话' });
    fireEvent.click(within(dialog).getByRole('button', { name: /^另一段对话/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('conversation.select', { conversationId: 'conversation-2' }));
  });
});

describe('shared CreateWorkspace — chat, pending questions and stage override', () => {
  it('renders messages and states from the chat prop and only shows open-in-DSH when onOpenSession is provided', () => {
    const snapshot = baseSnapshot({ sessionId: 'bot-session-1' });
    const chat = chatProp({
      phase: 'ready',
      messages: [
        { key: 'u1', role: 'user', text: '请写一篇', attachments: [] },
        { key: 'a1', role: 'assistant', text: '来自共享组件的回复', attachments: [] },
      ],
      hasMore: true,
      running: true,
      sessionError: '上一轮出错',
    });
    const runAction = vi.fn();
    const view = render(<C.CreateWorkspace snapshot={snapshot} runAction={runAction} chat={chat} />);
    expect(screen.getByText('来自共享组件的回复')).toBeTruthy();
    expect(screen.getByLabelText('大模型研究 的回复')).toBeTruthy();
    expect(screen.getByText('正在处理…')).toBeTruthy();
    expect(screen.getByText('上一轮出错')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }));
    expect(chat.loadOlder).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: '在 DSH 中打开' })).toBeNull();

    const onOpenSession = vi.fn();
    view.rerender(<C.CreateWorkspace snapshot={snapshot} runAction={runAction} chat={chat} onOpenSession={onOpenSession} />);
    fireEvent.click(screen.getByRole('button', { name: '在 DSH 中打开' }));
    expect(onOpenSession).toHaveBeenCalledWith('bot-session-1');

    const retry = vi.fn();
    view.rerender(
      <C.CreateWorkspace
        snapshot={snapshot}
        runAction={runAction}
        chat={{ ...chat, phase: 'error', messages: [], error: '读取失败', retry, running: false, hasMore: false }}
        onOpenSession={onOpenSession}
      />,
    );
    expect(screen.getByText('读取失败')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重新读取' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('renders a provided pendingQuestion through BotQuestionDialog', async () => {
    const snapshot = baseSnapshot();
    const card = { channel: 'waterfall', closed: false };
    const pending = {
      kind: 'question',
      key: 'q-1',
      questions: [{ id: 'q', question: '选哪个方向？', options: [{ label: '方向一' }] }],
      snapshot: () => card,
      subscribe: () => () => {},
      answer: vi.fn(async () => undefined),
    };
    render(<C.CreateWorkspace snapshot={snapshot} runAction={vi.fn()} chat={chatProp()} pendingQuestion={pending} />);
    const dialog = await screen.findByRole('dialog', { name: '大模型研究 想确认一下' });
    fireEvent.click(within(dialog).getByRole('radio', { name: '方向一' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '提交选择' }));
    await waitFor(() => expect(pending.answer).toHaveBeenCalledWith({ answers: [{ id: 'q', selected: ['方向一'] }] }));
  });

  it('uses stageForCreation for the task entry and task card', () => {
    const snapshot = baseSnapshot({ sessionId: '' }, {
      brief: uiBrief({ title: '自定义阶段任务' }), executedAt: UI_NOW, completedAt: UI_NOW,
    });
    const stageForCreation = vi.fn(() => ({ label: '远端已完成', tone: 'success' }));
    renderWorkspace({ snapshot, stageForCreation });
    fireEvent.click(screen.getByRole('button', { name: '任务与交付，远端已完成' }));
    const card = screen.getByRole('article', { name: '任务：自定义阶段任务' });
    expect(within(card).getByText('远端已完成', { selector: '.cs-badge' })).toBeTruthy();
    expect(stageForCreation).toHaveBeenCalledWith(expect.objectContaining({ id: 'creation_1' }));
  });

  it('keeps the brief review open when creation.execute returns falsy', async () => {
    const snapshot = baseSnapshot({ sessionId: '' }, { brief: uiBrief({ title: '待确认' }) });
    const runAction = vi.fn(async () => null);
    renderWorkspace({ snapshot, runAction });
    openTaskDrawer();
    const card = screen.getByRole('article', { name: '任务：待确认' });
    fireEvent.click(within(card).getByRole('button', { name: '审阅并开始' }));
    const dialog = await screen.findByRole('dialog', { name: '审阅任务书' });
    fireEvent.click(within(dialog).getByRole('button', { name: '开始创作' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.execute', expect.objectContaining({ creationId: 'creation_1' })));
    await waitFor(() => expect((within(dialog).getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByRole('dialog', { name: '审阅任务书' })).toBeTruthy();
  });
});

describe('shared CreateWorkspace — artifact overrides and availability', () => {
  it('uses custom artifactHref and loadArtifactText without local fetch', async () => {
    const snapshot = completedArtifactSnapshot([
      { path: 'images/封面 01.png', name: '封面 01.png', kind: 'image', mediaType: 'image/png', bytes: 512, source: 'declared' },
      { path: '笔记.md', name: '笔记.md', kind: 'markdown', mediaType: 'text/markdown', bytes: 120, source: 'declared' },
    ]);
    const artifactHref = vi.fn((creationId: string, path: string, download?: boolean) =>
      `https://remote.test/${creationId}/${encodeURIComponent(path)}${download ? '?download=1' : ''}`);
    const loadArtifactText = vi.fn(async () => '# 远端标题\n\n远端正文');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderWorkspace({ snapshot, artifactHref, loadArtifactText });
    openTaskDrawer();
    const card = screen.getByRole('article', { name: '任务：交付任务' });
    openDeliverables(card);
    const imageButton = within(card).getByRole('button', { name: '预览图片 封面 01.png' });
    expect(imageButton.querySelector('img')?.getAttribute('src')).toBe('https://remote.test/creation_1/images%2F%E5%B0%81%E9%9D%A2%2001.png');
    expect(within(card).getByRole('link', { name: '下载图片 封面 01.png' }).getAttribute('href')).toBe('https://remote.test/creation_1/images%2F%E5%B0%81%E9%9D%A2%2001.png?download=1');
    expect(within(card).getByRole('link', { name: '下载 笔记.md' }).getAttribute('href')).toBe('https://remote.test/creation_1/%E7%AC%94%E8%AE%B0.md?download=1');
    fireEvent.click(within(card).getByRole('button', { name: '预览 笔记.md' }));
    const dialog = await screen.findByRole('dialog', { name: '笔记.md' });
    expect(await within(dialog).findByText('远端标题')).toBeTruthy();
    expect(within(dialog).getByText('远端正文')).toBeTruthy();
    expect(loadArtifactText).toHaveBeenCalledWith('creation_1', '笔记.md');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(within(dialog).getByRole('link', { name: '下载文件' }).getAttribute('href')).toBe('https://remote.test/creation_1/%E7%AC%94%E8%AE%B0.md?download=1');
    expect(artifactHref).toHaveBeenCalledWith('creation_1', '笔记.md', false);
    expect(artifactHref).toHaveBeenCalledWith('creation_1', '笔记.md', true);
  });

  async function assertUnavailable(extra: Record<string, any>) {
    const snapshot = completedArtifactSnapshot([
      { path: 'images/封面 01.png', name: '封面 01.png', kind: 'image', mediaType: 'image/png', bytes: 512, source: 'declared' },
      { path: '笔记.md', name: '笔记.md', kind: 'markdown', mediaType: 'text/markdown', bytes: 120, source: 'declared' },
      { path: 'report.pdf', name: 'report.pdf', kind: 'other', mediaType: 'application/pdf', bytes: 1024, source: 'declared' },
    ]);
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { view } = renderWorkspace({ snapshot, ...extra });
    openTaskDrawer();
    const card = screen.getByRole('article', { name: '任务：交付任务' });
    openDeliverables(card);
    expect((within(card).getByRole('button', { name: '预览图片 封面 01.png' }) as HTMLButtonElement).disabled).toBe(true);
    expect((within(card).getByRole('button', { name: '下载图片 封面 01.png' }) as HTMLButtonElement).disabled).toBe(true);
    expect((within(card).getByRole('button', { name: '预览 笔记.md' }) as HTMLButtonElement).disabled).toBe(true);
    expect((within(card).getByRole('button', { name: '下载 笔记.md' }) as HTMLButtonElement).disabled).toBe(true);
    expect((within(card).getByRole('button', { name: '下载 report.pdf' }) as HTMLButtonElement).disabled).toBe(true);
    expect(within(card).getByText('部分交付文件暂不可用，无法预览或下载。')).toBeTruthy();
    expect(within(card).queryByRole('img')).toBeNull();
    fireEvent.click(within(card).getByRole('button', { name: '预览 笔记.md' }));
    expect(screen.queryByRole('dialog', { name: '笔记.md' })).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    view.unmount();
  }

  it('disables previews and downloads when artifactHref returns null', async () => {
    await assertUnavailable({ artifactHref: () => null });
  });

  it('disables previews and downloads when artifactAvailable returns false', async () => {
    await assertUnavailable({ artifactAvailable: () => false });
  });

  it('shows a disabled state and notice inside the preview modal when the artifact becomes unavailable', async () => {
    const snapshot = completedArtifactSnapshot([
      { path: '笔记.md', name: '笔记.md', kind: 'markdown', mediaType: 'text/markdown', bytes: 120, source: 'declared' },
    ]);
    let available = true;
    const artifactAvailable = vi.fn(() => available);
    const loadArtifactText = vi.fn(async () => '# 远端内容\n\n正文');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const chat = chatProp();
    const runAction = vi.fn(async () => ({ snapshot, result: {} }));
    const view = render(
      <C.CreateWorkspace
        snapshot={snapshot}
        runAction={runAction}
        chat={chat}
        artifactAvailable={artifactAvailable}
        loadArtifactText={loadArtifactText}
      />,
    );
    openTaskDrawer();
    const card = screen.getByRole('article', { name: '任务：交付任务' });
    openDeliverables(card);
    fireEvent.click(within(card).getByRole('button', { name: '预览 笔记.md' }));
    let dialog = await screen.findByRole('dialog', { name: '笔记.md' });
    expect(await within(dialog).findByText('远端内容')).toBeTruthy();
    available = false;
    view.rerender(
      <C.CreateWorkspace
        snapshot={snapshot}
        runAction={runAction}
        chat={chat}
        artifactAvailable={artifactAvailable}
        loadArtifactText={loadArtifactText}
      />,
    );
    dialog = screen.getByRole('dialog', { name: '笔记.md' });
    expect(await within(dialog).findByText('这份交付文件暂不可用，无法预览或下载。')).toBeTruthy();
    expect((within(dialog).getByRole('button', { name: '下载文件' }) as HTMLButtonElement).disabled).toBe(true);
    expect(within(dialog).queryByRole('link', { name: '下载文件' })).toBeNull();
    expect(loadArtifactText).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('surfaces custom loadArtifactText failures with retry', async () => {
    const snapshot = completedArtifactSnapshot([
      { path: '笔记.md', name: '笔记.md', kind: 'markdown', mediaType: 'text/markdown', bytes: 120, source: 'declared' },
    ]);
    const loadArtifactText = vi.fn()
      .mockRejectedValueOnce(new Error('远端读取失败'))
      .mockResolvedValueOnce('# 重试成功');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderWorkspace({ snapshot, loadArtifactText });
    openTaskDrawer();
    const card = screen.getByRole('article', { name: '任务：交付任务' });
    openDeliverables(card);
    fireEvent.click(within(card).getByRole('button', { name: '预览 笔记.md' }));
    const dialog = await screen.findByRole('dialog', { name: '笔记.md' });
    expect(await within(dialog).findByText('远端读取失败')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '重试' }));
    expect(await within(dialog).findByText('重试成功')).toBeTruthy();
    expect(loadArtifactText).toHaveBeenCalledTimes(2);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
