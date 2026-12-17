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
      if (input.endsWith('/snapshot')) return json({ version: 1, projects: [] });
      return json({ snapshot: { version: 1 }, result: { projectId: 'prj_1' } });
    }, '/custom-api');

    const snapshot = await api.snapshot();
    expect(snapshot.version).toBe(1);
    expect(calls[0]).toEqual({ input: '/custom-api/snapshot', init: undefined });

    const response = await api.action('project.create', { title: '接口测试' });
    expect(response.result).toEqual({ projectId: 'prj_1' });
    expect(calls[1].input).toBe('/custom-api/action');
    expect(calls[1].init?.method).toBe('POST');
    expect(calls[1].init?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(calls[1].init?.body))).toEqual({ type: 'project.create', payload: { title: '接口测试' } });

    await api.action('project.review');
    expect(JSON.parse(String(calls[2].init?.body))).toEqual({ type: 'project.review', payload: {} });

    expect(api.exportUrl('export/with?special')).toBe('/custom-api/export/export%2Fwith%3Fspecial');
    expect(api.exportUrl('export/with?special', 'manifest')).toBe('/custom-api/export/export%2Fwith%3Fspecial/files/manifest');
    expect(api.exportUrl('export_1', 'x y')).toBe('/custom-api/export/export_1/files/x%20y');
    expect(api.exportMediaUrl!('export/with?special', 'xiaohongshu:media 1')).toBe('/custom-api/export/export%2Fwith%3Fspecial/media/xiaohongshu%3Amedia%201');
    expect(api.exportPackageUrl!('export/with?special')).toBe('/custom-api/export/export%2Fwith%3Fspecial/package.zip');
    expect(api.mediaUrl!('media/with?special')).toBe('/custom-api/media/media%2Fwith%3Fspecial');
  });

  it('turns API error envelopes into StudioApiError', async () => {
    const api = createApi(async () => json({ error: { code: 'INVALID_STATE', message: '当前状态不能操作。' } }, 409));
    await expect(api.action('project.approve', { projectId: 'p' })).rejects.toMatchObject({
      name: 'StudioApiError',
      code: 'INVALID_STATE',
      status: 409,
      message: '当前状态不能操作。',
    });
    try {
      await api.snapshot();
    } catch (error) {
      expect(error).toBeInstanceOf(StudioApiError);
    }
    const fallback = createApi(async () => new Response('not json', { status: 502 }));
    await expect(fallback.snapshot()).rejects.toMatchObject({
      code: 'API_ERROR',
      status: 502,
      message: '工作台请求失败，请稍后重试。',
    });
    const oddEnvelope = createApi(async () => json({ error: { message: 123 } }, 400));
    await expect(oddEnvelope.snapshot()).rejects.toMatchObject({ code: 'API_ERROR', message: '工作台请求失败，请稍后重试。' });
  });

  it('reports network failures without leaking low-level details', async () => {
    const api = createApi(async () => { throw new Error('socket hang up'); });
    await expect(api.snapshot()).rejects.toMatchObject({
      name: 'StudioApiError',
      code: 'NETWORK_ERROR',
      status: 0,
      message: '无法连接本地工作台，请确认插件已启用后重试。',
    });
  });

  it('creates the default API and export URLs', () => {
    expect(defaultApi.exportUrl('export_1')).toBe('/creator-studio/api/export/export_1');
    expect(defaultApi.exportUrl('export_1', 'xiaohongshu')).toBe('/creator-studio/api/export/export_1/files/xiaohongshu');
    expect(defaultApi.exportMediaUrl!('export_1', 'xiaohongshu:media_1')).toBe('/creator-studio/api/export/export_1/media/xiaohongshu%3Amedia_1');
    expect(defaultApi.exportPackageUrl!('export_1')).toBe('/creator-studio/api/export/export_1/package.zip');
    expect(defaultApi.mediaUrl!('media_1')).toBe('/creator-studio/api/media/media_1');
    const error = new StudioApiError('x');
    expect(error.code).toBe('API_ERROR');
    expect(error.status).toBe(0);
  });
});
