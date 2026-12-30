// @vitest-environment jsdom
import React from 'react';
import { webcrypto } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createCore } from '../src/client/core';
import { createCreatePages } from '../src/client/pages-create';
import { createRemoteCreatePage } from '../src/client/remote/create-page';
import { RemoteSessionStore, clearCachedRemoteSnapshots, readCachedRemoteSnapshot } from '../src/client/remote/session-store';
import type { RemoteApi } from '../src/client/remote/api';
import type { RemoteRuntimeSnapshot } from '../src/shared/remote';
import { addCreation, setUiConversation, uiBrief, uiConversation, uiSnapshot } from './client-support';

const core = createCore(React);
const { CreateWorkspace } = createCreatePages(React, core);
const { RemoteCreatePage } = createRemoteCreatePage(React, core, CreateWorkspace);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const host = { id: 'h', name: '合成远端', mode: 'managed' as const, sshAlias: 'test-host' };

function makeSnapshot(): RemoteRuntimeSnapshot {
  const data = uiSnapshot();
  setUiConversation(data, { id: 'same-id', sessionId: '' });
  return {
    data,
    revisions: { 'conversation:same-id': 1 },
    terminations: {},
    deployments: {},
    deploymentId: 'remote-deployment',
  };
}

function fixture(options: { view?: any; store?: RemoteSessionStore | null } = {}) {
  let snapshot: RemoteRuntimeSnapshot = makeSnapshot();
  const view: any = options.view ?? { host, phase: 'ready', runtime: snapshot };
  let followFrame: any;
  let followFailure: any;
  let eventFrame: any;
  let eventFailure: any;
  const stop = vi.fn();
  const api: RemoteApi = {
    status: vi.fn(async () => view),
    hosts: vi.fn(async () => ({ activeId: 'h', hosts: [{ host, active: true }] })),
    sshConfig: vi.fn(async () => ({ hosts: [] })),
    activateHost: vi.fn(async () => view),
    removeHost: vi.fn(async () => view),
    saveHost: vi.fn(async () => view),
    connect: vi.fn(async () => view),
    disconnect: vi.fn(async () => ({ ...view, phase: 'disconnected' })),
    prepare: vi.fn(async () => ({})),
    start: vi.fn(async () => ({})),
    upgrade: vi.fn(async () => ({})),
    deploy: vi.fn(async () => ({})),
    deploySources: vi.fn(async () => []),
    snapshot: vi.fn(async () => structuredClone(snapshot)),
    action: vi.fn(async (command: any) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'committed' as const },
      snapshot: structuredClone(snapshot),
    })),
    operation: vi.fn(async (operationId: string) => ({ operationId, action: 'conversation.chat', status: 'committed' as const })),
    sessionState: vi.fn(async () => ({ running: false })),
    readSession: vi.fn(async () => ({ records: [], hasMore: false })),
    updateQueue: vi.fn(async () => ({ accepted: true as const })),
    follow: vi.fn((_id: string, frame: any, fail: any) => { followFrame = frame; followFailure = fail; return stop; }),
    events: vi.fn((receive: any, fail: any) => { eventFrame = receive; eventFailure = fail; return stop; }),
    answer: vi.fn(async () => ({})),
    artifactUrl: vi.fn((id: string, path: string, revision?: string, download?: boolean) => '/creator-studio/api/remote/artifact?' + new URLSearchParams({ creationId: id, path, revision: revision || '', download: download ? '1' : '0' })),
    artifactText: vi.fn(async () => '# 远端交付'),
    modelSources: vi.fn(async () => []),
    modelConfig: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    syncModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    setDefaultModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
  };
  const store = options.store === undefined ? new RemoteSessionStore(api) : options.store;
  const notify = vi.fn();
  const onManage = vi.fn();
  const onConnect = vi.fn(async () => view);
  return {
    api,
    view,
    store,
    stop,
    notify,
    onManage,
    onConnect,
    get snapshot() { return snapshot; },
    set snapshot(next: RemoteRuntimeSnapshot) { snapshot = next; },
    frame: (value: any) => act(() => followFrame?.(value)),
    followFailure: (error: Error) => act(() => followFailure?.(error)),
    emit: (value: any) => act(() => eventFrame?.(value)),
    eventFailure: (error: Error) => act(() => eventFailure?.(error)),
  };
}

function pageProps(f: ReturnType<typeof fixture>, overrides: Record<string, any> = {}) {
  return {
    api: f.api,
    view: f.view,
    store: f.store,
    onResetStore: () => new RemoteSessionStore(f.api),
    locationPicker: <span>工作位置</span>,
    onManage: f.onManage,
    onConnect: f.onConnect,
    notify: f.notify,
    active: true,
    ...overrides,
  };
}

function renderPage(f: ReturnType<typeof fixture>, overrides: Record<string, any> = {}) {
  const props = pageProps(f, overrides);
  const rendered = render(<RemoteCreatePage {...props} />);
  return { ...f, rendered, props };
}

describe('remote creation adapter edge coverage', () => {
  it('renders the unconfigured gate and navigates to remote config', () => {
    const f = fixture({ view: { host: null, phase: 'unconfigured' } });
    const { onManage } = f;
    renderPage(f);
    expect(screen.getByText('还没有配置远端主机')).toBeTruthy();
    expect(screen.getByText('在「远端」页面从本机 SSH 配置选择，或手动添加主机。')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '连接并预检' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '前往远端配置' }));
    expect(onManage).toHaveBeenCalledTimes(1);
  });

  it('shows the automatic connecting state without offering a duplicate connect button', () => {
    const f = fixture({ view: { host, phase: 'connecting' } });
    renderPage(f);
    expect(screen.getByText('合成远端 · 连接中')).toBeTruthy();
    expect(screen.getByText('正在自动连接远端；无需手动操作…')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '连接并预检' })).toBeNull();
    expect(screen.getByRole('button', { name: '前往远端配置' })).toBeTruthy();
  });

  it.each(['auth-required', 'incompatible', 'needs-update'])('prioritizes remote config for the %s gate', (phase) => {
    const f = fixture({ view: { host, phase, message: '需要用户处理：' + phase } });
    renderPage(f);
    expect(screen.getByText('需要用户处理：' + phase)).toBeTruthy();
    expect(screen.queryByRole('button', { name: '连接并预检' })).toBeNull();
    const configButton = screen.getByRole('button', { name: '前往远端配置' });
    expect(configButton.className).toContain('cs-btn--primary');
  });

  it.each([
    ['needs-update', '远端运行时需要更新，请在远端配置中完成更新并连接。'],
    ['auth-required', '远端需要重新授权，请在远端配置中更新访问令牌。'],
    ['incompatible', '远端运行时版本不兼容，请更新并连接。'],
    ['disconnected', '远端观察已断开；网络恢复后会自动继续，也可手动重试。'],
    ['error', '连接远端失败，请检查网络或远端配置。'],
  ])('uses a clear %s fallback when the Host gives no message', (phase, text) => {
    const f = fixture({ view: { host, phase } });
    renderPage(f);
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.getByRole('button', { name: '前往远端配置' })).toBeTruthy();
    if (phase === 'disconnected' || phase === 'error') {
      expect(screen.getByRole('button', { name: '连接并预检' })).toBeTruthy();
    } else {
      expect(screen.queryByRole('button', { name: '连接并预检' })).toBeNull();
    }
  });

  it('shows host phase/message in the gate and handles connect success, failure and missing callback', async () => {
    const f = fixture({ view: { host, phase: 'mystery' as any, message: '等待手动连接' } });
    let resolveConnect: any;
    f.onConnect.mockImplementationOnce(() => new Promise(r => { resolveConnect = r; }));
    const p = renderPage(f);
    expect(screen.getByText('合成远端 · 远端尚未连接')).toBeTruthy();
    expect(screen.getByText('等待手动连接')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '连接并预检' }));
    expect(f.onConnect).toHaveBeenCalledTimes(1);
    expect((screen.getByRole('button', { name: '连接并预检' }) as HTMLButtonElement).disabled).toBe(true);
    await act(async () => resolveConnect(f.view));
    await waitFor(() => expect((screen.getByRole('button', { name: '连接并预检' }) as HTMLButtonElement).disabled).toBe(false));

    f.onConnect.mockRejectedValueOnce(new Error('连接被拒'));
    fireEvent.click(screen.getByRole('button', { name: '连接并预检' }));
    expect(await screen.findByText('连接被拒')).toBeTruthy();
    f.onConnect.mockRejectedValueOnce('字符串失败');
    fireEvent.click(screen.getByRole('button', { name: '连接并预检' }));
    expect(await screen.findByText('连接远端失败。')).toBeTruthy();

    p.rendered.unmount();
    const f2 = fixture({ view: { host, phase: 'disconnected' } });
    renderPage(f2, { onConnect: undefined });
    fireEvent.click(screen.getByRole('button', { name: '连接并预检' }));
    expect(f2.onConnect).not.toHaveBeenCalled();
  });

  it('keeps the cached workspace visible with an inline notice while auto-reconnecting', async () => {
    const f = fixture({ view: { host, phase: 'connecting', message: '正在连接远端…' } });
    f.store!.replace(f.snapshot);
    renderPage(f);
    expect(await screen.findByLabelText('给 Bot 发消息')).toBeTruthy();
    expect(screen.queryByText('合成远端 · 连接中')).toBeNull();
    expect(screen.queryByText('正在读取远端工作区')).toBeNull();
    expect(screen.getByText('正在连接远端… 已显示上次确认的内容。')).toBeTruthy();
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('keeps cached workspace on disconnected and offers an inline reconnect action', async () => {
    const f = fixture({ view: { host, phase: 'disconnected' } });
    f.store!.replace(f.snapshot);
    renderPage(f);
    expect(await screen.findByLabelText('给 Bot 发消息')).toBeTruthy();
    expect(screen.queryByText('合成远端 · 断开')).toBeNull();
    expect(screen.getByText('远端连接已断开；已显示上次确认的内容，可重新连接。')).toBeTruthy();
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '重新连接' }));
    await waitFor(() => expect(f.onConnect).toHaveBeenCalledTimes(1));
  });

  it('preserves loaded chat messages across ready, connecting and ready again', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    const p = renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    await waitFor(() => expect(f.api.follow).toHaveBeenCalled());
    f.frame({ type: 'snapshot', records: [{ type: 'event', event: { type: 'assistant/message', seq: 1, data: { message: { content: [{ type: 'text', text: '重连前消息' }] } } } }] });
    expect(await screen.findByText('重连前消息')).toBeTruthy();
    p.rendered.rerender(<RemoteCreatePage {...p.props} view={{ ...f.view, phase: 'connecting', message: '正在连接远端…' }} />);
    expect(await screen.findByText('重连前消息')).toBeTruthy();
    expect(screen.getByText('正在连接远端… 已显示上次确认的内容。')).toBeTruthy();
    expect(screen.queryByText('合成远端 · 连接中')).toBeNull();
    p.rendered.rerender(<RemoteCreatePage {...p.props} view={{ ...f.view, phase: 'ready' }} />);
    expect(await screen.findByText('重连前消息')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText(/已显示上次确认的内容/)).toBeNull());
    await waitFor(() => expect((f.api.follow as any).mock.calls.length).toBeGreaterThan(1));
  });

  it.each(['auth-required', 'incompatible', 'needs-update', 'error'])('still gates on %s even with a cached snapshot', (phase) => {
    const f = fixture({ view: { host, phase, message: '需要处理：' + phase } });
    f.store!.replace(f.snapshot);
    renderPage(f);
    expect(screen.getByText('需要处理：' + phase)).toBeTruthy();
    expect(screen.getByRole('button', { name: '前往远端配置' })).toBeTruthy();
    expect(screen.queryByLabelText('给 Bot 发消息')).toBeNull();
  });

  it('renders the gate without a session store and supports no-op subscribe fallback', () => {
    const f = fixture();
    renderPage(f, { store: null });
    expect(screen.getByText('合成远端 · 已就绪')).toBeTruthy();
    expect(screen.getByText('连接后即可复用创作界面；连接只做预检，不会自动安装或启动服务。')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '连接并预检' }));
    expect(f.onConnect).toHaveBeenCalledTimes(1);
  });

  it('shows loading skeleton, retries after initial read failure and reports non-Error failures', async () => {
    const f = fixture({ view: { host, phase: 'ready' } });
    let resolveSnapshot: any;
    (f.api.snapshot as any).mockImplementationOnce(() => new Promise(r => { resolveSnapshot = r; }));
    renderPage(f);
    expect(screen.getByText('正在读取远端工作区')).toBeTruthy();
    expect(screen.getByText('合成远端 · 正在同步任务与对话')).toBeTruthy();
    expect(document.querySelector('.cs-remoteSkeleton')).toBeTruthy();
    await act(async () => resolveSnapshot(structuredClone(f.snapshot)));
    expect(await screen.findByLabelText('给 Bot 发消息')).toBeTruthy();

    cleanup();
    const f2 = fixture({ view: { host, phase: 'ready' } });
    (f2.api.snapshot as any).mockRejectedValueOnce(new Error('远端读取失败')).mockResolvedValue(structuredClone(f2.snapshot));
    renderPage(f2);
    expect(await screen.findByText('没能读取远端工作区')).toBeTruthy();
    expect(screen.getByText('远端读取失败')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '前往远端配置' }));
    expect(f2.onManage).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: '重新读取' }));
    expect(await screen.findByLabelText('给 Bot 发消息')).toBeTruthy();

    cleanup();
    const f3 = fixture({ view: { host, phase: 'ready' } });
    (f3.api.snapshot as any).mockRejectedValueOnce('字符串失败');
    renderPage(f3);
    expect(await screen.findByText('没能读取远端工作区')).toBeTruthy();
    expect(screen.getByText('读取远端工作区失败。')).toBeTruthy();
  });



  it('validates cached snapshots by deployment identity and drops corrupt storage', () => {
    expect(readCachedRemoteSnapshot('h', undefined)).toBeNull();
    const f = fixture();
    const first = new RemoteSessionStore(f.api, 'h');
    first.replace(f.snapshot);
    expect(readCachedRemoteSnapshot('h', 'remote-deployment')?.deploymentId).toBe('remote-deployment');
    expect(readCachedRemoteSnapshot('h', 'other-deployment')).toBeNull();
    window.localStorage.setItem('creator-studio.remote.snapshot.v1.h', '{broken');
    expect(readCachedRemoteSnapshot('h', 'remote-deployment')).toBeNull();
  });

  it('treats unavailable browser storage as an enhancement and never blocks snapshot rendering', () => {
    const f = fixture();
    const store = new RemoteSessionStore(f.api, 'h');
    const blocked = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('storage blocked'); });
    expect(() => store.replace(structuredClone(f.snapshot))).not.toThrow();
    expect(store.snapshot?.deploymentId).toBe('remote-deployment');
    expect(readCachedRemoteSnapshot('h', 'remote-deployment')).toBeNull();
    clearCachedRemoteSnapshots();
    blocked.mockRestore();
    const missing = vi.spyOn(window, 'localStorage', 'get').mockReturnValue(null as any);
    expect(readCachedRemoteSnapshot('h', 'remote-deployment')).toBeNull();
    clearCachedRemoteSnapshots();
    const next = structuredClone(f.snapshot);
    next.revisions['conversation:same-id'] = 2;
    expect(() => store.replace(next)).not.toThrow();
    expect(store.snapshot?.revisions['conversation:same-id']).toBe(2);
    missing.mockRestore();
  });

  it('drops an oversized snapshot cache and ignores quota failures', () => {
    const f = fixture();
    const store = new RemoteSessionStore(f.api, 'h');
    store.replace(structuredClone(f.snapshot));
    expect(window.localStorage.getItem('creator-studio.remote.snapshot.v1.h')).toBeTruthy();
    const huge = structuredClone(f.snapshot);
    huge.revisions['conversation:same-id'] = 2;
    huge.data.conversations[0].title = 'x'.repeat(1_500_000);
    expect(() => store.replace(huge)).not.toThrow();
    expect(store.snapshot?.data.conversations[0].title.length).toBe(1_500_000);
    expect(window.localStorage.getItem('creator-studio.remote.snapshot.v1.h')).toBeNull();
    expect(readCachedRemoteSnapshot('h', 'remote-deployment')).toBeNull();
    const quotaStore = new RemoteSessionStore(f.api, 'h2');
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('QuotaExceededError'); });
    expect(() => quotaStore.replace(structuredClone(f.snapshot))).not.toThrow();
    expect(quotaStore.snapshot?.deploymentId).toBe('remote-deployment');
    setItem.mockRestore();
  });
  it('renders the Host-confirmed runtime snapshot immediately while refreshing in the background', async () => {
    const f = fixture();
    let resolveSnapshot: any;
    (f.api.snapshot as any).mockImplementationOnce(() => new Promise(r => { resolveSnapshot = r; }));
    renderPage(f);
    expect(await screen.findByLabelText('给 Bot 发消息')).toBeTruthy();
    expect(screen.queryByText('正在读取远端工作区')).toBeNull();
    const status = screen.getByText('正在后台刷新…');
    expect(status.getAttribute('title')).toBe('正在后台刷新远端工作区… 当前显示上次确认的内容。');
    const quietNotice = status.closest('.cs-inlineNotice');
    expect(quietNotice?.classList.contains('cs-inlineNotice--quiet')).toBe(true);
    expect(quietNotice?.classList.contains('cs-inlineNotice--neutral')).toBe(true);
    expect(quietNotice?.getAttribute('aria-live')).toBe('off');
    expect(quietNotice?.closest('.cs-composerNotices')).toBeNull();
    expect(quietNotice?.closest('.cs-createTitleRow')).toBeTruthy();
    await act(async () => resolveSnapshot(structuredClone(f.snapshot)));
    await waitFor(() => expect(screen.queryByText('正在后台刷新…')).toBeNull());
  });

  it('restores the last confirmed snapshot from the browser cache after the Host loses its runtime', () => {
    const f = fixture();
    const first = new RemoteSessionStore(f.api, 'h');
    first.replace(f.snapshot);
    const cached = readCachedRemoteSnapshot('h', 'remote-deployment');
    expect(cached).toMatchObject({ deploymentId: 'remote-deployment' });
    const store = new RemoteSessionStore(f.api, 'h');
    store.replace(cached!);
    (f.api.snapshot as any).mockImplementationOnce(() => new Promise(() => {}));
    renderPage(f, { store, view: { host, phase: 'connecting', message: '正在自动重新连接…' } });
    expect(screen.getByLabelText('给 Bot 发消息')).toBeTruthy();
    expect(screen.getByText('正在自动重新连接… 已显示上次确认的内容。')).toBeTruthy();
    expect(screen.queryByText('合成远端 · 连接中')).toBeNull();
  });
  it('falls back from a missing initial conversation and refetches the latest target', async () => {
    const f = fixture();
    (f.api.snapshot as any).mockImplementation(async (id?: string) => {
      if (id === 'gone') throw new Error('目标不存在');
      return structuredClone(f.snapshot);
    });
    renderPage(f, { __initialCurrent: 'gone' });
    expect(await screen.findByLabelText('给 Bot 发消息')).toBeTruthy();
    const calls = (f.api.snapshot as any).mock.calls.map((call: any) => call[0]);
    expect(calls).toEqual(['gone', undefined, 'same-id']);

    cleanup();
    const f2 = fixture();
    f2.snapshot.data.conversations.push(uiConversation({ id: 'other', title: '另一段对话', sessionId: '' }));
    (f2.api.snapshot as any).mockImplementation(async () => structuredClone(f2.snapshot));
    renderPage(f2, { __initialCurrent: 'old' });
    expect(await screen.findByLabelText('给 Bot 发消息')).toBeTruthy();
    const calls2 = (f2.api.snapshot as any).mock.calls.map((call: any) => call[0]);
    expect(calls2).toEqual(['old', 'same-id']);
  });

  it('drops a late initial load after unmount', async () => {
    const f = fixture();
    let resolveSnapshot: any;
    (f.api.snapshot as any).mockImplementationOnce(() => new Promise(r => { resolveSnapshot = r; }));
    const p = renderPage(f);
    p.rendered.unmount();
    await act(async () => resolveSnapshot(structuredClone(f.snapshot)));
    expect(screen.queryByLabelText('给 Bot 发消息')).toBeNull();
  });

  it('filters pending attachments, shows view.message and handles no-conversation clear and remove', async () => {
    const f = fixture();
    f.snapshot.data.conversations = [];
    f.snapshot.data.activeConversationId = null;
    f.snapshot.data.pendingAttachments = [
      { id: 'a', conversationId: 'same-id', name: 'a.txt', kind: 'file', mediaType: 'text/plain', createdAt: 'now', uploadBytes: 3 },
      { id: 'b', conversationId: 'other', name: 'b.txt', kind: 'file', mediaType: 'text/plain', createdAt: 'now', uploadBytes: 3 },
      { id: 'c', name: 'c.txt', kind: 'file', mediaType: 'text/plain', createdAt: 'now', uploadBytes: 3 },
    ] as any;
    f.view.message = '仅观察离线';
    renderPage(f);
    const input = await screen.findByLabelText('给 Bot 发消息');
    expect(screen.getByText('仅观察离线')).toBeTruthy();
    expect(screen.getByText('c.txt')).toBeTruthy();
    expect(screen.queryByText('a.txt')).toBeNull();
    expect(screen.queryByText('b.txt')).toBeNull();

    fireEvent.change(input, { target: { value: '待清空' } });
    fireEvent.click(screen.getByRole('button', { name: '清空输入' }));
    await waitFor(() => expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe(''));
    expect(f.api.action).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '移除附件 c.txt' }));
    expect(await screen.findByText('请先选择 Bot 或新建对话。')).toBeTruthy();
    expect(f.api.action).not.toHaveBeenCalled();
  });

  it('loads older pages, coalesces duplicate requests and reports history failure', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    await waitFor(() => expect(f.api.follow).toHaveBeenCalled());
    f.frame({ type: 'snapshot', records: [], hasMore: true, running: false });
    (f.api.readSession as any).mockClear();
    let resolveRead: any;
    (f.api.readSession as any).mockImplementationOnce(() => new Promise(r => { resolveRead = r; }));
    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }));
    expect(f.api.readSession).toHaveBeenCalledTimes(1);
    await act(async () => resolveRead({ records: [{ type: 'event', event: { type: 'user/message', seq: 1, data: { content: [{ type: 'text', text: '旧消息' }] } } }], hasMore: true }));
    expect(await screen.findByText('旧消息')).toBeTruthy();

    (f.api.readSession as any).mockResolvedValueOnce({ entries: [{ type: 'event', event: { type: 'user/message', seq: 0, data: { content: [{ type: 'text', text: '更旧消息' }] } } }], hasMore: true });
    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }));
    expect(await screen.findByText('更旧消息')).toBeTruthy();

    (f.api.readSession as any).mockRejectedValueOnce(new Error('历史失败'));
    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }));
    expect(await screen.findByText('历史失败')).toBeTruthy();
  });

  it('reports session state failure with retry that restarts follow', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    (f.api.sessionState as any).mockRejectedValue(new Error('原生状态失败'));
    renderPage(f);
    expect(await screen.findByText('原生状态失败')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重新读取' }));
    await waitFor(() => expect(f.api.follow).toHaveBeenCalledTimes(2));
  });

  it('loads first paint from a small page and keeps older pages bounded', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    await waitFor(() => expect(f.api.readSession).toHaveBeenCalledWith('s', undefined, 5));
    f.frame({ type: 'snapshot', records: [{ type: 'event', event: { type: 'assistant/message', seq: 1, data: { message: { content: [{ type: 'text', text: '最新消息' }] } } } }], hasMore: true, cursor: 1 });
    expect(await screen.findByText('最新消息')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '加载更早消息' }));
    await waitFor(() => expect(f.api.readSession).toHaveBeenCalledWith('s', 1, 15));
  });

  it('does not show the empty-session notice before initial history has loaded', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    (f.api.readSession as any).mockImplementationOnce(() => new Promise(() => {}));
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    await waitFor(() => expect(f.api.sessionState).toHaveBeenCalled());
    expect(screen.getByText('正在读取对话…')).toBeTruthy();
    expect(screen.queryByText('这段对话还没有可显示的消息；如果刚刚发送，请稍候或重新读取。')).toBeNull();
  });

  it('reuses the cached chat window across page switches without an empty flash', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    const first = renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    await waitFor(() => expect(f.api.follow).toHaveBeenCalled());
    f.frame({ type: 'snapshot', records: [{ type: 'event', event: { type: 'assistant/message', seq: 1, data: { message: { content: [{ type: 'text', text: '切换页面后仍可见' }] } } } }] });
    expect(await screen.findByText('切换页面后仍可见')).toBeTruthy();
    const historyReads = (f.api.readSession as any).mock.calls.length;
    first.rendered.unmount();
    renderPage(f);
    expect(await screen.findByText('切换页面后仍可见')).toBeTruthy();
    expect((f.api.readSession as any).mock.calls.length).toBe(historyReads);
    expect(screen.queryByText('这段对话还没有可显示的消息；如果刚刚发送，请稍候或重新读取。')).toBeNull();
  });

  it('coalesces slow polling, applies running state and drops late polls after unmount', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    (f.api.sessionState as any).mockResolvedValue({ running: true });
    vi.stubGlobal('crypto', webcrypto);
    vi.useFakeTimers();
    const p = renderPage(f);
    await act(async () => {});
    expect(screen.getByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
    const beforePoll = (f.api.snapshot as any).mock.calls.length;

    let resolvePoll: any;
    (f.api.snapshot as any).mockImplementationOnce(() => new Promise(r => { resolvePoll = r; }));
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    const afterFirstPoll = (f.api.snapshot as any).mock.calls.length;
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(f.api.snapshot).toHaveBeenCalledTimes(afterFirstPoll);
    expect(afterFirstPoll).toBeGreaterThan(beforePoll);
    await act(async () => resolvePoll(structuredClone(f.snapshot)));
    await act(async () => {});
    expect(screen.getByText('正在处理…')).toBeTruthy();

    (f.api.sessionState as any).mockRejectedValueOnce(new Error('state fail'));
    (f.api.snapshot as any).mockResolvedValueOnce(structuredClone(f.snapshot));
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });

    let resolveLate: any;
    (f.api.snapshot as any).mockImplementationOnce(() => new Promise(r => { resolveLate = r; }));
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    p.rendered.unmount();
    await act(async () => resolveLate(structuredClone(f.snapshot)));
  });

  it('handles event stream disconnection, reconnection and error', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    await waitFor(() => expect(f.api.events).toHaveBeenCalled());
    const interaction = (generation: number) => ({
      type: 'interaction',
      interaction: { eventId: 'e', agentId: 's', event: 'user-questions/request', generation, request: { questions: [{ id: 'q', question: '选择', options: [{ label: '安静' }] }] } },
    });
    f.emit(interaction(1));
    expect(await screen.findByRole('dialog', { name: '远端 Bot 想确认一下' })).toBeTruthy();
    f.emit({ type: 'disconnected', generation: 1, message: '远端已离线' });
    expect(await screen.findByText('远端已离线')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    f.emit(interaction(1));
    expect(screen.queryByRole('dialog')).toBeNull();
    f.emit({ type: 'ready', generation: 2 });
    f.emit(interaction(2));
    expect(await screen.findByRole('dialog', { name: '远端 Bot 想确认一下' })).toBeTruthy();
    f.emit({ type: 'disconnected', generation: 2 });
    expect(await screen.findByText('远端观察已断开，问题请求已过期；重新连接读取。')).toBeTruthy();
    f.emit({ type: 'ready', generation: 3 });
    await waitFor(() => expect(screen.queryByText('远端观察已断开，问题请求已过期；重新连接读取。')).toBeNull());
    f.emit(interaction(3));
    expect(await screen.findByRole('dialog', { name: '远端 Bot 想确认一下' })).toBeTruthy();
    f.eventFailure(new Error('事件流失败'));
    expect(await screen.findByText('事件流失败')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows a reconnecting notice instead of an error, disables the composer, and clears it on ready', async () => {
    const f = fixture();
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    await waitFor(() => expect(f.api.events).toHaveBeenCalled());
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(false);
    f.emit({ type: 'reconnecting', generation: 1, message: '远端观察暂时中断' });
    expect(await screen.findByText('远端观察暂时中断，正在自动重新连接…')).toBeTruthy();
    expect(screen.queryByText('远端连接已断开')).toBeNull();
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(true);
    f.emit({ type: 'ready', generation: 2 });
    await waitFor(() => expect(screen.queryByText('远端观察暂时中断，正在自动重新连接…')).toBeNull());
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(false);
  });
  it('resets the store on deployment identity change with custom and fallback stores', async () => {
    const f = fixture();
    const p = renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    const next = structuredClone(f.snapshot);
    next.deploymentId = 'new-deployment';
    next.data.roles = next.data.roles.slice(0, 1);
    f.snapshot = next;
    const replacement = new RemoteSessionStore(f.api);
    const onResetStore = vi.fn(() => replacement);
    p.rendered.rerender(<RemoteCreatePage {...p.props} onResetStore={onResetStore} refreshToken={1} />);
    await waitFor(() => expect(onResetStore).toHaveBeenCalled());
    await waitFor(() => expect(replacement.snapshot?.deploymentId).toBe('new-deployment'));
    await waitFor(() => expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).options).toHaveLength(2));

    cleanup();
    const f2 = fixture();
    const p2 = renderPage(f2);
    await screen.findByLabelText('给 Bot 发消息');
    const next2 = structuredClone(f2.snapshot);
    next2.deploymentId = 'fallback-deployment';
    next2.data.roles = next2.data.roles.slice(0, 1);
    f2.snapshot = next2;
    p2.rendered.rerender(<RemoteCreatePage {...p2.props} onResetStore={undefined} refreshToken={1} />);
    await waitFor(() => expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).options).toHaveLength(2));
  });

  it('surfaces unknown receipts, viewUnavailable and committed refreshes without snapshot', async () => {
    const f = fixture();
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    (f.api.action as any).mockResolvedValueOnce({ receipt: { operationId: 'x', action: 'conversation.chat', status: 'unknown' } });
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '保留待查' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    expect(await screen.findByText('操作尚未确认，请查询原操作；不要重发。')).toBeTruthy();
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe('保留待查');

    cleanup();
    const f2 = fixture();
    renderPage(f2);
    await screen.findByLabelText('给 Bot 发消息');
    (f2.api.action as any).mockResolvedValueOnce({
      receipt: { operationId: 'y', action: 'conversation.chat', status: 'committed', viewUnavailable: true },
      snapshot: structuredClone(f2.snapshot),
    });
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '已提交' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    expect(await screen.findByText('远端已接受，但视图暂不可用；请刷新，不要重新执行。')).toBeTruthy();

    cleanup();
    const f3 = fixture();
    renderPage(f3);
    await screen.findByLabelText('给 Bot 发消息');
    const before = (f3.api.snapshot as any).mock.calls.length;
    (f3.api.action as any).mockResolvedValueOnce({ receipt: { operationId: 'z', action: 'conversation.chat', status: 'committed' } });
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '无视图提交' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(f3.api.snapshot).toHaveBeenCalledTimes(before + 1));
    expect((f3.api.snapshot as any).mock.calls.at(-1)[0]).toBe('same-id');
  });

  it('falls back to global snapshot when target snapshot fails and keeps last confirmed when both fail', async () => {
    const f = fixture();
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    const before = (f.api.snapshot as any).mock.calls.length;
    (f.api.action as any).mockImplementationOnce(async (command: any) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'committed' },
    }));
    (f.api.snapshot as any).mockImplementation(async (id?: string) => {
      if (id === 'same-id') throw new Error('目标快照失败');
      return structuredClone(f.snapshot);
    });
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '回退全局' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect((f.api.snapshot as any).mock.calls.length).toBeGreaterThan(before));
    await waitFor(() => expect((f.api.snapshot as any).mock.calls.at(-1)[0]).toBeUndefined());

    cleanup();
    const f2 = fixture();
    renderPage(f2);
    await screen.findByLabelText('给 Bot 发消息');
    (f2.api.action as any).mockImplementationOnce(async (command: any) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'committed' },
    }));
    (f2.api.snapshot as any).mockRejectedValue(new Error('全部失败'));
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '保留确认' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(f2.api.action).toHaveBeenCalledTimes(1));
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe('');
  });

  it('fetches a fresh snapshot revision before submitting and fails when revision remains unknown', async () => {
    const f = fixture();
    f.snapshot.revisions = {};
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    (f.api.snapshot as any).mockImplementation(async () => {
      const next = structuredClone(f.snapshot);
      next.revisions['conversation:same-id'] = 2;
      return next;
    });
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '拉取版本' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.chat', conversationId: 'same-id', expectedRevision: 2,
    })));

    cleanup();
    const f2 = fixture();
    f2.snapshot.revisions = {};
    renderPage(f2);
    await screen.findByLabelText('给 Bot 发消息');
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '无法同步' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    expect(await screen.findByText('远端状态尚未同步，请重新读取后再试。')).toBeTruthy();
    expect(f2.api.action).not.toHaveBeenCalled();
  });

  it('surfaces brief digest failure and create rejection messages', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    addCreation(f.snapshot.data, { brief: uiBrief() });
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    fireEvent.click(await screen.findByRole('button', { name: '审阅并开始' }));
    const dialog = await screen.findByRole('dialog', { name: '审阅任务书' });
    vi.stubGlobal('crypto', {});
    fireEvent.click(within(dialog).getByRole('button', { name: '开始创作' }));
    expect(await screen.findByText('当前环境无法校验任务书摘要，请在受信浏览器中重新打开。')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: '审阅任务书' })).toBeTruthy();

    cleanup();
    vi.stubGlobal('crypto', webcrypto);
    const f2 = fixture();
    renderPage(f2);
    await screen.findByLabelText('给 Bot 发消息');
    (f2.api.action as any).mockImplementationOnce(async (command: any) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'rejected', error: { code: 'INVALID_STATE', message: '新建被拒绝' } },
      snapshot: structuredClone(f2.snapshot),
    }));
    fireEvent.click(screen.getByRole('button', { name: '新对话' }));
    expect(await screen.findByText('新建被拒绝')).toBeTruthy();
    await waitFor(() => expect((screen.getByRole('button', { name: '新对话' }) as HTMLButtonElement).disabled).toBe(false));
    (f2.api.action as any).mockImplementationOnce(async (command: any) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'rejected' },
      snapshot: structuredClone(f2.snapshot),
    }));
    fireEvent.click(screen.getByRole('button', { name: '新对话' }));
    expect(await screen.findByText('远端确定拒绝，可修改后重新提交。')).toBeTruthy();
  });

  it('auto-creates a conversation for the first Bot selection and moves the new draft', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const f = fixture();
    f.snapshot.data.conversations = [];
    f.snapshot.data.activeConversationId = null;
    f.snapshot.revisions = {};
    let createdId = '';
    (f.api.action as any).mockImplementation(async (command: any) => {
      if (command.action === 'conversation.create') {
        createdId = command.conversationId;
        return { receipt: { operationId: command.operationId, action: command.action, status: 'committed', result: { id: createdId } } };
      }
      if (command.action === 'conversation.bot.set') {
        const snap = structuredClone(f.snapshot);
        const conv = snap.data.conversations.find((item: any) => item.id === createdId);
        if (conv) conv.botId = command.payload.botId;
        snap.data.activeConversationId = createdId;
        snap.revisions['conversation:' + createdId] = 2;
        f.snapshot = snap;
        return { receipt: { operationId: command.operationId, action: command.action, status: 'committed' }, snapshot: snap };
      }
      return { receipt: { operationId: command.operationId, action: command.action, status: 'committed' }, snapshot: structuredClone(f.snapshot) };
    });
    (f.api.snapshot as any).mockImplementation(async (id?: string) => {
      const snap = structuredClone(f.snapshot);
      if (id === createdId && createdId && !snap.data.conversations.some((item: any) => item.id === createdId)) {
        snap.data.conversations.push(uiConversation({ id: createdId, title: '新建对话', botId: null, sessionId: '' }));
        snap.data.activeConversationId = createdId;
        snap.revisions['conversation:' + createdId] = 1;
        f.snapshot = snap;
      }
      return snap;
    });
    renderPage(f);
    const input = await screen.findByLabelText('给 Bot 发消息');
    fireEvent.change(input, { target: { value: '待迁移草稿' } });
    fireEvent.change(screen.getByLabelText('选择 Bot'), { target: { value: 'role-llm-research' } });
    await waitFor(() => expect((f.api.action as any).mock.calls.map((call: any) => call[0].action)).toEqual(['conversation.create', 'conversation.bot.set']));
    const createCommand = (f.api.action as any).mock.calls[0][0];
    expect(createCommand.conversationId).toBe(createCommand.payload.conversationId);
    const botCommand = (f.api.action as any).mock.calls[1][0];
    expect(botCommand.conversationId).toBe(createCommand.conversationId);
    expect(botCommand.payload).toEqual({ botId: 'role-llm-research' });
    await waitFor(() => expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe('待迁移草稿'));
  });

  it('discovers the authoritative creation when abandoning an unknown first turn', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    let creationId = '';
    (f.api.snapshot as any).mockImplementation(async () => {
      const snap = structuredClone(f.snapshot);
      const creation = addCreation(snap.data, { brief: uiBrief(), executedAt: 'now' });
      creationId = creation.id;
      snap.revisions['creation:' + creation.id] = 5;
      snap.terminations[creation.id] = { epoch: 2, requestedAt: 'now', abandonedAt: 'now' };
      return snap;
    });
    (f.api.action as any).mockImplementation(async (command: any) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'committed' as const },
      snapshot: structuredClone(f.snapshot),
    }));
    fireEvent.click(screen.getByRole('button', { name: '放弃本次创作' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: '放弃本次远端创作？' })).getByRole('button', { name: '确认' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'creation.abandon',
      conversationId: 'same-id',
      creationId,
      expectedRevision: 5,
      payload: { queue: 'discard' },
    })));
  });

  it('answers approval rejections with rejected outcome', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    renderPage(f);
    await screen.findByLabelText('给 Bot 发消息');
    f.emit({ type: 'interaction', interaction: { eventId: 'approval', agentId: 's', event: 'approval/request', generation: 1, request: { tool: '测试工具' } } });
    fireEvent.click(await screen.findByRole('button', { name: '拒绝' }));
    await waitFor(() => expect(f.api.answer).toHaveBeenCalledWith('approval', 'rejected', expect.any(String)));
  });

  it('renders the retryable error boundary fallback and recovers', async () => {
    const f = fixture();
    const original = f.snapshot;
    const malformed = structuredClone(original);
    malformed.data.roles = null as any;
    let calls = 0;
    (f.api.snapshot as any).mockImplementation(async () => {
      calls += 1;
      return calls === 1 ? malformed : structuredClone(original);
    });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderPage(f, { __initialCurrent: 'same-id' });
    expect(await screen.findByText('远端创作界面暂时无法显示')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '前往远端配置' }));
    expect(f.onManage).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: '重试当前页面' }));
    expect(await screen.findByText('远端创作界面暂时无法显示')).toBeTruthy();
    errorSpy.mockRestore();
  });
});
