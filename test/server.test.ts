import { afterEach, describe, expect, it, vi } from 'vitest';
import http from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine, StudioError } from '../src/host/studio';
import { STUDIO_API_PREFIX, createStudioHandler, createStudioRoute, type StudioHandler } from '../src/host/server';

interface ServerHandle {
  server: http.Server;
  base: string;
  close: () => Promise<void>;
}

const resources: Array<{ dir?: string; handle?: ServerHandle }> = [];

afterEach(async () => {
  for (const resource of resources.splice(0)) {
    if (resource.handle) {
      resource.handle.server.closeAllConnections?.();
      await resource.handle.close();
    }
    if (resource.dir) await rm(resource.dir, { recursive: true, force: true });
  }
});

async function makeEngine(): Promise<{ engine: StudioEngine; dir: string }> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-server-'));
  resources.push({ dir });
  let seq = 0;
  return {
    engine: new StudioEngine({ rootDir: dir, makeId: prefix => `${prefix}_${++seq}`, now: () => Date.parse('2026-02-01T00:00:00.000Z') + seq * 1000 }),
    dir,
  };
}

async function listen(handler: StudioHandler): Promise<ServerHandle> {
  const server = http.createServer((req, res) => {
    void handler(req, res).catch(error => {
      res.statusCode = 500;
      res.end(String(error));
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('unexpected address');
  const handle: ServerHandle = {
    server,
    base: `http://127.0.0.1:${address.port}`,
    close: () => new Promise<void>((resolve, reject) => server.close(error => (error ? reject(error) : resolve()))),
  };
  resources.push({ handle });
  return handle;
}

async function post(base: string, body: unknown, pathname = `${STUDIO_API_PREFIX}/action`) {
  return fetch(`${base}${pathname}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('creator-studio HTTP API', () => {
  it('returns snapshots, dispatches actions and serves exported content', async () => {
    const { engine } = await makeEngine();
    const server = await listen(createStudioHandler(engine));

    let response = await fetch(`${server.base}${STUDIO_API_PREFIX}/snapshot`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('cache-control')).toBe('no-store');
    let snapshot = await response.json();
    expect(snapshot.projects).toHaveLength(3);

    response = await fetch(`${server.base}/snapshot?fresh=1`);
    expect(response.status).toBe(200);
    expect((await response.json()).version).toBe(1);

    response = await post(server.base, {
      type: 'project.create',
      payload: { title: 'HTTP 接口测试', brief: '通过真实 HTTP 请求创建。', channelIds: ['xiaohongshu', 'x'] },
    });
    expect(response.status).toBe(200);
    let data = await response.json();
    const projectId = data.result.projectId;
    expect(data.snapshot.projects[0].title).toBe('HTTP 接口测试');

    response = await post(server.base, { type: 'project.generate', payload: { projectId } });
    expect(response.status).toBe(200);
    data = await response.json();
    expect(data.snapshot.projects.find((item: any) => item.id === projectId).status).toBe('in_review');

    response = await post(server.base, { type: 'project.approve', payload: { projectId, note: '接口确认' } });
    expect(response.status).toBe(200);
    response = await post(server.base, { type: 'project.export', payload: { projectId } });
    expect(response.status).toBe(200);
    data = await response.json();
    const exportId = data.result.exportId;
    expect(exportId).toMatch(/^export_/);

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/export/${exportId}`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.get('content-disposition')).toContain(`attachment; filename="${exportId}.json"`);
    const bundle = await response.json();
    expect(bundle.format).toBe('dsh-creator-studio.export');
    expect(bundle.approval.note).toBe('接口确认');

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/export/missing`);
    expect(response.status).toBe(404);
    snapshot = await (await fetch(`${server.base}${STUDIO_API_PREFIX}/snapshot`)).json();
    expect(snapshot.exports[0].id).toBe(exportId);
  });

  it('rejects unsupported methods, paths and malformed requests', async () => {
    const { engine } = await makeEngine();
    const server = await listen(createStudioHandler(engine));

    let response = await fetch(`${server.base}${STUDIO_API_PREFIX}/action`);
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('POST');
    expect((await response.json()).error.code).toBe('METHOD_NOT_ALLOWED');

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/snapshot`, { method: 'POST' });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET');

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/export/something`, { method: 'POST' });
    expect(response.status).toBe(405);

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/not-here`);
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe('NOT_FOUND');

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}`);
    expect(response.status).toBe(404);

    response = await post(server.base, '');
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('INVALID_JSON');

    response = await post(server.base, '{bad');
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('INVALID_JSON');

    response = await post(server.base, '[]');
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('INVALID_JSON');

    response = await post(server.base, { type: '   ' });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('INVALID_ACTION');

    response = await post(server.base, { type: 123 });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('INVALID_ACTION');

    response = await post(server.base, { type: 'project.create', payload: { title: '', channelIds: ['xiaohongshu'] } });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('VALIDATION_ERROR');

    response = await post(server.base, { type: 'not-real', payload: {} });
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe('UNKNOWN_ACTION');

    response = await post(server.base, { type: 'project.create', payload: { title: '状态冲突', channelIds: ['xiaohongshu'] } });
    const projectId = (await response.json()).result.projectId;
    response = await post(server.base, { type: 'project.export', payload: { projectId } });
    expect(response.status).toBe(409);
    expect((await response.json()).error.code).toBe('INVALID_STATE');

    response = await post(server.base, { type: 'project.create', payload: null });
    expect(response.status).toBe(400);
  });

  it('rejects oversized request bodies and reports internal failures', async () => {
    const { engine } = await makeEngine();
    const server = await listen(createStudioHandler(engine));
    const huge = 'x'.repeat(1024 * 1024 + 10);
    let response = await post(server.base, { type: 'project.create', payload: { title: huge, channelIds: ['xiaohongshu'] } });
    expect(response.status).toBe(413);
    expect((await response.json()).error.code).toBe('PAYLOAD_TOO_LARGE');

    const failing = {
      snapshot: async () => { throw new Error('boom'); },
      dispatch: async () => { throw new Error('boom'); },
      readExport: async () => { throw new Error('boom'); },
    } as unknown as StudioEngine;
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = await listen(createStudioHandler(failing));
    response = await fetch(`${broken.base}${STUDIO_API_PREFIX}/snapshot`);
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe('INTERNAL_ERROR');
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('describes a prefix route with required authentication', () => {
    const fakeEngine = { snapshot: async () => ({}), dispatch: async () => ({}), readExport: async () => ({}) } as unknown as StudioEngine;
    const route = createStudioRoute(fakeEngine);
    expect(route.kind).toBe('prefix');
    expect(route.path).toBe(STUDIO_API_PREFIX);
    expect(route.auth).toBe('required');
    expect(typeof route.handler).toBe('function');
    const custom = createStudioRoute(fakeEngine, '/another/api');
    expect(custom.path).toBe('/another/api');
    expect(typeof custom.handler).toBe('function');
  });

  it('maps corrupt or unreadable studio state to a 500 StudioError without hiding its message', async () => {
    const corrupt = {
      snapshot: async () => { throw new StudioError('本地工作区数据文件结构不受支持。', 'CORRUPT_STATE'); },
      dispatch: async () => { throw new Error('unused'); },
      readExport: async () => { throw new Error('unused'); },
    } as unknown as StudioEngine;
    const server = await listen(createStudioHandler(corrupt));
    let response = await fetch(`${server.base}${STUDIO_API_PREFIX}/snapshot`);
    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({
      error: { code: 'CORRUPT_STATE', message: '本地工作区数据文件结构不受支持。' },
    });

    corrupt.snapshot = async () => { throw new StudioError('读取本地工作区失败。', 'IO_ERROR'); };
    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/snapshot`);
    expect(response.status).toBe(500);
    expect((await response.json()).error.code).toBe('IO_ERROR');
  });
});
