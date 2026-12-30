// @vitest-environment jsdom
import React from 'react';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createCore } from '../src/client/core';
import { createRemoteConfigPage } from '../src/client/remote/config-page';
import { RemoteApiError } from '../src/client/remote/api';
import {
  AUTO_CONNECT_MAX_ATTEMPTS, AUTO_RECOVERY_INTERVAL_MS, RemoteControlStore,
  connectFailureMessage, isRetryableConnectError,
} from '../src/client/remote/control-store';
import type { RemoteApi } from '../src/client/remote/api';
import type {
  RemoteCapabilities, RemoteHostConfig, RemoteHostsView, RemotePrepareProgress, RemoteRuntimeSnapshot,
  RemoteSshConfigView, RemoteView,
} from '../src/shared/remote';
import { uiSnapshot } from './client-support';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
beforeEach(() => { vi.stubGlobal('crypto', webcrypto); });

const { RemoteConfigPage } = createRemoteConfigPage(React, createCore(React));

const hostA: RemoteHostConfig = { id: 'host-a', name: '开发机', mode: 'managed', sshAlias: 'devbox', sshHost: '10.0.0.2', sshUser: 'dev', sshPort: 2222 };
const hostB: RemoteHostConfig = { id: 'host-b', name: '受信服务', mode: 'external', url: 'https://trusted.example' };
const capabilities: RemoteCapabilities = {
  protocol: 1, version: '0.28.3', deploymentId: 'remote-deployment', hostHash: 'host-hash-123',
  nodeVersion: '24.1.0', dshVersion: '0.4.0', bootId: 'boot-1', runtimeOnly: true, activeWork: false,
};

function makeSnapshot(): RemoteRuntimeSnapshot {
  const data = uiSnapshot();
  data.roles = data.roles.slice(0, 2);
  data.roles[0].name = '远端研究员';
  data.roles[0].description = '在远端整理资料';
  data.conversations = [];
  data.creations = [];
  return { data, revisions: {}, terminations: {}, deployments: {}, deploymentId: 'remote-deployment' };
}

function savedHosts(active: RemoteHostConfig, rest: RemoteHostConfig[] = []): RemoteHostsView {
  return { activeId: active.id, hosts: [{ host: active, active: true }, ...rest.map(host => ({ host, active: false }))] };
}

interface FixtureOptions {
  view?: RemoteView;
  hosts?: RemoteHostsView;
  sshConfig?: RemoteSshConfigView;
  snapshot?: RemoteRuntimeSnapshot;
  sources?: Array<{ id: string; name: string; revision: number }>;
  modelConfig?: any;
  modelSources?: any[];
  runtimeCatalog?: any;
}

function fixture(options: FixtureOptions = {}) {
  let view: RemoteView = options.view ?? { host: null, phase: 'unconfigured' };
  let hosts: RemoteHostsView = options.hosts ?? { activeId: null, hosts: [] };
  const sshConfig: RemoteSshConfigView = options.sshConfig ?? { hosts: [] };
  let snapshot: RemoteRuntimeSnapshot = options.snapshot ?? makeSnapshot();
  const sources = options.sources ?? [{ id: 'source-1', name: '本机模板', revision: 2 }];
  const modelSources = options.modelSources ?? [];
  let modelConfig = options.modelConfig ?? { available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null, message: '远端还没有配置模型服务。' };
  let runtimeCatalog = options.runtimeCatalog ?? { defaultRuntimeId: 'dsh', runtimes: [
    { id: 'dsh', name: 'DSH', available: true, prepared: true },
    { id: 'codex', name: 'Codex', available: false, prepared: false, cliVersion: '0.180.0', message: '尚未准备 Codex 运行时；请在远端配置页准备。' },
    { id: 'claude-code', name: 'Claude Code', available: true, prepared: true, cliVersion: '2.1.358', adapterVersion: '0.120.1', models: [{ id: 'opus', name: 'Opus' }, { id: 'sonnet', name: 'Sonnet' }], efforts: [{ id: 'high', name: 'High' }], modes: [{ id: 'acceptEdits', name: 'Accept edits' }, { id: 'bypassPermissions', name: 'Bypass permissions' }], defaultModelId: 'opus', defaultEffort: 'high', defaultMode: 'bypassPermissions' },
  ] };
  const calls: string[] = [];
  let prepareProgress: RemotePrepareProgress = { running: false, steps: { verify: { status: 'pending' }, node: { status: 'pending' }, upload: { status: 'pending' }, install: { status: 'pending' } } };
  const api = {
    status: vi.fn(async () => structuredClone(view)),
    hosts: vi.fn(async () => structuredClone(hosts)),
    sshConfig: vi.fn(async () => structuredClone(sshConfig)),
    saveHost: vi.fn(async (host: RemoteHostConfig, _token?: string) => {
      calls.push('saveHost');
      hosts = {
        activeId: host.id,
        hosts: [...hosts.hosts.filter(entry => entry.host.id !== host.id).map(entry => ({ ...entry, active: false })), { host: structuredClone(host), active: true }],
      };
      view = { host: structuredClone(host), phase: 'disconnected' };
      return structuredClone(view);
    }),
    connect: vi.fn(async () => {
      calls.push('connect');
      view = { ...view, phase: 'ready', capabilities, message: undefined };
      return structuredClone(view);
    }),
    disconnect: vi.fn(async () => {
      calls.push('disconnect');
      view = { ...view, phase: view.host ? 'disconnected' : 'unconfigured', capabilities: undefined, message: '已断开观察；远端任务不会被取消。' };
      return structuredClone(view);
    }),
    prepare: vi.fn(async () => { calls.push('prepare'); return structuredClone(view); }),
    prepareProgress: vi.fn(async () => structuredClone(prepareProgress)),
    start: vi.fn(async () => { calls.push('start'); return structuredClone(view); }),
    upgrade: vi.fn(async () => {
      calls.push('upgrade');
      view = { ...view, phase: view.host ? 'disconnected' : 'unconfigured', capabilities: undefined, upgradePending: false, message: '更新完成，请重新连接。' };
      return structuredClone(view);
    }),
    activateHost: vi.fn(async (id: string) => {
      calls.push(`activateHost:${id}`);
      const entry = hosts.hosts.find(item => item.host.id === id);
      if (!entry) throw new Error('找不到主机');
      hosts = { activeId: id, hosts: hosts.hosts.map(item => ({ ...item, active: item.host.id === id })) };
      view = { host: structuredClone(entry.host), phase: 'disconnected' };
      return structuredClone(view);
    }),
    removeHost: vi.fn(async (id: string) => {
      calls.push(`removeHost:${id}`);
      const nextActive = hosts.activeId === id ? null : hosts.activeId;
      hosts = { activeId: nextActive, hosts: hosts.hosts.filter(item => item.host.id !== id).map(item => ({ ...item, active: item.host.id === nextActive })) };
      if (view.host?.id === id) view = { host: null, phase: 'unconfigured' };
      return structuredClone(view);
    }),
    deploy: vi.fn(async (roleId: string) => {
      calls.push(`deploy:${roleId}`);
      return {
        deployment: {
          deploymentId: 'remote-deployment', roleId: 'remote-bot', sourceRoleId: roleId, sourceId: 'source-1',
          roleRevision: 2, hash: 'e'.repeat(64), createdAt: 'now', skills: [],
        },
      };
    }),
    deploySources: vi.fn(async () => structuredClone(sources)),
    snapshot: vi.fn(async () => structuredClone(snapshot)),
    action: vi.fn(async () => ({ receipt: { operationId: 'op', action: 'noop', status: 'committed' } })),
    operation: vi.fn(async () => ({ operationId: 'op', action: 'noop', status: 'committed' })),
    sessionState: vi.fn(async () => ({ running: false })),
    readSession: vi.fn(async () => ({ records: [], hasMore: false })),
    updateQueue: vi.fn(async () => ({ accepted: true as const })),
    follow: vi.fn(() => () => {}),
    events: vi.fn(() => () => {}),
    answer: vi.fn(async () => ({})),
    artifactUrl: vi.fn(() => ''),
    artifactText: vi.fn(async () => ''),
    modelSources: vi.fn(async () => structuredClone(modelSources)),
    modelConfig: vi.fn(async () => structuredClone(modelConfig)),
    syncModel: vi.fn(async (providerId: string, includeCredential = true) => {
      const source = modelSources.find((item: any) => item.id === providerId);
      if (source) {
        const previous = modelConfig.providers.find((item: any) => item.id === providerId);
        const providers = [...modelConfig.providers.filter((item: any) => item.id !== providerId), {
          id: source.id, displayName: source.displayName, api: source.api, baseURL: source.baseURL, models: source.models,
          apiKeyEnv: source.apiKeyEnv,
          credentialConfigured: includeCredential ? source.credentialConfigured : Boolean(previous?.credentialConfigured),
          configured: true,
        }];
        modelConfig = { ...modelConfig, available: true, providers };
      }
      return structuredClone(modelConfig);
    }),
    setDefaultModel: vi.fn(async (provider: string, model: string) => {
      const providerEntry = modelConfig.providers.find((item: any) => item.id === provider);
      if (!providerEntry || !providerEntry.models?.some((item: any) => item.id === model)) throw new Error('远端没有这个模型');
      modelConfig = { ...modelConfig, default: { provider, model }, defaultAvailable: true, defaultMessage: undefined, catalog: { ...modelConfig.catalog, default: { provider, model } } };
      return structuredClone(modelConfig);
    }),
    runtimes: vi.fn(async () => { calls.push('runtimes'); return structuredClone(runtimeCatalog); }),
    prepareRuntime: vi.fn(async (runtime: string) => {
      calls.push(`prepareRuntime:${runtime}`);
      runtimeCatalog = { ...runtimeCatalog, runtimes: runtimeCatalog.runtimes.map((item: any) => item.id === runtime ? { ...item, available: true, prepared: true, message: undefined, adapterVersion: '2.18.0', ...(runtime === 'codex' ? { models: [{ id: 'm1', name: 'Model 1' }], efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], modes: [{ id: 'workspace-write', name: 'Workspace write' }, { id: 'agent-full-access', name: 'Full access' }], defaultModelId: 'm1', defaultEffort: 'high', defaultMode: 'agent-full-access' } : {}) } : item) };
      return structuredClone(runtimeCatalog.runtimes.find((item: any) => item.id === runtime));
    }),
  };
  return {
    api: api as unknown as RemoteApi,
    calls,
    get view() { return view; },
    setView(next: RemoteView) { view = next; },
    get hosts() { return hosts; },
    setHosts(next: RemoteHostsView) { hosts = next; },
    get snapshot() { return snapshot; },
    setSnapshot(next: RemoteRuntimeSnapshot) { snapshot = next; },
    sshConfig,
    sources,
    setPrepareProgress(next: RemotePrepareProgress) { prepareProgress = next; },
    setRuntimeCatalog(next: any) { runtimeCatalog = next; },
    get runtimeCatalog() { return runtimeCatalog; },
  };
}

function renderPage(f: ReturnType<typeof fixture>, extra: { store?: RemoteControlStore; onUseForCreation?: () => void } = {}) {
  const store = extra.store ?? new RemoteControlStore(f.api);
  const onUseForCreation = extra.onUseForCreation ?? vi.fn();
  const rendered = render(<RemoteConfigPage store={store} onUseForCreation={onUseForCreation} />);
  return { store, onUseForCreation, rendered, f };
}

describe('RemoteControlStore', () => {
  it('shares init, notifies subscribers and refreshes status + hosts', async () => {
    const f = fixture();
    const store = new RemoteControlStore(f.api);
    expect(store.view.phase).toBe('unconfigured');
    expect(store.hosts).toBeNull();
    const listener = vi.fn();
    const stop = store.subscribe(listener);
    const before = store.version();
    const [first, second] = await Promise.all([store.init(), store.init()]);
    expect(first).toBeUndefined();
    expect(second).toBeUndefined();
    expect(f.api.status).toHaveBeenCalledTimes(1);
    expect(f.api.hosts).toHaveBeenCalledTimes(1);
    expect(store.hosts).toEqual({ activeId: null, hosts: [] });
    expect(store.version()).toBeGreaterThan(before);
    expect(listener).toHaveBeenCalled();
    await store.init();
    expect(f.api.status).toHaveBeenCalledTimes(1);
    stop();
    await store.refresh();
    expect(f.api.status).toHaveBeenCalledTimes(2);
    expect(f.api.hosts).toHaveBeenCalledTimes(2);
  });

  it('propagates init failure and retries on the next call', async () => {
    const f = fixture();
    (f.api.status as any).mockRejectedValueOnce(new Error('主机状态不可读'));
    const store = new RemoteControlStore(f.api);
    await expect(store.init()).rejects.toThrow('主机状态不可读');
    expect(store.hosts).toBeNull();
    await store.init();
    expect(store.hosts).toEqual({ activeId: null, hosts: [] });
    expect(f.api.status).toHaveBeenCalledTimes(2);
  });

  it('caches the SSH config, force reloads it and propagates errors', async () => {
    const f = fixture({ sshConfig: { hosts: [{ alias: 'devbox', hostName: '10.0.0.2' }] } });
    const store = new RemoteControlStore(f.api);
    expect((await store.loadSshConfig()).hosts[0].alias).toBe('devbox');
    await store.loadSshConfig();
    expect(f.api.sshConfig).toHaveBeenCalledTimes(1);
    await store.loadSshConfig(true);
    expect(f.api.sshConfig).toHaveBeenCalledTimes(2);
    (f.api.sshConfig as any).mockRejectedValueOnce(new Error('SSH 配置不可读'));
    await expect(store.loadSshConfig(true)).rejects.toThrow('SSH 配置不可读');
    expect(store.sshConfig?.hosts[0].alias).toBe('devbox');
    await expect(store.loadSshConfig(true)).resolves.toMatchObject({ hosts: [{ alias: 'devbox' }] });
  });

  it('updates view + hosts for host mutations and never puts token in the host config', async () => {
    const f = fixture({
      view: { host: hostA, phase: 'disconnected' },
      hosts: { activeId: 'host-a', hosts: [{ host: hostA, active: true }, { host: hostB, active: false }] },
    });
    const store = new RemoteControlStore(f.api);
    await store.init();
    await store.saveHost({ ...hostB, token: 'leak' } as any, 'secret-token');
    const savedArg = (f.api.saveHost as any).mock.calls[0][0];
    expect(savedArg).not.toHaveProperty('token');
    expect((f.api.saveHost as any).mock.calls[0][1]).toBe('secret-token');
    expect(store.view.host?.id).toBe('host-b');
    expect(store.hosts?.activeId).toBe('host-b');
    await store.activateHost('host-a');
    expect(store.hosts?.activeId).toBe('host-a');
    expect(store.view.host?.id).toBe('host-a');
    await store.removeHost('host-b');
    expect(f.api.removeHost).toHaveBeenCalledWith('host-b');
    expect(store.hosts?.hosts.map(entry => entry.host.id)).toEqual(['host-a']);
  });

  it('connects, disconnects and delegates lifecycle, deploy, sources and snapshot', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    await store.connect();
    expect(store.view.phase).toBe('ready');
    expect(store.hosts?.activeId).toBe('host-a');
    await store.disconnect();
    expect(store.view.phase).toBe('disconnected');
    const listener = vi.fn();
    store.subscribe(listener);
    await store.prepare();
    expect(f.api.prepare).toHaveBeenCalledTimes(1);
    await store.start();
    await store.upgrade();
    expect(listener).toHaveBeenCalled();
    expect((await store.deploy('source-1')).deployment.roleId).toBe('remote-bot');
    expect(f.api.deploy).toHaveBeenCalledWith('source-1');
    expect(await store.loadSources()).toEqual(f.sources);
    expect(await store.snapshot()).toMatchObject({ deploymentId: 'remote-deployment' });
    (f.api.start as any).mockRejectedValueOnce(new Error('启动失败'));
    await expect(store.start()).rejects.toThrow('启动失败');
  });
  it('runs prepare-connect in the store, deduplicates starts and handles dismissal and missing hosts', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    delete (f.api as any).prepareProgress;
    const running = store.startPrepareConnect();
    expect(store.startPrepareConnect()).toBe(running);
    expect(store.prepareConnect.status).toBe('running');
    store.dismissPrepareConnect();
    expect(store.prepareConnect.status).toBe('running');
    await running;
    expect(store.prepareConnect.status).toBe('done');
    expect(f.api.prepare).toHaveBeenCalledTimes(1);
    store.dismissPrepareConnect();
    expect(store.prepareConnect.status).toBe('idle');
    const empty = fixture();
    const emptyStore = new RemoteControlStore(empty.api);
    await emptyStore.init();
    await expect(emptyStore.startPrepareConnect()).resolves.toBeNull();
    emptyStore.dispose();
    await expect(emptyStore.startPrepareConnect()).resolves.toBeNull();
  });

  it('runs upgrade and optional reconnect in the background with the shared progress state', async () => {
    const f = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    let finish!: (value: any) => void;
    (f.api.upgrade as any).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const running = store.startUpgrade(true, true);
    expect(store.startUpgrade()).toBe(running);
    expect(store.prepareConnect).toMatchObject({ status: 'running', mode: 'upgrade', connectAfter: true, ignoreUnknown: true });
    store.dismissPrepareConnect();
    expect(store.prepareConnect.status).toBe('running');
    finish({ host: hostA, phase: 'disconnected' });
    await running;
    expect(store.prepareConnect.status).toBe('done');
    expect(f.api.upgrade).toHaveBeenCalledWith(true);
    expect(f.api.connect).toHaveBeenCalledTimes(1);
    store.dismissPrepareConnect();
    expect(store.prepareConnect.status).toBe('idle');
    const empty = fixture();
    const emptyStore = new RemoteControlStore(empty.api);
    await emptyStore.init();
    await expect(emptyStore.startUpgrade()).resolves.toBeNull();
    emptyStore.dispose();
    await expect(emptyStore.startUpgrade()).resolves.toBeNull();
  });

  it('reports a deferred upgrade in the background state and allows retrying', async () => {
    const f = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    const message = '远端存在状态未知的任务，更新已延期；如确认没有需要保留的运行中任务，可在远端配置页选择忽略未知状态更新。';
    (f.api.upgrade as any).mockImplementationOnce(async () => {
      f.setView({ ...f.view, upgradePending: true, message });
      return { ...f.view, upgradePending: true, message };
    });
    await store.startUpgrade(false, true);
    expect(store.prepareConnect.status).toBe('error');
    expect(store.prepareConnect.error).toContain('更新已延期');
    expect(store.prepareConnect.ignoreUnknown).toBe(false);
    expect(f.api.connect).not.toHaveBeenCalled();
  });

  it('uses result or fallback text for deferred upgrades and tolerates error progress steps', async () => {
    const first = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    const firstStore = new RemoteControlStore(first.api);
    await firstStore.init();
    (first.api.upgrade as any).mockImplementationOnce(async () => {
      first.setView({ ...first.view, upgradePending: true, message: undefined });
      return { ...first.view, upgradePending: true, message: 'result message' };
    });
    await firstStore.startUpgrade(false, true);
    expect(firstStore.prepareConnect.error).toContain('result message');
    const second = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    const secondStore = new RemoteControlStore(second.api);
    await secondStore.init();
    (second.api.upgrade as any).mockImplementationOnce(async () => {
      second.setView({ ...second.view, upgradePending: true, message: undefined });
      return { ...second.view, upgradePending: true, message: undefined };
    });
    await secondStore.startUpgrade(false, true);
    expect(secondStore.prepareConnect.error).toContain('更新已延期');
    const third = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    const thirdStore = new RemoteControlStore(third.api);
    await thirdStore.init();
    third.setPrepareProgress({ running: true, steps: { verify: { status: 'error', detail: '验证失败' }, node: { status: 'pending' }, upload: { status: 'pending' }, install: { status: 'pending' } } });
    (third.api.upgrade as any).mockRejectedValueOnce(new Error('升级失败'));
    await thirdStore.startUpgrade(false, true);
    expect(thirdStore.prepareConnect.status).toBe('error');
    expect(thirdStore.prepareConnect.steps.find(step => step.key === 'verify')?.status).toBe('error');
  });

  it('keeps reported progress errors when an upgrade resolves without connect', async () => {
    const f = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    f.setPrepareProgress({ running: true, steps: { verify: { status: 'error', detail: '验证失败' }, node: { status: 'pending' }, upload: { status: 'pending' }, install: { status: 'pending' } } });
    (f.api.upgrade as any).mockImplementationOnce(async () => {
      f.setView({ host: hostA, phase: 'disconnected', message: '更新完成，请重新连接。' });
      return { host: hostA, phase: 'disconnected', message: '更新完成，请重新连接。' };
    });
    await store.startUpgrade(false, false);
    expect(store.prepareConnect.steps.find(step => step.key === 'verify')?.status).toBe('error');
    expect(store.prepareConnect.steps.find(step => step.key === 'connect')?.status).toBe('skipped');
    expect(store.prepareConnect.status).toBe('done');
  });

  it('ignores an upgrade result or error after dispose', async () => {
    const resolved = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    const resolvedStore = new RemoteControlStore(resolved.api);
    await resolvedStore.init();
    let finish!: (value: any) => void;
    (resolved.api.upgrade as any).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const running = resolvedStore.startUpgrade(false, true);
    resolvedStore.dispose();
    finish({ host: hostA, phase: 'disconnected' });
    await running;
    expect(resolvedStore.prepareConnect.status).toBe('running');
    expect(resolved.api.connect).not.toHaveBeenCalled();
    const rejected = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    const rejectedStore = new RemoteControlStore(rejected.api);
    await rejectedStore.init();
    let fail!: (error: unknown) => void;
    (rejected.api.upgrade as any).mockImplementationOnce(() => new Promise((_resolve, reject) => { fail = reject; }));
    const failing = rejectedStore.startUpgrade(false, true);
    rejectedStore.dispose();
    fail(new Error('升级失败'));
    await failing;
    expect(rejectedStore.prepareConnect.status).toBe('running');
  });

  it('tolerates progress polling failures, partial server steps and non-Error prepare failures', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    (f.api.prepareProgress as any).mockRejectedValueOnce(new Error('进度读取失败'));
    (f.api.prepare as any).mockRejectedValueOnce('未知失败');
    await store.startPrepareConnect();
    expect(store.prepareConnect.status).toBe('error');
    expect(store.prepareConnect.error).toBe('检查运行包与远端环境失败：请稍后重试。');
    f.setPrepareProgress({ running: true, steps: { verify: { status: 'active' } } } as any);
    (f.api.prepare as any).mockRejectedValueOnce(new Error('验证失败'));
    await store.startPrepareConnect();
    expect(store.prepareConnect.status).toBe('error');
    expect(store.prepareConnect.error).toBe('检查运行包与远端环境失败：验证失败');
    expect(store.prepareConnect.steps.find(step => step.key === 'node')?.status).toBe('pending');
  });

  it('ignores a prepare result that resolves after dispose', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    let finish: (value: RemoteView) => void = () => {};
    (f.api.prepare as any).mockImplementationOnce(() => new Promise<RemoteView>(resolve => { finish = resolve; }));
    const running = store.startPrepareConnect();
    store.dispose();
    finish({ host: hostA, phase: 'disconnected' });
    await running;
    expect(store.prepareConnect.status).toBe('running');
    expect(f.api.start).not.toHaveBeenCalled();
  });

  it('propagates refresh failures and shares an in-flight ssh config read', async () => {
    const f = fixture({ sshConfig: { hosts: [{ alias: 'devbox' }] } });
    const store = new RemoteControlStore(f.api);
    let finishSsh: (value: RemoteSshConfigView) => void = () => {};
    (f.api.sshConfig as any).mockImplementationOnce(() => new Promise<RemoteSshConfigView>(resolve => { finishSsh = resolve; }));
    const first = store.loadSshConfig();
    const second = store.loadSshConfig();
    expect(second).toBe(first);
    finishSsh({ hosts: [{ alias: 'devbox' }] });
    await first;
    expect(f.api.sshConfig).toHaveBeenCalledTimes(1);
    await store.init();
    (f.api.hosts as any).mockRejectedValueOnce(new Error('主机列表失败'));
    await expect(store.refresh()).rejects.toThrow('主机列表失败');
    await store.refresh();
    expect(f.api.hosts).toHaveBeenCalledTimes(3);
    (f.api.connect as any).mockRejectedValueOnce(new Error('连接失败'));
    await expect(store.connect()).rejects.toThrow('连接失败');
  });

  it('autoConnect retries a transient failure at most three times and resumes ready', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      let attempts = 0;
      (f.api.connect as any).mockImplementation(async () => {
        attempts++;
        if (attempts < AUTO_CONNECT_MAX_ATTEMPTS) throw new RemoteApiError('网络不可达', 'NETWORK_ERROR');
        return { host: hostA, phase: 'ready', capabilities };
      });
      const pending = store.autoConnect(true);
      expect(store.autoConnect()).toBe(pending);
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(1);
      expect(store.view.phase).toBe('connecting');
      expect(store.view.message).toContain('正在自动重试（2/3）');
      await vi.advanceTimersByTimeAsync(1500);
      expect(f.api.connect).toHaveBeenCalledTimes(2);
      expect(store.view.message).toContain('正在自动重试（3/3）');
      await vi.advanceTimersByTimeAsync(4000);
      await expect(pending).resolves.toMatchObject({ phase: 'ready' });
      expect(f.api.connect).toHaveBeenCalledTimes(AUTO_CONNECT_MAX_ATTEMPTS);
      expect(store.view.phase).toBe('ready');
      window.dispatchEvent(new Event('online'));
      window.dispatchEvent(new Event('focus'));
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(AUTO_CONNECT_MAX_ATTEMPTS);
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('pauses automatic connection after three transient failures and resumes on online', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      let recovered = false;
      (f.api.connect as any).mockImplementation(async () => {
        if (!recovered) throw new RemoteApiError('网络不可达', 'NETWORK_ERROR');
        return { host: hostA, phase: 'ready', capabilities };
      });
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(1500);
      await vi.advanceTimersByTimeAsync(4000);
      const paused = await pending;
      expect(paused.phase).toBe('disconnected');
      expect(paused.message).toContain('自动连接已暂停');
      expect(paused.message).toContain('网络恢复后会自动继续');
      expect(f.api.connect).toHaveBeenCalledTimes(3);
      recovered = true;
      window.dispatchEvent(new Event('online'));
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(4);
      expect(store.view.phase).toBe('ready');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('probes once per recovery interval while paused and resumes without user action', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      let recovered = false;
      (f.api.connect as any).mockImplementation(async () => {
        if (!recovered) throw new RemoteApiError('网络不可达', 'NETWORK_ERROR');
        return { host: hostA, phase: 'ready', capabilities };
      });
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(1500);
      await vi.advanceTimersByTimeAsync(4000);
      await pending;
      recovered = true;
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.connect).toHaveBeenCalledTimes(4);
      expect(store.view.phase).toBe('ready');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('does not probe while the page is hidden and resumes when it becomes visible', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    let visibility: ReturnType<typeof vi.spyOn> | undefined;
    try {
      let recovered = false;
      (f.api.connect as any).mockImplementation(async () => {
        if (!recovered) throw new RemoteApiError('网络不可达', 'NETWORK_ERROR');
        return { host: hostA, phase: 'ready', capabilities };
      });
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(1500);
      await vi.advanceTimersByTimeAsync(4000);
      await pending;
      visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      recovered = true;
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.connect).toHaveBeenCalledTimes(3);
      visibility.mockReturnValue('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(4);
      expect(store.view.phase).toBe('ready');
    } finally {
      visibility?.mockRestore();
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('resumes a paused automatic connection when the window regains focus', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      let recovered = false;
      (f.api.connect as any).mockImplementation(async () => {
        if (!recovered) throw new RemoteApiError('网络不可达', 'NETWORK_ERROR');
        return { host: hostA, phase: 'ready', capabilities };
      });
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(1500);
      await vi.advanceTimersByTimeAsync(4000);
      await pending;
      recovered = true;
      window.dispatchEvent(new Event('focus'));
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(4);
      expect(store.view.phase).toBe('ready');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('respects an explicit disconnect until the user explicitly reconnects', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      await store.autoConnect(true);
      expect(f.api.connect).toHaveBeenCalledTimes(1);
      expect(store.view.phase).toBe('ready');
      await store.disconnect();
      expect(store.view.phase).toBe('disconnected');
      await expect(store.autoConnect()).resolves.toMatchObject({ phase: 'disconnected' });
      window.dispatchEvent(new Event('online'));
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.connect).toHaveBeenCalledTimes(1);
      await store.autoConnect(true);
      expect(f.api.connect).toHaveBeenCalledTimes(2);
      expect(store.view.phase).toBe('ready');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it.each([
    ['AUTH_REQUIRED', 'auth-required', '远端需要重新授权，请在远端配置中更新访问令牌。'],
    ['INCOMPATIBLE', 'incompatible', '远端运行时版本不兼容，请更新并连接。'],
    ['HOST_IDENTITY', 'error', '远端主机身份不匹配，请确认主机配置。'],
    ['NOT_PREPARED', 'error', '远端环境尚未准备，请在远端配置页准备并连接。'],
  ])('autoConnect stops immediately for %s', async (code, phase, message) => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    (f.api.connect as any).mockRejectedValueOnce(new RemoteApiError('失败', code));
    await expect(store.autoConnect(true)).rejects.toMatchObject({ code, message });
    expect(f.api.connect).toHaveBeenCalledTimes(1);
    expect(store.view.phase).toBe(phase);
    expect(store.view.message).toBe(message);
    window.dispatchEvent(new Event('online'));
    expect(f.api.connect).toHaveBeenCalledTimes(1);
    store.dispose();
  });

  it('autoConnect is a no-op without a host, when disposed, or when the Host requires configuration', async () => {
    const empty = fixture();
    const emptyStore = new RemoteControlStore(empty.api);
    await emptyStore.init();
    await expect(emptyStore.autoConnect(true)).resolves.toMatchObject({ phase: 'unconfigured' });
    expect(empty.api.connect).not.toHaveBeenCalled();
    emptyStore.dispose();
    await expect(emptyStore.autoConnect(true)).resolves.toMatchObject({ phase: 'unconfigured' });
    expect(empty.api.connect).not.toHaveBeenCalled();
    emptyStore.dispose();
    await expect(emptyStore.connect()).resolves.toMatchObject({ phase: 'unconfigured' });
    expect(empty.api.connect).not.toHaveBeenCalled();

    const auth = fixture({ view: { host: hostA, phase: 'auth-required', message: '请重新授权' }, hosts: savedHosts(hostA) });
    const authStore = new RemoteControlStore(auth.api);
    await authStore.init();
    await expect(authStore.autoConnect(true)).resolves.toMatchObject({ phase: 'auth-required' });
    expect(auth.api.connect).not.toHaveBeenCalled();
    authStore.dispose();

    const incompatible = fixture({ view: { host: hostA, phase: 'incompatible' }, hosts: savedHosts(hostA) });
    const incompatibleStore = new RemoteControlStore(incompatible.api);
    await incompatibleStore.init();
    await incompatibleStore.autoConnect(true);
    expect(incompatible.api.connect).not.toHaveBeenCalled();
    incompatibleStore.dispose();

    const update = fixture({ view: { host: hostA, phase: 'needs-update' }, hosts: savedHosts(hostA) });
    const updateStore = new RemoteControlStore(update.api);
    await updateStore.init();
    await expect(updateStore.autoConnect(true)).resolves.toMatchObject({ phase: 'needs-update' });
    expect(update.api.connect).not.toHaveBeenCalled();
    updateStore.dispose();
  });

  it('health probe notices when the Host gave up reconnecting and restores observation', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      await store.autoConnect(true);
      expect(f.api.connect).not.toHaveBeenCalled();
      f.setView({ host: hostA, phase: 'disconnected', message: '观察连接已断开' });
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.connect).toHaveBeenCalledTimes(1);
      expect(store.view.phase).toBe('ready');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('keeps the live workspace visible while the Host reconnects in the background', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      await store.autoConnect(true);
      f.setView({ host: hostA, phase: 'connecting', message: '正在自动重新连接…' });
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(store.view.phase).toBe('ready');
      expect(f.api.connect).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(store.view.phase).toBe('ready');
      expect(f.api.connect).not.toHaveBeenCalled();
      f.setView({ host: hostA, phase: 'disconnected', message: '观察连接已断开' });
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.connect).toHaveBeenCalledTimes(1);
      expect(store.view.phase).toBe('ready');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('adopts a Host reconnect that finishes in the background without starting another connect', async () => {
    const f = fixture({ view: { host: hostA, phase: 'connecting' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      await expect(store.autoConnect(true)).resolves.toMatchObject({ phase: 'connecting' });
      expect(f.api.connect).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.connect).not.toHaveBeenCalled();
      f.setView({ host: hostA, phase: 'ready', capabilities });
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(store.view.phase).toBe('ready');
      expect(f.api.connect).not.toHaveBeenCalled();
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('retries immediately when the user clicks connect during an automatic backoff', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      let attempts = 0;
      (f.api.connect as any).mockImplementation(async () => {
        attempts++;
        if (attempts === 1) throw new RemoteApiError('网络不可达', 'NETWORK_ERROR');
        return { host: hostA, phase: 'ready', capabilities };
      });
      const automatic = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(1);
      expect(store.view.message).toContain('正在自动重试（2/3）');
      const explicit = store.connect();
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(2);
      await expect(Promise.all([automatic, explicit])).resolves.toEqual([
        expect.objectContaining({ phase: 'ready' }),
        expect.objectContaining({ phase: 'ready' }),
      ]);
      expect(store.view.phase).toBe('ready');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('ignores a late automatic connect result after dispose', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    const hostReads = (f.api.hosts as any).mock.calls.length;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      let resolveConnect: (view: RemoteView) => void = () => {};
      (f.api.connect as any).mockImplementationOnce(() => new Promise<RemoteView>(resolve => { resolveConnect = resolve; }));
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(1);
      store.dispose();
      resolveConnect({ host: hostA, phase: 'ready', capabilities });
      await expect(pending).resolves.toMatchObject({ phase: 'connecting' });
      expect((f.api.hosts as any).mock.calls.length).toBe(hostReads);
      expect(store.view.phase).toBe('connecting');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('ignores a host list that resolves after dispose', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      let resolveHosts: (value: RemoteHostsView) => void = () => {};
      (f.api.hosts as any).mockImplementationOnce(() => new Promise<RemoteHostsView>(resolve => { resolveHosts = resolve; }));
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      expect(store.view.phase).toBe('ready');
      store.dispose();
      resolveHosts(savedHosts(hostA));
      await expect(pending).resolves.toMatchObject({ phase: 'ready' });
      expect(store.view.phase).toBe('ready');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('stops automatic probes when a recovery probe reports a configuration error', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      (f.api.connect as any).mockRejectedValue(new RemoteApiError('网络不可达', 'NETWORK_ERROR'));
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(1500);
      await vi.advanceTimersByTimeAsync(4000);
      await pending;
      expect(f.api.connect).toHaveBeenCalledTimes(3);
      (f.api.connect as any).mockRejectedValueOnce(new RemoteApiError('认证', 'AUTH_REQUIRED'));
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.connect).toHaveBeenCalledTimes(4);
      expect(store.view.phase).toBe('auth-required');
      expect(store.view.message).toBe('远端需要重新授权，请在远端配置中更新访问令牌。');
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS * 2);
      expect(f.api.connect).toHaveBeenCalledTimes(4);
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('drops observation supervision when the Host no longer has a configured host', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      await store.autoConnect(true);
      f.setView({ host: null, phase: 'unconfigured' });
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(store.view.phase).toBe('unconfigured');
      expect(f.api.status).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.status).toHaveBeenCalledTimes(2);
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('surfaces Host auth-required during a health check and stops polling', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      await store.autoConnect(true);
      f.setView({ host: hostA, phase: 'auth-required', message: '需要重新授权' });
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(store.view.phase).toBe('auth-required');
      expect(store.view.message).toBe('需要重新授权');
      expect(f.api.status).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.status).toHaveBeenCalledTimes(2);
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('keeps the recovery supervisor alive when the user reconnects manually', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      (f.api.connect as any).mockRejectedValue(new RemoteApiError('网络不可达', 'NETWORK_ERROR'));
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(1500);
      await vi.advanceTimersByTimeAsync(4000);
      await pending;
      expect(store.view.phase).toBe('disconnected');
      f.setView({ host: hostA, phase: 'ready', capabilities });
      (f.api.connect as any).mockImplementation(async () => ({ host: hostA, phase: 'ready', capabilities }));
      await expect(store.connect()).resolves.toMatchObject({ phase: 'ready' });
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.status).toHaveBeenCalledTimes(2);
      expect(store.view.phase).toBe('ready');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('does not commit a disconnect result after dispose', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    let resolveDisconnect: (view: RemoteView) => void = () => {};
    (f.api.disconnect as any).mockImplementationOnce(() => new Promise<RemoteView>(resolve => { resolveDisconnect = resolve; }));
    const pending = store.disconnect();
    store.dispose();
    resolveDisconnect({ host: hostA, phase: 'disconnected' });
    await expect(pending).resolves.toMatchObject({ phase: 'disconnected' });
  });

  it('stops an automatic retry loop when disposed during backoff', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      (f.api.connect as any).mockRejectedValue(new RemoteApiError('网络不可达', 'NETWORK_ERROR'));
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(1);
      expect(store.view.message).toContain('正在自动重试（2/3）');
      store.dispose();
      await vi.advanceTimersByTimeAsync(2000);
      await expect(pending).resolves.toMatchObject({ phase: 'connecting' });
      expect(f.api.connect).toHaveBeenCalledTimes(1);
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('ignores an automatic connection error that arrives after dispose', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      let rejectConnect: (error: Error) => void = () => {};
      (f.api.connect as any).mockImplementationOnce(() => new Promise<RemoteView>((_resolve, reject) => { rejectConnect = reject; }));
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      store.dispose();
      rejectConnect(new RemoteApiError('网络不可达', 'NETWORK_ERROR'));
      await expect(pending).resolves.toMatchObject({ phase: 'connecting' });
      expect(f.api.connect).toHaveBeenCalledTimes(1);
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('ignores a late explicit connect result after dispose', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    const hostReads = (f.api.hosts as any).mock.calls.length;
    let resolveConnect: (view: RemoteView) => void = () => {};
    (f.api.connect as any).mockImplementationOnce(() => new Promise<RemoteView>(resolve => { resolveConnect = resolve; }));
    const pending = store.connect();
    await vi.waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(1));
    store.dispose();
    resolveConnect({ host: hostA, phase: 'ready', capabilities });
    await expect(pending).resolves.toMatchObject({ phase: 'disconnected' });
    expect((f.api.hosts as any).mock.calls.length).toBe(hostReads);
  });

  it('does not commit an explicit connect that a host change superseded', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    let resolveHosts: (value: RemoteHostsView) => void = () => {};
    (f.api.hosts as any).mockImplementationOnce(() => new Promise<RemoteHostsView>(resolve => { resolveHosts = resolve; }));
    const pending = store.connect();
    await vi.waitFor(() => expect(f.api.hosts).toHaveBeenCalledTimes(2));
    expect(store.view.phase).toBe('ready');
    await store.disconnect();
    resolveHosts(savedHosts(hostA));
    await expect(pending).resolves.toMatchObject({ phase: 'disconnected' });
  });

  it('ignores a host list rejection that arrives after dispose', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    let rejectHosts: (error: Error) => void = () => {};
    (f.api.hosts as any).mockImplementationOnce(() => new Promise<RemoteHostsView>((_resolve, reject) => { rejectHosts = reject; }));
    const pending = store.autoConnect(true);
    await vi.waitFor(() => expect(store.view.phase).toBe('ready'));
    store.dispose();
    rejectHosts(new Error('主机列表失败'));
    await expect(pending).resolves.toMatchObject({ phase: 'ready' });
  });

  it('does not disturb a manual connect while the supervisor ticks', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      (f.api.connect as any).mockRejectedValue(new RemoteApiError('网络不可达', 'NETWORK_ERROR'));
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(1500);
      await vi.advanceTimersByTimeAsync(4000);
      await pending;
      expect(f.api.connect).toHaveBeenCalledTimes(3);
      let resolveManual: (view: RemoteView) => void = () => {};
      (f.api.connect as any).mockImplementationOnce(() => new Promise<RemoteView>(resolve => { resolveManual = resolve; }));
      const manual = store.connect();
      await vi.advanceTimersByTimeAsync(0);
      expect(f.api.connect).toHaveBeenCalledTimes(4);
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.connect).toHaveBeenCalledTimes(4);
      expect(f.api.status).toHaveBeenCalledTimes(1);
      resolveManual({ host: hostA, phase: 'ready', capabilities });
      await expect(manual).resolves.toMatchObject({ phase: 'ready' });
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('keeps needs-update visible while the Host connects in the background', async () => {
    const f = fixture({ view: { host: hostA, phase: 'needs-update' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      await store.autoConnect(true);
      f.setView({ host: hostA, phase: 'connecting' });
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(store.view.phase).toBe('needs-update');
      expect(f.api.connect).not.toHaveBeenCalled();
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('ignores a recovery probe result that arrives after dispose', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    await store.init();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    try {
      (f.api.connect as any).mockRejectedValue(new RemoteApiError('网络不可达', 'NETWORK_ERROR'));
      const pending = store.autoConnect(true);
      await vi.advanceTimersByTimeAsync(0);
      await vi.advanceTimersByTimeAsync(1500);
      await vi.advanceTimersByTimeAsync(4000);
      await pending;
      let rejectProbe: (error: Error) => void = () => {};
      (f.api.connect as any).mockImplementationOnce(() => new Promise<RemoteView>((_resolve, reject) => { rejectProbe = reject; }));
      await vi.advanceTimersByTimeAsync(AUTO_RECOVERY_INTERVAL_MS);
      expect(f.api.connect).toHaveBeenCalledTimes(4);
      store.dispose();
      rejectProbe(new RemoteApiError('网络不可达', 'NETWORK_ERROR'));
      await vi.advanceTimersByTimeAsync(0);
      expect(store.view.phase).toBe('disconnected');
    } finally {
      store.dispose();
      vi.useRealTimers();
    }
  });

  it('maps automatic connection failures to clear, user-actionable messages', () => {
    const network = new RemoteApiError('不可达', 'NETWORK_ERROR');
    expect(connectFailureMessage(network, 'retry', 2)).toBe('网络暂时不可用，正在自动重试（2/3）…');
    expect(connectFailureMessage(network, 'paused')).toBe('网络暂时不可用，自动连接已暂停；网络恢复后会自动继续。');
    expect(connectFailureMessage(new RemoteApiError('超时', 'TIMEOUT'), 'retry', 1)).toBe('网络暂时不可用，正在自动重试（1/3）…');
    expect(connectFailureMessage(new RemoteApiError('断开', 'DISCONNECTED'), 'paused')).toBe('网络暂时不可用，自动连接已暂停；网络恢复后会自动继续。');
    expect(connectFailureMessage(new RemoteApiError('远端错误', 'REMOTE_ERROR'), 'paused')).toBe('远端暂时无法连接，自动连接已暂停；远端恢复后会自动继续。');
    expect(connectFailureMessage(new RemoteApiError('认证', 'AUTH_REQUIRED'), 'final')).toBe('远端需要重新授权，请在远端配置中更新访问令牌。');
    expect(connectFailureMessage(new RemoteApiError('版本', 'INCOMPATIBLE'), 'final')).toBe('远端运行时版本不兼容，请更新并连接。');
    expect(connectFailureMessage(new RemoteApiError('身份', 'HOST_IDENTITY'), 'final')).toBe('远端主机身份不匹配，请确认主机配置。');
    expect(connectFailureMessage(new RemoteApiError('配置', 'INVALID_CONFIG'), 'final')).toBe('远端主机配置无效，请检查 SSH 或地址设置。');
    expect(connectFailureMessage(new RemoteApiError('准备', 'NOT_PREPARED'), 'final')).toBe('远端环境尚未准备，请在远端配置页准备并连接。');
    expect(connectFailureMessage(new RemoteApiError('确认', 'CONFIRMATION_REQUIRED'), 'final')).toBe('该操作需要确认，请前往远端配置页处理。');
    expect(connectFailureMessage(new RemoteApiError('损坏', 'CORRUPT_CONFIG'), 'final')).toBe('远端主机配置已损坏，请在远端配置页重新保存。');
    expect(connectFailureMessage(new RemoteApiError('关闭', 'CLOSED'), 'final')).toBe('远端连接已关闭。');
    expect(connectFailureMessage(new RemoteApiError('限额', 'LIMIT'), 'final')).toBe('远端数据超过传输限额，请检查远端会话大小。');
    expect(connectFailureMessage(new RemoteApiError('网络', 'NETWORK_ERROR'), 'final')).toBe('网络暂时不可用，请检查网络后重试。');
    expect(connectFailureMessage(new RemoteApiError('超时', 'TIMEOUT'), 'final')).toBe('连接远端超时，请检查网络后重试。');
    expect(connectFailureMessage(new RemoteApiError('断开', 'DISCONNECTED'), 'final')).toBe('远端连接已断开，请重新连接。');
    expect(connectFailureMessage(new Error('连接失败'), 'final')).toBe('连接失败');
    expect(connectFailureMessage('字符串失败', 'final')).toBe('连接远端失败，请检查网络或远端配置。');
    expect(isRetryableConnectError(network)).toBe(true);
    expect(isRetryableConnectError(new Error('未知'))).toBe(true);
    expect(isRetryableConnectError('未知')).toBe(true);
    expect(isRetryableConnectError({ code: 'AUTH_REQUIRED' })).toBe(false);
  });
  it('dedupes background runtime preparation and records failure or unsupported API safely', async () => {
    const f = fixture(); const store = new RemoteControlStore(f.api);
    const original = (f.api.prepareRuntime as any).getMockImplementation();
    let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
    (f.api.prepareRuntime as any).mockImplementationOnce(async (runtime: string) => { await gate; return original(runtime); });
    const first = store.startPrepareRuntime('codex', 'Codex');
    const second = store.startPrepareRuntime('codex', 'Codex');
    expect(second).toBe(first);
    expect(store.runtimePrepare).toMatchObject({ status: 'running', runtime: 'codex', name: 'Codex' });
    release();
    await expect(first).resolves.toMatchObject({ id: 'codex', available: true });
    expect(store.runtimePrepare).toMatchObject({ status: 'done', message: 'Codex 运行时已准备，可以在新对话中使用。' });
    expect(f.api.prepareRuntime).toHaveBeenCalledTimes(1);
    (f.api.prepareRuntime as any).mockRejectedValueOnce(new Error('准备失败原因'));
    await expect(store.startPrepareRuntime('claude-code')).resolves.toBeNull();
    expect(store.runtimePrepare).toMatchObject({ status: 'error', runtime: 'claude-code', name: 'Claude Code', message: '准备运行时失败：准备失败原因' });
    const unsupported = new RemoteControlStore({ ...f.api, prepareRuntime: undefined } as unknown as RemoteApi);
    await expect(unsupported.startPrepareRuntime('codex')).resolves.toBeNull();
    expect(unsupported.runtimePrepare).toMatchObject({ status: 'error', message: '当前远端连接不支持准备执行运行时。' });
    (f.api.prepareRuntime as any).mockResolvedValueOnce({ id: 'codex', name: 'Codex', available: true, prepared: true });
    await store.startPrepareRuntime('codex');
    expect(store.runtimePrepare.name).toBe('Codex');
    (f.api.prepareRuntime as any).mockResolvedValueOnce({ id: 'other', name: 'Other', available: true, prepared: true });
    await store.startPrepareRuntime('other');
    expect(store.runtimePrepare.name).toBe('other');
    (f.api.prepareRuntime as any).mockResolvedValueOnce({ id: 'codex', name: 'Codex', available: false, prepared: true, message: 'CLI 未登录' });
    await store.startPrepareRuntime('codex');
    expect(store.runtimePrepare.message).toBe('Codex 运行时已准备，但当前仍不可用：CLI 未登录');
    (f.api.prepareRuntime as any).mockResolvedValueOnce({ id: 'claude-code', name: 'Claude Code', available: false, prepared: true });
    await store.startPrepareRuntime('claude-code');
    expect(store.runtimePrepare.message).toBe('Claude Code 运行时已准备，但当前仍不可用：请检查远端 CLI 配置。');
    let releaseLate!: () => void; const late = new Promise<void>(resolve => { releaseLate = resolve; });
    (f.api.prepareRuntime as any).mockImplementationOnce(async () => { await late; return { id: 'codex', name: 'Codex', available: true, prepared: true }; });
    const pending = store.startPrepareRuntime('codex', 'Codex');
    store.dispose();
    releaseLate();
    await expect(pending).resolves.toBeNull();
    expect(store.runtimePrepare.status).toBe('idle');
    await expect(store.startPrepareRuntime('codex')).resolves.toBeNull();
  });
  it('ignores stale runtime preparation results after the active host changes', async () => {
    const f = fixture(); const store = new RemoteControlStore(f.api);
    await store.saveHost(hostA); await store.connect();
    let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
    (f.api.prepareRuntime as any).mockImplementationOnce(async () => { await gate; return { id: 'codex', name: 'Codex', available: true, prepared: true }; });
    const pending = store.startPrepareRuntime('codex', 'Codex');
    expect(store.runtimePrepare).toMatchObject({ status: 'running', hostId: hostA.id });
    f.setView({ host: hostB, phase: 'ready', capabilities });
    await store.connect();
    expect(store.runtimePrepare.status).toBe('idle');
    release();
    await expect(pending).resolves.toBeNull();
    expect(store.runtimePrepare.status).toBe('idle');
  });
});
describe('remote config page · host configuration', () => {
  it('discovers standard SSH hosts and saves the chosen alias once', async () => {
    const f = fixture({
      sshConfig: { hosts: [{ alias: 'devbox', hostName: '10.0.0.2', user: 'dev', port: 2222 }, { alias: 'gpu', hostName: 'gpu.example.com' }] },
    });
    renderPage(f);
    expect(await screen.findByText('devbox')).toBeTruthy();
    expect(screen.getByText('dev@10.0.0.2:2222')).toBeTruthy();
    expect(f.api.sshConfig).toHaveBeenCalledTimes(1);
    expect(f.api.connect).not.toHaveBeenCalled();
    expect(f.api.prepare).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '添加此主机：devbox' }));
    await waitFor(() => expect(f.api.saveHost).toHaveBeenCalledTimes(1));
    const saved = (f.api.saveHost as any).mock.calls[0][0];
    expect(saved).toMatchObject({ id: expect.stringMatching(/^remote-/), name: 'devbox', mode: 'managed', sshAlias: 'devbox', sshHost: '10.0.0.2', sshUser: 'dev', sshPort: 2222 });
    expect(saved).not.toHaveProperty('token');
    expect(await screen.findByText('已保存')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '添加此主机：devbox' })).toBeNull();
    expect(screen.getByRole('button', { name: '添加此主机：gpu' })).toBeTruthy();
  });

  it('validates manual host fields and port before saving a new host id', async () => {
    const f = fixture();
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '手动添加主机' }));
    const dialog = await screen.findByRole('dialog', { name: '添加远端主机' });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存并设为当前主机' }));
    expect(await within(dialog).findByText('请填写显示名称。')).toBeTruthy();
    expect(f.api.saveHost).not.toHaveBeenCalled();
    fireEvent.change(within(dialog).getByLabelText('显示名称'), { target: { value: '办公室主机' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存并设为当前主机' }));
    expect(await within(dialog).findByText('请填写主机地址。')).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('主机地址'), { target: { value: '192.168.1.20' } });
    fireEvent.change(within(dialog).getByLabelText('端口'), { target: { value: '70000' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存并设为当前主机' }));
    expect(await within(dialog).findByText('端口需为 1–65535 之间的整数。')).toBeTruthy();
    expect(f.api.saveHost).not.toHaveBeenCalled();
    fireEvent.change(within(dialog).getByLabelText('端口'), { target: { value: '2222' } });
    fireEvent.change(within(dialog).getByLabelText('用户名'), { target: { value: 'dev' } });
    fireEvent.change(within(dialog).getByLabelText('身份文件'), { target: { value: '~/.ssh/id_ed25519' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存并设为当前主机' }));
    await waitFor(() => expect(f.api.saveHost).toHaveBeenCalledTimes(1));
    const saved = (f.api.saveHost as any).mock.calls[0][0];
    expect(saved).toMatchObject({ id: expect.stringMatching(/^remote-/), name: '办公室主机', mode: 'managed', sshHost: '192.168.1.20', sshUser: 'dev', sshPort: 2222, sshIdentityFile: '~/.ssh/id_ed25519' });
    expect(saved).not.toHaveProperty('token');
    expect(saved).not.toHaveProperty('sshAlias');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '添加远端主机' })).toBeNull());
    const savedCard = screen.getByRole('region', { name: '已保存主机' });
    expect(await within(savedCard).findByText('办公室主机')).toBeTruthy();
    expect(within(savedCard).getByText('当前使用')).toBeTruthy();
  });

  it('keeps the trusted-service mode and never echoes the saved token', async () => {
    const f = fixture();
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '手动添加主机' }));
    const dialog = await screen.findByRole('dialog', { name: '添加远端主机' });
    fireEvent.click(within(dialog).getByRole('button', { name: '已有受信服务' }));
    expect(within(dialog).queryByLabelText('主机地址')).toBeNull();
    fireEvent.change(within(dialog).getByLabelText('显示名称'), { target: { value: '团队受信服务' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存并设为当前主机' }));
    expect(await within(dialog).findByText('请填写受信服务地址。')).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('受信服务地址'), { target: { value: 'ftp://bad.example' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存并设为当前主机' }));
    expect(await within(dialog).findByText('请输入以 http:// 或 https:// 开头的受信服务地址。')).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('受信服务地址'), { target: { value: 'https://trusted.example' } });
    const tokenInput = within(dialog).getByLabelText('访问令牌') as HTMLInputElement;
    expect(tokenInput.type).toBe('password');
    expect(tokenInput.value).toBe('');
    fireEvent.change(tokenInput, { target: { value: 'secret-token' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存并设为当前主机' }));
    await waitFor(() => expect(f.api.saveHost).toHaveBeenCalledTimes(1));
    const [saved, token] = (f.api.saveHost as any).mock.calls[0];
    expect(saved).toMatchObject({ id: expect.stringMatching(/^remote-/), name: '团队受信服务', mode: 'external', url: 'https://trusted.example' });
    expect(saved).not.toHaveProperty('token');
    expect(token).toBe('secret-token');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '添加远端主机' })).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: '添加主机' }));
    const reopened = await screen.findByRole('dialog', { name: '添加远端主机' });
    fireEvent.click(within(reopened).getByRole('button', { name: '已有受信服务' }));
    expect((within(reopened).getByLabelText('访问令牌') as HTMLInputElement).value).toBe('');
    expect(within(reopened).getByText(/已保存令牌不回显/)).toBeTruthy();
  });

  it('lists saved hosts, confirms activation and removal with local-only wording', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA, [hostB]) });
    renderPage(f);
    const list = await screen.findByRole('region', { name: '已保存主机' });
    expect(within(list).getByText('开发机')).toBeTruthy();
    expect(within(list).getByText('受信服务')).toBeTruthy();
    expect(within(list).getByText('当前使用')).toBeTruthy();
    fireEvent.click(within(list).getByRole('button', { name: '当前主机：开发机' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(within(list).getByRole('button', { name: '使用此主机：受信服务' }));
    const cancelledDialog = await screen.findByRole('dialog', { name: '切换到「受信服务」？' });
    fireEvent.click(within(cancelledDialog).getByRole('button', { name: '取消' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(f.api.activateHost).not.toHaveBeenCalled();
    fireEvent.click(within(list).getByRole('button', { name: '使用此主机：受信服务' }));
    const activateDialog = await screen.findByRole('dialog', { name: '切换到「受信服务」？' });
    expect(within(activateDialog).getByText(/不取消远端任务，也不迁移数据/)).toBeTruthy();
    fireEvent.click(within(activateDialog).getByRole('button', { name: '切换主机' }));
    await waitFor(() => expect(f.api.activateHost).toHaveBeenCalledWith('host-b'));
    await waitFor(() => expect(within(list).getByRole('button', { name: '使用此主机：开发机' })).toBeTruthy());
    expect(within(list).getByText('当前使用')).toBeTruthy();
    fireEvent.click(within(list).getByRole('button', { name: '移除主机：受信服务' }));
    const removeDialog = await screen.findByRole('dialog', { name: '移除「受信服务」？' });
    expect(within(removeDialog).getByText(/只删除雕龙阁本机保存的主机配置，不会删除远端文件、任务或数据/)).toBeTruthy();
    fireEvent.click(within(removeDialog).getByRole('button', { name: '移除主机' }));
    await waitFor(() => expect(f.api.removeHost).toHaveBeenCalledWith('host-b'));
    await waitFor(() => expect(within(list).queryByText('受信服务')).toBeNull());
  });

  it('confirms adding a discovered host when another host is already saved', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA), sshConfig: { hosts: [{ alias: 'gpu', hostName: 'gpu.example.com' }] } });
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '添加此主机：gpu' }));
    const dialog = await screen.findByRole('dialog', { name: '添加「gpu」并切换？' });
    expect(within(dialog).getByText(/切换只断开旧主机的本地观察/)).toBeTruthy();
    expect(f.api.saveHost).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: '添加并切换' }));
    await waitFor(() => expect(f.api.saveHost).toHaveBeenCalledTimes(1));
    expect((f.api.saveHost as any).mock.calls[0][0]).toMatchObject({ name: 'gpu', sshAlias: 'gpu', sshHost: 'gpu.example.com' });
  });

  it('shows SSH discovery failure with retry and keeps manual add available', async () => {
    const f = fixture({ sshConfig: { hosts: [{ alias: 'devbox', hostName: '10.0.0.2' }] } });
    (f.api.sshConfig as any).mockRejectedValueOnce(new Error('无法读取 SSH 配置'));
    renderPage(f);
    expect(await screen.findByText('无法读取 SSH 配置')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: '手动添加主机' }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: '重新读取 SSH 配置' }));
    expect(await screen.findByText('devbox')).toBeTruthy();
    expect(f.api.sshConfig).toHaveBeenCalledTimes(2);
  });

  it('shows an init failure notice and retries loading hosts', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    (f.api.hosts as any).mockRejectedValueOnce(new Error('主机列表不可读'));
    renderPage(f);
    expect(await screen.findByText('主机列表不可读')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试读取' }));
    const savedCard = await screen.findByRole('region', { name: '已保存主机' });
    expect(await within(savedCard).findByText('开发机')).toBeTruthy();
  });

  it('keeps init failures retryable until the Host responds', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    (f.api.hosts as any).mockRejectedValueOnce(new Error('第一次失败')).mockRejectedValueOnce(new Error('第二次失败'));
    renderPage(f);
    expect(await screen.findByText('第一次失败')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试读取' }));
    expect(await screen.findByText('第二次失败')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试读取' }));
    const savedCard = await screen.findByRole('region', { name: '已保存主机' });
    expect(await within(savedCard).findByText('开发机')).toBeTruthy();
  });

  it('shows discovered host save failure inline and keeps the alias selectable', async () => {
    const f = fixture({ sshConfig: { hosts: [{ alias: 'devbox' }] } });
    (f.api.saveHost as any).mockRejectedValueOnce(new Error('保存别名失败'));
    renderPage(f);
    expect((await screen.findAllByText('devbox')).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: '添加此主机：devbox' }));
    expect(await screen.findByText('保存别名失败')).toBeTruthy();
    expect(screen.getByRole('button', { name: '添加此主机：devbox' })).toBeTruthy();
  });

  it('keeps the add form open on save failure, validates URLs and switches modes', async () => {
    const f = fixture();
    (f.api.saveHost as any).mockRejectedValueOnce(new Error('主机配置已满'));
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '手动添加主机' }));
    let dialog = await screen.findByRole('dialog', { name: '添加远端主机' });
    fireEvent.click(within(dialog).getByRole('button', { name: '取消' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '添加远端主机' })).toBeNull());
    fireEvent.click(await screen.findByRole('button', { name: '手动添加主机' }));
    dialog = await screen.findByRole('dialog', { name: '添加远端主机' });
    fireEvent.click(within(dialog).getByRole('button', { name: '已有受信服务' }));
    fireEvent.change(within(dialog).getByLabelText('显示名称'), { target: { value: '失败主机' } });
    fireEvent.change(within(dialog).getByLabelText('受信服务地址'), { target: { value: 'not a url' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存并设为当前主机' }));
    expect(await within(dialog).findByText('请输入以 http:// 或 https:// 开头的受信服务地址。')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'SSH 主机' }));
    expect(within(dialog).getByLabelText('主机地址')).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('显示名称'), { target: { value: '失败主机' } });
    fireEvent.change(within(dialog).getByLabelText('主机地址'), { target: { value: '10.0.0.9' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存并设为当前主机' }));
    expect(await within(dialog).findByText('主机配置已满')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: '添加远端主机' })).toBeTruthy();
  });

  it('renders host summaries without optional fields and technical details in the info card', async () => {
    const bareManaged: RemoteHostConfig = { id: 'bare-m', name: '裸 SSH', mode: 'managed' };
    const bareExternal: RemoteHostConfig = { id: 'bare-e', name: '裸受信', mode: 'external' };
    const richHost: RemoteHostConfig = { ...hostA, root: '/srv/studio', deploymentId: 'deploy-1', sshIdentityFile: '~/.ssh/id_ed25519' };
    const f = fixture({
      view: {
        host: richHost,
        phase: 'ready',
        capabilities: { ...capabilities, dshVersion: undefined, bootId: undefined, activeWork: null },
      },
      hosts: savedHosts(richHost, [bareManaged, bareExternal]),
    });
    renderPage(f);
    const list = await screen.findByRole('region', { name: '已保存主机' });
    expect(within(list).getByText('未配置 SSH 地址')).toBeTruthy();
    expect(within(list).getByText('未填写受信服务地址')).toBeTruthy();
    expect(await screen.findByText('运行中任务：未知')).toBeTruthy();
    expect(screen.getByText('运行中任务：未知').closest('.cs-tooltipTrigger')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '运行中任务说明' }));
    const statusTip = await screen.findByText('包含正在运行的会话、待处理队列与尚未结算的操作。');
    expect(screen.getByText('运行中任务')).toBeTruthy();
    expect(statusTip.closest('.cs-tooltip')?.getAttribute('data-align')).toBe('start');
    expect(statusTip.closest('.cs-tooltip')?.getAttribute('data-side')).toBe('right');
    fireEvent.click(screen.getByRole('button', { name: '查看技术信息' }));
    const card = await screen.findByRole('dialog', { name: '技术信息' });
    expect(within(card).getByText('未知')).toBeTruthy();
    expect(within(card).getByText('/srv/studio')).toBeTruthy();
    expect(within(card).getByText('deploy-1')).toBeTruthy();
    expect(within(card).getByText('~/.ssh/id_ed25519')).toBeTruthy();
    expect(within(card).getByText('dev@10.0.0.2:2222')).toBeTruthy();
    expect(within(list).getByText('devbox · dev@10.0.0.2:2222')).toBeTruthy();
  });

  it('does not load anything while inactive', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    const store = new RemoteControlStore(f.api);
    render(<RemoteConfigPage store={store} active={false} />);
    await act(async () => {});
    expect(f.api.status).not.toHaveBeenCalled();
    expect(f.api.sshConfig).not.toHaveBeenCalled();
    expect(f.api.snapshot).not.toHaveBeenCalled();
  });
});

describe('remote config page · host lifecycle', () => {
  it('connects explicitly and runs prepare → start → connect only after confirmation, stopping on failure', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    const { store } = renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '连接并预检' }));
    await waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(1));
    expect(f.api.prepare).not.toHaveBeenCalled();
    expect(f.api.start).not.toHaveBeenCalled();
    expect(store.view.phase).toBe('ready');
    await act(async () => { await store.disconnect(); });
    fireEvent.click(await screen.findByRole('button', { name: '准备环境并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '准备环境并连接？' });
    expect(within(dialog).getByText(/仅连接不会自动安装或启动/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '准备并连接' }));
    await waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(2));
    expect(f.calls.filter(call => ['prepare', 'start', 'connect'].includes(call))).toEqual(['connect', 'prepare', 'start', 'connect']);
  });

  it('keeps the progress panel and closes the dialog when start fails, then retries', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    (f.api.start as any).mockImplementationOnce(async () => { f.calls.push('start'); throw new Error('启动服务失败'); });
    const { store } = renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '准备环境并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '准备环境并连接？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '准备并连接' }));
    expect(await screen.findByText('启动远端服务失败：启动服务失败')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('环境准备失败')).toBeTruthy();
    expect(screen.getByRole('button', { name: '重试准备并连接' })).toBeTruthy();
    expect(store.prepareConnect.status).toBe('error');
    fireEvent.click(screen.getByRole('button', { name: '重试准备并连接' }));
    await waitFor(() => expect(store.prepareConnect.status).toBe('done'));
    expect(await screen.findByText('环境准备完成')).toBeTruthy();
    expect(f.calls.filter(call => ['prepare', 'start', 'connect'].includes(call))).toEqual(['prepare', 'start', 'prepare', 'start', 'connect']);
  });

  it('closes the confirmation and keeps preparing in the background with step progress across page switches', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    let finishPrepare: (value: RemoteView) => void = () => {};
    (f.api.prepare as any).mockImplementationOnce(() => { f.calls.push('prepare'); return new Promise<RemoteView>(resolve => { finishPrepare = resolve; }); });
    f.setPrepareProgress({ running: true, startedAt: 1, steps: { verify: { status: 'active', detail: '校验运行包并探测远端环境' }, node: { status: 'pending' }, upload: { status: 'pending' }, install: { status: 'pending' } } });
    const { store, rendered } = renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '准备环境并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '准备环境并连接？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '准备并连接' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByRole('region', { name: '环境准备进度' })).toBeTruthy();
    expect(screen.getByText('正在准备远端环境')).toBeTruthy();
    expect(screen.getByLabelText('后台继续，可切换页面')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: '环境准备进度' }).getAttribute('aria-valuenow')).toBe('0');
    expect((screen.getByRole('button', { name: '准备环境并连接' }) as HTMLButtonElement).disabled).toBe(true);
    f.setPrepareProgress({ running: true, startedAt: 1, steps: { verify: { status: 'done', detail: '运行包与远端环境校验通过' }, node: { status: 'active', detail: '下载 Node 24.22.3 并校验 SHA-256' }, upload: { status: 'pending' }, install: { status: 'pending' } } });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 550)); });
    expect(await screen.findByText('下载 Node 24.22.3 并校验 SHA-256')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: '环境准备进度' }).getAttribute('aria-valuenow')).toBe('1');
    rendered.unmount();
    expect(store.prepareConnect.status).toBe('running');
    expect(f.calls).toContain('prepare');
    renderPage(f, { store });
    expect(await screen.findByText('下载 Node 24.22.3 并校验 SHA-256')).toBeTruthy();
    f.setPrepareProgress({ running: false, startedAt: 1, finishedAt: 2, steps: { verify: { status: 'done', detail: '运行包与远端环境校验通过' }, node: { status: 'skipped', detail: '已有 Node 24.22.3，可复用' }, upload: { status: 'skipped', detail: '已有雕龙阁运行时包，无需重新上传' }, install: { status: 'skipped', detail: '已有 DSH 与雕龙阁插件，无需重新安装' } } });
    await act(async () => {
      finishPrepare({ ...f.view, phase: 'ready', capabilities });
      const run = store.startPrepareConnect();
      await run;
    });
    await waitFor(() => expect(store.prepareConnect.status).toBe('done'));
    expect(await screen.findByText('环境准备完成')).toBeTruthy();
    expect(screen.getByText('远端环境已准备并连接。')).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: '环境准备进度' }).getAttribute('aria-valuenow')).toBe('6');
    expect(screen.getByText('已有 DSH 与雕龙阁插件，无需重新安装')).toBeTruthy();
    expect(f.calls.filter(call => ['prepare', 'start', 'connect'].includes(call))).toEqual(['prepare', 'start', 'connect']);
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: '环境准备进度' })).toBeNull());
  });

  it('attributes a prepare failure to the server-reported step', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    (f.api.prepare as any).mockImplementationOnce(async () => {
      f.setPrepareProgress({ running: true, steps: { verify: { status: 'done' }, node: { status: 'active', detail: '下载 Node 24.22.3 并校验 SHA-256' }, upload: { status: 'pending' }, install: { status: 'pending' } } });
      throw new Error('下载超时');
    });
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '准备环境并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '准备环境并连接？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '准备并连接' }));
    expect(await screen.findByText('准备 Node 运行时失败：下载超时')).toBeTruthy();
    expect(screen.getByText('环境准备失败')).toBeTruthy();
  });

  it('disables duplicate host actions while connecting', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    let finish: (value: RemoteView) => void = () => {};
    (f.api.connect as any).mockImplementationOnce(() => new Promise<RemoteView>(resolve => { finish = resolve; }));
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '连接并预检' }));
    const page = screen.getByRole('region', { name: '远端配置' });
    await waitFor(() => expect(page.getAttribute('aria-busy')).toBe('true'));
    const connectButton = screen.getByRole('button', { name: '连接并预检' }) as HTMLButtonElement;
    expect(connectButton.disabled).toBe(true);
    expect((screen.getByRole('button', { name: '准备环境并连接' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(connectButton);
    await act(async () => { finish({ ...f.view, phase: 'ready', capabilities }); });
    await waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('button', { name: '用此主机创作' })).toBeTruthy();
  });

  it('supports use-for-creation, deferred upgrade, reconnect and disconnect', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    const onUse = vi.fn();
    renderPage(f, { onUseForCreation: onUse });
    fireEvent.click(await screen.findByRole('button', { name: '用此主机创作' }));
    expect(onUse).toHaveBeenCalledTimes(1);
    (f.api.upgrade as any).mockImplementationOnce(async () => {
      const message = '远端存在状态未知的任务，更新已延期；如确认没有需要保留的运行中任务，可在远端配置页选择忽略未知状态更新。';
      f.setView({ ...f.view, upgradePending: true, message });
      return { ...f.view, upgradePending: true, message };
    });
    fireEvent.click(screen.getByRole('button', { name: '检查并更新' }));
    const deferredDialog = await screen.findByRole('dialog', { name: '检查并更新远端运行时？' });
    fireEvent.click(within(deferredDialog).getByRole('button', { name: '确认更新' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByRole('region', { name: '远端更新进度' })).toBeTruthy();
    expect(await screen.findByText(/更新已延期/)).toBeTruthy();
    expect(screen.getAllByText(/更新已延期/)).toHaveLength(1);
    expect(f.api.connect).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '重试更新' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '检查并更新' }));
    const upgradeDialog = await screen.findByRole('dialog', { name: '检查并更新远端运行时？' });
    fireEvent.click(within(upgradeDialog).getByRole('button', { name: '确认更新' }));
    expect(await screen.findByText('远端运行时已更新；请重新连接后继续。')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    fireEvent.click(screen.getByRole('button', { name: '连接并预检' }));
    await waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(1));
    fireEvent.click(await screen.findByRole('button', { name: '断开观察' }));
    await waitFor(() => expect(f.api.disconnect).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('已断开观察；远端任务不会被取消。')).toBeTruthy();
  });

  it('closes the update dialog immediately and shows background upgrade progress', async () => {
    const f = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    let finish!: (value: any) => void;
    (f.api.upgrade as any).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '更新并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '检查并更新远端运行时？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '确认更新' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByRole('region', { name: '远端更新进度' })).toBeTruthy();
    expect(screen.getByText('正在更新远端运行时')).toBeTruthy();
    expect(screen.getByLabelText('后台继续，可切换页面')).toBeTruthy();
    expect((screen.getByRole('button', { name: '更新并连接' }) as HTMLButtonElement).disabled).toBe(true);
    finish({ host: hostA, phase: 'disconnected' });
    await waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('远端运行时已更新并重新连接。')).toBeTruthy();
  });

  it('guides needs-update through update-and-connect', async () => {
    const f = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '更新并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '检查并更新远端运行时？' });
    expect(within(dialog).getByText(/更新成功后会重新连接并预检/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '确认更新' }));
    await waitFor(() => expect(f.api.upgrade).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('远端运行时已更新并重新连接。')).toBeTruthy();
  });

  it('offers an explicit ignore-unknown update and confirms the risk once', async () => {
    const f = fixture({ view: { host: hostA, phase: 'needs-update', capabilities: { ...capabilities, activeWork: null } }, hosts: savedHosts(hostA) });
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '忽略未知状态更新' }));
    const dialog = await screen.findByRole('dialog', { name: '忽略未知状态并更新远端运行时？' });
    expect(within(dialog).getByText(/可能中断仍在进行的任务/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '仍然更新' }));
    await waitFor(() => expect(f.api.upgrade).toHaveBeenCalledWith(true));
    await waitFor(() => expect(f.api.connect).toHaveBeenCalledTimes(1));
  });

  it('shows host action errors without losing the saved host', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    (f.api.connect as any).mockRejectedValueOnce(new Error('SSH 握手失败'));
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '连接并预检' }));
    expect(await screen.findByText('SSH 握手失败')).toBeTruthy();
    expect(screen.getByRole('button', { name: '连接并预检' })).toBeTruthy();
  });

  it('places an info icon next to the host name and shows technical details as a hover card', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    renderPage(f);
    await screen.findByRole('button', { name: '查看技术信息' });
    const title = document.querySelector('.cs-remoteMainTitle') as HTMLElement;
    expect(title.textContent).toBe(hostA.name);
    const info = screen.getByRole('button', { name: '查看技术信息' });
    expect(title.nextElementSibling?.className).toBe('cs-remoteTechInfo');
    expect(title.nextElementSibling?.querySelector('button')).toBe(info);
    expect(document.querySelector('details')).toBeNull();
    expect(screen.queryByRole('dialog', { name: '技术信息' })).toBeNull();

    fireEvent.mouseOver(info);
    const card = await screen.findByRole('dialog', { name: '技术信息' });
    expect(info.getAttribute('aria-expanded')).toBe('true');
    expect(within(card).getByText('remote-deployment')).toBeTruthy();
    expect(within(card).getByText('host-hash-123')).toBeTruthy();
    expect(within(card).getByText('24.1.0')).toBeTruthy();
    expect(within(card).getByText('0.4.0')).toBeTruthy();

    fireEvent.mouseOut(info, { relatedTarget: document.body });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '技术信息' })).toBeNull());

    info.focus();
    expect(await screen.findByRole('dialog', { name: '技术信息' })).toBeTruthy();
    fireEvent.keyDown(info, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '技术信息' })).toBeNull());

    fireEvent.click(info);
    expect(await screen.findByRole('dialog', { name: '技术信息' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '关闭技术信息' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '技术信息' })).toBeNull());

    fireEvent.click(info);
    expect(await screen.findByRole('dialog', { name: '技术信息' })).toBeTruthy();
    fireEvent.pointerDown(document.body);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '技术信息' })).toBeNull());
  });

  it('reloads config data when the shell refresh token changes and surfaces SSH reload failures', async () => {
    const f = fixture({
      view: { host: hostA, phase: 'ready', capabilities },
      hosts: savedHosts(hostA),
      sshConfig: { hosts: [{ alias: 'devbox' }] },
    });
    const store = new RemoteControlStore(f.api);
    const onUseForCreation = vi.fn();
    const page = (token: number) => <RemoteConfigPage store={store} onUseForCreation={onUseForCreation} refreshToken={token} />;
    const rendered = render(page(0));
    await screen.findAllByText('devbox');
    await waitFor(() => expect(f.api.snapshot).toHaveBeenCalled());
    await waitFor(() => expect(f.api.modelConfig).toHaveBeenCalled());
    await waitFor(() => expect(f.api.runtimes).toHaveBeenCalled());
    const snapshotCalls = (f.api.snapshot as any).mock.calls.length;
    const modelCalls = (f.api.modelConfig as any).mock.calls.length;
    const runtimeCalls = (f.api.runtimes as any).mock.calls.length;
    rendered.rerender(page(1));
    await waitFor(() => expect((f.api.snapshot as any).mock.calls.length).toBeGreaterThan(snapshotCalls));
    await waitFor(() => expect((f.api.modelConfig as any).mock.calls.length).toBeGreaterThan(modelCalls));
    await waitFor(() => expect((f.api.runtimes as any).mock.calls.length).toBeGreaterThan(runtimeCalls));
    (f.api.sshConfig as any).mockRejectedValueOnce(new Error('SSH 读取失败'));
    fireEvent.click(screen.getByRole('button', { name: '重新读取 SSH 配置' }));
    expect(await screen.findByText('SSH 读取失败')).toBeTruthy();
  });

  it('guides auth-required, incompatible and error phases with retryable actions', async () => {
    const f = fixture({ view: { host: hostA, phase: 'auth-required', message: '鉴权已过期' }, hosts: savedHosts(hostA) });
    const { store } = renderPage(f);
    expect(await screen.findByText('鉴权已过期')).toBeTruthy();
    expect(screen.getByRole('button', { name: '重试连接' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '准备环境并连接' })).toBeTruthy();
    await act(async () => { f.setView({ host: hostA, phase: 'incompatible' }); await store.refresh(); });
    expect(await screen.findByText('远端运行时版本不兼容，请检查并更新后重试。')).toBeTruthy();
    expect(screen.getByRole('button', { name: '更新并连接' })).toBeTruthy();
    await act(async () => { f.setView({ host: hostA, phase: 'error' }); await store.refresh(); });
    expect(await screen.findByText('连接失败，请检查本机 SSH 配置与远端服务后重试。')).toBeTruthy();
    expect(screen.getByRole('button', { name: '重试连接' })).toBeTruthy();
    await act(async () => { f.setView({ host: hostA, phase: 'auth-required' }); await store.refresh(); });
    expect(await screen.findByText('远端鉴权失效，请重新连接；已有受信服务请确认访问令牌仍然有效。')).toBeTruthy();
    await act(async () => { f.setView({ host: hostB, phase: 'error' }); await store.refresh(); });
    expect(await screen.findByText('连接失败，请检查本机 SSH 配置与远端服务后重试。')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '准备环境并连接' })).toBeNull();
  });

  it('shows the connecting state and hides the creation entry without a callback', async () => {
    const f = fixture({ view: { host: hostB, phase: 'connecting' }, hosts: savedHosts(hostB) });
    const store = new RemoteControlStore(f.api);
    render(<RemoteConfigPage store={store} />);
    expect(await screen.findByText('正在连接并预检…')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '准备环境并连接' })).toBeNull();
    await act(async () => { f.setView({ host: hostB, phase: 'ready', message: '已重新连接' }); await store.refresh(); });
    expect(await screen.findByText('已重新连接')).toBeTruthy();
    expect(await screen.findByText('远端运行时已连接')).toBeTruthy();
    expect(screen.queryByText(/运行中任务/)).toBeNull();
    expect(screen.queryByRole('button', { name: '用此主机创作' })).toBeNull();
    expect(screen.getByRole('button', { name: '检查并更新' })).toBeTruthy();
  });

  it('closes the update dialog immediately and reports a reconnect failure in the progress panel', async () => {
    const f = fixture({ view: { host: hostA, phase: 'needs-update', capabilities }, hosts: savedHosts(hostA) });
    (f.api.connect as any).mockRejectedValueOnce(new Error('隧道不可用'));
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '更新并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '检查并更新远端运行时？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '确认更新' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByRole('region', { name: '远端更新进度' })).toBeTruthy();
    expect(await screen.findByText(/连接并预检失败：隧道不可用/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试更新并连接' }));
    await waitFor(() => expect(f.api.upgrade).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('远端运行时已更新并重新连接。')).toBeTruthy();
  });

  it('shows a retry action when prepare fails', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    (f.api.prepare as any).mockRejectedValueOnce(new Error('验证失败'));
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '准备环境并连接' }));
    const dialog = await screen.findByRole('dialog', { name: '准备环境并连接？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '准备并连接' }));
    expect(await screen.findByText('重试准备并连接')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试准备并连接' }));
    await waitFor(() => expect(f.api.prepare).toHaveBeenCalledTimes(2));
  });

  it('renders a retryable boundary when the store cannot be read', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken: any = { subscribe: () => () => {}, version: () => { throw new Error('store 已损坏'); } };
    render(<RemoteConfigPage store={broken} />);
    expect(await screen.findByText(/远端配置页暂不可用/)).toBeTruthy();
    expect(screen.getByRole('button', { name: '重试显示' })).toBeTruthy();
    spy.mockRestore();
  });
});

describe('remote config page · execution runtimes', () => {
  it('closes the runtime preparation dialog immediately and keeps preparing in the background across remounts', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    const original = (f.api.prepareRuntime as any).getMockImplementation();
    let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
    (f.api.prepareRuntime as any).mockImplementationOnce(async (runtime: string) => { await gate; return original(runtime); });
    const { store, rendered } = renderPage(f);
    expect(await screen.findByText('远端运行时已连接')).toBeTruthy();
    await waitFor(() => expect(f.api.runtimes).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('tab', { name: '执行运行时' }));
    const panel = await screen.findByRole('tabpanel', { name: '执行运行时' });
    const codexCard = within(panel).getByText('Codex').closest('.cs-remoteRuntimeCard') as HTMLElement;
    fireEvent.click(within(codexCard).getByRole('button', { name: /准备运行时/ }));
    const dialog = await screen.findByRole('dialog', { name: '准备「Codex」执行运行时？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '准备运行时' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(f.api.prepareRuntime).toHaveBeenCalledWith('codex');
    expect(store.runtimePrepare).toMatchObject({ status: 'running', runtime: 'codex', name: 'Codex' });
    expect(await within(panel).findByText(/Codex 运行时正在准备/)).toBeTruthy();
    expect(within(panel).getByRole('button', { name: '刷新执行运行时' })).toHaveProperty('disabled', true);
    // Switching away unmounts the page; returning with the same shared store restores the background state.
    rendered.unmount();
    renderPage(f, { store });
    expect(await screen.findByText('远端运行时已连接')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: '执行运行时' }));
    const resumedPanel = await screen.findByRole('tabpanel', { name: '执行运行时' });
    expect(await within(resumedPanel).findByText(/Codex 运行时正在准备/)).toBeTruthy();
    release();
    expect(await screen.findByText('Codex 运行时已准备，可以在新对话中使用。')).toBeTruthy();
    await waitFor(() => expect(within(resumedPanel).getAllByText('可用')).toHaveLength(3));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('shows a background runtime preparation failure and allows a retry', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    (f.api.prepareRuntime as any).mockRejectedValueOnce(new Error('远端 CLI 未登录'));
    renderPage(f);
    expect(await screen.findByText('远端运行时已连接')).toBeTruthy();
    await waitFor(() => expect(f.api.runtimes).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('tab', { name: '执行运行时' }));
    const panel = await screen.findByRole('tabpanel', { name: '执行运行时' });
    const codexCard = within(panel).getByText('Codex').closest('.cs-remoteRuntimeCard') as HTMLElement;
    fireEvent.click(within(codexCard).getByRole('button', { name: /准备运行时/ }));
    const dialog = await screen.findByRole('dialog', { name: '准备「Codex」执行运行时？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '准备运行时' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('准备运行时失败：远端 CLI 未登录')).toBeTruthy();
    const retryCard = within(panel).getByText('Codex').closest('.cs-remoteRuntimeCard') as HTMLElement;
    fireEvent.click(within(retryCard).getByRole('button', { name: /准备运行时/ }));
    const retryDialog = await screen.findByRole('dialog', { name: '准备「Codex」执行运行时？' });
    fireEvent.click(within(retryDialog).getByRole('button', { name: '准备运行时' }));
    await waitFor(() => expect(f.api.prepareRuntime).toHaveBeenCalledTimes(2));
    expect(await screen.findByText('Codex 运行时已准备，可以在新对话中使用。')).toBeTruthy();
    await waitFor(() => expect(within(panel).getAllByText('可用')).toHaveLength(3));
  });

  it('lists Codex and Claude Code runtimes and prepares Codex only after explicit confirmation', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    renderPage(f);
    expect(await screen.findByText('远端运行时已连接')).toBeTruthy();
    await waitFor(() => expect(f.api.runtimes).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('tab', { name: '执行运行时' }));
    const panel = await screen.findByRole('tabpanel', { name: '执行运行时' });
    expect(await within(panel).findByText('ACP 2.0 执行运行时')).toBeTruthy();
    expect(within(panel).getByText('Codex')).toBeTruthy();
    expect(within(panel).getByText('Claude Code')).toBeTruthy();
    expect(within(panel).getAllByText('可用')).toHaveLength(2);
    expect(within(panel).getByText('未准备')).toBeTruthy();
    expect(within(panel).getByText(/CLI v0\.180\.0/)).toBeTruthy();
    expect(within(panel).getByText(/2 个模型/)).toBeTruthy();
    expect(within(panel).getByText(/ACP 适配器 v0\.120\.1/)).toBeTruthy();
    expect(within(panel).getByLabelText('Claude Code 默认配置').textContent).toContain('默认模型Opus');
    expect(within(panel).getByLabelText('Claude Code 默认配置').textContent).toContain('默认推理High');
    expect(within(panel).getByLabelText('Claude Code 默认配置').textContent).toContain('默认权限最大权限（bypassPermissions）');
    const codexCard = within(panel).getByText('Codex').closest('.cs-remoteRuntimeCard') as HTMLElement;
    fireEvent.click(within(codexCard).getByRole('button', { name: /准备运行时/ }));
    const dialog = await screen.findByRole('dialog', { name: '准备「Codex」执行运行时？' });
    expect(dialog.textContent).toContain('ACP 2.0 适配器');
    expect(f.api.prepareRuntime).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: '准备运行时' }));
    await waitFor(() => expect(f.api.prepareRuntime).toHaveBeenCalledWith('codex'));
    expect(await screen.findByText('Codex 运行时已准备，可以在新对话中使用。')).toBeTruthy();
    await waitFor(() => {
      const updatedCard = within(panel).getByText('Codex').closest('.cs-remoteRuntimeCard') as HTMLElement;
      expect(within(updatedCard).getByText('重新准备 / 导入配置')).toBeTruthy();
      expect(within(updatedCard).getByLabelText('Codex 默认配置').textContent).toContain('默认模型Model 1');
      expect(within(updatedCard).getByLabelText('Codex 默认配置').textContent).toContain('默认推理High');
      expect(within(updatedCard).getByLabelText('Codex 默认配置').textContent).toContain('默认权限最大权限（agent-full-access）');
    });
    expect(within(panel).getAllByText('可用')).toHaveLength(3);
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(f.api.runtimes).toHaveBeenCalledTimes(2));
    fireEvent.click(within(panel).getByRole('button', { name: '刷新执行运行时' }));
    await waitFor(() => expect(f.api.runtimes).toHaveBeenCalledTimes(3));
  });
  it('shows a runtime load error with a retry action', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    (f.api.runtimes as any).mockRejectedValueOnce(new Error('运行时目录不可读'));
    renderPage(f);
    fireEvent.click(await screen.findByRole('tab', { name: '执行运行时' }));
    const panel = await screen.findByRole('tabpanel', { name: '执行运行时' });
    expect(await within(panel).findByText('运行时目录不可读')).toBeTruthy();
    fireEvent.click(within(panel).getByRole('button', { name: '刷新执行运行时' }));
    await waitFor(() => expect(within(panel).getByText('Codex')).toBeTruthy());
  });
});
describe('remote config page · remote Bot copies', () => {
  it('switches the active host workspace between model and Bot tabs without stacking both sections', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    renderPage(f);
    expect(await screen.findByRole('tabpanel', { name: '模型' })).toBeTruthy();
    expect(screen.queryByRole('tabpanel', { name: 'Bot 副本' })).toBeNull();
    expect(screen.getAllByRole('button', { name: '同步本机模型…' })).toHaveLength(1);
    const modelTab = screen.getByRole('tab', { name: '模型' });
    const botTab = screen.getByRole('tab', { name: 'Bot 副本' });
    expect(modelTab.getAttribute('aria-selected')).toBe('true');
    expect(botTab.getAttribute('aria-selected')).toBe('false');
    fireEvent.click(botTab);
    expect(await screen.findByRole('tabpanel', { name: 'Bot 副本' })).toBeTruthy();
    expect(screen.queryByRole('tabpanel', { name: '模型' })).toBeNull();
    expect(botTab.getAttribute('aria-selected')).toBe('true');
    expect(await screen.findByText('远端 Bot 2 个')).toBeTruthy();
    fireEvent.click(modelTab);
    expect(await screen.findByRole('tabpanel', { name: '模型' })).toBeTruthy();
    expect(screen.queryByRole('tabpanel', { name: 'Bot 副本' })).toBeNull();
  });
  it('renders compact model providers with default badges, provider ids and missing model lists', async () => {
    const modelConfig = {
      available: true,
      providers: [
        { id: 'ark', displayName: 'Ark 火山方舟', models: [{ id: 'm1', name: '模型一' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: true, configured: true },
        { id: 'plain', displayName: 'plain', models: [], configured: true },
      ],
      catalog: { available: true, providers: [], default: { provider: 'ark', model: 'm1' }, failures: [{ id: 'bad' }] },
      default: { provider: 'ark', model: 'm1' }, defaultAvailable: true, message: '模型目录已更新。',
    };
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA), modelConfig });
    renderPage(f);
    expect(await screen.findByText('Ark 火山方舟')).toBeTruthy();
    expect(screen.getByText('ark')).toBeTruthy();
    expect(screen.getByText('默认')).toBeTruthy();
    expect(screen.getByLabelText('Ark 火山方舟 的模型').textContent).toContain('模型一 · 默认');
    expect(screen.getByText('未列出模型')).toBeTruthy();
    expect(screen.getByText('模型目录已更新。')).toBeTruthy();
    expect(screen.getByText(/部分模型服务读取失败：bad/)).toBeTruthy();
  });

  it('renders deployed Bot copies without description, model or skills', async () => {
    const snapshot = makeSnapshot();
    snapshot.data.roles = [snapshot.data.roles[0]];
    snapshot.data.roles[0].description = '';
    snapshot.data.roles[0].model = null;
    snapshot.deployments[snapshot.data.roles[0].id] = {
      deploymentId: 'remote-deployment', roleId: snapshot.data.roles[0].id, sourceRoleId: 'source', sourceId: 'source-1',
      roleRevision: 2, hash: 'c'.repeat(64), createdAt: 'now', skills: [],
    };
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA), snapshot });
    renderPage(f);
    fireEvent.click(await screen.findByRole('tab', { name: 'Bot 副本' }));
    expect(await screen.findByText('模型：远端 DSH 默认')).toBeTruthy();
    expect(screen.getByText(/来源版本 v2/)).toBeTruthy();
    expect(screen.getByText(/Skill：无/)).toBeTruthy();
  });
  it('loads remote Bot copies only when ready and handles viewUnavailable deploys without resending', async () => {
    const snapshot = makeSnapshot();
    snapshot.data.roles[0].name = '远端研究员';
    snapshot.data.roles[0].description = '在远端整理资料';
    snapshot.data.roles[0].model = { provider: 'test', model: 'm', label: '远端模型' };
    snapshot.data.roles[1].description = '';
    snapshot.data.roles[1].model = null;
    snapshot.deployments[snapshot.data.roles[0].id] = {
      deploymentId: 'remote-deployment', roleId: snapshot.data.roles[0].id, sourceRoleId: 'source', sourceId: 'source-1',
      roleRevision: 3, hash: 'c'.repeat(64), createdAt: 'now',
      skills: [{ id: 'skill-1', slug: 'skill', name: '合成 Skill', version: 2, hash: 'd'.repeat(64) }],
    };
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA), snapshot });
    renderPage(f);
    fireEvent.click(await screen.findByRole('tab', { name: 'Bot 副本' }));
    expect(await screen.findByText('远端研究员')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('查看 远端研究员 简介'));
    expect(await screen.findByText('在远端整理资料')).toBeTruthy();
    expect(screen.getByText(/模型：远端模型/)).toBeTruthy();
    expect(screen.getByText(/模型：远端 DSH 默认/)).toBeTruthy();
    expect(screen.getByText(/来源版本 v3/)).toBeTruthy();
    expect(screen.getByText(/合成 Skill v2/)).toBeTruthy();
    expect(screen.getByText(/远端 Bot 2 个/)).toBeTruthy();
    expect(f.api.deploySources).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '从本机模板部署' }));
    const sourceDialog = await screen.findByRole('dialog', { name: '从本机模板部署 Bot' });
    expect(await screen.findByRole('option', { name: '本机模板 · v2' })).toBeTruthy();
    expect(f.api.deploySources).toHaveBeenCalledTimes(1);
    fireEvent.change(within(sourceDialog).getByLabelText('本机 Bot 模板'), { target: { value: 'source-1' } });
    fireEvent.click(within(sourceDialog).getByRole('button', { name: '部署到远端' }));
    const confirm = await screen.findByRole('dialog', { name: '部署选定模板到远端？' });
    expect(within(confirm).getByText(/本机 Bot「本机模板」/)).toBeTruthy();
    (f.api.deploy as any).mockImplementationOnce(async (roleId: string) => ({
      deployment: {
        deploymentId: 'remote-deployment', roleId: 'remote-bot', sourceRoleId: roleId, sourceId: 'source-1',
        roleRevision: 2, hash: 'e'.repeat(64), createdAt: 'now', skills: [],
      },
      viewUnavailable: true,
    }));
    fireEvent.click(within(confirm).getByRole('button', { name: '确认部署' }));
    await waitFor(() => expect(f.api.deploy).toHaveBeenCalledWith('source-1'));
    expect(await screen.findByText(/部署已提交，但远端视图暂不可用/)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    const deployButton = screen.getByRole('button', { name: '从本机模板部署' }) as HTMLButtonElement;
    expect(deployButton.disabled).toBe(true);
    f.setSnapshot({ ...f.snapshot, deployments: { ...f.snapshot.deployments, 'remote-bot': { deploymentId: 'remote-deployment', roleId: 'remote-bot', sourceRoleId: 'source-1', sourceId: 'source-1', roleRevision: 2, hash: 'e'.repeat(64), createdAt: 'now', skills: [] } } });
    fireEvent.click(screen.getByRole('button', { name: '刷新远端 Bot' }));
    expect(await screen.findByText(/部署已生效，远端 Bot 列表已刷新/)).toBeTruthy();
    await waitFor(() => expect((screen.getByRole('button', { name: '从本机模板部署' }) as HTMLButtonElement).disabled).toBe(false));
    expect(f.api.deploy).toHaveBeenCalledTimes(1);
  });

  it('keeps host configuration and connection usable when local template loading fails', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    (f.api.deploySources as any).mockRejectedValueOnce(new Error('本机库损坏'));
    renderPage(f);
    expect(await screen.findByText('远端运行时已连接')).toBeTruthy();
    fireEvent.click(await screen.findByRole('tab', { name: 'Bot 副本' }));
    fireEvent.click(await screen.findByRole('button', { name: '从本机模板部署' }));
    const modal = await screen.findByRole('dialog', { name: '从本机模板部署 Bot' });
    expect(await within(modal).findByText('本机库损坏')).toBeTruthy();
    expect(within(modal).getByRole('button', { name: '重试读取本机模板' })).toBeTruthy();
    fireEvent.click(within(modal).getByRole('button', { name: '重试读取本机模板' }));
    expect(await within(modal).findByRole('option', { name: '本机模板 · v2' })).toBeTruthy();
    fireEvent.click(within(modal).getByRole('button', { name: '取消' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '从本机模板部署 Bot' })).toBeNull());
    expect(screen.getByText('远端运行时已连接')).toBeTruthy();
    expect(screen.queryByText('本机库损坏')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '断开观察' }));
    await waitFor(() => expect(f.api.disconnect).toHaveBeenCalledTimes(1));
  });

  it('does not load the remote snapshot when the host is not ready', async () => {
    const f = fixture({ view: { host: hostA, phase: 'disconnected' }, hosts: savedHosts(hostA) });
    renderPage(f);
    await screen.findByRole('button', { name: '连接并预检' });
    expect(f.api.snapshot).not.toHaveBeenCalled();
    expect(screen.queryByRole('region', { name: 'Bot 副本' })).toBeNull();
  });

  it('reports snapshot failures and empty remote Bot lists', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    (f.api.snapshot as any).mockRejectedValueOnce(new Error('远端列表不可读'));
    renderPage(f);
    fireEvent.click(await screen.findByRole('tab', { name: 'Bot 副本' }));
    expect(await screen.findByText('远端列表不可读')).toBeTruthy();
    expect(screen.getByRole('button', { name: '刷新远端 Bot' })).toBeTruthy();
    f.setSnapshot({ ...makeSnapshot(), data: { ...makeSnapshot().data, roles: [] } });
    fireEvent.click(screen.getByRole('button', { name: '刷新远端 Bot' }));
    expect(await screen.findByText('远端还没有 Bot')).toBeTruthy();
  });

  it('deploys with the returned snapshot and closes the dialogs', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    renderPage(f);
    fireEvent.click(await screen.findByRole('tab', { name: 'Bot 副本' }));
    expect(await screen.findByText('远端研究员')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '从本机模板部署' }));
    await screen.findByRole('option', { name: '本机模板 · v2' });
    fireEvent.change(screen.getByLabelText('本机 Bot 模板'), { target: { value: 'source-1' } });
    fireEvent.click(screen.getByRole('button', { name: '部署到远端' }));
    const confirm = await screen.findByRole('dialog', { name: '部署选定模板到远端？' });
    const nextSnapshot = makeSnapshot();
    const deployment = {
      deploymentId: 'remote-deployment', roleId: 'remote-bot', sourceRoleId: 'source-1', sourceId: 'source-1',
      roleRevision: 2, hash: 'e'.repeat(64), createdAt: 'now', skills: [],
    };
    nextSnapshot.deployments['remote-bot'] = deployment;
    (f.api.deploy as any).mockImplementationOnce(async (roleId: string) => ({ deployment: { ...deployment, sourceRoleId: roleId }, snapshot: nextSnapshot }));
    f.setSnapshot(nextSnapshot);
    fireEvent.click(within(confirm).getByRole('button', { name: '确认部署' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect((f.api.snapshot as any).mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(screen.queryByText(/部署已提交，但远端视图暂不可用/)).toBeNull();
    expect((screen.getByRole('button', { name: '从本机模板部署' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('shows remote model providers, default availability and syncs a local provider through an explicit modal', async () => {
    const modelConfig = {
      available: true,
      providers: [{ id: 'ark', displayName: 'ark', api: 'openai-responses', baseURL: 'https://ark.example/api/v3', models: [{ id: 'm', name: '模型一' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: false, configured: true }],
      catalog: { available: true, providers: [{ id: 'ark', name: 'ark', models: [{ id: 'm', name: '模型一' }] }], routableProviders: ['ark'], default: { provider: 'deepseek-official', model: 'deepseek-flash' }, failures: [] },
      default: { provider: 'deepseek-official', model: 'deepseek-flash' },
      defaultAvailable: false,
      defaultMessage: '默认模型服务「deepseek-official」尚未配置。',
    };
    const f = fixture({
      view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA), modelConfig,
      modelSources: [{ id: 'ark', displayName: 'ark', api: 'openai-responses', baseURL: 'https://ark.example/api/v3', models: [{ id: 'm', name: '模型一' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: true }],
    });
    renderPage(f);
    expect(await screen.findByRole('tabpanel', { name: '模型' })).toBeTruthy();
    expect(await screen.findByText('ark')).toBeTruthy();
    expect(screen.getByText('凭据未配置')).toBeTruthy();
    expect(screen.getByLabelText('远端模型概览').textContent).toContain('模型服务 1');
    expect(screen.getByLabelText('远端模型概览').textContent).toContain('模型 1');
    expect(screen.getByLabelText('远端模型概览').textContent).toContain('凭据就绪 0/1');
    expect(screen.getByLabelText('ark 的模型').textContent).toContain('模型一');
    expect(screen.getByText(/默认模型服务「deepseek-official」尚未配置/)).toBeTruthy();
    expect(screen.queryByLabelText('设置默认模型')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '同步本机模型…' }));
    const dialog = await screen.findByRole('dialog', { name: '同步本机模型到远端' });
    const sourceButton = await within(dialog).findByRole('button', { name: '选择本机模型服务：ark' });
    expect(sourceButton.getAttribute('aria-pressed')).toBe('true');
    expect(within(dialog).getByText('将同步到远端')).toBeTruthy();
    expect(within(dialog).getByText('更新已有模型服务')).toBeTruthy();
    expect(within(dialog).getByText(/远端已有同名模型服务/)).toBeTruthy();
    expect(within(dialog).getByText('https://ark.example/api/v3')).toBeTruthy();
    expect(within(dialog).getByRole('switch', { name: '同时同步本机凭据' }).getAttribute('aria-checked')).toBe('true');
    fireEvent.click(within(dialog).getByRole('button', { name: '同步配置与凭据' }));
    await waitFor(() => expect(f.api.syncModel).toHaveBeenCalledWith('ark', true));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('已将「ark」同步到远端。')).toBeTruthy();
    expect(await screen.findByText('凭据已配置')).toBeTruthy();
    expect(screen.getByLabelText('设置默认模型')).toBeTruthy();
  });

  it('lets the user sync model config without sending the local credential', async () => {
    const f = fixture({
      view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA),
      modelConfig: {
        available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null,
      },
      modelSources: [{ id: 'ark', displayName: 'ark', models: [{ id: 'm1' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: true }],
    });
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '同步本机模型…' }));
    const dialog = await screen.findByRole('dialog', { name: '同步本机模型到远端' });
    expect(within(dialog).getByText('新增模型服务')).toBeTruthy();
    const credentialSwitch = await within(dialog).findByRole('switch', { name: '同时同步本机凭据' });
    fireEvent.click(credentialSwitch);
    expect(credentialSwitch.getAttribute('aria-checked')).toBe('false');
    expect(within(dialog).getByText(/本次不会发送凭据/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '仅同步模型配置' }));
    await waitFor(() => expect(f.api.syncModel).toHaveBeenCalledWith('ark', false));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('sets the remote default model through an explicit confirmation', async () => {
    const modelConfig = {
      available: true,
      providers: [{ id: 'ark', displayName: 'ark', models: [{ id: 'm1', name: '模型一' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: true, configured: true }],
      catalog: { available: true, providers: [{ id: 'ark', name: 'ark', models: [{ id: 'm1', name: '模型一' }] }], routableProviders: ['ark'], default: { provider: 'deepseek-official', model: 'deepseek-flash' }, failures: [] },
      default: { provider: 'deepseek-official', model: 'deepseek-flash' },
      defaultAvailable: false, defaultMessage: '默认模型服务「deepseek-official」尚未配置。',
    };
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA), modelConfig });
    renderPage(f);
    const select = await screen.findByLabelText('设置默认模型') as HTMLSelectElement;
    const option = within(select).getByRole('option', { name: /模型一/ }) as HTMLOptionElement;
    fireEvent.change(select, { target: { value: option.value } });
    const confirm = await screen.findByRole('dialog', { name: '将默认模型设为「ark / 模型一」？' });
    fireEvent.click(within(confirm).getByRole('button', { name: '设为默认' }));
    await waitFor(() => expect(f.api.setDefaultModel).toHaveBeenCalledWith('ark', 'm1'));
    expect(await screen.findByText('已将默认模型设为 ark / m1。')).toBeTruthy();
    expect(screen.queryByText(/默认模型服务「deepseek-official」尚未配置/)).toBeNull();
  });

  it('disables default-model options from services without credentials', async () => {
    const modelConfig = {
      available: true,
      providers: [
        { id: 'ark', displayName: 'ark', models: [{ id: 'm1', name: '模型一' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: true, configured: true },
        { id: 'plain', displayName: 'Plain', models: [{ id: 'p1', name: '模型P' }], apiKeyEnv: 'PLAIN_API_KEY', credentialConfigured: false, configured: true },
      ],
      catalog: { available: true, providers: [{ id: 'ark', name: 'ark', models: [{ id: 'm1' }] }, { id: 'plain', name: 'Plain', models: [{ id: 'p1' }] }], routableProviders: ['ark', 'plain'], default: { provider: 'ark', model: 'm1' }, failures: [] },
      default: { provider: 'ark', model: 'm1' }, defaultAvailable: true,
    };
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA), modelConfig });
    const first = renderPage(f);
    const select = await screen.findByLabelText('设置默认模型') as HTMLSelectElement;
    const plainOption = within(select).getByRole('option', { name: /模型P/ }) as HTMLOptionElement;
    expect(plainOption.disabled).toBe(true);
    expect(plainOption.textContent).toContain('凭据未配置');
    const arkOption = within(select).getByRole('option', { name: /模型一/ }) as HTMLOptionElement;
    expect(arkOption.disabled).toBe(false);
    first.rendered.unmount();
    const onlyPlain = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA), modelConfig: { ...modelConfig, providers: [modelConfig.providers[1]], default: { provider: 'plain', model: 'p1' }, defaultAvailable: false, defaultMessage: '默认模型服务「Plain」的凭据尚未配置。' } });
    renderPage(onlyPlain);
    expect(await screen.findByText(/默认模型服务「Plain」的凭据尚未配置/)).toBeTruthy();
    expect(screen.queryByLabelText('设置默认模型')).toBeNull();
  });
  it('retries model config reads and explains when no local model service can be synced', async () => {
    const f = fixture({ view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA) });
    (f.api.modelConfig as any).mockRejectedValueOnce(new Error('远端模型目录失败'));
    renderPage(f);
    expect(await screen.findByText('远端模型目录失败')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试读取模型' }));
    await waitFor(() => expect((f.api.modelConfig as any).mock.calls.length).toBeGreaterThanOrEqual(2));
    expect(await screen.findByText('远端还没有模型服务')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '同步本机模型…' }));
    const dialog = await screen.findByRole('dialog', { name: '同步本机模型到远端' });
    expect(await within(dialog).findByText('本机没有可同步的模型服务')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '取消' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('warns when a local model service has no credential and surfaces sync failures', async () => {
    const f = fixture({
      view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA),
      modelSources: [{ id: 'ark', displayName: 'ark', models: [{ id: 'm1' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: false }],
    });
    (f.api.syncModel as any).mockRejectedValueOnce(new Error('同步被拒绝'));
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '同步本机模型…' }));
    const dialog = await screen.findByRole('dialog', { name: '同步本机模型到远端' });
    expect(await within(dialog).findByText(/没有可用凭据；只会同步模型配置/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '仅同步模型配置' }));
    expect(await within(dialog).findByText('同步被拒绝')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: '同步本机模型到远端' })).toBeTruthy();
  });

  it('hides the remote workspace tabs and model actions before the host is ready', async () => {
    const f = fixture();
    renderPage(f);
    expect(await screen.findByText('还没有当前主机')).toBeTruthy();
    expect(screen.queryByRole('tab', { name: '模型' })).toBeNull();
    expect(screen.queryByRole('button', { name: '刷新模型' })).toBeNull();
  });

  it('assesses default model availability for older remote runtimes', async () => {
    const ready = { view: { host: hostA, phase: 'ready' as const, capabilities }, hosts: savedHosts(hostA) };
    const base = { available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null };
    const cases = [
      { config: base, expected: /远端 DSH 没有设置默认模型/ },
      { config: { ...base, default: { provider: 'ark', model: 'm1' }, catalog: { available: false, providers: [], default: null, failures: [] } }, expected: /无法确认默认模型状态/ },
      { config: { ...base, default: { provider: 'ark', model: 'm1' }, catalog: { available: true, providers: [{ id: 'ark', models: [{ id: 'm1' }] }], routableProviders: ['other'], default: { provider: 'ark', model: 'm1' }, failures: [] } }, expected: /不在远端可路由的模型服务中/ },
      { config: { ...base, default: { provider: 'ark', model: 'm1' }, catalog: { available: true, providers: [], default: { provider: 'ark', model: 'm1' }, failures: [] } }, expected: /尚未配置/ },
      { config: { ...base, providers: [{ id: 'ark', displayName: 'ark', apiKeyEnv: 'ARK_API_KEY', credentialConfigured: false, models: [{ id: 'm1' }], configured: true }], default: { provider: 'ark', model: 'm1' }, catalog: { available: true, providers: [{ id: 'ark', models: [{ id: 'm1' }] }], default: { provider: 'ark', model: 'm1' }, failures: [] } }, expected: /凭据尚未配置/ },
      { config: { ...base, providers: [{ id: 'ark', displayName: 'ark', apiKeyEnv: 'ARK_API_KEY', credentialConfigured: true, models: [{ id: 'm1' }], configured: true }], default: { provider: 'ark', model: 'missing' }, catalog: { available: true, providers: [{ id: 'ark', models: [{ id: 'm1' }] }], default: { provider: 'ark', model: 'missing' }, failures: [] } }, expected: /不在模型服务/ },
      { config: { ...base, providers: [{ id: 'ollama', displayName: 'ollama', credentialConfigured: false, models: [{ id: 'm1' }], configured: true }], default: { provider: 'ollama', model: 'm1' }, catalog: { available: true, providers: [{ id: 'ollama', models: [{ id: 'm1' }] }], routableProviders: ['ollama'], default: { provider: 'ollama', model: 'm1' }, failures: [] } }, expected: '未引用凭据', badge: '可用' },
      { config: { ...base, default: { provider: 'deepseek-official', model: 'deepseek-flash' }, catalog: { available: true, providers: [{ id: 'deepseek-official', name: 'DeepSeek', models: [{ id: 'deepseek-flash' }] }], routableProviders: ['deepseek-official'], default: { provider: 'deepseek-official', model: 'deepseek-flash' }, failures: [] } }, expected: '可用' },
    ];
    for (const item of cases) {
      const f = fixture({ ...ready, modelConfig: item.config });
      const { rendered } = renderPage(f);
      if (item.expected) expect(await screen.findByText(item.expected)).toBeTruthy();
      if (item.badge) expect(await screen.findByText(item.badge)).toBeTruthy();
      rendered.unmount();
    }
  });

  it('shows catalog failures and hides sync when remote model configuration is unavailable', async () => {
    const f = fixture({
      view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA),
      modelConfig: { available: false, providers: [], catalog: { available: false, providers: [], default: null, failures: [{ id: 'bad', name: '坏服务', message: '失败' }] }, default: null, message: '远端 DSH 没有提供模型配置服务。' },
    });
    renderPage(f);
    expect(await screen.findByText('远端 DSH 没有提供模型配置服务。')).toBeTruthy();
    expect(screen.getByText(/部分模型服务读取失败：坏服务/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: '同步本机模型…' })).toBeNull();
  });

  it('retries local model sources and lets the user switch to a service without credentials', async () => {
    const f = fixture({
      view: { host: hostA, phase: 'ready', capabilities }, hosts: savedHosts(hostA),
      modelSources: [
        { id: 'ark', displayName: 'ark', models: [{ id: 'm1' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: true },
        { id: 'plain', displayName: 'plain', models: [{ id: 'p1' }], credentialConfigured: false },
      ],
    });
    (f.api.modelSources as any).mockRejectedValueOnce(new Error('本机模型读取失败'));
    renderPage(f);
    fireEvent.click(await screen.findByRole('button', { name: '同步本机模型…' }));
    const dialog = await screen.findByRole('dialog', { name: '同步本机模型到远端' });
    expect(await within(dialog).findByText('本机模型读取失败')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '重试读取本机模型' }));
    expect(await within(dialog).findByRole('button', { name: '选择本机模型服务：ark' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '选择本机模型服务：plain' }));
    expect(await within(dialog).findByText(/本机模型服务「plain」没有可用凭据/)).toBeTruthy();
    expect(within(dialog).queryByRole('switch')).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: '仅同步模型配置' }));
    await waitFor(() => expect(f.api.syncModel).toHaveBeenCalledWith('plain', false));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
