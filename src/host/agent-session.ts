import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { TokenUsage } from '../shared/types';

/**
 * One real DSH Agent Session invocation. The plugin passes complete system and
 * user context; the DSH host owns model routing, tools, permissions and session
 * persistence under the selected Agent preset.
 */
export interface AgentSessionCall {
  /** Plugin-level intent label used by local test bridges and diagnostics; DSH does not interpret it. */
  task?: 'research' | 'master' | 'adapt' | 'skill-a' | 'skill-b' | 'skill-judge';
  /** Explicit preset id from the selected role, or null/undefined for the DSH default preset. */
  agentPreset?: string | null;
  provider: string;
  model: string;
  /** Role instructions, stable Skill content and channel context assembled by the plugin. */
  system: string;
  /** The concrete task for this turn. */
  user: string;
  maxTokens?: number;
}

export interface AgentSessionResult {
  sessionId: string;
  text: string;
  usage?: TokenUsage;
  agentPreset?: string;
  durationMs?: number;
}

/** Injectable boundary used by host tests and the real DSH Agent Session adapter. */
export interface AgentSessionBridge {
  run(call: AgentSessionCall): Promise<AgentSessionResult>;
}

export class AgentSessionError extends Error {
  readonly code: string;

  constructor(message: string, code = 'SESSION_FAILED') {
    super(message);
    this.name = 'AgentSessionError';
    this.code = code;
  }
}

interface DshAgentServices {
  agents?: any;
  agentPresets?: any;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function textOf(content: unknown): string {
  if (!Array.isArray(content)) return '';
  return content
    .filter((block: any) => block?.type === 'text' && typeof block.text === 'string')
    .map((block: any) => block.text)
    .join('');
}

function addUsage(total: TokenUsage | undefined, next: any): TokenUsage | undefined {
  if (!next) return total;
  const inputTokens = Number(next.inputTokens ?? 0);
  const outputTokens = Number(next.outputTokens ?? 0);
  if (!Number.isFinite(inputTokens) || !Number.isFinite(outputTokens)) return total;
  const rawTotal = next.totalTokens !== undefined ? Number(next.totalTokens) : inputTokens + outputTokens;
  const totalTokens = Number.isFinite(rawTotal) ? rawTotal : inputTokens + outputTokens;
  const baseInput = total?.inputTokens ?? 0;
  const baseOutput = total?.outputTokens ?? 0;
  const baseTotal = total?.totalTokens ?? (baseInput + baseOutput);
  return {
    inputTokens: baseInput + inputTokens,
    outputTokens: baseOutput + outputTokens,
    totalTokens: baseTotal + totalTokens,
  };
}

function failureMessage(reason: any): string {
  const failure = reason?.error ?? reason?.failure ?? reason;
  return String(failure?.message ?? failure?.reason ?? '未知错误');
}

/**
 * Build the real DSH Agent Session boundary. A session is created for each
 * generation step with its role's Agent preset, a scoped system-prompt section
 * for role + Skill + channel context, and an isolated working directory. The
 * session emits exactly one follow-up turn; its durable assistant message and
 * token usage are read before the handle is disposed.
 */
export function createDshAgentSessionBridge(
  services: DshAgentServices,
  options: { rootDir: string; now?: () => number },
): AgentSessionBridge | null {
  const { agents, agentPresets } = services;
  if (
    !agents || typeof agents.create !== 'function'
    || !agentPresets || typeof agentPresets.resolve !== 'function' || typeof agentPresets.mount !== 'function'
  ) return null;
  const clock = options.now ?? Date.now;

  return {
    async run(call: AgentSessionCall): Promise<AgentSessionResult> {
      const started = clock();
      let presetId: string;
      try {
        const resolved = await agentPresets.resolve(call.agentPreset || undefined);
        presetId = String(resolved?.id ?? '');
      } catch (error) {
        throw new AgentSessionError(`无法解析岗位绑定的 Agent preset：${errorMessage(error)}`, 'AGENT_PRESET_UNAVAILABLE');
      }
      if (!presetId) {
        throw new AgentSessionError('DSH 没有返回可用的 Agent preset。', 'AGENT_PRESET_UNAVAILABLE');
      }

      const sessionId = `creator-studio-${randomUUID()}`;
      const cwd = path.join(options.rootDir, 'sessions', sessionId);
      try {
        await mkdir(cwd, { recursive: true });
      } catch (error) {
        throw new AgentSessionError(`无法创建会话工作目录：${errorMessage(error)}`, 'SESSION_CREATE_FAILED');
      }

      let handle: any = null;
      try {
        handle = await agents.create({
          sessionId,
          meta: { cwd, agentPreset: presetId },
          agentOptions: { provider: call.provider, model: call.model, ...(call.maxTokens ? { maxTokens: call.maxTokens } : {}) },
          setup: async (agentCtx: any) => {
            await agentPresets.mount(agentCtx, presetId);
            const systemPrompt = agentCtx.get?.('systemPrompt') ?? agentCtx.systemPrompt;
            if (!systemPrompt || typeof systemPrompt.section !== 'function') {
              throw new Error('DSH 未提供 systemPrompt 服务');
            }
            systemPrompt.section({
              name: 'creator-studio:session-context',
              order: 450,
              text: call.system,
            });
          },
        });
      } catch (error) {
        throw new AgentSessionError(`无法创建 DSH Agent Session：${errorMessage(error)}`, 'SESSION_CREATE_FAILED');
      }

      try {
        const baseSeq = Number(handle.agent?.session?.seq ?? 0);
        const userMessage = {
          id: randomUUID(),
          role: 'user',
          content: [{ type: 'text', text: call.user }],
          source: { kind: 'user' },
        };
        handle.agent.followup(userMessage);
        await handle.agent.whenIdle();

        const events = await handle.agent.session.readEvents(baseSeq) as any[];
        let lastText = '';
        let usage: TokenUsage | undefined;
        for (const event of events) {
          if (event?.type === 'assistant/message') {
            const text = textOf(event.data?.message?.content);
            if (text.trim()) lastText = text;
            usage = addUsage(usage, event.data?.usage);
          }
          if (event?.type === 'turn/end') {
            const reason = event.data?.reason;
            if (reason?.kind === 'error') {
              throw new AgentSessionError(`DSH Agent Session 运行失败：${failureMessage(reason)}`, 'SESSION_FAILED');
            }
            if (reason?.kind === 'aborted' || reason?.kind === 'interrupted') {
              throw new AgentSessionError('DSH Agent Session 已中止。', 'SESSION_ABORTED');
            }
          }
        }
        if (!lastText.trim()) {
          throw new AgentSessionError('DSH Agent Session 没有返回可用文本。', 'EMPTY_RESPONSE');
        }
        return {
          sessionId: String(handle.agent.session.header?.id ?? handle.agent.id ?? sessionId),
          text: lastText,
          ...(usage ? { usage } : {}),
          agentPreset: presetId,
          durationMs: Math.max(0, clock() - started),
        };
      } catch (error) {
        if (error instanceof AgentSessionError) throw error;
        throw new AgentSessionError(`DSH Agent Session 调用失败：${errorMessage(error)}`, 'SESSION_FAILED');
      } finally {
        if (handle && typeof handle.dispose === 'function') {
          try {
            await handle.dispose();
          } catch {
            // The result is already captured; a teardown warning must not turn it into a failed generation.
          }
        }
      }
    },
  };
}
