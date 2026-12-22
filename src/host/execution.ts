import { DSH_ENVIRONMENT_ID } from '../shared/constants';
import type { ExecutionAgent, ExecutionCatalog } from '../shared/types';

/**
 * Optional Host bridge over DSH's `agentPresets` service. The bridge only
 * reads the preset roster; it does not create sessions or start an Agent.
 * Other execution environments (local / remote claude-code, codex) can be
 * added behind the same catalog contract later.
 */
export interface RawAgentPresetsService {
  list?: () => Promise<unknown>;
  resolve?: (id?: string) => Promise<unknown>;
}

export interface ExecutionBridge {
  catalog(): Promise<ExecutionCatalog>;
}

/**
 * DSH ships these built-in Agent presets without a published name/description;
 * its own UI localizes them by preset id. Keep the same Chinese copy here so
 * the Bot editor never exposes raw ids such as `ptc` or `chat`.
 */
export const BUILT_IN_AGENT_PRESET_COPY: Readonly<Record<string, { name: string; description: string }>> = {
  standard: {
    name: '标准模式',
    description: '处理代码、文件和资料，适合大多数任务。Agent 会按需使用检索、编辑和终端等工具。',
  },
  chat: {
    name: '聊天模式',
    description: '接近 DeepSeek 网页端的对话体验：按需联网搜索、阅读链接后作答。不读写文件，也不运行命令。',
  },
  ptc: {
    name: 'PTC 模式',
    description: '包含标准模式的所有能力，更适合批量调用工具，并对结果进行筛选、整理、去重、统计或汇总的任务。',
  },
  minimal: {
    name: '极简模式',
    description: 'Agent 使用终端和图片读取工具，并支持上下文压缩，适合测试和对比其基础表现。',
  },
  cordis: {
    name: '创造模式',
    description: '用对话定制 DSH：让 Agent 编写插件，添加新功能或界面；也能组合工具和提示词，创建自己的模式。',
  },
};

function publishedAgentText(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const value = raw.trim();
  return value ? value : undefined;
}

export function unavailableExecutionCatalog(message = '未连接 DSH Agent 目录。'): ExecutionCatalog {
  return {
    defaultEnvironmentId: DSH_ENVIRONMENT_ID,
    environments: [{
      id: DSH_ENVIRONMENT_ID,
      name: 'DSH',
      kind: 'dsh',
      available: false,
      agents: [],
      defaultAgentId: null,
      message,
    }],
  };
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : '未知错误';
}

export function createDshExecutionBridge(service: RawAgentPresetsService | null | undefined): ExecutionBridge | null {
  if (!service || typeof service.list !== 'function') return null;

  return {
    async catalog(): Promise<ExecutionCatalog> {
      let raw: unknown;
      try {
        raw = await service.list!();
      } catch (error) {
        return unavailableExecutionCatalog(`DSH Agent 目录读取失败：${errorText(error)}`);
      }

      const rows = Array.isArray(raw) ? raw as any[] : [];
      const sorted = rows
        .map(item => {
          const id = String(item?.id ?? '').trim();
          const publishedName = publishedAgentText(item?.name);
          const publishedDescription = publishedAgentText(item?.description);
          // Match DSH's built-in semantics: only a preset that publishes no
          // metadata of its own receives the shipped Chinese copy. A custom
          // preset (or a renamed built-in) keeps its published text untouched.
          const builtIn = publishedName === undefined ? BUILT_IN_AGENT_PRESET_COPY[id] : undefined;
          return {
            id,
            name: publishedName ?? builtIn?.name ?? id,
            description: publishedDescription ?? builtIn?.description,
            broken: typeof item?.broken === 'string' && item.broken.trim() ? item.broken.trim() : undefined,
            order: Number.isFinite(Number(item?.order)) ? Number(item.order) : Number.MAX_SAFE_INTEGER,
          };
        })
        .filter(item => item.id)
        .sort((left, right) => left.order - right.order || left.name.localeCompare(right.name) || left.id.localeCompare(right.id));

      let defaultAgentId: string | null = null;
      if (typeof service.resolve === 'function') {
        try {
          const resolved: any = await service.resolve();
          const id = String(resolved?.id ?? '').trim();
          if (id) defaultAgentId = id;
        } catch {
          // A missing default is normal for a workspace with no default preset.
        }
      }

      const agents: ExecutionAgent[] = sorted.map(item => ({
        id: item.id,
        name: item.name || item.id,
        ...(item.description ? { description: item.description } : {}),
        ...(item.broken ? { broken: item.broken } : {}),
        isDefault: item.id === defaultAgentId,
      }));
      const message = agents.length ? undefined : 'DSH 当前没有可用的 Agent Preset。';
      return {
        defaultEnvironmentId: DSH_ENVIRONMENT_ID,
        environments: [{
          id: DSH_ENVIRONMENT_ID,
          name: 'DSH',
          kind: 'dsh',
          available: true,
          agents,
          defaultAgentId,
          ...(message ? { message } : {}),
        }],
      };
    },
  };
}
