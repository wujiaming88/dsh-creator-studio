import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import WebSocket from 'ws';
import { REMOTE_PROTOCOL_VERSION, REMOTE_RUNTIME_VERSION, REMOTE_RUNTIME_API, remoteFailure } from '../../shared/remote';
import { ATTACHMENT_UPLOAD_TIMEOUT_MS, MAX_ARTIFACT_DOWNLOAD_BYTES } from '../../shared/constants';
import type { RemoteCapabilities, RemoteCommand, RemoteDeploymentPackage, RemoteDeploymentInfo, RemoteDeploymentResult, RemoteInteraction, RemoteEventFrame, RemoteReceipt, RemoteRuntimeResponse, RemoteRuntimeSnapshot } from '../../shared/remote';

// The follow opening snapshot must stay bounded: a long session's full history
// can exceed the local transport / SSE frame budget. Older history is loaded
// through paginated `session/events` (readSession) instead.
export const REMOTE_FOLLOW_MAX_MESSAGES = 15;
export const REMOTE_FOLLOW_TURN_WINDOW = { minMessages: 5, minTurns: 1 } as const;
// Transport ceiling for one mux message. Stream queues and the browser SSE
// writer keep their own smaller bounds; a single huge follow snapshot must not
// terminate the whole mux.
export const DEFAULT_MAX_MESSAGE_BYTES = 16 * 1024 * 1024;

export interface NativeFollowFrame { type: string; [key: string]: unknown; }
export type RemoteEvent = RemoteEventFrame;
export type RemoteAnswerOutcome = {kind:'next'} | {kind:'result'; value?:unknown} | {kind:'rejected'; error:{name:string; message:string; code?:string}};
export interface RemoteDshClientOptions {
  url: string; token: () => Promise<string>; expectedDeploymentId?: string; expectedHostHash?: string; localDeploymentId?: string;
  timeoutMs?: number; maxResponseBytes?: number; maxMessageBytes?: number; maxQueueMessages?: number; maxQueueBytes?: number;
  fetch?: typeof fetch; socketFactory?: (url: string, options: WebSocket.ClientOptions) => WebSocket; onInvalidate?: (error: Error) => void;
}
export class RemoteClientError extends Error {
  constructor(readonly code: string) { super(({AUTH_REQUIRED:'远端需要重新授权', INCOMPATIBLE:'远端版本不兼容', HOST_IDENTITY:'远端主机身份不匹配', CLOSED:'远端客户端已关闭', DISCONNECTED:'远端连接已断开', TIMEOUT:'远端请求超时，写操作结果可能未知', LIMIT:'远端传输超过限额', INVALID_URL:'远端地址不安全', INVALID_RESPONSE:'远端返回无效数据', EXPIRED_EVENT:'问题已过期，请刷新', UNKNOWN:'远端写操作结果未知，请查询原操作', QUEUE_ITEM_NOT_FOUND:'这条待发送消息已被处理或移除，请刷新队列。', STEER_UNAVAILABLE:'当前轮次已结束，无法立即追加；消息仍在待发送队列。'} as Record<string,string>)[code] ?? '远端操作失败'); this.name = 'RemoteClientError'; }
}
export function validateRemoteUrl(value: string): URL {
  let url: URL; try { url = new URL(value); } catch { throw new RemoteClientError('INVALID_URL'); }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) || url.username || url.password || url.search || url.hash || (url.pathname !== '/' && url.pathname !== '')) throw new RemoteClientError('INVALID_URL');
  return url;
}

class Inbox<T> implements AsyncIterableIterator<T> {
  private values: Array<{value:T; bytes:number}> = []; private bytes = 0; private done = false; private failure?: Error;
  private wake?: () => void;
  constructor(private maxMessages: number, private maxBytes: number) {}
  push(value:T): boolean {
    if (this.done) return false; const bytes = Buffer.byteLength(JSON.stringify(value));
    if (this.values.length >= this.maxMessages || this.bytes + bytes > this.maxBytes) { this.end(new RemoteClientError('LIMIT')); return false; }
    this.values.push({value,bytes}); this.bytes += bytes; this.wake?.();return true;
  }
  end(error?: Error): void { if(this.done)return;this.done = true; this.failure = error; if(error) { this.values=[]; this.bytes=0; } this.wake?.(); }
  async next(): Promise<IteratorResult<T>> {
    while (!this.values.length && !this.done) await new Promise<void>(resolve => { this.wake = resolve; });
    this.wake = undefined; if (this.failure) throw this.failure;
    const entry = this.values.shift(); if (!entry) return {done:true,value:undefined}; this.bytes -= entry.bytes; return {done:false,value:entry.value};
  }
  [Symbol.asyncIterator](): AsyncIterableIterator<T> { return this; }
}
interface Stream { inbox: Inbox<unknown>; consume?: (value:unknown) => void; }

/** Host-only transport. Cookies and credentials never leave this object. No writes are retried. */
export class RemoteDshClient {
  private readonly base: URL; private readonly fetcher: typeof fetch; private readonly timeout: number;
  private cookie = ''; private socket?: WebSocket; private closed = false; private epoch = 0;
  private connecting?: Promise<RemoteCapabilities>; private capabilities?: RemoteCapabilities; private identity?: {deploymentId:string; hostHash:string};
  private streams = new Map<string,Stream>(); private listeners = new Set<Inbox<RemoteEvent>>();
  private pending = new Map<string,RemoteInteraction>(); private pendingBytes=0;private clientId?: string; private eventsId?: string; private bootId?:string;
  private requests = new Set<AbortController>(); private connectionAbort?: AbortController;
  private studioInteractionAbort?: AbortController; private studioInteractionPump?: Promise<void>; private studioPending = new Map<string, RemoteInteraction>();
  private readyResolve?: () => void; private readyReject?: (error:Error) => void;
  constructor(private readonly options: RemoteDshClientOptions) {
    this.base = validateRemoteUrl(options.url); this.fetcher = options.fetch ?? globalThis.fetch; this.timeout = options.timeoutMs ?? 15000;
    for(const value of [this.timeout,options.maxResponseBytes ?? 32*1024*1024,options.maxMessageBytes ?? DEFAULT_MAX_MESSAGE_BYTES,options.maxQueueMessages ?? 256,options.maxQueueBytes ?? 8*1024*1024]) if(!Number.isSafeInteger(value) || value<1) throw new RemoteClientError('LIMIT');
  }
  get generation(): number { return this.epoch; }
  async freshCapabilities():Promise<RemoteCapabilities> {
    this.requireConnection();const value=await this.json<RemoteCapabilities>(`${REMOTE_RUNTIME_API}/capabilities`);this.checkCapabilities(value);
    if(this.bootId && value.bootId!==this.bootId)this.invalidate(new RemoteClientError('DISCONNECTED'));else{this.capabilities=value;this.bootId=value.bootId;}
    return structuredClone(value);
  }
  connect(): Promise<RemoteCapabilities> {
    if(this.closed) return Promise.reject(new RemoteClientError('CLOSED'));
    if(this.capabilities && this.socket?.readyState===WebSocket.OPEN) return Promise.resolve(structuredClone(this.capabilities));
    if(this.connecting) return this.connecting;
    const attempt = this.establish(); this.connecting = attempt;
    void attempt.finally(() => { if(this.connecting===attempt) this.connecting=undefined; }).catch(()=>{}); return attempt;
  }
  private async establish(): Promise<RemoteCapabilities> {
    const epoch = ++this.epoch; const lifetime = new AbortController(); this.connectionAbort=lifetime;
    try {
      const token = await this.boundedToken(lifetime.signal); this.assertEpoch(epoch);
      const login = new URL('/connect',this.base); login.searchParams.set('token',token); login.searchParams.set('interactions','answer');
      const response = await this.request(login,{method:'GET'},false); this.assertEpoch(epoch);
      await this.cancelBody(response);
      if(response.status!==302) throw new RemoteClientError(response.status===401||response.status===403?'AUTH_REQUIRED':'INVALID_RESPONSE');
      const location=response.headers.get('location'); if(location && new URL(location,this.base).origin!==this.base.origin) throw new RemoteClientError('INVALID_URL');
      this.cookie=response.headers.getSetCookie().map(value=>value.split(';',1)[0]).join('; ');
      if(!this.cookie || /[\r\n]/.test(this.cookie)) throw new RemoteClientError('AUTH_REQUIRED');
      const url=new URL('/api/remote.mux',this.base); url.protocol=this.base.protocol==='https:'?'wss:':'ws:';
      const socket=(this.options.socketFactory ?? ((url,options)=>new WebSocket(url,options)))(url.href,{headers:{Cookie:this.cookie},followRedirects:false,handshakeTimeout:this.timeout,maxPayload:this.options.maxMessageBytes ?? DEFAULT_MAX_MESSAGE_BYTES,perMessageDeflate:false});
      this.socket=socket;
      socket.on('error',(error:Error & {code?:string})=>{ if(this.epoch===epoch) this.invalidate(new RemoteClientError(error?.code==='WS_ERR_UNSUPPORTED_MESSAGE_LENGTH'||/Max payload size exceeded/i.test(error?.message||'')?'LIMIT':'DISCONNECTED')); });
      socket.on('close',()=>{ if(this.epoch===epoch) this.invalidate(new RemoteClientError('DISCONNECTED')); });
      socket.on('message',(data,binary)=>{ if(this.epoch===epoch) this.receive(data.toString(),binary); });
      await this.waitForOpen(socket,lifetime.signal); this.assertEpoch(epoch);
      const capabilities=await this.json<RemoteCapabilities>(`${REMOTE_RUNTIME_API}/capabilities`); this.assertEpoch(epoch); this.checkCapabilities(capabilities); this.bootId=capabilities.bootId;
      const ready=new Promise<void>((resolve,reject)=>{this.readyResolve=resolve;this.readyReject=reject;});
      this.eventsId=this.openStream('$events',{args:{}},value=>this.event(value));
      await this.deadline(ready,lifetime.signal); this.assertEpoch(epoch);
      this.capabilities=capabilities; this.bootId=capabilities.bootId;
      this.startStudioInteractions(epoch);
      return structuredClone(capabilities);
    } catch(error) { if(this.epoch===epoch) this.invalidate(error instanceof RemoteClientError?error:new RemoteClientError('DISCONNECTED')); throw error instanceof RemoteClientError?error:new RemoteClientError('DISCONNECTED'); }
  }
  private checkCapabilities(value: RemoteCapabilities): void {
    if(!value || value.protocol!==REMOTE_PROTOCOL_VERSION || typeof value.version!=='string' || typeof value.deploymentId!=='string' || !value.deploymentId || typeof value.hostHash!=='string' || !value.hostHash || value.runtimeOnly!==true) throw new RemoteClientError('INCOMPATIBLE');
    if(value.deploymentId===this.options.localDeploymentId || (this.options.expectedDeploymentId && value.deploymentId!==this.options.expectedDeploymentId) || (this.options.expectedHostHash && value.hostHash!==this.options.expectedHostHash) || (this.identity && (value.deploymentId!==this.identity.deploymentId || value.hostHash!==this.identity.hostHash))) throw new RemoteClientError('HOST_IDENTITY');
    this.identity={deploymentId:value.deploymentId,hostHash:value.hostHash};
  }
  private assertEpoch(epoch:number):void { if(this.closed) throw new RemoteClientError('CLOSED'); if(epoch!==this.epoch) throw new RemoteClientError('DISCONNECTED'); }
  private requireConnection(write=false):void { if(this.closed) throw new RemoteClientError('CLOSED'); if(!this.capabilities || this.socket?.readyState!==WebSocket.OPEN) throw new RemoteClientError('DISCONNECTED'); if(write && this.capabilities.version!==REMOTE_RUNTIME_VERSION) throw new RemoteClientError('INCOMPATIBLE'); }
  async snapshot(conversationId?:string):Promise<RemoteRuntimeSnapshot> { this.requireConnection(); const value=await this.json<RemoteRuntimeSnapshot>(`${REMOTE_RUNTIME_API}/snapshot${conversationId?'?conversationId='+encodeURIComponent(conversationId):''}`); if(value.deploymentId!==this.identity?.deploymentId) throw new RemoteClientError('HOST_IDENTITY'); return value; }
  async action(command:RemoteCommand):Promise<RemoteRuntimeResponse> {
    this.requireConnection(true);const epoch=this.epoch;
    try {
      const body=JSON.stringify(command);if(Buffer.byteLength(body)>(this.options.maxResponseBytes ?? 32*1024*1024))throw new RemoteClientError('LIMIT');
      const response=await this.request(new URL(`${REMOTE_RUNTIME_API}/action`,this.base),{method:'POST',headers:{'Content-Type':'application/json'},body});
      if(response.status!==409)await this.checkStatus(response);
      const result=await this.decode<RemoteRuntimeResponse>(response,epoch);const receipt=result?.receipt;
      if(!receipt || receipt.operationId!==command.operationId || receipt.action!==command.action || !['prepared','admitted','committed','rejected','unknown'].includes(receipt.status) || (response.status===409 && (receipt.status!=='rejected' || !receipt.error || typeof receipt.error.code!=='string')))throw new RemoteClientError('INVALID_RESPONSE');
      if(result.snapshot && result.snapshot.deploymentId!==this.identity?.deploymentId)throw new RemoteClientError('HOST_IDENTITY');
      if(receipt.error)receipt.error=this.safeFailure(receipt.error);return result;
    } catch(error) { if(error instanceof RemoteClientError && ['DISCONNECTED','TIMEOUT'].includes(error.code)) throw new RemoteClientError('UNKNOWN'); throw error; }
  }
  async operation(id:string):Promise<RemoteReceipt> { this.requireConnection(); const result=await this.json<RemoteReceipt>(`${REMOTE_RUNTIME_API}/operation?operationId=${encodeURIComponent(id)}`); if(result.error) result.error=this.safeFailure(result.error); return result; }
  async modelConfig():Promise<any> { this.requireConnection(); return this.json(`${REMOTE_RUNTIME_API}/model-config`); }
  async runtimes():Promise<any> { this.requireConnection(); return this.json(`${REMOTE_RUNTIME_API}/runtimes`); }
  async prepareRuntime(runtime:string):Promise<any> { this.requireConnection(true); return this.postJson(`${REMOTE_RUNTIME_API}/runtime/prepare`,{runtime,confirmed:true},300000); }
  async studioSessionState(sessionId:string):Promise<any> { this.requireConnection(); return this.json(`${REMOTE_RUNTIME_API}/session/state?sessionId=${encodeURIComponent(sessionId)}`); }
  async studioSessionEvents(sessionId:string,beforeSeq?:number,maxMessages?:number):Promise<any> { this.requireConnection(); const query=new URLSearchParams({sessionId}); if(beforeSeq!==undefined)query.set('beforeSeq',String(beforeSeq)); if(maxMessages!==undefined)query.set('maxMessages',String(maxMessages)); return this.json(`${REMOTE_RUNTIME_API}/session/events?${query}`); }
  async studioUpdateQueue(sessionId:string,itemId:string,action:{kind:'steer'|'remove'}):Promise<{accepted:true}> { this.requireConnection(true); return await this.postJson(`${REMOTE_RUNTIME_API}/session/queue`,{sessionId,itemId,action}); }
  async studioAnswer(eventId:string,outcome:unknown,decisionId:string):Promise<any> { this.requireConnection(true); return await this.postJson(`${REMOTE_RUNTIME_API}/interaction/answer`,{eventId,outcome,decisionId}); }
  async *studioFollow(sessionId:string,signal?:AbortSignal):AsyncIterable<any> { this.requireConnection(); const response=await this.openSse(`${REMOTE_RUNTIME_API}/session/follow?sessionId=${encodeURIComponent(sessionId)}`,signal); if(!response.ok){await this.cancelBody(response); throw new RemoteClientError(response.status===404?'NOT_FOUND':response.status===403?'AUTH_REQUIRED':'REMOTE_ERROR');} yield* this.readSse(response,signal); }
  private async *studioInteractions(signal?:AbortSignal):AsyncIterable<any> { const response=await this.openSse(`${REMOTE_RUNTIME_API}/interactions`,signal); if(response.status===404||response.status===405){await this.cancelBody(response);return;} if(!response.ok){await this.cancelBody(response);return;} yield* this.readSse(response,signal); }
  private startStudioInteractions(epoch:number):void {
    this.studioInteractionAbort?.abort();
    const abort=new AbortController(); this.studioInteractionAbort=abort;
    const pump=(async()=>{
      while(!abort.signal.aborted && !this.closed && epoch===this.epoch){
        try{
          for await(const frame of this.studioInteractions(abort.signal)){
            if(epoch!==this.epoch||abort.signal.aborted)return;
            if(frame?.type==='interaction' && frame.interaction){
              const interaction={...frame.interaction,generation:this.epoch,bootId:frame.interaction.bootId ?? this.bootId};
              if(this.studioPending.has(interaction.eventId))continue;
              this.studioPending.set(interaction.eventId,interaction);
              for(const listener of this.listeners) listener.push({type:'interaction',interaction});
            }else if(frame?.type==='cancel' && typeof frame.eventId==='string'){
              this.studioPending.delete(frame.eventId);
              for(const listener of this.listeners) listener.push({type:'cancel',eventId:frame.eventId,generation:this.epoch});
            }
          }
        }catch{/* reconnect below while this connection generation is still current */}
        if(abort.signal.aborted||epoch!==this.epoch||this.closed)return;
        await new Promise(resolve=>setTimeout(resolve,500));
      }
    })().catch(()=>{});
    this.studioInteractionPump=pump;
  }
  private async openSse(path:string,signal?:AbortSignal):Promise<Response>{
    if(this.closed)throw new RemoteClientError('CLOSED');
    const epoch=this.epoch; const signals=[...(signal?[signal]:[]),...(this.connectionAbort?[this.connectionAbort.signal]:[])];
    const combined=signals.length>1?AbortSignal.any(signals):signals[0];
    try{
      const response=await this.fetcher(new URL(path,this.base),{method:'GET',redirect:'manual',...(combined?{signal:combined}:{}),headers:{Cookie:this.cookie}});
      this.assertEpoch(epoch);
      if(response.status>=300&&response.status<400){await this.cancelBody(response);throw new RemoteClientError('INVALID_URL');}
      if(response.status===401||response.status===403){await this.cancelBody(response);return response;}
      return response;
    }catch(error){if(error instanceof RemoteClientError)throw error;throw new RemoteClientError(this.closed?'CLOSED':'DISCONNECTED');}
  }
  private async *readSse(response:Response,signal?:AbortSignal):AsyncIterable<any>{
    const reader=response.body?.getReader(); if(!reader)return;
    const decoder=new TextDecoder(); let buffer='';
    const cancel=()=>{void reader.cancel().catch(()=>{});};
    signal?.addEventListener('abort',cancel,{once:true});
    try{
      for(;;){
        const {done,value}=await reader.read(); if(done)break;
        buffer+=decoder.decode(value,{stream:true});
        let index:number;
        while((index=buffer.indexOf('\n\n'))>=0){
          const block=buffer.slice(0,index); buffer=buffer.slice(index+2);
          const data=block.split('\n').filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trim()).join('\n');
          if(!data)continue;
          try{yield JSON.parse(data);}catch{throw new RemoteClientError('INVALID_RESPONSE');}
        }
      }
    }finally{signal?.removeEventListener('abort',cancel);try{reader.releaseLock();}catch{/* ignore */}}
  }
  async modelSync(request:unknown):Promise<any> {
    return this.postJson(`${REMOTE_RUNTIME_API}/model-config`,request);
  }
  async modelDefault(request:unknown):Promise<any> {
    return this.postJson(`${REMOTE_RUNTIME_API}/model-default`,request);
  }
  private async postJson(path:string,request:unknown,timeoutMs?:number):Promise<any> {
    this.requireConnection();
    const epoch=this.epoch;
    const text=JSON.stringify(request);
    if(Buffer.byteLength(text)>(this.options.maxResponseBytes ?? 32*1024*1024))throw new RemoteClientError('LIMIT');
    const response=await this.request(new URL(path,this.base),{method:'POST',headers:{'Content-Type':'application/json'},body:text},true,timeoutMs);
    if(!response.ok){let value:any;try{value=await this.decode<any>(response,epoch);}catch{throw new RemoteClientError('REMOTE_ERROR');}const code=typeof value?.error?.code==='string' && value.error.code ? value.error.code : 'REMOTE_ERROR';throw new RemoteClientError(code);}
    return this.decode(response,epoch);
  }
  private safeFailure(value:{code:string}):ReturnType<typeof remoteFailure> {const allowed=['NOT_FOUND','INVALID_STATE','VALIDATION_ERROR','VERSION_MISMATCH','IDENTITY_MISMATCH','AUTH_REQUIRED','AUTH_FAILED','IO_ERROR','UNKNOWN_RESULT','OWNER_REQUIRED','REVISION_CONFLICT','OPERATION_CONFLICT','CONFLICT','FORBIDDEN','CORRUPT_STATE','MODEL_PROVIDER_UNAVAILABLE','MODEL_UNAVAILABLE','MODEL_CAPABILITY_UNAVAILABLE','MODEL_IMAGE_UNAVAILABLE','MODEL_CONFIG_UNAVAILABLE','MODEL_CONFIG_ERROR','MODEL_CONFIG_CONFLICT','LOCAL_MODEL_SOURCE_UNAVAILABLE','MODEL_SYNC_UNAVAILABLE','CONFIRMATION_REQUIRED','REMOTE_ERROR','EXPIRED_EVENT','QUEUE_ITEM_NOT_FOUND','STEER_UNAVAILABLE','RUNTIME_UNAVAILABLE','SESSION_START_FAILED','SESSION_RESUME_FAILED','ACP_STOP_UNKNOWN','MCP_SERVER_UNAVAILABLE','SKILL_MOUNT_FAILED','OPERATION_UNKNOWN','RUNTIME_NOT_PREPARED'];return remoteFailure({code:allowed.includes(value.code)?value.code:'REMOTE_ERROR'});}
  async deploy(pkg:RemoteDeploymentPackage):Promise<RemoteDeploymentResult> {
    this.requireConnection(true);const deployment=await this.json<RemoteDeploymentInfo>(`${REMOTE_RUNTIME_API}/deploy`,pkg);
    if(!deployment || typeof deployment.deploymentId!=='string' || deployment.deploymentId!==this.identity?.deploymentId)throw new RemoteClientError('HOST_IDENTITY');
    if(typeof deployment.roleId!=='string' || !deployment.roleId || deployment.sourceId!==pkg.sourceId || deployment.sourceRoleId!==pkg.role.id || !Number.isSafeInteger(deployment.roleRevision) || deployment.roleRevision!==pkg.role.revision || !/^[a-f0-9]{64}$/.test(deployment.hash) || typeof deployment.createdAt!=='string' || !Number.isFinite(Date.parse(deployment.createdAt)) || !Array.isArray(deployment.skills) || deployment.skills.some(skill=>!skill || typeof skill.id!=='string' || !skill.id || typeof skill.slug!=='string' || !skill.slug || typeof skill.name!=='string' || !Number.isSafeInteger(skill.version) || skill.version<0 || !/^[a-f0-9]{64}$/.test(skill.hash)))throw new RemoteClientError('INVALID_RESPONSE');
    // A confirmed deployment remains committed even if the following view cannot be loaded.
    try{return {deployment,snapshot:await this.snapshot()};}catch{return {deployment,viewUnavailable:true};}
  }
  async artifact(creationId:string,path:string,revision?:string|number):Promise<Response> {
    this.requireConnection(); const epoch=this.epoch;const query=new URLSearchParams({creationId,path}); if(revision!==undefined) query.set('revision',String(revision));
    const response=await this.request(new URL(`${REMOTE_RUNTIME_API}/artifact?${query}`,this.base)); await this.checkStatus(response);
    const declared=Number(response.headers.get('content-length')||0);
    if(Number.isFinite(declared) && declared>MAX_ARTIFACT_DOWNLOAD_BYTES){await this.cancelBody(response);throw new RemoteClientError('LIMIT');}
    const headers=new Headers(response.headers); headers.delete('set-cookie');
    if(headers.has('content-encoding')){headers.delete('content-encoding');headers.delete('content-length');}
    return new Response(response.body,{status:response.status,headers});
  }
  async uploadAttachment(stream:Readable):Promise<{uploadId:string;bytes:number}> {
    this.requireConnection(true); const epoch=this.epoch;
    const response=await this.request(new URL(`${REMOTE_RUNTIME_API}/attachment/upload`,this.base), {method:'POST',headers:{'Content-Type':'application/octet-stream'},body:Readable.toWeb(stream) as any,duplex:'half'} as any, true, ATTACHMENT_UPLOAD_TIMEOUT_MS);
    await this.checkStatus(response);
    const value=await this.decode<{uploadId?:unknown;bytes?:unknown}>(response,epoch);
    if(!value || typeof value.uploadId!=='string' || !/^upload-[a-f0-9-]{36}$/.test(value.uploadId) || !Number.isSafeInteger(value.bytes) || (value.bytes as number)<0) throw new RemoteClientError('INVALID_RESPONSE');
    return {uploadId:value.uploadId,bytes:value.bytes as number};
  }
  async rpc<T=unknown>(endpoint:string,request:unknown):Promise<T> {
    this.requireConnection(); if(!/^[A-Za-z0-9_$.-]+(?:\/[A-Za-z0-9_$.-]+)*$/.test(endpoint) || endpoint.split('/').some(value=>value==='.'||value==='..')) throw new RemoteClientError('INVALID_URL');
    const rpcId=randomUUID(); const value=await this.json<{type:string;rpcId:string;result:{ok:boolean;value:T}}>(`/api/${endpoint}`,{type:'client-request',rpcId,method:endpoint,payload:{args:{request}}});
    if(value.type!=='server-response' || value.rpcId!==rpcId || !value.result?.ok) throw new RemoteClientError('REMOTE_ERROR'); return value.result.value;
  }
  /** Mutate one still-pending DSH inbox item; maps native queue errors to stable codes. */
  async updateQueue(sessionId:string,itemId:string,action:{kind:'steer'|'remove'}):Promise<{accepted:true}> {
    this.requireConnection(); const rpcId=randomUUID();
    const value=await this.json<{type:string;rpcId:string;result:{ok:boolean;value?:{accepted:true};error?:{code?:string;message?:string}}}>('/api/session/updateQueue',{type:'client-request',rpcId,method:'session/updateQueue',payload:{args:{request:{sessionId,itemId,action}}}});
    if(value.type!=='server-response' || value.rpcId!==rpcId) throw new RemoteClientError('INVALID_RESPONSE');
    if(!value.result?.ok){const code=typeof value.result?.error?.code==='string'?value.result.error.code:'';if(code==='session/queue-item-not-found')throw new RemoteClientError('QUEUE_ITEM_NOT_FOUND');if(code==='session/steer-unavailable')throw new RemoteClientError('STEER_UNAVAILABLE');throw new RemoteClientError('REMOTE_ERROR');}
    return value.result.value ?? {accepted:true};
  }
  async *follow(sessionId:string,signal?:AbortSignal):AsyncIterable<NativeFollowFrame> {
    this.requireConnection(); if(signal?.aborted) return; const id=this.openStream('session/follow',{args:{request:{address:{kind:'session',sessionId},assistantStream:true,maxMessages:REMOTE_FOLLOW_MAX_MESSAGES,turnWindow:REMOTE_FOLLOW_TURN_WINDOW}}});
    const stream=this.streams.get(id)!; const stop=()=>stream.inbox.end(); signal?.addEventListener('abort',stop,{once:true});
    try { for await(const value of stream.inbox) yield value as NativeFollowFrame; } finally {signal?.removeEventListener('abort',stop);this.cancelStream(id);}
  }
  async *events(signal?:AbortSignal):AsyncIterable<RemoteEvent> {
    this.requireConnection(); if(signal?.aborted) return; const inbox=this.inbox<RemoteEvent>(); this.listeners.add(inbox); inbox.push({type:'ready',generation:this.epoch,bootId:this.bootId}); for(const interaction of this.pending.values()) inbox.push({type:'interaction',interaction:structuredClone(interaction)}); for(const interaction of this.studioPending.values()) inbox.push({type:'interaction',interaction:structuredClone(interaction)});
    const stop=()=>inbox.end(); signal?.addEventListener('abort',stop,{once:true});
    try {yield* inbox;} finally {signal?.removeEventListener('abort',stop);this.listeners.delete(inbox);inbox.end();}
  }
  async answer(eventId:string,outcome:RemoteAnswerOutcome,_decisionId?:string):Promise<unknown> {
    this.requireConnection(); if(!this.clientId || this.pending.get(eventId)?.generation!==this.epoch) throw new RemoteClientError('EXPIRED_EVENT');
    const epoch=this.epoch; const result=await this.rpc('$events/result',{clientId:this.clientId,eventId,outcome}); this.assertEpoch(epoch); this.removePending(eventId); return result;
  }
  private event(raw:unknown):void {
    const value=raw as {type?:string;clientId?:string;eventId?:string;agentId?:string;event?:string;request?:Record<string,unknown>};
    let event:RemoteEvent;
    if(value?.type==='ready' && typeof value.clientId==='string' && value.clientId) { if(this.clientId) throw new RemoteClientError('INVALID_RESPONSE'); this.clientId=value.clientId;this.readyResolve?.();this.readyResolve=undefined;this.readyReject=undefined; event={type:'ready',generation:this.epoch}; }
    else if(!this.clientId) throw new RemoteClientError('INVALID_RESPONSE');
    else if(value.type==='waterfall' && value.eventId && value.agentId && value.event && value.request) { if(this.pending.size>= (this.options.maxQueueMessages ?? 256)) throw new RemoteClientError('LIMIT'); const interaction={eventId:value.eventId,agentId:value.agentId,event:value.event,request:value.request,generation:this.epoch,bootId:this.bootId}; const bytes=Buffer.byteLength(JSON.stringify(interaction)); this.removePending(value.eventId);if(this.pendingBytes+bytes>(this.options.maxQueueBytes ?? 8*1024*1024))throw new RemoteClientError('LIMIT');this.pendingBytes+=bytes;this.pending.set(value.eventId,interaction);event={type:'interaction',interaction}; }
    else if(value.type==='cancel' && value.eventId) {this.removePending(value.eventId);event={type:'cancel',eventId:value.eventId,generation:this.epoch};}
    else if(value.type==='emit') return; else throw new RemoteClientError('INVALID_RESPONSE');
    for(const listener of this.listeners) listener.push(event);
  }
  private inbox<T>():Inbox<T> {return new Inbox(this.options.maxQueueMessages ?? 256,this.options.maxQueueBytes ?? 8*1024*1024);}
  private removePending(id:string):void {const previous=this.pending.get(id);if(previous)this.pendingBytes-=Buffer.byteLength(JSON.stringify(previous));this.pending.delete(id);}
  private openStream(endpoint:string,payload:unknown,consume?:(value:unknown)=>void):string {
    if(this.streams.size>=32) throw new RemoteClientError('LIMIT'); const id=randomUUID(); this.streams.set(id,{inbox:this.inbox(),consume});
    try {this.send({type:'open',streamId:id,endpoint,payload});} catch(error) {this.streams.delete(id);throw error;} return id;
  }
  private send(frame:unknown):void {
    const text=JSON.stringify(frame); if(Buffer.byteLength(text)>(this.options.maxMessageBytes ?? DEFAULT_MAX_MESSAGE_BYTES) || (this.socket?.bufferedAmount ?? 0)>(this.options.maxQueueBytes ?? 8*1024*1024)) throw new RemoteClientError('LIMIT');
    if(this.socket?.readyState!==WebSocket.OPEN) throw new RemoteClientError('DISCONNECTED'); this.socket.send(text);
  }
  private receive(text:string,binary:boolean):void {
    try {
      if(binary || Buffer.byteLength(text)>(this.options.maxMessageBytes ?? DEFAULT_MAX_MESSAGE_BYTES)) throw new RemoteClientError('LIMIT');
      const frame=JSON.parse(text) as {type:string;streamId:string;value?:unknown}; if(!frame || typeof frame.streamId!=='string' || !['item','end','error'].includes(frame.type)) throw new RemoteClientError('INVALID_RESPONSE');
      const stream=this.streams.get(frame.streamId); if(!stream) return;
      if(frame.type==='item') { if(stream.consume) stream.consume(frame.value); else if(!stream.inbox.push(frame.value)){this.streams.delete(frame.streamId);this.send({type:'cancel',streamId:frame.streamId});} }
      else {stream.inbox.end(frame.type==='error'?new RemoteClientError('REMOTE_ERROR'):undefined);this.streams.delete(frame.streamId);if(frame.streamId===this.eventsId) throw new RemoteClientError('DISCONNECTED');}
    } catch(error) {this.invalidate(error instanceof RemoteClientError?error:new RemoteClientError('INVALID_RESPONSE'));}
  }
  private cancelStream(id:string):void { const stream=this.streams.get(id);if(!stream)return;this.streams.delete(id);stream.inbox.end();if(this.socket?.readyState===WebSocket.OPEN) {try{this.send({type:'cancel',streamId:id});}catch{this.invalidate(new RemoteClientError('DISCONNECTED'));}} }
  disconnect():void {this.invalidate(new RemoteClientError('DISCONNECTED'));}
  close():void { if(this.closed)return;this.closed=true;this.invalidate(new RemoteClientError('CLOSED')); }
  private invalidate(error:Error):void {
    ++this.epoch; this.studioInteractionAbort?.abort();this.studioInteractionAbort=undefined;this.studioPending.clear();this.readyReject?.(error);this.readyReject=undefined;this.readyResolve=undefined;this.connectionAbort?.abort();this.connectionAbort=undefined;
    this.cookie='';this.capabilities=undefined;this.clientId=undefined;this.eventsId=undefined;this.pending.clear();this.pendingBytes=0;this.studioPending.clear();
    for(const controller of this.requests)controller.abort();for(const stream of this.streams.values())stream.inbox.end(error);this.streams.clear();for(const listener of this.listeners){listener.push({type:'disconnected',generation:this.epoch,message:error.message});listener.end();}this.listeners.clear();
    const socket=this.socket;this.socket=undefined;socket?.terminate();
    if(this.options.onInvalidate){try{this.options.onInvalidate(error);}catch{/* observers must not break transport cleanup */}}
  }
  private async boundedToken(signal:AbortSignal):Promise<string> {const token=await this.deadline(Promise.resolve().then(()=>this.options.token()),signal);if(typeof token!=='string'||!token||token.length>8192||/[\r\n]/.test(token))throw new RemoteClientError('AUTH_REQUIRED');return token;}
  private waitForOpen(socket:WebSocket,signal:AbortSignal):Promise<void> {
    return this.deadline(new Promise<void>((resolve,reject)=>{const cleanup=()=>{socket.off('open',open);socket.off('error',fail);socket.off('close',fail);signal.removeEventListener('abort',fail);};const open=()=>{cleanup();resolve();};const fail=()=>{cleanup();reject(new RemoteClientError('DISCONNECTED'));};socket.once('open',open);socket.once('error',fail);socket.once('close',fail);signal.addEventListener('abort',fail,{once:true});}),signal);
  }
  private async deadline<T>(promise:Promise<T>,signal?:AbortSignal,budget=this.timeout):Promise<T> {
    let timer:ReturnType<typeof setTimeout>|undefined;let abort:(()=>void)|undefined;
    try{return await Promise.race([promise,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new RemoteClientError('TIMEOUT')),Math.max(0,budget));abort=()=>reject(new RemoteClientError('DISCONNECTED'));if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});})]);}finally{clearTimeout(timer);if(abort)signal?.removeEventListener('abort',abort);}
  }
  private async request(url:URL,init:RequestInit={},authenticated=true,timeoutMs=this.timeout):Promise<Response> {
    if(this.closed)throw new RemoteClientError('CLOSED');const controller=new AbortController();this.requests.add(controller);const timer=setTimeout(()=>controller.abort(),timeoutMs);const epoch=this.epoch;
    const signal=this.connectionAbort?AbortSignal.any([controller.signal,this.connectionAbort.signal]):controller.signal;
    try { const response=await this.deadline(this.fetcher(url,{...init,redirect:'manual',signal,headers:{...(authenticated?{Cookie:this.cookie}:{}),...init.headers}}),signal,timeoutMs);this.assertEpoch(epoch);if(authenticated && response.status>=300&&response.status<400){await this.cancelBody(response);throw new RemoteClientError('INVALID_URL');}return response; }
    catch(error){if(controller.signal.aborted)throw new RemoteClientError(epoch===this.epoch?'TIMEOUT':'DISCONNECTED');if(error instanceof RemoteClientError)throw error;throw new RemoteClientError('DISCONNECTED');}finally{clearTimeout(timer);this.requests.delete(controller);}
  }
  private async cancelBody(response:Response):Promise<void> {if(response.body)try{await this.deadline(response.body.cancel());}catch{/* Cancellation failures contain no public diagnostics. */}}
  private async checkStatus(response:Response):Promise<void> {if(!response.ok)await this.cancelBody(response);if(response.status===401||response.status===403){this.invalidate(new RemoteClientError('AUTH_REQUIRED'));throw new RemoteClientError('AUTH_REQUIRED');}if(response.status===413)throw new RemoteClientError('PAYLOAD_TOO_LARGE');if(!response.ok)throw new RemoteClientError('REMOTE_ERROR');}
  private async readBytes(response:Response,epoch=this.epoch):Promise<Uint8Array<ArrayBuffer>> {
    if(epoch!==this.epoch || this.closed)await this.cancelBody(response);this.assertEpoch(epoch);
    const max=this.options.maxResponseBytes ?? 32*1024*1024; if(Number(response.headers.get('content-length'))>max){await this.cancelBody(response);throw new RemoteClientError('LIMIT');}
    const reader=response.body?.getReader();if(!reader)return new Uint8Array();const chunks:Uint8Array[]=[];let length=0;const deadlineAt=Date.now()+this.timeout;
    try {while(true){const {done,value}=await this.deadline(reader.read(),this.connectionAbort?.signal,deadlineAt-Date.now());this.assertEpoch(epoch);if(done)break;length+=value.byteLength;if(length>max)throw new RemoteClientError('LIMIT');chunks.push(value);}const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}return bytes;}catch(error){await reader.cancel().catch(()=>{});throw error instanceof RemoteClientError?error:new RemoteClientError('DISCONNECTED');}finally{reader.releaseLock();}
  }
  private async json<T>(path:string,body?:unknown):Promise<T> {
    const epoch=this.epoch;
    let text:string|undefined;if(body!==undefined){text=JSON.stringify(body);if(Buffer.byteLength(text)>(this.options.maxResponseBytes ?? 32*1024*1024))throw new RemoteClientError('LIMIT');}
    const response=await this.request(new URL(path,this.base),{method:body===undefined?'GET':'POST',...(text===undefined?{}:{headers:{'Content-Type':'application/json'},body:text})});await this.checkStatus(response);
    return this.decode<T>(response,epoch);
  }
  private async decode<T>(response:Response,epoch:number):Promise<T> {const bytes=await this.readBytes(response,epoch);try{return JSON.parse(new TextDecoder().decode(bytes)) as T;}catch{throw new RemoteClientError('INVALID_RESPONSE');}}
}
