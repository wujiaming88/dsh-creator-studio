import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { apply, defaultStudioRoot, inject, name } from '../src/index';
import { STUDIO_API_PREFIX } from '../src/shared/constants';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

function fakeContext() {
  const routes: any[] = [];
  const cleanups: any[] = [];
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
  };
  return { ctx, routes, cleanups };
}

async function tempDir() {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-plugin-'));
  dirs.push(dir);
  return dir;
}

describe('host plugin entry', () => {
  it('declares the Host dependency and a display name', () => {
    expect(inject).toEqual(['webServer']);
    expect(name).toBe('creator-studio');
  });

  it('registers an authenticated prefix route, then disposes it with the effect', async () => {
    const dir = await tempDir();
    const { ctx, routes, cleanups } = fakeContext();
    const returned = apply(ctx, { studioRoot: dir, apiPath: '/creator-studio/custom-api/' });
    expect(returned).toBeTypeOf('function');
    expect(routes).toHaveLength(1);
    expect(routes[0]).toMatchObject({
      kind: 'prefix',
      path: '/creator-studio/custom-api',
      auth: 'required',
    });
    expect(typeof routes[0].handler).toBe('function');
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

  it('rejects an apiPath that does not start with a slash', async () => {
    const dir = await tempDir();
    const { ctx, routes } = fakeContext();
    expect(() => apply(ctx, { studioRoot: dir, apiPath: 'no-slash' })).toThrow(/must start with/);
    expect(routes).toHaveLength(0);
  });

  it('reads DSH Agent Presets through the optional host service into the runtime snapshot', async () => {
    const dir = await tempDir();
    const { ctx, routes } = fakeContext();
    const get = vi.fn((service: string) => service === 'agentPresets' ? {
      list: async () => [{ id: 'writer', name: '写作 Agent' }],
      resolve: async () => ({ id: 'writer' }),
    } : undefined);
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
      expect(body.executionCatalog.environments[0]).toMatchObject({
        id: 'dsh', available: true, defaultAgentId: 'writer',
        agents: [{ id: 'writer', name: '写作 Agent', isDefault: true }],
      });
      expect(get).toHaveBeenCalledWith('agentPresets');
      expect(get).toHaveBeenCalledWith('llm');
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
