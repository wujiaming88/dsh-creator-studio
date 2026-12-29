import type { IncomingMessage, ServerResponse } from 'node:http';
import { createReadStream } from 'node:fs';
import { MAX_ARTIFACT_DOWNLOAD_BYTES, STUDIO_API_PREFIX } from '../shared/constants';
import { actionRequestSchema } from '../shared/schemas';
import { StudioError, errorMessage, type StudioEngine } from './studio';

export { STUDIO_API_PREFIX };
/** Legacy JSON action envelope (base64 attachments stay bounded by MAX_JSON_ATTACHMENT_BYTES). */
export const MAX_BODY_BYTES = 30 * 1024 * 1024;

export interface StudioHandlerOptions {
  maxBodyBytes?: number;
}

export type StudioHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function statusFor(error: unknown): number {
  if (error instanceof HttpError) return error.status;
  if (!(error instanceof StudioError)) return 500;
  if (error.code === 'NOT_FOUND') return 404;
  if (error.code === 'PAYLOAD_TOO_LARGE') return 413;
  if (error.code === 'INVALID_STATE') return 409;
  if (error.code === 'CORRUPT_STATE' || error.code === 'IO_ERROR') return 500;
  return 400;
}

function sendJson(res: ServerResponse, status: number, body: unknown, extraHeaders?: Record<string, string>): void {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Length', String(Buffer.byteLength(text, 'utf8')));
  if (extraHeaders) {
    for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value);
  }
  res.end(text);
}

function sendError(res: ServerResponse, error: unknown): void {
  const status = statusFor(error);
  const code = error instanceof HttpError || error instanceof StudioError ? error.code : 'INTERNAL_ERROR';
  if (status === 500 && !(error instanceof StudioError)) console.error('[creator-studio] request failed:', error);
  sendJson(res, status, {
    error: { code, message: status === 500 && !(error instanceof StudioError) ? '工作台内部错误，请稍后重试。' : errorMessage(error) },
  });
}

async function readJson(req: IncomingMessage, maxBytes: number): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > maxBytes) throw new HttpError(413, 'PAYLOAD_TOO_LARGE', '请求内容过大。');
    chunks.push(buffer);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) throw new HttpError(400, 'INVALID_JSON', '请求内容不能为空。');
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new HttpError(400, 'INVALID_JSON', '请求内容不是有效的 JSON。');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'INVALID_JSON', '请求内容必须是 JSON 对象。');
  }
  return parsed;
}

function subpath(pathname: string): string {
  if (pathname === STUDIO_API_PREFIX) return '/';
  if (pathname.startsWith(`${STUDIO_API_PREFIX}/`)) return pathname.slice(STUDIO_API_PREFIX.length);
  // The DSH web server may hand a prefix route its suffix only. Both forms are
  // accepted; this handler is only ever registered under the configured prefix.
  return pathname.startsWith('/') ? pathname : `/${pathname}`;
}

function methodNotAllowed(res: ServerResponse, allow: string): void {
  sendJson(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: '这个接口不支持当前请求方法。' } }, { Allow: allow });
}

export function artifactContentDisposition(mode: 'inline' | 'attachment', name: string): string {
  const ascii = name.replace(/[\\"]/g, '_').replace(/[^\x20-\x7E]/g, '_') || 'artifact';
  const encoded = encodeURIComponent(name).replace(/['()*]/g, character => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
  return `${mode}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

function sendArtifact(
  res: ServerResponse,
  info: { artifact: { name: string; kind: string; mediaType: string; bytes: number }; absolutePath: string },
  download: boolean,
): void {
  const attachment = download || info.artifact.kind === 'other';
  const contentType = attachment
    ? 'application/octet-stream'
    : info.artifact.kind === 'image'
      ? info.artifact.mediaType
      : 'text/plain; charset=utf-8';
  res.statusCode = 200;
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', String(info.artifact.bytes));
  res.setHeader('Content-Disposition', artifactContentDisposition(attachment ? 'attachment' : 'inline', info.artifact.name));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
  const stream = createReadStream(info.absolutePath);
  stream.once('error', error => {
    if (!res.headersSent) sendError(res, error);
    else res.destroy(error);
  });
  stream.pipe(res);
}

/**
 * Local same-origin API: snapshot + action + a narrow artifact preview/download
 * route. Artifact bytes come only from allow-listed files in an execution
 * session workspace. Session creation and Skill authoring live session writes
 * go through actions; Agent tools call StudioEngine directly and never use
 * this HTTP surface. There is no general file browser.
 */
export function createStudioHandler(engine: StudioEngine, options: StudioHandlerOptions = {}): StudioHandler {
  const maxBodyBytes = options.maxBodyBytes ?? MAX_BODY_BYTES;
  return async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://creator-studio.local');
      const pathname = subpath(url.pathname);
      const method = (req.method || 'GET').toUpperCase();

      if (pathname === '/snapshot') {
        if (method !== 'GET') return methodNotAllowed(res, 'GET');
        return sendJson(res, 200, await engine.snapshot());
      }

      if (pathname === '/attachment/upload') {
        if (method !== 'POST') return methodNotAllowed(res, 'POST');
        return sendJson(res, 200, await engine.saveUploadStream(req));
      }

      if (pathname === '/action') {
        if (method !== 'POST') return methodNotAllowed(res, 'POST');
        let body: unknown;
        try {
          body = await readJson(req, maxBodyBytes);
        } catch (error) {
          return sendError(res, error);
        }
        const parsed = actionRequestSchema.safeParse(body);
        if (!parsed.success) {
          throw new HttpError(400, 'INVALID_ACTION', parsed.error.issues[0]?.message ?? '动作请求格式不正确。');
        }
        const { type, payload } = parsed.data;
        return sendJson(res, 200, await engine.dispatch({ type, payload: payload ?? {} }));
      }

      if (pathname === '/artifact') {
        if (method !== 'GET') return methodNotAllowed(res, 'GET');
        const creationId = (url.searchParams.get('creationId') ?? '').trim();
        const relativePath = url.searchParams.get('path') ?? '';
        if (!creationId || !relativePath) {
          throw new HttpError(400, 'INVALID_REQUEST', '请求缺少创作 ID 或文件路径。');
        }
        const info = await engine.artifactFileInfo(creationId, relativePath);
        if (info.artifact.bytes > MAX_ARTIFACT_DOWNLOAD_BYTES) {
          throw new HttpError(413, 'PAYLOAD_TOO_LARGE', `交付文件超过 ${MAX_ARTIFACT_DOWNLOAD_BYTES / (1024 * 1024 * 1024)} GB 下载上限。`);
        }
        return sendArtifact(res, info, url.searchParams.get('download') === '1');
      }

      sendJson(res, 404, { error: { code: 'NOT_FOUND', message: '接口不存在。' } });
    } catch (error) {
      sendError(res, error);
    }
  };
}

export interface StudioWebRoute {
  kind: 'prefix';
  path: string;
  auth: 'required';
  handler: StudioHandler;
}

export function createStudioRoute(engine: StudioEngine, path = STUDIO_API_PREFIX): StudioWebRoute {
  return { kind: 'prefix', path, auth: 'required', handler: createStudioHandler(engine) };
}
