import type { AgentSessionBridge, AgentSessionCall, AgentSessionResult } from '../src/host/agent-session';
import type { LlmBridge } from '../src/host/llm';
import type { ExecutionBridge } from '../src/host/execution';
import { buildContent, buildVariantFromMaster } from '../src/host/generator';
import { builtinChannels } from '../src/host/seed';
import { StudioEngine } from '../src/host/studio';

export const TEST_TEXT_MODEL = { provider: 'test', model: 'deterministic', label: '测试模型' } as const;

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

/** Test-only model catalog; generation never calls this bridge. */
export function deterministicLlm(): LlmBridge {
  return {
    async catalog() {
      return {
        available: true,
        providers: [{ id: 'test', name: '测试服务', models: [{ id: 'deterministic', name: '测试模型' }] }],
        default: { provider: 'test', model: 'deterministic' },
        failures: [],
      };
    },
  };
}

function field(user: string, label: string, next: string): string {
  const pattern = new RegExp(`^${label}：(.*?)(?=\\n\\n${next})`, 'ms');
  return pattern.exec(user)?.[1]?.trim() ?? '';
}

function testChannelIds(user: string): string[] {
  return (/^本次需要改写的 channelId：(.*)$/m.exec(user)?.[1] ?? '')
    .split('、').map(id => id.trim()).filter(Boolean);
}

/**
 * Test-only real-boundary stand-in for DSH Agent Sessions. It consumes the
 * same task-level system/user prompts as the production bridge, but returns
 * deterministic text so host, UI and benchmark fixtures never call a model.
 */
export function deterministicAgentSessions(): AgentSessionBridge {
  let sequence = 0;
  const nextSession = () => `creator-studio-test-${++sequence}`;
  const respond = (call: AgentSessionCall, text: string): AgentSessionResult => ({
    sessionId: nextSession(),
    text,
    usage: { inputTokens: 120, outputTokens: 80, totalTokens: 200 },
    agentPreset: call.agentPreset ?? 'default',
    durationMs: 12,
  });

  return {
    async run(call: AgentSessionCall): Promise<AgentSessionResult> {
      const user = call.user;
      const task = call.task;
      if (task === 'research') {
        const title = /^选题标题：(.*)$/m.exec(user)?.[1]?.trim() ?? '未命名选题';
        return respond(call, `研究记录：围绕「${title}」核对事实、反例与待确认项。`);
      }
      if (task === 'master') {
        const title = /^选题标题：(.*)$/m.exec(user)?.[1]?.trim() ?? '未命名选题';
        const brief = field(user, '内容简报', '核心角度') || '从真实问题出发。';
        const angleRaw = field(user, '核心角度', '当前工作流');
        const angle = angleRaw.startsWith('（未指定') ? '' : angleRaw;
        const content = buildContent({
          title,
          brief,
          angle,
          channelIds: [],
          channels: builtinChannels(),
          now: '2026-01-01T00:00:00.000Z',
          makeId: prefix => `${prefix}_test`,
        });
        return respond(call, JSON.stringify({
          thesis: content.master.thesis,
          body: content.master.body,
          sources: content.master.sources.map(source => ({ title: source.title, note: source.note, ...(source.url ? { url: source.url } : {}) })),
        }));
      }
      if (task === 'adapt') {
        const title = /^选题标题：(.*)$/m.exec(user)?.[1]?.trim() ?? '未命名选题';
        const brief = field(user, '内容简报', '已有母稿') || '';
        const marker = /已有母稿[^\n]*\n核心判断：([^\n]*)\n([\s\S]*?)\n\n本次需要改写的 channelId：/;
        const existing = marker.exec(user);
        const thesis = existing?.[1]?.trim() ?? '';
        const masterBody = existing?.[2]?.trim() ?? '';
        const channelIds = testChannelIds(user);
        const variants = channelIds.map(channelId => buildVariantFromMaster({
          topic: title,
          thesis,
          brief,
          masterBody,
          channelId,
          channel: builtinChannels().find(item => item.id === channelId),
          now: '2026-01-01T00:00:00.000Z',
          makeId: prefix => `${prefix}_test`,
        }));
        return respond(call, JSON.stringify({
          variants: variants.map(variant => ({ channelId: variant.channelId, title: variant.title, body: variant.body, hashtags: variant.hashtags })),
        }));
      }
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
  };
}

export async function configureTestModel(engine: StudioEngine): Promise<void> {
  await engine.dispatch({ type: 'model.text.save', payload: { ...TEST_TEXT_MODEL } });
}
