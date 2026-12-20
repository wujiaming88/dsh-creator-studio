import os from 'node:os';
import path from 'node:path';
import { createStudioRoute } from './host/server';
import { createDshLlmBridge } from './host/llm';
import { createDshAgentSessionBridge } from './host/agent-session';
import { createDshAttachmentBridge } from './host/attachments';
import { createDshExecutionBridge } from './host/execution';
import { createSkillSaveTool } from './host/skill-tool';
import { createBriefSaveTool } from './host/brief-tool';
import { createExecutionCompleteTool } from './host/execution-tool';
import { createMediaTools } from './host/media-tools';
import { createMainTools } from './host/main-tools';
import { STUDIO_API_PREFIX } from './shared/constants';
import { StudioEngine } from './host/studio';

export const name = 'creator-studio';
export const inject = ['webServer', 'tools'];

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
 * DSH bundle entry. The Host owns the local v6 store, exposes an authenticated
 * same-origin JSON API for the launcher/management UI, and registers the Skill
 * authoring / brief / execution tools used by native DSH sessions, and the
 * DSH-native media tools backed by the configured Ark generation models.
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
  const engine = new StudioEngine({
    rootDir,
    llm,
    agentSessions: createDshAgentSessionBridge({ agents, agentPresets, agentDefaultModel, sessionTitle, attachments }, { rootDir }),
    execution: createDshExecutionBridge(agentPresets),
    attachments,
  });
  const tools = get('tools');
  if (tools && typeof tools.register === 'function') {
    tools.register(createSkillSaveTool(engine));
    tools.register(createBriefSaveTool(engine));
    tools.register(createExecutionCompleteTool(engine));
    for (const tool of createMainTools(engine)) tools.register(tool);
    for (const tool of createMediaTools({
      runtime: {
        credentials: get('credentials'),
        llm,
        workingDirectory: get('workingDirectory'),
      },
    })) {
      tools.register(tool);
    }
  }
  const route = createStudioRoute(engine, configuredPath(config));
  return ctx.effect(() => ctx.webServer.register(route));
}
