import type { IncomingMessage, ServerResponse } from 'node:http';
import { STUDIO_API_PREFIX } from '../shared/constants';
import { StudioError, errorMessage, type StudioEngine } from './studio';

export { STUDIO_API_PREFIX };
const MAX_BODY_BYTES = 1024 * 1024;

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
  if (error.code === 'INVALID_STATE' || error.code === 'REVIEW_BLOCKED' || error.code === 'REVIEW_REQUIRED') return 409;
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

function sendText(res: ServerResponse, status: number, text: string, headers: Record<string, string>): void {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Length', String(Buffer.byteLength(text, 'utf8')));
  for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
  res.end(text);
}

function sendBytes(res: ServerResponse, status: number, bytes: Uint8Array, headers: Record<string, string>): void {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Length', String(bytes.byteLength));
  for (const [name, value] of Object.entries(headers)) res.setHeader(name, value);
  res.end(bytes);
}

function sendError(res: ServerResponse, error: unknown): void {
  const status = statusFor(error);
  const code = error instanceof HttpError || error instanceof StudioError ? error.code : 'INTERNAL_ERROR';
  if (status === 500 && !(error instanceof StudioError)) console.error('[creator-studio] request failed:', error);
  sendJson(res, status, {
    error: { code, message: status === 500 && !(error instanceof StudioError) ? '工作台内部错误，请稍后重试。' : errorMessage(error) },
  });
}

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'PAYLOAD_TOO_LARGE', '请求内容过大。');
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
  return parsed as Record<string, unknown>;
}

function subpath(pathname: string): string {
  if (pathname === STUDIO_API_PREFIX) return '/';
  if (pathname.startsWith(`${STUDIO_API_PREFIX}/`)) return pathname.slice(STUDIO_API_PREFIX.length);
  // The DSH web server may hand a prefix route its suffix only. Both forms are
  // accepted; this handler is only ever registered under STUDIO_API_PREFIX.
  return pathname.startsWith('/') ? pathname : `/${pathname}`;
}

function methodNotAllowed(res: ServerResponse, allow: string): void {
  sendJson(
    res,
    405,
    { error: { code: 'METHOD_NOT_ALLOWED', message: '这个接口不支持当前请求方法。' } },
    { Allow: allow },
  );
}

export function createStudioHandler(engine: StudioEngine): StudioHandler {
  return async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://creator-studio.local');
      const pathname = subpath(url.pathname);
      const method = (req.method || 'GET').toUpperCase();

      if (pathname === '/snapshot') {
        if (method !== 'GET') return methodNotAllowed(res, 'GET');
        const snapshot = await engine.snapshot();
        return sendJson(res, 200, snapshot);
      }

      if (pathname === '/action') {
        if (method !== 'POST') return methodNotAllowed(res, 'POST');
        let body: Record<string, unknown>;
        try {
          body = await readJson(req);
        } catch (error) {
          return sendError(res, error);
        }
        const type = typeof body.type === 'string' ? body.type.trim() : '';
        if (!type) throw new HttpError(400, 'INVALID_ACTION', '缺少操作类型。');
        const payload =
          body.payload && typeof body.payload === 'object' && !Array.isArray(body.payload)
            ? (body.payload as Record<string, unknown>)
            : {};
        const response = await engine.dispatch({ type, payload });
        return sendJson(res, 200, response);
      }

      const exportFileMatch = /^\/export\/([^/]+)\/files\/([^/]+)$/.exec(pathname);
      if (exportFileMatch) {
        if (method !== 'GET') return methodNotAllowed(res, 'GET');
        const exportId = decodeURIComponent(exportFileMatch[1]);
        const fileKey = decodeURIComponent(exportFileMatch[2]);
        const { file, text } = await engine.readExportFile(exportId, fileKey);
        return sendText(res, 200, text, {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': `attachment; filename="${file.fileName}"`,
        });
      }

      const exportMediaMatch = /^\/export\/([^/]+)\/media\/([^/]+)$/.exec(pathname);
      if (exportMediaMatch) {
        if (method !== 'GET') return methodNotAllowed(res, 'GET');
        const exportId = decodeURIComponent(exportMediaMatch[1]);
        const mediaKey = decodeURIComponent(exportMediaMatch[2]);
        const { file, bytes } = await engine.readExportMedia(exportId, mediaKey);
        return sendBytes(res, 200, bytes, {
          'Content-Type': file.mime || 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${file.fileName}"`,
        });
      }

      const exportPackageMatch = /^\/export\/([^/]+)\/package\.zip$/.exec(pathname);
      if (exportPackageMatch) {
        if (method !== 'GET') return methodNotAllowed(res, 'GET');
        const exportId = decodeURIComponent(exportPackageMatch[1]);
        const { record, bytes } = await engine.readExportArchive(exportId);
        return sendBytes(res, 200, bytes, {
          'Content-Type': 'application/zip',
          'Content-Disposition': `attachment; filename="${record.id}-publish-pack.zip"`,
        });
      }

      const exportMatch = /^\/export\/([^/]+)$/.exec(pathname);
      if (exportMatch) {
        if (method !== 'GET') return methodNotAllowed(res, 'GET');
        const exportId = decodeURIComponent(exportMatch[1]);
        const { record, text } = await engine.readExport(exportId);
        return sendText(res, 200, text, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="${record.fileName}"`,
        });
      }

      const mediaMatch = /^\/media\/([^/]+)$/.exec(pathname);
      if (mediaMatch) {
        if (method !== 'GET') return methodNotAllowed(res, 'GET');
        const mediaId = decodeURIComponent(mediaMatch[1]);
        const { record, bytes, contentType } = await engine.readMedia(mediaId);
        const inline = record.capability !== '3d';
        return sendBytes(res, 200, bytes, {
          'Content-Type': contentType,
          'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${record.fileName ?? 'media'}"`,
        });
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
  return {
    kind: 'prefix',
    path,
    auth: 'required',
    handler: createStudioHandler(engine),
  };
}
