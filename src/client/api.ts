import { STUDIO_API_PREFIX } from '../shared/constants';
import type { ActionResponse, ApiLike, StudioData } from '../shared/types';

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

export function createApi(fetcher: FetchLike = (input, init) => fetch(input, init), base = STUDIO_API_PREFIX): ApiLike {
  async function request(path: string, init?: RequestInit): Promise<unknown> {
    let response: Response;
    try {
      response = await fetcher(`${base}${path}`, init);
    } catch {
      throw new StudioApiError('无法连接本地工作台，请确认插件已启用后重试。', 'NETWORK_ERROR');
    }
    const data = await parseJson(response);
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
      return (await request('/snapshot')) as StudioData;
    },
    async action(type: string, payload: Record<string, unknown> = {}): Promise<ActionResponse> {
      return (await request('/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, payload }),
      })) as ActionResponse;
    },
    exportUrl(exportId: string, fileKey?: string): string {
      const basePath = `${base}/export/${encodeURIComponent(exportId)}`;
      return fileKey ? `${basePath}/files/${encodeURIComponent(fileKey)}` : basePath;
    },
    exportMediaUrl(exportId: string, mediaKey: string): string {
      return `${base}/export/${encodeURIComponent(exportId)}/media/${encodeURIComponent(mediaKey)}`;
    },
    exportPackageUrl(exportId: string): string {
      return `${base}/export/${encodeURIComponent(exportId)}/package.zip`;
    },
    mediaUrl(mediaId: string): string {
      return `${base}/media/${encodeURIComponent(mediaId)}`;
    },
  };
}

export const defaultApi: ApiLike = createApi();
