import { ATTACHMENT_UPLOAD_TIMEOUT_MS, STUDIO_API_PREFIX } from '../shared/constants';
import type { ActionResponse, ApiLike, StudioData, UploadedAttachment } from '../shared/types';

export class StudioApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = 'API_ERROR', status = 0) {
    super(message);
    this.name = 'StudioApiError';
    this.code = code;
    this.status = status;
  }
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ApiTimeouts {
  /** Snapshot reads are small and local; fail quickly so the retry screen appears. */
  snapshotMs?: number;
  /** Normal Studio actions are local state transitions. */
  actionMs?: number;
  /** A/B runs real DSH agents and an optional judge, so it gets a longer ceiling. */
  compareMs?: number;
  /** Large streaming attachment uploads may take several minutes. */
  uploadMs?: number;
}

const DEFAULT_TIMEOUTS: Required<ApiTimeouts> = {
  snapshotMs: 10_000,
  actionMs: 120_000,
  compareMs: 600_000,
  uploadMs: ATTACHMENT_UPLOAD_TIMEOUT_MS,
};

interface ErrorEnvelope {
  error?: { code?: unknown; message?: unknown };
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function timeoutLabel(ms: number): string {
  if (ms >= 60_000) return `${Math.round(ms / 60_000)} 分钟`;
  return `${Math.max(1, Math.round(ms / 1000))} 秒`;
}

export function createApi(
  fetcher: FetchLike = (input, init) => fetch(input, init),
  base = STUDIO_API_PREFIX,
  timeouts: ApiTimeouts = {},
): ApiLike {
  const resolvedTimeouts = { ...DEFAULT_TIMEOUTS, ...timeouts };

  async function request(path: string, init: RequestInit | undefined, timeoutMs: number, timeoutText: string): Promise<unknown> {
    const controller = typeof AbortController === 'undefined' ? null : new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelTimeout: (() => void) | undefined;
    const timeoutPromise = new Promise<never>((_resolve, reject) => {
      cancelTimeout = () => reject(new StudioApiError(timeoutText, 'TIMEOUT', 0));
    });
    // Avoid an unhandled rejection when the timeout loses the race.
    timeoutPromise.catch(() => undefined);
    timer = setTimeout(() => {
      controller?.abort();
      cancelTimeout?.();
    }, timeoutMs);

    let response: Response;
    let data: unknown;
    try {
      const requestInit = controller ? { ...(init ?? {}), signal: controller.signal } : init;
      const responsePromise = Promise.resolve().then(() => fetcher(`${base}${path}`, requestInit));
      response = await Promise.race([responsePromise, timeoutPromise]);
      // A response whose headers arrived but whose body never completes must
      // also time out; otherwise busy state would still hang after JSON parse.
      data = await Promise.race([parseJson(response), timeoutPromise]);
    } catch (error) {
      if (error instanceof StudioApiError) throw error;
      if (controller?.signal.aborted) {
        throw new StudioApiError(timeoutText, 'TIMEOUT', 0);
      }
      throw new StudioApiError('无法连接本地工作台，请确认插件已启用后重试。', 'NETWORK_ERROR');
    } finally {
      clearTimeout(timer);
    }
    if (!response.ok) {
      const error = (data && typeof data === 'object' ? (data as ErrorEnvelope).error : undefined) ?? {};
      const message = typeof error.message === 'string' ? error.message : '工作台请求失败，请稍后重试。';
      const code = typeof error.code === 'string' ? error.code : 'API_ERROR';
      throw new StudioApiError(message, code, response.status);
    }
    return data;
  }

  return {
    async snapshot(): Promise<StudioData> {
      return (await request(
        '/snapshot',
        undefined,
        resolvedTimeouts.snapshotMs,
        `读取本地工作区超时（${timeoutLabel(resolvedTimeouts.snapshotMs)}），请稍后重试。`,
      )) as StudioData;
    },
    async action(type: string, payload: Record<string, unknown> = {}): Promise<ActionResponse> {
      const timeoutMs = type === 'skill.compare' ? resolvedTimeouts.compareMs : resolvedTimeouts.actionMs;
      return (await request(
        '/action',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, payload }),
        },
        timeoutMs,
        `操作超过 ${timeoutLabel(timeoutMs)}仍未完成，可能仍在处理。请点击刷新工作区确认最新状态后再试。`,
      )) as ActionResponse;
    },
    async uploadAttachment(file: Blob, meta: { name: string; mediaType: string }): Promise<UploadedAttachment> {
      const uploaded = await request(
        '/attachment/upload',
        {
          method: 'POST',
          headers: { 'Content-Type': meta.mediaType || 'application/octet-stream' },
          body: file,
        },
        resolvedTimeouts.uploadMs,
        `上传附件超过 ${timeoutLabel(resolvedTimeouts.uploadMs)}仍未完成，请重试。`,
      ) as UploadedAttachment;
      if (!uploaded || typeof uploaded.uploadId !== 'string' || !Number.isSafeInteger(uploaded.bytes) || uploaded.bytes < 0) {
        throw new StudioApiError('上传响应无效，请重试。', 'INVALID_RESPONSE');
      }
      return uploaded;
    },
  };
}

export const defaultApi: ApiLike = createApi();
