// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { RemoteApi } from '../src/client/remote/api';
import type { RemoteCapabilities, RemoteCommand, RemoteHostConfig, RemoteHostsView, RemotePrepareProgress, RemoteRuntimeSnapshot, RemoteView } from '../src/shared/remote';
import { setUiConversation, uiSnapshot } from './client-support';

const ui = createClientPlugin(React);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const hostA: RemoteHostConfig = { id: 'host-a', name: '开发机', mode: 'managed', sshAlias: 'devbox' };
const capabilities: RemoteCapabilities = {
  protocol: 1,
  version: '0.28.3',
  deploymentId: 'remote-deployment',
  hostHash: 'host-hash',
  nodeVersion: '24.1.0',
  dshVersion: '0.4.0',
  runtimeOnly: true,
  activeWork: false,
};

function localFixture(data = uiSnapshot()) {
  const api = {
    snapshot: vi.fn(async () => structuredClone(data)),
    action: vi.fn(async () => ({ snapshot: structuredClone(data), result: {} })),
  };
  return { api, data };
}

function remoteFixture(options: { view?: RemoteView; hosts?: RemoteHostsView } = {}) {
  const view: RemoteView = options.view ?? { host: hostA, phase: 'ready', capabilities };
  const hosts: RemoteHostsView = options.hosts ?? { activeId: 'host-a', hosts: [{ host: hostA, active: true }] };
  const data = uiSnapshot();
  setUiConversation(data, { id: 'remote-conversation', sessionId: '' });
  const snapshot: RemoteRuntimeSnapshot = {
    data,
    revisions: { 'conversation:remote-conversation': 1 },
    terminations: {},
    deployments: {},
    deploymentId: 'remote-deployment',
  };
  let event: any;
  let follow: any;
  let prepareProgress: RemotePrepareProgress = { running: false, steps: { verify: { status: 'pending' }, node: { status: 'pending' }, upload: { status: 'pending' }, install: { status: 'pending' } } };
  const stop = vi.fn();
  const api: RemoteApi = {
    status: vi.fn(async () => structuredClone(view)),
    hosts: vi.fn(async () => structuredClone(hosts)),
    sshConfig: vi.fn(async () => ({ hosts: [] })),
    saveHost: vi.fn(async () => structuredClone(view)),
    activateHost: vi.fn(async () => {
      view.host = hostA;
      view.phase = 'disconnected';
      return structuredClone(view);
    }),
    removeHost: vi.fn(async () => structuredClone(view)),
    connect: vi.fn(async () => {
      view.phase = 'ready';
      view.capabilities = capabilities;
      return structuredClone(view);
    }),
    disconnect: vi.fn(async (): Promise<RemoteView> => {
      view.phase = 'disconnected';
      return structuredClone(view);
    }),
    prepare: vi.fn(async () => ({})),
    prepareProgress: vi.fn(async () => structuredClone(prepareProgress)),
    start: vi.fn(async () => ({})),
    upgrade: vi.fn(async () => ({})),
    deploy: vi.fn(async () => ({})),
    deploySources: vi.fn(async () => []),
    snapshot: vi.fn(async () => structuredClone(snapshot)),
    action: vi.fn(async (command: RemoteCommand) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'committed' as const },
      snapshot: structuredClone(snapshot),
    })),
    operation: vi.fn(async (operationId: string) => ({ operationId, action: 'conversation.chat', status: 'committed' as const })),
    sessionState: vi.fn(async () => ({ running: false })),
    readSession: vi.fn(async () => ({ records: [], hasMore: false })),
    updateQueue: vi.fn(async () => ({ accepted: true as const })),
    follow: vi.fn((_id: string, frame: any) => { follow = frame; return stop; }),
    events: vi.fn((receive: any) => { event = receive; return stop; }),
    answer: vi.fn(async () => ({})),
    artifactUrl: vi.fn((id: string, path: string, revision?: string, download?: boolean) => '/creator-studio/api/remote/artifact?' + new URLSearchParams({ creationId: id, path, revision: revision || '', download: download ? '1' : '0' })),
    artifactText: vi.fn(async () => '# 远端交付'),
    modelSources: vi.fn(async () => []),
    modelConfig: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    syncModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    setDefaultModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
  };
  return {
    api,
    view,
    hosts,
    snapshot,
    stop,
    frame: (value: any) => act(() => follow?.(value)),
    emit: (value: any) => act(() => event?.(value)),
    setPrepareProgress(next: RemotePrepareProgress) { prepareProgress = next; },
  };
}

function navButton(name: string | RegExp) {
  return within(screen.getByRole('navigation', { name: '工作区' })).getByRole('button', { name });
}

describe('unified shell edge coverage', () => {
  it('applies plugin slots, retains native sessions and refreshes the local snapshot', async () => {
    const local = localFixture();
    setUiConversation(local.data, { id: 'same-id', sessionId: 's' });
    local.api.snapshot.mockImplementation(async () => structuredClone(local.data));
    const remote = remoteFixture({ view: { host: null, phase: 'unconfigured' }, hosts: { activeId: null, hosts: [] } });
    const binding = {
      eventSource: { getSnapshot: () => ({ entries: [], hasMore: false }), subscribe: () => () => {} },
      session: { getSnapshot: () => ({ running: false }), subscribe: () => () => {} },
    };
    const ctx = {
      sessions: {
        list: { getSnapshot: () => ({ byId: { s: { id: 's' } } }) },
        retain: vi.fn(async () => ({ release: vi.fn(), ready: Promise.resolve(binding) })),
      },
      uiWorkspace: { openSession: vi.fn() },
      slots: {
        inject: vi.fn((_name: string, fn: any) => { fn(); }),
        register: vi.fn(() => null),
      },
    };
    const fresh = createClientPlugin(React);
    fresh.apply(ctx as any);
    render(<fresh.App __api={local.api} __remoteApi={remote.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    await waitFor(() => expect(ctx.sessions.retain).toHaveBeenCalledWith('s', { source: 'gateway', facets: { conversation: true } }));
    await waitFor(() => expect(local.api.snapshot).toHaveBeenCalledTimes(2), { timeout: 2000 });
    fireEvent.click(screen.getByRole('button', { name: '在 DSH 中打开' }));
    await waitFor(() => expect(ctx.uiWorkspace.openSession).toHaveBeenCalledWith('s'));
  });

  it('renders local unavailable states for roles and skills while loading and after failure', async () => {
    const remote = remoteFixture({ view: { host: null, phase: 'unconfigured' }, hosts: { activeId: null, hosts: [] } });
    const data = uiSnapshot();
    let resolveRoles: any;
    const rolesLocal = localFixture();
    rolesLocal.api.snapshot.mockImplementationOnce(() => new Promise(r => { resolveRoles = r; }));
    render(<ui.App __api={rolesLocal.api} __remoteApi={remote.api} __view="roles" />);
    expect(screen.getByText('Bot', { selector: '.cs-loadingTitle' })).toBeTruthy();
    expect(screen.getByText('正在打开本地工作区')).toBeTruthy();
    await act(async () => resolveRoles({ nope: true }));
    expect(await screen.findByText('没能打开工作区')).toBeTruthy();
    expect(screen.getByText('工作区数据格式不完整，请重新加载；如果仍失败，请重载页面或更新雕龙阁。')).toBeTruthy();
    rolesLocal.api.snapshot.mockResolvedValue(structuredClone(data));
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }));
    expect(await screen.findByRole('heading', { name: 'Bot' })).toBeTruthy();

    cleanup();
    const skillsLocal = localFixture();
    skillsLocal.api.snapshot.mockRejectedValueOnce(new Error('技能库失败'));
    render(<ui.App __api={skillsLocal.api} __remoteApi={remote.api} __view="skills" />);
    expect(await screen.findByText('技能库失败')).toBeTruthy();
    expect(screen.getByText('Skill', { selector: '.cs-loadingTitle' })).toBeTruthy();
    skillsLocal.api.snapshot.mockResolvedValue(structuredClone(data));
    fireEvent.click(screen.getByRole('button', { name: '重新加载' }));
    expect(await screen.findByRole('heading', { name: 'Skill' })).toBeTruthy();
  });

  it('dismisses toasts automatically and guards concurrent open-session requests', async () => {
    const local = localFixture();
    const remote = remoteFixture({ view: { host: null, phase: 'unconfigured' }, hosts: { activeId: null, hosts: [] } });
    const p = render(<ui.App __api={local.api} __remoteApi={remote.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: '刷新工作区' }));
    await act(async () => {});
    expect(screen.getByText('已刷新本地工作区。')).toBeTruthy();
    await act(async () => { await vi.advanceTimersByTimeAsync(3600); });
    expect(screen.queryByText('已刷新本地工作区。')).toBeNull();
    p.unmount();
    vi.useRealTimers();

    const local2 = localFixture();
    setUiConversation(local2.data, { id: 'same-id', sessionId: 's' });
    local2.api.snapshot.mockImplementation(async () => structuredClone(local2.data));
    let resolveOpen: any;
    const opener = vi.fn(() => new Promise<void>(r => { resolveOpen = r; }));
    render(<ui.App __api={local2.api} __remoteApi={remote.api} __openSession={opener} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    const open = screen.getByRole('button', { name: '在 DSH 中打开' });
    fireEvent.click(open);
    fireEvent.click(open);
    expect(await screen.findByText('正在打开 DSH 会话，请稍候。')).toBeTruthy();
    await act(async () => resolveOpen());
  });

  it('keeps preparing while switching pages and reports completion with a toast', async () => {
    const local = localFixture();
    const remote = remoteFixture({ view: { host: hostA, phase: 'disconnected' } });
    let finishPrepare: (value: any) => void = () => {};
    (remote.api.prepare as any).mockImplementationOnce(() => new Promise(resolve => { finishPrepare = resolve; }));
    remote.setPrepareProgress({ running: true, steps: { verify: { status: 'active', detail: '校验运行包并探测远端环境' }, node: { status: 'pending' }, upload: { status: 'pending' }, install: { status: 'pending' } } });
    render(<ui.App __api={local.api} __remoteApi={remote.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.click(navButton('远端'));
    await screen.findByRole('heading', { name: '远端配置' });
    fireEvent.click(await screen.findByRole('button', { name: '准备环境并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '准备环境并连接？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '准备并连接' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByRole('region', { name: '环境准备进度' })).toBeTruthy();
    fireEvent.click(navButton('Bot'));
    await screen.findByRole('heading', { name: 'Bot' });
    remote.setPrepareProgress({ running: false, finishedAt: 2, steps: { verify: { status: 'done', detail: '运行包与远端环境校验通过' }, node: { status: 'skipped', detail: '已有 Node 24.22.3，可复用' }, upload: { status: 'skipped', detail: '已有雕龙阁运行时包，无需重新上传' }, install: { status: 'skipped', detail: '已有 DSH 与雕龙阁插件，无需重新安装' } } });
    await act(async () => { finishPrepare({ ...remote.view, phase: 'ready', capabilities }); });
    expect(await screen.findByText('远端环境已准备并连接。')).toBeTruthy();
    fireEvent.click(navButton('远端'));
    expect(await screen.findByText('环境准备完成')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: '环境准备进度' }).getAttribute('aria-valuenow')).toBe('6');
    expect(screen.getByText('已有 DSH 与雕龙阁插件，无需重新安装')).toBeTruthy();
  });

  it('reports a background prepare failure with an error toast on another page', async () => {
    const local = localFixture();
    const remote = remoteFixture({ view: { host: hostA, phase: 'disconnected' } });
    let rejectPrepare: (error: Error) => void = () => {};
    (remote.api.prepare as any).mockImplementationOnce(() => new Promise((_, reject) => { rejectPrepare = reject; }));
    remote.setPrepareProgress({ running: true, steps: { verify: { status: 'active', detail: '校验运行包并探测远端环境' }, node: { status: 'pending' }, upload: { status: 'pending' }, install: { status: 'pending' } } });
    render(<ui.App __api={local.api} __remoteApi={remote.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.click(navButton('远端'));
    await screen.findByRole('heading', { name: '远端配置' });
    fireEvent.click(await screen.findByRole('button', { name: '准备环境并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '准备环境并连接？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '准备并连接' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(navButton('Bot'));
    await screen.findByRole('heading', { name: 'Bot' });
    await act(async () => { rejectPrepare(new Error('环境检查失败')); });
    expect(await screen.findByText('检查运行包与远端环境失败：环境检查失败')).toBeTruthy();
    fireEvent.click(navButton('远端'));
    expect(await screen.findByText('环境准备失败')).toBeTruthy();
  });
  it('guards a manual connect from the remote creation gate while preparation is running', async () => {
    const local = localFixture();
    const remote = remoteFixture({ view: { host: hostA, phase: 'disconnected' } });
    let finishPrepare: (value: any) => void = () => {};
    (remote.api.prepare as any).mockImplementationOnce(() => new Promise(resolve => { finishPrepare = resolve; }));
    remote.setPrepareProgress({ running: true, steps: { verify: { status: 'active', detail: '校验运行包并探测远端环境' }, node: { status: 'pending' }, upload: { status: 'pending' }, install: { status: 'pending' } } });
    render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    await screen.findByRole('button', { name: '连接并预检' });
    fireEvent.click(navButton('远端'));
    await screen.findByRole('heading', { name: '远端配置' });
    fireEvent.click(await screen.findByRole('button', { name: '准备环境并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '准备环境并连接？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '准备并连接' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(navButton('创作'));
    const gateButton = await screen.findByRole('button', { name: '连接并预检' });
    fireEvent.click(gateButton);
    expect(await screen.findByText('远端环境正在准备，请稍候；完成后会自动连接。')).toBeTruthy();
    expect(remote.api.connect).not.toHaveBeenCalled();
    remote.setPrepareProgress({ running: false, finishedAt: 2, steps: { verify: { status: 'done' }, node: { status: 'done' }, upload: { status: 'done' }, install: { status: 'done' } } });
    await act(async () => { finishPrepare({ ...remote.view, phase: 'disconnected' }); });
    await waitFor(() => expect(remote.api.connect).toHaveBeenCalledTimes(1));
  });
  it('refreshes remote config status with success and failure toasts', async () => {
    const local = localFixture();
    const remote = remoteFixture();
    render(<ui.App __api={local.api} __remoteApi={remote.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.click(navButton('远端'));
    await screen.findByRole('heading', { name: '远端配置' });
    await waitFor(() => expect(remote.api.modelConfig).toHaveBeenCalled());
    const snapshotCalls = (remote.api.snapshot as any).mock.calls.length;
    const modelCalls = (remote.api.modelConfig as any).mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: '刷新远端状态' }));
    expect(await screen.findByText('已刷新远端主机状态。')).toBeTruthy();
    await waitFor(() => expect((remote.api.snapshot as any).mock.calls.length).toBeGreaterThan(snapshotCalls));
    await waitFor(() => expect((remote.api.modelConfig as any).mock.calls.length).toBeGreaterThan(modelCalls));
    (remote.api.status as any).mockRejectedValueOnce(new Error('远端刷新失败'));
    fireEvent.click(screen.getByRole('button', { name: '刷新远端状态' }));
    expect(await screen.findByText('远端刷新失败')).toBeTruthy();
    (remote.api.status as any).mockRejectedValueOnce('字符串失败');
    fireEvent.click(screen.getByRole('button', { name: '刷新远端状态' }));
    expect(await screen.findByText('刷新远端失败。')).toBeTruthy();
  });

  it('refreshes remote creation and resets the store on deployment change', async () => {
    const local = localFixture();
    const remote = remoteFixture();
    render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    remote.snapshot.deploymentId = 'new-deployment';
    remote.snapshot.data.roles = remote.snapshot.data.roles.slice(0, 1);
    fireEvent.click(screen.getByRole('button', { name: '刷新远端状态' }));
    expect(await screen.findByText('已刷新远端状态。')).toBeTruthy();
    await waitFor(() => expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).options).toHaveLength(2));
  });

  it('re-enters a remote workspace from the Host cached snapshot without the full-screen loading gate', async () => {
    const local = localFixture();
    const remote = remoteFixture();
    remote.view.runtime = remote.snapshot;
    const first = render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    first.unmount();
    let resolveSnapshot: any;
    (remote.api.snapshot as any).mockImplementationOnce(() => new Promise(r => { resolveSnapshot = r; }));
    render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    expect(await screen.findByRole('textbox', { name: '给 Bot 发消息' })).toBeTruthy();
    expect(screen.queryByText('正在读取远端工作区')).toBeNull();
    expect(screen.getByText('之前的创作对话')).toBeTruthy();
    expect(remote.api.snapshot).toHaveBeenCalled();
    await act(async () => resolveSnapshot(structuredClone(remote.snapshot)));
  });

  it('shows the cached remote workspace while the shell auto-reconnects to a known host', async () => {
    const local = localFixture();
    const remote = remoteFixture();
    remote.view.runtime = remote.snapshot;
    remote.view.phase = 'connecting';
    remote.view.message = '正在连接远端…';
    render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    expect(await screen.findByRole('textbox', { name: '给 Bot 发消息' })).toBeTruthy();
    expect(screen.queryByText('开发机 · 连接中')).toBeNull();
    expect(screen.getByText('正在连接远端… 已显示上次确认的内容。')).toBeTruthy();
    expect((screen.getByRole('textbox', { name: '给 Bot 发消息' }) as HTMLTextAreaElement).disabled).toBe(true);
  });


  it('restores the cached remote workspace after a Host restart when status has no runtime snapshot', async () => {
    const local = localFixture();
    const remote = remoteFixture();
    remote.view.runtime = remote.snapshot;
    const first = render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    first.unmount();
    remote.view.runtime = undefined;
    remote.view.phase = 'connecting';
    remote.view.message = '正在连接远端…';
    render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    expect(await screen.findByRole('textbox', { name: '给 Bot 发消息' })).toBeTruthy();
    expect(screen.getByText('正在连接远端… 已显示上次确认的内容。')).toBeTruthy();
    expect(screen.queryByText('正在读取远端工作区')).toBeNull();
  });
  it('keeps remote messages and avoids the empty-session notice when switching sidebar pages', async () => {
    const local = localFixture();
    const remote = remoteFixture();
    remote.snapshot.data.conversations[0].sessionId = 's';
    render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    await waitFor(() => expect(remote.api.follow).toHaveBeenCalled());
    remote.frame({ type: 'snapshot', records: [{ type: 'event', event: { type: 'assistant/message', seq: 1, data: { message: { content: [{ type: 'text', text: '侧栏切换前的远端消息' }] } } } }] });
    expect(await screen.findByText('侧栏切换前的远端消息')).toBeTruthy();
    fireEvent.click(navButton('Bot'));
    await screen.findByRole('heading', { name: 'Bot' });
    fireEvent.click(navButton('创作'));
    expect(await screen.findByText('侧栏切换前的远端消息')).toBeTruthy();
    expect(screen.queryByText('这段对话还没有可显示的消息；如果刚刚发送，请稍候或重新读取。')).toBeNull();
  });

  it('navigates from the remote gate to config and uses the connected host for creation', async () => {
    const local = localFixture();
    const remote = remoteFixture({ view: { host: hostA, phase: 'disconnected' } });
    render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    expect(await screen.findByRole('button', { name: '连接并预检' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '管理远端…' }));
    expect(await screen.findByRole('heading', { name: '远端配置' })).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: '连接并预检' }));
    expect(await screen.findByRole('button', { name: '用此主机创作' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '用此主机创作' }));
    expect(await screen.findByRole('textbox', { name: '给 Bot 发消息' })).toBeTruthy();
  });

  it('connects from the remote creation gate and enters the shared workspace', async () => {
    const local = localFixture();
    const remote = remoteFixture({ view: { host: hostA, phase: 'disconnected' } });
    render(<ui.App __api={local.api} __remoteApi={remote.api} __initialLocation="remote" />);
    fireEvent.click(await screen.findByRole('button', { name: '连接并预检' }));
    await waitFor(() => expect(remote.api.connect).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('textbox', { name: '给 Bot 发消息' })).toBeTruthy();
  });

  it('shows the retryable page error boundary and reloads the page', async () => {
    const data = uiSnapshot();
    setUiConversation(data, { id: 'same-id', botId: 'role-llm-research', sessionId: '' });
    const role = data.roles.find(item => item.id === 'role-llm-research')!;
    (role as any).skillIds = null;
    const local = localFixture(data);
    local.api.snapshot.mockImplementation(async () => structuredClone(data));
    const remote = remoteFixture({ view: { host: null, phase: 'unconfigured' }, hosts: { activeId: null, hosts: [] } });
    const reload = vi.fn();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ui.App __api={local.api} __remoteApi={remote.api} __reload={reload} />);
    expect(await screen.findByText('当前页面暂时无法显示')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试当前页面' }));
    expect(await screen.findByText('当前页面暂时无法显示')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重新加载页面' }));
    expect(reload).toHaveBeenCalledTimes(1);
    errorSpy.mockRestore();
  });
});
