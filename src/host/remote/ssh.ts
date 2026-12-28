import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process';
import { createServer, connect, type AddressInfo } from 'node:net';
import { Readable } from 'node:stream';

export interface SshExecOptions { stdin?: string | Uint8Array | Readable; timeoutMs?: number; maxOutputBytes?: number; }
export interface SshExecResult { stdout: string; stderr: string; exitCode: number; }
export type SshRunner = (file: string, args: string[], options: SpawnOptions) => ChildProcess;
export interface LoopbackTunnel { url: string; close(): Promise<void>; }
export interface SshTransport { exec(command: string, options?: SshExecOptions): Promise<SshExecResult>; openLoopbackTunnel(remotePort: number): Promise<LoopbackTunnel>; closeLocal(): Promise<void>; }
export class SshError extends Error { constructor(public readonly code: string, message: string) { super(message); this.name = 'SshError'; } }
export function shellQuote(value: string): string { if (value.includes('\0')) throw new SshError('INVALID_INPUT', '命令参数含空字节'); return "'" + value.replace(/'/g, "'\"'\"'") + "'"; }
function positive(value: number, max: number, label: string): number { if (!Number.isInteger(value) || value < 1 || value > max) throw new SshError('INVALID_INPUT', label); return value; }
export class SshConnector implements SshTransport {
  private readonly owned = new Set<ChildProcess>();
  private readonly runner: SshRunner;
  private closed = false;
  private readonly base: string[];
  constructor(options: { sshAlias?: string; sshHost?: string; sshUser?: string; sshPort?: number; sshIdentityFile?: string; connectTimeoutSeconds?: number; runner?: SshRunner }) {
    const timeout = positive(options.connectTimeoutSeconds ?? 15, 300, 'SSH 连接超时无效');
    this.base = ['-o', 'BatchMode=yes', '-o', `ConnectTimeout=${timeout}`, '-o', 'StrictHostKeyChecking=yes'];
    let target: string | undefined;
    // An explicit alias keeps the full OpenSSH config semantics (HostName tokens,
    // ProxyJump, IdentityFile, ...); manual fields are the target only without an alias.
    if (options.sshAlias !== undefined) {
      if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,159}$/.test(options.sshAlias)) throw new SshError('INVALID_INPUT', '需要明确的标准 SSH 别名');
      target = options.sshAlias;
    }
    if (options.sshHost !== undefined) {
      const host = options.sshHost.trim();
      if (!/^(?!-)[A-Za-z0-9_.:%\[\]-]{1,255}$/.test(host)) throw new SshError('INVALID_INPUT', '需要明确的手动 SSH 主机');
      if (target === undefined) target = host;
    }
    if (target === undefined) throw new SshError('INVALID_INPUT', '需要明确的标准 SSH 别名或手动 SSH 主机');
    if (options.sshIdentityFile !== undefined) {
      const identityFile = options.sshIdentityFile.trim();
      if (!identityFile || identityFile.length > 1000 || /[\0\r\n]/.test(identityFile)) throw new SshError('INVALID_INPUT', 'SSH 私钥路径无效');
      this.base.push('-i', identityFile);
    }
    if (options.sshPort !== undefined) this.base.push('-p', String(positive(options.sshPort, 65535, 'SSH 端口无效')));
    if (options.sshUser !== undefined) {
      const user = options.sshUser.trim();
      if (!/^(?!-)[A-Za-z0-9_.-]{1,128}$/.test(user)) throw new SshError('INVALID_INPUT', 'SSH 用户名无效');
      this.base.push('-l', user);
    }
    this.base.push('--', target);
    this.runner = options.runner ?? spawn;
  }
  private launch(extra: string[], command?: string): ChildProcess {
    if (this.closed) throw new SshError('CLOSED', '本地 SSH 连接已关闭');
    const child = this.runner('ssh', [...this.base.slice(0, -2), ...extra, ...this.base.slice(-2), ...(command === undefined ? [] : [command])], { stdio: ['pipe', 'pipe', 'pipe'], shell: false });
    this.owned.add(child); child.once('close', () => this.owned.delete(child)); return child;
  }
  exec(command: string, options: SshExecOptions = {}): Promise<SshExecResult> {
    if (!command || command.includes('\0')) return Promise.reject(new SshError('INVALID_INPUT', 'SSH 命令无效'));
    const timeout = positive(options.timeoutMs ?? 30_000, 900_000, '执行超时无效');
    const max = positive(options.maxOutputBytes ?? 1024 * 1024, 64 * 1024 * 1024, '输出界限无效');
    const child = this.launch([], command);
    return new Promise((resolve, reject) => {
      const out: Buffer[] = [], err: Buffer[] = []; let bytes = 0, failure: Error | undefined;
      const abort = (error: Error) => { if (failure) return; failure = error; child.kill('SIGTERM'); killTimer = setTimeout(() => child.kill('SIGKILL'), 250); killTimer.unref(); if (options.stdin instanceof Readable) options.stdin.unpipe(child.stdin!); child.stdin?.destroy(); };
      let killTimer: NodeJS.Timeout | undefined;
      const timer = setTimeout(() => abort(new SshError('SSH_TIMEOUT', 'SSH 操作超时，远端结果可能未知')), timeout);
      const chunk = (list: Buffer[], data: Buffer | string) => { const b = Buffer.from(data); bytes += b.length; if (bytes > max) abort(new SshError('SSH_OUTPUT_LIMIT', 'SSH 输出超过界限')); else list.push(b); };
      child.stdout?.on('data', data => chunk(out, data)); child.stderr?.on('data', data => chunk(err, data));
      child.once('error', error => { failure = new SshError('SSH_PROCESS_ERROR', error.message); });
      child.stdin?.on('error', error => abort(new SshError('SSH_STDIN_ERROR', error.message)));
      child.once('close', code => { clearTimeout(timer); clearTimeout(killTimer); if (options.stdin instanceof Readable) { options.stdin.unpipe(child.stdin!); options.stdin.off('error', abort); } if (failure) reject(failure); else resolve({ stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8'), exitCode: code ?? 255 }); });
      if (options.stdin instanceof Readable) { options.stdin.once('error', abort); options.stdin.pipe(child.stdin!); } else child.stdin?.end(options.stdin);
    });
  }
  async openLoopbackTunnel(remotePort: number): Promise<LoopbackTunnel> {
    positive(remotePort, 65535, '远端端口无效');
    const port = await new Promise<number>((resolve, reject) => { const server = createServer(); server.once('error', reject); server.listen(0, '127.0.0.1', () => { const p = (server.address() as AddressInfo).port; server.close(error => error ? reject(error) : resolve(p)); }); });
    const child = this.launch(['-N', '-o', 'ExitOnForwardFailure=yes', '-o', 'ServerAliveInterval=15', '-o', 'ServerAliveCountMax=3', '-L', `127.0.0.1:${port}:127.0.0.1:${remotePort}`]);
    child.stdin?.end(); let failed: Error | undefined; let exited = false; let output = 0;
    child.once('error', () => { failed = new SshError('SSH_TUNNEL_FAILED', 'SSH 隧道启动失败'); });
    child.once('close', () => { exited = true; });
    child.stderr?.on('data', data => { output += Buffer.byteLength(data); if (output > 65536) { failed = new SshError('SSH_OUTPUT_LIMIT', 'SSH 隧道输出超限'); child.kill(); } });
    child.stdout?.resume();
    const deadline = Date.now() + 20_000;
    try { while (true) { if (failed || exited || this.closed) throw failed ?? new SshError('SSH_TUNNEL_FAILED', 'SSH 隧道已退出'); if (Date.now() >= deadline) throw new SshError('SSH_TIMEOUT', 'SSH 隧道连接超时'); const ready = await new Promise<boolean>(resolve => { const s = connect({ host: '127.0.0.1', port }); s.setTimeout(100); const done = (ok: boolean) => { s.destroy(); resolve(ok); }; s.once('connect', () => done(true)); s.once('error', () => done(false)); s.once('timeout', () => done(false)); }); if (ready) break; await new Promise(resolve => setTimeout(resolve, 50)); } } catch (error) { await this.stopChild(child); throw error; }
    let closed = false; return { url: `http://127.0.0.1:${port}`, close: async () => { if (closed) return; closed = true; await this.stopChild(child); } };
  }
  private async stopChild(child: ChildProcess): Promise<void> {
    if (!this.owned.has(child)) return;
    await new Promise<void>(resolve => { const timer = setTimeout(() => child.kill('SIGKILL'), 250); timer.unref(); child.once('close', () => { clearTimeout(timer); resolve(); }); child.kill('SIGTERM'); });
  }
  async closeLocal(): Promise<void> { this.closed = true; await Promise.all([...this.owned].map(child => this.stopChild(child))); }
}
export function createSshConnector(options: ConstructorParameters<typeof SshConnector>[0]): SshConnector { return new SshConnector(options); }
