import { createHash, randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { copyFile, mkdir, readFile, realpath } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AttachmentBridge } from '../../attachments';
import type { ConversationLaunchCall } from '../../agent-session';
import { AgentSessionError } from '../../agent-session';
import type { CreationAttachment, RuntimeCatalog, RuntimeInfo, RuntimeOption } from '../../../shared/types';
import { buildBotConversationSystemPrompt } from '../../session-prompt';
import { syncBotSkills } from '../../skill-mount';
import type { RuntimeBinding, RuntimeOutbox } from '../runtime-store';
import { ACP_ADAPTERS, ACP_RUNTIME_IDS, AcpRuntimeProfiles, parseConfigOptions, type AcpRuntimeId } from './profiles';
import { AcpV2Session } from './session';

type LiveBinding = RuntimeBinding;

export interface AcpRuntimeManagerOptions {
  rootDir: string;
  attachments?: AttachmentBridge | null;
  profiles?: AcpRuntimeProfiles;
  bootId?: () => string;
  onBindingUpdate?: (binding: RuntimeBinding) => void;
  onInputCut?: (inputId: string) => void;
  onToolCall?: (sessionId: string, name: string, args: unknown, callId: string) => Promise<unknown>;
  mcpServerPath?: string;
  env?: NodeJS.ProcessEnv;
  createSession?: (options: any) => AcpV2Session;
}

interface JournalEvent { seq: number; type: string; data: any; }
interface Journal { events: JournalEvent[]; seq: number; subscribers: Set<AsyncQueue<any>>; }
interface QueuedInput {
  id: string;
  text: string;
  attachments?: CreationAttachment[];
  chatContent: any[];
  blocks: any[];
}
interface ActiveTurn {
  inputId: string;
  turn: number;
  started: boolean;
  accepted: boolean;
  messageId?: string;
  pendingIdle?: any;
  resolveIdle: () => void;
  idle: Promise<void>;
}
interface PendingPermission {
  eventId: string;
  interaction: any;
  resolve: (value: any) => void;
  live: LiveSession;
  decision?: { hash: string; status: 'settled' };
}
interface LiveSession {
  studioSessionId: string;
  runtime: AcpRuntimeId;
  binding: LiveBinding;
  spec: ConversationLaunchCall;
  cwd: string;
  proc: AcpV2Session;
  runtimeSessionId: string;
  running: boolean;
  state: string;
  starting: boolean;
  closed: boolean;
  queue: QueuedInput[];
  activeTurn?: ActiveTurn;
  assistant: Map<string, string>;
  assistantOrder: string[];
  currentAssistantId?: string;
  turnSeq: number;
  configOptions: any[];
  steeringSupported: boolean;
}

class AsyncQueue<T> {
  private values: T[] = [];
  private waiters: Array<(result: IteratorResult<T>) => void> = [];
  private done = false;
  push(value: T): void {
    if (this.done) return;
    const waiter = this.waiters.shift();
    if (waiter) waiter({ value, done: false }); else this.values.push(value);
  }
  end(): void {
    if (this.done) return; this.done = true;
    while (this.waiters.length) this.waiters.shift()!({ value: undefined as any, done: true });
  }
  async *[Symbol.asyncIterator](): AsyncIterator<T> {
    for (;;) {
      if (this.values.length) { yield this.values.shift()!; continue; }
      if (this.done) return;
      const next = await new Promise<IteratorResult<T>>(resolve => this.waiters.push(resolve));
      if (next.done) return;
      yield next.value;
    }
  }
}

function textFromContent(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map(textFromContent).join('');
  if (content && typeof content === 'object') {
    const block = content as any;
    if (block.type === 'text' && typeof block.text === 'string') return block.text;
    if (Array.isArray(block.content)) return textFromContent(block.content);
  }
  return '';
}

function errorCode(error: unknown, fallback: string): string {
  const code = (error as any)?.code;
  return typeof code === 'string' && code ? code : fallback;
}

export class AcpRuntimeManager {
  readonly profiles: AcpRuntimeProfiles;
  private readonly rootDir: string;
  private readonly attachments?: AttachmentBridge | null;
  private readonly sessions = new Map<string, LiveSession>();
  private readonly journals = new Map<string, Journal>();
  private readonly pendingPermissions = new Map<string, PendingPermission>();
  private readonly interactionSubscribers = new Set<AsyncQueue<any>>();
  private readonly decisions = new Map<string, { hash: string; status: 'settled' }>();
  private toolServer?: http.Server;
  private toolUrl?: string;
  private toolSecret = randomUUID();
  private readonly mcpServerPathOverride?: string;
  private readonly env?: NodeJS.ProcessEnv;
  private disposed = false;

  constructor(private readonly options: AcpRuntimeManagerOptions) {
    this.rootDir = options.rootDir;
    this.attachments = options.attachments;
    this.profiles = options.profiles || new AcpRuntimeProfiles({ rootDir: options.rootDir, env: options.env });
    this.mcpServerPathOverride = options.mcpServerPath;
    this.env = options.env;
  }

  async runtimeCatalog(): Promise<RuntimeCatalog> { return await this.profiles.catalog(); }
  async runtimes(): Promise<RuntimeCatalog> { return await this.profiles.catalog(); }
  async prepareRuntime(runtime: string, confirmed: boolean): Promise<RuntimeInfo> {
    if (!ACP_RUNTIME_IDS.includes(runtime as AcpRuntimeId)) throw new Error('不支持的执行运行时。');
    return await this.profiles.prepare(runtime as AcpRuntimeId, { confirmed });
  }

  private journalPath(studioSessionId: string): string {
    return path.join(this.rootDir, 'sessions', studioSessionId, '.creator-studio', 'runtime-events.ndjson');
  }

  private journal(studioSessionId: string): Journal {
    let journal = this.journals.get(studioSessionId);
    if (journal) return journal;
    const events: JournalEvent[] = [];
    try {
      const raw = readFileSync(this.journalPath(studioSessionId), 'utf8');
      for (const line of raw.split('\n')) {
        if (!line.trim()) continue;
        try { const event = JSON.parse(line) as JournalEvent; if (Number.isSafeInteger(event.seq) && typeof event.type === 'string') events.push(event); } catch { /* ignore a torn tail */ }
      }
    } catch { /* no journal yet */ }
    events.sort((a, b) => a.seq - b.seq);
    journal = { events, seq: events.at(-1)?.seq ?? 0, subscribers: new Set() };
    this.journals.set(studioSessionId, journal);
    return journal;
  }

  private appendEvent(studioSessionId: string, type: string, data: any): JournalEvent {
    const journal = this.journal(studioSessionId);
    const event: JournalEvent = { seq: ++journal.seq, type, data };
    journal.events.push(event);
    try {
      const file = this.journalPath(studioSessionId);
      mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
      appendFileSync(file, JSON.stringify(event) + '\n', { encoding: 'utf8', mode: 0o600 });
    } catch { /* history stays in memory if the disk append fails */ }
    for (const subscriber of journal.subscribers) subscriber.push({ type: 'event', event });
    return event;
  }

  private stateOf(live?: LiveSession): any {
    return {
      running: live?.running === true,
      queue: (live?.queue ?? []).map(item => ({ id: item.id, placement: 'queued', content: item.chatContent })),
      pendingInput: [],
    };
  }

  private broadcastState(studioSessionId: string): void {
    const journal = this.journal(studioSessionId);
    const state = this.stateOf(this.sessions.get(studioSessionId));
    for (const subscriber of journal.subscribers) subscriber.push({ type: 'state', ...state });
  }

  async sessionState(studioSessionId: string): Promise<any> {
    return this.stateOf(this.sessions.get(studioSessionId));
  }

  async sessionEvents(studioSessionId: string, beforeSeq?: number, maxMessages = 100): Promise<any> {
    const journal = this.journal(studioSessionId);
    let events = journal.events;
    if (beforeSeq !== undefined) events = events.filter(event => event.seq < beforeSeq);
    const page = events.slice(-Math.max(1, maxMessages));
    return { records: page.map(event => ({ type: 'event', event })), hasMore: events.length > page.length };
  }

  async *sessionFollow(studioSessionId: string, signal?: AbortSignal): AsyncIterable<any> {
    if (signal?.aborted) return;
    const journal = this.journal(studioSessionId);
    const subscriber = new AsyncQueue<any>();
    journal.subscribers.add(subscriber);
    const stop = () => subscriber.end();
    signal?.addEventListener('abort', stop, { once: true });
    try {
      const recent = journal.events.slice(-15);
      const live = this.sessions.get(studioSessionId);
      yield {
        type: 'snapshot',
        records: recent.map(event => ({ type: 'event', event })),
        hasMore: journal.events.length > recent.length,
        cursor: journal.seq,
        ...this.stateOf(live),
        state: this.stateOf(live),
      };
      for await (const frame of subscriber) {
        if (signal?.aborted) break;
        yield frame;
      }
    } finally {
      signal?.removeEventListener('abort', stop);
      journal.subscribers.delete(subscriber);
      subscriber.end();
    }
  }

  async *interactionStream(signal?: AbortSignal): AsyncIterable<any> {
    if (signal?.aborted) return;
    const subscriber = new AsyncQueue<any>();
    this.interactionSubscribers.add(subscriber);
    const stop = () => subscriber.end();
    signal?.addEventListener('abort', stop, { once: true });
    try {
      for (const pending of this.pendingPermissions.values()) subscriber.push({ type: 'interaction', interaction: pending.interaction });
      for await (const frame of subscriber) {
        if (signal?.aborted) break;
        yield frame;
      }
    } finally {
      signal?.removeEventListener('abort', stop);
      this.interactionSubscribers.delete(subscriber);
      subscriber.end();
    }
  }

  hasActiveWork(): boolean {
    for (const live of this.sessions.values()) {
      if (live.running || live.activeTurn || live.queue.length) return true;
    }
    return this.pendingPermissions.size > 0;
  }

  hasLiveSession(studioSessionId: string): boolean {
    const live = this.sessions.get(studioSessionId);
    return Boolean(live && !live.closed && live.proc.alive);
  }

  private async ensureSession(binding: LiveBinding): Promise<LiveSession> {
    if (this.disposed) throw new AgentSessionError('ACP 运行时正在关闭。', 'RUNTIME_UNAVAILABLE');
    const studioSessionId = binding.sessionId;
    const existing = this.sessions.get(studioSessionId);
    if (existing && !existing.closed && existing.proc.alive) return existing;
    const runtime = (binding.runtime || binding.spec.runtime) as AcpRuntimeId;
    const def = ACP_ADAPTERS[runtime];
    if (!def) throw new AgentSessionError('不支持的 ACP 运行时。', 'RUNTIME_UNAVAILABLE');
    const info = await this.profiles.status(runtime);
    if (!info.available) throw new AgentSessionError(info.message || `${def.name} 运行时尚未准备；请在远端配置页准备运行时。`, 'RUNTIME_UNAVAILABLE');
    await mkdir(binding.cwd, { recursive: true, mode: 0o700 });
    const cwd = await realpath(binding.cwd);
    const spec = binding.spec;
    const skills = spec.skills ?? [];
    const mounted = await syncBotSkills(cwd, skills, runtime);
    if (skills.length && !mounted) throw new AgentSessionError('无法把 Bot 绑定的 Skill 挂载到 ACP 会话工作区。', 'SKILL_MOUNT_FAILED');
    const systemPrompt = buildBotConversationSystemPrompt({ role: spec.role, skills, nativeSkills: true, runtime });
    const mcpServers = await this.mcpServerConfig(studioSessionId);
    const env = await this.profiles.sessionEnv(runtime);
    const adapterEntry = this.profiles.adapterEntry(runtime);
    if (!existsSync(adapterEntry)) throw new AgentSessionError(`${def.name} ACP 2.0 适配器未安装。`, 'RUNTIME_UNAVAILABLE');
    let live!: LiveSession;
    const createSession = this.options.createSession ?? ((options: any) => new AcpV2Session(options));
    const proc = createSession({
      runtime, adapterEntry, env,
      onUpdate: (update: any) => { if (live) this.handleUpdate(live, update); },
      onPermission: (params: any) => this.handlePermission(live, params),
      onExit: (error: Error) => { if (live) this.handleExit(live, error); },
    });
    live = {
      studioSessionId, runtime, binding, spec, cwd, proc,
      runtimeSessionId: binding.runtimeSessionId || '',
      running: false, state: 'idle', starting: true, closed: false,
      queue: [], assistant: new Map(), assistantOrder: [], turnSeq: this.journal(studioSessionId).events.filter(event => event.type === 'turn/start').length,
      configOptions: [], steeringSupported: false,
    };
    this.sessions.set(studioSessionId, live);
    let started;
    try {
      started = await proc.start({ cwd, sessionId: binding.runtimeSessionId || undefined, systemPrompt, mcpServers });
    } catch (error) {
      live.closed = true; this.sessions.delete(studioSessionId);
      try { await proc.close(); } catch { /* ignore */ }
      const message = error instanceof Error ? error.message : String(error);
      throw new AgentSessionError(binding.runtimeSessionId ? `无法恢复 ${def.name} 会话：${message}` : `无法启动 ${def.name} 会话：${message}`, binding.runtimeSessionId ? 'SESSION_RESUME_FAILED' : 'SESSION_START_FAILED');
    }
    live.runtimeSessionId = started.sessionId;
    live.configOptions = started.configOptions;
    live.steeringSupported = started.initialize?._meta?.steering?.supported === true;
    const parsed = parseConfigOptions(started.configOptions, runtime);
    const stored = await this.profiles.sessionConfig(runtime);
    const config = binding.spec.runtimeConfig || {};
    const configIds = { ...(stored?.configIds || {}), ...parsed.configIds };
    const wanted: Array<{ key: 'model' | 'effort' | 'mode'; value?: string }> = [
      { key: 'model', value: config.model || stored?.defaultModelId || parsed.defaultModelId },
      { key: 'effort', value: config.reasoningEffort || stored?.defaultEffort || parsed.defaultEffort },
      { key: 'mode', value: config.mode || stored?.defaultMode || parsed.defaultMode },
    ];
    try {
      for (const item of wanted) {
        const configId = configIds[item.key];
        if (!configId || !item.value) continue;
        const option = live.configOptions.find((entry: any) => entry?.configId === configId);
        if (option && String(option.currentValue ?? '') === String(item.value)) continue;
        const response = await proc.setConfigOption(configId, item.value);
        if (Array.isArray(response?.configOptions)) live.configOptions = response.configOptions;
      }
    } catch (error) {
      live.closed = true; this.sessions.delete(studioSessionId);
      try { await proc.close(); } catch { /* ignore */ }
      throw new AgentSessionError(`无法应用 ${def.name} 会话配置：${error instanceof Error ? error.message : String(error)}`, binding.runtimeSessionId ? 'SESSION_RESUME_FAILED' : 'SESSION_START_FAILED');
    }
    live.starting = false;
    binding.runtime = runtime;
    binding.runtimeSessionId = live.runtimeSessionId;
    binding.runtimeReady = true;
    this.options.onBindingUpdate?.(binding);
    this.broadcastState(studioSessionId);
    return live;
  }

  private flushAssistant(live: LiveSession, messageId?: string): void {
    const ids = messageId ? [messageId] : [...live.assistantOrder];
    for (const id of ids) {
      const text = live.assistant.get(id);
      live.assistant.delete(id);
      live.assistantOrder = live.assistantOrder.filter(item => item !== id);
      if (text && text.trim()) this.appendEvent(live.studioSessionId, 'assistant/message', { message: { content: [{ type: 'text', text }] } });
    }
    if (!messageId) live.currentAssistantId = undefined;
    else if (live.currentAssistantId === messageId) live.currentAssistantId = undefined;
  }

  private updateAssistant(live: LiveSession, messageId: string, text: string, replace = false): void {
    if (live.currentAssistantId && live.currentAssistantId !== messageId) this.flushAssistant(live, live.currentAssistantId);
    if (!live.assistant.has(messageId)) { live.assistant.set(messageId, ''); live.assistantOrder.push(messageId); }
    live.assistant.set(messageId, replace ? text : (live.assistant.get(messageId) || '') + text);
    live.currentAssistantId = messageId;
  }

  private handleUpdate(live: LiveSession, update: any): void {
    if (!update || live.closed) return;
    const type = update.sessionUpdate;
    if (type === 'state_update') {
      const state = String(update.state || 'idle');
      live.state = state;
      if (state === 'idle') {
        if (live.activeTurn && !live.activeTurn.started) { live.activeTurn.pendingIdle = update; return; }
        this.finalizeTurn(live, update);
      } else {
        live.running = true;
        this.broadcastState(live.studioSessionId);
      }
      return;
    }
    if (type === 'agent_message_chunk') {
      const messageId = String(update.messageId || live.activeTurn?.inputId || 'assistant');
      this.updateAssistant(live, messageId, textFromContent(update.content));
      return;
    }
    if (type === 'agent_message') {
      const messageId = String(update.messageId || live.activeTurn?.inputId || 'assistant');
      if (update.content !== undefined) this.updateAssistant(live, messageId, textFromContent(update.content), true);
      return;
    }
    if (type === 'config_option_update' && Array.isArray(update.configOptions)) {
      live.configOptions = update.configOptions;
      return;
    }
    // user_message / user_message_chunk are emitted by Studio from its own input;
    // tool, thought, usage, plan and command updates stay out of the chat projection.
  }

  private finalizeTurn(live: LiveSession, update: any): void {
    const turn = live.activeTurn;
    if (!turn) { live.running = false; live.state = 'idle'; this.broadcastState(live.studioSessionId); return; }
    this.flushAssistant(live);
    const stopReason = typeof update?.stopReason === 'string' ? update.stopReason : '';
    const failure = update?.error;
    const reason = failure || stopReason === 'error'
      ? { kind: 'error', error: { message: String(failure?.message || failure?.code || 'ACP 会话执行失败'), ...(typeof failure?.code === 'string' ? { code: failure.code } : {}) } }
      : stopReason === 'cancelled' ? { kind: 'cancelled' } : { kind: 'completed', ...(stopReason ? { stopReason } : {}) };
    if (turn.started) this.appendEvent(live.studioSessionId, 'turn/end', { turn: turn.turn, reason });
    live.activeTurn = undefined;
    live.running = false; live.state = 'idle';
    turn.resolveIdle();
    this.broadcastState(live.studioSessionId);
    if (live.queue.length && !live.closed) void this.startNextQueued(live);
  }

  private async contentForInput(live: LiveSession, input: RuntimeOutbox): Promise<{ blocks: any[]; chatContent: any[] }> {
    const blocks: any[] = [{ type: 'text', text: input.text }];
    const chatContent: any[] = [{ type: 'text', text: input.text }];
    for (const attachment of input.attachments ?? []) {
      if (attachment.kind === 'image' && attachment.image) {
        chatContent.push({ type: 'image', attachment: { name: attachment.name } });
        let embedded = false;
        try {
          const hostPath = this.attachments?.imageHostPath?.(attachment.image);
          if (hostPath && existsSync(hostPath)) {
            const bytes = await readFile(hostPath);
            if (bytes.length <= 32 * 1024 * 1024) { blocks.push({ type: 'image', mimeType: attachment.image.mediaType, data: bytes.toString('base64') }); embedded = true; }
          }
        } catch { /* fall back to a text note */ }
        if (!embedded) blocks.push({ type: 'text', text: `[图片附件：${attachment.name}] 无法内嵌到当前 ACP 会话，请让用户重新上传或提供文件路径。` });
      } else if (attachment.kind === 'file' && attachment.file) {
        chatContent.push({ type: 'file', attachment: { name: attachment.name } });
        let copied = false;
        try {
          const hostPath = this.attachments?.fileHostPath?.(attachment.file);
          if (hostPath && existsSync(hostPath)) {
            const dir = path.join(live.cwd, '.creator-studio', 'attachments');
            await mkdir(dir, { recursive: true, mode: 0o700 });
            const safe = `${randomUUID().slice(0, 8)}-${path.basename(attachment.name).replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120) || 'attachment'}`;
            const target = path.join(dir, safe);
            await copyFile(hostPath, target);
            blocks.push({ type: 'resource_link', uri: pathToFileURL(target).href, name: attachment.name, mimeType: 'application/octet-stream' });
            blocks.push({ type: 'text', text: `[附件文件] ${attachment.name} 已保存到当前会话工作区：${target}` });
            copied = true;
          }
        } catch { /* fall back to a text note */ }
        if (!copied) blocks.push({ type: 'text', text: `[附件文件：${attachment.name}] 无法复制到当前 ACP 会话，请让用户重新上传。` });
      }
    }
    return { blocks, chatContent };
  }

  private async startTurn(live: LiveSession, input: QueuedInput): Promise<{ accepted: true; messageId: string }> {
    if (live.closed) throw new AgentSessionError('ACP 会话已关闭。', 'SESSION_CLOSED');
    let resolveIdle!: () => void;
    const idle = new Promise<void>(resolve => { resolveIdle = resolve; });
    const turn: ActiveTurn = { inputId: input.id, turn: ++live.turnSeq, started: false, accepted: false, resolveIdle, idle };
    live.activeTurn = turn;
    let accepted;
    try {
      accepted = await live.proc.prompt(input.blocks, input.id);
    } catch (error) {
      if (live.activeTurn === turn) live.activeTurn = undefined;
      if (live.state === 'idle') live.running = false;
      this.broadcastState(live.studioSessionId);
      throw error;
    }
    if (live.activeTurn !== turn) {
      // A state_update idle arrived and finalized this turn while the request was in flight.
      turn.resolveIdle();
      return { accepted: true, messageId: accepted.messageId };
    }
    turn.started = true; turn.accepted = true; turn.messageId = accepted.messageId;
    this.appendEvent(live.studioSessionId, 'user/message', { id: input.id, role: 'user', source: { kind: 'user' }, content: input.chatContent });
    this.appendEvent(live.studioSessionId, 'turn/start', { turn: turn.turn });
    live.running = true; live.state = 'running';
    this.broadcastState(live.studioSessionId);
    if (turn.pendingIdle) { const pending = turn.pendingIdle; turn.pendingIdle = undefined; this.finalizeTurn(live, pending); }
    return { accepted: true, messageId: accepted.messageId };
  }

  private async startNextQueued(live: LiveSession): Promise<void> {
    if (live.closed || live.activeTurn || !live.queue.length) return;
    const input = live.queue.shift()!;
    try { await this.startTurn(live, input); }
    catch (error) {
      this.appendEvent(live.studioSessionId, 'user/message', { id: input.id, role: 'user', source: { kind: 'user' }, content: input.chatContent });
      this.appendEvent(live.studioSessionId, 'turn/start', { turn: ++live.turnSeq });
      this.appendEvent(live.studioSessionId, 'turn/end', { turn: live.turnSeq, reason: { kind: 'error', error: { message: error instanceof Error ? error.message : String(error) } } });
      this.broadcastState(live.studioSessionId);
      if (live.queue.length && !live.closed) void this.startNextQueued(live);
    }
  }

  async enqueuePrompt(binding: LiveBinding, input: RuntimeOutbox): Promise<{ queued: boolean; accepted: boolean }> {
    const live = await this.ensureSession(binding);
    const content = await this.contentForInput(live, input);
    const queued: QueuedInput = { id: input.inputId, text: input.text, attachments: input.attachments, chatContent: content.chatContent, blocks: content.blocks };
    if (live.activeTurn || live.running) {
      live.queue.push(queued);
      this.broadcastState(live.studioSessionId);
      return { queued: true, accepted: true };
    }
    await this.startTurn(live, queued);
    return { queued: false, accepted: true };
  }

  async updateQueue(studioSessionId: string, itemId: string, action: { kind: 'steer' | 'remove' }): Promise<{ accepted: true }> {
    const live = this.sessions.get(studioSessionId);
    const index = live?.queue.findIndex(item => item.id === itemId) ?? -1;
    if (!live || index < 0) throw Object.assign(new Error('这条待发送消息已被处理或移除。'), { code: 'QUEUE_ITEM_NOT_FOUND' });
    if (action.kind === 'remove') {
      live.queue.splice(index, 1);
      this.options.onInputCut?.(itemId);
      this.broadcastState(studioSessionId);
      return { accepted: true };
    }
    if (!live.running || !live.steeringSupported) throw Object.assign(new Error('当前轮次无法立即追加，消息仍在待发送队列。'), { code: 'STEER_UNAVAILABLE' });
    const item = live.queue[index];
    try {
      await live.proc.steer(item.blocks);
    } catch {
      throw Object.assign(new Error('当前轮次无法立即追加，消息仍在待发送队列。'), { code: 'STEER_UNAVAILABLE' });
    }
    live.queue.splice(index, 1);
    this.appendEvent(studioSessionId, 'user/message', { id: item.id, role: 'user', source: { kind: 'user' }, content: item.chatContent });
    this.broadcastState(studioSessionId);
    return { accepted: true };
  }

  async clearQueue(studioSessionId: string): Promise<{ queueCleared: true }> {
    const live = this.sessions.get(studioSessionId);
    if (live) {
      for (const item of live.queue.splice(0)) this.options.onInputCut?.(item.id);
      this.broadcastState(studioSessionId);
    }
    return { queueCleared: true };
  }

  async cancel(studioSessionId: string, options: { clearQueue?: boolean } = {}): Promise<{ stopped: boolean; idle: boolean }> {
    const live = this.sessions.get(studioSessionId);
    if (!live || live.closed) return { stopped: true, idle: true };
    this.settlePendingPermissions(live);
    if (options.clearQueue) for (const item of live.queue.splice(0)) this.options.onInputCut?.(item.id);
    const turn = live.activeTurn;
    if (!turn && !live.running) { this.broadcastState(studioSessionId); return { stopped: true, idle: true }; }
    try { await live.proc.cancel(); } catch { /* result may still be unknown */ }
    if (turn) {
      const settled = await Promise.race([turn.idle.then(() => true), new Promise<boolean>(resolve => setTimeout(() => resolve(false), 15000))]);
      return { stopped: settled, idle: settled };
    }
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline && live.running && !live.closed) await new Promise(resolve => setTimeout(resolve, 100));
    return { stopped: !live.running || live.closed, idle: !live.running || live.closed };
  }

  private handleExit(live: LiveSession, error: Error): void {
    if (live.closed) return;
    live.closed = true;
    this.settlePendingPermissions(live);
    const turn = live.activeTurn;
    if (turn) {
      this.flushAssistant(live);
      if (turn.started) this.appendEvent(live.studioSessionId, 'turn/end', { turn: turn.turn, reason: { kind: 'error', error: { message: error.message, code: errorCode(error, 'ADAPTER_EXIT') } } });
      live.activeTurn = undefined; turn.resolveIdle();
    }
    live.running = false; live.state = 'idle';
    for (const item of live.queue.splice(0)) this.options.onInputCut?.(item.id);
    this.sessions.delete(live.studioSessionId);
    this.broadcastState(live.studioSessionId);
  }

  private settlePendingPermissions(live: LiveSession): void {
    const pending = [...this.pendingPermissions.values()].filter(item => item.live === live);
    for (const item of pending) {
      this.pendingPermissions.delete(item.eventId);
      item.resolve({ outcome: { outcome: 'cancelled' } });
      this.emitInteraction({ type: 'cancel', eventId: item.eventId });
    }
  }

  private emitInteraction(frame: any): void { for (const subscriber of this.interactionSubscribers) subscriber.push(frame); }

  private async handlePermission(live: LiveSession, params: any): Promise<any> {
    const eventId = `acp-${randomUUID()}`;
    const toolCall = params?.subject?.type === 'tool_call' ? params.subject.toolCall : undefined;
    const command = params?.subject?.type === 'command' ? params.subject.command : undefined;
    const toolName = String(params?.title || toolCall?.title || toolCall?.name || command || '工具调用');
    const request: Record<string, unknown> = {
      toolName,
      ...(typeof params?.title === 'string' ? { title: params.title } : {}),
      ...(typeof params?.description === 'string' ? { description: params.description } : {}),
      ...(toolCall ? { toolCall } : {}),
      ...(command ? { command, cwd: params.subject.cwd } : {}),
      options: Array.isArray(params?.options) ? params.options : [],
    };
    const interaction = {
      eventId, agentId: live.studioSessionId, event: 'approval/request', request,
      generation: 1, bootId: this.options.bootId?.(), source: 'studio',
    };
    return await new Promise(resolve => {
      this.pendingPermissions.set(eventId, { eventId, interaction, resolve, live });
      this.emitInteraction({ type: 'interaction', interaction });
    });
  }

  async answerInteraction(eventId: string, outcome: unknown, decisionId: string): Promise<{ settled: true }> {
    if (outcome !== 'allowed-once' && outcome !== 'rejected') throw Object.assign(new Error('不支持的权限回答。'), { code: 'VALIDATION_ERROR' });
    const hash = createHash('sha256').update(JSON.stringify([decisionId, outcome])).digest('hex');
    const previous = this.decisions.get(eventId);
    if (previous) { if (previous.hash !== hash) throw Object.assign(new Error('同一权限请求的回答不一致。'), { code: 'OPERATION_CONFLICT' }); return { settled: true }; }
    const pending = this.pendingPermissions.get(eventId);
    if (!pending) throw Object.assign(new Error('权限请求已过期，请刷新。'), { code: 'EXPIRED_EVENT' });
    const options: any[] = Array.isArray(pending.interaction.request.options) ? pending.interaction.request.options : [];
    const selected = outcome === 'allowed-once'
      ? options.find(option => option?.kind === 'allow_once')
      : options.find(option => option?.kind === 'reject_once');
    const response = selected ? { outcome: { outcome: 'selected', optionId: selected.optionId } } : { outcome: { outcome: 'cancelled' } };
    this.decisions.set(eventId, { hash, status: 'settled' });
    this.pendingPermissions.delete(eventId);
    pending.resolve(response);
    this.emitInteraction({ type: 'cancel', eventId });
    return { settled: true };
  }

  private async ensureToolServer(): Promise<void> {
    if (this.toolUrl) return;
    const server = http.createServer(async (req, res) => {
      const reply = (status: number, value: unknown) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(value)); };
      try {
        if (req.method !== 'POST' || req.url !== '/tool') { reply(404, { ok: false, error: { message: 'not found' } }); return; }
        const chunks: Buffer[] = []; let bytes = 0;
        for await (const chunk of req) { const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk); bytes += buffer.length; if (bytes > 4 * 1024 * 1024) { reply(413, { ok: false, error: { message: 'payload too large' } }); return; } chunks.push(buffer); }
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
        const sessionId = typeof body.sessionId === 'string' ? body.sessionId : '';
        const token = typeof req.headers.authorization === 'string' ? req.headers.authorization.replace(/^Bearer\s+/i, '') : '';
        const expected = createHash('sha256').update(`${this.toolSecret}:${sessionId}`).digest('hex');
        if (!sessionId || token !== expected) { reply(403, { ok: false, error: { message: 'forbidden' } }); return; }
        if (!this.hasLiveSession(sessionId)) { reply(409, { ok: false, error: { message: '会话未运行' } }); return; }
        if (!this.options.onToolCall) { reply(500, { ok: false, error: { message: '工具回调未配置' } }); return; }
        const name = String(body.name || ''); const args = body.args ?? {}; const callId = String(body.callId || randomUUID());
        try { const result = await this.options.onToolCall(sessionId, name, args, callId); reply(200, { ok: true, result }); }
        catch (error) { reply(200, { ok: false, error: { message: error instanceof Error ? error.message : String(error), code: errorCode(error, 'TOOL_FAILED') } }); }
      } catch (error) { reply(400, { ok: false, error: { message: error instanceof Error ? error.message : String(error) } }); }
    });
    await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve()); });
    const address = server.address(); if (!address || typeof address === 'string') throw new Error('无法启动 Studio MCP 工具服务。');
    this.toolServer = server; this.toolUrl = `http://127.0.0.1:${address.port}/tool`;
  }

  private async mcpServerConfig(studioSessionId: string): Promise<any[]> {
    const script = this.mcpServerPathOverride || this.profiles.mcpServerPath();
    if (!script || !existsSync(script)) throw new AgentSessionError('Studio MCP Server 脚本缺失，无法向 ACP 会话提供任务书与完成工具。', 'MCP_SERVER_UNAVAILABLE');
    await this.ensureToolServer();
    const token = createHash('sha256').update(`${this.toolSecret}:${studioSessionId}`).digest('hex');
    return [{
      type: 'stdio', name: 'creator-studio', command: process.execPath, args: [script],
      env: [
        { name: 'CS_MCP_URL', value: this.toolUrl },
        { name: 'CS_MCP_TOKEN', value: token },
        { name: 'CS_MCP_SESSION', value: studioSessionId },
      ],
    }];
  }

  async shutdown(): Promise<void> {
    this.disposed = true;
    for (const live of [...this.sessions.values()]) { live.closed = true; try { await live.proc.close(); } catch { /* ignore */ } }
    this.sessions.clear();
    for (const pending of [...this.pendingPermissions.values()]) { pending.resolve({ outcome: { outcome: 'cancelled' } }); }
    this.pendingPermissions.clear();
    for (const subscriber of this.interactionSubscribers) subscriber.end();
    this.interactionSubscribers.clear();
    for (const journal of this.journals.values()) for (const subscriber of journal.subscribers) subscriber.end();
    this.journals.clear();
    if (this.toolServer) { const server = this.toolServer; this.toolServer = undefined; await new Promise<void>(resolve => { server.close(() => resolve()); setTimeout(resolve, 1000).unref?.(); }); }
  }

  dispose(): void { void this.shutdown(); }
}
