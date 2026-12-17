import type { GenerateCall, LlmBridge } from '../src/host/llm';
import type { ExecutionBridge } from '../src/host/execution';
import { buildContent, buildVariantFromMaster } from '../src/host/generator';
import { StudioEngine } from '../src/host/studio';
import type { ChannelPack } from '../src/shared/types';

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

function promptChannels(user: string): ChannelPack[] {
  const block = /包含渠道：\n([\s\S]*?)\n\n工作流步骤、岗位与 Skill：/.exec(user)?.[1] ?? '';
  return [...block.matchAll(/^- channelId: ([^ |\n]+) \|[^\n]*\n  标题最多 (\d+) 字；正文 (\d+)–(\d+) 字；至少 (\d+) 个话题标签。/gm)].map(match => ({
    id: match[1],
    name: match[1],
    platform: '', format: '', tagline: '', description: '', color: '',
    maxTitle: Number(match[2]), minBody: Number(match[3]), maxBody: Number(match[4]), minHashtags: Number(match[5]),
    ruleLines: [],
  }));
}

/**
 * A test-only DSH model bridge. It derives deterministic JSON from the prompt
 * so host / UI / benchmark fixtures never need the removed local-template engine.
 */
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
    async generate(call: GenerateCall) {
      const user = call.user;
      const title = /^选题标题：(.*)$/m.exec(user)?.[1] ?? '';
      const brief = /内容简报：\n([\s\S]*?)\n\n核心角度：/.exec(user)?.[1] ?? '';
      const rawAngle = /核心角度：(.*?)\n\n当前工作流：/.exec(user)?.[1] ?? '';
      const angle = rawAngle.startsWith('（未指定') ? '' : rawAngle;
      const channels = promptChannels(user);
      const channelIds = channels.map(channel => channel.id);
      const existingMarker = '已有母稿（必须保留其中的核心判断与事实，只改写指定渠道，不要改写母稿）：\n核心判断：';
      const existingAt = user.indexOf(existingMarker);
      if (existingAt >= 0) {
        const [thesis, ...body] = user.slice(existingAt + existingMarker.length).split('\n');
        const variant = buildVariantFromMaster({
          topic: title, thesis, brief, masterBody: body.join('\n'), channelId: channelIds[0], channel: channels[0],
          now: '2026-01-01T00:00:00.000Z', makeId: prefix => `${prefix}_test`,
        });
        return {
          text: JSON.stringify({
            thesis, body: body.join('\n'), sources: [],
            variants: [variant].map(item => ({ channelId: item.channelId, title: item.title, body: item.body, hashtags: item.hashtags })),
          }),
        };
      }
      const content = buildContent({
        title, brief, angle, channelIds, channels, now: '2026-01-01T00:00:00.000Z', makeId: prefix => `${prefix}_test`,
      });
      return {
        text: JSON.stringify({
          thesis: content.master.thesis,
          body: content.master.body,
          sources: content.master.sources.map(source => ({ title: source.title, note: source.note, ...(source.url ? { url: source.url } : {}) })),
          variants: content.variants.map(item => ({ channelId: item.channelId, title: item.title, body: item.body, hashtags: item.hashtags })),
        }),
      };
    },
  };
}

export async function configureTestModel(engine: StudioEngine): Promise<void> {
  await engine.dispatch({ type: 'model.text.save', payload: { ...TEST_TEXT_MODEL } });
}
