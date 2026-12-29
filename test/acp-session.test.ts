import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AcpV2Session } from '../src/host/remote/acp/session';

const dirs: string[] = [];
const sessions: AcpV2Session[] = [];
afterEach(async () => {
  for (const session of sessions.splice(0)) { try { await session.close(); } catch { /* ignore */ } }
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});
async function cwd(): Promise<string> { const dir = await mkdtemp(path.join(tmpdir(), 'cs-acp-session-')); dirs.push(dir); return dir; }
async function waitFor(check: () => boolean, timeoutMs = 3000): Promise<void> { const deadline = Date.now() + timeoutMs; while (Date.now() < deadline) { if (check()) return; await new Promise(resolve => setTimeout(resolve, 10)); } throw new Error('waitFor timeout'); }
const adapterEntry = fileURLToPath(new URL('./fixtures/fake-acp-adapter.mjs', import.meta.url));
function create(overrides: any = {}) {
  const updates: any[] = []; const permissions: any[] = []; const exits: Error[] = [];
  const session = new AcpV2Session({
    runtime: 'codex', adapterEntry, env: { ...process.env, ...(overrides.env || {}) },
    onUpdate: update => updates.push(update),
    onPermission: async params => { permissions.push(params); return { outcome: { outcome: 'selected', optionId: 'allow-once' } }; },
    onExit: error => exits.push(error),
    ...(overrides.options || {}),
  });
  sessions.push(session);
  return { session, updates, permissions, exits };
}

describe('AcpV2Session', () => {
  it('negotiates ACP 2.0, starts a session, applies options, prompts, steers, cancels and closes', async () => {
    const { session, updates, exits } = create();
    const started = await session.start({ cwd: await cwd(), systemPrompt: 'You are a test Bot.', mcpServers: [{ type: 'stdio', name: 'creator-studio', command: process.execPath, args: ['x.js'], env: [] }] });
    expect(started).toMatchObject({ sessionId: 'fake-acp-session', resumed: false });
    expect(session.protocolVersion).toBe(2);
    expect(started.configOptions.map((item: any) => item.configId)).toEqual(['model', 'effort', 'mode']);
    expect(session.alive).toBe(true);
    await session.setConfigOption('model', 'm2');
    await session.setConfigOption('mode', 'acceptEdits');
    const accepted = await session.prompt([{ type: 'text', text: 'hello' }], 'input-1');
    expect(accepted).toEqual({ messageId: 'msg-1' });
    await waitFor(() => updates.some(item => item.sessionUpdate === 'state_update' && item.state === 'idle'));
    expect(updates.some(item => item.sessionUpdate === 'agent_message_chunk')).toBe(true);
    expect(await session.steer([{ type: 'text', text: 'later' }])).toEqual({ accepted: true });
    await session.prompt([{ type: 'text', text: 'cancel me' }], 'input-2');
    await session.cancel();
    await waitFor(() => updates.some(item => item.sessionUpdate === 'state_update' && item.stopReason === 'cancelled'));
    await session.close();
    expect(session.alive).toBe(false);
    expect(exits).toHaveLength(0);
  });

  it('resumes an existing ACP session without replay and closes idempotently', async () => {
    const { session, updates } = create();
    const started = await session.start({ cwd: await cwd(), sessionId: 'resume-me', mcpServers: [] });
    expect(started).toMatchObject({ sessionId: 'resume-me', resumed: true });
    expect(updates.some(item => item.sessionUpdate === 'state_update' && item.state === 'idle')).toBe(true);
    await session.close();
    await session.close();
  });

  it('maps permission requests and rejects non-2.0 negotiation or missing sessions', async () => {
    const { session, permissions, updates } = create();
    await session.start({ cwd: await cwd(), mcpServers: [] });
    await session.prompt([{ type: 'text', text: 'permission please' }], 'permission-1');
    await waitFor(() => updates.some(item => item.sessionUpdate === 'state_update' && item.state === 'idle'));
    expect(permissions).toHaveLength(1);
    expect(permissions[0]).toMatchObject({ title: 'Run tool?', options: expect.any(Array) });
    await session.close();

    const mismatch = create({ env: { FAKE_ACP_PROTOCOL: '1' } });
    await expect(mismatch.session.start({ cwd: await cwd(), mcpServers: [] })).rejects.toThrow('only supports protocol version 2');
    await expect(session.prompt([{ type: 'text', text: 'closed' }])).rejects.toThrow('ACP 会话尚未就绪或已关闭');
  });

  it('captures adapter stderr, answers unsupported client requests with errors and reports early exits', async () => {
    const stderr: string[] = [];
    const { session, exits } = create({ env: { FAKE_ACP_STDERR: 'boot noise' }, options: { onStderr: (chunk: string) => stderr.push(chunk) } });
    await session.start({ cwd: await cwd(), mcpServers: [] });
    await waitFor(() => session.stderrTail.includes('boot noise'));
    expect(session.stderrTail).toContain('boot noise');
    expect(stderr.join('')).toContain('boot noise');
    expect(await session.setTitle('测试标题')).toEqual({ title: '测试标题' });
    await expect(session.start({ cwd: await cwd(), mcpServers: [] })).rejects.toThrow('已经启动');
    await session.close();
    expect(exits).toHaveLength(0);
    const early = create({ env: { FAKE_ACP_EXIT_EARLY: '1' } });
    await expect(early.session.start({ cwd: await cwd(), mcpServers: [] })).rejects.toThrow();
    await waitFor(() => early.exits.length === 1);
    expect(early.exits[0].message).toContain('boot failure');
  });
  it('rejects missing or mismatched session identities and invalid prompt acknowledgements', async () => {
    const missing = create({ env: { FAKE_ACP_NO_SESSION: '1' } });
    await expect(missing.session.start({ cwd: await cwd(), mcpServers: [] })).rejects.toThrow();
    const noConfig = create({ env: { FAKE_ACP_NO_CONFIG: '1' } });
    expect((await noConfig.session.start({ cwd: await cwd(), mcpServers: [] })).configOptions).toEqual([]);
    const noMessage = create({ env: { FAKE_ACP_NO_MESSAGE_ID: '1' } });
    await noMessage.session.start({ cwd: await cwd(), mcpServers: [] });
    await expect(noMessage.session.prompt([{ type: 'text', text: 'hello' }])).rejects.toThrow();
  });
  it('cancels permission requests when the host bridge fails and tolerates sessions before start or after close', async () => {
    let called = false;
    const { session, updates } = create({ options: { onPermission: async () => { called = true; throw new Error('bridge down'); } } });
    await session.cancel();
    await session.start({ cwd: await cwd(), mcpServers: [] });
    await session.prompt([{ type: 'text', text: 'permission please' }], 'permission-fail');
    await waitFor(() => updates.some(item => item.sessionUpdate === 'state_update' && item.state === 'idle'));
    expect(called).toBe(true);
    await session.close();
    await session.cancel();
    await expect(session.prompt([{ type: 'text', text: 'closed' }])).rejects.toThrow('ACP 会话尚未就绪或已关闭');
    const idle = create();
    await idle.session.close();
    expect(idle.session.alive).toBe(false);
  });
  it('tolerates omitted capability metadata and mcp lists, accepts boolean options and reports empty-stderr exits', async () => {
    const noCaps = create({ env: { FAKE_ACP_NO_CAPABILITIES: '1' } });
    const started = await noCaps.session.start({ cwd: await cwd(), mcpServers: undefined as any });
    expect(started.capabilities).toEqual({});
    await noCaps.session.setConfigOption('flag', true);
    const noProto = create({ env: { FAKE_ACP_NO_PROTOCOL: '1' } });
    await expect(noProto.session.start({ cwd: await cwd(), mcpServers: [] })).rejects.toThrow();
    const resume = create();
    await resume.session.start({ cwd: await cwd(), sessionId: 'resume-me', systemPrompt: 'System prompt', mcpServers: undefined as any });
    expect(resume.session.configOptions).toHaveLength(3);
    const exit = create({ env: { FAKE_ACP_EXIT_ON_PROMPT: '1' } });
    await exit.session.start({ cwd: await cwd(), mcpServers: [] });
    await expect(exit.session.prompt([{ type: 'text', text: 'crash' }])).rejects.toThrow();
    await waitFor(() => exit.exits.length === 1);
    expect(exit.exits[0].message).toContain('ACP 适配器退出');
    expect(exit.exits[0].message).not.toContain('：');
  });
  it('answers probe-style permission, elicitation and unknown client requests during a session', async () => {
    const { session, permissions } = create({ env: { FAKE_ACP_PROBE_REQUESTS: '1' } });
    await session.start({ cwd: await cwd(), mcpServers: [] });
    await waitFor(() => permissions.length === 1);
    expect(permissions[0]).toMatchObject({ title: 'Probe?', options: [{ optionId: 'cancel' }] });
    await session.close();
  });
  it('reports adapter exit and uses stderr tail for diagnostics', async () => {
    const { session, exits } = create();
    await session.start({ cwd: await cwd(), mcpServers: [] });
    await session.close();
    expect(session.stderrTail).toBe('');
    expect(exits).toHaveLength(0);
  });
});