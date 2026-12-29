import { afterEach, describe, expect, it, vi } from 'vitest';
import http from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createStudioHandler, createStudioRoute, STUDIO_API_PREFIX } from '../src/host/server';
import { StudioEngine, StudioError } from '../src/host/studio';
import { MAX_ARTIFACT_DOWNLOAD_BYTES, STUDIO_API_PREFIX as CONSTANT_PREFIX } from '../src/shared/constants';
import { makeStudioFixture, type StudioFixture } from './support';
import { makeSkillFolder } from '../src/host/skill-folder';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

async function withServer(engine: any, fn: (base: string, close: () => Promise<void>) => Promise<void>, options?: any) {
  const server = http.createServer(createStudioHandler(engine, options));
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address() as AddressInfo;
  const close = () => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  try {
    await fn(`http://127.0.0.1:${address.port}`, close);
  } finally {
    await close().catch(() => undefined);
  }
}

function post(base: string, body: unknown, path = `${STUDIO_API_PREFIX}/action`) {
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('local Creator Studio HTTP handler', () => {
  it('creates an authenticated prefix route at the configured path', async () => {
    const f = await fixture();
    expect(STUDIO_API_PREFIX).toBe(CONSTANT_PREFIX);
    const route = createStudioRoute(f.engine, '/creator-studio/custom-api');
    expect(route).toMatchObject({ kind: 'prefix', path: '/creator-studio/custom-api', auth: 'required' });
    expect(route.handler).toBeTypeOf('function');
  });

  it('serves snapshots and accepts actions through both prefixed and suffix request paths', async () => {
    const f = await fixture();
    await withServer(f.engine, async base => {
      const prefixed = await fetch(`${base}${STUDIO_API_PREFIX}/snapshot`);
      expect(prefixed.status).toBe(200);
      expect(prefixed.headers.get('content-type')).toContain('application/json');
      expect(prefixed.headers.get('cache-control')).toBe('no-store');
      expect(prefixed.headers.get('x-content-type-options')).toBe('nosniff');
      const snapshot = await prefixed.json() as any;
      expect(snapshot).not.toHaveProperty('version');
      expect(snapshot).not.toHaveProperty('memories');
      expect(snapshot.roles).toHaveLength(5);

      const suffix = await fetch(`${base}/snapshot`);
      expect(suffix.status).toBe(200);
      const suffixBody = await suffix.json() as any;
      expect(suffixBody).not.toHaveProperty('version');
      expect(suffixBody.roles).toHaveLength(5);

      const root = await fetch(`${base}${STUDIO_API_PREFIX}`);
      expect(root.status).toBe(404);

      const response = await post(base, { type: 'role.save', payload: { roleId: 'role-llm-research', model: { provider: 'ark', model: 'model-x', label: 'X 模型', reasoningEffort: 'high', reasoningLabel: 'High' } } });
      expect(response.status).toBe(200);
      const body = await response.json() as any;
      expect(body.result.roleId).toBe('role-llm-research');
      expect(body.snapshot.roles.find((role: any) => role.id === 'role-llm-research').model).toEqual({ provider: 'ark', model: 'model-x', label: 'X 模型', reasoningEffort: 'high', reasoningLabel: 'High' });

      const suffixPost = await post(base, { type: 'model.catalog' }, '/action');
      expect(suffixPost.status).toBe(200);
    });
  });

  it('validates the action envelope with Zod and defaults a missing payload to an empty object', async () => {
    const f = await fixture();
    await withServer(f.engine, async base => {
      const missingType = await post(base, { payload: {} });
      expect(missingType.status).toBe(400);
      expect(await missingType.json()).toMatchObject({ error: { code: 'INVALID_ACTION' } });
      const blankType = await post(base, { type: '  ' });
      expect(blankType.status).toBe(400);
      const arrayPayload = await post(base, { type: 'model.catalog', payload: [1, 2] });
      expect(arrayPayload.status).toBe(400);
      expect(await arrayPayload.json()).toMatchObject({ error: { code: 'INVALID_ACTION' } });
      const missingPayload = await post(base, { type: 'model.catalog' });
      expect(missingPayload.status).toBe(200);
      const stringPayload = await post(base, { type: 'no.such.action', payload: 'not-object' });
      expect(stringPayload.status).toBe(400);
      expect(await stringPayload.json()).toMatchObject({ error: { code: 'INVALID_ACTION' } });
      const unknown = await post(base, { type: 'no.such.action', payload: {} });
      expect(unknown.status).toBe(400);
      expect(await unknown.json()).toMatchObject({ error: { code: 'UNKNOWN_ACTION' } });
    });
  });

  it('rejects unsupported methods with Allow headers', async () => {
    const f = await fixture();
    await withServer(f.engine, async base => {
      const getAction = await fetch(`${base}${STUDIO_API_PREFIX}/action`);
      expect(getAction.status).toBe(405);
      expect(getAction.headers.get('allow')).toBe('POST');
      expect(await getAction.json()).toMatchObject({ error: { code: 'METHOD_NOT_ALLOWED' } });
      const postSnapshot = await post(base, {}, `${STUDIO_API_PREFIX}/snapshot`);
      expect(postSnapshot.status).toBe(405);
      expect(postSnapshot.headers.get('allow')).toBe('GET');
    });
  });

  it('rejects invalid JSON, empty bodies and oversized payloads', async () => {
    const f = await fixture();
    await withServer(f.engine, async base => {
      const invalid = await post(base, '{bad json');
      expect(invalid.status).toBe(400);
      expect(await invalid.json()).toMatchObject({ error: { code: 'INVALID_JSON' } });
      const empty = await post(base, '   ');
      expect(empty.status).toBe(400);
      expect(await empty.json()).toMatchObject({ error: { code: 'INVALID_JSON' } });
      const array = await post(base, '[]');
      expect(array.status).toBe(400);
      expect(await array.json()).toMatchObject({ error: { code: 'INVALID_JSON' } });
      const huge = await post(base, JSON.stringify({ type: 'model.catalog', payload: { junk: 'x'.repeat(5000) } }));
      expect(huge.status).toBe(413);
      expect(await huge.json()).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
    }, { maxBodyBytes: 4096 });
  });

  it('streams raw attachment uploads and consumes them through attachment.add', async () => {
    const f = await fixture();
    await withServer(f.engine, async base => {
      const upload = await fetch(`${base}${STUDIO_API_PREFIX}/attachment/upload`, {
        method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: Buffer.from('流式上传内容'),
      });
      expect(upload.status).toBe(200);
      const stored = await upload.json() as any;
      expect(stored.uploadId).toMatch(/^upload-[a-f0-9-]{36}$/);
      expect(stored.bytes).toBe(Buffer.byteLength('流式上传内容'));
      const added = await post(base, {
        type: 'attachment.add', payload: { name: '流式.txt', mediaType: 'text/plain', uploadId: stored.uploadId },
      });
      expect(added.status).toBe(200);
      const body = await added.json() as any;
      expect(body.result.attachment).toMatchObject({ name: '流式.txt', uploadBytes: Buffer.byteLength('流式上传内容') });
      expect(Buffer.from(f.attachments.files[0].data).toString()).toBe('流式上传内容');
    });
  });

  it('maps streaming upload limit errors and rejects wrong methods', async () => {
    const engine = {
      saveUploadStream: vi.fn(async () => { throw new StudioError('附件超过单个 200 MB 上限。', 'PAYLOAD_TOO_LARGE'); }),
    };
    await withServer(engine, async base => {
      const upload = await fetch(`${base}${STUDIO_API_PREFIX}/attachment/upload`, { method: 'POST', body: 'x' });
      expect(upload.status).toBe(413);
      expect(await upload.json()).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
      const wrong = await fetch(`${base}${STUDIO_API_PREFIX}/attachment/upload`);
      expect(wrong.status).toBe(405);
      expect(wrong.headers.get('allow')).toBe('POST');
    });
  });

  it('rejects deliverables above the download ceiling before streaming', async () => {
    const engine = {
      artifactFileInfo: vi.fn(async () => ({
        artifact: { path: 'big.bin', name: 'big.bin', kind: 'other', mediaType: 'application/octet-stream', bytes: MAX_ARTIFACT_DOWNLOAD_BYTES + 1, source: 'declared' },
        absolutePath: '/not-read',
      })),
    };
    await withServer(engine, async base => {
      const response = await fetch(`${base}${STUDIO_API_PREFIX}/artifact?creationId=c&path=big.bin`);
      expect(response.status).toBe(413);
      expect(await response.json()).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
    });
  });

  it('previews and downloads only indexed execution deliverables with safe headers', async () => {
    const f = await fixture();
    await f.engine.dispatch({ type: 'conversation.create', payload: {} });
    const started = await f.engine.dispatch({
      type: 'conversation.chat',
      payload: { text: '给当前对话添加交付预览。', botId: 'role-llm-research' },
    });
    const creationId = (started.result as { creationId: string }).creationId;
    const sessionId = (started.result as { sessionId: string }).sessionId;
    await f.engine.dispatch({ type: 'brief.submit', payload: { sessionId, title: '交付预览', content: '# 任务书正文' } });
    const executed = await f.engine.dispatch({ type: 'creation.execute', payload: { creationId, title: '交付预览', content: '# 任务书正文' } });
    expect((executed.result as { sessionId: string }).sessionId).toBe(sessionId);
    const sessionDir = path.join(f.dir, 'sessions', sessionId);
    await mkdir(path.join(sessionDir, 'images'), { recursive: true });
    await writeFile(path.join(sessionDir, '笔记定稿.md'), '# 标题\n\n正文\n', 'utf8');
    await writeFile(path.join(sessionDir, 'images', '封面 01.png'), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    await writeFile(path.join(sessionDir, '未登记.md'), 'secret', 'utf8');
    await f.engine.dispatch({
      type: 'execution.complete',
      payload: { sessionId, deliverables: ['笔记定稿.md', 'images/封面 01.png'] },
    });

    await withServer(f.engine, async base => {
      const endpoint = `${base}${STUDIO_API_PREFIX}/artifact`;
      const markdown = await fetch(`${endpoint}?creationId=${encodeURIComponent(creationId)}&path=${encodeURIComponent('笔记定稿.md')}`);
      expect(markdown.status).toBe(200);
      expect(markdown.headers.get('content-type')).toBe('text/plain; charset=utf-8');
      expect(markdown.headers.get('content-disposition')).toBe(`inline; filename="____.md"; filename*=UTF-8''${encodeURIComponent('笔记定稿.md')}`);
      expect(markdown.headers.get('cache-control')).toBe('no-store');
      expect(markdown.headers.get('x-content-type-options')).toBe('nosniff');
      expect(markdown.headers.get('content-security-policy')).toContain("default-src 'none'");
      expect(await markdown.text()).toBe('# 标题\n\n正文\n');

      const download = await fetch(`${endpoint}?creationId=${encodeURIComponent(creationId)}&path=${encodeURIComponent('笔记定稿.md')}&download=1`);
      expect(download.status).toBe(200);
      expect(download.headers.get('content-type')).toBe('application/octet-stream');
      expect(download.headers.get('content-disposition')).toMatch(/^attachment; filename="____.md"; filename\*=UTF-8''/);
      expect(await download.text()).toBe('# 标题\n\n正文\n');

      const image = await fetch(`${endpoint}?creationId=${encodeURIComponent(creationId)}&path=${encodeURIComponent('images/封面 01.png')}`);
      expect(image.status).toBe(200);
      expect(image.headers.get('content-type')).toBe('image/png');
      expect(image.headers.get('content-disposition')).toMatch(/^inline; /);
      expect((await image.arrayBuffer()).byteLength).toBe(8);

      const unlisted = await fetch(`${endpoint}?creationId=${encodeURIComponent(creationId)}&path=${encodeURIComponent('未登记.md')}`);
      expect(unlisted.status).toBe(404);
      expect(await unlisted.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
      const traversal = await fetch(`${endpoint}?creationId=${encodeURIComponent(creationId)}&path=${encodeURIComponent('../outside.md')}`);
      expect(traversal.status).toBe(400);
      expect(await traversal.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
      const missing = await fetch(`${endpoint}?creationId=${encodeURIComponent(creationId)}`);
      expect(missing.status).toBe(400);
      expect(await missing.json()).toMatchObject({ error: { code: 'INVALID_REQUEST' } });
      const unknown = await fetch(`${endpoint}?creationId=missing&path=note.md`);
      expect(unknown.status).toBe(404);
      const wrongMethod = await post(base, {}, `${STUDIO_API_PREFIX}/artifact`);
      expect(wrongMethod.status).toBe(405);
      expect(wrongMethod.headers.get('allow')).toBe('GET');
    });
  });

  it('maps Studio errors and unknown failures to safe HTTP envelopes', async () => {
    const f = await fixture();
    await withServer(f.engine, async base => {
      const notFound = await post(base, { type: 'role.save', payload: { roleId: 'missing', name: 'x' } });
      expect(notFound.status).toBe(404);
      expect(await notFound.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });

      const review = f.base.skills.find(skill => skill.id === 'skill_3a0a08e6cb26')!;
      await f.engine.dispatch({
        type: 'skill.agentSave',
        payload: { skillId: review.id, files: makeSkillFolder('xhs-publish-guard', review.description, '# 合规审稿\n\n第二版。') },
      });
      await post(base, { type: 'skill.publish', payload: { skillId: 'skill_3a0a08e6cb26', note: '一次' } });
      const conflict = await post(base, { type: 'skill.publish', payload: { skillId: 'skill_3a0a08e6cb26' } });
      expect(conflict.status).toBe(409);
      expect(await conflict.json()).toMatchObject({ error: { code: 'INVALID_STATE' } });

      const validation = await post(base, { type: 'role.save', payload: { name: ' ', instructions: '' } });
      expect(validation.status).toBe(400);
      expect(await validation.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });

      const missingRouteBase = await fetch(`${base}/other`);
      expect(missingRouteBase.status).toBe(404);
    });

    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const fakeEngine: any = {
        snapshot: async () => { throw new Error('boom'); },
        dispatch: async (action: any) => {
          if (action.type === 'corrupt') throw new StudioError('数据坏了', 'CORRUPT_STATE');
          if (action.type === 'io') throw new StudioError('磁盘坏了', 'IO_ERROR');
          throw new Error('unexpected');
        },
      };
      await withServer(fakeEngine, async base => {
        const corrupt = await post(base, { type: 'corrupt' });
        expect(corrupt.status).toBe(500);
        expect(await corrupt.json()).toMatchObject({ error: { code: 'CORRUPT_STATE', message: '数据坏了' } });
        const io = await post(base, { type: 'io' });
        expect(io.status).toBe(500);
        expect(await io.json()).toMatchObject({ error: { code: 'IO_ERROR' } });
        const crash = await post(base, { type: 'crash' });
        expect(crash.status).toBe(500);
        expect(await crash.json()).toMatchObject({ error: { code: 'INTERNAL_ERROR', message: '工作台内部错误，请稍后重试。' } });
        const snapshotCrash = await fetch(`${base}${STUDIO_API_PREFIX}/snapshot`);
        expect(snapshotCrash.status).toBe(500);
        expect(await snapshotCrash.json()).toMatchObject({ error: { code: 'INTERNAL_ERROR' } });
      });
    } finally {
      errorSpy.mockRestore();
    }
  });
});

// Imported for type-level assurance that tests use the engine exported by the same module.
const _engineType: typeof StudioEngine = StudioEngine;
void _engineType;
