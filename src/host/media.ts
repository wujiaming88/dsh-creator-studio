import type { MediaCapability } from '../shared/types';

/**
 * Direct REST bridge for the built-in Volcengine Ark media skills.
 *
 * Credentials stay in DSH's credential seam: the engine stores only a
 * credential reference name. The bridge resolves it on every operation and
 * never logs, returns, or persists the secret value. Initial skills call the
 * documented image, audio, video and 3D endpoints; no multimodal call is
 * routed through a DSH Agent Session.
 */

export class MediaCallError extends Error {
  readonly code: string;

  constructor(message: string, code = 'MEDIA_ERROR') {
    super(message);
    this.name = 'MediaCallError';
    this.code = code;
  }
}

export interface MediaCredentialStore {
  resolve(ref: string): Promise<{ value: string } | undefined> | { value: string } | undefined;
}

export interface MediaBridgeOptions {
  fetchImpl?: typeof fetch;
  credentials?: MediaCredentialStore;
  env?: Record<string, string | undefined>;
}

export interface MediaCall {
  capability: MediaCapability;
  provider: string;
  model: string;
  endpoint: string;
  credentialRef: string;
  prompt: string;
  imageUrl?: string;
  taskId?: string;
}

export interface MediaSubmission {
  status: 'pending' | 'succeeded' | 'failed';
  taskId?: string;
  fileUrl?: string;
  mime?: string;
  format?: string;
  width?: number;
  height?: number;
  durationMs?: number;
  usage?: Record<string, number>;
  error?: string;
}

export interface MediaDownload {
  bytes: Uint8Array;
  contentType?: string;
}

export interface MediaBridge {
  submit(call: MediaCall): Promise<MediaSubmission>;
  poll(call: MediaCall & { taskId: string }): Promise<MediaSubmission>;
  download(call: MediaCall, url: string): Promise<MediaDownload>;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function numericUsage(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw)) {
    const number = finiteNumber(value);
    if (number !== undefined) out[key] = number;
  }
  return Object.keys(out).length ? out : undefined;
}

function formatName(value: unknown, fallback: string): string {
  const raw = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return /^[a-z0-9]+$/.test(raw) ? raw : fallback;
}

export function mediaMime(capability: MediaCapability, format: string | undefined): string {
  const normalized = (format ?? '').toLowerCase();
  if (capability === 'image') return normalized === 'jpg' || normalized === 'jpeg' ? 'image/jpeg' : normalized === 'webp' ? 'image/webp' : 'image/png';
  if (capability === 'video') return normalized === 'webm' ? 'video/webm' : 'video/mp4';
  if (capability === 'audio') return normalized === 'mp3' ? 'audio/mpeg' : 'audio/wav';
  return normalized === 'glb' ? 'model/gltf-binary' : normalized === 'obj' ? 'model/obj' : 'application/zip';
}

export function mediaExtension(capability: MediaCapability, format: string | undefined): string {
  const normalized = formatName(format, '');
  if (normalized === 'jpeg') return 'jpg';
  if (normalized) return normalized;
  if (capability === 'image') return 'png';
  if (capability === 'video') return 'mp4';
  if (capability === 'audio') return 'wav';
  return 'zip';
}

function baseEndpoint(endpoint: string): string {
  const value = (endpoint ?? '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(value)) {
    throw new MediaCallError('媒体模型端点不是有效的 HTTP(S) URL。', 'MEDIA_ENDPOINT_INVALID');
  }
  return value;
}

function responseMessage(payload: any, fallback: string): string {
  const candidates = [payload?.error?.message, payload?.message, payload?.error?.code, payload?.error?.type];
  return candidates.find((item: unknown) => typeof item === 'string' && item.trim()) ?? fallback;
}

function imageSubmission(payload: any): MediaSubmission {
  const item = Array.isArray(payload?.data) ? payload.data[0] : null;
  const format = formatName(item?.output_format ?? payload?.output_format, 'png');
  let fileUrl = typeof item?.url === 'string' ? item.url : '';
  if (!fileUrl && typeof item?.b64_json === 'string' && item.b64_json) {
    fileUrl = `data:${mediaMime('image', format)};base64,${item.b64_json}`;
  }
  if (!fileUrl) throw new MediaCallError('Seedream 没有返回图像 URL 或图像数据。', 'MEDIA_OUTPUT_INVALID');
  const size = /^(\d+)x(\d+)$/i.exec(typeof item?.size === 'string' ? item.size : '');
  return {
    status: 'succeeded',
    fileUrl,
    format,
    mime: mediaMime('image', format),
    ...(size ? { width: Number(size[1]), height: Number(size[2]) } : {}),
    ...(numericUsage(payload?.usage) ? { usage: numericUsage(payload?.usage) } : {}),
  };
}

function audioSubmission(payload: any): MediaSubmission {
  const content = payload?.content ?? {};
  const audios = Array.isArray(content.audios) ? content.audios : [];
  const first = audios[0];
  const fileUrl =
    typeof first === 'string' ? first
      : typeof first?.url === 'string' ? first.url
        : typeof content.audio === 'string' ? content.audio
          : typeof content.audio?.url === 'string' ? content.audio.url
            : typeof payload?.audio === 'string' ? payload.audio
              : '';
  if (!fileUrl) throw new MediaCallError('Seed Audio 没有返回音频 URL。', 'MEDIA_OUTPUT_INVALID');
  const format = formatName(payload?.output_format, 'wav');
  const usage = numericUsage(payload?.usage);
  const durationMs = finiteNumber(payload?.usage?.duration_ms) ?? finiteNumber(payload?.usage?.final_duration_ms);
  return {
    status: 'succeeded',
    fileUrl,
    format,
    mime: mediaMime('audio', format),
    ...(durationMs !== undefined ? { durationMs } : {}),
    ...(usage ? { usage } : {}),
  };
}

export function createMediaBridge(options: MediaBridgeOptions = {}): MediaBridge {
  const fetchImpl = options.fetchImpl ?? fetch;
  const env = options.env ?? process.env;

  async function resolveCredential(ref: string): Promise<string> {
    if (!ref) throw new MediaCallError('媒体模型没有配置凭据引用。', 'MEDIA_CREDENTIAL_MISSING');
    let stored: string | undefined;
    if (options.credentials && typeof options.credentials.resolve === 'function') {
      try {
        const hit = await options.credentials.resolve(ref);
        stored = typeof hit?.value === 'string' ? hit.value.trim() : undefined;
      } catch (error) {
        // Fall through to the ambient environment; never leak the store error text.
        if (!env[ref]) throw new MediaCallError(`读取 DSH 凭据「${ref}」失败。`, 'MEDIA_CREDENTIAL_MISSING');
        stored = env[ref]?.trim();
      }
    }
    const value = stored || env[ref]?.trim();
    if (!value) throw new MediaCallError(`DSH 凭据「${ref}」未配置。`, 'MEDIA_CREDENTIAL_MISSING');
    return value;
  }

  function headers(key: string): Record<string, string> {
    return { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` };
  }

  async function requestJson(url: string, init: RequestInit): Promise<any> {
    let response: Response;
    try {
      response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(120_000) });
    } catch (error) {
      throw new MediaCallError(`火山方舟请求失败：${errorMessage(error)}`, 'MEDIA_REQUEST_FAILED');
    }
    let text = '';
    try {
      text = await response.text();
    } catch (error) {
      throw new MediaCallError(`读取火山方舟响应失败：${errorMessage(error)}`, 'MEDIA_REQUEST_FAILED');
    }
    let payload: any = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const message = responseMessage(payload, text.trim().slice(0, 300) || `HTTP ${response.status}`);
      throw new MediaCallError(`火山方舟接口返回错误（${response.status}）：${message}`, 'MEDIA_API_ERROR');
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new MediaCallError('火山方舟接口返回了无法解析的响应。', 'MEDIA_OUTPUT_INVALID');
    }
    return payload;
  }

  async function submit(call: MediaCall): Promise<MediaSubmission> {
    const base = baseEndpoint(call.endpoint);
    const key = await resolveCredential(call.credentialRef);
    const auth = headers(key);
    if (call.capability === 'image') {
      const payload = await requestJson(`${base}/images/generations`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify({
          model: call.model,
          prompt: call.prompt,
          size: '2K',
          response_format: 'url',
          output_format: 'png',
          watermark: false,
        }),
      });
      return imageSubmission(payload);
    }
    if (call.capability === 'audio') {
      const payload = await requestJson(`${base}/contents/generations`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify({
          model: call.model,
          content: [{ type: 'text', text: call.prompt }],
          output_format: 'wav',
        }),
      });
      return audioSubmission(payload);
    }
    if (call.capability === 'video') {
      const payload = await requestJson(`${base}/contents/generations/tasks`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify({
          model: call.model,
          content: [{ type: 'text', text: call.prompt }],
          resolution: '720p',
          ratio: '16:9',
          duration: 5,
          watermark: false,
        }),
      });
      if (typeof payload.id !== 'string' || !payload.id) {
        throw new MediaCallError('Seedance 没有返回视频任务 ID。', 'MEDIA_OUTPUT_INVALID');
      }
      return { status: 'pending', taskId: payload.id, format: 'mp4', mime: 'video/mp4' };
    }
    if (call.capability === '3d') {
      if (!call.imageUrl) throw new MediaCallError('3D 生成需要一张参考图的公网 URL。', 'VALIDATION_ERROR');
      const payload = await requestJson(`${base}/contents/generations/tasks`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify({
          model: call.model,
          content: [
            { type: 'text', text: '--subdivisionlevel medium --fileformat obj' },
            { type: 'image_url', image_url: { url: call.imageUrl } },
          ],
        }),
      });
      if (typeof payload.id !== 'string' || !payload.id) {
        throw new MediaCallError('Seed3D 没有返回 3D 任务 ID。', 'MEDIA_OUTPUT_INVALID');
      }
      return { status: 'pending', taskId: payload.id, format: 'zip', mime: 'application/zip' };
    }
    throw new MediaCallError(`不支持的媒体能力：${String(call.capability)}`, 'VALIDATION_ERROR');
  }

  async function poll(call: MediaCall & { taskId: string }): Promise<MediaSubmission> {
    if (!call.taskId) throw new MediaCallError('缺少媒体任务 ID。', 'VALIDATION_ERROR');
    const base = baseEndpoint(call.endpoint);
    const key = await resolveCredential(call.credentialRef);
    const payload = await requestJson(`${base}/contents/generations/tasks/${encodeURIComponent(call.taskId)}`, {
      method: 'GET',
      headers: headers(key),
    });
    const status = typeof payload.status === 'string' ? payload.status.toLowerCase() : '';
    if (status === 'queued' || status === 'running' || status === 'pending') {
      return { status: 'pending', taskId: call.taskId };
    }
    if (status === 'failed' || status === 'cancelled' || status === 'expired') {
      const rawError = payload.error;
      const message = typeof rawError === 'string' ? rawError
        : responseMessage(payload, typeof rawError?.message === 'string' ? rawError.message : '');
      return {
        status: 'failed',
        taskId: call.taskId,
        error: message || `媒体任务状态：${status}`,
      };
    }
    if (status !== 'succeeded') {
      throw new MediaCallError(`未知的媒体任务状态：${status || '空'}。`, 'MEDIA_OUTPUT_INVALID');
    }
    const usage = numericUsage(payload.usage);
    if (call.capability === 'video') {
      const fileUrl = typeof payload.content?.video_url === 'string' ? payload.content.video_url : '';
      if (!fileUrl) throw new MediaCallError('视频任务成功，但没有返回视频下载地址。', 'MEDIA_OUTPUT_INVALID');
      const format = formatName(payload.output_format, 'mp4');
      const seconds = finiteNumber(payload.duration);
      return {
        status: 'succeeded',
        taskId: call.taskId,
        fileUrl,
        format,
        mime: mediaMime('video', format),
        ...(seconds !== undefined ? { durationMs: Math.round(seconds * 1000) } : {}),
        ...(usage ? { usage } : {}),
      };
    }
    if (call.capability === '3d') {
      const fileUrl = typeof payload.content?.file_url === 'string' ? payload.content.file_url : '';
      if (!fileUrl) throw new MediaCallError('3D 任务成功，但没有返回文件下载地址。', 'MEDIA_OUTPUT_INVALID');
      return {
        status: 'succeeded',
        taskId: call.taskId,
        fileUrl,
        format: 'zip',
        mime: 'application/zip',
        ...(usage ? { usage } : {}),
      };
    }
    throw new MediaCallError('只有视频与 3D 任务需要轮询。', 'MEDIA_INVALID_TASK');
  }

  async function download(call: MediaCall, url: string): Promise<MediaDownload> {
    if (url.startsWith('data:')) {
      const match = /^data:([^;]*)?(;base64)?,(.*)$/s.exec(url);
      if (!match) throw new MediaCallError('图像数据地址无效。', 'MEDIA_OUTPUT_INVALID');
      let bytes: Uint8Array;
      try {
        bytes = match[2]
          ? new Uint8Array(Buffer.from(match[3], 'base64'))
          : new Uint8Array(Buffer.from(decodeURIComponent(match[3]), 'utf8'));
      } catch {
        throw new MediaCallError('图像数据无法解码。', 'MEDIA_OUTPUT_INVALID');
      }
      if (!bytes.byteLength) throw new MediaCallError('下载到的图像为空。', 'MEDIA_DOWNLOAD_FAILED');
      return { bytes, ...(match[1] ? { contentType: match[1] } : {}) };
    }
    let response: Response;
    try {
      response = await fetchImpl(url, { signal: AbortSignal.timeout(300_000) });
    } catch (error) {
      throw new MediaCallError(`下载生成结果失败：${errorMessage(error)}`, 'MEDIA_DOWNLOAD_FAILED');
    }
    if (!response.ok) throw new MediaCallError(`下载生成结果失败（HTTP ${response.status}）。`, 'MEDIA_DOWNLOAD_FAILED');
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      throw new MediaCallError(`下载生成结果失败：${errorMessage(error)}`, 'MEDIA_DOWNLOAD_FAILED');
    }
    if (!bytes.byteLength) throw new MediaCallError('下载到的生成结果为空。', 'MEDIA_DOWNLOAD_FAILED');
    return { bytes, ...(response.headers.get('content-type') ? { contentType: response.headers.get('content-type')! } : {}) };
  }

  return { submit, poll, download };
}
