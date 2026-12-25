import { afterEach, describe, expect, it, vi } from 'vitest';
import { access, mkdtemp, readFile, rm, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createMediaTools, MediaToolError, type MediaRuntime } from '../src/host/media-tools';
import {
  AUDIO_GENERATE_TOOL_NAME,
  IMAGE_GENERATE_TOOL_NAME,
  THREE_D_GENERATE_TOOL_NAME,
  VIDEO_GENERATE_TOOL_NAME,
} from '../src/shared/constants';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
  vi.unstubAllEnvs();
});

const CATALOG: any = {
  available: true,
  default: null,
  failures: [],
  providers: [
    { id: 'other', name: 'Other', models: [{ id: 'doubao-seedream-5-5-old', name: 'image elsewhere' }] },
    {
      id: 'ark',
      name: 'Ark',
      models: [
        { id: 'doubao-seedream-5-5-261028', name: 'Seedream 5.5' },
        { id: 'doubao-seedance-2-5-flash-261115', name: 'Seedance 2.5 flash' },
        { id: 'doubao-seed-audio-1-5-261128', name: 'Seed-Audio 1.5' },
        { id: 'doubao-seed3d-2-0-260328', name: 'Seed3D 2.0' },
      ],
    },
  ],
};

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { 'content-type': 'application/json' },
});
const bytes = (value: string | Uint8Array, type = 'application/octet-stream') => new Response(value as any, {
  status: 200, headers: { 'content-type': type },
});

async function tempFile(dir: string, name: string, content = 'sample'): Promise<string> {
  const file = path.join(dir, name);
  await writeFile(file, content);
  return file;
}

async function setup(
  handler?: (url: string, init: any, index: number) => Response | Promise<Response>,
  overrides: Partial<MediaRuntime> = {},
  execOverride?: any,
) {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-media-'));
  dirs.push(dir);
  let clock = Date.parse('2026-12-18T00:00:00Z');
  const calls: Array<{ url: string; method: string; body?: any; headers?: any }> = [];
  const fetchMock = vi.fn(async (input: any, init: any = {}) => {
    const url = typeof input === 'string' ? input : input?.url ?? String(input);
    let body: any;
    if (typeof init?.body === 'string') {
      try { body = JSON.parse(init.body); } catch { body = init.body; }
    }
    calls.push({ url, method: init?.method ?? 'GET', body, headers: init?.headers });
    if (!handler) throw new Error(`unexpected fetch: ${url}`);
    return await handler(url, init, calls.length - 1);
  });
  const runtime: MediaRuntime = {
    credentials: { resolve: vi.fn(async () => ({ value: 'ark-secret-key' })) },
    llm: { catalog: vi.fn(async () => CATALOG) },
    baseUrl: 'https://ark.test/api/v3',
    now: () => { clock += 1000; return clock; },
    sleep: vi.fn(async () => {}),
    fetch: fetchMock as any,
    ...overrides,
  };
  const tools = createMediaTools({ runtime }) as any[];
  const map = Object.fromEntries(tools.map(tool => [tool.name, tool]));
  const exec = execOverride ?? { agent: { session: { header: { cwd: dir } } }, signal: new AbortController().signal };
  return { dir, runtime, tools, map, exec, calls, fetchMock, now: () => clock, advance: (ms: number) => { clock += ms; } };
}

async function expectMediaError(promise: Promise<unknown>, code: string, message?: string): Promise<Error> {
  try {
    await promise;
  } catch (error: any) {
    expect(error).toBeInstanceOf(MediaToolError);
    expect(error.code).toBe(code);
    if (message !== undefined) expect(error.message).toContain(message);
    return error;
  }
  throw new Error(`expected MediaToolError ${code}`);
}

describe('DSH-native media tool registration', () => {
  it('registers four bounded tools with clean schema, rendering and concurrency flags', () => {
    const h = createMediaTools({ runtime: {} as MediaRuntime }) as any[];
    expect(h.map(tool => tool.name)).toEqual([
      IMAGE_GENERATE_TOOL_NAME, AUDIO_GENERATE_TOOL_NAME, VIDEO_GENERATE_TOOL_NAME, THREE_D_GENERATE_TOOL_NAME,
    ]);
    for (const tool of h) {
      expect(tool).toMatchObject({ host: 'independent' });
      expect(tool.timeoutMs).toBeGreaterThanOrEqual(120000);
      expect(tool.execute).toBeTypeOf('function');
      expect(tool.output.render).toBeTypeOf('function');
      expect(tool.output.schema).toMatchObject({ type: 'object', required: ['kind', 'message'], additionalProperties: true });
      expect(tool.isConcurrencySafe({})).toBe(false);
      expect(tool.parameters.type).toBe('object');
      expect(tool.description.length).toBeGreaterThan(20);
      expect(tool.description).toContain('DSH');
      const promptText = `${tool.description}\n${JSON.stringify(tool.parameters)}`;
      expect(promptText).not.toContain('先加载内置');
      for (const slug of ['image-generation', 'audio-generation', 'video-generation', '3d-generation']) {
        expect(promptText).not.toContain(slug);
      }
    }
    const image = h[0];
    const video = h[2];
    expect(image.parameters).toMatchObject({ required: ['request'], additionalProperties: false });
    expect(video.parameters).toMatchObject({ required: ['action'], additionalProperties: false });
    expect(video.parameters.properties.action.enum).toEqual(['create', 'wait', 'get']);
    const text = image.output.render({}, {
      kind: 'image', message: '已完成', taskId: 't1', status: 'running', outDir: '/out', files: ['/out/a.png'],
    })[0].text;
    expect(text).toContain('已完成\ntaskId: t1\nstatus: running\noutDir: /out');
    expect(text).toContain('- /out/a.png');
    expect(image.output.render({}, { kind: 'image', message: '只有消息', files: [] })[0].text).toBe('只有消息');
    expect(image.output.render({}, { kind: 'image', message: '' })[0].text).toBe('');
  });

  it('rejects malformed top-level tool arguments', async () => {
    const h = await setup();
    await expect(h.map[IMAGE_GENERATE_TOOL_NAME].execute(null, h.exec)).rejects.toMatchObject({ name: 'MediaToolError', code: 'VALIDATION_ERROR' });
    await expect(h.map[IMAGE_GENERATE_TOOL_NAME].execute([], h.exec)).rejects.toThrow('工具参数 必须是一个对象');
  });
});

describe('image generation tool', () => {
  it('generates from text, edits with local images, defaults and transparent PNG', async () => {
    const h = await setup((url) => {
      if (url === 'https://files.test/a') return bytes('PNGDATA', 'image/png');
      if (url.endsWith('/images/generations')) {
        return json({ data: [
          { url: 'https://files.test/a' },
          { b64_json: Buffer.from('JPEGDATA').toString('base64'), output_format: 'jpeg' },
        ] });
      }
      throw new Error(`unexpected ${url}`);
    });
    const result: any = await h.map[IMAGE_GENERATE_TOOL_NAME].execute({
      request: { prompt: '一只白杯', output_format: 'jpeg', background: 'opaque', watermark: true, optimize_prompt_options: { mode: 'standard' } },
    }, h.exec);
    expect(result).toMatchObject({ kind: 'image', model: 'doubao-seedream-5-5-261028', outDir: expect.stringContaining(path.join('outputs', 'image')) });
    expect(result.files).toHaveLength(2);
    expect(result.files[0]).toBe(path.join(result.outDir, 'image-01.png'));
    expect(result.files[1]).toBe(path.join(result.outDir, 'image-02.jpg'));
    expect(await readFile(result.files[0], 'utf8')).toBe('PNGDATA');
    expect(await readFile(result.files[1], 'utf8')).toBe('JPEGDATA');
    const manifest = JSON.parse(await readFile(path.join(result.outDir, 'manifest.json'), 'utf8'));
    expect(manifest).toMatchObject({ kind: 'image', model: 'doubao-seedream-5-5-261028', outDir: result.outDir, files: result.files });
    expect(manifest.request.prompt).toBe('一只白杯');
    expect(Object.keys(manifest)).not.toContain('b64_json');
    expect(JSON.stringify(manifest)).not.toContain(Buffer.from('JPEGDATA').toString('base64'));

    const first = h.calls[0];
    expect(first.url).toBe('https://ark.test/api/v3/images/generations');
    expect(first.method).toBe('POST');
    expect(first.headers.Authorization).toBe('Bearer ark-secret-key');
    expect(first.body).toMatchObject({
      model: 'doubao-seedream-5-5-261028', prompt: '一只白杯', size: '2K', output_format: 'jpeg', background: 'opaque',
      response_format: 'url', watermark: true, optimize_prompt_options: { mode: 'standard' },
    });
    expect(first.body.image).toBeUndefined();

    const ref = await tempFile(h.dir, 'ref.png', 'PNG');
    const edited: any = await h.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: '编辑', image: ref } }, h.exec);
    const postBodies = () => h.calls.filter(call => call.method === 'POST').map(call => call.body);
    expect(postBodies().at(-1).image).toBe(`data:image/png;base64,${Buffer.from('PNG').toString('base64')}`);
    expect(postBodies().at(-1)).toMatchObject({ size: '2K', output_format: 'png', background: 'auto', watermark: false });
    expect(edited.files).toHaveLength(2);

    const refJpg = await tempFile(h.dir, 'design.jpg', 'JPEG');
    const secondRef = await tempFile(h.dir, 'ref2.webp', 'WEBP');
    const layers: any = await h.map[IMAGE_GENERATE_TOOL_NAME].execute({
      request: { layer_decomposition: true, image: refJpg, layer_decomposition_options: { max_images: 10, text_recognition: true } },
    }, h.exec);
    expect(layers.files).toHaveLength(2);
    const layersBody = postBodies().at(-1);
    expect(layersBody).toMatchObject({
      layer_decomposition: true, size: 'auto', output_format: 'png', response_format: 'url', watermark: false,
      optimize_prompt_options: { mode: 'standard' }, layer_decomposition_options: { max_images: 10, text_recognition: true },
    });
    expect(layersBody.background).toBeUndefined();
    expect(layersBody.image).toBe(`data:image/jpeg;base64,${Buffer.from('JPEG').toString('base64')}`);
    expect(layersBody.prompt).toBeUndefined();

    await h.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: '双参考', image: [ref, secondRef] } }, h.exec);
    expect(postBodies().at(-1).image).toEqual([
      `data:image/png;base64,${Buffer.from('PNG').toString('base64')}`,
      `data:image/webp;base64,${Buffer.from('WEBP').toString('base64')}`,
    ]);

    await h.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: '抠图', background: 'transparent' } }, h.exec);
    expect(postBodies().at(-1)).toMatchObject({ background: 'transparent', output_format: 'png' });
    expect(h.map[IMAGE_GENERATE_TOOL_NAME].execute).toBeTypeOf('function');
  });

  it('validates image requests, local inputs and missing files before calling the API', async () => {
    const h = await setup();
    const run = (request: any, exec = h.exec) => h.map[IMAGE_GENERATE_TOOL_NAME].execute({ request }, exec);
    await expect(run({ prompt: 'x', model: 'm' })).rejects.toThrow('不要在 request 里传 model');
    await expect(run({ prompt: 'x', seed: 1 })).rejects.toThrow('Seedream 5.5 请求不支持字段：seed');
    await expect(h.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: 'bad' }, h.exec)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(run({ prompt: 'x', layer_decomposition: 'yes' })).rejects.toThrow('layer_decomposition 必须是布尔值');
    await expect(run({ prompt: 'x', output_format: 'webp' })).rejects.toThrow('output_format 仅支持');
    await expect(run({ prompt: 'x', response_format: 'file' })).rejects.toThrow('response_format 仅支持');
    await expect(run({ prompt: 'x', background: 'blue' })).rejects.toThrow('background 仅支持');
    await expect(run({ prompt: 'x', watermark: 'no' })).rejects.toThrow('watermark 必须是布尔值');
    await expect(run({})).rejects.toThrow('prompt 不能为空');
    await expect(run({ prompt: '   ' })).rejects.toThrow('prompt 不能为空');
    await expect(run({ layer_decomposition: true })).rejects.toThrow('layer_decomposition 模式需要且只需要 1 张输入图片');
    await expect(run({ layer_decomposition: true, image: ['a.png', 'b.png'] })).rejects.toThrow('layer_decomposition 模式需要且只需要 1 张输入图片');
    await expect(run({ layer_decomposition: true, prompt: ' ', image: await tempFile(h.dir, 'l.png') })).rejects.toThrow('prompt 不能为空');
    await expect(run({ prompt: 'x', image: Array.from({ length: 11 }, (_, i) => `https://files.test/${i}.png`) })).rejects.toThrow('支持 1–10 张输入图片');
    await expect(run({ prompt: 'x', output_format: 'jpeg', background: 'transparent' })).rejects.toThrow('透明背景输出必须使用 PNG');
    await expect(run({ prompt: 'x', image: '/missing/file.png' })).rejects.toThrow('本地图片不存在');
    const textFile = await tempFile(h.dir, 'note.txt', 'txt');
    await expect(run({ prompt: 'x', image: textFile })).rejects.toThrow('不支持的本地图片格式：txt');
    const big = await tempFile(h.dir, 'big.png', '');
    await truncate(big, 30 * 1024 * 1024 + 1);
    await expect(run({ prompt: 'x', image: big })).rejects.toThrow('本地图片超过 30 MB 上限');
    await expect(run({ prompt: 'x', image: [123] })).rejects.toThrow('image 素材的 url 不能为空');
    expect(h.calls).toHaveLength(0);
  });

  it('surfaces missing models, credentials and session cwd', async () => {
    const noLlm = await setup(undefined, { llm: null });
    await expect(noLlm.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, noLlm.exec)).rejects.toMatchObject({ code: 'MEDIA_MODEL_UNAVAILABLE' });
    const throwingCatalog = await setup(undefined, { llm: { catalog: vi.fn(async () => { throw new Error('目录坏了'); }) } });
    await expect(throwingCatalog.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, throwingCatalog.exec)).rejects.toThrow('无法读取 DSH 模型目录：目录坏了');
    const emptyCatalog = await setup(undefined, { llm: { catalog: vi.fn(async () => ({ available: true, providers: [], default: null, failures: [] })) } });
    await expect(emptyCatalog.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, emptyCatalog.exec)).rejects.toThrow('没有找到Seedream 5.5');
    const noKey = await setup(undefined, { credentials: { resolve: vi.fn(async () => undefined) } });
    await expect(noKey.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, noKey.exec)).rejects.toMatchObject({ code: 'MEDIA_AUTH_MISSING' });
    const noCwd = await setup(undefined, {}, { agent: { session: { header: {} } } });
    await expect(noCwd.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, noCwd.exec)).rejects.toMatchObject({ code: 'MEDIA_CWD_UNAVAILABLE' });
  });

  it('uses DSH workingDirectory first, falls back to the session cwd and reads ARK_API_KEY env only without credentials service', async () => {
    const h = await setup((url) => {
      if (url.endsWith('/images/generations')) return json({ data: [{ b64_json: Buffer.from('X').toString('base64') }] });
      throw new Error(url);
    }, { workingDirectory: { ensure: vi.fn(async () => path.join(dirs.at(-1)!, 'ensured')) } });
    const fromService: any = await h.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, h.exec);
    expect(fromService.outDir).toContain(path.join('ensured', 'outputs', 'image'));

    const otherDir = await mkdtemp(path.join(tmpdir(), 'creator-studio-media-cwd-'));
    dirs.push(otherDir);
    const fallback = await setup((url) => {
      if (url.endsWith('/images/generations')) return json({ data: [{ b64_json: Buffer.from('X').toString('base64') }] });
      throw new Error(url);
    }, { workingDirectory: { ensure: vi.fn(async () => { throw new Error('no cwd service'); }) } }, { agent: { session: { cwd: otherDir } } });
    const viaCwd: any = await fallback.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, fallback.exec);
    expect(viaCwd.outDir).toContain(path.join(otherDir, 'outputs', 'image'));

    vi.stubEnv('ARK_API_KEY', 'env-key');
    const envOnly = await setup((url) => {
      if (url.endsWith('/images/generations')) return json({ data: [{ b64_json: Buffer.from('X').toString('base64') }] });
      throw new Error(url);
    }, { credentials: null });
    await envOnly.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, envOnly.exec);
    expect(envOnly.calls[0].headers.Authorization).toBe('Bearer env-key');
    vi.stubEnv('ARK_API_KEY', '');
    await expect(envOnly.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, envOnly.exec)).rejects.toMatchObject({ code: 'MEDIA_AUTH_MISSING' });
  });

  it('maps transport, HTTP, non-JSON and malformed image responses with secret redaction', async () => {
    const call = (h: any) => h.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, h.exec);
    const abort = await setup(async () => { throw Object.assign(new Error('aborted'), { name: 'AbortError' }); });
    await expect(call(abort)).rejects.toMatchObject({ code: 'MEDIA_ABORTED' });
    const network = await setup(async () => { throw new Error('down while using ark-secret-key'); });
    const networkError = await expectMediaError(call(network), 'MEDIA_NETWORK_ERROR');
    expect(networkError.message).not.toContain('ark-secret-key');
    const httpJson = await setup(async () => json({ error: { code: 'Quota', message: '额度不足 ark-secret-key' } }, 429));
    const httpJsonError = await expectMediaError(call(httpJson), 'MEDIA_API_ERROR', 'Quota: 额度不足');
    expect(httpJsonError.message).not.toContain('ark-secret-key');
    const httpText = await setup(async () => new Response('oops', { status: 500 }));
    await expect(call(httpText)).rejects.toThrow('HTTP 500：oops');
    const notJson = await setup(async () => new Response('not json', { status: 200 }));
    await expect(call(notJson)).rejects.toThrow('非 JSON 内容');
    const bodyError = await setup(async () => json({ error: { message: '业务失败' } }));
    await expect(call(bodyError)).rejects.toThrow('火山方舟 API 错误：业务失败');
    const bodyErrorString = await setup(async () => json({ error: '字符串错误' }));
    await expect(call(bodyErrorString)).rejects.toThrow('火山方舟 API 错误：字符串错误');
    const bodyErrorNumber = await setup(async () => json({ error: 42 }));
    await expect(call(bodyErrorNumber)).rejects.toThrow('火山方舟 API 错误：42');
    const empty = await setup(async () => json({ data: [] }));
    await expect(call(empty)).rejects.toThrow('图像生成 API 未返回 data[]');
    const itemError = await setup(async () => json({ data: [{ error: { code: 'Bad', message: '审核' } }] }));
    await expect(call(itemError)).rejects.toThrow('图像生成失败：Bad: 审核');
    const noPayload = await setup(async () => json({ data: [{}] }));
    await expect(call(noPayload)).rejects.toThrow('图像生成响应缺少 url / b64_json');
    const emptyB64 = await setup(async () => json({ data: [{ b64_json: '' }] }));
    await expect(call(emptyB64)).rejects.toThrow('生成图片为空');
    const downloadHttp = await setup(async (url) => {
      if (url.endsWith('/images/generations')) return json({ data: [{ url: 'https://files.test/bad' }] });
      return new Response('missing', { status: 404 });
    });
    await expect(call(downloadHttp)).rejects.toThrow('下载生成图片失败：HTTP 404');
    const downloadAbort = await setup(async (url) => {
      if (url.endsWith('/images/generations')) return json({ data: [{ url: 'https://files.test/bad' }] });
      throw Object.assign(new Error('aborted'), { name: 'AbortError' });
    });
    await expect(call(downloadAbort)).rejects.toMatchObject({ code: 'MEDIA_ABORTED' });
  });
});

describe('audio generation tool', () => {
  it('generates audio with local reference audio, subtitles, source subtitles and dubbed video', async () => {
    const h = await setup((url) => {
      if (url === 'https://ark.test/api/v3/contents/generations') {
        return json({
          id: 'audio-1', output_format: 'ogg_opus',
          content: {
            audios: [
              { url: 'https://files.test/aud1', type: 'speaker', description: '口播' },
              { url: 'https://files.test/aud2' },
            ],
            subtitles: [{ url: 'https://files.test/sub', format: 'jsonl' }],
            subtitles_source: [{ url: 'https://files.test/src', format: 'srt' }],
            video_url: 'https://files.test/video',
          },
          usage: { duration_ms: 1200 },
        });
      }
      switch (url) {
        case 'https://files.test/aud1': return bytes('AUD1');
        case 'https://files.test/aud2': return bytes('AUD2');
        case 'https://files.test/sub': return bytes('SUBS');
        case 'https://files.test/src': return bytes('SOURCE');
        case 'https://files.test/video': return bytes('DUBVIDEO');
        default: throw new Error(`unexpected ${url}`);
      }
    });
    const wav = await tempFile(h.dir, 'voice.wav', 'WAVDATA');
    const result: any = await h.map[AUDIO_GENERATE_TOOL_NAME].execute({
      request: {
        content: [
          { type: 'text', text: '请用清晰女声朗读。' },
          { type: 'audio_url', audio_url: { url: wav }, role: 'reference_audio' },
        ],
        audio_config: { speech_rate: 10 },
        include: ['subtitles.srt'],
        output_format: 'ogg_opus',
        watermark: true,
      },
    }, h.exec);
    expect(result).toMatchObject({ kind: 'audio', model: 'doubao-seed-audio-1-5-261128', outDir: expect.stringContaining(path.join('outputs', 'audio')) });
    expect(result.files).toEqual([
      path.join(result.outDir, 'audio-01.ogg'),
      path.join(result.outDir, 'audio-02.ogg'),
      path.join(result.outDir, 'subtitle-01.jsonl'),
      path.join(result.outDir, 'source-subtitle-01.srt'),
      path.join(result.outDir, 'video.mp4'),
    ]);
    expect(await readFile(result.files[0], 'utf8')).toBe('AUD1');
    expect(await readFile(result.files[1], 'utf8')).toBe('AUD2');
    expect(await readFile(result.files[2], 'utf8')).toBe('SUBS');
    expect(await readFile(result.files[3], 'utf8')).toBe('SOURCE');
    expect(await readFile(result.files[4], 'utf8')).toBe('DUBVIDEO');
    const body = h.calls[0].body;
    expect(body).toMatchObject({
      model: 'doubao-seed-audio-1-5-261128', audio_config: { speech_rate: 10 }, include: ['subtitles.srt'], output_format: 'ogg_opus', watermark: true,
    });
    expect(body.content[0]).toEqual({ type: 'text', text: '请用清晰女声朗读。' });
    expect(body.content[1].audio_url.url).toBe(`data:audio/wav;base64,${Buffer.from('WAVDATA').toString('base64')}`);
    expect(body.content[1].role).toBe('reference_audio');
    const manifest = JSON.parse(await readFile(path.join(result.outDir, 'manifest.json'), 'utf8'));
    expect(manifest).toMatchObject({ kind: 'audio', outputFormat: 'ogg_opus', files: result.files });
    expect(manifest.outputs.map((item: any) => item.kind)).toEqual(['audio', 'audio', 'subtitle', 'subtitle', 'video']);
    expect(JSON.parse(await readFile(path.join(result.outDir, 'response.json'), 'utf8')).id).toBe('audio-1');
  });

  it('passes speaker and file IDs, accepts a local reference image and defaults to wav', async () => {
    const h = await setup((url) => {
      if (url === 'https://ark.test/api/v3/contents/generations') return json({ content: { audios: [{ url: 'https://files.test/a' }] } });
      if (url === 'https://files.test/a') return bytes('AUDIO');
      throw new Error(url);
    });
    const png = await tempFile(h.dir, 'ref.png', 'PNG');
    const result: any = await h.map[AUDIO_GENERATE_TOOL_NAME].execute({
      request: { content: [
        { type: 'text', text: 'x' },
        { type: 'image_url', image_url: { url: png }, role: 'reference_image' },
      ] },
    }, h.exec);
    expect(h.calls[0].body.content[1].image_url.url).toBe(`data:image/png;base64,${Buffer.from('PNG').toString('base64')}`);
    expect(result.files).toEqual([path.join(result.outDir, 'audio-01.wav')]);
    expect(JSON.parse(await readFile(path.join(result.outDir, 'manifest.json'), 'utf8')).outputFormat).toBe('wav');

    await h.map[AUDIO_GENERATE_TOOL_NAME].execute({
      request: { content: [
        { type: 'text', text: 'x' },
        { type: 'audio_url', audio_url: { url: 'speaker://zh_female' }, role: 'reference_audio' },
        { type: 'audio_url', audio_url: { url: 'file://file-v-1' }, role: 'reference_audio' },
      ] },
    }, h.exec);
    const audioPosts = () => h.calls.filter(call => call.method === 'POST').map(call => call.body);
    expect(audioPosts().at(-1).content[1].audio_url.url).toBe('speaker://zh_female');
    expect(audioPosts().at(-1).content[2].audio_url.url).toBe('file://file-v-1');
  });

  it('validates audio requests and local materials before calling the API', async () => {
    const h = await setup();
    const run = (request: any) => h.map[AUDIO_GENERATE_TOOL_NAME].execute({ request }, h.exec);
    await expect(h.map[AUDIO_GENERATE_TOOL_NAME].execute({ request: 'bad' }, h.exec)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(run({ content: [{ type: 'text', text: 'x' }], model: 'm' })).rejects.toThrow('不要在 request 里传 model');
    await expect(run({ content: [{ type: 'text', text: 'x' }], prompt: 'no' })).rejects.toThrow('Seed-Audio 1.5 请求不支持字段：prompt');
    await expect(run({ content: [{ type: 'text', text: 'x' }], output_format: 'flac' })).rejects.toThrow('output_format 仅支持');
    await expect(run({ content: [{ type: 'text', text: 'x' }], watermark: 'no' })).rejects.toThrow('watermark 必须是布尔值');
    await expect(run({})).rejects.toThrow('content 必须是非空数组');
    await expect(run({ content: [] })).rejects.toThrow('content 必须是非空数组');
    await expect(run({ content: [{ type: 'text', text: '  ' }] })).rejects.toThrow('text 元素的 text 不能为空');
    await expect(run({ content: [{ type: 'unknown' }] })).rejects.toThrow('音频生成 content.type 不支持：unknown');
    await expect(run({ content: [{ type: 'audio_url', role: 'reference_audio' }] })).rejects.toThrow('audio_url 素材 必须是一个对象');
    await expect(run({ content: [{ type: 'audio_url', audio_url: {}, role: 'reference_audio' }] })).rejects.toThrow('audio_url.url 不能为空');
    await expect(run({ content: [{ type: 'audio_url', audio_url: { url: '/missing.wav' }, role: 'reference_audio' }] })).rejects.toThrow('本地音频不存在');
    const note = await tempFile(h.dir, 'note.txt', 'txt');
    await expect(run({ content: [{ type: 'audio_url', audio_url: { url: note }, role: 'reference_audio' }] })).rejects.toThrow('不支持的本地音频格式：txt');
    const big = await tempFile(h.dir, 'big.wav', '');
    await truncate(big, 15 * 1024 * 1024 + 1);
    await expect(run({ content: [{ type: 'audio_url', audio_url: { url: big }, role: 'reference_audio' }] })).rejects.toThrow('本地音频超过 15 MB 上限');
    const video = await tempFile(h.dir, 'clip.mp4', 'mp4');
    await expect(run({ content: [{ type: 'video_url', video_url: { url: video }, role: 'dubbing_video' }] })).rejects.toThrow('视频素材不支持本地文件直传');
    expect(h.calls).toHaveLength(0);
  });

  it('rejects empty audio responses and reports generic download failures', async () => {
    const noOutput = await setup(async (url) => {
      if (url === 'https://ark.test/api/v3/contents/generations') return json({ content: { audios: [] } });
      throw new Error(url);
    });
    await expect(noOutput.map[AUDIO_GENERATE_TOOL_NAME].execute({ request: { content: [{ type: 'text', text: 'x' }] } }, noOutput.exec)).rejects.toThrow('音频生成 API 未返回可下载产物');
    const badDownload = await setup(async (url) => {
      if (url === 'https://ark.test/api/v3/contents/generations') return json({ content: { audios: [{ url: 'https://files.test/bad' }] } });
      throw new Error('connection reset');
    });
    await expect(badDownload.map[AUDIO_GENERATE_TOOL_NAME].execute({ request: { content: [{ type: 'text', text: 'x' }] } }, badDownload.exec)).rejects.toThrow('下载生成产物失败：connection reset');
  });
});

describe('video generation tool', () => {
  it('creates a video task with a local first frame, waits and downloads the video and last frame', async () => {
    let taskGets = 0;
    const h = await setup((url, init) => {
      if (url === 'https://ark.test/api/v3/contents/generations/tasks' && init.method === 'POST') return json({ id: 'vid-1', status: 'queued' });
      if (url.endsWith('/tasks/vid-1')) {
        taskGets += 1;
        if (taskGets === 1) return json({ id: 'vid-1', status: 'running' });
        return json({
          id: 'vid-1', model: 'doubao-seedance-2-5-flash-261115', status: 'succeeded',
          content: { video_url: 'https://files.test/video', last_frame_url: 'https://files.test/last' },
          usage: { completion_tokens: 10 }, resolution: '720p', ratio: 'adaptive', duration: 5,
        });
      }
      if (url === 'https://files.test/video') return bytes('VIDEOBYTES', 'video/mp4');
      if (url === 'https://files.test/last') return bytes('LASTFRAME', 'image/jpeg');
      throw new Error(`unexpected ${url}`);
    });
    const firstFrame = await tempFile(h.dir, 'first.png', 'FIRST');
    const created: any = await h.map[VIDEO_GENERATE_TOOL_NAME].execute({
      action: 'create',
      request: {
        content: [
          { type: 'text', text: '让纸船沿溪水漂走' },
          { type: 'image_url', image_url: { url: firstFrame }, role: 'first_frame' },
        ],
        resolution: '720p', duration: 5, generate_audio: true, output_format: 'mov',
      },
    }, h.exec);
    expect(created).toMatchObject({ kind: 'video', model: 'doubao-seedance-2-5-flash-261115', taskId: 'vid-1', status: 'queued', files: [] });
    expect(created.outDir).toBe(path.join(h.dir, 'outputs', 'video', 'vid-1'));
    const sent = h.calls[0].body;
    expect(sent).toMatchObject({ model: 'doubao-seedance-2-5-flash-261115', resolution: '720p', ratio: 'adaptive', duration: 5, generate_audio: true, output_format: 'mov' });
    expect(sent.content[1].image_url.url).toBe(`data:image/png;base64,${Buffer.from('FIRST').toString('base64')}`);
    expect(created.message).toContain('不要重复创建');
    const receipt = JSON.parse(await readFile(path.join(created.outDir, 'task.json'), 'utf8'));
    expect(receipt).toMatchObject({ kind: 'video', taskId: 'vid-1', outputFormat: 'mov', model: 'doubao-seedance-2-5-flash-261115' });

    const waited: any = await h.map[VIDEO_GENERATE_TOOL_NAME].execute({ action: 'wait', taskId: 'vid-1', waitSeconds: 20 }, h.exec);
    expect(taskGets).toBe(2);
    expect(h.runtime.sleep).toHaveBeenCalled();
    expect(waited).toMatchObject({ kind: 'video', taskId: 'vid-1', status: 'succeeded' });
    expect(waited.files).toEqual([
      path.join(created.outDir, 'video.mov'), path.join(created.outDir, 'last-frame.jpg'),
    ]);
    expect(await readFile(waited.files[0], 'utf8')).toBe('VIDEOBYTES');
    expect(await readFile(waited.files[1], 'utf8')).toBe('LASTFRAME');
    const manifest = JSON.parse(await readFile(path.join(created.outDir, 'manifest.json'), 'utf8'));
    expect(manifest).toMatchObject({ kind: 'video', taskId: 'vid-1', model: 'doubao-seedance-2-5-flash-261115', files: waited.files });
    expect(manifest.outputs.map((item: any) => item.kind)).toEqual(['video', 'last_frame']);
    expect(JSON.parse(await readFile(path.join(created.outDir, 'response.json'), 'utf8')).id).toBe('vid-1');

    // A get on a task created elsewhere has no local receipt but still downloads into a deterministic directory.
    const external = await setup((url, init) => {
      if (url === 'https://ark.test/api/v3/contents/generations/tasks' && init.method === 'POST') return json({ status: 'queued' });
      if (url.endsWith('/tasks/ext-video')) return json({
        id: 'ext-video', model: 'doubao-seedance-2-5-flash-261115', status: 'succeeded', content: { video_url: 'https://files.test/ext-video' },
      });
      if (url === 'https://files.test/ext-video') return bytes('EXTVIDEO');
      throw new Error(`unexpected ${url}`);
    }, { now: () => Date.parse('2026-12-18T00:00:00Z') });
    // Missing create id is an API error.
    await expect(external.map[VIDEO_GENERATE_TOOL_NAME].execute({ action: 'create', request: { content: [{ type: 'text', text: 'x' }] } }, external.exec)).rejects.toThrow('视频创建响应缺少任务 id');
    const got: any = await external.map[VIDEO_GENERATE_TOOL_NAME].execute({ action: 'get', taskId: 'ext-video' }, external.exec);
    expect(got).toMatchObject({ kind: 'video', status: 'succeeded', model: 'doubao-seedance-2-5-flash-261115' });
    expect(got.files).toEqual([path.join(external.dir, 'outputs', 'video', 'ext-video', 'video.mp4')]);
    expect(await readFile(got.files[0], 'utf8')).toBe('EXTVIDEO');
    expect(got.message).toContain('不要只依据 succeeded');
  });

  it('supports edit, extend and multimodal reference creation with model-safe defaults', async () => {
    let posts = 0;
    const h = await setup((url, init) => {
      if (url === 'https://ark.test/api/v3/contents/generations/tasks' && init.method === 'POST') {
        posts += 1;
        return json({ id: `vid-${posts}`, status: 'queued' });
      }
      if (url.endsWith('/tasks/ref-task')) {
        return json({ id: 'ref-task', model: 'doubao-seedance-2-5-flash-261115', status: 'succeeded', content: { video_url: 'https://files.test/ref-video' } });
      }
      if (url === 'https://files.test/ref-video') return bytes('REFVIDEO');
      throw new Error(`unexpected ${url}`);
    });
    const png = await tempFile(h.dir, 'ref.png', 'PNG');
    const wav = await tempFile(h.dir, 'ref.wav', 'WAV');
    const edit: any = await h.map[VIDEO_GENERATE_TOOL_NAME].execute({
      action: 'create',
      request: {
        content: [
          { type: 'text', text: '只把背景换成日落，其他不变' },
          { type: 'video_url', video_url: { url: 'https://files.test/input.mp4' }, role: 'reference_video' },
        ],
        omni_reference_task_type: 'edit',
      },
    }, h.exec);
    expect(edit.taskId).toBe('vid-1');
    expect(h.calls.at(-1)!.body).toMatchObject({ omni_reference_task_type: 'edit', ratio: 'adaptive', duration: -1 });

    await h.map[VIDEO_GENERATE_TOOL_NAME].execute({
      action: 'create',
      request: {
        content: [
          { type: 'text', text: '向后延长，镜头继续跟随' },
          { type: 'video_url', video_url: { url: 'https://files.test/input.mp4' }, role: 'reference_video' },
        ],
        omni_reference_task_type: 'extend',
      },
    }, h.exec);
    expect(h.calls.at(-1)!.body.ratio).toBe('adaptive');

    await h.map[VIDEO_GENERATE_TOOL_NAME].execute({
      action: 'create',
      request: {
        content: [
          { type: 'text', text: '按参考图和音色生成' },
          { type: 'image_url', image_url: { url: png }, role: 'reference_image' },
          { type: 'audio_url', audio_url: { url: wav }, role: 'reference_audio' },
          { type: 'video_url', video_url: { url: 'https://files.test/ref.mp4' }, role: 'reference_video' },
        ],
        ratio: '16:9',
      },
    }, h.exec);
    const refBody = h.calls.at(-1)!.body;
    expect(refBody.content[1].image_url.url).toBe(`data:image/png;base64,${Buffer.from('PNG').toString('base64')}`);
    expect(refBody.content[2].audio_url.url).toBe(`data:audio/wav;base64,${Buffer.from('WAV').toString('base64')}`);
    expect(refBody.content[3].video_url.url).toBe('https://files.test/ref.mp4');
    expect(refBody.ratio).toBe('16:9');

    const downloaded: any = await h.map[VIDEO_GENERATE_TOOL_NAME].execute({ action: 'get', taskId: 'ref-task' }, h.exec);
    expect(downloaded.files).toEqual([path.join(h.dir, 'outputs', 'video', 'ref-task', 'video.mp4')]);
    expect(downloaded.message).toContain('视频任务已成功并下载到本地');
  });

  it('reports running, failed, unknown and incomplete video tasks without pretending success', async () => {
    const h = await setup((url) => {
      if (url.endsWith('/tasks/running-task')) return json({ id: 'running-task', model: 'm', status: 'running' });
      if (url.endsWith('/tasks/failed-task')) return json({ id: 'failed-task', status: 'failed', error: { code: 'Bad', message: '审核未通过' } });
      if (url.endsWith('/tasks/failed-string')) return json({ id: 'failed-string', status: 'cancelled', error: '用户取消' });
      if (url.endsWith('/tasks/failed-none')) return json({ id: 'failed-none', status: 'expired' });
      if (url.endsWith('/tasks/odd-task')) return json({ id: 'odd-task', status: 'weird' });
      if (url.endsWith('/tasks/no-video-url')) return json({ id: 'no-video-url', status: 'succeeded', content: {} });
      if (url.endsWith('/tasks/vid-creating')) return json({ id: 'vid-creating', status: 'discovering' });
      throw new Error(`unexpected ${url}`);
    });
    const tool = h.map[VIDEO_GENERATE_TOOL_NAME];
    const running: any = await tool.execute({ action: 'get', taskId: 'running-task' }, h.exec);
    expect(running).toMatchObject({ status: 'running', files: [] });
    expect(running.message).toContain('仍在 running');
    const failed: any = await tool.execute({ action: 'get', taskId: 'failed-task' }, h.exec);
    expect(failed.message).toContain('failed');
    expect(failed.message).toContain('Bad: 审核未通过');
    const failedString: any = await tool.execute({ action: 'get', taskId: 'failed-string' }, h.exec);
    expect(failedString.message).toContain('用户取消');
    const failedNone: any = await tool.execute({ action: 'get', taskId: 'failed-none' }, h.exec);
    expect(failedNone.message).toContain('未知错误');
    await expect(tool.execute({ action: 'get', taskId: 'odd-task' }, h.exec)).rejects.toThrow('视频任务状态未知：weird');
    await expect(tool.execute({ action: 'get', taskId: 'no-video-url' }, h.exec)).rejects.toThrow('缺少 content.video_url');
  });

  it('validates video requests and task ids before calling the API', async () => {
    const h = await setup();
    const tool = h.map[VIDEO_GENERATE_TOOL_NAME];
    const create = (request: any) => tool.execute({ action: 'create', request }, h.exec);
    await expect(tool.execute({ action: 'delete' }, h.exec)).rejects.toThrow('action 仅支持 create / wait / get');
    await expect(tool.execute({ action: 'create' }, h.exec)).rejects.toThrow('request 必须是一个对象');
    await expect(create({ content: [{ type: 'text', text: 'x' }], model: 'm' })).rejects.toThrow('不要在 request 里传 model');
    await expect(create({ content: [{ type: 'text', text: 'x' }], resolution: '1080p' })).rejects.toThrow('resolution 仅支持 480p / 720p');
    await expect(create({ content: [{ type: 'text', text: 'x' }], foo: 1 })).rejects.toThrow('Seedance 2.5 flash 请求不支持字段：foo');
    await expect(create({ content: [{ type: 'text', text: 'x' }], omni_reference_task_type: 'mix' })).rejects.toThrow('omni_reference_task_type 仅支持');
    await expect(create({ content: [{ type: 'text', text: 'x' }], ratio: '2:1' })).rejects.toThrow('ratio 仅支持');
    await expect(create({ content: [{ type: 'text', text: 'x' }], output_format: 'avi' })).rejects.toThrow('output_format 仅支持');
    await expect(create({ content: [{ type: 'text', text: 'x' }], service_tier: 'fast' })).rejects.toThrow('service_tier 仅支持');
    await expect(create({ content: [{ type: 'text', text: 'x' }], generate_audio: 'yes' })).rejects.toThrow('generate_audio 必须是布尔值');
    await expect(create({ content: [{ type: 'text', text: 'x' }], watermark: 'no' })).rejects.toThrow('watermark 必须是布尔值');
    await expect(create({ content: [{ type: 'text', text: 'x' }], return_last_frame: 1 })).rejects.toThrow('return_last_frame 必须是布尔值');
    await expect(create({ content: [{ type: 'text', text: 'x' }], duration: 3 })).rejects.toThrow('duration 必须是 -1 或 4–30 的整数');
    await expect(create({ content: [{ type: 'text', text: 'x' }], duration: 4.5 })).rejects.toThrow('duration 必须是 -1 或 4–30 的整数');
    await expect(create({ content: [{ type: 'text', text: 'x' }], priority: 10 })).rejects.toThrow('priority 必须是 0–9 的整数');
    await expect(create({ content: [{ type: 'text', text: 'x' }], execution_expires_after: 10 })).rejects.toThrow('execution_expires_after 必须在 3600–259200 秒之间');
    await expect(create({ content: [{ type: 'text', text: 'x' }], tools: [{}] })).rejects.toThrow('tools 仅支持');
    await expect(create({ content: [{ type: 'text', text: 'x' }], callback_url: 'ftp://x' })).rejects.toThrow('callback_url 必须是 HTTP(S) 地址');
    await expect(create({ content: [{ type: 'text', text: 'x' }], safety_identifier: '中文' })).rejects.toThrow('safety_identifier 必须是不超过 64 字符的可打印 ASCII 字符串');
    await expect(create({})).rejects.toThrow('视频生成 content 必须是非空数组');
    await expect(create({ content: [] })).rejects.toThrow('视频生成 content 必须是非空数组');
    await expect(create({ content: [{ type: 'text', text: ' ' }] })).rejects.toThrow('text 元素的 text 不能为空');
    await expect(create({ content: [{ type: 'weird' }] })).rejects.toThrow('Seedance 2.5 flash content.type 不支持：weird');
    await expect(create({ content: [{ type: 'image_url', image_url: { url: 'https://x.test/a.png' }, role: 'nope' }] })).rejects.toThrow('image_url.role 仅支持');
    await expect(create({ content: [{ type: 'image_url', image_url: {}, role: 'first_frame' }] })).rejects.toThrow('image_url.url 不能为空');
    const localVideo = await tempFile(h.dir, 'clip.mp4', 'mp4');
    await expect(create({ content: [{ type: 'video_url', video_url: { url: localVideo }, role: 'reference_video' }] })).rejects.toThrow('视频素材不支持本地文件直传');
    await expect(create({ content: [{ type: 'image_url', image_url: { url: 'https://x.test/1.png' }, role: 'last_frame' }] })).rejects.toThrow('使用 last_frame 时必须同时提供 first_frame');
    await expect(create({ content: [
      { type: 'image_url', image_url: { url: 'https://x.test/1.png' }, role: 'first_frame' },
      { type: 'image_url', image_url: { url: 'https://x.test/2.png' }, role: 'first_frame' },
    ] })).rejects.toThrow('首帧和尾帧各最多 1 张');
    await expect(create({ content: [
      { type: 'image_url', image_url: { url: 'https://x.test/1.png' }, role: 'first_frame' },
      { type: 'image_url', image_url: { url: 'https://x.test/2.png' }, role: 'reference_image' },
    ] })).rejects.toThrow('首帧 / 首尾帧模式不能和 reference_* 素材混用');
    await expect(create({ content: Array.from({ length: 11 }, (_, i) => ({ type: 'image_url', image_url: { url: `https://x.test/${i}.png` }, role: 'reference_image' })) })).rejects.toThrow('最多支持 10 张参考图片');
    await expect(create({ content: Array.from({ length: 6 }, (_, i) => ({ type: 'video_url', video_url: { url: `https://x.test/${i}.mp4` }, role: 'reference_video' })) })).rejects.toThrow('最多支持 5 个参考视频');
    await expect(create({ content: Array.from({ length: 6 }, (_, i) => ({ type: 'audio_url', audio_url: { url: `https://x.test/${i}.wav` }, role: 'reference_audio' })) })).rejects.toThrow('最多支持 5 段参考音频');
    const videoRef = { type: 'video_url', video_url: { url: 'https://x.test/input.mp4' }, role: 'reference_video' };
    await expect(create({ content: [{ type: 'text', text: 'x' }], omni_reference_task_type: 'edit', duration: -1, ratio: 'adaptive' })).rejects.toThrow('edit 模式至少需要一个 reference_video');
    await expect(create({ content: [{ type: 'text', text: 'x' }, videoRef], omni_reference_task_type: 'edit', duration: 5, ratio: 'adaptive' })).rejects.toThrow('edit 模式的 duration 必须为 -1');
    await expect(create({ content: [{ type: 'text', text: 'x' }, videoRef], omni_reference_task_type: 'edit', duration: -1, ratio: '16:9' })).rejects.toThrow('edit 模式的 ratio 必须为 adaptive');
    await expect(create({ content: [{ type: 'text', text: 'x' }, videoRef], omni_reference_task_type: 'extend', ratio: '16:9' })).rejects.toThrow('extend 模式的 ratio 必须为 adaptive');
    const first = { type: 'image_url', image_url: { url: 'https://x.test/a.png' }, role: 'first_frame' };
    await expect(create({ content: [{ type: 'text', text: 'x' }, first], ratio: '16:9' })).rejects.toThrow('首帧 / 首尾帧模式的 ratio 必须为 adaptive');
    await expect(tool.execute({ action: 'wait' }, h.exec)).rejects.toThrow('taskId 不能为空');
    await expect(tool.execute({ action: 'get' }, h.exec)).rejects.toThrow('taskId 不能为空');
    expect(h.calls).toHaveLength(0);
  });
});

describe('3D generation tool', () => {
  it('creates an image-to-3D task, waits and downloads the model zip', async () => {
    let gets = 0;
    const h = await setup((url, init) => {
      if (url === 'https://ark.test/api/v3/contents/generations/tasks' && init.method === 'POST') return json({ id: '3d-1' });
      if (url.endsWith('/tasks/3d-1')) {
        gets += 1;
        if (gets === 1) return json({ id: '3d-1', status: 'running' });
        return json({
          id: '3d-1', model: 'doubao-seed3d-2-0-260328', status: 'succeeded',
          content: { file_url: 'https://files.test/model-zip' }, fileformat: 'obj', subdivisionlevel: 'low',
          usage: { completion_tokens: 2, total_tokens: 3 },
        });
      }
      if (url === 'https://files.test/model-zip') return bytes('ZIPBYTES', 'application/zip');
      throw new Error(`unexpected ${url}`);
    });
    const image = await tempFile(h.dir, 'teapot.png', 'TEAPOT');
    const created: any = await h.map[THREE_D_GENERATE_TOOL_NAME].execute({
      action: 'create',
      request: {
        content: [
          { type: 'image_url', image_url: { url: image } },
          { type: 'text', text: '--subdivisionlevel low --fileformat obj' },
        ],
        file_format: 'obj', subdivision_level: 'low',
      },
    }, h.exec);
    expect(created).toMatchObject({ kind: '3d', model: 'doubao-seed3d-2-0-260328', taskId: '3d-1', status: 'queued', files: [] });
    expect(created.outDir).toBe(path.join(h.dir, 'outputs', '3d', '3d-1'));
    expect(created.message).toContain('不要重复创建');
    const body = h.calls[0].body;
    expect(body).toMatchObject({ model: 'doubao-seed3d-2-0-260328', file_format: 'obj', subdivision_level: 'low' });
    expect(body.content[0].image_url.url).toBe(`data:image/png;base64,${Buffer.from('TEAPOT').toString('base64')}`);
    expect(body.content[1]).toEqual({ type: 'text', text: '--subdivisionlevel low --fileformat obj' });
    expect(JSON.parse(await readFile(path.join(created.outDir, 'task.json'), 'utf8'))).toMatchObject({ kind: '3d', taskId: '3d-1' });

    const waited: any = await h.map[THREE_D_GENERATE_TOOL_NAME].execute({ action: 'wait', taskId: '3d-1', waitSeconds: 20 }, h.exec);
    expect(gets).toBe(2);
    expect(waited).toMatchObject({ kind: '3d', taskId: '3d-1', status: 'succeeded', files: [path.join(created.outDir, 'model.zip')] });
    expect(await readFile(waited.files[0], 'utf8')).toBe('ZIPBYTES');
    const manifest = JSON.parse(await readFile(path.join(created.outDir, 'manifest.json'), 'utf8'));
    expect(manifest).toMatchObject({ kind: '3d', taskId: '3d-1', files: waited.files });
    expect(manifest.outputs[0]).toMatchObject({ kind: 'model_archive', fileFormat: 'obj', subdivisionLevel: 'low' });
    expect(JSON.parse(await readFile(path.join(created.outDir, 'response.json'), 'utf8')).status).toBe('succeeded');

    // External task id (no receipt) and a simple terminal response.
    const external = await setup((url) => {
      if (url.endsWith('/tasks/ext-3d')) return json({
        id: 'ext-3d', model: 'doubao-seed3d-2-0-260328', status: 'succeeded', content: { file_url: 'https://files.test/ext-zip' },
      });
      if (url === 'https://files.test/ext-zip') return bytes('EXTZIP');
      throw new Error(`unexpected ${url}`);
    });
    const got: any = await external.map[THREE_D_GENERATE_TOOL_NAME].execute({ action: 'get', taskId: 'ext-3d' }, external.exec);
    expect(got.files).toEqual([path.join(external.dir, 'outputs', '3d', 'ext-3d', 'model.zip')]);
    expect(got.message).toContain('3D 任务已成功并下载为 model.zip');
  });

  it('reports non-successful 3D tasks and incomplete responses', async () => {
    const h = await setup(async (url, init) => {
      if (url === 'https://ark.test/api/v3/contents/generations/tasks' && init.method === 'POST') return json({ status: 'queued' });
      if (url.endsWith('/tasks/running')) return json({ id: 'running', status: 'running' });
      if (url.endsWith('/tasks/failed')) return json({ id: 'failed', status: 'failed', error: { code: 'Bad', message: '输入图片不合规' } });
      if (url.endsWith('/tasks/cancelled')) return json({ id: 'cancelled', status: 'cancelled', error: 'cancelled by user' });
      if (url.endsWith('/tasks/weird')) return json({ id: 'weird', status: 'strange' });
      if (url.endsWith('/tasks/success-no-file')) return json({ id: 'success-no-file', status: 'succeeded', content: {} });
      throw new Error(`unexpected ${url}`);
    });
    const tool = h.map[THREE_D_GENERATE_TOOL_NAME];
    const running: any = await tool.execute({ action: 'get', taskId: 'running' }, h.exec);
    expect(running.message).toContain('3D 任务仍在 running');
    const failed: any = await tool.execute({ action: 'get', taskId: 'failed' }, h.exec);
    expect(failed.message).toContain('Bad: 输入图片不合规');
    const cancelled: any = await tool.execute({ action: 'get', taskId: 'cancelled' }, h.exec);
    expect(cancelled.message).toContain('cancelled by user');
    await expect(tool.execute({ action: 'get', taskId: 'weird' }, h.exec)).rejects.toThrow('3D 任务状态未知：strange');
    await expect(tool.execute({ action: 'get', taskId: 'success-no-file' }, h.exec)).rejects.toThrow('缺少 content.file_url');
    await expect(tool.execute({ action: 'create', request: { content: [{ type: 'image_url', image_url: { url: '/missing.png' } }] } }, h.exec)).rejects.toThrow('本地图片不存在：/missing.png');
    await expect(tool.execute({ action: 'create', request: { content: [{ type: 'image_url', image_url: { url: 'https://files.test/a.png' } }] } }, h.exec)).rejects.toThrow('3D 创建响应缺少任务 id');
  });

  it('validates 3D requests and actions before calling the API', async () => {
    const h = await setup();
    const tool = h.map[THREE_D_GENERATE_TOOL_NAME];
    const create = (request: any) => tool.execute({ action: 'create', request }, h.exec);
    await expect(tool.execute({ action: 'remove' }, h.exec)).rejects.toThrow('action 仅支持 create / wait / get');
    await expect(tool.execute({ action: 'create' }, h.exec)).rejects.toThrow('request 必须是一个对象');
    await expect(create({ content: [{ type: 'text', text: 'x' }], model: 'm' })).rejects.toThrow('不要在 request 里传 model');
    await expect(create({ content: [{ type: 'image_url', image_url: { url: 'https://x.test/a.png' } }], prompt: 'no' })).rejects.toThrow('Seed3D 2.0 请求不支持字段：prompt');
    await expect(create({ content: [{ type: 'image_url', image_url: { url: 'https://x.test/a.png' } }], file_format: 'fbx' })).rejects.toThrow('file_format 仅支持 glb / obj / usd / usdz');
    await expect(create({ content: [{ type: 'image_url', image_url: { url: 'https://x.test/a.png' } }], subdivision_level: 'ultra' })).rejects.toThrow('subdivision_level 仅支持 high / medium / low');
    await expect(create({})).rejects.toThrow('3D 生成 content 必须是非空数组');
    await expect(create({ content: [] })).rejects.toThrow('3D 生成 content 必须是非空数组');
    await expect(create({ content: [{ type: 'text', text: ' ' }] })).rejects.toThrow('text 元素的 text 不能为空');
    await expect(create({ content: [{ type: 'text', text: 'only text' }] })).rejects.toThrow('仅支持传入 1 张图片，不能仅用文字生成 3D');
    await expect(create({ content: [{ type: 'audio_url', audio_url: { url: 'https://x.test/a.wav' } }] })).rejects.toThrow('Seed3D 2.0 content 仅支持 text 与 image_url');
    await expect(create({ content: [{ type: 'image_url' }] })).rejects.toThrow('image_url 素材 必须是一个对象');
    await expect(create({ content: [{ type: 'image_url', image_url: {} }] })).rejects.toThrow('image_url.url 不能为空');
    await expect(create({ content: [
      { type: 'image_url', image_url: { url: 'https://x.test/1.png' } },
      { type: 'image_url', image_url: { url: 'https://x.test/2.png' } },
    ] })).rejects.toThrow('仅支持传入 1 张图片');
    await expect(tool.execute({ action: 'get' }, h.exec)).rejects.toThrow('taskId 不能为空');
    await expect(tool.execute({ action: 'wait' }, h.exec)).rejects.toThrow('taskId 不能为空');
    expect(h.calls).toHaveLength(0);
  });

  it('keeps waiting through the default sleeper until success', async () => {
    let gets = 0;
    let clock = Date.parse('2026-12-18T00:00:00Z');
    const h = await setup((url) => {
      if (url.endsWith('/tasks/sleepy')) {
        gets += 1;
        if (gets === 1) return json({ id: 'sleepy', status: 'running' });
        return json({ id: 'sleepy', status: 'succeeded', content: { file_url: 'https://files.test/sleepy' } });
      }
      if (url === 'https://files.test/sleepy') return bytes('SLEEPY');
      throw new Error(`unexpected ${url}`);
    }, { sleep: undefined, now: () => { clock += 100; return clock; } });
    const result: any = await h.map[THREE_D_GENERATE_TOOL_NAME].execute({ action: 'wait', taskId: 'sleepy', waitSeconds: 1 }, h.exec);
    expect(gets).toBe(2);
    expect(result.status).toBe('succeeded');
    expect(await readFile(result.files[0], 'utf8')).toBe('SLEEPY');
  });
});

describe('media tool fault boundaries', () => {
  it('wraps non-Error failures, image download resets, aborted waits and wait unknown status', async () => {
    const thrownString = await setup(undefined, { credentials: { resolve: vi.fn(async () => { throw 'raw credential failure'; }) } });
    await expect(thrownString.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, thrownString.exec))
      .rejects.toMatchObject({ name: 'MediaToolError', code: 'MEDIA_ERROR', message: 'raw credential failure' });

    const resetDownload = await setup(async (url) => {
      if (url.endsWith('/images/generations')) return json({ data: [{ url: 'https://files.test/reset' }] });
      throw new Error('reset by peer');
    });
    await expect(resetDownload.map[IMAGE_GENERATE_TOOL_NAME].execute({ request: { prompt: 'x' } }, resetDownload.exec))
      .rejects.toMatchObject({ code: 'MEDIA_DOWNLOAD_FAILED', message: expect.stringContaining('reset by peer') });

    const h = await setup(async (url) => {
      if (url.endsWith('/tasks/unknown-wait')) return json({ id: 'unknown-wait', status: 'odd-status' });
      throw new Error(`unexpected ${url}`);
    });
    await expect(h.map[VIDEO_GENERATE_TOOL_NAME].execute({ action: 'wait', taskId: 'unknown-wait' }, h.exec))
      .rejects.toThrow('任务 unknown-wait 返回未知状态：odd-status');
    const abortedExec = { ...h.exec, signal: AbortSignal.abort() };
    await expect(h.map[VIDEO_GENERATE_TOOL_NAME].execute({ action: 'wait', taskId: 'aborted-task' }, abortedExec))
      .rejects.toMatchObject({ code: 'MEDIA_ABORTED' });
  });
});
