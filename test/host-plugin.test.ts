import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { apply, defaultStudioRoot, inject, name } from '../src/index';
import {
  AUDIO_GENERATE_TOOL_NAME,
  BRIEF_SAVE_TOOL_NAME,
  EXECUTION_COMPLETE_TOOL_NAME,
  IMAGE_GENERATE_TOOL_NAME,
  MAIN_JOB_STATUS_TOOL_NAME,
  MAIN_REQUEST_PUBLISH_TOOL_NAME,
  MAIN_SKILL_COMPARE_TOOL_NAME,
  MAIN_SKILL_FOLLOWUP_TOOL_NAME,
  MAIN_SKILL_START_TOOL_NAME,
  MAIN_SNAPSHOT_TOOL_NAME,
  MAIN_TASK_REVISE_TOOL_NAME,
  MAIN_TASK_START_TOOL_NAME,
  SKILL_SAVE_TOOL_NAME,
  STUDIO_API_PREFIX,
  THREE_D_GENERATE_TOOL_NAME,
  VIDEO_GENERATE_TOOL_NAME,
} from '../src/shared/constants';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

function fakeContext(services: Record<string, any> = {}) {
  const routes: any[] = [];
  const cleanups: any[] = [];
  const tools: any[] = [];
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
    get(service: string) {
      if (service === 'tools') return { register: (tool: any) => { tools.push(tool); } };
      return services[service];
    },
  };
  return { ctx, routes, cleanups, tools };
}

async function tempDir() {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-plugin-'));
  dirs.push(dir);
  return dir;
}

describe('host plugin entry', () => {
  it('declares its Host dependencies and a display name', () => {
    expect(inject).toEqual(['webServer', 'tools']);
    expect(name).toBe('creator-studio');
  });

  it('registers the Agent tools, media tools, an authenticated prefix route and disposes the route with its effect', async () => {
    const dir = await tempDir();
    const { ctx, routes, cleanups, tools } = fakeContext();
    const returned = apply(ctx, { studioRoot: dir, apiPath: '/creator-studio/custom-api/' });
    expect(returned).toBeTypeOf('function');
    expect(routes).toHaveLength(1);
    expect(routes[0]).toMatchObject({ kind: 'prefix', path: '/creator-studio/custom-api', auth: 'required' });
    expect(typeof routes[0].handler).toBe('function');
    const registered = tools.map(tool => tool.name);
    expect(registered).toHaveLength(15);
    expect(registered).toEqual([
      SKILL_SAVE_TOOL_NAME, BRIEF_SAVE_TOOL_NAME, EXECUTION_COMPLETE_TOOL_NAME,
      MAIN_SNAPSHOT_TOOL_NAME, MAIN_TASK_START_TOOL_NAME, MAIN_TASK_REVISE_TOOL_NAME, MAIN_JOB_STATUS_TOOL_NAME,
      MAIN_SKILL_START_TOOL_NAME, MAIN_SKILL_FOLLOWUP_TOOL_NAME, MAIN_SKILL_COMPARE_TOOL_NAME, MAIN_REQUEST_PUBLISH_TOOL_NAME,
      IMAGE_GENERATE_TOOL_NAME, AUDIO_GENERATE_TOOL_NAME, VIDEO_GENERATE_TOOL_NAME, THREE_D_GENERATE_TOOL_NAME,
    ]);
    const mainTools = registered.filter(name => name.startsWith('creator_studio_main_'));
    expect(mainTools).toHaveLength(8);
    expect(mainTools).toEqual([
      MAIN_SNAPSHOT_TOOL_NAME, MAIN_TASK_START_TOOL_NAME, MAIN_TASK_REVISE_TOOL_NAME, MAIN_JOB_STATUS_TOOL_NAME,
      MAIN_SKILL_START_TOOL_NAME, MAIN_SKILL_FOLLOWUP_TOOL_NAME, MAIN_SKILL_COMPARE_TOOL_NAME, MAIN_REQUEST_PUBLISH_TOOL_NAME,
    ]);
    expect(registered.filter(name => /memory/i.test(name))).toEqual([]);
    expect(tools.every(tool => tool.execute && tool.output && tool.parameters)).toBe(true);
    (returned as any)();
    expect(cleanups).toContain('disposed');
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
      expect(get).toHaveBeenCalledWith('tools');
      expect(get).toHaveBeenCalledWith('sessionTitle');
    } finally {
      await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  });

  it('resolves the default data root from DSH_PROFILE_DIR or the home fallback', () => {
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
});
