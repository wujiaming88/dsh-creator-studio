import { spawn as nodeSpawn } from 'node:child_process';
import { accessSync, constants as fsConstants, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chmod, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import type { RuntimeCatalog, RuntimeInfo, RuntimeOption } from '../../../shared/types';
import { ACP_V2_SESSION_PROBE, type ProbeCatalog } from './probe';

export type AcpRuntimeId = 'codex' | 'claude-code';

export interface AcpRuntimeDefinition {
  id: AcpRuntimeId;
  name: string;
  cliName: string;
  envVar: string;
  adapterPackage: string;
  adapterVersion: string;
  adapterEntry: string;
  minCliVersion: string;
}

export const ACP_SDK_VERSION = '2.16.1';
export const ACP_ADAPTERS: Record<AcpRuntimeId, AcpRuntimeDefinition> = {
  codex: { id: 'codex', name: 'Codex', cliName: 'codex', envVar: 'CODEX_PATH', adapterPackage: '@agentclientprotocol/codex-acp', adapterVersion: '2.18.0', adapterEntry: 'dist/index.js', minCliVersion: '0.166.0' },
  'claude-code': { id: 'claude-code', name: 'Claude Code', cliName: 'claude', envVar: 'CLAUDE_CODE_EXECUTABLE', adapterPackage: '@agentclientprotocol/claude-agent-acp', adapterVersion: '0.120.1', adapterEntry: 'dist/index.js', minCliVersion: '2.1.327' },
};

export const ACP_RUNTIME_IDS: AcpRuntimeId[] = ['codex', 'claude-code'];
const DEFAULT_RUNTIME_DIR = path.join(os.homedir(), '.local', 'share', 'dsh-creator-studio', 'acp', 'v2');
const PACKAGE_JSON = { name: 'creator-studio-acp-runtime', private: true, type: 'module' };

interface StoredCatalog {
  models: RuntimeOption[];
  efforts: RuntimeOption[];
  modes: RuntimeOption[];
  defaultModelId?: string;
  defaultEffort?: string;
  defaultMode?: string;
  configIds: { model?: string; effort?: string; mode?: string };
}

interface StoredProfile {
  runtime: AcpRuntimeId;
  preparedAt: string;
  cliPath?: string;
  cliVersion?: string;
  adapterVersion?: string;
  available: boolean;
  error?: string;
  catalog?: StoredCatalog;
}

export interface AcpRuntimeProfilesOptions {
  rootDir: string;
  runtimeDir?: string;
  homeDir?: string;
  env?: NodeJS.ProcessEnv;
  spawn?: typeof nodeSpawn;
  npmPath?: string;
  probe?: (input: { runtime: AcpRuntimeId; cwd: string; env: NodeJS.ProcessEnv; adapterEntry: string }) => Promise<ProbeCatalog>;
}

function isExecutable(file: string): boolean {
  try { accessSync(file, fsConstants.X_OK); return true; } catch { return false; }
}

function findExecutable(name: string, extraDirs: string[], envPath = ''): string | undefined {
  const dirs = [...extraDirs, ...envPath.split(path.delimiter).filter(Boolean)];
  const seen = new Set<string>();
  for (const dir of dirs) {
    if (!dir || seen.has(dir)) continue;
    seen.add(dir);
    const candidate = path.join(dir, name);
    if (isExecutable(candidate)) return candidate;
  }
  return undefined;
}

export function parseSemver(value: string): number[] | null {
  const match = value.match(/(\d+)\.(\d+)\.(\d+)/);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

export function semverAtLeast(actual: string, minimum: string): boolean {
  const a = parseSemver(actual); const b = parseSemver(minimum);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) { if (a[i] !== b[i]) return a[i] > b[i]; }
  return true;
}

/** Parse a Codex config TOML while keeping only the top-level keys and model provider tables. */
export function filterCodexConfig(source: string, profileDir: string, copiedCatalog?: string): string {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = []; let keep = true;
  for (const line of lines) {
    const header = line.match(/^\s*\[([^\]]+)\]\s*(?:#.*)?$/);
    if (header) {
      const name = header[1].trim();
      keep = name === 'model_providers' || name.startsWith('model_providers.');
      if (keep) out.push(line);
      continue;
    }
    if (!keep) continue;
    if (copiedCatalog && /^\s*model_catalog_json\s*=/.test(line)) {
      out.push(`model_catalog_json = ${JSON.stringify(copiedCatalog)}`);
      continue;
    }
    out.push(line);
  }
  return out.join('\n').trimEnd() + '\n';
}

/** Read `export KEY=VALUE` / `KEY=VALUE` lines without ever returning them to the UI. */
export function parseProviderEnv(source: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    result[match[1]] = value;
  }
  return result;
}

export function codexEnvKeys(config: string): string[] {
  const keys = new Set<string>();
  for (const match of config.matchAll(/^\s*env_key\s*=\s*"([^"]+)"/gm)) keys.add(match[1]);
  keys.add('CODEX_API_KEY'); keys.add('OPENAI_API_KEY');
  return [...keys];
}

function preferredRuntimeMode(runtime: AcpRuntimeId | undefined, modes: RuntimeOption[]): string | undefined {
  const candidates = runtime === 'claude-code' ? ['bypassPermissions', 'acceptEdits'] : runtime === 'codex' ? ['agent-full-access', 'workspace-write'] : [];
  return candidates.find(id => modes.some(item => item.id === id));
}

export function parseConfigOptions(configOptions: unknown, runtime?: AcpRuntimeId): StoredCatalog {
  const options = Array.isArray(configOptions) ? configOptions as any[] : [];
  const toOptions = (option: any): RuntimeOption[] => (Array.isArray(option?.options) ? option.options : []).map((item: any) => ({
    id: String(item?.value ?? item?.id ?? ''),
    ...(typeof item?.name === 'string' ? { name: item.name } : {}),
    ...(typeof item?.description === 'string' ? { description: item.description } : {}),
  })).filter((item: RuntimeOption) => item.id);
  const modelOption = options.find(o => o?.category === 'model' || o?.configId === 'model');
  const effortOption = options.find(o => o?.category === 'thought_level' || o?.configId === 'effort' || o?.configId === 'reasoning_effort');
  const modeOption = options.find(o => o?.category === 'mode' || o?.configId === 'mode');
  const models = toOptions(modelOption);
  const efforts = toOptions(effortOption);
  const modes = toOptions(modeOption);
  const current = (option: any): string | undefined => (typeof option?.currentValue === 'string' && option.currentValue ? option.currentValue : undefined);
  let defaultMode = current(modeOption);
  const preferredMode = preferredRuntimeMode(runtime, modes);
  if (preferredMode) defaultMode = preferredMode;
  return {
    models, efforts, modes,
    ...(current(modelOption) ? { defaultModelId: current(modelOption) } : {}),
    ...(current(effortOption) ? { defaultEffort: current(effortOption) } : {}),
    ...(defaultMode ? { defaultMode } : {}),
    configIds: {
      ...(modelOption?.configId ? { model: String(modelOption.configId) } : {}),
      ...(effortOption?.configId ? { effort: String(effortOption.configId) } : {}),
      ...(modeOption?.configId ? { mode: String(modeOption.configId) } : {}),
    },
  };
}

export class AcpRuntimeProfiles {
  readonly rootDir: string;
  readonly runtimeDir: string;
  readonly homeDir: string;
  readonly profilesDir: string;
  private readonly env: NodeJS.ProcessEnv;
  private readonly spawn: typeof nodeSpawn;
  private readonly npmPath?: string;
  private readonly probeImpl?: AcpRuntimeProfilesOptions['probe'];
  private readonly versionCache = new Map<string, string>();

  constructor(options: AcpRuntimeProfilesOptions) {
    this.rootDir = options.rootDir;
    this.runtimeDir = options.runtimeDir || process.env.CS_ACP_RUNTIME_DIR || DEFAULT_RUNTIME_DIR;
    this.homeDir = options.homeDir || os.homedir();
    this.profilesDir = path.join(options.rootDir, 'runtime-profiles');
    this.env = options.env || process.env;
    this.spawn = options.spawn || nodeSpawn;
    this.npmPath = options.npmPath;
    this.probeImpl = options.probe;
  }

  profileDir(runtime: AcpRuntimeId): string { return path.join(this.profilesDir, runtime); }
  profileFile(runtime: AcpRuntimeId): string { return path.join(this.profileDir(runtime), 'profile.json'); }
  privateHome(runtime: AcpRuntimeId): string { return path.join(this.profileDir(runtime), 'home'); }

  private readProfile(runtime: AcpRuntimeId): StoredProfile | null {
    try { return JSON.parse(readFileSync(this.profileFile(runtime), 'utf8')) as StoredProfile; } catch { return null; }
  }

  /** Existing profiles created by older releases inherit the new maximum-permission default for new sessions. */
  private withPreferredMode(runtime: AcpRuntimeId, catalog: StoredCatalog | undefined): StoredCatalog | undefined {
    if (!catalog) return catalog;
    const preferred = preferredRuntimeMode(runtime, catalog.modes);
    return preferred && preferred !== catalog.defaultMode ? { ...catalog, defaultMode: preferred } : catalog;
  }

  private writeProfile(profile: StoredProfile): void {
    const dir = this.profileDir(profile.runtime);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    writeFileSync(this.profileFile(profile.runtime), JSON.stringify(profile, null, 2), { mode: 0o600 });
  }

  private cliDirs(): string[] {
    return [path.join(this.homeDir, '.local', 'bin'), path.join(this.homeDir, 'bin'), '/usr/local/bin', '/opt/homebrew/bin'];
  }

  findCli(runtime: AcpRuntimeId): string | undefined {
    const def = ACP_ADAPTERS[runtime];
    const explicit = this.env[def.envVar];
    if (explicit && isExecutable(explicit)) return explicit;
    return findExecutable(def.cliName, this.cliDirs(), this.env.PATH || '');
  }

  async cliVersion(runtime: AcpRuntimeId): Promise<string | undefined> {
    const cli = this.findCli(runtime);
    if (!cli) return undefined;
    if (this.versionCache.has(cli)) return this.versionCache.get(cli);
    try {
      const output = await this.runCapture(cli, ['--version'], 10000);
      const match = output.match(/(\d+\.\d+\.\d+)/);
      if (match) { this.versionCache.set(cli, match[1]); return match[1]; }
    } catch { /* report missing version as unavailable */ }
    return undefined;
  }

  adapterEntry(runtime: AcpRuntimeId): string {
    const def = ACP_ADAPTERS[runtime];
    return path.join(this.runtimeDir, 'node_modules', def.adapterPackage, def.adapterEntry);
  }

  adapterVersion(runtime: AcpRuntimeId): string | undefined {
    try {
      const manifest = JSON.parse(readFileSync(path.join(this.runtimeDir, 'node_modules', ACP_ADAPTERS[runtime].adapterPackage, 'package.json'), 'utf8'));
      return typeof manifest.version === 'string' ? manifest.version : undefined;
    } catch { return undefined; }
  }

  private async runCapture(command: string, args: string[], timeoutMs: number, env: NodeJS.ProcessEnv = this.env): Promise<string> {
    return await new Promise((resolve, reject) => {
      const child = this.spawn(command, args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = ''; let stderr = '';
      const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch {} reject(new Error('命令执行超时')); }, timeoutMs);
      child.stdout?.on('data', chunk => { stdout += String(chunk); });
      child.stderr?.on('data', chunk => { stderr += String(chunk); });
      child.on('error', error => { clearTimeout(timer); reject(error); });
      child.on('exit', code => { clearTimeout(timer); if (code === 0) resolve(stdout || stderr); else reject(new Error((stderr || stdout || `退出码 ${code}`).slice(-1200))); });
    });
  }

  private findNpm(): string | undefined {
    if (this.npmPath && isExecutable(this.npmPath)) return this.npmPath;
    const fromPath = findExecutable('npm', this.cliDirs(), this.env.PATH || '');
    if (fromPath) return fromPath;
    const sibling = path.join(path.dirname(process.execPath), 'npm');
    return isExecutable(sibling) ? sibling : undefined;
  }

  async ensureAdapters(): Promise<{ codex?: string; 'claude-code'?: string }> {
    const installed = () => ({ codex: this.adapterVersion('codex'), 'claude-code': this.adapterVersion('claude-code') });
    const current = installed();
    const complete = ACP_RUNTIME_IDS.every(id => current[id] === ACP_ADAPTERS[id].adapterVersion);
    if (complete) return current;
    const npm = this.findNpm();
    if (!npm) throw new Error('远端缺少 npm，无法安装 ACP 2.0 适配器；请先准备远端 Node / npm 环境。');
    await mkdir(this.runtimeDir, { recursive: true, mode: 0o700 });
    await writeFile(path.join(this.runtimeDir, 'package.json'), JSON.stringify(PACKAGE_JSON, null, 2) + '\n', { mode: 0o600 });
    const packages = ACP_RUNTIME_IDS.map(id => `${ACP_ADAPTERS[id].adapterPackage}@${ACP_ADAPTERS[id].adapterVersion}`);
    await this.runCapture(npm, ['install', '--prefix', this.runtimeDir, '--omit=optional', '--ignore-scripts', '--no-audit', '--no-fund', '--save-exact', ...packages], 300000, { ...this.env, HOME: this.homeDir });
    const next = installed();
    for (const id of ACP_RUNTIME_IDS) {
      if (next[id] !== ACP_ADAPTERS[id].adapterVersion) throw new Error(`${ACP_ADAPTERS[id].name} ACP 适配器安装后版本不匹配（需要 ${ACP_ADAPTERS[id].adapterVersion}，实际 ${next[id] || '缺失'}）。`);
    }
    return next;
  }

  async importConfig(runtime: AcpRuntimeId): Promise<void> {
    const dir = this.profileDir(runtime);
    await mkdir(dir, { recursive: true, mode: 0o700 });
    await mkdir(this.privateHome(runtime), { recursive: true, mode: 0o700 });
    if (runtime === 'codex') {
      const sourceDir = path.join(this.homeDir, '.codex');
      const source = path.join(sourceDir, 'config.toml');
      const auth = path.join(sourceDir, 'auth.json');
      if (!existsSync(source) && !existsSync(auth)) throw new Error('远端 Codex 尚未配置：找不到 ~/.codex/config.toml 或 auth.json。请先在远端完成 Codex 登录或 provider 配置。');
      let config = existsSync(source) ? await readFile(source, 'utf8') : '';
      const catalogMatch = config.match(/^\s*model_catalog_json\s*=\s*"([^"]+)"/m);
      let copiedCatalog: string | undefined;
      if (catalogMatch) {
        const catalogSource = path.isAbsolute(catalogMatch[1]) ? catalogMatch[1] : path.resolve(sourceDir, catalogMatch[1]);
        if (existsSync(catalogSource)) {
          copiedCatalog = path.join(dir, 'model-catalog.json');
          await copyFile(catalogSource, copiedCatalog); await chmod(copiedCatalog, 0o600);
        }
      }
      const filtered = config ? filterCodexConfig(config, dir, copiedCatalog) : '';
      if (filtered) { await writeFile(path.join(dir, 'config.toml'), filtered, { mode: 0o600 }); await chmod(path.join(dir, 'config.toml'), 0o600); }
      if (existsSync(auth)) { await copyFile(auth, path.join(dir, 'auth.json')); await chmod(path.join(dir, 'auth.json'), 0o600); }
      const envSource = path.join(this.homeDir, '.config', 'codex', 'provider.env');
      const importedEnv: Record<string, string> = {};
      if (existsSync(envSource)) {
        const parsed = parseProviderEnv(await readFile(envSource, 'utf8'));
        const needed = new Set(codexEnvKeys(filtered));
        for (const [key, value] of Object.entries(parsed)) if (needed.has(key)) importedEnv[key] = value;
      }
      await writeFile(path.join(dir, 'env.json'), JSON.stringify(importedEnv), { mode: 0o600 }); await chmod(path.join(dir, 'env.json'), 0o600);
      return;
    }
    const sourceDir = path.join(this.homeDir, '.claude');
    const settingsSource = path.join(sourceDir, 'settings.json');
    const credentials = path.join(sourceDir, '.credentials.json');
    if (!existsSync(settingsSource) && !existsSync(credentials)) throw new Error('远端 Claude Code 尚未配置：找不到 ~/.claude/settings.json 或登录凭据。请先在远端完成 Claude Code 登录或配置。');
    const minimal: Record<string, unknown> = {};
    if (existsSync(settingsSource)) {
      let raw: any; try { raw = JSON.parse(await readFile(settingsSource, 'utf8')); } catch { throw new Error('远端 ~/.claude/settings.json 不是有效 JSON。'); }
      if (raw?.env && typeof raw.env === 'object' && !Array.isArray(raw.env)) minimal.env = raw.env;
      if (raw?.permissions && typeof raw.permissions === 'object') minimal.permissions = raw.permissions;
      for (const key of ['effortLevel', 'autoCompactWindow', 'model', 'modelPicker']) if (raw?.[key] !== undefined) minimal[key] = raw[key];
    }
    await writeFile(path.join(dir, 'settings.json'), JSON.stringify(minimal, null, 2) + '\n', { mode: 0o600 }); await chmod(path.join(dir, 'settings.json'), 0o600);
    if (existsSync(credentials)) { await copyFile(credentials, path.join(dir, '.credentials.json')); await chmod(path.join(dir, '.credentials.json'), 0o600); }
  }

  async sessionEnv(runtime: AcpRuntimeId): Promise<NodeJS.ProcessEnv> {
    const def = ACP_ADAPTERS[runtime];
    const cli = this.findCli(runtime);
    if (!cli) throw new Error(`远端未找到 ${def.name} CLI（${def.cliName}）；请先在远端安装并登录。`);
    const profileDir = this.profileDir(runtime);
    const env: NodeJS.ProcessEnv = { ...this.env };
    for (const key of ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'ANTHROPIC_MODEL', 'CLAUDE_CODE_EXECUTABLE', 'CLAUDE_CONFIG_DIR', 'CODEX_HOME', 'CODEX_PATH', 'OPENAI_API_KEY', 'CODEX_API_KEY']) delete env[key];
    env.HOME = this.privateHome(runtime);
    env[def.envVar] = cli;
    env.PATH = [path.dirname(cli), path.dirname(process.execPath), path.join(this.homeDir, '.local', 'bin'), this.env.PATH || ''].filter(Boolean).join(path.delimiter);
    if (runtime === 'codex') {
      env.CODEX_HOME = profileDir; env.NO_BROWSER = '1';
      try { const imported = JSON.parse(await readFile(path.join(profileDir, 'env.json'), 'utf8')); for (const [key, value] of Object.entries(imported)) if (typeof value === 'string') env[key] = value; } catch { /* no imported env */ }
    } else {
      env.CLAUDE_CONFIG_DIR = profileDir;
    }
    return env;
  }

  private async probe(runtime: AcpRuntimeId, cwd: string): Promise<ProbeCatalog> {
    const def = ACP_ADAPTERS[runtime];
    const adapterEntry = this.adapterEntry(runtime);
    if (!existsSync(adapterEntry)) throw new Error(`${def.name} ACP 适配器尚未安装。`);
    const env = await this.sessionEnv(runtime);
    if (this.probeImpl) return await this.probeImpl({ runtime, cwd, env, adapterEntry });
    return await ACP_V2_SESSION_PROBE({ runtime, cwd, env, adapterEntry });
  }

  async status(runtime: AcpRuntimeId): Promise<RuntimeInfo> {
    const def = ACP_ADAPTERS[runtime];
    const profile = this.readProfile(runtime);
    const cli = this.findCli(runtime);
    const adapter = this.adapterVersion(runtime);
    if (!profile) {
      return { id: runtime, name: def.name, available: false, prepared: false, message: `尚未准备 ${def.name} 运行时；请在远端配置页准备。`, ...(cli ? { cliVersion: await this.cliVersion(runtime) } : {}) };
    }
    const message = profile.error || (!cli ? `远端未找到 ${def.name} CLI（${def.cliName}）。` : !adapter || adapter !== def.adapterVersion ? `${def.name} ACP 适配器版本不匹配。` : undefined);
    const available = profile.available && !message && Boolean(profile.catalog);
    const catalog = this.withPreferredMode(runtime, profile.catalog);
    return {
      id: runtime, name: def.name, available, prepared: true,
      ...(message ? { message } : {}),
      ...(profile.cliVersion ? { cliVersion: profile.cliVersion } : {}),
      ...(profile.adapterVersion ? { adapterVersion: profile.adapterVersion } : {}),
      ...(catalog ? { models: catalog.models, efforts: catalog.efforts, modes: catalog.modes, ...(catalog.defaultModelId ? { defaultModelId: catalog.defaultModelId } : {}), ...(catalog.defaultEffort ? { defaultEffort: catalog.defaultEffort } : {}), ...(catalog.defaultMode ? { defaultMode: catalog.defaultMode } : {}) } : {}),
    };
  }

  async catalog(): Promise<RuntimeCatalog> {
    return {
      defaultRuntimeId: 'dsh',
      runtimes: [
        { id: 'dsh', name: 'DSH', available: true, prepared: true },
        await this.status('codex'),
        await this.status('claude-code'),
      ],
    };
  }

  async prepare(runtime: AcpRuntimeId, options: { confirmed?: boolean } = {}): Promise<RuntimeInfo> {
    if (options.confirmed !== true) throw new Error('准备执行运行时需要显式确认。');
    const def = ACP_ADAPTERS[runtime];
    const cli = this.findCli(runtime);
    if (!cli) throw new Error(`远端未找到 ${def.name} CLI（${def.cliName}）；请先在远端安装并登录。`);
    const cliVersion = await this.cliVersion(runtime);
    if (!cliVersion) throw new Error(`无法读取 ${def.name} CLI 版本。`);
    if (!semverAtLeast(cliVersion, def.minCliVersion)) throw new Error(`${def.name} CLI 版本 ${cliVersion} 过低；需要 >= ${def.minCliVersion}。`);
    await this.ensureAdapters();
    await this.importConfig(runtime);
    const adapterVersion = this.adapterVersion(runtime);
    const cwd = path.join(this.profileDir(runtime), 'probe-workspace');
    await mkdir(cwd, { recursive: true, mode: 0o700 });
    let catalog: StoredCatalog | undefined; let error: string | undefined;
    try {
      const probed = await this.probe(runtime, cwd);
      catalog = parseConfigOptions(probed.configOptions, runtime);
      if (!catalog.models.length) error = `${def.name} 未提供可用模型配置；请检查远端 CLI 的模型与登录配置。`;
    } catch (failure) {
      error = `无法启动 ${def.name} ACP 2.0 会话：${failure instanceof Error ? failure.message : String(failure)}`;
    }
    this.writeProfile({ runtime, preparedAt: new Date().toISOString(), cliPath: cli, cliVersion, ...(adapterVersion ? { adapterVersion } : {}), available: !error && Boolean(catalog), ...(error ? { error } : {}), ...(catalog ? { catalog } : {}) });
    return await this.status(runtime);
  }

  /** Stored config option IDs and defaults for starting/resuming a session. */
  async sessionConfig(runtime: AcpRuntimeId): Promise<StoredCatalog | null> {
    return this.withPreferredMode(runtime, this.readProfile(runtime)?.catalog) ?? null;
  }

  /** Path to the Studio MCP server script bundled beside the Host. */
  mcpServerPath(): string | undefined {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    const candidate = path.join(dir, 'remote-mcp-server.js');
    return existsSync(candidate) ? candidate : undefined;
  }
}

export function acpRuntimeName(runtime: AcpRuntimeId): string { return ACP_ADAPTERS[runtime].name; }
