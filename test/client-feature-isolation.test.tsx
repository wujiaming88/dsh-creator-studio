// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { RemoteApi } from '../src/client/remote/api';
import type { RemoteCapabilities, RemoteCommand, RemoteHostConfig, RemoteHostsView, RemoteRuntimeSnapshot, RemoteView } from '../src/shared/remote';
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

function localFixture() {
  const data = uiSnapshot();
  const api = {
    snapshot: vi.fn(async () => structuredClone(data)),
    action: vi.fn(async () => ({ snapshot: structuredClone(data), result: {} })),
  };
  return { api, data };
}

function remoteFixture(overrides: Partial<RemoteApi> = {}) {
  let view: RemoteView = { host: null, phase: 'unconfigured' };
  let hosts: RemoteHostsView = {
    activeId: null,
    hosts: [{ host: hostA, active: false }, { host: hostB, active: false }],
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
      view = { host: structuredClone(entry.host), phase: 'disconnected' };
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
    ...overrides,
  };
  return { api, snapshot, get view() { return view; }, get hosts() { return hosts; } };
}

function workspaceNav() {
  return screen.getByRole('navigation', { name: '工作区' });
}

function navButton(name: string | RegExp) {
  return within(workspaceNav()).getByRole('button', { name });
}

function locationTrigger() {
  return screen.getByRole('button', { name: /^工作位置：/ });
}

describe('unified shell and work location', () => {
  it('renders one 雕龙阁 shell with four sidebar sections and no old local/remote feature switch', async () => {
    const local = localFixture();
    const remote = remoteFixture();
    render(<ui.App __api={local.api} __remoteApi={remote.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });

    expect(screen.getAllByRole('complementary', { name: '雕龙阁 导航' })).toHaveLength(1);
    expect(document.querySelectorAll('.cs-shell')).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: '返回创作入口' })).toHaveLength(1);
    const nav = workspaceNav();
    expect(within(nav).getAllByRole('button').map(button => button.textContent?.trim())).toEqual(['创作', 'Bot', 'Skill', '远端']);
    expect(nav.querySelectorAll('.cs-navItem')).toHaveLength(4);
    for (const label of ['创作', 'Bot', 'Skill', '远端']) {
      expect(within(nav).getByRole('button', { name: label })).toBeTruthy();
    }
    expect(navButton('创作').getAttribute('aria-current')).toBe('page');
    expect(navButton('远端').getAttribute('aria-current')).toBeNull();

    expect(screen.queryByRole('navigation', { name: '创作功能' })).toBeNull();
    expect(screen.queryByRole('button', { name: '本地创作' })).toBeNull();
    expect(screen.queryByRole('button', { name: '远端创作' })).toBeNull();
    expect(screen.queryByRole('group', { name: /本地创作|远端创作/ })).toBeNull();
    expect(screen.queryByText('本地创作')).toBeNull();
    expect(screen.queryByText('远端创作')).toBeNull();
    expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：此计算机');
  });

  it('can start on the remote config section without removing the unified navigation', async () => {
    const local = localFixture();
    const remote = remoteFixture();
    render(<ui.App __api={local.api} __remoteApi={remote.api} __initialFeature="remote" />);
    expect(await screen.findByRole('heading', { name: '远端配置' })).toBeTruthy();
    expect(within(workspaceNav()).getAllByRole('button')).toHaveLength(4);
    expect(navButton('远端').getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('button', { name: '本地创作' })).toBeNull();
    expect(screen.queryByRole('button', { name: '远端创作' })).toBeNull();
    fireEvent.click(navButton('创作'));
    expect(await screen.findByRole('textbox', { name: '给 Bot 发消息' })).toBeTruthy();
    expect(navButton('创作').getAttribute('aria-current')).toBe('page');
  });

  it('selects a saved remote host with activateHost/connect and preserves the local draft after switching back', async () => {
    const local = localFixture();
    const remote = remoteFixture();
    render(<ui.App __api={local.api} __remoteApi={remote.api} />);
    const input = await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.change(input, { target: { value: '本地未发草稿' } });

    fireEvent.click(locationTrigger());
    const menu = await screen.findByRole('dialog', { name: '工作位置' });
    expect(within(menu).getByRole('button', { name: /^此计算机/ }).getAttribute('aria-pressed')).toBe('true');
    expect(within(menu).getByRole('button', { name: /^SSH/ })).toBeTruthy();
    expect(within(menu).getByRole('button', { name: '管理远端…' })).toBeTruthy();
    fireEvent.click(within(menu).getByRole('button', { name: /^SSH/ }));
    const hosts = within(menu).getByRole('group', { name: '远端主机' });
    expect(within(hosts).getByRole('button', { name: /^开发机/ })).toBeTruthy();
    expect(within(hosts).getByRole('button', { name: /^受信服务/ })).toBeTruthy();

    fireEvent.click(within(hosts).getByRole('button', { name: /^开发机/ }));
    await waitFor(() => expect(remote.api.activateHost).toHaveBeenCalledWith('host-a'));
    await waitFor(() => expect(remote.api.connect).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：SSH · 开发机'));
    await waitFor(() => expect(screen.queryByDisplayValue('本地未发草稿')).toBeNull());
    expect(local.api.action).not.toHaveBeenCalled();

    const remoteInput = await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    expect((remoteInput as HTMLTextAreaElement).value).toBe('');
    fireEvent.change(remoteInput, { target: { value: '远端未发草稿' } });

    fireEvent.click(locationTrigger());
    const reopened = await screen.findByRole('dialog', { name: '工作位置' });
    fireEvent.click(within(reopened).getByRole('button', { name: /^此计算机/ }));
    await waitFor(() => expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：此计算机'));
    const restored = await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    expect((restored as HTMLTextAreaElement).value).toBe('本地未发草稿');
    expect(local.api.snapshot).toHaveBeenCalledTimes(1);
    expect(local.api.action).not.toHaveBeenCalled();

    fireEvent.click(locationTrigger());
    const reopenedRemote = await screen.findByRole('dialog', { name: '工作位置' });
    fireEvent.click(within(reopenedRemote).getByRole('button', { name: /^SSH/ }));
    fireEvent.click(within(within(reopenedRemote).getByRole('group', { name: '远端主机' })).getByRole('button', { name: /^开发机/ }));
    await waitFor(() => expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：SSH · 开发机'));
    await waitFor(() => expect((screen.getByRole('textbox', { name: '给 Bot 发消息' }) as HTMLTextAreaElement).value).toBe('远端未发草稿'));
    expect(remote.api.activateHost).toHaveBeenCalledTimes(1);
    expect(remote.api.connect).toHaveBeenCalledTimes(1);
  });

  it('keeps the sidebar, work location picker and remote config usable when the local snapshot fails', async () => {
    const local = localFixture();
    local.api.snapshot.mockRejectedValue(new Error('本地库损坏'));
    const remote = remoteFixture();
    render(<ui.App __api={local.api} __remoteApi={remote.api} />);
    await screen.findByText('本地库损坏');

    expect(within(workspaceNav()).getAllByRole('button')).toHaveLength(4);
    expect(locationTrigger().getAttribute('aria-label')).toBe('工作位置：此计算机');
    fireEvent.click(locationTrigger());
    const menu = await screen.findByRole('dialog', { name: '工作位置' });
    expect(within(menu).getByRole('button', { name: /^此计算机/ })).toBeTruthy();
    expect(within(menu).getByRole('button', { name: /^SSH/ })).toBeTruthy();
    expect(within(menu).getByRole('button', { name: '管理远端…' })).toBeTruthy();

    fireEvent.click(navButton('远端'));
    expect(await screen.findByRole('heading', { name: '远端配置' })).toBeTruthy();
    expect(await screen.findByText('开发机')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '已保存主机' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '从本机 SSH 配置发现' })).toBeTruthy();
    expect((await screen.findAllByText('devbox')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: '刷新状态' })).toBeNull();
    expect(screen.getByRole('button', { name: '添加主机' }).closest('.cs-remoteHostsPane')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '添加主机' }));
    expect(await screen.findByRole('dialog', { name: '添加远端主机' })).toBeTruthy();
    expect(screen.getByLabelText('显示名称')).toBeTruthy();
    expect(screen.getByLabelText('主机地址')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog', { name: '添加远端主机' })).toBeNull();

    fireEvent.click(navButton('创作'));
    expect(await screen.findByText('本地库损坏')).toBeTruthy();
    expect(locationTrigger()).toBeTruthy();
    expect(remote.api.snapshot).not.toHaveBeenCalled();
  });

  it('keeps local creation usable when the remote API and remote state fail', async () => {
    const local = localFixture();
    const remote = remoteFixture({
      status: vi.fn(async () => { throw new Error('远端暂不可达'); }),
      hosts: vi.fn(async () => { throw new Error('远端暂不可达'); }),
      sshConfig: vi.fn(async () => { throw new Error('SSH 不可读'); }),
    });
    render(<ui.App __api={local.api} __remoteApi={remote.api} />);
    const input = await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.change(input, { target: { value: '本地仍可用' } });
    expect(screen.queryByText('远端暂不可达')).toBeNull();
    expect(local.api.snapshot).toHaveBeenCalledTimes(1);

    fireEvent.click(navButton('远端'));
    expect(await screen.findByRole('heading', { name: '远端配置' })).toBeTruthy();
    expect(await screen.findByText('远端暂不可达')).toBeTruthy();
    expect(await screen.findByText('SSH 不可读')).toBeTruthy();
    expect(screen.getByRole('button', { name: '重试读取' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '重新读取 SSH 配置' })).toBeTruthy();

    fireEvent.click(navButton('创作'));
    const restored = await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    expect((restored as HTMLTextAreaElement).value).toBe('本地仍可用');
    expect(local.api.action).not.toHaveBeenCalled();
  });

  it('removes the old standalone remote creation UI from the remote config page', async () => {
    const local = localFixture();
    const remote = remoteFixture({
      status: vi.fn(async () => ({
        host: hostA,
        phase: 'ready' as const,
        capabilities,
      })),
      hosts: vi.fn(async () => ({ activeId: 'host-a', hosts: [{ host: hostA, active: true }] })),
      activateHost: vi.fn(async () => ({ host: hostA, phase: 'ready' as const, capabilities })),
    });
    render(<ui.App __api={local.api} __remoteApi={remote.api} />);
    await screen.findByRole('textbox', { name: '给 Bot 发消息' });
    fireEvent.click(navButton('远端'));
    expect(await screen.findByRole('heading', { name: '远端配置' })).toBeTruthy();

    expect(screen.queryByRole('heading', { name: '独立远端配置' })).toBeNull();
    expect(screen.queryByRole('heading', { name: '远端创作' })).toBeNull();
    expect(screen.queryByRole('textbox', { name: '给远端 Bot 发消息' })).toBeNull();
    expect(screen.queryByLabelText('远端会话模型')).toBeNull();
    expect(screen.queryByRole('button', { name: '连接配置' })).toBeNull();
    expect(screen.queryByRole('button', { name: '远端任务与交付' })).toBeNull();
    expect(screen.queryByRole('button', { name: '加载本地模板' })).toBeNull();
    expect(screen.queryByRole('button', { name: '保存配置' })).toBeNull();
    expect(screen.queryByRole('button', { name: '远端 Bot' })).toBeNull();
    expect(screen.getByRole('heading', { name: '当前主机' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '已保存主机' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: '远端 Bot 运行副本' })).toBeTruthy();
    expect(remote.api.snapshot).toHaveBeenCalled();
  });
});
