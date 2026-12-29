import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACP_V2_SESSION_PROBE } from '../src/host/remote/acp/probe';

const dirs: string[] = [];
afterEach(async () => { await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true }))); });
async function cwd(): Promise<string> { const dir = await mkdtemp(path.join(tmpdir(), 'cs-acp-probe-')); dirs.push(dir); return dir; }
const adapterEntry = fileURLToPath(new URL('./fixtures/fake-acp-adapter.mjs', import.meta.url));

describe('ACP 2.0 runtime probe', () => {
  it('negotiates protocol 2 and returns session config options and capabilities', async () => {
    const result = await ACP_V2_SESSION_PROBE({ runtime: 'codex', cwd: await cwd(), env: { ...process.env }, adapterEntry });
    expect(result.protocolVersion).toBe(2);
    expect(result.configOptions.map((item: any) => item.configId)).toEqual(['model', 'effort', 'mode']);
    expect(result.capabilities).toMatchObject({ session: expect.any(Object) });
  });
  it('rejects protocol 1 and includes adapter stderr when initialization fails', async () => {
    await expect(ACP_V2_SESSION_PROBE({ runtime: 'codex', cwd: await cwd(), env: { ...process.env, FAKE_ACP_PROTOCOL: '1' }, adapterEntry })).rejects.toThrow('protocol version 2');
    await expect(ACP_V2_SESSION_PROBE({ runtime: 'codex', cwd: await cwd(), env: { ...process.env, FAKE_ACP_EXIT_EARLY: '1' }, adapterEntry })).rejects.toThrow('boot failure');
  });
  it('rejects adapters that do not return a valid session id', async () => {
    await expect(ACP_V2_SESSION_PROBE({ runtime: 'claude-code', cwd: await cwd(), env: { ...process.env, FAKE_ACP_NO_SESSION: '1' }, adapterEntry })).rejects.toThrow();
  });
  it('tolerates omitted config options and declines probe-time permissions, elicitations and unknown requests', async () => {
    const noConfig = await ACP_V2_SESSION_PROBE({ runtime: 'codex', cwd: await cwd(), env: { ...process.env, FAKE_ACP_NO_CONFIG: '1' }, adapterEntry });
    expect(noConfig.configOptions).toEqual([]);
    const dir = await cwd(); const log = path.join(dir, 'probe.log');
    const result = await ACP_V2_SESSION_PROBE({ runtime: 'codex', cwd: dir, env: { ...process.env, FAKE_ACP_PROBE_REQUESTS: '1', FAKE_ACP_PROBE_LOG: log }, adapterEntry });
    expect(result.protocolVersion).toBe(2);
    await new Promise(resolve => setTimeout(resolve, 50));
    const lines = (await readFile(log, 'utf8')).trim().split('\n').map(line => JSON.parse(line));
    const byId = Object.fromEntries(lines.map((line: any) => [line.id, line]));
    expect(byId[9101].result).toEqual({ outcome: { outcome: 'cancelled' } });
    expect(byId[9102].result).toEqual({ action: 'decline' });
    expect(byId[9103].error.data.details).toContain('不支持的 ACP 客户端请求');
  });
});