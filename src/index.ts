import os from 'node:os';
import path from 'node:path';
import { createStudioRoute } from './host/server';
import { createDshLlmBridge } from './host/llm';
import { createDshAgentSessionBridge } from './host/agent-session';
import { createDshExecutionBridge } from './host/execution';
import { createMediaBridge } from './host/media';
import { STUDIO_API_PREFIX } from './shared/constants';
import { StudioEngine } from './host/studio';

export const name = 'creator-studio';
export const inject = ['webServer'];

interface ApplyConfig {
  studioRoot?: unknown;
  apiPath?: unknown;
}

export function defaultStudioRoot(): string {
  const profileDir = process.env.DSH_PROFILE_DIR;
  return profileDir
    ? path.join(profileDir, 'data', 'creator-studio')
    : path.join(os.homedir(), '.dsh', 'creator-studio');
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
 * DSH bundle entry. The Host owns the local data store and exposes an
 * authenticated same-origin JSON API. The Client module renders the workbench
 * in the main and sidebar slots.
 */
export function apply(ctx: any, rawConfig: unknown = {}): unknown {
  const config = (rawConfig && typeof rawConfig === 'object' ? rawConfig : {}) as ApplyConfig;
  const llm = typeof ctx.get === 'function' ? ctx.get('llm') : undefined;
  const modelController = typeof ctx.get === 'function' ? ctx.get('modelController') : undefined;
  const agents = typeof ctx.get === 'function' ? ctx.get('agents') : undefined;
  const credentials = typeof ctx.get === 'function' ? ctx.get('credentials') : undefined;
  const agentPresets = typeof ctx.get === 'function' ? ctx.get('agentPresets') : undefined;
  const rootDir = configuredRoot(config);
  const engine = new StudioEngine({
    rootDir,
    llm: createDshLlmBridge({ llm, modelController }),
    agentSessions: createDshAgentSessionBridge({ agents, agentPresets }, { rootDir }),
    media: createMediaBridge({ credentials }),
    execution: createDshExecutionBridge(agentPresets),
  });
  const route = createStudioRoute(engine, configuredPath(config));
  return ctx.effect(() => ctx.webServer.register(route));
}
