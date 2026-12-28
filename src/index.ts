import os from 'node:os';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { RemoteStudioCoordinator } from './host/remote/runtime';
import { createRemoteRuntimeRoute } from './host/remote/server';
import { LocalRemoteController, createRemoteControlRoute } from './host/remote/control';
import { listLocalModelSources, readLocalModelProvider } from './host/remote/model-config';
import { createStudioRoute } from './host/server';
import { createDshLlmBridge } from './host/llm';
import { createDshAgentSessionBridge } from './host/agent-session';
import { createDshAttachmentBridge } from './host/attachments';
import { createDshExecutionBridge } from './host/execution';
import { createSkillSaveTool } from './host/skill-tool';
import { createBriefSaveTool } from './host/brief-tool';
import { createExecutionCompleteTool } from './host/execution-tool';
import { createMediaTools, type MediaRuntime } from './host/media-tools';
import { STUDIO_API_PREFIX } from './shared/constants';
import { StudioEngine } from './host/studio';

export const name = 'creator-studio';
export const inject = ['webServer'];

interface ApplyConfig {
  studioRoot?: unknown;
  apiPath?: unknown;
  runtimeOnly?: unknown;
  remoteStateRoot?: unknown;
}

export function defaultStudioRoot(): string {
  const legacyRoot = path.join(os.homedir(), '.dsh', 'creator-studio');
  const profileDir = process.env.DSH_PROFILE_DIR;
  if (!profileDir) return legacyRoot;
  const profileRoot = path.join(profileDir, 'data', 'creator-studio');
  // Older Desktop installs used the home library. Keep its session and brief
  // paths intact when the new profile location has not acquired its own DB.
  if (process.env.DSH_PROFILE === 'desktop'
    && !existsSync(path.join(profileRoot, 'studio.db'))
    && existsSync(path.join(legacyRoot, 'studio.db'))) {
    return legacyRoot;
  }
  return profileRoot;
}

function configuredRoot(config: ApplyConfig): string {
  return typeof config.studioRoot === 'string' && config.studioRoot.trim()
    ? path.resolve(config.studioRoot.trim())
    : defaultStudioRoot();
}

function configuredPath(config: ApplyConfig): string {
  const value = typeof config.apiPath === 'string' ? config.apiPath.trim() : '';
  if (!value) return STUDIO_API_PREFIX;
  if (!value.startsWith('/')) throw new Error('creator-studio: apiPath must start with /');
  return value.replace(/\/+$/, '') || STUDIO_API_PREFIX;
}

/**
 * Build all Creator Studio Agent tools once. They are registered later on
 * each owned DSH Agent scope, never on the plugin root: DSH inherits root
 * tools into every session, including unrelated native conversations.
 */
export function createCreatorStudioTools(engine: StudioEngine, runtime: MediaRuntime): any[] {
  return [
    createSkillSaveTool(engine),
    createBriefSaveTool(engine),
    createExecutionCompleteTool(engine),
    ...createMediaTools({ runtime }),
  ];
}

/** True only for the native sessions whose cwd this plugin created. */
export function isCreatorStudioAgent(agent: any, rootDir: string): boolean {
  const sessionId = String(agent?.session?.id ?? agent?.session?.header?.id ?? agent?.id ?? '').trim();
  const cwd = String(agent?.session?.header?.cwd ?? '').trim();
  if (!sessionId.startsWith('creator-studio-') || !cwd) return false;
  return path.resolve(cwd) === path.resolve(rootDir, 'sessions', sessionId);
}

/**
 * Register the definitions on one exact DSH Agent scope. The `agent/created`
 * event also covers sessions DSH resumes on its own; the root scope must stay
 * untouched so ordinary DSH sessions never see Creator Studio's tools.
 */
export function registerCreatorStudioTools(agent: any, definitions: readonly any[], rootDir: string): Array<() => void> {
  if (!isCreatorStudioAgent(agent, rootDir)) return [];
  const tools = agent?.ctx?.get?.('tools') ?? agent?.ctx?.tools;
  if (!tools || typeof tools.register !== 'function') throw new Error('DSH 未提供会话级工具注册服务');
  return definitions.map(definition => tools.register(definition));
}

/**
 * DSH bundle entry. The Host owns the local SQLite store, exposes an authenticated
 * same-origin JSON API for the launcher/management UI, and registers the Skill
 * authoring / brief / execution tools scoped to their Creator Studio sessions,
 * with DSH-native media tools backed by the configured Ark generation models.
 */
export function apply(ctx: any, rawConfig: unknown = {}): unknown {
  const config = (rawConfig && typeof rawConfig === 'object' ? rawConfig : {}) as ApplyConfig;
  const get = (service: string) => (typeof ctx.get === 'function' ? ctx.get(service) : undefined);
  const agents = get('agents');
  const agentPresets = get('agentPresets');
  const agentDefaultModel = get('agentDefaultModel');
  const sessionTitle = get('sessionTitle');
  const attachments = createDshAttachmentBridge(get('attachments'));
  const rootDir = configuredRoot(config);
  const llm = createDshLlmBridge({ llm: get('llm'), modelController: get('modelController') });
  if (config.runtimeOnly === true) {
    const connection = get('connection');
    if (!connection) throw new Error('远端运行时需要 DSH 公开连接服务');
    const ownFile = fileURLToPath(import.meta.url);
    const hostHash = createHash('sha256').update(readFileSync(ownFile)).digest('hex');
    const anchor = get('profileContext')?.installAnchor;
    let dshVersion: string | undefined;
    if (typeof anchor === 'string') {
      try { dshVersion = JSON.parse(readFileSync(anchor, 'utf8')).version; } catch { /* report unknown, never invent an installed version */ }
    }
    let coordinator: RemoteStudioCoordinator;
    const registrations = new Map<any, Array<() => void>>();
    let definitions: any[] = [];
    const attach = (agent: any) => {
      if (!agent || registrations.has(agent)) return;
      const id = String(agent.session?.id ?? agent.session?.header?.id ?? agent.id ?? '');
      const cwd = String(agent.session?.header?.cwd ?? '');
      if (!coordinator.ownsSession(id, cwd)) return;
      const tools = agent.ctx?.get?.('tools') ?? agent.ctx?.tools;
      if (!tools?.register) throw new Error('远端缺少会话级工具注册服务');
      registrations.set(agent, definitions.map(tool => tools.register(tool)));
    };
    coordinator = new RemoteStudioCoordinator({ rootDir, hostHash, dshVersion, runtimeOnly: true, onAgent: attach,
      services: { agents, agentPresets, agentDefaultModel, sessionTitle, attachments, llm, nativeLlm: get('llm'), sessionController: get('sessionController'), connection, settings: get('settings'), credentials: get('credentials') } });
    const base = createCreatorStudioTools(coordinator.engine, { credentials: get('credentials'), llm, workingDirectory: get('workingDirectory') });
    definitions = base.map((definition, index) => ({ ...definition, execute: async (args: unknown, exec: any) => {
      const id = String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? '');
      const cwd = String(exec?.agent?.session?.header?.cwd ?? '');
      coordinator.assertToolSession(id, cwd);
      await coordinator.assertToolAgent(exec?.agent);
      if (index >= 3) return coordinator.runMediaTool(definition.name, args, exec, () => definition.execute(args, exec));
      const result = await definition.execute(args, exec);
      coordinator.assertToolSession(id, cwd);
      await coordinator.assertToolAgent(exec?.agent);
      return result;
    }}));
    ctx.effect(() => () => {
      coordinator.close();
      for (const disposers of registrations.values()) for (const dispose of disposers) { try { dispose?.(); } catch { /* disposed Agent */ } }
      registrations.clear();
    });
    if (typeof ctx.on === 'function') ctx.effect(() => {
      const created = ctx.on('agent/created', (payload: any) => attach(payload?.agent));
      const disposed = ctx.on('agent/disposed', (payload: any) => registrations.delete(payload?.agent));
      return () => { created?.(); disposed?.(); };
    });
    return ctx.effect(() => ctx.webServer.register(createRemoteRuntimeRoute(coordinator, connection)));
  }
  let studioTools: any[] = [];
  const scopedRegistrations = new Map<any, Array<() => void>>();
  const ensureScopedTools = (agent: any): void => {
    if (!agent || scopedRegistrations.has(agent)) return;
    const disposers = registerCreatorStudioTools(agent, studioTools, rootDir);
    if (disposers.length) scopedRegistrations.set(agent, disposers);
  };
  const agentSessions = createDshAgentSessionBridge(
    { agents, agentPresets, agentDefaultModel, sessionTitle, attachments },
    { rootDir, onAgent: ensureScopedTools },
  );
  const engine = new StudioEngine({
    rootDir,
    llm,
    agentSessions,
    execution: createDshExecutionBridge(agentPresets),
    attachments,
  });
  ctx.effect(() => () => engine.close());
  studioTools = createCreatorStudioTools(engine, {
    credentials: get('credentials'),
    llm,
    workingDirectory: get('workingDirectory'),
  });
  if (typeof ctx.on === 'function') {
    ctx.effect(() => {
      const offCreated = ctx.on('agent/created', (payload: any) => {
        ensureScopedTools(payload?.agent);
      });
      const offDisposed = ctx.on('agent/disposed', (payload: any) => {
        // DSH unwinds the agent scope before announcing disposal; only forget
        // the bookkeeping here so a later plugin unload does not touch it.
        scopedRegistrations.delete(payload?.agent);
      });
      return () => {
        offCreated?.();
        offDisposed?.();
        for (const disposers of scopedRegistrations.values()) {
          for (const dispose of disposers) {
            try { dispose?.(); } catch { /* the agent scope may already be gone */ }
          }
        }
        scopedRegistrations.clear();
      };
    });
  }
  const route = createStudioRoute(engine, configuredPath(config));
  const registerRemoteControl = (remoteCtx: any) => {
    const connection = typeof remoteCtx.get === 'function' ? remoteCtx.get('connection') : undefined;
    if (!connection) return;
    const stateDir = typeof config.remoteStateRoot === 'string' && config.remoteStateRoot.trim()
      ? path.resolve(config.remoteStateRoot.trim())
      : path.join(process.env.DSH_PROFILE_DIR || path.join(os.homedir(), '.dsh'), 'data', 'creator-studio-remote-control');
    const remote = new LocalRemoteController({ stateDir, runtimeArchive: fileURLToPath(new URL('./remote-runtime.tgz', import.meta.url)),
      loadLocalData: () => engine.snapshot(), credentials: remoteCtx.get?.('credentials'),
      loadLocalModels: () => listLocalModelSources({ settings: get('settings'), credentials: get('credentials'), llm }),
      readLocalModel: (providerId, options) => readLocalModelProvider({ settings: get('settings'), credentials: get('credentials'), llm }, providerId, options) });
    remoteCtx.effect(() => () => remote.close());
    remoteCtx.effect(() => remoteCtx.webServer.register(createRemoteControlRoute(remote, connection)));
  };
  if (typeof ctx.inject === 'function') ctx.inject(['connection', 'connection:authentication'], registerRemoteControl);
  else registerRemoteControl(ctx);
  return ctx.effect(() => ctx.webServer.register(route));
}
