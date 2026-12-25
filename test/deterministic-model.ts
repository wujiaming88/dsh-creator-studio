import type {
  AgentSessionBridge,
  AgentSessionCall,
  AgentSessionResult,
  BriefLaunchCall,
  ExecutionLaunchCall,
  MainSessionCall,
  SessionIdleEvent,
  SkillAuthoringLaunchCall,
} from '../src/host/agent-session';
import { AgentSessionError } from '../src/host/agent-session';
import type { LlmBridge } from '../src/host/llm';
import type { ExecutionBridge } from '../src/host/execution';
import type { StudioEngine } from '../src/host/studio';
import type { AttachmentBridge } from '../src/host/attachments';
import type { CreationAttachment } from '../src/shared/types';

export const TEST_TEXT_MODEL = { provider: 'test', model: 'deterministic', label: '测试模型' } as const;
export const TEST_REASONING_MODEL = { ...TEST_TEXT_MODEL, reasoningEffort: 'high', reasoningLabel: 'High' } as const;

/** Test-only roster standing in for DSH Agent Presets. */
export function deterministicExecutionBridge(): ExecutionBridge {
  return {
    async catalog() {
      return {
        defaultEnvironmentId: 'dsh',
        environments: [{
          id: 'dsh',
          name: 'DSH',
          kind: 'dsh' as const,
          available: true,
          defaultAgentId: 'writer',
          agents: [
            { id: 'writer', name: '写作 Agent', description: '默认写作 Agent Preset', isDefault: true },
            { id: 'researcher', name: '调研 Agent', description: '调研 Agent Preset' },
            { id: 'broken', name: '失效 Agent', broken: '依赖加载失败' },
          ],
        }],
      };
    },
  };
}

/** Test-only model catalog; session launches never call this bridge. */
export function deterministicLlm(): LlmBridge {
  return {
    async catalog() {
      return {
        available: true,
        providers: [{
          id: 'test', name: '测试服务',
          models: [{
            id: 'deterministic', name: '测试模型',
            reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'high' },
          }],
        }],
        default: { provider: 'test', model: 'deterministic', reasoningEffort: 'high' },
        failures: [],
      };
    },
  };
}

export interface DeterministicAgentSessions extends AgentSessionBridge {
  runCalls: AgentSessionCall[];
  briefLaunches: BriefLaunchCall[];
  executionLaunches: ExecutionLaunchCall[];
  authoringLaunches: SkillAuthoringLaunchCall[];
  mainLaunches: MainSessionCall[];
  followups: Array<{ sessionId: string; text: string; attachments?: CreationAttachment[] }>;
  steers: Array<{ sessionId: string; text: string; attachments?: CreationAttachment[] }>;
  selectedModels: Array<{ sessionId: string; route: Record<string, unknown> }>;
  failNextResume: boolean;
  followupSucceeds: boolean;
  steerSucceeds: boolean;
  emitWorker(sessionId: string, event: SessionIdleEvent): void;
}

/**
 * Test-only stand-in for DSH Agent Sessions. `run` returns deterministic Skill
 * A/B text; native launcher calls return session ids without touching a model
 * or a real DSH process. Tests inspect the recorded call payloads for context.
 */
export function deterministicAgentSessions(): DeterministicAgentSessions {
  let sequence = 0;
  let mainSequence = 0;
  const nextSession = () => `creator-studio-test-${++sequence}`;
  const runCalls: AgentSessionCall[] = [];
  const briefLaunches: BriefLaunchCall[] = [];
  const executionLaunches: ExecutionLaunchCall[] = [];
  const authoringLaunches: SkillAuthoringLaunchCall[] = [];
  const mainLaunches: MainSessionCall[] = [];
  const followups: Array<{ sessionId: string; text: string; attachments?: CreationAttachment[] }> = [];
  const steers: Array<{ sessionId: string; text: string; attachments?: CreationAttachment[] }> = [];
  const selectedModels: Array<{ sessionId: string; route: Record<string, unknown> }> = [];
  const watchers = new Map<string, Set<(event: SessionIdleEvent) => void>>();
  const respond = (call: AgentSessionCall, text: string): AgentSessionResult => ({
    sessionId: nextSession(),
    text,
    usage: { inputTokens: 120, outputTokens: 80, totalTokens: 200 },
    agentPreset: call.agentPreset ?? 'writer',
    durationMs: 12,
  });

  return {
    runCalls,
    briefLaunches,
    executionLaunches,
    authoringLaunches,
    mainLaunches,
    followups,
    steers,
    selectedModels,
    failNextResume: false,
    followupSucceeds: true,
    steerSucceeds: true,
    async run(call: AgentSessionCall): Promise<AgentSessionResult> {
      runCalls.push(call);
      const task = call.task;
      if (task === 'skill-a' || task === 'skill-b') {
        const candidate = /## 待测 Skill：[^\n]*（([^）]*)）/.exec(call.system)?.[1] ?? task;
        return respond(call, `${task === 'skill-a' ? 'A' : 'B'} 输出（${candidate}）：用三步完成测试任务，并给出可执行的检查清单。`);
      }
      if (task === 'skill-judge') {
        return respond(call, JSON.stringify({
          winner: 'A',
          scores: { A: 8, B: 7 },
          summary: 'A 的步骤更清晰，B 的可执行性也不错。',
          reasonsA: ['步骤边界更清楚。', '检查清单更贴近任务。'],
          reasonsB: ['覆盖了主要步骤。', '约束还可以更具体。'],
        }));
      }
      throw new Error(`deterministic bridge received unknown task: ${String(task)}`);
    },
    async launchBrief(call: BriefLaunchCall) {
      briefLaunches.push(call);
      return { sessionId: nextSession(), agentPreset: call.agentPreset ?? 'writer' };
    },
    async launchExecution(call: ExecutionLaunchCall) {
      executionLaunches.push(call);
      return { sessionId: nextSession(), agentPreset: call.agentPreset ?? 'writer' };
    },
    async launchSkillAuthoring(call: SkillAuthoringLaunchCall) {
      authoringLaunches.push(call);
      return { sessionId: nextSession(), agentPreset: call.agentPreset ?? 'writer' };
    },
    async launchMain(call: MainSessionCall) {
      mainLaunches.push(call);
      if (call.sessionId) {
        if (this.failNextResume) {
          this.failNextResume = false;
          throw new AgentSessionError('测试模拟恢复失败。', 'SESSION_RESUME_FAILED');
        }
        return { sessionId: call.sessionId, agentPreset: 'main-test', resumed: true };
      }
      mainSequence += 1;
      return { sessionId: `creator-studio-main-${mainSequence}`, agentPreset: 'main-test', resumed: false };
    },
    async followup(sessionId: string, text: string, attachments?: CreationAttachment[]) {
      followups.push({ sessionId, text, ...(attachments ? { attachments } : {}) });
      return this.followupSucceeds;
    },
    async steer(sessionId: string, text: string, attachments?: CreationAttachment[]) {
      steers.push({ sessionId, text, ...(attachments ? { attachments } : {}) });
      return this.steerSucceeds;
    },
    async selectModel(sessionId: string, route: Record<string, unknown>) {
      selectedModels.push({ sessionId, route });
      return true;
    },
    watch(sessionId: string, listener: (event: SessionIdleEvent) => void) {
      const listeners = watchers.get(sessionId) ?? new Set();
      listeners.add(listener);
      watchers.set(sessionId, listeners);
      return () => { listeners.delete(listener); };
    },
    emitWorker(sessionId: string, event: SessionIdleEvent) {
      for (const listener of [...(watchers.get(sessionId) ?? [])]) listener(event);
    },
  };
}

/** Set one Bot's model through the public role.save action. */
export async function configureTestModel(engine: StudioEngine, roleId = 'role-llm-research'): Promise<void> {
  await engine.dispatch({ type: 'role.save', payload: { roleId, model: { ...TEST_TEXT_MODEL } } });
}

/** Deterministic stand-in for DSH's durable attachment store. */
export function deterministicAttachments(): AttachmentBridge & { images: any[]; files: any[]; admitted: any[] } {
  const images: any[] = [];
  const files: any[] = [];
  const admitted: any[] = [];
  let sequence = 0;
  return {
    images,
    files,
    admitted,
    async saveImage(input) {
      images.push(input);
      sequence += 1;
      return {
        attachmentId: `sha256:test-image-${sequence}`,
        mediaType: input.mediaType,
        bytes: input.data.length,
        width: 800,
        height: 600,
        ...(input.name ? { name: input.name } : {}),
      };
    },
    async saveFile(input) {
      files.push(input);
      sequence += 1;
      return { attachmentId: `sha256:test-file-${sequence}`, name: input.name ?? 'file', bytes: input.data.length };
    },
    async admitPromptContent(content) {
      admitted.push(content);
      return content.map(part => {
        const item = part as any;
        return item.type === 'image' ? { type: 'image', attachment: item.attachment } : item;
      });
    },
  };
}
