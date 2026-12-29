import { REMOTE_LOCAL_API } from '../../shared/remote';
import { ATTACHMENT_UPLOAD_TIMEOUT_MS } from '../../shared/constants';
import type { RuntimeCatalog, RuntimeInfo, UploadedAttachment } from '../../shared/types';
import type { RemoteCommand, RemoteHostConfig, RemoteHostsView, RemoteSshConfigView, RemoteInteraction, RemoteReceipt, RemoteRuntimeResponse, RemoteRuntimeSnapshot, RemoteView, RemoteEventFrame, LocalModelSource, RemoteModelConfigView, RemotePrepareProgress } from '../../shared/remote';

export type RemoteEvent = RemoteEventFrame;
export interface RemoteApi {
  status(): Promise<RemoteView>;
  saveHost(host: RemoteHostConfig, token?: string): Promise<RemoteView>;
  hosts(): Promise<RemoteHostsView>;
  sshConfig(): Promise<RemoteSshConfigView>;
  activateHost(id: string): Promise<RemoteView>;
  removeHost(id: string): Promise<RemoteView>;
  connect(): Promise<RemoteView>; disconnect(): Promise<RemoteView>;
  prepare(): Promise<unknown>; start(): Promise<unknown>; upgrade(ignoreUnknown?: boolean): Promise<unknown>;
  prepareProgress?(): Promise<RemotePrepareProgress>;
  deploy(roleId: string): Promise<unknown>;
  deploySources(): Promise<Array<{id:string;name:string;revision:number}>>;
  snapshot(conversationId?: string): Promise<RemoteRuntimeSnapshot>;
  action(command: RemoteCommand): Promise<RemoteRuntimeResponse>;
  operation(operationId: string): Promise<RemoteReceipt>;
  sessionState(sessionId: string): Promise<any>;
  readSession(sessionId: string, before?: number, limit?: number): Promise<any>;
  updateQueue(sessionId: string, itemId: string, action: { kind: 'steer' | 'remove' }): Promise<{ accepted: true }>;
  follow(sessionId: string, frame: (value: any) => void, error: (error: Error) => void, recover?: () => void): () => void;
  events(event: (value: RemoteEvent) => void, error: (error: Error) => void, recover?: () => void): () => void;
  answer(eventId: string, outcome: unknown, decisionId: string): Promise<unknown>;
  uploadAttachment?(file: Blob, meta: { name: string; mediaType: string }): Promise<UploadedAttachment>;
  artifactUrl(creationId: string, path: string, revision?: string, download?: boolean): string;
  artifactText(url: string): Promise<string>;
  modelSources(): Promise<LocalModelSource[]>;
  modelConfig(): Promise<RemoteModelConfigView>;
  syncModel(providerId: string, includeCredential?: boolean): Promise<RemoteModelConfigView>;
  setDefaultModel(provider: string, model: string): Promise<RemoteModelConfigView>;
  runtimes?(): Promise<RuntimeCatalog>;
  prepareRuntime?(runtime: string): Promise<RuntimeInfo>;
}
export class RemoteApiError extends Error {
  constructor(message: string, public code = 'REMOTE_ERROR', public status = 0) { super(message); }
}
/** A transient SSE drop is retried silently for this long before the page reports it. */
export const STREAM_GRACE_MS = 3000;
export function createRemoteApi(fetcher: typeof fetch = (input, init) => fetch(input, init), eventSource: any = typeof EventSource === 'undefined' ? null : EventSource, timeoutMs = 30000): RemoteApi {
  async function request(path: string, body?: unknown, text = false, timeoutOverride?: number): Promise<any> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const effectiveTimeout = Math.max(timeoutMs, timeoutOverride ?? timeoutMs);
    const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new RemoteApiError('远端响应超时，结果可能仍在处理中；请核对原操作，不要重复发送。', 'TIMEOUT')); }, effectiveTimeout); });
    try {
      const response = await Promise.race([fetcher(`${REMOTE_LOCAL_API}${path}`, { signal: controller.signal, ...(body === undefined ? {} : {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)}) }), timeout]);
      const value = await Promise.race([text ? response.text() : response.json(), timeout]);
      if (!response.ok) throw new RemoteApiError(value?.error?.message || '远端请求失败，请重新读取状态。', value?.error?.code || 'REMOTE_ERROR', response.status);
      return value;
    } catch (error) {
      if (error instanceof RemoteApiError) throw error;
      throw new RemoteApiError('无法读取远端响应；操作结果可能未知，请核对原操作或重新连接。', 'NETWORK_ERROR');
    } finally { clearTimeout(timer!); }
  }
  async function upload(path: string, file: Blob, timeoutMs: number): Promise<any> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new RemoteApiError('上传附件超时，请检查网络后重试。', 'TIMEOUT')); }, timeoutMs); });
    try {
      const response = await Promise.race([fetcher(`${REMOTE_LOCAL_API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file, signal: controller.signal }), timeout]);
      const value = await Promise.race([response.json(), timeout]);
      if (!response.ok) throw new RemoteApiError(value?.error?.message || '上传附件失败，请重试。', value?.error?.code || 'REMOTE_ERROR', response.status);
      return value;
    } catch (error) {
      if (error instanceof RemoteApiError) throw error;
      throw new RemoteApiError('无法完成附件上传；请检查网络或重新连接后重试。', 'NETWORK_ERROR');
    } finally { clearTimeout(timer!); }
  }
  function stream(path: string, receive: (value: any) => void, fail: (error: Error) => void, recover?: () => void) {
    if (!eventSource) { fail(new RemoteApiError('当前环境不支持远端实时观察，请重新读取。')); return () => {}; }
    let down = false;
    let reported = false;
    let stopped = false;
    let grace: ReturnType<typeof setTimeout> | undefined;
    const clearGrace = () => { if (grace !== undefined) { clearTimeout(grace); grace = undefined; } };
    const source = new eventSource(`${REMOTE_LOCAL_API}${path}`);
    const recovered = () => {
      if (stopped || !down) return;
      down = false;
      clearGrace();
      if (reported) { reported = false; recover?.(); }
    };
    source.onopen = recovered;
    source.onmessage = (event: any) => {
      if (stopped) return;
      recovered();
      try { receive(JSON.parse(event.data)); } catch { fail(new RemoteApiError('远端事件格式错误，请重新连接。')); }
    };
    source.onerror = () => {
      if (stopped || down) return;
      down = true;
      grace = setTimeout(() => {
        grace = undefined;
        if (!down) return;
        reported = true;
        fail(new RemoteApiError('实时观察已断开，远端任务不因此停止；重新连接后读取新快照。'));
      }, STREAM_GRACE_MS);
    };
    return () => { stopped = true; down = false; clearGrace(); source.close(); };
  }
  return {
    status: () => request('/status'), saveHost: (host, token) => request('/host', {host, ...(token ? {token} : {})}),
    hosts: () => request('/hosts'), sshConfig: () => request('/ssh-config'),
    activateHost: id => request('/host/activate', {id}), removeHost: id => request('/host/remove', {id}),
    connect: () => request('/connect', {}, false, 60000), disconnect: () => request('/disconnect', {}),
    prepare: () => request('/prepare', {confirmed:true}, false, 900000), prepareProgress: () => request('/prepare/progress'), start: () => request('/start', {confirmed:true}, false, 180000), upgrade: (ignoreUnknown = false) => request('/upgrade', {confirmed:true,...(ignoreUnknown?{ignoreUnknown:true}:{})}, false, 600000),
    deploy: roleId => request('/deploy', {roleId}, false, 180000), deploySources: () => request('/deploy/sources'), snapshot: conversationId => request('/snapshot' + (conversationId ? `?conversationId=${encodeURIComponent(conversationId)}` : '')),
    action: command => request('/action', command), operation: operationId => request(`/operation?operationId=${encodeURIComponent(operationId)}`),
    sessionState: sessionId => request(`/session/state?sessionId=${encodeURIComponent(sessionId)}`),
    readSession: (sessionId, before, limit = 100) => request(`/session/read?sessionId=${encodeURIComponent(sessionId)}&maxMessages=${limit}${before === undefined ? '' : `&beforeSeq=${before}`}`),
    updateQueue: (sessionId, itemId, action) => request('/session/queue', { sessionId, itemId, action }),
    follow: (sessionId, frame, error, recover) => stream(`/session/follow?sessionId=${encodeURIComponent(sessionId)}`, frame, error, recover), events: (event, error, recover) => stream('/events', event, error, recover),
    answer: (eventId, outcome, decisionId) => request('/answer', {eventId,outcome,decisionId}),
    uploadAttachment: (file, meta) => upload('/attachment/upload?' + new URLSearchParams({ name: meta.name, mediaType: meta.mediaType || 'application/octet-stream' }), file, ATTACHMENT_UPLOAD_TIMEOUT_MS),
    artifactUrl: (creationId, path, revision, download) => `${REMOTE_LOCAL_API}/artifact?${new URLSearchParams({creationId,path,...(revision ? {revision} : {}),...(download ? {download:'1'} : {})})}`,
    artifactText: url => { if (!url.startsWith(REMOTE_LOCAL_API + '/artifact?')) throw new RemoteApiError('不能读取非远端交付地址'); return request(url.slice(REMOTE_LOCAL_API.length), undefined, true); },
    modelSources: () => request('/model-sources'),
    modelConfig: () => request('/model-config'),
    syncModel: (providerId, includeCredential = true) => request('/model-sync', { providerId, includeCredential, confirmed: true }, false, 120000),
    setDefaultModel: (provider, model) => request('/model-default', { provider, model, confirmed: true }, false, 60000),
    runtimes: () => request('/runtimes'),
    prepareRuntime: runtime => request('/runtime/prepare', { runtime, confirmed: true }, false, 300000),
  };
}
export const defaultRemoteApi = createRemoteApi();
