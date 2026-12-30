import { chatMessages } from '../chat-messages';
import type { RemoteApi } from './api';
import type { RemoteCommand, RemoteReceipt, RemoteRuntimeSnapshot } from '../../shared/remote';
const SNAPSHOT_CACHE_PREFIX = 'creator-studio.remote.snapshot.v1.';
const MAX_CACHED_SNAPSHOT_CHARS = 1_500_000;
function cacheStorage(): Storage | null {
  try { return typeof window !== 'undefined' ? window.localStorage : null; } catch { return null; }
}
function cacheKey(hostId: string): string { return SNAPSHOT_CACHE_PREFIX + hostId; }
function validCachedSnapshot(value: any): value is RemoteRuntimeSnapshot {
  return Boolean(value && typeof value === 'object' && typeof value.deploymentId === 'string' && value.data && typeof value.data === 'object'
    && Array.isArray(value.data.roles) && Array.isArray(value.data.skills) && Array.isArray(value.data.creations)
    && Array.isArray(value.data.conversations) && Array.isArray(value.data.pendingAttachments)
    && value.revisions && typeof value.revisions === 'object' && value.terminations && typeof value.terminations === 'object');
}

/** 读取浏览器保存的上次确认快照；只接受与当前部署身份一致的数据。 */
export function readCachedRemoteSnapshot(hostId: string, expectedDeploymentId?: string): RemoteRuntimeSnapshot | null {
  if (!hostId || !expectedDeploymentId) return null;
  const storage = cacheStorage(); if (!storage) return null;
  const key = cacheKey(hostId);
  try {
    const raw = storage.getItem(key); if (!raw) return null;
    const value = JSON.parse(raw);
    if (!validCachedSnapshot(value) || value.deploymentId !== expectedDeploymentId) { storage.removeItem(key); return null; }
    return structuredClone(value);
  } catch { try { storage.removeItem(key); } catch { /* best effort */ } return null; }
}

/** 清空所有远端快照缓存（测试隔离用）。 */
export function clearCachedRemoteSnapshots(): void {
  const storage = cacheStorage(); if (!storage) return;
  try { for (const key of Object.keys(storage)) if (key.startsWith(SNAPSHOT_CACHE_PREFIX)) storage.removeItem(key); } catch { /* best effort */ }
}
function sessionErrorText(failure: any): string {
  const code = typeof failure?.code === 'string' ? failure.code : '';
  const message = typeof failure?.message === 'string' ? failure.message : '';
  if (code === 'NO_ADAPTER' || /no adapter registered for provider/i.test(message)) {
    const provider = message.match(/provider\s+["\']?([^"\'\s]+)["\']?/i)?.[1] || '';
    return `远端 DSH 没有配置模型服务${provider ? `「${provider}」` : ''}，无法调用该模型。请先在远端 DSH 配置模型与凭据；或新建对话，并在发送前选择远端可用的模型。`;
  }
  if (code === 'AUTH_MISSING' || code === 'AUTH_FAILED' || /api key|credential|unauthorized|authentication/i.test(message)) {
    return `远端模型服务鉴权失败，请检查远端 DSH 的模型凭据。${message ? `（${message}）` : ''}`;
  }
  return `远端模型调用失败：${message || '请稍后重试。'}`;
}
export interface RemoteDraft { text: string; attachments: string[]; operation?: RemoteCommand; receipt?: RemoteReceipt; busy: boolean; error: string; admitted?: boolean; uploading?: boolean; terminated?: boolean; }
export function isRemoteTerminationAction(action: string) { return ['session.cancel','session.queue.clear','creation.abandon'].includes(action); }
export function remoteOperationMemoryKey(action: string, conversationId: string) { return isRemoteTerminationAction(action) ? `@termination:${conversationId}:${action}` : conversationId; }
function isRemoteLifecycleAction(action:string) { return ['conversation.archive','conversation.delete','conversation.restore','conversation.rename'].includes(action); }
/** Feature-owned memory only. Neither Local state nor unsubmitted text enters storage. */
export class RemoteSessionStore {
  private drafts = new Map<string, RemoteDraft>();
  private windows = new Map<string, RemoteChatWindow>();
  private listeners = new Set<() => void>();
  private revision = 0;
  private readonly cacheKey?: string;
  snapshot: RemoteRuntimeSnapshot | null = null;
  constructor(readonly api: RemoteApi, hostId?: string) { this.cacheKey = hostId ? cacheKey(hostId) : undefined; }
  /** Reuse the projected chat window across page switches for the same conversation/session. */
  chatWindow(key: string) {
    let value = this.windows.get(key);
    if (!value) { value = new RemoteChatWindow(); this.windows.set(key, value); }
    return value;
  }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  version = () => this.revision;
  emit() { this.revision++; for (const listener of this.listeners) listener(); }
  draft(id: string) { let value = this.drafts.get(id); if (!value) { value = {text:'',attachments:[],busy:false,error:''}; this.drafts.set(id,value); } return value; }
  pending() { return [...this.drafts.entries()].filter(([, draft]) => !!draft.operation); }
  pendingLocked(id:string) {const value=this.draft(id);return value.busy || !!value.operation;}
  /** Composer/Spec locks do not prohibit authorized historical lifecycle actions. */
  locked(id: string) { return this.pendingLocked(id) || !!this.draft(id).terminated; }
  operationKey(action:string,target:string) {
    // Preserve the terminated input's body and cut receipt while lifecycle gets its own CAS/op slot.
    return isRemoteLifecycleAction(action) && this.draft(target).terminated ? `@lifecycle:${target}:${action}` : remoteOperationMemoryKey(action,target);
  }
  actionLocked(action:string,target:string) {const key=this.operationKey(action,target);return isRemoteLifecycleAction(action) ? this.pendingLocked(key) : this.locked(key);}
  edit(id: string, text: string) { if (!this.locked(id)) { this.draft(id).text = text; this.emit(); } }
  replace(snapshot: RemoteRuntimeSnapshot) {
    if (this.snapshot && this.snapshot.deploymentId !== snapshot.deploymentId) throw new Error('远端部署身份已变化；原对话和草稿不会迁移，请重新核对主机。');
    // A late response must not erase newer confirmed resource revisions.
    if (this.snapshot && Object.entries(this.snapshot.revisions).some(([key, revision]) => snapshot.revisions[key] !== undefined && snapshot.revisions[key] < revision)) return;
    for (const attachment of snapshot.data.pendingAttachments) {
      if (!attachment.conversationId) continue;
      const draft = this.draft(attachment.conversationId);
      if (!draft.attachments.includes(attachment.id)) draft.attachments.push(attachment.id);
    }
    this.snapshot = structuredClone(snapshot); this.persistSnapshot(); this.emit();
  }
  private persistSnapshot(): void {
    if (!this.cacheKey || !this.snapshot) return;
    const storage = cacheStorage(); if (!storage) return;
    try {
      const text = JSON.stringify(this.snapshot);
      if (text.length > MAX_CACHED_SNAPSHOT_CHARS) { storage.removeItem(this.cacheKey); return; }
      storage.setItem(this.cacheKey, text);
    } catch { /* quota / privacy mode: cache is an enhancement only */ }
  }
  async submit(command: RemoteCommand) {
    const target = command.conversationId || command.creationId || command.operationId;
    const id = this.operationKey(command.action,target);
    const draft = this.draft(id);
    if (draft.busy || draft.operation || draft.terminated) throw new Error('原操作尚待核对，不能用新 ID 重发。');
    draft.operation = structuredClone(command); draft.busy = true; draft.error = ''; this.emit();
    try { const response = await this.api.action(draft.operation); if (response.snapshot) this.replace(response.snapshot); this.settle(id,response.receipt); return response; }
    catch (error) { draft.receipt = {operationId:command.operationId,action:command.action,status:'unknown'}; draft.error = error instanceof Error ? error.message : '操作结果未知'; throw error; }
    finally { draft.busy = false; this.emit(); }
  }
  settle(id: string, receipt: RemoteReceipt) {
    const draft = this.draft(id); if (draft.operation?.operationId !== receipt.operationId) return;
    draft.receipt = receipt;
    const result = receipt.result as {deliveryTerminated?:boolean} | null | undefined;
    if (receipt.status==='committed' && draft.operation.action==='conversation.chat' && result?.deliveryTerminated===true) {
      draft.terminated=true;draft.operation=undefined;draft.error='输入已终止；是否曾被 Native 接受仍未知。请以远端放弃或删除终态为准，不代表创作完成。';
    } else if (receipt.status === 'committed' || receipt.status === 'admitted') {
      if (draft.operation.action === 'conversation.chat') { draft.admitted = true; draft.text = ''; draft.attachments = []; }
      if (draft.operation.action === 'attachment.remove') draft.attachments = draft.attachments.filter(id => id !== draft.operation!.payload.attachmentId);
      if (draft.operation.action === 'attachment.clear' || draft.operation.action === 'conversation.delete') draft.attachments = [];
      if (draft.operation.action === 'conversation.delete') draft.text = '';
      draft.operation = undefined; draft.error = receipt.viewUnavailable ? '远端已接受，但视图暂不可用；请刷新，不要重新执行。' : '';
    } else if (receipt.status === 'rejected') {
      // Durable rejected proves zero admission; generic HTTP failures never unlock.
      draft.operation = undefined; draft.error = receipt.error?.message || '远端确定拒绝，可修改后重新提交。';
    } else { draft.error = '结果未知或尚未接纳；目标与正文已锁定，请查询原操作。'; }
    this.emit();
  }
  async recover(id: string) { const draft = this.draft(id); if (!draft.operation || draft.busy) return; draft.busy = true; this.emit(); try { this.settle(id, await this.api.operation(draft.operation.operationId)); } finally { draft.busy = false; this.emit(); } }
}
export interface RemoteQueueItem { id: string; placement: string; text: string; attachments: string[]; files: Array<{ name: string; kind: 'image' | 'file' }>; }
function remoteQueueItem(value: any): RemoteQueueItem | null {
  if (!value || typeof value.id !== 'string' || !value.id) return null;
  const content = typeof value.content === 'string' ? [{ type: 'text', text: value.content }] : Array.isArray(value.content) ? value.content : [];
  const texts: string[] = [];
  const attachments: string[] = [];
  const files: Array<{ name: string; kind: 'image' | 'file' }> = [];
  for (const block of content) {
    if (!block || typeof block !== 'object') continue;
    if (block.type === 'text' && typeof block.text === 'string') texts.push(block.text);
    else if (block.type === 'image') { const name = block.attachment?.name || block.name; attachments.push(name ? `图片 · ${name}` : '图片'); files.push({ name: name || '图片', kind: 'image' }); }
    else if (block.type === 'file') { const name = block.attachment?.name || block.name; attachments.push(name ? `文件 · ${name}` : '文件'); files.push({ name: name || '附件', kind: 'file' }); }
    else if (block.type) attachments.push(String(block.type));
  }
  return {
    id: value.id,
    placement: typeof value.placement === 'string' ? value.placement : 'queued',
    text: texts.join('\n').trim().slice(0, 4000),
    attachments: attachments.slice(0, 20),
    files: files.slice(0, 20),
  };
}
/** NativeFollow snapshot replaces its own window; events merge by sequence, never by array position. */
export class RemoteChatWindow {
  records: any[] = []; running: boolean | null = null; queueCount = 0; queue: RemoteQueueItem[] = []; steering: RemoteQueueItem[] = []; hasMore = false; error = '';
  /** True once a follow snapshot or readSession has authoritatively returned history. */
  historyLoaded = false;
  private applyState(value: any) {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value.queue)) {
      // DSH state.queue includes next-turn queued items plus steering/context
      // items; queued input belongs in the dock, steering input stays visible
      // in the chat as a pending user bubble until its durable event arrives.
      const items = value.queue.map(remoteQueueItem).filter((item: RemoteQueueItem | null): item is RemoteQueueItem => item !== null);
      this.queue = items.filter((item: RemoteQueueItem) => item.placement === 'queued');
      this.steering = items.filter((item: RemoteQueueItem) => item.placement === 'steering');
      this.queueCount = this.queue.length;
    }
  }
  setSessionState(state: any) {
    if (typeof state?.running === 'boolean') this.running = state.running;
    this.applyState(state);
  }
  clearQueue() { this.queue = []; this.steering = []; this.queueCount = 0; }
  apply(frame: any) {
    if (frame.type === 'snapshot') {
      this.error = '';
      this.historyLoaded = true;
      const incoming = Array.isArray(frame.records) ? frame.records.slice(-500).map((record: any) => record.type === 'event' ? record : {type:'event',event:record}) : [];
      const incomingHasMore = !!frame.hasMore || (Array.isArray(frame.records) && frame.records.length > 500);
      const maxExisting = this.records.reduce((max, record) => Math.max(max, record.event?.seq ?? -1), -1);
      const cursor = typeof frame.cursor === 'number' ? frame.cursor : undefined;
      // A windowed snapshot is only the recent tail. Merge it with history
      // already loaded in this window (for example before a page switch) so
      // older confirmed messages are not discarded.
      const mergeWindow = this.records.length > 0 && (incomingHasMore || (cursor !== undefined && cursor < maxExisting));
      if (mergeWindow) {
        this.merge(incoming);
        if (!incomingHasMore) this.hasMore = false;
      } else {
        this.records = incoming;
        this.hasMore = incomingHasMore;
      }
      const running = frame.running ?? frame.state?.running;
      if (typeof running === 'boolean') this.running = running;
      this.applyState(frame);
      this.applyState(frame.state);
    }
    else if (frame.type === 'event') this.merge([frame.event ? frame : {type:'event',event:frame}]);
    else if (frame.type === 'state' || frame.type === 'session') {
      if (typeof frame.running === 'boolean') this.running = frame.running;
      this.applyState(frame);
      this.applyState(frame.state);
    }
  }
  merge(records: any[]) { const bySeq = new Map<any, any>(); for (const record of [...this.records,...records]) bySeq.set(record.event?.seq ?? record.seq ?? JSON.stringify(record), record.type === 'event' ? record : {type:'event',event:record}); this.records = [...bySeq.values()].sort((a,b) => (a.event?.seq || 0)-(b.event?.seq || 0)).slice(-1000); }
  prepend(records: any[], hasMore: boolean) {
    const recent = this.records; this.records = []; this.merge([...records,...recent]);
    // Keep the requested older page, not just the newest tail, when browsing long history.
    const oldest = records[0]?.event?.seq ?? records[0]?.seq;
    if (oldest !== undefined && this.before !== undefined && this.before > oldest) { this.records = []; this.merge(records); }
    this.hasMore = hasMore;
  }
  get messages() { return chatMessages(this.records); }
  get sessionError(): string {
    let lastError: { seq: number; message: string } | null = null;
    let lastTurnStart = -1;
    for (const record of this.records) {
      const event = record.event;
      if (!event || typeof event.seq !== 'number') continue;
      if (event.type === 'turn/start') lastTurnStart = event.seq;
      else if (event.type === 'turn/end') {
        const reason = event.data?.reason;
        if (reason?.kind === 'error' || reason?.error || reason?.failure) {
          lastError = { seq: event.seq, message: sessionErrorText(reason?.error || reason?.failure || {}) };
        } else {
          lastError = null;
        }
      }
    }
    if (lastError && lastTurnStart > lastError.seq) return '';
    return lastError?.message || '';
  }
  get before() { return this.records[0]?.event?.seq; }
}
