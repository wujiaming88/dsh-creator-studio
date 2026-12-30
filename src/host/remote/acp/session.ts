import { spawn, type ChildProcess } from 'node:child_process';
import { Readable, Writable } from 'node:stream';
import { client, ndJsonStream } from '@agentclientprotocol/sdk/experimental/v2/unstable';

export interface AcpV2SessionOptions {
  runtime: string;
  adapterEntry: string;
  env: NodeJS.ProcessEnv;
  onUpdate: (update: any) => void;
  onPermission: (params: any) => Promise<any>;
  onExit: (error: Error) => void;
  onStderr?: (chunk: string) => void;
}

export interface AcpV2StartInput {
  cwd: string;
  sessionId?: string;
  systemPrompt?: string;
  mcpServers: any[];
}

export interface AcpV2StartResult {
  sessionId: string;
  configOptions: any[];
  capabilities: any;
  initialize: any;
  resumed: boolean;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`${label} 超时`)), ms); }),
  ]).finally(() => { if (timer) clearTimeout(timer); });
}

/** One ACP 2.0 adapter process and its single Studio session. */
export class AcpV2Session {
  private child?: ChildProcess;
  private conn?: any;
  private closing = false;
  private exited = false;
  private stderr = '';
  sessionId = '';
  configOptions: any[] = [];
  capabilities: any = {};
  initialize: any = {};
  protocolVersion = 0;

  constructor(private readonly options: AcpV2SessionOptions) {}

  get stderrTail(): string { return this.stderr.slice(-3000); }
  get alive(): boolean { return Boolean(this.child && !this.exited && !this.closing); }

  async start(input: AcpV2StartInput): Promise<AcpV2StartResult> {
    if (this.child) throw new Error('ACP 会话已经启动。');
    const child = spawn(process.execPath, [this.options.adapterEntry], {
      cwd: input.cwd,
      env: this.options.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    this.child = child;
    child.stderr?.on('data', chunk => {
      const text = String(chunk);
      this.stderr = (this.stderr + text).slice(-12000);
      this.options.onStderr?.(text);
    });
    child.on('error', error => this.handleExit(new Error(`ACP 适配器启动失败：${error.message}`)));
    child.on('exit', (code, signal) => {
      if (!this.closing) this.handleExit(new Error(`ACP 适配器退出（code=${code}, signal=${signal}）${this.stderr.trim() ? `：${this.stderr.trim().slice(-1000)}` : ''}`));
      else this.exited = true;
    });
    const stream = ndJsonStream(Writable.toWeb(child.stdin), Readable.toWeb(child.stdout) as any);
    const app = client({ name: 'creator-studio' })
      .onRequest('session/request_permission', async ({ params }: any) => {
        try { return await this.options.onPermission(params); }
        catch { return { outcome: { outcome: 'cancelled' } }; }
      })
      .onRequest('elicitation/create', async () => ({ action: 'decline' }))
      .onRequest('*', async ({ method }: any) => { throw new Error(`不支持的 ACP 客户端请求：${method}`); })
      .onNotification('session/update', ({ params }: any) => {
        if (!this.closing) this.options.onUpdate(params?.update);
      });
    const conn = app.connect(stream);
    this.conn = conn;
    const agent = conn.agent as any;
    const init: any = await withTimeout(agent.request('initialize', {
      protocolVersion: 2,
      info: { name: 'creator-studio', version: '0.29.3' },
      capabilities: {},
    }), 60000, 'ACP initialize');
    this.initialize = init;
    this.capabilities = init?.capabilities || {};
    this.protocolVersion = Number(init?.protocolVersion || 0);
    if (this.protocolVersion !== 2) throw new Error(`ACP 2.0 协商失败（收到协议版本 ${String(init?.protocolVersion)}）`);
    const systemPrompt = input.systemPrompt ? { mode: 'append', content: [{ type: 'text', text: input.systemPrompt }] } : undefined;
    let response: any;
    if (input.sessionId) {
      response = await withTimeout(agent.request('session/resume', {
        sessionId: input.sessionId,
        cwd: input.cwd,
        mcpServers: input.mcpServers || [],
        ...(systemPrompt ? { systemPrompt } : {}),
      }), 90000, 'ACP session/resume');
      if (String(response?.sessionId ?? input.sessionId) !== input.sessionId) throw new Error('ACP 会话恢复返回了不同的 sessionId。');
      this.sessionId = input.sessionId;
    } else {
      response = await withTimeout(agent.request('session/new', {
        cwd: input.cwd,
        mcpServers: input.mcpServers || [],
        ...(systemPrompt ? { systemPrompt } : {}),
      }), 90000, 'ACP session/new');
      if (typeof response?.sessionId !== 'string' || !response.sessionId) throw new Error('ACP 2.0 会话没有返回 sessionId。');
      this.sessionId = response.sessionId;
    }
    this.configOptions = Array.isArray(response?.configOptions) ? response.configOptions : [];
    return { sessionId: this.sessionId, configOptions: this.configOptions, capabilities: this.capabilities, initialize: init, resumed: Boolean(input.sessionId) };
  }

  private handleExit(error: Error): void {
    if (this.exited) return;
    this.exited = true;
    try { this.conn?.close?.(); } catch { /* ignore */ }
    this.options.onExit(error);
  }

  private async request(method: string, params: any, timeoutMs: number): Promise<any> {
    if (!this.conn || this.closing || this.exited) throw new Error('ACP 会话尚未就绪或已关闭。');
    return await withTimeout((this.conn.agent as any).request(method, params), timeoutMs, method);
  }

  async prompt(content: any[], idempotencyKey?: string): Promise<{ messageId: string }> {
    const response = await this.request('session/prompt', {
      sessionId: this.sessionId,
      prompt: content,
      ...(idempotencyKey ? { idempotencyKey } : {}),
    }, 30000);
    if (typeof response?.messageId !== 'string' || !response.messageId) throw new Error('ACP 2.0 会话没有确认输入 messageId。');
    return { messageId: response.messageId };
  }

  async cancel(): Promise<void> {
    if (!this.conn || this.closing || this.exited) return;
    await (this.conn.agent as any).notify('session/cancel', { sessionId: this.sessionId });
  }

  async steer(content: any[]): Promise<any> {
    return await this.request('_session/steering', {
      sessionId: this.sessionId,
      prompt: content,
      _meta: { steering: { idleBehavior: 'promptRequired' } },
    }, 30000);
  }

  async setConfigOption(configId: string, value: unknown): Promise<any> {
    return await this.request('session/set_config_option', {
      sessionId: this.sessionId,
      configId,
      ...(typeof value === 'boolean' ? { type: 'boolean', value } : { type: 'id', value: String(value) }),
    }, 30000);
  }

  async setTitle(title: string): Promise<any> {
    return await this.request('session/set_title', { sessionId: this.sessionId, title }, 15000);
  }

  async close(): Promise<void> {
    if (this.closing) return;
    this.closing = true;
    try {
      if (this.conn && this.sessionId && !this.exited) {
        await withTimeout((this.conn.agent as any).request('session/close', { sessionId: this.sessionId }), 5000, 'ACP session/close');
      }
    } catch { /* best effort */ }
    try { this.conn?.close?.(); } catch { /* ignore */ }
    try { this.child?.stdin?.end(); } catch { /* ignore */ }
    await new Promise<void>(resolve => {
      if (!this.child || this.child.exitCode !== null) { resolve(); return; }
      const timer = setTimeout(() => { try { this.child?.kill('SIGKILL'); } catch { /* ignore */ } resolve(); }, 4000);
      this.child.once('exit', () => { clearTimeout(timer); resolve(); });
    });
    this.exited = true;
  }
}
