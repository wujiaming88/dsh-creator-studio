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
      if (input.endsWith('/snapshot')) return json({ version: 6, creations: [] });
      return json({ snapshot: { version: 6 }, result: { creationId: 'creation_1', sessionId: 'session_1' } });
    }, '/custom-api');

    const snapshot = await api.snapshot();
    expect(snapshot.version).toBe(6);
    expect(calls[0]).toEqual({ input: '/custom-api/snapshot', init: undefined });

    const response = await api.action('creation.start', { idea: '写一个想法' });
    expect(response.result).toEqual({ creationId: 'creation_1', sessionId: 'session_1' });
    expect(calls[1].input).toBe('/custom-api/action');
    expect(calls[1].init?.method).toBe('POST');
    expect(calls[1].init?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(calls[1].init?.body))).toEqual({ type: 'creation.start', payload: { idea: '写一个想法' } });

    await api.action('model.catalog');
    expect(JSON.parse(String(calls[2].init?.body))).toEqual({ type: 'model.catalog', payload: {} });
    expect(Object.keys(api).sort()).toEqual(['action', 'snapshot']);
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

  it('creates the default API', () => {
    expect(Object.keys(defaultApi).sort()).toEqual(['action', 'snapshot']);
    const error = new StudioApiError('x');
    expect(error.code).toBe('API_ERROR');
    expect(error.status).toBe(0);
  });
});
