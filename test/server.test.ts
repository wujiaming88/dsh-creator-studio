import { afterEach, describe, expect, it, vi } from 'vitest';
import http from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine, StudioError } from '../src/host/studio';
import { STUDIO_API_PREFIX, createStudioHandler, createStudioRoute, type StudioHandler } from '../src/host/server';
import type { MediaBridge } from '../src/host/media';
import { configureTestModel, deterministicAgentSessions, deterministicLlm } from './deterministic-model';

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

async function makeEngine(media?: MediaBridge): Promise<{ engine: StudioEngine; dir: string }> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-server-'));
  resources.push({ dir });
  let seq = 0;
  const engine = new StudioEngine({
    rootDir: dir,
    llm: deterministicLlm(),
    agentSessions: deterministicAgentSessions(),
    makeId: prefix => `${prefix}_${++seq}`,
    now: () => Date.parse('2026-02-01T00:00:00.000Z') + seq * 1000,
    ...(media ? { media } : {}),
  });
  await configureTestModel(engine);
  return { engine, dir };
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
    expect((await response.json()).version).toBe(5);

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

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/export/${exportId}/files/xiaohongshu`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/plain; charset=utf-8');
    expect(response.headers.get('content-disposition')).toContain(`attachment; filename="${exportId}-xiaohongshu.txt"`);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const xhsText = await response.text();
    const xhsVariant = bundle.project.variants.find((item: any) => item.channelId === 'xiaohongshu');
    expect(xhsText).toContain('【标题】');
    expect(xhsText).toContain(xhsVariant.title);
    expect(xhsText).toContain('【正文（含话题标签）】');
    expect(xhsText).toContain(xhsVariant.hashtags[0]);

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/export/${exportId}/files/manifest`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/plain; charset=utf-8');
    expect(response.headers.get('content-disposition')).toContain(`attachment; filename="${exportId}-manifest.txt"`);
    expect(await response.text()).toContain('这是人工发布用的文字稿');

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/export/${exportId}/files/missing`);
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe('NOT_FOUND');
    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/export/${exportId}/files/xiaohongshu`, { method: 'POST' });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET');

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

  it('serves generated media inline, serves 3D as an attachment and rejects wrong methods', async () => {
    const imageBytes = new Uint8Array([137, 80, 78, 71]);
    const zipBytes = new Uint8Array([80, 75, 3, 4]);
    const bridge: MediaBridge = {
      submit: async call => call.capability === 'image'
        ? { status: 'succeeded', fileUrl: 'https://cdn.test/image.png', format: 'png', mime: 'image/png' }
        : { status: 'succeeded', fileUrl: 'https://cdn.test/model.zip', format: 'zip', mime: 'application/zip' },
      poll: async () => { throw new Error('poll not expected'); },
      download: async call => ({ bytes: call.capability === 'image' ? imageBytes : zipBytes }),
    };
    const { engine } = await makeEngine(bridge);
    const server = await listen(createStudioHandler(engine));

    let response = await post(server.base, { type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'HTTP 图像' } });
    expect(response.status).toBe(200);
    let data = await response.json();
    const imageId = data.result.mediaId as string;
    expect(data.result.status).toBe('succeeded');
    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/media/${encodeURIComponent(imageId)}`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('content-disposition')).toBe(`inline; filename="${imageId}.png"`);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual(Array.from(imageBytes));

    response = await post(server.base, { type: 'media.generate', payload: { skillId: 'skill-media-seed3d', imageUrl: 'https://cdn.test/ref.png' } });
    expect(response.status).toBe(200);
    data = await response.json();
    const zipId = data.result.mediaId as string;
    expect(zipId).not.toBe(imageId);
    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/media/${encodeURIComponent(zipId)}`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/zip');
    expect(response.headers.get('content-disposition')).toBe(`attachment; filename="${zipId}.zip"`);
    expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual(Array.from(zipBytes));

    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/media/missing`);
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe('NOT_FOUND');
    response = await fetch(`${server.base}${STUDIO_API_PREFIX}/media/${encodeURIComponent(imageId)}`, { method: 'POST' });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET');
  });

  it('serves bound export media and the complete publish ZIP over HTTP', async () => {
    const imageBytes = new Uint8Array([137, 80, 78, 71, 9, 8, 7, 6]);
    const bridge: MediaBridge = {
      submit: async () => ({ status: 'succeeded', fileUrl: 'https://cdn.test/cover.png', format: 'png', mime: 'image/png' }),
      poll: async () => { throw new Error('poll not expected'); },
      download: async () => ({ bytes: imageBytes }),
    };
    const { engine } = await makeEngine(bridge);
    const server = await listen(createStudioHandler(engine));
    const api = `${server.base}${STUDIO_API_PREFIX}`;

    let response = await post(server.base, { type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: '接口封面' } });
    const mediaId = (await response.json()).result.mediaId as string;
    response = await post(server.base, { type: 'project.create', payload: { title: 'HTTP 资产包', brief: '真实 HTTP 导出绑定封面。', channelIds: ['xiaohongshu'] } });
    const projectId = (await response.json()).result.projectId as string;
    await post(server.base, { type: 'project.generate', payload: { projectId } });
    await post(server.base, { type: 'project.approve', payload: { projectId } });
    response = await post(server.base, { type: 'project.attachMedia', payload: { projectId, channelId: 'xiaohongshu', mediaId } });
    expect(response.status).toBe(200);
    expect((await response.json()).result).toEqual({ projectId, channelId: 'xiaohongshu', mediaId });
    await post(server.base, { type: 'project.approve', payload: { projectId, note: '封面已确认' } });
    response = await post(server.base, { type: 'project.export', payload: { projectId } });
    const exportId = (await response.json()).result.exportId as string;
    const snapshot = await (await fetch(`${api}/snapshot`)).json();
    const record = snapshot.exports.find((item: any) => item.id === exportId);
    expect(record.mediaFiles).toHaveLength(1);

    const mediaKey = `xiaohongshu:${mediaId}`;
    response = await fetch(`${api}/export/${exportId}/media/${encodeURIComponent(mediaKey)}`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('content-disposition')).toBe(`attachment; filename="${record.mediaFiles[0].fileName}"`);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual(Array.from(imageBytes));

    response = await fetch(`${api}/export/${exportId}/package.zip`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/zip');
    expect(response.headers.get('content-disposition')).toBe(`attachment; filename="${exportId}-publish-pack.zip"`);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const archive = Buffer.from(await response.arrayBuffer());
    expect(archive.subarray(0, 4)).toEqual(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
    expect(archive.includes(Buffer.from(record.mediaFiles[0].fileName))).toBe(true);
    expect(archive.includes(Buffer.from(record.fileName))).toBe(true);

    response = await fetch(`${api}/export/${exportId}/media/${encodeURIComponent('xiaohongshu:missing')}`);
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe('NOT_FOUND');
    response = await fetch(`${api}/export/${exportId}/media/${encodeURIComponent(mediaKey)}`, { method: 'POST' });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET');
    response = await fetch(`${api}/export/${exportId}/package.zip`, { method: 'POST' });
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('GET');
    response = await fetch(`${api}/export/missing/package.zip`);
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe('NOT_FOUND');
  });
});
