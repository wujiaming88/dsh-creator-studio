// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { RemoteApiError } from '../src/client/remote/api';
import type { RemoteApi } from '../src/client/remote/api';
import type {
  RemoteCapabilities, RemoteCommand, RemoteHostConfig, RemoteHostsView,
  RemoteRuntimeSnapshot, RemoteView,
} from '../src/shared/remote';
import { setUiConversation, uiSnapshot } from './client-support';

const ui = createClientPlugin(React);

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const hostA: RemoteHostConfig = { id: 'host-a', name: '开发机', mode: 'managed', sshAlias: 'devbox' };
const hostB: RemoteHostConfig = { id: 'host-b', name: '受信服务', mode: 'external', url: 'https://trusted.example' };
const hostC: RemoteHostConfig = { id: 'host-c', name: '无地址主机', mode: 'managed' };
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

function setup(options: {
  hosts?: RemoteHostConfig[];
  view?: RemoteView;
  activatePhase?: 'ready' | 'disconnected';
} = {}) {
  const localData = uiSnapshot();
  const local = {
    snapshot: vi.fn(async () => structuredClone(localData)),
    action: vi.fn(async () => ({ snapshot: structuredClone(localData), result: {} })),
  };
  let view: RemoteView = options.view ?? { host: null, phase: 'unconfigured' };
  let hosts: RemoteHostsView = {
    activeId: null,
    hosts: (options.hosts ?? [hostA]).map(host => ({ host, active: false })),
  };
  const remoteData = uiSnapshot();
  setUiConversation(remoteData, { id: 'remote-conversation', sessionId: '' });
  const snapshot: RemoteRuntimeSnapshot = {
    data: remoteData,
    revisions: { 'conversation:remote-conversation': 1 },
    terminations: {},
    deployments: {},
    deploymentId: 'remote-deployment',
  };
  const api: RemoteApi = {
    status: vi.fn(async () => structuredClone(view)),
    hosts: vi.fn(async () => structuredClone(hosts)),
    sshConfig: vi.fn(async () => ({ hosts: [{ alias: 'devbox', hostName: '10.0.0.2', user: 'dev' }] })),
    saveHost: vi.fn(async () => structuredClone(view)),
    activateHost: vi.fn(async (id: string) => {
      const entry = hosts.hosts.find(item => item.host.id === id);
      if (!entry) throw new Error('找不到主机');
      hosts = { activeId: id, hosts: hosts.hosts.map(item => ({ ...item, active: item.host.id === id })) };
      view = { host: structuredClone(entry.host), phase: options.activatePhase === 'ready' ? 'ready' : 'disconnected' };
      if (view.phase === 'ready') view = { ...view, capabilities };
      return structuredClone(view);
    }),
    removeHost: vi.fn(async () => structuredClone(view)),
    connect: vi.fn(async () => {
      view = { ...view, phase: 'ready', capabilities };
      return structuredClone(view);
    }),
    disconnect: vi.fn(async (): Promise<RemoteView> => ({ ...view, phase: 'disconnected' })),
    prepare: vi.fn(async () => ({})),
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
    follow: vi.fn(() => () => {}),
    events: vi.fn(() => () => {}),
    answer: vi.fn(async () => ({})),
    artifactUrl: (id: string, path: string, revision?: string, download?: boolean) =>
      '/creator-studio/api/remote/artifact?' + new URLSearchParams({ creationId: id, path, revision: revision || '', download: download ? '1' : '0' }),
    artifactText: vi.fn(async () => '# 远端交付'),
    modelSources: vi.fn(async () => []),
    modelConfig: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    syncModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    setDefaultModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
  };
  return { local, api, snapshot, get view() { return view; }, get hosts() { return hosts; } };
}

function locationTrigger() {
  return screen.getByRole('button', { name: /^工作位置：/ });
}

describe('work location picker', () => {
  it('opens an accessible dialog with local, SSH hosts and manage entry, and closes with Escape or outside click', async () => {
    const f = setup({ hosts: [hostA, hostB, hostC] });
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });

    const trigger = locationTrigger();
    expect(trigger.getAttribute('aria-label')).toBe('工作位置：此计算机');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('title')).toBe('选择新对话的工作位置');

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    let menu = screen.getByRole('dialog', { name: '工作位置' });
    expect(within(menu).getByText('工作位置')).toBeTruthy();
    const localOption = within(menu).getByRole('button', { name: /^此计算机/ });
    expect(localOption.getAttribute('aria-pressed')).toBe('true');
    expect(within(localOption).getByText('本机 DSH 与本地工作区')).toBeTruthy();

    const sshRow = within(menu).getByRole('button', { name: /^SSH/ });
    expect(sshRow.getAttribute('aria-expanded')).toBe('false');
    expect(sshRow.getAttribute('aria-controls')).toBe('cs-workLocationSshList');
    expect(within(sshRow).getByText('3 台已保存主机')).toBeTruthy();
    expect(within(menu).getByRole('button', { name: '管理远端…' })).toBeTruthy();
    fireEvent.click(within(menu).getByLabelText('切换工作位置说明'));
    expect(screen.getByText('切换工作位置不会移动或复制已有对话；旧主机的任务会继续运行。')).toBeTruthy();

    fireEvent.click(sshRow);
    expect(sshRow.getAttribute('aria-expanded')).toBe('true');
    const hostGroup = within(menu).getByRole('group', { name: '远端主机' });
    const devbox = within(hostGroup).getByRole('button', { name: /^开发机/ });
    expect(devbox.getAttribute('aria-pressed')).toBe('false');
    expect(within(devbox).getByText(/devbox · 未连接/)).toBeTruthy();
    expect(within(hostGroup).getByRole('button', { name: /^受信服务/ })).toBeTruthy();
    const unnamed = within(hostGroup).getByRole('button', { name: /^无地址主机/ });
    expect(within(unnamed).getByText(/远端主机 · 未连接/)).toBeTruthy();

    fireEvent.mouseDown(within(menu).getByText('工作位置'));
    expect(screen.getByRole('dialog', { name: '工作位置' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getByRole('dialog', { name: '工作位置' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: '工作位置' })).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    menu = screen.getByRole('dialog', { name: '工作位置' });
    expect(menu).toBeTruthy();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('dialog', { name: '工作位置' })).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('selects a saved host, activates and connects when needed, switches location and exposes the active host state', async () => {
    const f = setup({ hosts: [hostA], activatePhase: 'disconnected' });
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    const input = await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.change(input, { target: { value: '本地未发草稿' } });

    fireEvent.click(locationTrigger());
    const menu = screen.getByRole('dialog', { name: '工作位置' });
    const hostGroup = within(menu).getByRole('group', { name: '远端主机' });
    fireEvent.click(within(hostGroup).getByRole('button', { name: /^开发机/ }));

    await waitFor(() => expect(f.api.activateHost).toHaveBeenCalledWith('host-a'));
    await waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：SSH · 开发机'));
    expect(screen.queryByDisplayValue('本地未发草稿')).toBeNull();
    expect(f.local.action).not.toHaveBeenCalled();

    fireEvent.click(locationTrigger());
    const reopened = await screen.findByRole('dialog', { name: '工作位置' });
    expect(within(reopened).getByRole('button', { name: /^此计算机/ }).getAttribute('aria-pressed')).toBe('false');
    expect(within(reopened).getByRole('button', { name: /^SSH/ }).getAttribute('aria-expanded')).toBe('true');
    const activeHost = within(within(reopened).getByRole('group', { name: '远端主机' })).getByRole('button', { name: /^开发机/ });
    expect(activeHost.getAttribute('aria-pressed')).toBe('true');
    expect(within(activeHost).getByText(/devbox · 已就绪/)).toBeTruthy();
  });

  it('does not reconnect when activateHost already returns a ready view', async () => {
    const f = setup({ hosts: [hostA], activatePhase: 'ready' });
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.click(locationTrigger());
    fireEvent.click(within(screen.getByRole('group', { name: '远端主机' })).getByRole('button', { name: /^开发机/ }));
    await waitFor(() => expect(f.api.activateHost).toHaveBeenCalledWith('host-a'));
    await waitFor(() => expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：SSH · 开发机'));
    expect(f.api.connect).not.toHaveBeenCalled();
  });

  it('keeps the local draft and avoids remote work when choosing 此计算机', async () => {
    const f = setup({ hosts: [hostA] });
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    const input = await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.change(input, { target: { value: '继续写本地' } });
    fireEvent.click(locationTrigger());
    fireEvent.click(within(screen.getByRole('dialog', { name: '工作位置' })).getByRole('button', { name: /^此计算机/ }));
    expect(screen.queryByRole('dialog', { name: '工作位置' })).toBeNull();
    expect((screen.getByRole('textbox', { name: '给 Bot 发消息' }) as HTMLTextAreaElement).value).toBe('继续写本地');
    expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：此计算机');
    expect(f.api.activateHost).not.toHaveBeenCalled();
    expect(f.api.connect).not.toHaveBeenCalled();
    expect(f.local.snapshot).toHaveBeenCalledTimes(1);
  });

  it('offers the remote config entry when there are no saved hosts and navigates through manage remote', async () => {
    const f = setup({ hosts: [] });
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.click(locationTrigger());
    let menu = screen.getByRole('dialog', { name: '工作位置' });
    const sshRow = within(menu).getByRole('button', { name: /^SSH/ });
    expect(within(sshRow).getByText('还没有配置主机')).toBeTruthy();
    fireEvent.click(sshRow);
    const group = within(menu).getByRole('group', { name: '远端主机' });
    expect(within(group).getByText('还没有配置远端主机。连接使用本机 SSH 配置或手动添加主机。')).toBeTruthy();
    expect(within(group).queryByRole('button')).toBeNull();

    fireEvent.click(within(menu).getByRole('button', { name: '管理远端…' }));
    expect(screen.queryByRole('dialog', { name: '工作位置' })).toBeNull();
    expect(await screen.findByRole('heading', { name: '远端配置' })).toBeTruthy();
    expect(within(screen.getByRole('navigation', { name: '工作区' })).getByRole('button', { name: '远端' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('heading', { name: '当前主机' })).toBeTruthy();
    expect(screen.getByText('还没有当前主机')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: '手动添加主机' }).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: '添加主机' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '手动添加主机' }));
    menu = await screen.findByRole('dialog', { name: '添加远端主机' });
    expect(within(menu).getByLabelText('显示名称')).toBeTruthy();
    expect(within(menu).getByLabelText('主机地址')).toBeTruthy();
    expect(within(menu).getByLabelText('用户名')).toBeTruthy();
    expect(within(menu).getByLabelText('端口')).toBeTruthy();
    expect(within(menu).getByLabelText('身份文件')).toBeTruthy();
  });

  it('closes the picker and disables the trigger while a host switch is busy', async () => {
    const f = setup({ hosts: [hostA] });
    let resolveActivate: any;
    (f.api.activateHost as any).mockImplementation(() => new Promise(r => { resolveActivate = r; }));
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.click(locationTrigger());
    expect(screen.getByRole('dialog', { name: '工作位置' })).toBeTruthy();
    fireEvent.click(within(screen.getByRole('group', { name: '远端主机' })).getByRole('button', { name: /^开发机/ }));

    await waitFor(() => expect((locationTrigger() as HTMLButtonElement).disabled).toBe(true));
    expect(screen.queryByRole('dialog', { name: '工作位置' })).toBeNull();
    expect(locationTrigger().getAttribute('aria-expanded')).toBe('false');

    await act(async () => {
      resolveActivate({ host: hostA, phase: 'ready', capabilities });
    });
    await waitFor(() => expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：SSH · 开发机'));
    expect((locationTrigger() as HTMLButtonElement).disabled).toBe(false);
  });

  it('shows the SSH trigger fallback when remote location has no active host', async () => {
    const f = setup({ hosts: [], view: { host: null, phase: '' as any } });
    render(<ui.App __api={f.local} __remoteApi={f.api} __initialLocation="remote" />);
    expect(await screen.findByText('还没有配置远端主机')).toBeTruthy();
    const trigger = locationTrigger();
    expect(trigger.getAttribute('aria-label')).toBe('工作位置：SSH');
    expect(within(trigger).getByText('SSH')).toBeTruthy();
    fireEvent.click(trigger);
    const menu = await screen.findByRole('dialog', { name: '工作位置' });
    expect(within(menu).getByRole('button', { name: /^SSH/ }).getAttribute('aria-expanded')).toBe('true');
    expect(within(menu).getByText('还没有配置远端主机。连接使用本机 SSH 配置或手动添加主机。')).toBeTruthy();
  });

  it('restores the last remote work location and reconnects to the latest conversation', async () => {
    window.localStorage.setItem('creator-studio.work-location', 'remote');
    const f = setup({ hosts: [hostA], view: { host: hostA, phase: 'disconnected' } });
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    await waitFor(() => expect(f.api.connect).toHaveBeenCalled());
    await waitFor(() => expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：SSH · 开发机'));
    expect(await screen.findByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
  });

  it('auto-connects at startup with a bounded retry after a transient network failure', async () => {
    window.localStorage.setItem('creator-studio.work-location', 'remote');
    const f = setup({ hosts: [hostA], view: { host: hostA, phase: 'disconnected' } });
    let attempts = 0;
    (f.api.connect as any).mockImplementation(async () => {
      attempts++;
      if (attempts === 1) throw new RemoteApiError('网络不可达', 'NETWORK_ERROR');
      return { host: hostA, phase: 'ready', capabilities };
    });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      render(<ui.App __api={f.local} __remoteApi={f.api} />);
      await act(async () => { await vi.advanceTimersByTimeAsync(0); });
      expect(f.api.connect).toHaveBeenCalledTimes(1);
      expect(screen.getByText('网络暂时不可用，正在自动重试（2/3）…')).toBeTruthy();
      expect(screen.queryByRole('button', { name: '连接并预检' })).toBeNull();
      await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
      await act(async () => { await vi.advanceTimersByTimeAsync(0); });
      expect(f.api.connect).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('restores a ready remote workspace without connecting again', async () => {
    window.localStorage.setItem('creator-studio.work-location', 'remote');
    const f = setup({ hosts: [hostA], view: { host: hostA, phase: 'ready', capabilities } });
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    expect(await screen.findByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
    expect(f.api.connect).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: '连接并预检' })).toBeNull();
  });

  it('keeps remote observation connected across page navigation without another connect', async () => {
    window.localStorage.setItem('creator-studio.work-location', 'remote');
    const f = setup({ hosts: [hostA], view: { host: hostA, phase: 'disconnected' } });
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    await waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
    const nav = screen.getByRole('navigation', { name: '工作区' });
    fireEvent.click(within(nav).getByRole('button', { name: 'Bot' }));
    await screen.findByRole('heading', { name: 'Bot' });
    fireEvent.click(within(nav).getByRole('button', { name: 'Skill' }));
    await screen.findByRole('heading', { name: 'Skill' });
    fireEvent.click(within(nav).getByRole('button', { name: '远端' }));
    await screen.findByRole('heading', { name: '远端配置' });
    fireEvent.click(within(nav).getByRole('button', { name: '创作' }));
    expect(await screen.findByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: '连接并预检' })).toBeNull();
    expect(f.api.connect).toHaveBeenCalledTimes(1);
  });

  it('falls back to local when the stored remote host no longer exists', async () => {
    window.localStorage.setItem('creator-studio.work-location', 'remote');
    const f = setup({ hosts: [], view: { host: null, phase: 'unconfigured' } });
    render(<ui.App __api={f.local} __remoteApi={f.api} />);
    await waitFor(() => expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：此计算机'));
    expect(window.localStorage.getItem('creator-studio.work-location')).toBe('local');
  });
});
