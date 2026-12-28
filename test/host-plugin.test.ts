import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import Database from 'better-sqlite3';
import {
  apply,
  createCreatorStudioTools,
  defaultStudioRoot,
  inject,
  isCreatorStudioAgent,
  name,
  registerCreatorStudioTools,
} from '../src/index';
import {
  AUDIO_GENERATE_TOOL_NAME,
  BRIEF_SAVE_TOOL_NAME,
  EXECUTION_COMPLETE_TOOL_NAME,
  IMAGE_GENERATE_TOOL_NAME,
  SKILL_SAVE_TOOL_NAME,
  STUDIO_API_PREFIX,
  THREE_D_GENERATE_TOOL_NAME,
  VIDEO_GENERATE_TOOL_NAME,
} from '../src/shared/constants';

const dirs: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

function fakeContext(services: Record<string, any> = {}) {
  const routes: any[] = [];
  const cleanups: any[] = [];
  const tools: any[] = [];
  const listeners = new Map<string, Function[]>();
  const ctx: any = {
    webServer: {
      register(route: any) {
        routes.push(route);
        return () => { cleanups.push('disposed'); };
      },
    },
    effect(fn: () => unknown) {
      const dispose = fn();
      cleanups.push(dispose);
      return dispose;
    },
    on(event: string, listener: Function) {
      const list = listeners.get(event) ?? [];
      list.push(listener);
      listeners.set(event, list);
      return () => {
        const current = listeners.get(event) ?? [];
        listeners.set(event, current.filter(entry => entry !== listener));
      };
    },
    emit(event: string, payload: any) {
      for (const listener of [...(listeners.get(event) ?? [])]) listener(payload);
    },
    get(service: string) {
      if (service === 'tools') return { register: (tool: any) => { tools.push(tool); } };
      return services[service];
    },
  };
  return { ctx, routes, cleanups, tools, listeners };
}

async function tempDir() {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-plugin-'));
  dirs.push(dir);
  return dir;
}

describe('host plugin entry', () => {
  it('requires public connection only in runtime mode and rejects forged native tool ownership', async () => {
    const dir = await tempDir();
    const missing = fakeContext();
    expect(() => apply(missing.ctx, { studioRoot: dir, runtimeOnly: true })).toThrow(/公开连接服务/);
    const services = { connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) } };
    const remote = fakeContext(services);
    apply(remote.ctx, { studioRoot: dir, runtimeOnly: true });
    expect(remote.routes).toHaveLength(1);
    expect(remote.routes[0].path).toBe('/creator-studio/runtime');
    const register = vi.fn();
    remote.ctx.emit('agent/created', { agent: { id: 'creator-studio-forged', session: { header: { id: 'creator-studio-forged', cwd: path.join(dir, 'sessions', 'creator-studio-forged') } }, ctx: { get: () => ({ register }) } } });
    expect(register).not.toHaveBeenCalled();
    remote.ctx.emit('agent/disposed', {});
    for (const dispose of remote.cleanups) if (typeof dispose === 'function') await dispose();
  });

  it('keeps remote control available when the local database is corrupt without initializing it', async () => {
    const dir = await tempDir();
    await writeFile(path.join(dir, 'studio.db'), 'not a database');
    const remoteStateRoot = path.join(dir, 'remote-state');
    const context = fakeContext({ connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) } });
    apply(context.ctx, { studioRoot: dir, remoteStateRoot });
    expect(context.routes).toHaveLength(2);
    const remoteRoute = context.routes.find(route => route.path === '/creator-studio/api/remote');
    const server = http.createServer(remoteRoute.handler);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    try {
      const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/creator-studio/api/remote/status`);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ phase: 'unconfigured', host: null });
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
      for (const dispose of context.cleanups) if (typeof dispose === 'function') await dispose();
    }
  });

  it('registers exactly seven runtime tools after persistent native binding and fences each call', async () => {
    const dir = await tempDir();
    const installed = path.join(dir, 'dsh-package.json');
    await writeFile(installed, JSON.stringify({ version: '0.4.0-rc.1' }));
    const agents = new Map<string, any>();
    const definitions: any[] = [];
    const agentCtx = { get: (service: string) => service === 'tools' ? { register: (tool: any) => { definitions.push(tool); return () => {}; } } : service === 'systemPrompt' ? { section: vi.fn() } : undefined };
    let context: ReturnType<typeof fakeContext>;
    const native = { get: (id: string) => agents.get(id), create: async (request: any) => {
      await request.setup(agentCtx);
      const agent = { id: request.sessionId, ctx: agentCtx, status: 'idle', model: { current: () => request.agentOptions },
        session: { id: request.sessionId, header: { id: request.sessionId, cwd: request.meta.cwd, agentPreset: request.meta.agentPreset }, readEvents: async () => [] }, inbox: { nextTurn: [], nextStep: [] } };
      agents.set(agent.id, agent); context.ctx.emit('agent/created', { agent });
      expect(definitions).toHaveLength(0);
      return { agent };
    }};
    context = fakeContext({ agents: native, connection: { admit: () => ({ peer: { principal: { kind: 'owner' } } }) }, profileContext: { installAnchor: installed },
      agentPresets: { resolve: async () => ({ id: 'minimal' }), mount: vi.fn(), inspectCompositions: () => [] },
      agentDefaultModel: { currentSelection: () => ({ provider: 'test', model: 'text' }) }, sessionController: { prompt: async () => ({ accepted: true }) } });
    apply(context.ctx, { studioRoot: dir, runtimeOnly: true });
    const server = http.createServer(context.routes[0].handler);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/creator-studio/runtime`;
    const action = async (command: any) => { const r = await fetch(base + '/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(command) }); return r.json(); };
    try {
      const cap = await (await fetch(base + '/capabilities')).json() as any;
      expect(cap).toMatchObject({ runtimeOnly: true, version: '0.27.2', dshVersion: '0.4.0-rc.1' });
      expect(cap.hostHash).toMatch(/^[a-f0-9]{64}$/);
      const target = 'remote-root-tools';
      const created = await action({ operationId: 'root-create', action: 'conversation.create', conversationId: target, payload: { conversationId: target } }) as any;
      const bot = created.snapshot.data.roles[0];
      const selected = await action({ operationId: 'root-select', action: 'conversation.bot.set', conversationId: target, expectedRevision: created.snapshot.revisions['conversation:' + target], payload: { botId: bot.id } }) as any;
      const chatted = await action({ operationId: 'root-chat', action: 'conversation.chat', conversationId: target, expectedRevision: selected.snapshot.revisions['conversation:' + target], payload: { text: '文本测试' } }) as any;
      expect(chatted.receipt).toMatchObject({status: 'admitted'});
      expect(definitions).toHaveLength(7);
      const agent = agents.values().next().value!;
      const brief = definitions.find(tool => tool.name === BRIEF_SAVE_TOOL_NAME);
      await brief.execute({ title: '测试任务', content: '仅文本交付' }, { agent, callId: 'brief-root-1' });
      await expect(definitions.find(tool => tool.name === IMAGE_GENERATE_TOOL_NAME).execute({}, { agent })).rejects.toThrow();
      const creation = chatted.snapshot.data.creations[0];
      const snapshot = await (await fetch(base + '/snapshot?conversationId=' + target)).json() as any;
      expect(snapshot.data.creations[0].brief.title).toBe('测试任务');
      expect(creation.conversationId).toBe(target);
      context.ctx.emit('agent/disposed', { agent });
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
      for (const dispose of context.cleanups) if (typeof dispose === 'function') await dispose();
    }
  });

  it('declares its Host dependencies and a display name', () => {
    expect(inject).toEqual(['webServer']);
    expect(name).toBe('creator-studio');
  });

  it('registers 7 tools only on owned Agent scopes, never on the plugin root, and cleans them up', async () => {
    const dir = await tempDir();
    const { ctx, routes, cleanups, tools, listeners } = fakeContext();
    const returned = apply(ctx, { studioRoot: dir, apiPath: '/creator-studio/custom-api/' });
    expect(returned).toBeTypeOf('function');
    expect(routes).toHaveLength(1);
    expect(routes[0]).toMatchObject({ kind: 'prefix', path: '/creator-studio/custom-api', auth: 'required' });
    expect(typeof routes[0].handler).toBe('function');
    expect(tools).toEqual([]);
    expect(listeners.get('agent/created')).toHaveLength(1);
    expect(listeners.get('agent/disposed')).toHaveLength(1);

    const definitions = createCreatorStudioTools({} as any, {} as any);
    const registered = definitions.map(tool => tool.name);
    expect(registered).toHaveLength(7);
    expect(registered).toEqual([
      SKILL_SAVE_TOOL_NAME, BRIEF_SAVE_TOOL_NAME, EXECUTION_COMPLETE_TOOL_NAME,
      IMAGE_GENERATE_TOOL_NAME, AUDIO_GENERATE_TOOL_NAME, VIDEO_GENERATE_TOOL_NAME, THREE_D_GENERATE_TOOL_NAME,
    ]);
    expect(registered.some(name => name.startsWith('creator_studio_main_'))).toBe(false);
    expect(registered.filter(name => /memory/i.test(name))).toEqual([]);
    expect(definitions.every(tool => tool.execute && tool.output && tool.parameters)).toBe(true);

    const normalRegister = vi.fn();
    ctx.emit('agent/created', {
      agent: {
        session: { id: 'session-native', header: { cwd: path.join(dir, 'workspace') } },
        ctx: { get: () => ({ register: normalRegister }) },
      },
    });
    expect(normalRegister).not.toHaveBeenCalled();
    expect(isCreatorStudioAgent({}, dir)).toBe(false);
    expect(isCreatorStudioAgent({
      session: { header: { id: 'creator-studio-header', cwd: path.join(dir, 'sessions', 'creator-studio-header') } },
    }, dir)).toBe(true);
    expect(isCreatorStudioAgent({
      id: 'creator-studio-direct',
      session: { header: { cwd: path.join(dir, 'sessions', 'creator-studio-direct') } },
    }, dir)).toBe(true);
    expect(() => ctx.emit('agent/created', {})).not.toThrow();

    const sessionId = 'creator-studio-agent-test';
    const scopedRegistered: string[] = [];
    const disposed: string[] = [];
    const agent = {
      session: { id: sessionId, header: { cwd: path.join(dir, 'sessions', sessionId) } },
      ctx: {
        get: (service: string) => service === 'tools' ? {
          register: (tool: any) => {
            scopedRegistered.push(tool.name);
            return () => {
              disposed.push(tool.name);
              if (tool.name === SKILL_SAVE_TOOL_NAME) throw new Error('agent scope already gone');
            };
          },
        } : undefined,
      },
    };
    expect(isCreatorStudioAgent(agent, dir)).toBe(true);
    expect(isCreatorStudioAgent({ ...agent, session: { ...agent.session, header: { cwd: path.join(dir, 'other') } } }, dir)).toBe(false);
    expect(() => registerCreatorStudioTools({ ...agent, ctx: {} }, definitions, dir)).toThrow(/会话级工具注册服务/);
    expect(scopedRegistered).toEqual([]);
    ctx.emit('agent/created', { agent });
    expect(scopedRegistered).toEqual(registered);
    ctx.emit('agent/created', { agent });
    expect(scopedRegistered).toEqual(registered);
    ctx.emit('agent/disposed', {});
    for (const dispose of cleanups.slice()) {
      if (typeof dispose === 'function') dispose();
    }
    expect(disposed).toEqual(registered);
    expect(returned).toBeTypeOf('function');
  });

  it('uses the default route and normalizes a root path', async () => {
    const dir = await tempDir();
    const { ctx, routes } = fakeContext();
    apply(ctx, { studioRoot: ` ${dir} `, apiPath: '' });
    expect(routes[0].path).toBe(STUDIO_API_PREFIX);

    const second = fakeContext();
    apply(second.ctx, { studioRoot: dir, apiPath: '/' });
    expect(second.routes[0].path).toBe(STUDIO_API_PREFIX);

    const third = fakeContext();
    apply(third.ctx, null);
    expect(third.routes[0].path).toBe(STUDIO_API_PREFIX);
  });

  it('rejects an apiPath that does not start with a slash before registering anything', async () => {
    const dir = await tempDir();
    const { ctx, routes } = fakeContext();
    expect(() => apply(ctx, { studioRoot: dir, apiPath: 'no-slash' })).toThrow(/must start with/);
    expect(routes).toHaveLength(0);
  });

  it('treats optional host services gracefully when a context lacks ctx.get', async () => {
    const dir = await tempDir();
    const ctx: any = {
      webServer: { register: () => () => undefined },
      effect(fn: () => unknown) { return fn(); },
    };
    expect(() => apply(ctx, { studioRoot: dir })).not.toThrow();
  });

  it('reads DSH Agent Presets through the optional host service into the runtime snapshot', async () => {
    const dir = await tempDir();
    const { ctx, routes } = fakeContext();
    const get = vi.fn((service: string) => service === 'agentPresets' ? {
      list: async () => [{ id: 'writer', name: '写作 Agent' }],
      resolve: async () => ({ id: 'writer' }),
    } : service === 'tools' ? { register() {} } : undefined);
    ctx.get = get;
    apply(ctx, { studioRoot: dir });
    const server = http.createServer(routes[0].handler);
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => resolve());
    });
    try {
      const address = server.address() as AddressInfo;
      const response = await fetch(`http://127.0.0.1:${address.port}${STUDIO_API_PREFIX}/snapshot`);
      const body = await response.json() as any;
      expect(response.status).toBe(200);
      expect(body).not.toHaveProperty('version');
      expect(body).not.toHaveProperty('memories');
      expect(body.executionCatalog.environments[0]).toMatchObject({
        id: 'dsh', available: true, defaultAgentId: 'writer',
        agents: [{ id: 'writer', name: '写作 Agent', isDefault: true }],
      });
      expect(get).toHaveBeenCalledWith('agentPresets');
      expect(get).toHaveBeenCalledWith('agentDefaultModel');
      expect(get).toHaveBeenCalledWith('llm');
      expect(get).toHaveBeenCalledWith('credentials');
      expect(get).toHaveBeenCalledWith('workingDirectory');
      expect(get).toHaveBeenCalledWith('sessionTitle');
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  });

  it('closes the Studio database when the plugin is disposed, so a DELETE-mode reload is not locked', async () => {
    const dir = await tempDir();
    const openSnapshot = async (context: ReturnType<typeof fakeContext>) => {
      apply(context.ctx, { studioRoot: dir });
      const server = http.createServer(context.routes[0].handler);
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => resolve());
      });
      try {
        const address = server.address() as AddressInfo;
        const response = await fetch(`http://127.0.0.1:${address.port}${STUDIO_API_PREFIX}/snapshot`);
        expect(response.status).toBe(200);
        await response.json();
      } finally {
        await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      }
    };

    const first = fakeContext();
    await openSnapshot(first);
    for (const dispose of first.cleanups.slice()) {
      if (typeof dispose === 'function') dispose();
    }

    const raw = new Database(path.join(dir, 'studio.db'));
    try {
      expect(raw.pragma('journal_mode = DELETE', { simple: true })).toBe('delete');
    } finally {
      raw.close();
    }

    const second = fakeContext();
    await openSnapshot(second);
    for (const dispose of second.cleanups.slice()) {
      if (typeof dispose === 'function') dispose();
    }
  });

  it('resolves the default data root from DSH_PROFILE_DIR or the home fallback', async () => {
    vi.spyOn(os, 'homedir').mockReturnValue(await tempDir());
    const previous = process.env.DSH_PROFILE_DIR;
    try {
      process.env.DSH_PROFILE_DIR = '/tmp/profile-for-test';
      expect(defaultStudioRoot()).toBe(path.join('/tmp/profile-for-test', 'data', 'creator-studio'));
      delete process.env.DSH_PROFILE_DIR;
      expect(defaultStudioRoot()).toBe(path.join(os.homedir(), '.dsh', 'creator-studio'));
    } finally {
      if (previous === undefined) delete process.env.DSH_PROFILE_DIR;
      else process.env.DSH_PROFILE_DIR = previous;
    }
  });

  it('keeps an existing home library when the upgraded profile has no database', async () => {
    const home = await tempDir();
    vi.spyOn(os, 'homedir').mockReturnValue(home);
    vi.stubEnv('DSH_PROFILE', 'desktop');
    vi.stubEnv('DSH_PROFILE_DIR', path.join(home, 'profile'));
    const legacy = path.join(home, '.dsh', 'creator-studio');
    await mkdir(legacy, { recursive: true });
    await writeFile(path.join(legacy, 'studio.db'), 'legacy-library');
    expect(defaultStudioRoot()).toBe(legacy);
    // An empty profile data directory must not hide the original library.
    await mkdir(path.join(home, 'profile', 'data', 'creator-studio'), { recursive: true });
    expect(defaultStudioRoot()).toBe(legacy);
  });

  it('prefers an existing profile database without merging the home library', async () => {
    const home = await tempDir();
    vi.spyOn(os, 'homedir').mockReturnValue(home);
    vi.stubEnv('DSH_PROFILE_DIR', path.join(home, 'profile'));
    const legacy = path.join(home, '.dsh', 'creator-studio');
    const profile = path.join(home, 'profile', 'data', 'creator-studio');
    await mkdir(legacy, { recursive: true });
    await mkdir(profile, { recursive: true });
    await writeFile(path.join(legacy, 'studio.db'), 'legacy-library');
    await writeFile(path.join(profile, 'studio.db'), 'profile-library');
    expect(defaultStudioRoot()).toBe(profile);
  });

  it.each(['web', 'custom', ''])('keeps profile %s isolated from the legacy Desktop library', async profileName => {
    const home = await tempDir();
    vi.spyOn(os, 'homedir').mockReturnValue(home);
    vi.stubEnv('DSH_PROFILE', profileName);
    vi.stubEnv('DSH_PROFILE_DIR', path.join(home, 'profile'));
    const legacy = path.join(home, '.dsh', 'creator-studio');
    await mkdir(legacy, { recursive: true });
    await writeFile(path.join(legacy, 'studio.db'), 'legacy-library');
    expect(defaultStudioRoot()).toBe(path.join(home, 'profile', 'data', 'creator-studio'));
  });

  it('honors an explicit studioRoot even when a legacy database exists', async () => {
    const home = await tempDir();
    vi.spyOn(os, 'homedir').mockReturnValue(home);
    vi.stubEnv('DSH_PROFILE', 'desktop');
    vi.stubEnv('DSH_PROFILE_DIR', path.join(home, 'profile'));
    const legacy = path.join(home, '.dsh', 'creator-studio');
    await mkdir(legacy, { recursive: true });
    await writeFile(path.join(legacy, 'studio.db'), 'legacy-library');
    const explicit = path.join(home, 'explicit');
    const { ctx, routes, cleanups } = fakeContext();
    apply(ctx, { studioRoot: explicit });
    const server = http.createServer(routes[0].handler);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    try {
      const address = server.address() as AddressInfo;
      const response = await fetch(`http://127.0.0.1:${address.port}${STUDIO_API_PREFIX}/snapshot`);
      expect(response.status).toBe(200);
      const raw = new Database(path.join(explicit, 'studio.db'));
      try {
        expect(raw.pragma('user_version', { simple: true })).toBe(5);
      } finally {
        raw.close();
      }
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
      for (const dispose of cleanups) if (typeof dispose === 'function') dispose();
    }
  });
});
