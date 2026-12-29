import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import { access, chmod, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AcpRuntimeManager } from '../src/host/remote/acp/manager';
import { AcpRuntimeProfiles, acpRuntimeName, filterCodexConfig, parseConfigOptions, parseProviderEnv, parseSemver, semverAtLeast } from '../src/host/remote/acp/profiles';

const dirs: string[] = [];
const managers: AcpRuntimeManager[] = [];
afterEach(async () => {
  for (const manager of managers.splice(0)) { try { await manager.shutdown(); } catch { /* ignore */ } }
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});
async function tempDir(prefix = 'cs-acp-'): Promise<string> { const dir = await mkdtemp(path.join(tmpdir(), prefix)); dirs.push(dir); return dir; }
const tick = (ms = 10) => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(check: () => boolean | Promise<boolean>, timeoutMs = 3000): Promise<void> { const deadline = Date.now() + timeoutMs; while (Date.now() < deadline) { if (await check()) return; await tick(10); } throw new Error('waitFor timeout'); }

const configOptions = [
  { configId: 'model', name: 'Model', category: 'model', type: 'select', currentValue: 'm2', options: [{ value: 'm1', name: 'Model 1' }, { value: 'm2', name: 'Model 2' }] },
  { configId: 'effort', name: 'Effort', category: 'thought_level', type: 'select', currentValue: 'high', options: [{ value: 'low', name: 'Low' }, { value: 'high', name: 'High' }] },
  { configId: 'mode', name: 'Mode', category: 'mode', type: 'select', currentValue: 'auto', options: [{ value: 'auto', name: 'Auto' }, { value: 'acceptEdits', name: 'Accept edits' }, { value: 'workspace-write', name: 'Workspace write' }] },
];

class FakeSession {
  alive = true;
  startInput: any;
  prompts: any[] = [];
  configCalls: any[] = [];
  steering: any[] = [];
  closed = false;
  constructor(readonly options: any) {}
  async start(input: any) {
    this.startInput = input;
    if (this.options.startError) throw this.options.startError;
    const started = this.options.startResult ? await this.options.startResult(input, this) : { sessionId: input.sessionId || 'fake-acp-session', configOptions, initialize: { _meta: { steering: { supported: true } } }, capabilities: {}, resumed: Boolean(input.sessionId) };
    return started;
  }
  async prompt(blocks: any[], idempotencyKey?: string) {
    this.prompts.push({ blocks, idempotencyKey });
    if (this.options.promptImpl) return await this.options.promptImpl(blocks, idempotencyKey, this, this.prompts.length);
    return { messageId: 'msg-' + this.prompts.length };
  }
  async cancel() {
    if (this.options.cancelError) throw this.options.cancelError;
    if (this.options.cancelNoop) return;
    setTimeout(() => this.options.onUpdate({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'cancelled' }), 0);
  }
  async steer(blocks: any[]) { this.steering.push(blocks); if (this.options.steerError) throw this.options.steerError; return { accepted: true }; }
  async setConfigOption(configId: string, value: unknown) { this.configCalls.push({ configId, value }); if (this.options.configError) throw this.options.configError; return { configOptions }; }
  async close() { this.alive = false; this.closed = true; }
  emit(update: any) { this.options.onUpdate(update); }
  permission(params: any) { return this.options.onPermission(params); }
}

function fakeProfiles(overrides: any = {}) {
  const runtimeInfo = (id: string) => ({ id, name: id === 'codex' ? 'Codex' : 'Claude Code', available: true, prepared: true, cliVersion: '1.2.3', adapterVersion: '2.0.0', models: [{ id: 'm1', name: 'Model 1' }], efforts: [{ id: 'low', name: 'Low' }], modes: [{ id: 'acceptEdits', name: 'Accept edits' }], defaultModelId: 'm1', defaultEffort: 'low', defaultMode: 'acceptEdits' });
  return {
    status: vi.fn(async (runtime: string) => runtimeInfo(runtime)),
    sessionConfig: vi.fn(async () => ({ models: [{ id: 'm1' }], efforts: [{ id: 'low' }], modes: [{ id: 'acceptEdits' }], defaultModelId: 'm1', defaultEffort: 'low', defaultMode: 'acceptEdits', configIds: { model: 'model', effort: 'effort', mode: 'mode' } })),
    sessionEnv: vi.fn(async () => ({ PATH: '/bin' })),
    adapterEntry: vi.fn(() => fileURLToPath(import.meta.url)),
    mcpServerPath: vi.fn(() => '/tmp/fake-mcp.js'),
    catalog: vi.fn(async () => ({ defaultRuntimeId: 'dsh', runtimes: [{ id: 'dsh', name: 'DSH', available: true, prepared: true }, runtimeInfo('codex'), runtimeInfo('claude-code')] })),
    prepare: vi.fn(async (runtime: string) => runtimeInfo(runtime)),
    ...overrides,
  };
}

function role() { return { id: 'role-smoke', name: 'Smoke Bot', description: 'Smoke', instructions: 'Be concise.', skillIds: [], revision: 1, updatedAt: '2026-12-29T00:00:00.000Z', execution: { environmentId: 'dsh', agentId: null }, model: null }; }
async function binding(root: string, runtime = 'codex') { return { conversationId: 'c1', creationId: 'cr1', sessionId: 'creator-studio-s1', cwd: path.join(root, 'sessions', 'creator-studio-s1'), spec: { runtime, runtimeConfig: { model: 'm1', reasoningEffort: 'low', mode: 'acceptEdits' }, role: role(), skills: [], agentPreset: null }, epoch: 0, nativeReady: false, runtime, runtimeReady: false } as any; }
function input(id: string, text: string, attachments?: any[]) { return { operationId: 'op', ordinal: 0, sessionId: 'creator-studio-s1', inputId: id, text, ...(attachments ? { attachments } : {}), epoch: 0, status: 'pending', source: 'user' } as any; }

function managerFor(root: string, profiles: any, sessionRef: { current?: FakeSession }, extra: any = {}, hooks: any = {}) {
  const manager = new AcpRuntimeManager({
    rootDir: root, profiles, bootId: () => 'boot-1', mcpServerPath: fileURLToPath(import.meta.url),
    createSession: (options: any) => { const session = new FakeSession({ ...options, ...hooks }); sessionRef.current = session; return session as any; },
    ...extra,
  });
  managers.push(manager);
  return manager;
}

describe('ACP profiles helpers', () => {
  it('filters Codex config, parses env and selects safe ACP 2.0 defaults', () => {
    const source = ['model = "m1"', 'model_catalog_json = "/home/me/.codex/models.json"', '', '[features]', 'hooks = true', '', '[model_providers.ark]', 'base_url = "https://example.invalid"', 'experimental_bearer_token = "secret"', '', '[hooks]', 'enabled = true', '', '[mcp_servers.bytedcli]', 'command = "bytedcli"', ''].join('\n');
    const filtered = filterCodexConfig(source, '/profile', '/profile/models.json');
    expect(filtered).toContain('model = "m1"');
    expect(filtered).toContain('model_catalog_json = "/profile/models.json"');
    expect(filtered).toContain('[model_providers.ark]');
    expect(filtered).not.toContain('[features]');
    expect(filtered).not.toContain('[hooks]');
    expect(filtered).not.toContain('[mcp_servers.bytedcli]');
    expect(parseProviderEnv('export LOCAL_API_KEY="abc"\n# comment\nOTHER=xyz\nBAD LINE')).toEqual({ LOCAL_API_KEY: 'abc', OTHER: 'xyz' });
    const odd = parseConfigOptions([{ configId: 'model', category: 'model', currentValue: 'v', options: [{ value: 'v', name: 'V', description: 'desc' }, { id: 'id-only', name: 'ID' }, { name: 'no-id' }] }, { configId: 'effort', category: 'thought_level', options: [{ value: 'e' }] }], 'codex');
    expect(odd.models.map(item => item.id)).toEqual(['v', 'id-only']);
    expect(odd.models[0]).toMatchObject({ id: 'v', name: 'V', description: 'desc' });
    expect(odd.models[1]).toMatchObject({ id: 'id-only', name: 'ID' });
    expect(odd.defaultModelId).toBe('v');
    expect(odd.configIds).toEqual({ model: 'model', effort: 'effort' });
    expect(parseConfigOptions(null)).toEqual({ models: [], efforts: [], modes: [], configIds: {} });
    expect(parseConfigOptions(configOptions, 'claude-code').defaultMode).toBe('acceptEdits');
    expect(parseConfigOptions(configOptions, 'codex').defaultMode).toBe('workspace-write');
    const maxPermissions = [{ configId: 'mode', name: 'Mode', category: 'mode', type: 'select', currentValue: 'read-only', options: [{ value: 'read-only', name: 'Read only' }, { value: 'workspace-write', name: 'Workspace write' }, { value: 'agent-full-access', name: 'Full access' }, { value: 'acceptEdits', name: 'Accept edits' }, { value: 'bypassPermissions', name: 'Bypass permissions' }] }];
    expect(parseConfigOptions(maxPermissions, 'codex').defaultMode).toBe('agent-full-access');
    expect(parseConfigOptions(maxPermissions, 'claude-code').defaultMode).toBe('bypassPermissions');
    expect(parseConfigOptions(configOptions).configIds).toEqual({ model: 'model', effort: 'effort', mode: 'mode' });
    expect(semverAtLeast('2.1.358', '2.1.327')).toBe(true);
    expect(semverAtLeast('2.1.300', '2.1.327')).toBe(false);
  });

  it('imports minimal private profiles and prepares Codex and Claude Code runtimes', async () => {
    const home = await tempDir('cs-acp-home-');
    const root = await tempDir('cs-acp-root-');
    const runtimeDir = await tempDir('cs-acp-runtime-');
    const bin = await tempDir('cs-acp-bin-');
    const codexCli = path.join(bin, 'codex'); const claudeCli = path.join(bin, 'claude');
    await writeFile(codexCli, '#!/bin/sh\nexit 0\n'); await chmod(codexCli, 0o755);
    await writeFile(claudeCli, '#!/bin/sh\nexit 0\n'); await chmod(claudeCli, 0o755);
    const env: any = { PATH: '', CODEX_PATH: codexCli, CLAUDE_CODE_EXECUTABLE: claudeCli };
    await mkdir(path.join(home, '.codex'), { recursive: true });
    await mkdir(path.join(home, '.config', 'codex'), { recursive: true });
    await mkdir(path.join(home, '.claude'), { recursive: true });
    await writeFile(path.join(home, '.codex', 'config.toml'), 'model = "m1"\nmodel_catalog_json = "' + path.join(home, '.codex', 'models.json') + '"\n[model_providers.ark]\nbase_url = "https://example.invalid"\nenv_key = "LOCAL_API_KEY"\n[features]\nhooks = true\n');
    await writeFile(path.join(home, '.codex', 'models.json'), '{"models":[]}');
    await writeFile(path.join(home, '.config', 'codex', 'provider.env'), 'export LOCAL_API_KEY=abc\nexport OTHER_SECRET=no\n');
    await writeFile(path.join(home, '.claude', 'settings.json'), JSON.stringify({ env: { ANTHROPIC_MODEL: 'm1' }, permissions: { allow: ['Read(*)'] }, effortLevel: 'xhigh', modelPicker: { replaceBuiltInOptions: true, options: [{ model: 'm1', label: 'M1' }] }, enabledPlugins: { 'x@y': true }, extraKnownMarketplaces: { x: {} } }));
    await writeFile(path.join(home, '.claude', '.credentials.json'), '{"token":"secret"}');
    const fakeSpawn = (command: string) => { const child: any = new EventEmitter(); child.stdout = new EventEmitter(); child.stderr = new EventEmitter(); child.kill = vi.fn(); child.stdin = null; setTimeout(() => { child.stdout.emit('data', String(command).includes('claude') ? '2.1.358 (Claude Code)\n' : 'codex-cli 0.180.0\n'); child.emit('exit', 0); }, 1); return child; };
    const profiles = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env, spawn: fakeSpawn as any, probe: async () => ({ configOptions }) });
    expect((await profiles.status('codex')).available).toBe(false);
    await mkdir(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'codex-acp'), { recursive: true });
    await writeFile(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'codex-acp', 'package.json'), JSON.stringify({ version: '2.18.0' }));
    await mkdir(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'codex-acp', 'dist'), { recursive: true });
    await writeFile(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'codex-acp', 'dist', 'index.js'), '');
    await mkdir(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'claude-agent-acp'), { recursive: true });
    await writeFile(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'claude-agent-acp', 'package.json'), JSON.stringify({ version: '0.120.1' }));
    await mkdir(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'claude-agent-acp', 'dist'), { recursive: true });
    await writeFile(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'claude-agent-acp', 'dist', 'index.js'), '');
    await profiles.importConfig('codex');
    const codexConfig = await readFile(path.join(profiles.profileDir('codex'), 'config.toml'), 'utf8');
    expect(codexConfig).toContain('[model_providers.ark]');
    expect(codexConfig).not.toContain('[features]');
    expect(JSON.parse(await readFile(path.join(profiles.profileDir('codex'), 'env.json'), 'utf8'))).toEqual({ LOCAL_API_KEY: 'abc' });
    const codexEnv = await profiles.sessionEnv('codex');
    expect(codexEnv.CODEX_HOME).toBe(profiles.profileDir('codex'));
    expect(codexEnv.HOME).toBe(path.join(profiles.profileDir('codex'), 'home'));
    expect(codexEnv.LOCAL_API_KEY).toBe('abc');
    await profiles.importConfig('claude-code');
    const claudeSettings = JSON.parse(await readFile(path.join(profiles.profileDir('claude-code'), 'settings.json'), 'utf8'));
    expect(claudeSettings.env).toEqual({ ANTHROPIC_MODEL: 'm1' });
    expect(claudeSettings.modelPicker).toEqual({ replaceBuiltInOptions: true, options: [{ model: 'm1', label: 'M1' }] });
    expect(claudeSettings.enabledPlugins).toBeUndefined();
    expect(claudeSettings.extraKnownMarketplaces).toBeUndefined();
    expect(await readFile(path.join(profiles.profileDir('claude-code'), '.credentials.json'), 'utf8')).toContain('secret');
    const claudeEnv = await profiles.sessionEnv('claude-code');
    expect(claudeEnv.CLAUDE_CONFIG_DIR).toBe(profiles.profileDir('claude-code'));
    expect(await profiles.sessionConfig('codex')).toBeNull();
    await expect(profiles.prepare('codex', {})).rejects.toThrow('显式确认');
    const preparedCodex = await profiles.prepare('codex', { confirmed: true });
    expect(preparedCodex).toMatchObject({ available: true, prepared: true, cliVersion: '0.180.0', adapterVersion: '2.18.0', defaultMode: 'workspace-write' });
    const preparedClaude = await profiles.prepare('claude-code', { confirmed: true });
    expect(preparedClaude).toMatchObject({ available: true, defaultMode: 'acceptEdits' });
    const catalog = await profiles.catalog();
    expect(catalog.runtimes.map(item => item.id)).toEqual(['dsh', 'codex', 'claude-code']);
    expect((await profiles.sessionConfig('codex'))?.configIds.model).toBe('model');
    expect(profiles.mcpServerPath()).toBeUndefined();
  });
});

describe('ACP profiles edge cases', () => {
  async function executable(dir: string, name: string, content = '#!/bin/sh\nexit 0\n'): Promise<string> {
    const file = path.join(dir, name); await writeFile(file, content); await chmod(file, 0o755); return file;
  }
  async function adapters(runtimeDir: string, codexVersion = '2.18.0', claudeVersion = '0.120.1'): Promise<void> {
    for (const [name, version] of [['codex-acp', codexVersion], ['claude-agent-acp', claudeVersion]] as const) {
      const dir = path.join(runtimeDir, 'node_modules', '@agentclientprotocol', name);
      await mkdir(path.join(dir, 'dist'), { recursive: true });
      await writeFile(path.join(dir, 'package.json'), JSON.stringify({ version }));
      await writeFile(path.join(dir, 'dist', 'index.js'), '');
    }
  }
  const versionSpawn = (versions: Record<string, string>) => (command: string) => {
    const child: any = new EventEmitter(); child.stdout = new EventEmitter(); child.stderr = new EventEmitter(); child.kill = vi.fn(); child.stdin = null;
    setTimeout(() => { const output = Object.entries(versions).find(([key]) => String(command).includes(key))?.[1] || ''; if (output) child.stdout.emit('data', output + '\n'); child.emit('exit', 0); }, 1);
    return child;
  };
  async function fakeNpm(dir: string, script: string): Promise<string> { return await executable(dir, 'npm', script); }

  it('parses semver helpers and Codex config edge cases', () => {
    expect(parseSemver('bad')).toBeNull();
    expect(semverAtLeast('1.2', '1.2.3')).toBe(false);
    expect(semverAtLeast('2.0.0', '2.0.0')).toBe(true);
    expect(acpRuntimeName('codex')).toBe('Codex');
    expect(filterCodexConfig('[model_providers]\r\nname = "x"\r\n[other]\r\nvalue = 1\r\n', '/profile')).toBe('[model_providers]\nname = "x"\n');
    expect(parseProviderEnv("A='single'\nB=\"double\"\nC=plain\n")).toEqual({ A: 'single', B: 'double', C: 'plain' });
  });

  it('rejects unusable CLI versions before installing adapters', async () => {
    const root = await tempDir(); const runtimeDir = await tempDir(); const home = await tempDir(); const bin = await tempDir();
    const codex = await executable(bin, 'codex');
    const low = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env: { PATH: '', CODEX_PATH: codex }, spawn: versionSpawn({ codex: 'codex-cli 0.100.0' }) as any });
    await expect(low.prepare('codex', { confirmed: true })).rejects.toThrow('版本 0.100.0 过低');
    const unknown = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env: { PATH: '', CODEX_PATH: codex }, spawn: versionSpawn({ codex: 'no version here' }) as any });
    await expect(unknown.prepare('codex', { confirmed: true })).rejects.toThrow('无法读取 Codex CLI 版本');
    const cache = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env: { PATH: '', CODEX_PATH: codex }, spawn: versionSpawn({ codex: 'codex-cli 0.180.0' }) as any });
    expect(await cache.cliVersion('codex')).toBe('0.180.0');
    expect(await cache.cliVersion('codex')).toBe('0.180.0');
    expect(cache.findCli('codex')).toBe(codex);
    const noPathHome = await tempDir('cs-acp-nopath-'); await mkdir(path.join(noPathHome, '.local', 'bin'), { recursive: true });
    const localCli = path.join(noPathHome, '.local', 'bin', 'codex'); await writeFile(localCli, '#!/bin/sh\nexit 0\n'); await chmod(localCli, 0o755);
    const noPath = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: noPathHome, env: { PATH: '' }, spawn: versionSpawn({ codex: 'codex-cli 0.180.0' }) as any });
    expect(await noPath.cliVersion('codex')).toBe('0.180.0');
  });

  it('imports Codex auth and relative model catalogs, and rejects missing or invalid Claude settings', async () => {
    const home = await tempDir(); const root = await tempDir(); const runtimeDir = await tempDir();
    await mkdir(path.join(home, '.codex'), { recursive: true });
    await mkdir(path.join(home, '.config', 'codex'), { recursive: true });
    await writeFile(path.join(home, '.codex', 'config.toml'), 'model = "m1"\nmodel_catalog_json = "models.json"\n[model_providers.ark]\nenv_key = "LOCAL_API_KEY"\n');
    await writeFile(path.join(home, '.codex', 'models.json'), '{"models":["m1"]}');
    await writeFile(path.join(home, '.codex', 'auth.json'), '{"token":"codex-auth"}');
    await writeFile(path.join(home, '.config', 'codex', 'provider.env'), 'LOCAL_API_KEY=abc\n');
    await mkdir(path.join(home, '.local', 'bin'), { recursive: true });
    const localCli = path.join(home, '.local', 'bin', 'codex'); await writeFile(localCli, '#!/bin/sh\nexit 0\n'); await chmod(localCli, 0o755);
    const profiles = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env: { PATH: '' } });
    await profiles.importConfig('codex');
    expect(await readFile(path.join(profiles.profileDir('codex'), 'auth.json'), 'utf8')).toContain('codex-auth');
    expect(await readFile(path.join(profiles.profileDir('codex'), 'model-catalog.json'), 'utf8')).toContain('m1');
    expect(await readFile(path.join(profiles.profileDir('codex'), 'config.toml'), 'utf8')).toContain('model-catalog.json');
    expect(JSON.parse(await readFile(path.join(profiles.profileDir('codex'), 'env.json'), 'utf8'))).toEqual({ LOCAL_API_KEY: 'abc' });
    await writeFile(path.join(profiles.profileDir('codex'), 'env.json'), 'not json');
    expect((await profiles.sessionEnv('codex'))).toBeDefined();
    await mkdir(path.join(home, '.claude'), { recursive: true });
    await writeFile(path.join(home, '.claude', 'settings.json'), 'not json');
    await expect(profiles.importConfig('claude-code')).rejects.toThrow('不是有效 JSON');
    const authOnlyHome = await tempDir(); await mkdir(path.join(authOnlyHome, '.codex'), { recursive: true }); await writeFile(path.join(authOnlyHome, '.codex', 'auth.json'), '{"token":"only-auth"}');
    const authOnly = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: authOnlyHome, env: { PATH: '' } });
    await authOnly.importConfig('codex');
    expect(await readFile(path.join(authOnly.profileDir('codex'), 'auth.json'), 'utf8')).toContain('only-auth');
    expect(JSON.parse(await readFile(path.join(authOnly.profileDir('codex'), 'env.json'), 'utf8'))).toEqual({});
    await writeFile(path.join(home, '.claude', 'settings.json'), JSON.stringify({ model: 'm1' }));
    await profiles.importConfig('claude-code');
    expect(await readFile(path.join(profiles.profileDir('claude-code'), 'settings.json'), 'utf8')).toContain('m1');
    await expect(access(path.join(profiles.profileDir('claude-code'), '.credentials.json'))).rejects.toThrow();
  });

  it('captures probe failures and missing models, and reports adapter or CLI drift in status', async () => {
    const home = await tempDir(); const root = await tempDir(); const runtimeDir = await tempDir(); const bin = await tempDir();
    await adapters(runtimeDir);
    await mkdir(path.join(home, '.codex'), { recursive: true }); await mkdir(path.join(home, '.claude'), { recursive: true });
    await writeFile(path.join(home, '.codex', 'config.toml'), 'model = "m1"\n');
    await writeFile(path.join(home, '.claude', 'settings.json'), '{}');
    const codex = await executable(bin, 'codex'); const claude = await executable(bin, 'claude');
    const env = { PATH: '', CODEX_PATH: codex, CLAUDE_CODE_EXECUTABLE: claude };
    const spawn = versionSpawn({ codex: 'codex-cli 0.180.0', claude: '2.1.358' });
    const noModels = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env, spawn: spawn as any, probe: async () => ({ configOptions: [] }) });
    const prepared = await noModels.prepare('codex', { confirmed: true });
    expect(prepared).toMatchObject({ available: false, prepared: true });
    expect(prepared.message).toContain('未提供可用模型配置');
    const broken = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env, spawn: spawn as any, probe: async () => { throw new Error('probe boom'); } });
    const failed = await broken.prepare('codex', { confirmed: true });
    expect(failed.available).toBe(false);
    expect(failed.message).toContain('probe boom');
    const ok = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env, spawn: spawn as any, probe: async () => ({ configOptions }) });
    expect(await ok.prepare('codex', { confirmed: true })).toMatchObject({ available: true });
    const storedProfile = JSON.parse(await readFile(ok.profileFile('codex'), 'utf8')); delete storedProfile.cliVersion; delete storedProfile.adapterVersion; await writeFile(ok.profileFile('codex'), JSON.stringify(storedProfile));
    const stripped = await ok.status('codex'); expect(stripped.available).toBe(true); expect(stripped.cliVersion).toBeUndefined(); expect(stripped.adapterVersion).toBeUndefined();
    const storedMax = JSON.parse(await readFile(ok.profileFile('codex'), 'utf8')); storedMax.catalog.defaultMode = 'workspace-write'; storedMax.catalog.modes = [...storedMax.catalog.modes, { id: 'agent-full-access', name: 'Full access' }]; await writeFile(ok.profileFile('codex'), JSON.stringify(storedMax));
    expect((await ok.status('codex')).defaultMode).toBe('agent-full-access');
    expect((await ok.sessionConfig('codex'))?.defaultMode).toBe('agent-full-access');
    await writeFile(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'codex-acp', 'package.json'), JSON.stringify({ version: '9.9.9' }));
    const drift = await ok.status('codex');
    expect(drift).toMatchObject({ available: false }); expect(drift.message).toContain('适配器版本不匹配');
    await writeFile(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'codex-acp', 'package.json'), JSON.stringify({}));
    expect((await ok.status('codex')).available).toBe(false);
    await rm(path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'codex-acp', 'package.json'));
    expect((await ok.status('codex')).available).toBe(false);
    await adapters(runtimeDir);
    expect(await ok.prepare('claude-code', { confirmed: true })).toMatchObject({ available: true });
  });

  it('installs pinned adapters through npm and rejects failed or mismatched installations', async () => {
    const root = await tempDir(); const home = await tempDir(); const bin = await tempDir();
    const goodRuntime = await tempDir();
    const goodNpm = await fakeNpm(bin, [
      '#!/bin/sh',
      'prefix=""',
      'while [ $# -gt 0 ]; do if [ "$1" = "--prefix" ]; then prefix="$2"; shift 2; else shift; fi; done',
      'for name in codex-acp claude-agent-acp; do',
      '  case "$name" in codex-acp) version=2.18.0;; *) version=0.120.1;; esac',
      '  dir="$prefix/node_modules/@agentclientprotocol/$name"',
      '  /bin/mkdir -p "$dir/dist"',
      '  printf \'{"version":"%s"}\' "$version" > "$dir/package.json"',
      '  : > "$dir/dist/index.js"',
      'done',
      'exit 0',
    ].join('\n'));
    const good = new AcpRuntimeProfiles({ rootDir: root, runtimeDir: goodRuntime, homeDir: home, env: { PATH: '' }, npmPath: goodNpm });
    expect(await good.ensureAdapters()).toEqual({ codex: '2.18.0', 'claude-code': '0.120.1' });
    expect(await good.ensureAdapters()).toEqual({ codex: '2.18.0', 'claude-code': '0.120.1' });
    const badRuntime = await tempDir();
    const badNpm = await fakeNpm(bin, '#!/bin/sh\nexit 0\n');
    const bad = new AcpRuntimeProfiles({ rootDir: root, runtimeDir: badRuntime, homeDir: home, env: { PATH: '' }, npmPath: badNpm });
    await expect(bad.ensureAdapters()).rejects.toThrow('安装后版本不匹配');
    const failRuntime = await tempDir();
    const failNpm = await fakeNpm(bin, '#!/bin/sh\necho npm-failure >&2\nexit 1\n');
    const fail = new AcpRuntimeProfiles({ rootDir: root, runtimeDir: failRuntime, homeDir: home, env: { PATH: '' }, npmPath: failNpm });
    await expect(fail.ensureAdapters()).rejects.toThrow('npm-failure');
    const errorRuntime = await tempDir();
    const errorNpm = await fakeNpm(bin, '#!/nonexistent/interpreter\n');
    const errored = new AcpRuntimeProfiles({ rootDir: root, runtimeDir: errorRuntime, homeDir: home, env: { PATH: '' }, npmPath: errorNpm });
    await expect(errored.ensureAdapters()).rejects.toThrow();
  });

  it('reports missing adapter entries during probe and missing configuration during import', async () => {
    const root = await tempDir(); const runtimeDir = await tempDir(); const home = await tempDir(); const bin = await tempDir();
    const codex = await executable(bin, 'codex');
    const packageOnly = path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'codex-acp');
    await mkdir(packageOnly, { recursive: true }); await writeFile(path.join(packageOnly, 'package.json'), JSON.stringify({ version: '2.18.0' }));
    const claudeDir = path.join(runtimeDir, 'node_modules', '@agentclientprotocol', 'claude-agent-acp');
    await mkdir(path.join(claudeDir, 'dist'), { recursive: true }); await writeFile(path.join(claudeDir, 'package.json'), JSON.stringify({ version: '0.120.1' })); await writeFile(path.join(claudeDir, 'dist', 'index.js'), '');
    const env = { PATH: '', CODEX_PATH: codex };
    const profiles = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env, spawn: versionSpawn({ codex: 'codex-cli 0.180.0' }) as any, probe: async () => ({ configOptions }) });
    await expect(profiles.prepare('codex', { confirmed: true })).rejects.toThrow('尚未配置');
    const claude = await executable(bin, 'claude');
    const claudeProfiles = new AcpRuntimeProfiles({ rootDir: root, runtimeDir, homeDir: home, env: { PATH: '', CODEX_PATH: codex, CLAUDE_CODE_EXECUTABLE: claude }, spawn: versionSpawn({ codex: 'codex-cli 0.180.0', claude: '2.1.358' }) as any, probe: async () => ({ configOptions }) });
    await expect(claudeProfiles.prepare('claude-code', { confirmed: true })).rejects.toThrow('尚未配置');
    await mkdir(path.join(home, '.codex'), { recursive: true }); await writeFile(path.join(home, '.codex', 'config.toml'), 'model = "m1"\n');
    const missingAdapter = await profiles.prepare('codex', { confirmed: true });
    expect(missingAdapter.available).toBe(false);
    expect(missingAdapter.message).toContain('适配器尚未安装');
  });
});
describe('AcpRuntimeManager', () => {
  it('starts/resumes sessions, applies model/effort/mode, journals events and serves history/follow', async () => {
    const root = await tempDir(); const profiles = fakeProfiles(); const sessionRef: any = {}; const bindingUpdates: any[] = [];
    const manager = managerFor(root, profiles, sessionRef, { onBindingUpdate: (b: any) => bindingUpdates.push(b) });
    expect((await manager.runtimeCatalog()).runtimes.map(item => item.id)).toEqual(['dsh', 'codex', 'claude-code']);
    expect(await manager.prepareRuntime('codex', true)).toMatchObject({ id: 'codex', available: true });
    const b = await binding(root);
    const first = await manager.enqueuePrompt(b, input('in-1', 'hello'));
    expect(first).toEqual({ queued: false, accepted: true });
    expect(sessionRef.current.startInput.mcpServers[0]).toMatchObject({ type: 'stdio', name: 'creator-studio', command: process.execPath });
    expect(sessionRef.current.startInput.systemPrompt).toContain('Smoke Bot');
    expect(sessionRef.current.configCalls).toEqual(expect.arrayContaining([{ configId: 'model', value: 'm1' }, { configId: 'effort', value: 'low' }, { configId: 'mode', value: 'acceptEdits' }]));
    expect(b.runtimeReady).toBe(true); expect(b.runtimeSessionId).toBe('fake-acp-session');
    expect(await manager.sessionState(b.sessionId)).toMatchObject({ running: true, queue: [] });
    expect(manager.hasActiveWork()).toBe(true); expect(manager.hasLiveSession(b.sessionId)).toBe(true);
    // queue + steer
    expect(await manager.enqueuePrompt(b, input('in-2', 'second'))).toEqual({ queued: true, accepted: true });
    expect((await manager.sessionState(b.sessionId)).queue).toHaveLength(1);
    await manager.updateQueue(b.sessionId, 'in-2', { kind: 'steer' });
    expect(sessionRef.current.steering).toHaveLength(1);
    await expect(manager.updateQueue(b.sessionId, 'missing', { kind: 'remove' })).rejects.toMatchObject({ code: 'QUEUE_ITEM_NOT_FOUND' });
    // follow snapshot + live event
    const abort = new AbortController(); const frames: any[] = [];
    const follow = (async () => { for await (const frame of manager.sessionFollow(b.sessionId, abort.signal)) { frames.push(frame); if (frame.type === 'snapshot') break; } })();
    await follow; abort.abort();
    expect(frames[0]).toMatchObject({ type: 'snapshot', hasMore: false });
    expect(frames[0].records.map((record: any) => record.event.type)).toEqual(expect.arrayContaining(['user/message', 'turn/start']));
    // assistant chunks + idle
    sessionRef.current.emit({ sessionUpdate: 'agent_message_chunk', messageId: 'm1', content: { type: 'text', text: 'hello ' } });
    sessionRef.current.emit({ sessionUpdate: 'agent_message_chunk', messageId: 'm1', content: { type: 'text', text: 'world' } });
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'end_turn' });
    await waitFor(() => !manager.hasActiveWork());
    const page = await manager.sessionEvents(b.sessionId, undefined, 20);
    expect(page.records.map((record: any) => record.event.type)).toEqual(expect.arrayContaining(['assistant/message', 'turn/end']));
    const assistant = page.records.find((record: any) => record.event.type === 'assistant/message');
    expect(assistant.event.data.message.content[0].text).toBe('hello world');
    const lastSeq = page.records[page.records.length - 1].event.seq;
    expect((await manager.sessionEvents(b.sessionId, lastSeq, 2)).hasMore).toBe(true);
    expect((await manager.sessionState(b.sessionId)).running).toBe(false);
    // resume with a new manager reuses the external session id
    await manager.shutdown(); managers.pop();
    const resumedSession: any = {}; const resumed = managerFor(root, profiles, resumedSession, { onBindingUpdate: () => {} });
    await resumed.enqueuePrompt(b, input('in-3', 'again'));
    expect(resumedSession.current.startInput.sessionId).toBe('fake-acp-session');
    expect(b.runtimeSessionId).toBe('fake-acp-session');
    await resumed.shutdown(); managers.pop();
  });

  it('handles permissions, decisions, queue clear/cancel and adapter exit', async () => {
    const root = await tempDir(); const profiles = fakeProfiles(); const sessionRef: any = {}; const cut: string[] = []; const bindingUpdates: any[] = [];
    const manager = managerFor(root, profiles, sessionRef, { onBindingUpdate: (b: any) => bindingUpdates.push(b), onInputCut: (id: string) => cut.push(id) });
    const b = await binding(root, 'claude-code');
    const abort = new AbortController(); const interactions: any[] = [];
    const pump = (async () => { for await (const frame of manager.interactionStream(abort.signal)) { interactions.push(frame); } })();
    await manager.enqueuePrompt(b, input('in-1', 'ask permission'));
    const responsePromise = sessionRef.current.permission({ title: 'Run tool?', description: 'Allow?', subject: { type: 'tool_call', toolCall: { toolCallId: 'call-1', title: 'Fake tool', kind: 'execute' } }, options: [{ optionId: 'allow-once', name: 'Yes', kind: 'allow_once' }, { optionId: 'reject', name: 'No', kind: 'reject_once' }] });
    await waitFor(() => interactions.some(frame => frame.type === 'interaction'));
    const eventId = interactions.find(frame => frame.type === 'interaction').interaction.eventId;
    await expect(manager.answerInteraction(eventId, 'maybe', 'd1')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(await manager.answerInteraction(eventId, 'allowed-once', 'd1')).toEqual({ settled: true });
    expect(await manager.answerInteraction(eventId, 'allowed-once', 'd1')).toEqual({ settled: true });
    await expect(manager.answerInteraction(eventId, 'rejected', 'd2')).rejects.toMatchObject({ code: 'OPERATION_CONFLICT' });
    expect(await responsePromise).toMatchObject({ outcome: { outcome: 'selected', optionId: 'allow-once' } });
    await expect(manager.answerInteraction('missing', 'rejected', 'd3')).rejects.toMatchObject({ code: 'EXPIRED_EVENT' });
    await waitFor(() => interactions.some(frame => frame.type === 'cancel' && frame.eventId === eventId));
    // queue clear while running
    await manager.enqueuePrompt(b, input('in-2', 'queued'));
    await manager.clearQueue(b.sessionId);
    expect(cut).toContain('in-2');
    expect((await manager.sessionState(b.sessionId)).queue).toEqual([]);
    // cancel current turn
    expect((await manager.cancel(b.sessionId)).stopped).toBe(true);
    await waitFor(() => !manager.hasActiveWork());
    // permission cancelled on adapter exit
    await manager.enqueuePrompt(b, input('in-3', 'exit'));
    const pending = sessionRef.current.permission({ title: 'Run tool?', subject: { type: 'command', command: 'echo hi', cwd: '/tmp' }, options: [{ optionId: 'reject', name: 'No', kind: 'reject_once' }] });
    await waitFor(() => interactions.filter(frame => frame.type === 'interaction').length >= 2);
    sessionRef.current.options.onExit(new Error('adapter died'));
    sessionRef.current.options.onExit(new Error('again'));
    expect(await pending).toEqual({ outcome: { outcome: 'cancelled' } });
    expect(manager.hasLiveSession(b.sessionId)).toBe(false);
    abort.abort(); await Promise.allSettled([pump]);
  });

  it('serves the per-session Studio MCP tool endpoint and rejects invalid tokens', async () => {
    const root = await tempDir(); const profiles = fakeProfiles(); const sessionRef: any = {}; const calls: any[] = [];
    const manager = managerFor(root, profiles, sessionRef, { onToolCall: async (sessionId: string, name: string, args: unknown, callId: string) => { calls.push({ sessionId, name, args, callId }); return { ok: true }; } });
    const b = await binding(root);
    await manager.enqueuePrompt(b, input('in-1', 'hello'));
    const mcp = sessionRef.current.startInput.mcpServers[0];
    const env = Object.fromEntries(mcp.env.map((item: any) => [item.name, item.value]));
    expect(mcp.args[0]).toBe(fileURLToPath(import.meta.url));
    const bad = await fetch(env.CS_MCP_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: b.sessionId, name: 'creator_studio_brief_save' }) });
    expect(bad.status).toBe(403);
    const good = await fetch(env.CS_MCP_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.CS_MCP_TOKEN }, body: JSON.stringify({ sessionId: b.sessionId, name: 'creator_studio_brief_save', args: { title: 'T', content: 'C' }, callId: 'call-1' }) });
    expect(good.status).toBe(200);
    expect(await good.json()).toEqual({ ok: true, result: { ok: true } });
    expect(calls[0]).toMatchObject({ sessionId: b.sessionId, name: 'creator_studio_brief_save', callId: 'call-1' });
    const wrongSession = await fetch(env.CS_MCP_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.CS_MCP_TOKEN }, body: JSON.stringify({ sessionId: 'other', name: 'creator_studio_brief_save' }) });
    expect(wrongSession.status).toBe(403);
  });

  it('streams live follow events and state frames, replays pending permissions and honors aborted signals', async () => {
    const root = await tempDir(); const profiles = fakeProfiles(); const sessionRef: any = {}; const manager = managerFor(root, profiles, sessionRef);
    const b = await binding(root);
    const aborted = new AbortController(); aborted.abort();
    expect(await manager.sessionFollow(b.sessionId, aborted.signal)[Symbol.asyncIterator]().next()).toEqual({ done: true, value: undefined });
    expect(await manager.interactionStream(aborted.signal)[Symbol.asyncIterator]().next()).toEqual({ done: true, value: undefined });
    const abort = new AbortController(); const follow = manager.sessionFollow(b.sessionId, abort.signal)[Symbol.asyncIterator]();
    expect((await follow.next()).value).toMatchObject({ type: 'snapshot', records: [], hasMore: false, cursor: 0 });
    await manager.enqueuePrompt(b, input('in-1', 'live'));
    const liveFrames: any[] = [];
    for (let i = 0; i < 10; i++) { const frame = (await follow.next()).value; liveFrames.push(frame); if (frame.type === 'state' && frame.running === true) break; }
    expect(liveFrames.some(frame => frame.type === 'event' && frame.event.type === 'user/message')).toBe(true);
    expect(liveFrames.some(frame => frame.type === 'event' && frame.event.type === 'turn/start')).toBe(true);
    expect(liveFrames.at(-1)).toMatchObject({ type: 'state', running: true });
    abort.abort();
    expect(await manager.enqueuePrompt(b, input('in-q', 'queued after abort'))).toEqual({ queued: true, accepted: true });
    await follow.return?.();
    const pending = sessionRef.current.permission({ title: 'Run command?', subject: { type: 'command', command: 'echo hi', cwd: '/tmp' }, options: [{ optionId: 'reject', name: 'No', kind: 'reject_once' }] });
    await waitFor(() => manager.hasActiveWork());
    const replayAbort = new AbortController(); const replay = manager.interactionStream(replayAbort.signal)[Symbol.asyncIterator]();
    const frame = (await replay.next()).value;
    expect(frame).toMatchObject({ type: 'interaction', interaction: { event: 'approval/request', agentId: b.sessionId, bootId: 'boot-1', source: 'studio', request: { toolName: 'Run command?', command: 'echo hi', cwd: '/tmp' } } });
    replayAbort.abort(); await replay.return?.();
    expect(await manager.answerInteraction(frame.interaction.eventId, 'rejected', 'decision-1')).toEqual({ settled: true });
    expect(await pending).toMatchObject({ outcome: { outcome: 'selected', optionId: 'reject' } });
  });

  it('projects agent message updates, pending idle states, error turns and queued prompt failures', async () => {
    const root = await tempDir(); const profiles = fakeProfiles(); const sessionRef: any = {};
    let mode = 'pending'; let call = 0;
    const hooks = {
      startResult: (input: any) => ({ sessionId: input.sessionId || 'fake-session', configOptions, initialize: { _meta: { steering: { supported: false } } }, capabilities: {}, resumed: false }),
      promptImpl: async (blocks: any, _id: string, session: FakeSession, n: number) => {
        call = n;
        if (mode === 'pending') { session.options.onUpdate({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'end_turn' }); return { messageId: 'm' + n }; }
        if (mode === 'queue-fail' && blocks[0]?.text === 'second') throw 'queued boom';
        return { messageId: 'm' + n };
      },
    };
    const manager = managerFor(root, profiles, sessionRef, {}, hooks);
    const b = await binding(root);
    await manager.enqueuePrompt(b, input('in-1', 'pending idle'));
    await waitFor(() => !manager.hasActiveWork());
    let page = await manager.sessionEvents(b.sessionId, undefined, 50);
    expect(page.records.map((record: any) => record.event.type)).toEqual(['user/message', 'turn/start', 'turn/end']);
    expect(page.records[2].event.data.reason).toEqual({ kind: 'completed', stopReason: 'end_turn' });
    expect(call).toBe(1);
    sessionRef.current.emit(undefined);
    sessionRef.current.emit({ sessionUpdate: 'state_update' });
    await tick();
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'running' });
    expect(await manager.cancel(b.sessionId)).toEqual({ stopped: true, idle: true });
    await waitFor(() => !manager.hasActiveWork());
    // Agent message projections and an error turn.
    mode = 'running';
    await manager.enqueuePrompt(b, input('in-2', 'render updates'));
    sessionRef.current.emit({ sessionUpdate: 'agent_message_chunk', messageId: 'a1', content: 'hello ' });
    sessionRef.current.emit({ sessionUpdate: 'agent_message_chunk', messageId: 'a1', content: { type: 'text', text: 'world' } });
    sessionRef.current.emit({ sessionUpdate: 'agent_message_chunk', messageId: 'arr', content: [{ type: 'text', text: 'a' }, { content: [{ type: 'text', text: 'b' }] }] });
    sessionRef.current.emit({ sessionUpdate: 'agent_message', messageId: 'a2', content: { type: 'text', text: 'final' } });
    sessionRef.current.emit({ sessionUpdate: 'agent_message', messageId: 'a2' });
    sessionRef.current.emit({ sessionUpdate: 'config_option_update', configOptions: [{ configId: 'model', currentValue: 'm2' }] });
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'running' });
    sessionRef.current.emit({ sessionUpdate: 'unknown/update' });
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'idle', error: { message: 'boom', code: 'E_BOOM' } });
    await waitFor(() => !manager.hasActiveWork());
    page = await manager.sessionEvents(b.sessionId, undefined, 50);
    const assistant = page.records.filter((record: any) => record.event.type === 'assistant/message').map((record: any) => record.event.data.message.content[0].text);
    expect(assistant).toEqual(['hello world', 'ab', 'final']);
    const errorEnd = page.records.filter((record: any) => record.event.type === 'turn/end').at(-1).event.data;
    expect(errorEnd.reason).toEqual({ kind: 'error', error: { message: 'boom', code: 'E_BOOM' } });
    // stopReason error without a structured failure.
    await manager.enqueuePrompt(b, input('in-3', 'stop error'));
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'error' });
    await waitFor(() => !manager.hasActiveWork());
    page = await manager.sessionEvents(b.sessionId, undefined, 100);
    expect(page.records.filter((record: any) => record.event.type === 'turn/end').at(-1).event.data.reason).toEqual({ kind: 'error', error: { message: 'ACP 会话执行失败' } });
    sessionRef.current.emit({ sessionUpdate: 'agent_message_chunk', content: 'loose' });
    sessionRef.current.emit({ sessionUpdate: 'agent_message_chunk', messageId: 'next', content: 'next' });
    sessionRef.current.emit({ sessionUpdate: 'agent_message', content: 'loose2' });
    sessionRef.current.emit({ sessionUpdate: 'agent_message_chunk', messageId: 'next2', content: 'next2' });
    await tick();
    page = await manager.sessionEvents(b.sessionId, undefined, 200);
    expect(page.records.filter((record: any) => record.event.type === 'assistant/message').map((record: any) => record.event.data.message.content[0].text)).toEqual(expect.arrayContaining(['loose', 'loose2']));
    // Queued prompt failure is journaled and the next queued prompt still starts.
    mode = 'queue-fail';
    await manager.enqueuePrompt(b, input('in-4', 'first'));
    expect(await manager.enqueuePrompt(b, input('in-5', 'second'))).toEqual({ queued: true, accepted: true });
    expect(await manager.enqueuePrompt(b, input('in-6', 'third'))).toEqual({ queued: true, accepted: true });
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'end_turn' });
    await waitFor(() => sessionRef.current.prompts.length === 6);
    await waitFor(async () => (await manager.sessionState(b.sessionId)).running === true);
    page = await manager.sessionEvents(b.sessionId, undefined, 200);
    expect(page.records.some((record: any) => record.event.type === 'turn/end' && record.event.data.reason?.error?.message === 'queued boom')).toBe(true);
    expect(page.records.some((record: any) => record.event.type === 'user/message' && record.event.data.id === 'in-6')).toBe(true);
    // Steering is unavailable without capability; cancel with clearQueue drains queued input.
    expect(await manager.enqueuePrompt(b, input('in-7', 'queued'))).toEqual({ queued: true, accepted: true });
    await expect(manager.updateQueue(b.sessionId, 'in-7', { kind: 'steer' })).rejects.toMatchObject({ code: 'STEER_UNAVAILABLE' });
    await expect(manager.updateQueue('unknown-session', 'x', { kind: 'remove' })).rejects.toMatchObject({ code: 'QUEUE_ITEM_NOT_FOUND' });
    expect(await manager.updateQueue(b.sessionId, 'in-7', { kind: 'remove' })).toEqual({ accepted: true });
    const cut: string[] = []; const sessionRef2: any = {}; const manager2 = managerFor(await tempDir(), fakeProfiles(), sessionRef2, { onInputCut: (id: string) => cut.push(id) }, { ...hooks, promptImpl: async () => ({ messageId: 'm' }) });
    const b2 = await binding(await tempDir());
    await manager2.enqueuePrompt(b2, input('in-a', 'one'));
    await manager2.enqueuePrompt(b2, input('in-b', 'two'));
    const cancel = await manager2.cancel(b2.sessionId, { clearQueue: true });
    expect(cancel).toEqual({ stopped: true, idle: true });
    expect(cut).toContain('in-b');
    expect(await manager2.cancel(b2.sessionId)).toEqual({ stopped: true, idle: true });
    expect(await manager2.cancel('missing-session')).toEqual({ stopped: true, idle: true });
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'idle' });
    await waitFor(() => !manager.hasActiveWork());
  });

  it('embeds image attachments and copies file attachments into the session workspace with fallbacks', async () => {
    const root = await tempDir(); const profiles = fakeProfiles(); const sessionRef: any = {};
    const source = await tempDir(); const imagePath = path.join(source, 'pic.png'); const filePath = path.join(source, 'note.txt');
    await writeFile(imagePath, Buffer.from([137, 80, 78, 71])); await writeFile(filePath, 'attachment body');
    let mode = 'good';
    const attachments = {
      imageHostPath: () => { if (mode === 'throw') throw new Error('image lookup failed'); return mode === 'good' ? imagePath : undefined; },
      fileHostPath: () => { if (mode === 'throw') throw new Error('file lookup failed'); return mode === 'good' ? filePath : undefined; },
    };
    const manager = managerFor(root, profiles, sessionRef, { attachments });
    const b = await binding(root);
    const attached = (id: string) => input(id, 'with attachments', [
      { kind: 'image', name: 'pic.png', image: { mediaType: 'image/png', attachmentId: 'sha256:img', name: 'pic.png', bytes: 4 } },
      { kind: 'file', name: '资料 说明.txt', file: { attachmentId: 'sha256:file', name: '资料 说明.txt', bytes: 15 } },
    ]);
    await manager.enqueuePrompt(b, attached('in-1'));
    const blocks = sessionRef.current.prompts[0].blocks;
    expect(blocks[1]).toMatchObject({ type: 'image', mimeType: 'image/png' });
    expect(Buffer.from(blocks[1].data, 'base64')).toEqual(Buffer.from([137, 80, 78, 71]));
    expect(blocks[2]).toMatchObject({ type: 'resource_link', name: '资料 说明.txt' });
    expect(blocks[3].text).toContain('已保存到当前会话工作区');
    const copied = await import('node:fs/promises').then(fs => fs.readdir(path.join(b.cwd, '.creator-studio', 'attachments')));
    expect(copied).toHaveLength(1);
    expect(await readFile(path.join(b.cwd, '.creator-studio', 'attachments', copied[0]), 'utf8')).toBe('attachment body');
    let events = await manager.sessionEvents(b.sessionId, undefined, 20);
    expect(events.records[0].event.data.content).toEqual(expect.arrayContaining([{ type: 'image', attachment: { name: 'pic.png' } }, { type: 'file', attachment: { name: '资料 说明.txt' } }]));
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'end_turn' }); await waitFor(() => !manager.hasActiveWork());
    mode = 'missing';
    await manager.enqueuePrompt(b, attached('in-2'));
    const missing = sessionRef.current.prompts[1].blocks;
    expect(missing[1].text).toContain('无法内嵌到当前 ACP 会话');
    expect(missing[2].text).toContain('无法复制到当前 ACP 会话');
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'end_turn' }); await waitFor(() => !manager.hasActiveWork());
    mode = 'throw';
    await manager.enqueuePrompt(b, attached('in-3'));
    const thrown = sessionRef.current.prompts[2].blocks;
    expect(thrown[1].text).toContain('无法内嵌到当前 ACP 会话');
    expect(thrown[2].text).toContain('无法复制到当前 ACP 会话');
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'end_turn' }); await waitFor(() => !manager.hasActiveWork());
    mode = 'good';
    await manager.enqueuePrompt(b, input('in-4', 'empty file name', [{ kind: 'file', name: '', file: { attachmentId: 'sha256:weird', name: '', bytes: 1 } }]));
    const names = await import('node:fs/promises').then(fs => fs.readdir(path.join(b.cwd, '.creator-studio', 'attachments')));
    expect(names.some(name => name.endsWith('attachment'))).toBe(true);
  });

  it('handles Studio MCP callback errors, invalid requests, missing callbacks and shutdown cleanup', async () => {
    const root = await tempDir(); const sessionRef: any = {}; const calls: any[] = []; let raw = false;
    const manager = managerFor(root, fakeProfiles(), sessionRef, { onToolCall: async (...args: any[]) => { calls.push(args); if (raw) throw 'raw failure'; throw Object.assign(new Error('tool boom'), { code: 'E_TOOL' }); } });
    const b = await binding(root);
    await manager.enqueuePrompt(b, input('in-1', 'hello'));
    const mcp = sessionRef.current.startInput.mcpServers[0];
    const env = Object.fromEntries(mcp.env.map((item: any) => [item.name, item.value]));
    const post = (body: any, token = env.CS_MCP_TOKEN, url = env.CS_MCP_URL) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    let response = await post({ sessionId: b.sessionId, name: 'creator_studio_brief_save' });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: false, error: { message: 'tool boom', code: 'E_TOOL' } });
    expect(calls[0][2]).toEqual({}); expect(calls[0][3]).toEqual(expect.any(String));
    raw = true;
    response = await post({ sessionId: b.sessionId, name: 'creator_studio_brief_save', args: { a: 1 }, callId: 'call-2' });
    expect(await response.json()).toMatchObject({ ok: false, error: { message: 'raw failure', code: 'TOOL_FAILED' } });
    expect(calls[1][3]).toBe('call-2');
    expect((await fetch(env.CS_MCP_URL, { method: 'GET' })).status).toBe(404);
    expect((await post('not json')).status).toBe(400);
    expect((await post('')).status).toBe(403);
    expect((await post({ sessionId: 1, name: 'x' }, env.CS_MCP_TOKEN)).status).toBe(403);
    expect((await post({ sessionId: b.sessionId }, env.CS_MCP_TOKEN)).status).toBe(200);
    expect(calls[2][1]).toBe('');
    expect((await post({ sessionId: b.sessionId, name: 'x' }, 'wrong-token')).status).toBe(403);
    expect((await post({ sessionId: b.sessionId, name: 'x' }, env.CS_MCP_TOKEN, env.CS_MCP_URL.replace('/tool', '/other'))).status).toBe(404);
    expect((await post('x'.repeat(4 * 1024 * 1024 + 1))).status).toBe(413);
    sessionRef.current.options.onExit(new Error('gone'));
    await tick(20);
    expect((await post({ sessionId: b.sessionId, name: 'x' })).status).toBe(409);
    // Missing callback and shutdown with pending permission + open streams.
    const ref2: any = {}; const noCallback = managerFor(await tempDir(), fakeProfiles(), ref2);
    const b2 = await binding(await tempDir());
    await noCallback.enqueuePrompt(b2, input('in-1', 'hello'));
    const mcp2 = ref2.current.startInput.mcpServers[0];
    const env2 = Object.fromEntries(mcp2.env.map((item: any) => [item.name, item.value]));
    const missing = await fetch(env2.CS_MCP_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env2.CS_MCP_TOKEN }, body: JSON.stringify({ sessionId: b2.sessionId, name: 'x' }) });
    expect(missing.status).toBe(500);
    const follow = noCallback.sessionFollow(b2.sessionId)[Symbol.asyncIterator](); await follow.next();
    const interaction = noCallback.interactionStream()[Symbol.asyncIterator]();
    const pending = ref2.current.permission({ title: 'Confirm?', subject: { type: 'tool_call', toolCall: { toolCallId: 't', title: 'Tool' } }, options: [{ optionId: 'reject', name: 'No', kind: 'reject_once' }] });
    await waitFor(() => noCallback.hasActiveWork());
    expect((await interaction.next()).value).toMatchObject({ type: 'interaction', interaction: { request: { toolName: 'Confirm?', toolCall: { toolCallId: 't' } } } });
    await noCallback.shutdown();
    expect(await pending).toEqual({ outcome: { outcome: 'cancelled' } });
    expect((await follow.next()).done).toBe(true);
    expect((await interaction.next()).done).toBe(true);
  });
  it('journals queued prompt failures that throw Error objects', async () => {
    const root = await tempDir(); const sessionRef: any = {};
    const manager = managerFor(root, fakeProfiles(), sessionRef, {}, { promptImpl: async (blocks: any, _id: string, _session: FakeSession, n: number) => { if (blocks[0]?.text === 'bad') throw new Error('bad queue'); return { messageId: 'm' + n }; } });
    const b = await binding(root); await manager.enqueuePrompt(b, input('in-1', 'first'));
    expect(await manager.enqueuePrompt(b, input('in-2', 'bad'))).toEqual({ queued: true, accepted: true });
    sessionRef.current.emit({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'end_turn' });
    await waitFor(async () => (await manager.sessionState(b.sessionId)).running === false);
    const page = await manager.sessionEvents(b.sessionId, undefined, 50);
    expect(page.records.some((record: any) => record.event.type === 'turn/end' && record.event.data.reason?.error?.message === 'bad queue')).toBe(true);
  });
  it('clears pending permissions when a running session is stopped', async () => {
    const root = await tempDir(); const sessionRef: any = {}; const manager = managerFor(root, fakeProfiles(), sessionRef);
    const b = await binding(root); await manager.enqueuePrompt(b, input('in-1', 'waiting for permission'));
    const pending = sessionRef.current.permission({ title: 'Run command?', subject: { type: 'command', command: 'echo hi', cwd: '/tmp' }, options: [{ optionId: 'reject', name: 'No', kind: 'reject_once' }] });
    await waitFor(() => manager.hasActiveWork());
    expect(await manager.cancel(b.sessionId)).toEqual({ stopped: true, idle: true });
    expect(await pending).toEqual({ outcome: { outcome: 'cancelled' } });
    await waitFor(() => !manager.hasActiveWork());
    expect(await manager.sessionState(b.sessionId)).toMatchObject({ running: false, queue: [] });
  });
  it('builds permission requests from tool names, commands and empty params, and cancels missing outcomes', async () => {
    const root = await tempDir(); const sessionRef: any = {}; const manager = managerFor(root, fakeProfiles(), sessionRef);
    const b = await binding(root); await manager.enqueuePrompt(b, input('in-1', 'permission'));
    const cases: Array<{ params: any; name: string; options: any[] }> = [
      { params: { subject: { type: 'tool_call', toolCall: { title: 'Tool title' } }, options: [{ optionId: 'allow-once', name: 'Allow', kind: 'allow_once' }] }, name: 'Tool title', options: [{ optionId: 'allow-once', name: 'Allow', kind: 'allow_once' }] },
      { params: { subject: { type: 'tool_call', toolCall: { name: 'tool-name' } }, options: [] }, name: 'tool-name', options: [] },
      { params: { subject: { type: 'command', command: 'ls', cwd: '/tmp' }, options: [] }, name: 'ls', options: [] },
      { params: {}, name: '工具调用', options: [] },
    ];
    for (const [index, item] of cases.entries()) {
      const pending = sessionRef.current.permission(item.params);
      const stream = manager.interactionStream()[Symbol.asyncIterator]();
      const frame = (await stream.next()).value;
      expect(frame.interaction.request.toolName).toBe(item.name);
      expect(frame.interaction.request.options).toEqual(item.options);
      expect(await manager.answerInteraction(frame.interaction.eventId, 'rejected', 'decision-' + index)).toEqual({ settled: true });
      await stream.return?.();
      await pending;
    }
  });
  it('handles start, resume, config and mount failures and skips unchanged config options', async () => {
    const root = await tempDir(); const sessionRef: any = {};
    const startFail = managerFor(root, fakeProfiles(), sessionRef, {}, { startError: new Error('start boom') });
    await expect(startFail.enqueuePrompt(await binding(root), input('in-1', 'hello'))).rejects.toMatchObject({ code: 'SESSION_START_FAILED' });
    const resumeBinding = await binding(root); resumeBinding.runtimeSessionId = 'existing-session';
    await expect(startFail.enqueuePrompt(resumeBinding, input('in-1', 'hello'))).rejects.toMatchObject({ code: 'SESSION_RESUME_FAILED' });
    const startString = managerFor(root, fakeProfiles(), sessionRef, {}, { startError: 'start string' });
    await expect(startString.enqueuePrompt(await binding(root), input('in-1', 'hello'))).rejects.toMatchObject({ code: 'SESSION_START_FAILED', message: expect.stringContaining('start string') });
    const configFail = managerFor(root, fakeProfiles(), sessionRef, {}, { configError: new Error('config boom') });
    await expect(configFail.enqueuePrompt(await binding(root), input('in-1', 'hello'))).rejects.toMatchObject({ code: 'SESSION_START_FAILED', message: expect.stringContaining('config boom') });
    const resumeConfig = await binding(root); resumeConfig.runtimeSessionId = 'existing-config';
    await expect(configFail.enqueuePrompt(resumeConfig, input('in-1', 'hello'))).rejects.toMatchObject({ code: 'SESSION_RESUME_FAILED', message: expect.stringContaining('config boom') });
    const configString = managerFor(root, fakeProfiles(), sessionRef, {}, { configError: 'config string' });
    await expect(configString.enqueuePrompt(await binding(root), input('in-1', 'hello'))).rejects.toMatchObject({ code: 'SESSION_START_FAILED', message: expect.stringContaining('config string') });
    const noMessage = managerFor(root, fakeProfiles({ status: vi.fn(async (runtime: string) => ({ id: runtime, name: 'Codex', available: false, prepared: false })) }), sessionRef);
    await expect(noMessage.enqueuePrompt(await binding(root), input('in-1', 'hello'))).rejects.toThrow('尚未准备');
    const skipped = managerFor(root, fakeProfiles(), sessionRef, {}, { startResult: (input: any) => ({ sessionId: input.sessionId || 'same', configOptions: [{ configId: 'model', currentValue: 'm1', options: [{ value: 'm1' }] }, { configId: 'effort', currentValue: 'low' }, { configId: 'mode', currentValue: 'acceptEdits' }], initialize: {}, capabilities: {}, resumed: false }) });
    await skipped.enqueuePrompt(await binding(root), input('in-1', 'hello'));
    expect(sessionRef.current.configCalls).toEqual([]);
    const missingAdapter = managerFor(root, fakeProfiles({ adapterEntry: () => '/nonexistent/adapter.js' }), sessionRef);
    await expect(missingAdapter.enqueuePrompt(await binding(root), input('in-1', 'hello'))).rejects.toThrow('适配器未安装');
    const missingMcp = managerFor(root, fakeProfiles(), sessionRef, { mcpServerPath: '/nonexistent/mcp.js' });
    await expect(missingMcp.enqueuePrompt(await binding(root), input('in-1', 'hello'))).rejects.toMatchObject({ code: 'MCP_SERVER_UNAVAILABLE' });
    const badSkill = { id: 'skill-bad', slug: 'bad-skill', name: 'Bad', description: 'bad', category: 'test', icon: 'capability', color: '#000', draftFiles: [], stableVersion: 999, stableHistory: [], versions: [], updatedAt: '2026-12-29T00:00:00.000Z' };
    const skillBinding = await binding(root); skillBinding.spec.skills = [badSkill];
    const mountFail = managerFor(root, fakeProfiles(), sessionRef);
    await expect(mountFail.enqueuePrompt(skillBinding, input('in-1', 'hello'))).rejects.toMatchObject({ code: 'SKILL_MOUNT_FAILED' });
    const invalidRuntime = await binding(root, 'unknown');
    await expect(mountFail.enqueuePrompt(invalidRuntime, input('in-1', 'hello'))).rejects.toMatchObject({ code: 'RUNTIME_UNAVAILABLE' });
    await mountFail.shutdown();
    await expect(mountFail.enqueuePrompt(await binding(root), input('in-1', 'hello'))).rejects.toMatchObject({ code: 'RUNTIME_UNAVAILABLE' });
    const fallbackRef: any = {};
    const fallback = new AcpRuntimeManager({ rootDir: await tempDir(), profiles: fakeProfiles({ mcpServerPath: vi.fn(() => fileURLToPath(import.meta.url)) }), createSession: (options: any) => { const session = new FakeSession(options); fallbackRef.current = session; return session as any; } });
    managers.push(fallback);
    await fallback.enqueuePrompt(await binding(root), input('in-1', 'hello'));
    expect(fallbackRef.current.startInput.mcpServers[0].args[0]).toBe(fileURLToPath(import.meta.url));
    const optionRef: any = {};
    const optionMissing = managerFor(root, fakeProfiles({ sessionConfig: vi.fn(async () => ({ models: [], efforts: [], modes: [], configIds: { model: 'model', effort: 'effort', mode: 'mode' } })) }), optionRef, {}, { startResult: (input: any) => ({ sessionId: input.sessionId || 'opt', configOptions: [{ configId: 'model' }], initialize: {}, capabilities: {}, resumed: false }) });
    await optionMissing.enqueuePrompt(await binding(root), input('in-1', 'hello'));
    expect(optionRef.current.configCalls.map((call: any) => call.configId)).toEqual(['model', 'effort', 'mode']);
  });

  it('accepts sparse bindings and a missing stored catalog without inventing config', async () => {
    const root = await tempDir(); const sessionRef: any = {};
    const manager = managerFor(root, fakeProfiles({ sessionConfig: vi.fn(async () => null) }), sessionRef, {}, { startResult: (input: any) => ({ sessionId: input.sessionId || 'sparse', configOptions: [], initialize: {}, capabilities: {}, resumed: false }) });
    const sparse = await binding(root); delete (sparse as any).runtime; delete sparse.spec.runtimeConfig; delete sparse.spec.skills;
    await manager.enqueuePrompt(sparse, input('in-1', 'hello'));
    expect(sessionRef.current.startInput.sessionId).toBeUndefined();
    expect(sessionRef.current.configCalls).toEqual([]);
    expect(manager.hasLiveSession(sparse.sessionId)).toBe(true);
  });
  it('reports unavailable runtimes and preparation failures without inventing availability', async () => {
    const root = await tempDir(); const profiles = fakeProfiles({ status: vi.fn(async (runtime: string) => ({ id: runtime, name: 'Codex', available: false, prepared: false, message: '尚未准备' })) });
    const sessionRef: any = {}; const manager = managerFor(root, profiles, sessionRef);
    const b = await binding(root);
    await expect(manager.enqueuePrompt(b, input('in-1', 'hello'))).rejects.toMatchObject({ code: 'RUNTIME_UNAVAILABLE' });
    await expect(manager.prepareRuntime('unknown', true)).rejects.toThrow('不支持的执行运行时');
    await expect(manager.prepareRuntime('codex', false)).resolves.toMatchObject({ available: true });
  });
});