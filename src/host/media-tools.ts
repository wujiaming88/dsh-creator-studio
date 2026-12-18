import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { LlmBridge, ModelCatalog } from './llm';
import {
  AUDIO_GENERATE_TOOL_NAME,
  IMAGE_GENERATE_TOOL_NAME,
  THREE_D_GENERATE_TOOL_NAME,
  VIDEO_GENERATE_TOOL_NAME,
} from '../shared/constants';

/**
 * DSH-native media tools.
 *
 * Skills in DSH are instruction documents; tools are the supported way for the
 * model to reach an external service. These tools use the four generation
 * models that are configured in DSH's own model catalog and resolve the Ark
 * credential through DSH's credential service. No API key is asked for in a
 * chat message and no skill script reads credentials from disk.
 */

export class MediaToolError extends Error {
  readonly code: string;

  constructor(message: string, code = 'MEDIA_ERROR') {
    super(message);
    this.name = 'MediaToolError';
    this.code = code;
  }
}

export interface MediaRuntime {
  credentials?: { resolve?: (ref: string) => Promise<{ value?: string } | string | undefined> } | null;
  llm?: Pick<LlmBridge, 'catalog'> | null;
  baseUrl?: string;
  fetch?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /** DSH's workingDirectory service, when available. Falls back to exec session cwd. */
  workingDirectory?: { ensure?: (agent: any, signal?: AbortSignal) => Promise<string | undefined> } | null;
}

const ARK_BASE_URL = 'https://ark.cn-beijing.volces.com/api/v3';
const TERMINAL = new Set(['succeeded', 'failed', 'cancelled', 'expired']);
const MODEL_PATTERNS: Record<MediaKind, RegExp> = {
  image: /^doubao-seedream-5-5-\d+$/,
  video: /^doubao-seedance-2-5-flash-\d+$/,
  audio: /^doubao-seed-audio-1-5-\d+$/,
  '3d': /^doubao-seed3d-2-0-\d+$/,
};
const MODEL_LABELS: Record<MediaKind, string> = {
  image: 'Seedream 5.5 图像生成模型（doubao-seedream-5-5-*）',
  video: 'Seedance 2.5 flash 视频生成模型（doubao-seedance-2-5-flash-*）',
  audio: 'Seed-Audio 1.5 音频生成模型（doubao-seed-audio-1-5-*）',
  '3d': 'Seed3D 2.0 3D 生成模型（doubao-seed3d-2-0-*）',
};
const IMAGE_MIME: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff', gif: 'image/gif', heic: 'image/heic', heif: 'image/heif',
};
const AUDIO_MIME: Record<string, string> = { wav: 'audio/wav', mp3: 'audio/mpeg' };

type MediaKind = 'image' | 'video' | 'audio' | '3d';

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function record(value: unknown, label: string): Record<string, any> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new MediaToolError(`${label} 必须是一个对象。`, 'VALIDATION_ERROR');
  }
  return value as Record<string, any>;
}

function requireText(value: unknown, label: string): string {
  const result = text(value).trim();
  if (!result) throw new MediaToolError(`${label} 不能为空。`, 'VALIDATION_ERROR');
  return result;
}

function ensureModelOmitted(request: Record<string, any>): void {
  if ('model' in request) {
    throw new MediaToolError('不要在 request 里传 model；Creator Studio 会从 DSH 模型目录为你选择已配置的生成模型。', 'VALIDATION_ERROR');
  }
}

function requireEnum(value: unknown, allowed: string[], label: string): void {
  if (value === undefined) return;
  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new MediaToolError(`${label} 仅支持 ${allowed.join(' / ')}。`, 'VALIDATION_ERROR');
  }
}

function isNetworkUrl(value: string): boolean {
  return /^(https?:\/\/|data:|tos:\/\/|asset:\/\/|speaker:\/\/|file:\/\/)/i.test(value);
}

function taskSegment(taskId: string): string {
  const cleaned = taskId.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '').slice(0, 80);
  return cleaned || createHash('sha256').update(taskId).digest('hex').slice(0, 16);
}

function timestamp(now: number): string {
  return new Date(now).toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
}

async function resolveCwd(runtime: MediaRuntime, exec: any): Promise<string> {
  if (runtime.workingDirectory && typeof runtime.workingDirectory.ensure === 'function' && exec?.agent) {
    try {
      const cwd = await runtime.workingDirectory.ensure(exec.agent, exec.signal);
      if (typeof cwd === 'string' && cwd.trim()) return cwd;
    } catch {
      // fall through to the session header / exec cwd
    }
  }
  const candidate = exec?.agent?.session?.header?.cwd ?? exec?.agent?.session?.cwd ?? exec?.cwd;
  if (typeof candidate === 'string' && candidate.trim()) return candidate;
  throw new MediaToolError('无法确定当前会话的工作目录，不能保存生成产物。', 'MEDIA_CWD_UNAVAILABLE');
}

async function resolveKey(runtime: MediaRuntime): Promise<string> {
  let value = '';
  if (runtime.credentials && typeof runtime.credentials.resolve === 'function') {
    const hit = await runtime.credentials.resolve('ARK_API_KEY');
    value = (typeof hit === 'string' ? hit : hit?.value) ?? '';
  } else {
    value = process.env.ARK_API_KEY ?? '';
  }
  const key = value.trim();
  if (!key) {
    throw new MediaToolError('DSH 当前没有可用的 ARK_API_KEY。请先在 DSH 的「模型」设置中配置 Ark 提供商的 API Key；不要把密钥发到对话里。', 'MEDIA_AUTH_MISSING');
  }
  return key;
}

async function resolveModel(runtime: MediaRuntime, kind: MediaKind): Promise<{ provider: string; model: string }> {
  if (!runtime.llm || typeof runtime.llm.catalog !== 'function') {
    throw new MediaToolError('DSH 模型目录当前不可用，无法解析生成模型。请确认 DSH 已配置 Ark 模型。', 'MEDIA_MODEL_UNAVAILABLE');
  }
  let catalog: ModelCatalog;
  try {
    catalog = await runtime.llm.catalog();
  } catch (error) {
    throw new MediaToolError(`无法读取 DSH 模型目录：${error instanceof Error ? error.message : String(error)}`, 'MEDIA_MODEL_UNAVAILABLE');
  }
  const choices: Array<{ provider: string; model: string }> = [];
  for (const provider of catalog.providers ?? []) {
    for (const model of provider.models ?? []) {
      if (MODEL_PATTERNS[kind].test(model.id)) choices.push({ provider: provider.id, model: model.id });
    }
  }
  // Prefer the Ark provider, then the first model in DSH's configured order.
  choices.sort((a, b) => Number(b.provider === 'ark') - Number(a.provider === 'ark'));
  if (!choices.length) {
    throw new MediaToolError(`DSH 模型目录中没有找到${MODEL_LABELS[kind]}。请先在 DSH 的「模型」设置里为 Ark 配置对应模型。`, 'MEDIA_MODEL_UNAVAILABLE');
  }
  return choices[0];
}

function authHeaders(key: string): Record<string, string> {
  return { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
}

function redact(message: string, key: string): string {
  return key ? message.split(key).join('[REDACTED]') : message;
}

function errorDetail(error: any): string {
  if (!error) return '未知错误';
  if (typeof error === 'string') return error;
  if (typeof error === 'object') {
    const code = typeof error.code === 'string' ? error.code : '';
    const message = typeof error.message === 'string' ? error.message : JSON.stringify(error);
    return code ? `${code}: ${message}` : message;
  }
  return String(error);
}

async function apiRequest(
  runtime: MediaRuntime,
  key: string,
  method: 'GET' | 'POST',
  suffix: string,
  body: Record<string, unknown> | undefined,
  signal?: AbortSignal,
): Promise<any> {
  const fetchFn = runtime.fetch ?? globalThis.fetch;
  if (typeof fetchFn !== 'function') throw new MediaToolError('当前运行环境不支持网络请求。', 'MEDIA_UNAVAILABLE');
  const base = (runtime.baseUrl ?? ARK_BASE_URL).replace(/\/+$/, '');
  let response: Response;
  try {
    response = await fetchFn(`${base}${suffix}`, {
      method,
      headers: authHeaders(key),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    if ((error as any)?.name === 'AbortError') throw new MediaToolError('生成请求已中止。', 'MEDIA_ABORTED');
    throw new MediaToolError(`无法连接火山方舟 API：${redact(error instanceof Error ? error.message : String(error), key)}`, 'MEDIA_NETWORK_ERROR');
  }
  const raw = await response.text();
  let parsed: any = null;
  try { parsed = raw ? JSON.parse(raw) : {}; } catch { /* handled below */ }
  if (!response.ok) {
    const detail = parsed?.error ? errorDetail(parsed.error) : raw.slice(0, 800);
    throw new MediaToolError(`火山方舟 API 返回 HTTP ${response.status}${detail ? `：${redact(detail, key)}` : ''}`, 'MEDIA_API_ERROR');
  }
  if (parsed === null) throw new MediaToolError('火山方舟 API 返回了非 JSON 内容。', 'MEDIA_API_ERROR');
  if (parsed?.error && !parsed?.status) {
    throw new MediaToolError(`火山方舟 API 错误：${redact(errorDetail(parsed.error), key)}`, 'MEDIA_API_ERROR');
  }
  return parsed;
}

async function download(
  runtime: MediaRuntime,
  url: string,
  destination: string,
  signal?: AbortSignal,
): Promise<{ bytes: number }> {
  const fetchFn = runtime.fetch ?? globalThis.fetch;
  let response: Response;
  try {
    response = await fetchFn(url, { ...(signal ? { signal } : {}) });
  } catch (error) {
    if ((error as any)?.name === 'AbortError') throw new MediaToolError('下载产物已中止。', 'MEDIA_ABORTED');
    throw new MediaToolError(`下载生成产物失败：${error instanceof Error ? error.message : String(error)}`, 'MEDIA_DOWNLOAD_FAILED');
  }
  if (!response.ok) throw new MediaToolError(`下载生成产物失败：HTTP ${response.status}`, 'MEDIA_DOWNLOAD_FAILED');
  const buffer = Buffer.from(await response.arrayBuffer());
  if (!buffer.length) throw new MediaToolError('生成产物的下载内容为空。', 'MEDIA_DOWNLOAD_FAILED');
  await writeFile(destination, buffer);
  return { bytes: buffer.length };
}

async function localMediaUrl(filePath: string, cwd: string, kind: 'image' | 'audio'): Promise<string> {
  const resolved = path.resolve(cwd, filePath);
  let info;
  try { info = await stat(resolved); } catch { throw new MediaToolError(`本地${kind === 'image' ? '图片' : '音频'}不存在：${filePath}`, 'VALIDATION_ERROR'); }
  if (!info.isFile()) throw new MediaToolError(`本地素材不是文件：${filePath}`, 'VALIDATION_ERROR');
  const ext = path.extname(resolved).slice(1).toLowerCase();
  const mimes = kind === 'image' ? IMAGE_MIME : AUDIO_MIME;
  const mime = mimes[ext];
  if (!mime) throw new MediaToolError(`不支持的本地${kind === 'image' ? '图片' : '音频'}格式：${ext || '（无扩展名）'}`, 'VALIDATION_ERROR');
  const limit = kind === 'image' ? 30 * 1024 * 1024 : 15 * 1024 * 1024;
  if (info.size > limit) throw new MediaToolError(`本地${kind === 'image' ? '图片' : '音频'}超过 ${limit / 1024 / 1024} MB 上限。`, 'VALIDATION_ERROR');
  const bytes = await readFile(resolved);
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

async function normaliseMediaUrl(value: unknown, cwd: string, kind: 'image' | 'audio' | 'video'): Promise<string> {
  const url = requireText(value, `${kind} 素材的 url`);
  if (isNetworkUrl(url)) return url;
  if (kind === 'video') {
    throw new MediaToolError('视频素材不支持本地文件直传；请先上传并用公网 URL（或官方支持的 asset://）。', 'VALIDATION_ERROR');
  }
  return localMediaUrl(url, cwd, kind);
}

function imageExtension(item: any, contentType: string | null): string {
  const declared = text(item?.output_format).toLowerCase();
  if (declared === 'jpeg' || declared === 'jpg') return 'jpg';
  if (declared === 'png' || declared === 'webp' || declared === 'gif') return declared;
  const fromType = (contentType ?? '').split(';')[0].trim().toLowerCase();
  if (fromType === 'image/jpeg') return 'jpg';
  if (fromType === 'image/png') return 'png';
  if (fromType === 'image/webp') return 'webp';
  if (fromType === 'image/gif') return 'gif';
  return 'png';
}

async function saveImageResponse(
  runtime: MediaRuntime,
  response: any,
  outDir: string,
  signal?: AbortSignal,
): Promise<{ files: string[]; items: any[] }> {
  const data = Array.isArray(response?.data) ? response.data : [];
  if (!data.length) throw new MediaToolError('图像生成 API 未返回 data[]。', 'MEDIA_API_ERROR');
  const files: string[] = [];
  const items: any[] = [];
  for (let index = 0; index < data.length; index += 1) {
    const item = data[index];
    if (item?.error) throw new MediaToolError(`图像生成失败：${errorDetail(item.error)}`, 'MEDIA_API_ERROR');
    let bytes: Buffer;
    let contentType: string | null = null;
    if (typeof item?.b64_json === 'string') {
      bytes = Buffer.from(item.b64_json, 'base64');
    } else if (typeof item?.url === 'string') {
      const fetchFn = runtime.fetch ?? globalThis.fetch;
      let responseDownload: Response;
      try {
        responseDownload = await fetchFn(item.url, { ...(signal ? { signal } : {}) });
      } catch (error) {
        if ((error as any)?.name === 'AbortError') throw new MediaToolError('下载产物已中止。', 'MEDIA_ABORTED');
        throw new MediaToolError(`下载生成产物失败：${error instanceof Error ? error.message : String(error)}`, 'MEDIA_DOWNLOAD_FAILED');
      }
      if (!responseDownload.ok) throw new MediaToolError(`下载生成图片失败：HTTP ${responseDownload.status}`, 'MEDIA_DOWNLOAD_FAILED');
      contentType = responseDownload.headers?.get?.('content-type') ?? null;
      bytes = Buffer.from(await responseDownload.arrayBuffer());
    } else {
      throw new MediaToolError('图像生成响应缺少 url / b64_json。', 'MEDIA_API_ERROR');
    }
    if (!bytes.length) throw new MediaToolError('生成图片为空。', 'MEDIA_DOWNLOAD_FAILED');
    const ext = imageExtension(item, contentType);
    const file = path.join(outDir, `image-${String(index + 1).padStart(2, '0')}.${ext}`);
    await writeFile(file, bytes);
    files.push(file);
    const { b64_json: _b64, ...metadata } = item;
    items.push({ index: index + 1, file, bytes: bytes.length, ...metadata });
  }
  return { files, items };
}

function baseFromCwd(cwd: string, ...parts: string[]): string {
  return path.join(cwd, 'outputs', ...parts);
}

async function runImage(runtime: MediaRuntime, args: any, exec: any): Promise<any> {
  const cwd = await resolveCwd(runtime, exec);
  const request = record(args.request, 'request');
  ensureModelOmitted(request);
  const allowed = new Set(['prompt', 'image', 'size', 'output_format', 'background', 'optimize_prompt_options', 'response_format', 'watermark', 'layer_decomposition', 'layer_decomposition_options']);
  const unknown = Object.keys(request).filter(key => !allowed.has(key));
  if (unknown.length) throw new MediaToolError(`Seedream 5.5 请求不支持字段：${unknown.join(', ')}。请按 image-generation Skill 的说明构造 request。`, 'VALIDATION_ERROR');
  const layers = request.layer_decomposition === true;
  if (request.layer_decomposition !== undefined && typeof request.layer_decomposition !== 'boolean') {
    throw new MediaToolError('layer_decomposition 必须是布尔值。', 'VALIDATION_ERROR');
  }
  requireEnum(request.output_format, ['jpeg', 'png'], 'output_format');
  requireEnum(request.response_format, ['url', 'b64_json'], 'response_format');
  if (!layers) requireEnum(request.background, ['auto', 'opaque', 'transparent'], 'background');
  if (request.watermark !== undefined && typeof request.watermark !== 'boolean') throw new MediaToolError('watermark 必须是布尔值。', 'VALIDATION_ERROR');
  if (!layers) requireText(request.prompt, 'prompt');
  else if (request.prompt !== undefined) requireText(request.prompt, 'prompt');
  const rawImages = request.image === undefined ? [] : Array.isArray(request.image) ? request.image : [request.image];
  if (layers) { if (rawImages.length !== 1) throw new MediaToolError('layer_decomposition 模式需要且只需要 1 张输入图片。', 'VALIDATION_ERROR'); }
  else if (rawImages.length && (rawImages.length < 1 || rawImages.length > 10)) throw new MediaToolError('Seedream 5.5 支持 1–10 张输入图片。', 'VALIDATION_ERROR');
  if (request.output_format === 'jpeg' || (request.background === 'transparent' && request.output_format !== undefined && request.output_format !== 'png')) {
    if (request.output_format === 'jpeg' && request.background === 'transparent') throw new MediaToolError('透明背景输出必须使用 PNG。', 'VALIDATION_ERROR');
  }
  if (request.background === 'transparent' && request.output_format === undefined) request.output_format = 'png';
  const images: string[] = [];
  for (const value of rawImages) images.push(await normaliseMediaUrl(value, cwd, 'image'));
  const body: Record<string, any> = {
    model: (await resolveModel(runtime, 'image')).model,
    ...request,
    size: request.size ?? (layers ? 'auto' : '2K'),
    output_format: request.output_format ?? 'png',
    response_format: request.response_format ?? 'url',
    watermark: request.watermark ?? false,
  };
  if (!layers) body.background = request.background ?? 'auto';
  else delete body.background;
  if (request.optimize_prompt_options === undefined) body.optimize_prompt_options = { mode: 'standard' };
  if (images.length) body.image = images.length === 1 ? images[0] : images;
  else delete body.image;
  const key = await resolveKey(runtime);
  const response = await apiRequest(runtime, key, 'POST', '/images/generations', body, exec?.signal);
  const outDir = baseFromCwd(cwd, 'image', `${timestamp((runtime.now ?? Date.now)())}-${randomUUID().slice(0, 8)}`);
  await mkdir(outDir, { recursive: true });
  const { files, items } = await saveImageResponse(runtime, response, outDir, exec?.signal);
  const manifest = {
    kind: 'image',
    model: body.model,
    createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir,
    files,
    items,
    request: { ...request, ...(images.length ? { image: images.map(item => item.startsWith('data:') ? item.split(',', 1)[0] + ',[BASE64 OMITTED]' : item) } : {}) },
  };
  await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return {
    kind: 'image',
    model: body.model,
    outDir,
    files,
    message: `已生成 ${files.length} 张图片并保存到本地。请查看实际图片再用绝对路径交付；生成成功不等于画面符合需求。`,
  };
}

async function normaliseAudioContent(content: any, cwd: string): Promise<any[]> {
  if (!Array.isArray(content) || !content.length) throw new MediaToolError('content 必须是非空数组。', 'VALIDATION_ERROR');
  const result: any[] = [];
  for (const rawItem of content) {
    const item = record(rawItem, 'content 元素');
    const type = item.type;
    if (type === 'text') {
      if (!text(item.text).trim()) throw new MediaToolError('text 元素的 text 不能为空。', 'VALIDATION_ERROR');
      result.push({ ...item });
      continue;
    }
    if (!['audio_url', 'image_url', 'video_url'].includes(type)) {
      throw new MediaToolError(`音频生成 content.type 不支持：${String(type)}。`, 'VALIDATION_ERROR');
    }
    const holder = record(item[type], `${type} 素材`);
    const url = requireText(holder.url, `${type}.url`);
    if (type === 'audio_url' && (url.startsWith('speaker://') || url.startsWith('file://'))) {
      result.push({ ...item, [type]: { ...holder, url } });
      continue;
    }
    const kind = type === 'image_url' ? 'image' : type === 'video_url' ? 'video' : 'audio';
    const normalised = await normaliseMediaUrl(url, cwd, kind);
    result.push({ ...item, [type]: { ...holder, url: normalised } });
  }
  return result;
}

async function runAudio(runtime: MediaRuntime, args: any, exec: any): Promise<any> {
  const cwd = await resolveCwd(runtime, exec);
  const request = record(args.request, 'request');
  ensureModelOmitted(request);
  const allowed = new Set(['content', 'audio_config', 'dubbing_config', 'include', 'output_format', 'watermark']);
  const unknown = Object.keys(request).filter(key => !allowed.has(key));
  if (unknown.length) throw new MediaToolError(`Seed-Audio 1.5 请求不支持字段：${unknown.join(', ')}。请按 audio-generation Skill 的说明构造 request。`, 'VALIDATION_ERROR');
  requireEnum(request.output_format, ['wav', 'mp3', 'pcm', 'ogg_opus'], 'output_format');
  if (request.watermark !== undefined && typeof request.watermark !== 'boolean') throw new MediaToolError('watermark 必须是布尔值。', 'VALIDATION_ERROR');
  const content = await normaliseAudioContent(request.content, cwd);
  const model = (await resolveModel(runtime, 'audio')).model;
  const key = await resolveKey(runtime);
  const body = { model, ...request, content };
  const response = await apiRequest(runtime, key, 'POST', '/contents/generations', body, exec?.signal);
  const outDir = baseFromCwd(cwd, 'audio', `${timestamp((runtime.now ?? Date.now)())}-${randomUUID().slice(0, 8)}`);
  await mkdir(outDir, { recursive: true });
  const payload = response?.content ?? {};
  const files: string[] = [];
  const outputs: any[] = [];
  const audioFormat = text(response?.output_format) || text(request.output_format) || 'wav';
  const audioExt = audioFormat === 'ogg_opus' ? 'ogg' : audioFormat;
  for (let index = 0; index < (Array.isArray(payload.audios) ? payload.audios.length : 0); index += 1) {
    const item = payload.audios[index];
    if (!item?.url) continue;
    const file = path.join(outDir, `audio-${String(index + 1).padStart(2, '0')}.${audioExt}`);
    const { bytes } = await download(runtime, item.url, file, exec?.signal);
    files.push(file);
    outputs.push({ kind: 'audio', index: index + 1, file, bytes, ...(item.type ? { type: item.type } : {}), ...(item.description ? { description: item.description } : {}) });
  }
  for (const [group, prefix] of [['subtitles', 'subtitle'], ['subtitles_source', 'source-subtitle']] as const) {
    const items = Array.isArray(payload[group]) ? payload[group] : [];
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item?.url) continue;
      const format = text(item.format) === 'jsonl' ? 'jsonl' : 'srt';
      const file = path.join(outDir, `${prefix}-${String(index + 1).padStart(2, '0')}.${format}`);
      const { bytes } = await download(runtime, item.url, file, exec?.signal);
      files.push(file);
      outputs.push({ kind: 'subtitle', index: index + 1, file, bytes, format });
    }
  }
  if (typeof payload.video_url === 'string' && payload.video_url) {
    const file = path.join(outDir, 'video.mp4');
    const { bytes } = await download(runtime, payload.video_url, file, exec?.signal);
    files.push(file);
    outputs.push({ kind: 'video', file, bytes });
  }
  if (!files.length) throw new MediaToolError('音频生成 API 未返回可下载产物。', 'MEDIA_API_ERROR');
  const manifest = {
    kind: 'audio', model, createdAt: new Date((runtime.now ?? Date.now)()).toISOString(), outDir, files, outputs,
    outputFormat: audioFormat, meta: { id: response?.id, usage: response?.usage, request: { ...request, content: request.content } },
  };
  await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  await writeFile(path.join(outDir, 'response.json'), JSON.stringify(response, null, 2) + '\n', 'utf8');
  return {
    kind: 'audio', model, outDir, files,
    message: `已生成音频并保存 ${files.length} 个本地产物。请检查音频实际时长与内容后再交付。`,
  };
}

async function normaliseVideoContent(content: any, cwd: string): Promise<any[]> {
  if (!Array.isArray(content) || !content.length) throw new MediaToolError('视频生成 content 必须是非空数组。', 'VALIDATION_ERROR');
  const roles: Record<string, number> = {};
  const result: any[] = [];
  for (const rawItem of content) {
    const item = record(rawItem, 'content 元素');
    const type = item.type;
    if (type === 'text') {
      if (!text(item.text).trim()) throw new MediaToolError('text 元素的 text 不能为空。', 'VALIDATION_ERROR');
      result.push({ ...item });
      continue;
    }
    const typeMap: Record<string, { kind: 'image' | 'video' | 'audio'; roles: string[] }> = {
      image_url: { kind: 'image', roles: ['first_frame', 'last_frame', 'reference_image'] },
      video_url: { kind: 'video', roles: ['reference_video'] },
      audio_url: { kind: 'audio', roles: ['reference_audio'] },
    };
    const entry = typeMap[type];
    if (!entry) throw new MediaToolError(`Seedance 2.5 flash content.type 不支持：${String(type)}。`, 'VALIDATION_ERROR');
    const holder = record(item[type], `${type} 素材`);
    const url = requireText(holder.url, `${type}.url`);
    const rawRole = item.role ?? (type === 'image_url' ? 'first_frame' : type === 'video_url' ? 'reference_video' : 'reference_audio');
    if (typeof rawRole !== 'string' || !entry.roles.includes(rawRole)) {
      throw new MediaToolError(`${type}.role 仅支持 ${entry.roles.join(' / ')}。`, 'VALIDATION_ERROR');
    }
    const normalised = await normaliseMediaUrl(url, cwd, entry.kind);
    roles[rawRole] = (roles[rawRole] ?? 0) + 1;
    result.push({ ...item, role: rawRole, [type]: { ...holder, url: normalised } });
  }
  const first = roles.first_frame ?? 0;
  const last = roles.last_frame ?? 0;
  if (first > 1 || last > 1) throw new MediaToolError('首帧和尾帧各最多 1 张。', 'VALIDATION_ERROR');
  if (last && !first) throw new MediaToolError('使用 last_frame 时必须同时提供 first_frame。', 'VALIDATION_ERROR');
  if ((first || last) && Object.keys(roles).some(role => role.startsWith('reference_'))) {
    throw new MediaToolError('首帧 / 首尾帧模式不能和 reference_* 素材混用。', 'VALIDATION_ERROR');
  }
  if ((roles.reference_image ?? 0) > 10) throw new MediaToolError('Seedance 2.5 flash 最多支持 10 张参考图片。', 'VALIDATION_ERROR');
  if ((roles.reference_video ?? 0) > 5) throw new MediaToolError('Seedance 2.5 flash 最多支持 5 个参考视频。', 'VALIDATION_ERROR');
  if ((roles.reference_audio ?? 0) > 5) throw new MediaToolError('Seedance 2.5 flash 最多支持 5 段参考音频。', 'VALIDATION_ERROR');
  return result;
}

function validateVideoOptions(request: Record<string, any>, roles: Record<string, number>): void {
  const allowed = new Set(['content', 'omni_reference_task_type', 'resolution', 'ratio', 'duration', 'generate_audio', 'watermark', 'output_format', 'return_last_frame', 'callback_url', 'execution_expires_after', 'priority', 'safety_identifier', 'tools', 'service_tier']);
  const unknown = Object.keys(request).filter(key => !allowed.has(key));
  if (unknown.length) throw new MediaToolError(`Seedance 2.5 flash 请求不支持字段：${unknown.join(', ')}。`, 'VALIDATION_ERROR');
  requireEnum(request.omni_reference_task_type, ['auto', 'reference', 'edit', 'extend'], 'omni_reference_task_type');
  requireEnum(request.resolution, ['480p', '720p'], 'resolution');
  requireEnum(request.ratio, ['16:9', '4:3', '1:1', '3:4', '9:16', '21:9', 'adaptive'], 'ratio');
  requireEnum(request.output_format, ['mp4', 'mov'], 'output_format');
  requireEnum(request.service_tier, ['default'], 'service_tier');
  for (const key of ['generate_audio', 'watermark', 'return_last_frame']) {
    if (request[key] !== undefined && typeof request[key] !== 'boolean') throw new MediaToolError(`${key} 必须是布尔值。`, 'VALIDATION_ERROR');
  }
  if (request.duration !== undefined && !(request.duration === -1 || (Number.isInteger(request.duration) && request.duration >= 4 && request.duration <= 30))) {
    throw new MediaToolError('duration 必须是 -1 或 4–30 的整数。', 'VALIDATION_ERROR');
  }
  if (request.priority !== undefined && (!Number.isInteger(request.priority) || request.priority < 0 || request.priority > 9)) {
    throw new MediaToolError('priority 必须是 0–9 的整数。', 'VALIDATION_ERROR');
  }
  if (request.execution_expires_after !== undefined && (!Number.isInteger(request.execution_expires_after) || request.execution_expires_after < 3600 || request.execution_expires_after > 259200)) {
    throw new MediaToolError('execution_expires_after 必须在 3600–259200 秒之间。', 'VALIDATION_ERROR');
  }
  if (request.tools !== undefined && !(Array.isArray(request.tools) && request.tools.every((tool: any) => tool && tool.type === 'web_search' && Object.keys(tool).length === 1))) {
    throw new MediaToolError('tools 仅支持 [{"type":"web_search"}]。', 'VALIDATION_ERROR');
  }
  if (request.callback_url !== undefined && (typeof request.callback_url !== 'string' || !/^https?:\/\//i.test(request.callback_url))) {
    throw new MediaToolError('callback_url 必须是 HTTP(S) 地址。', 'VALIDATION_ERROR');
  }
  if (request.safety_identifier !== undefined && (typeof request.safety_identifier !== 'string' || request.safety_identifier.length > 64 || !/^[\x20-\x7e]+$/.test(request.safety_identifier))) {
    throw new MediaToolError('safety_identifier 必须是不超过 64 字符的可打印 ASCII 字符串。', 'VALIDATION_ERROR');
  }
  const mode = request.omni_reference_task_type;
  if ((mode === 'edit' || mode === 'extend') && !(roles.reference_video > 0)) {
    throw new MediaToolError(`${mode} 模式至少需要一个 reference_video。`, 'VALIDATION_ERROR');
  }
  if (mode === 'edit') {
    if (request.duration !== -1) throw new MediaToolError('edit 模式的 duration 必须为 -1。', 'VALIDATION_ERROR');
    if (request.ratio !== 'adaptive') throw new MediaToolError('edit 模式的 ratio 必须为 adaptive。', 'VALIDATION_ERROR');
  }
  if (mode === 'extend' && request.ratio !== 'adaptive') throw new MediaToolError('extend 模式的 ratio 必须为 adaptive。', 'VALIDATION_ERROR');
  if ((roles.first_frame || roles.last_frame) && request.ratio !== 'adaptive') {
    throw new MediaToolError('首帧 / 首尾帧模式的 ratio 必须为 adaptive。', 'VALIDATION_ERROR');
  }
}

async function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return;
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    const onAbort = () => { clearTimeout(timer); reject(new MediaToolError('等待任务时已中止。', 'MEDIA_ABORTED')); };
    if (signal?.aborted) onAbort();
    else signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function waitForTask(
  runtime: MediaRuntime,
  key: string,
  suffix: string,
  exec: any,
  waitSeconds: number,
): Promise<any> {
  const clock = runtime.now ?? Date.now;
  const sleep = runtime.sleep ?? defaultSleep;
  const deadline = clock() + Math.max(0, waitSeconds) * 1000;
  const interval = 2000;
  let last: any = null;
  while (true) {
    if (exec?.signal?.aborted) throw new MediaToolError('等待任务时已中止。', 'MEDIA_ABORTED');
    last = await apiRequest(runtime, key, 'GET', suffix, undefined, exec?.signal);
    const status = text(last?.status);
    if (TERMINAL.has(status) || status === 'queued' || status === 'running') {
      if (TERMINAL.has(status)) return last;
    } else if (status && status !== 'pending') {
      throw new MediaToolError(`任务 ${last?.id ?? ''} 返回未知状态：${status}。`, 'MEDIA_API_ERROR');
    }
    const remaining = deadline - clock();
    if (remaining <= 0) return last;
    await sleep(Math.min(interval, remaining), exec?.signal);
  }
}

async function loadTaskReceipt(outDir: string): Promise<any | null> {
  try { return JSON.parse(await readFile(path.join(outDir, 'task.json'), 'utf8')); } catch { return null; }
}

async function runVideoTask(runtime: MediaRuntime, args: any, exec: any): Promise<any> {
  const action = text(args.action) || 'create';
  if (!['create', 'wait', 'get'].includes(action)) throw new MediaToolError('action 仅支持 create / wait / get。', 'VALIDATION_ERROR');
  const cwd = await resolveCwd(runtime, exec);
  if (action === 'create') {
    const request = record(args.request, 'request');
    ensureModelOmitted(request);
    const content = await normaliseVideoContent(request.content, cwd);
    const roles: Record<string, number> = {};
    for (const item of content) {
      if (typeof item?.role === 'string') roles[item.role] = (roles[item.role] ?? 0) + 1;
    }
    // Supplying the model-required value for framing modes is friendlier than
    // rejecting an otherwise unambiguous first-frame request. Explicit values
    // are still checked strictly below.
    if (roles.first_frame || roles.last_frame) request.ratio = request.ratio ?? 'adaptive';
    if (request.omni_reference_task_type === 'edit') {
      request.ratio = request.ratio ?? 'adaptive';
      request.duration = request.duration ?? -1;
    }
    if (request.omni_reference_task_type === 'extend') request.ratio = request.ratio ?? 'adaptive';
    validateVideoOptions(request, roles);
    const { model } = await resolveModel(runtime, 'video');
    const key = await resolveKey(runtime);
    const body = { model, ...request, content };
    const response = await apiRequest(runtime, key, 'POST', '/contents/generations/tasks', body, exec?.signal);
    const taskId = text(response?.id).trim();
    if (!taskId) throw new MediaToolError('视频创建响应缺少任务 id。创建结果未知，请勿自动重复提交；可查询任务列表。', 'MEDIA_API_ERROR');
    const outDir = baseFromCwd(cwd, 'video', taskSegment(taskId));
    await mkdir(outDir, { recursive: true });
    const outputFormat = request.output_format === 'mov' ? 'mov' : 'mp4';
    await writeFile(path.join(outDir, 'task.json'), JSON.stringify({
      kind: 'video', taskId, model, outDir, outputFormat,
      createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
      request: { ...request, content: request.content },
      response,
    }, null, 2) + '\n', 'utf8');
    return {
      kind: 'video', model, taskId, status: text(response?.status) || 'queued', outDir, files: [],
      message: `视频生成任务已创建（taskId ${taskId}）。不要重复创建；用 action:"wait"（可带 waitSeconds，最多 25 秒）或 action:"get" 查询同一 taskId，成功后会自动下载。`,
    };
  }
  const taskId = requireText(args.taskId, 'taskId');
  const key = await resolveKey(runtime);
  const suffix = `/contents/generations/tasks/${encodeURIComponent(taskId)}`;
  const waitSeconds = Math.min(25, Math.max(1, Number(args.waitSeconds ?? 20) || 20));
  const task = action === 'wait'
    ? await waitForTask(runtime, key, suffix, exec, waitSeconds)
    : await apiRequest(runtime, key, 'GET', suffix, undefined, exec?.signal);
  const status = text(task?.status);
  if (!['queued', 'running', ...TERMINAL].includes(status)) throw new MediaToolError(`视频任务状态未知：${status || '（空）'}。`, 'MEDIA_API_ERROR');
  const outDir = baseFromCwd(cwd, 'video', taskSegment(taskId));
  await mkdir(outDir, { recursive: true });
  const previous = await loadTaskReceipt(outDir);
  const outputFormat = previous?.outputFormat === 'mov' ? 'mov' : 'mp4';
  const model = text(task?.model) || text(previous?.model);
  if (status !== 'succeeded') {
    return {
      kind: 'video', ...(model ? { model } : {}), taskId, status, outDir, files: [],
      message: status === 'failed' || status === 'cancelled' || status === 'expired'
        ? `视频任务未成功（${status}）：${errorDetail(task?.error)}。`
        : `视频任务仍在 ${status}；请用同一 taskId 再次调用 action:"wait" 或 "get"。本地等待超时不会取消远端任务。`,
    };
  }
  const files: string[] = [];
  const videoUrl = text(task?.content?.video_url);
  if (!videoUrl) throw new MediaToolError('视频任务成功但响应缺少 content.video_url。', 'MEDIA_API_ERROR');
  const videoFile = path.join(outDir, `video.${outputFormat}`);
  const videoInfo = await download(runtime, videoUrl, videoFile, exec?.signal);
  files.push(videoFile);
  const outputs: any[] = [{ kind: 'video', file: videoFile, bytes: videoInfo.bytes, format: outputFormat }];
  const lastFrameUrl = text(task?.content?.last_frame_url);
  if (lastFrameUrl) {
    const file = path.join(outDir, 'last-frame.jpg');
    const info = await download(runtime, lastFrameUrl, file, exec?.signal);
    files.push(file);
    outputs.push({ kind: 'last_frame', file, bytes: info.bytes });
  }
  const manifest = {
    kind: 'video', taskId, ...(model ? { model } : {}), createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
    outDir, files, outputs,
    meta: { status, usage: task?.usage, resolution: task?.resolution, ratio: task?.ratio, duration: task?.duration, generateAudio: task?.generate_audio },
  };
  await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  await writeFile(path.join(outDir, 'response.json'), JSON.stringify(task, null, 2) + '\n', 'utf8');
  return {
    kind: 'video', ...(model ? { model } : {}), taskId, status, outDir, files,
    message: `视频任务已成功并下载到本地。请检查实际文件（时长、画面、声音）后再交付，不要只依据 succeeded 状态。`,
  };
}

async function normaliseThreeDContent(content: any, cwd: string): Promise<any[]> {
  if (!Array.isArray(content) || !content.length) throw new MediaToolError('3D 生成 content 必须是非空数组。', 'VALIDATION_ERROR');
  const result: any[] = [];
  let images = 0;
  for (const rawItem of content) {
    const item = record(rawItem, 'content 元素');
    if (item.type === 'text') {
      if (!text(item.text).trim()) throw new MediaToolError('text 元素的 text 不能为空。', 'VALIDATION_ERROR');
      result.push({ ...item });
      continue;
    }
    if (item.type !== 'image_url') throw new MediaToolError('Seed3D 2.0 content 仅支持 text 与 image_url。', 'VALIDATION_ERROR');
    const holder = record(item.image_url, 'image_url 素材');
    const url = await normaliseMediaUrl(requireText(holder.url, 'image_url.url'), cwd, 'image');
    images += 1;
    result.push({ ...item, image_url: { ...holder, url } });
  }
  if (images !== 1) throw new MediaToolError('Seed3D 2.0 仅支持传入 1 张图片，不能仅用文字生成 3D。', 'VALIDATION_ERROR');
  return result;
}

async function runThreeDTask(runtime: MediaRuntime, args: any, exec: any): Promise<any> {
  const action = text(args.action) || 'create';
  if (!['create', 'wait', 'get'].includes(action)) throw new MediaToolError('action 仅支持 create / wait / get。', 'VALIDATION_ERROR');
  const cwd = await resolveCwd(runtime, exec);
  if (action === 'create') {
    const request = record(args.request, 'request');
    ensureModelOmitted(request);
    const allowed = new Set(['content', 'file_format', 'subdivision_level']);
    const unknown = Object.keys(request).filter(key => !allowed.has(key));
    if (unknown.length) throw new MediaToolError(`Seed3D 2.0 请求不支持字段：${unknown.join(', ')}。`, 'VALIDATION_ERROR');
    requireEnum(request.file_format, ['glb', 'obj', 'usd', 'usdz'], 'file_format');
    requireEnum(request.subdivision_level, ['high', 'medium', 'low'], 'subdivision_level');
    const content = await normaliseThreeDContent(request.content, cwd);
    const { model } = await resolveModel(runtime, '3d');
    const key = await resolveKey(runtime);
    const body = { model, ...request, content };
    const response = await apiRequest(runtime, key, 'POST', '/contents/generations/tasks', body, exec?.signal);
    const taskId = text(response?.id).trim();
    if (!taskId) throw new MediaToolError('3D 创建响应缺少任务 id。创建结果未知，请勿自动重复提交。', 'MEDIA_API_ERROR');
    const outDir = baseFromCwd(cwd, '3d', taskSegment(taskId));
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(outDir, 'task.json'), JSON.stringify({
      kind: '3d', taskId, model, outDir,
      createdAt: new Date((runtime.now ?? Date.now)()).toISOString(),
      request: { ...request, content: request.content }, response,
    }, null, 2) + '\n', 'utf8');
    return {
      kind: '3d', model, taskId, status: text(response?.status) || 'queued', outDir, files: [],
      message: `3D 生成任务已创建（taskId ${taskId}）。不要重复创建；用 action:"wait"（可带 waitSeconds，最多 25 秒）或 action:"get" 查询同一 taskId，成功后会自动下载 zip。`,
    };
  }
  const taskId = requireText(args.taskId, 'taskId');
  const key = await resolveKey(runtime);
  const suffix = `/contents/generations/tasks/${encodeURIComponent(taskId)}`;
  const waitSeconds = Math.min(25, Math.max(1, Number(args.waitSeconds ?? 20) || 20));
  const task = action === 'wait'
    ? await waitForTask(runtime, key, suffix, exec, waitSeconds)
    : await apiRequest(runtime, key, 'GET', suffix, undefined, exec?.signal);
  const status = text(task?.status);
  if (!['queued', 'running', ...TERMINAL].includes(status)) throw new MediaToolError(`3D 任务状态未知：${status || '（空）'}。`, 'MEDIA_API_ERROR');
  const outDir = baseFromCwd(cwd, '3d', taskSegment(taskId));
  await mkdir(outDir, { recursive: true });
  const previous = await loadTaskReceipt(outDir);
  const model = text(task?.model) || text(previous?.model);
  if (status !== 'succeeded') {
    return {
      kind: '3d', ...(model ? { model } : {}), taskId, status, outDir, files: [],
      message: status === 'failed' || status === 'cancelled' || status === 'expired'
        ? `3D 任务未成功（${status}）：${errorDetail(task?.error)}。`
        : `3D 任务仍在 ${status}；请用同一 taskId 再次调用 action:"wait" 或 "get"。本地等待超时不会取消远端任务。`,
    };
  }
  const fileUrl = text(task?.content?.file_url);
  if (!fileUrl) throw new MediaToolError('3D 任务成功但响应缺少 content.file_url。', 'MEDIA_API_ERROR');
  const file = path.join(outDir, 'model.zip');
  const info = await download(runtime, fileUrl, file, exec?.signal);
  const files = [file];
  const manifest = {
    kind: '3d', taskId, ...(model ? { model } : {}), createdAt: new Date((runtime.now ?? Date.now)()).toISOString(), outDir, files,
    outputs: [{ kind: 'model_archive', file, bytes: info.bytes, fileFormat: task?.fileformat ?? previous?.request?.file_format ?? 'glb', subdivisionLevel: task?.subdivisionlevel ?? previous?.request?.subdivision_level ?? 'medium' }],
    meta: { status, usage: task?.usage, fileformat: task?.fileformat, subdivisionlevel: task?.subdivisionlevel },
  };
  await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  await writeFile(path.join(outDir, 'response.json'), JSON.stringify(task, null, 2) + '\n', 'utf8');
  return {
    kind: '3d', ...(model ? { model } : {}), taskId, status, outDir, files,
    message: '3D 任务已成功并下载为 model.zip（里面是所选格式的模型文件）。请检查 zip 内容与面数后再交付。',
  };
}

export interface CreateMediaToolsOptions {
  runtime: MediaRuntime;
}

function makeTool(input: {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
  timeoutMs: number;
  run: (args: any, exec: any) => Promise<any>;
}): any {
  return {
    name: input.name,
    description: input.description,
    parameters: input.parameters,
    output: {
      schema: {
        type: 'object',
        properties: {
          kind: { type: 'string' },
          message: { type: 'string' },
          model: { type: 'string' },
          taskId: { type: 'string' },
          status: { type: 'string' },
          outDir: { type: 'string' },
          files: { type: 'array', items: { type: 'string' } },
        },
        required: ['kind', 'message'],
        additionalProperties: true,
      },
      render: (_args: unknown, value: any) => {
        const lines = [String(value?.message ?? '')];
        if (value?.taskId) lines.push(`taskId: ${value.taskId}`);
        if (value?.status) lines.push(`status: ${value.status}`);
        if (value?.outDir) lines.push(`outDir: ${value.outDir}`);
        if (Array.isArray(value?.files) && value.files.length) lines.push(`files:\n${value.files.map((file: string) => `- ${file}`).join('\n')}`);
        return [{ type: 'text', text: lines.filter(Boolean).join('\n') }];
      },
    },
    host: 'independent',
    timeoutMs: input.timeoutMs,
    isConcurrencySafe: () => false,
    async execute(args: unknown, exec: any): Promise<unknown> {
      const payload = record(args, '工具参数');
      try {
        return await input.run(payload, exec);
      } catch (error) {
        if (error instanceof MediaToolError) throw error;
        throw new MediaToolError(error instanceof Error ? error.message : String(error), 'MEDIA_ERROR');
      }
    },
  };
}

/**
 * Registerable tools. Image and audio are synchronous Ark calls; video and 3D
 * follow the official asynchronous create/get tasks API. The model id always
 * comes from DSH's catalog, and the API key always comes from DSH credentials.
 */
export function createMediaTools(options: CreateMediaToolsOptions): any[] {
  const { runtime } = options;
  return [
    makeTool({
      name: IMAGE_GENERATE_TOOL_NAME,
      description: '使用 DSH 中配置的 Seedream 5.5 图像生成模型（doubao-seedream-5-5）生成或编辑图片，并保存到当前会话。先加载内置 `image-generation` Skill，按它构造 request；model 由宿主从 DSH 模型目录解析，不要传。',
      timeoutMs: 600000,
      parameters: {
        type: 'object',
        properties: {
          request: { type: 'object', description: 'Seedream 5.5 请求对象（不含 model）；字段与约束见 image-generation Skill 的 references/api.md。', additionalProperties: true },
        },
        required: ['request'],
        additionalProperties: false,
      },
      run: (args, exec) => runImage(runtime, args, exec),
    }),
    makeTool({
      name: AUDIO_GENERATE_TOOL_NAME,
      description: '使用 DSH 中配置的 Seed-Audio 1.5 模型（doubao-seed-audio-1-5）生成音频、音频分轨或视频翻配，并保存到当前会话。先加载内置 `audio-generation` Skill，按它构造 request；model 由宿主解析，不要传。',
      timeoutMs: 1800000,
      parameters: {
        type: 'object',
        properties: {
          request: { type: 'object', description: 'Seed-Audio 1.5 请求对象（不含 model）；字段与约束见 audio-generation Skill 的 references/api.md。', additionalProperties: true },
        },
        required: ['request'],
        additionalProperties: false,
      },
      run: (args, exec) => runAudio(runtime, args, exec),
    }),
    makeTool({
      name: VIDEO_GENERATE_TOOL_NAME,
      description: '使用 DSH 中配置的 Seedance 2.5 flash 模型（doubao-seedance-2-5-flash）创建或查询视频生成任务，并下载到当前会话。先加载内置 `video-generation` Skill；action 为 create 时传 request（不含 model），查询时传同一 taskId。',
      timeoutMs: 120000,
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['create', 'wait', 'get'], description: 'create 创建任务；wait 等待最多 waitSeconds 秒并在成功时下载；get 查询一次状态，成功时下载。' },
          request: { type: 'object', description: 'create 必填：Seedance 2.5 flash 请求体（不含 model），content 与参数见 video-generation Skill。', additionalProperties: true },
          taskId: { type: 'string', description: 'wait / get 必填：创建任务返回的 taskId。' },
          waitSeconds: { type: 'integer', minimum: 1, maximum: 25, description: 'wait 的本地等待上限，默认 20 秒；超时不取消远端任务。' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      run: (args, exec) => runVideoTask(runtime, args, exec),
    }),
    makeTool({
      name: THREE_D_GENERATE_TOOL_NAME,
      description: '使用 DSH 中配置的 Seed3D 2.0 模型（doubao-seed3d-2-0）由一张图片生成 3D 模型 zip，并下载到当前会话。先加载内置 `3d-generation` Skill；action 为 create 时传 request（不含 model），查询时传同一 taskId。',
      timeoutMs: 120000,
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['create', 'wait', 'get'], description: 'create 创建任务；wait 等待最多 waitSeconds 秒并在成功时下载；get 查询一次状态，成功时下载。' },
          request: { type: 'object', description: 'create 必填：Seed3D 2.0 请求体（不含 model），content 中须有 1 张 image_url；字段见 3d-generation Skill。', additionalProperties: true },
          taskId: { type: 'string', description: 'wait / get 必填：创建任务返回的 taskId。' },
          waitSeconds: { type: 'integer', minimum: 1, maximum: 25, description: 'wait 的本地等待上限，默认 20 秒；超时不取消远端任务。' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      run: (args, exec) => runThreeDTask(runtime, args, exec),
    }),
  ];
}
