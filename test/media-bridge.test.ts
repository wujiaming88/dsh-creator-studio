import { describe, expect, it, vi } from 'vitest';
import {
  createMediaBridge,
  mediaExtension,
  mediaMime,
  MediaCallError,
  type MediaCall,
  type MediaCredentialStore,
} from '../src/host/media';

const ENDPOINT = 'https://ark.example/api/v3/';

function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers });
}

function call(overrides: Partial<MediaCall> = {}): MediaCall {
  return {
    capability: 'image',
    provider: 'ark',
    model: 'doubao-test',
    endpoint: ENDPOINT,
    credentialRef: 'ARK_API_KEY',
    prompt: '测试提示词',
    ...overrides,
  };
}

function pollCall(overrides: Partial<MediaCall & { taskId: string }> = {}): MediaCall & { taskId: string } {
  return { ...call(overrides), taskId: overrides.taskId ?? 'task-1' };
}

function harness(
  handler: (url: string, init: RequestInit) => Promise<Response> | Response,
  options: { credentials?: MediaCredentialStore; env?: Record<string, string | undefined> } = {},
) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl = (async (input: any, init: any) => {
    const request = { url: String(input), init: (init ?? {}) as RequestInit };
    calls.push(request);
    return handler(request.url, request.init);
  }) as typeof fetch;
  const credentials = options.credentials ?? { resolve: async (ref: string) => ref === 'ARK_API_KEY' ? { value: 'test-secret' } : undefined };
  const bridge = createMediaBridge({ fetchImpl, credentials, env: options.env ?? {} });
  return { bridge, calls };
}

describe('media helper mappings', () => {
  it('maps MIME types and file extensions for every capability', () => {
    expect(mediaMime('image', 'jpeg')).toBe('image/jpeg');
    expect(mediaMime('image', 'jpg')).toBe('image/jpeg');
    expect(mediaMime('image', 'webp')).toBe('image/webp');
    expect(mediaMime('image', 'png')).toBe('image/png');
    expect(mediaMime('image', undefined)).toBe('image/png');
    expect(mediaMime('video', 'webm')).toBe('video/webm');
    expect(mediaMime('video', 'mp4')).toBe('video/mp4');
    expect(mediaMime('audio', 'mp3')).toBe('audio/mpeg');
    expect(mediaMime('audio', 'wav')).toBe('audio/wav');
    expect(mediaMime('3d', 'glb')).toBe('model/gltf-binary');
    expect(mediaMime('3d', 'obj')).toBe('model/obj');
    expect(mediaMime('3d', 'zip')).toBe('application/zip');
    expect(mediaMime('3d', undefined)).toBe('application/zip');
    expect(mediaExtension('image', 'jpeg')).toBe('jpg');
    expect(mediaExtension('image', 'webp')).toBe('webp');
    expect(mediaExtension('image', '')).toBe('png');
    expect(mediaExtension('video', 'webm')).toBe('webm');
    expect(mediaExtension('video', undefined)).toBe('mp4');
    expect(mediaExtension('audio', 'mp3')).toBe('mp3');
    expect(mediaExtension('audio', undefined)).toBe('wav');
    expect(mediaExtension('3d', 'zip')).toBe('zip');
    expect(mediaExtension('3d', undefined)).toBe('zip');
  });
});

describe('Ark media submit', () => {
  it('submits a Seedream request and normalizes the image result', async () => {
    const { bridge, calls } = harness(() => json({
      data: [{ url: 'https://cdn.test/image.png', size: '2496x1664', output_format: 'png' }],
      usage: { output_tokens: 16224, total_tokens: 16224, ignored: 'n/a' },
    }));
    const result = await bridge.submit(call());
    expect(result).toMatchObject({
      status: 'succeeded',
      fileUrl: 'https://cdn.test/image.png',
      format: 'png',
      mime: 'image/png',
      width: 2496,
      height: 1664,
      usage: { output_tokens: 16224, total_tokens: 16224 },
    });
    expect(calls[0].url).toBe(`${ENDPOINT.replace(/\/$/, '')}/images/generations`);
    expect(calls[0].init.method).toBe('POST');
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe('Bearer test-secret');
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      model: 'doubao-test',
      prompt: '测试提示词',
      size: '2K',
      response_format: 'url',
      output_format: 'png',
      watermark: false,
    });
  });

  it('accepts base64 images without dimensions and defaults invalid formats', async () => {
    const base64 = Buffer.from('a fake png').toString('base64');
    const { bridge } = harness(() => json({ data: [{ b64_json: base64, size: 'auto', output_format: 'not_a_format!' }] }));
    const result = await bridge.submit(call());
    expect(result.fileUrl).toBe(`data:image/png;base64,${base64}`);
    expect(result.format).toBe('png');
    expect(result.width).toBeUndefined();
    expect(result.height).toBeUndefined();
    expect(result.usage).toBeUndefined();
  });

  it('rejects an image response with no URL or base64 data', async () => {
    const { bridge } = harness(() => json({ data: [] }));
    await expect(bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
  });

  it('submits audio generation and accepts every documented audio location shape', async () => {
    const cases: Array<[unknown, string, number | undefined]> = [
      [{ content: { audios: [{ url: 'https://cdn.test/a.wav' }] }, output_format: 'wav', usage: { duration_ms: 18640 } }, 'https://cdn.test/a.wav', 18640],
      [{ content: { audios: ['https://cdn.test/b.wav'] }, usage: { duration_ms: 'bad', final_duration_ms: 500 } }, 'https://cdn.test/b.wav', 500],
      [{ content: { audio: { url: 'https://cdn.test/c.wav' } } }, 'https://cdn.test/c.wav', undefined],
      [{ content: { audio: 'https://cdn.test/d.wav' }, output_format: 'mp3' }, 'https://cdn.test/d.wav', undefined],
      [{ audio: 'https://cdn.test/e.wav', usage: [] }, 'https://cdn.test/e.wav', undefined],
    ];
    for (const [payload, fileUrl, durationMs] of cases) {
      const { bridge, calls } = harness(() => json(payload));
      const result = await bridge.submit(call({ capability: 'audio' }));
      expect(result).toMatchObject({ status: 'succeeded', fileUrl, ...(durationMs === undefined ? {} : { durationMs }) });
      expect(calls[0].url).toContain('/contents/generations');
      expect(JSON.parse(String(calls[0].init.body))).toEqual({
        model: 'doubao-test',
        content: [{ type: 'text', text: '测试提示词' }],
        output_format: 'wav',
      });
    }
    const missing = harness(() => json({ content: {} }));
    await expect(missing.bridge.submit(call({ capability: 'audio' }))).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
  });

  it('creates Seedance and Seed3D tasks with the documented body shapes', async () => {
    let { bridge, calls } = harness(() => json({ id: 'cgt-video' }));
    const video = await bridge.submit(call({ capability: 'video' }));
    expect(video).toEqual({ status: 'pending', taskId: 'cgt-video', format: 'mp4', mime: 'video/mp4' });
    expect(calls[0].url).toContain('/contents/generations/tasks');
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      model: 'doubao-test',
      content: [{ type: 'text', text: '测试提示词' }],
      resolution: '720p',
      ratio: '16:9',
      duration: 5,
      watermark: false,
    });

    ({ bridge, calls } = harness(() => json({ id: 'cgt-3d' })));
    const threeD = await bridge.submit(call({ capability: '3d', imageUrl: 'https://cdn.test/reference.png' }));
    expect(threeD).toEqual({ status: 'pending', taskId: 'cgt-3d', format: 'zip', mime: 'application/zip' });
    expect(JSON.parse(String(calls[0].init.body))).toEqual({
      model: 'doubao-test',
      content: [
        { type: 'text', text: '--subdivisionlevel medium --fileformat obj' },
        { type: 'image_url', image_url: { url: 'https://cdn.test/reference.png' } },
      ],
    });
  });

  it('validates missing task ids, 3D image input, endpoint and capability', async () => {
    const noId = harness(() => json({}));
    await expect(noId.bridge.submit(call({ capability: 'video' }))).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
    await expect(noId.bridge.submit(call({ capability: '3d', imageUrl: 'https://cdn.test/reference.png' }))).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
    const withId = harness(() => json({ id: 'x' }));
    await expect(withId.bridge.submit(call({ capability: '3d' }))).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const noCapability = harness(() => json({ id: 'x' }));
    await expect(noCapability.bridge.submit(call({ capability: 'unknown' as any }))).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(noCapability.bridge.submit(call({ endpoint: 'not-a-url' }))).rejects.toMatchObject({ code: 'MEDIA_ENDPOINT_INVALID' });
  });

  it('reports Ark HTTP and transport failures without exposing the credential', async () => {
    const rateLimited = harness(() => json({ error: { message: 'rate limited' } }, 429));
    await expect(rateLimited.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_API_ERROR', message: expect.stringContaining('rate limited') });
    const rejected = await rateLimited.bridge.submit(call()).catch((error: unknown) => error);
    expect(String(rejected)).not.toContain('test-secret');

    const plain = harness(() => json('plain gateway error', 502));
    await expect(plain.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_API_ERROR', message: expect.stringContaining('plain gateway error') });
    const coded = harness(() => json({ error: { code: 'QuotaExceeded' } }, 403));
    await expect(coded.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_API_ERROR', message: expect.stringContaining('QuotaExceeded') });
    const empty = harness(() => json('', 500));
    await expect(empty.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_API_ERROR', message: expect.stringContaining('HTTP 500') });

    const offline = harness(() => { throw new Error('offline'); });
    await expect(offline.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_REQUEST_FAILED', message: expect.stringContaining('offline') });
    const oddThrow = harness(() => { throw 'socket closed'; });
    await expect(oddThrow.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_REQUEST_FAILED', message: expect.stringContaining('socket closed') });
  });

  it('handles unreadable, non-JSON and structurally invalid responses', async () => {
    const readerError = harness(() => ({ ok: true, status: 200, text: async () => { throw new Error('stream failed'); } }) as any);
    await expect(readerError.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_REQUEST_FAILED', message: expect.stringContaining('stream failed') });
    const badJson = harness(() => json('not json'));
    await expect(badJson.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
    const arrayJson = harness(() => json([]));
    await expect(arrayJson.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
    const emptyOk = harness(() => json(''));
    await expect(emptyOk.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
  });

  it('resolves credentials from DSH first, then ambient env, and never calls Ark without one', async () => {
    const store = { resolve: vi.fn(async () => ({ value: 'from-store' })) };
    const first = harness(() => json({ data: [{ url: 'https://cdn.test/x.png' }] }), { credentials: store });
    await first.bridge.submit(call());
    expect(store.resolve).toHaveBeenCalledWith('ARK_API_KEY');
    expect((first.calls[0].init.headers as Record<string, string>).Authorization).toBe('Bearer from-store');

    // A store that resolves nothing still lets the ambient env provide the key.
    const emptyStore = harness(() => json({ data: [{ url: 'https://cdn.test/y.png' }] }), { credentials: { resolve: async () => undefined }, env: { ARK_API_KEY: 'from-env' } });
    await emptyStore.bridge.submit(call());
    expect((emptyStore.calls[0].init.headers as Record<string, string>).Authorization).toBe('Bearer from-env');

    const brokenStore = harness(() => json({ data: [{ url: 'https://cdn.test/z.png' }] }), {
      credentials: { resolve: async () => { throw new Error('store down'); } },
      env: { ARK_API_KEY: 'fallback-env' },
    });
    await brokenStore.bridge.submit(call());
    expect((brokenStore.calls[0].init.headers as Record<string, string>).Authorization).toBe('Bearer fallback-env');

    const brokenWithoutEnv = harness(() => json({}), {
      credentials: { resolve: async () => { throw new Error('store down'); } },
      env: {},
    });
    await expect(brokenWithoutEnv.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_CREDENTIAL_MISSING' });
    const absent = harness(() => json({}), { credentials: { resolve: async () => undefined }, env: {} });
    await expect(absent.bridge.submit(call())).rejects.toMatchObject({ code: 'MEDIA_CREDENTIAL_MISSING' });
    await expect(absent.bridge.submit(call({ credentialRef: '' }))).rejects.toMatchObject({ code: 'MEDIA_CREDENTIAL_MISSING' });
    expect(absent.calls).toHaveLength(0);
  });
});

describe('Ark task polling', () => {
  const videoCall = () => pollCall({ capability: 'video' });

  it('keeps queued, running and pending task states pending', async () => {
    for (const status of ['queued', 'running', 'pending']) {
      const { bridge, calls } = harness(() => json({ status }));
      await expect(bridge.poll(videoCall())).resolves.toEqual({ status: 'pending', taskId: 'task-1' });
      expect(calls[0].url).toContain('/contents/generations/tasks/task-1');
      expect(calls[0].init.method).toBe('GET');
    }
  });

  it('reports failed, cancelled and expired tasks with their server error', async () => {
    const cases: Array<[unknown, string]> = [
      [{ status: 'failed', error: { message: 'render failed' } }, 'render failed'],
      [{ status: 'cancelled', error: 'user cancelled' }, 'user cancelled'],
      [{ status: 'expired', error: { code: 'Expired' } }, 'Expired'],
      [{ status: 'failed' }, 'failed'],
    ];
    for (const [payload, expected] of cases) {
      const { bridge } = harness(() => json(payload));
      const result = await bridge.poll(videoCall());
      expect(result.status).toBe('failed');
      expect(result.error).toContain(expected);
    }
  });

  it('returns video output with duration and usage, and tolerates optional metadata', async () => {
    let { bridge } = harness(() => json({
      status: 'succeeded',
      content: { video_url: 'https://cdn.test/video.mp4' },
      output_format: 'mp4',
      duration: 5,
      usage: { completion_tokens: 108900 },
    }));
    await expect(bridge.poll(videoCall())).resolves.toEqual({
      status: 'succeeded',
      taskId: 'task-1',
      fileUrl: 'https://cdn.test/video.mp4',
      format: 'mp4',
      mime: 'video/mp4',
      durationMs: 5000,
      usage: { completion_tokens: 108900 },
    });
    ({ bridge } = harness(() => json({ status: 'succeeded', content: { video_url: 'https://cdn.test/v2.mp4' } })));
    const minimal = await bridge.poll(videoCall());
    expect(minimal).toMatchObject({ status: 'succeeded', format: 'mp4', mime: 'video/mp4' });
    expect(minimal.durationMs).toBeUndefined();
    expect(minimal.usage).toBeUndefined();
    const missing = harness(() => json({ status: 'succeeded', content: {} }));
    await expect(missing.bridge.poll(videoCall())).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
  });

  it('returns a 3D ZIP on success and handles missing files and unknown states', async () => {
    let { bridge } = harness(() => json({ status: 'succeeded', content: { file_url: 'https://cdn.test/model.zip' }, usage: { completion_tokens: 30000 } }));
    await expect(bridge.poll(pollCall({ capability: '3d', taskId: 'task-3d' }))).resolves.toEqual({
      status: 'succeeded',
      taskId: 'task-3d',
      fileUrl: 'https://cdn.test/model.zip',
      format: 'zip',
      mime: 'application/zip',
      usage: { completion_tokens: 30000 },
    });
    ({ bridge } = harness(() => json({ status: 'succeeded', content: {} })));
    await expect(bridge.poll(pollCall({ capability: '3d', taskId: 'task-3d' }))).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
    ({ bridge } = harness(() => json({ status: 'mystery' })));
    await expect(bridge.poll(videoCall())).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
    ({ bridge } = harness(() => json({ status: 'succeeded', content: { video_url: 'https://cdn.test/v.mp4' } })));
    await expect(bridge.poll(pollCall({ capability: 'image', taskId: 'task-image' }))).rejects.toMatchObject({ code: 'MEDIA_INVALID_TASK' });
    await expect(bridge.poll(pollCall({ capability: 'video', taskId: '' }))).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('Ark artifact download', () => {
  it('downloads bytes with the response content type', async () => {
    const { bridge, calls } = harness(() => new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { 'content-type': 'image/png' } }));
    const artifact = await bridge.download(call(), 'https://cdn.test/file.png');
    expect(Array.from(artifact.bytes)).toEqual([1, 2, 3]);
    expect(artifact.contentType).toBe('image/png');
    expect(calls[0].url).toBe('https://cdn.test/file.png');

    const noType = harness(() => new Response(new Uint8Array([4, 5]), { status: 200 }));
    const second = await noType.bridge.download(call(), 'https://cdn.test/file.bin');
    expect(Array.from(second.bytes)).toEqual([4, 5]);
    expect(second.contentType).toBeUndefined();
  });

  it('serves base64 and plain data URLs', async () => {
    const { bridge, calls } = harness(() => json({}, 500));
    const base64 = await bridge.download(call(), `data:image/png;base64,${Buffer.from('image-bytes').toString('base64')}`);
    expect(Buffer.from(base64.bytes).toString()).toBe('image-bytes');
    expect(base64.contentType).toBe('image/png');
    const plain = await bridge.download(call(), 'data:text/plain,hello%20world');
    expect(Buffer.from(plain.bytes).toString()).toBe('hello world');
    expect(plain.contentType).toBe('text/plain');
    const noType = await bridge.download(call(), 'data:;base64,aGk=');
    expect(noType.contentType).toBeUndefined();
    expect(calls).toHaveLength(0);

    await expect(bridge.download(call(), 'data:image/png;base64,')).rejects.toMatchObject({ code: 'MEDIA_DOWNLOAD_FAILED' });
    await expect(bridge.download(call(), 'data:image/png;base64')).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
    await expect(bridge.download(call(), 'data:text/plain,%E0%A4%A')).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
  });

  it('maps HTTP, transport, read and empty-body failures', async () => {
    const http = harness(() => new Response('nope', { status: 404 }));
    await expect(http.bridge.download(call(), 'https://cdn.test/x')).rejects.toMatchObject({ code: 'MEDIA_DOWNLOAD_FAILED', message: expect.stringContaining('404') });
    const offline = harness(() => { throw new Error('download offline'); });
    await expect(offline.bridge.download(call(), 'https://cdn.test/x')).rejects.toMatchObject({ code: 'MEDIA_DOWNLOAD_FAILED', message: expect.stringContaining('offline') });
    const readFails = harness(() => ({ ok: true, status: 200, arrayBuffer: async () => { throw new Error('read interrupted'); }, headers: new Headers() }) as any);
    await expect(readFails.bridge.download(call(), 'https://cdn.test/x')).rejects.toMatchObject({ code: 'MEDIA_DOWNLOAD_FAILED', message: expect.stringContaining('interrupted') });
    const empty = harness(() => new Response(new Uint8Array(), { status: 200 }));
    await expect(empty.bridge.download(call(), 'https://cdn.test/x')).rejects.toMatchObject({ code: 'MEDIA_DOWNLOAD_FAILED' });
  });

  it('exposes MediaCallError codes as an Error subclass', () => {
    const error = new MediaCallError('boom', 'CUSTOM');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('MediaCallError');
    expect(error.code).toBe('CUSTOM');
  });
});
