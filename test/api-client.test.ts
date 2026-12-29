import { describe, expect, it } from 'vitest';
import { StudioApiError, createApi, defaultApi } from '../src/client/api';

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

describe('client API adapter', () => {
  it('loads snapshots and posts actions to the same-origin prefix', async () => {
    const calls: Array<{ input: string; init?: RequestInit }> = [];
    const api = createApi(async (input, init) => {
      calls.push({ input, init });
      if (input.endsWith('/snapshot')) return json({ creations: [] });
      return json({ snapshot: {}, result: { creationId: 'creation_1', sessionId: 'session_1' } });
    }, '/custom-api');

    const snapshot = await api.snapshot();
    expect(snapshot.creations).toEqual([]);
    expect(calls[0].input).toBe('/custom-api/snapshot');
    expect(calls[0].init?.signal).toBeInstanceOf(AbortSignal);

    const response = await api.action('creation.start', { idea: '写一个想法' });
    expect(response.result).toEqual({ creationId: 'creation_1', sessionId: 'session_1' });
    expect(calls[1].input).toBe('/custom-api/action');
    expect(calls[1].init?.method).toBe('POST');
    expect(calls[1].init?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(calls[1].init?.body))).toEqual({ type: 'creation.start', payload: { idea: '写一个想法' } });

    await api.action('model.catalog');
    expect(JSON.parse(String(calls[2].init?.body))).toEqual({ type: 'model.catalog', payload: {} });
    expect(Object.keys(api).sort()).toEqual(['action', 'snapshot', 'uploadAttachment']);
  });

  it('streams attachment uploads to the upload endpoint and validates the response', async () => {
    const calls: Array<{ input: string; init?: RequestInit }> = [];
    let mode: 'ok' | 'invalid' | 'timeout' = 'ok';
    const api = createApi(async (input, init) => {
      calls.push({ input, init });
      if (mode === 'timeout') return new Promise<Response>(() => {});
      if (mode === 'invalid') return json({ uploadId: 'bad', bytes: -1 });
      return json({ uploadId: 'upload-' + 'a'.repeat(36), bytes: 3 });
    }, '/api', { uploadMs: 25 });
    const file = new File(['abc'], '资料.txt', { type: 'text/plain' });
    expect(await api.uploadAttachment!(file, { name: '资料.txt', mediaType: 'text/plain' })).toEqual({
      uploadId: 'upload-' + 'a'.repeat(36), bytes: 3,
    });
    expect(calls[0].input).toBe('/api/attachment/upload');
    expect(calls[0].init?.method).toBe('POST');
    expect(calls[0].init?.body).toBe(file);
    expect(calls[0].init?.headers).toEqual({ 'Content-Type': 'text/plain' });

    mode = 'invalid';
    await expect(api.uploadAttachment!(file, { name: '资料.txt', mediaType: 'text/plain' })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE', message: '上传响应无效，请重试。',
    });
    mode = 'timeout';
    await expect(api.uploadAttachment!(file, { name: '资料.txt', mediaType: 'text/plain' })).rejects.toMatchObject({
      code: 'TIMEOUT', message: expect.stringContaining('上传附件超过'),
    });
  });

  it('turns API error envelopes into StudioApiError', async () => {
    const api = createApi(async () => json({ error: { code: 'INVALID_STATE', message: '当前状态不能操作。' } }, 409));
    await expect(api.action('creation.execute', { creationId: 'c' })).rejects.toMatchObject({
      name: 'StudioApiError', code: 'INVALID_STATE', status: 409, message: '当前状态不能操作。',
    });
    try {
      await api.snapshot();
    } catch (error) {
      expect(error).toBeInstanceOf(StudioApiError);
    }
    const fallback = createApi(async () => new Response('not json', { status: 502 }));
    await expect(fallback.snapshot()).rejects.toMatchObject({ code: 'API_ERROR', status: 502, message: '工作台请求失败，请稍后重试。' });
    const oddEnvelope = createApi(async () => json({ error: { message: 123 } }, 400));
    await expect(oddEnvelope.snapshot()).rejects.toMatchObject({ code: 'API_ERROR', message: '工作台请求失败，请稍后重试。' });
  });

  it('reports network failures without leaking low-level details', async () => {
    const api = createApi(async () => { throw new Error('socket hang up'); });
    await expect(api.snapshot()).rejects.toMatchObject({
      name: 'StudioApiError', code: 'NETWORK_ERROR', status: 0, message: '无法连接本地工作台，请确认插件已启用后重试。',
    });
  });

  it('rejects a hung snapshot or action with a timed-out error and aborts the request', async () => {
    let aborted = false;
    const api = createApi((_input, init) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        aborted = true;
        reject(new DOMException('aborted', 'AbortError'));
      });
    }), '/api', { snapshotMs: 15, actionMs: 20, compareMs: 25 });

    await expect(api.snapshot()).rejects.toMatchObject({
      name: 'StudioApiError', code: 'TIMEOUT', status: 0, message: expect.stringContaining('读取本地工作区超时'),
    });
    expect(aborted).toBe(true);
    await expect(api.action('creation.start')).rejects.toMatchObject({
      code: 'TIMEOUT', message: expect.stringContaining('操作超过'),
    });
    await expect(api.action('skill.compare')).rejects.toMatchObject({
      code: 'TIMEOUT', message: expect.stringContaining('操作超过'),
    });

    const stalledBody = createApi(async () => new Response(new ReadableStream({ start() {} })), '/api', { snapshotMs: 15 });
    await expect(stalledBody.snapshot()).rejects.toMatchObject({ code: 'TIMEOUT' });
  });

  it('uses the documented default fetch adapter when no fetcher is supplied', async () => {
    const original = globalThis.fetch;
    const calls: Array<{ input: string; init?: RequestInit }> = [];
    globalThis.fetch = (async (input: any, init?: RequestInit) => {
      calls.push({ input, init });
      return json({ ok: true });
    }) as typeof fetch;
    try {
      const snapshot = await createApi(undefined).snapshot();
      expect(snapshot).toEqual({ ok: true });
      expect(calls[0].input).toBe('/creator-studio/api/snapshot');
    } finally {
      globalThis.fetch = original;
    }
  });

  it('creates the default API', () => {
    expect(Object.keys(defaultApi).sort()).toEqual(['action', 'snapshot', 'uploadAttachment']);
    const error = new StudioApiError('x');
    expect(error.code).toBe('API_ERROR');
    expect(error.status).toBe(0);
  });
});
