import { spawn } from 'node:child_process';
import { Readable, Writable } from 'node:stream';
import { client, ndJsonStream } from '@agentclientprotocol/sdk/experimental/v2/unstable';

export interface ProbeCatalog { configOptions: unknown[]; capabilities?: unknown; protocolVersion?: number; }

export interface ProbeInput { runtime: string; cwd: string; env: NodeJS.ProcessEnv; adapterEntry: string; }

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`${label} 超时`)), ms); }),
  ]).finally(() => { if (timer) clearTimeout(timer); });
}

/** Start an ACP 2.0 adapter just long enough to read its session config options. */
export async function ACP_V2_SESSION_PROBE(input: ProbeInput): Promise<ProbeCatalog> {
  const child = spawn(process.execPath, [input.adapterEntry], { cwd: input.cwd, env: input.env, stdio: ['pipe', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr = (stderr + String(chunk)).slice(-4000); });
  const stream = ndJsonStream(Writable.toWeb(child.stdin), Readable.toWeb(child.stdout) as any);
  const app = client({ name: 'creator-studio-probe' })
    .onRequest('session/request_permission', async () => ({ outcome: { outcome: 'cancelled' } }))
    .onRequest('elicitation/create', async () => ({ action: 'decline' }))
    .onRequest('*', async ({ method }) => { throw new Error(`不支持的 ACP 客户端请求：${method}`); })
    .onNotification('session/update', () => {});
  const conn = app.connect(stream);
  let sessionId = '';
  try {
    const init = await withTimeout(conn.agent.request('initialize', { protocolVersion: 2, info: { name: 'creator-studio', version: '0.29.4' }, capabilities: {} }), 60000, 'ACP initialize');
    if ((init as any)?.protocolVersion !== 2) throw new Error(`ACP 2.0 协商失败（收到 ${String((init as any)?.protocolVersion)}）`);
    const started = await withTimeout(conn.agent.request('session/new', { cwd: input.cwd, mcpServers: [] }), 60000, 'ACP session/new');
    sessionId = String((started as any)?.sessionId ?? '');
    if (!sessionId) throw new Error('ACP 2.0 会话没有返回 sessionId');
    return { configOptions: Array.isArray((started as any)?.configOptions) ? (started as any).configOptions : [], capabilities: (init as any)?.capabilities, protocolVersion: 2 };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${message}${stderr.trim() ? `（适配器输出：${stderr.trim().slice(-800)}）` : ''}`);
  } finally {
    if (sessionId) { try { await withTimeout(conn.agent.request('session/close', { sessionId }), 5000, 'ACP session/close'); } catch { /* best effort */ } }
    try { conn.close(); } catch { /* ignore */ }
    try { child.stdin.end(); } catch { /* ignore */ }
    await new Promise<void>(resolve => {
      if (child.exitCode !== null) { resolve(); return; }
      const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch { /* ignore */ } resolve(); }, 3000);
      child.once('exit', () => { clearTimeout(timer); resolve(); });
    });
  }
}
