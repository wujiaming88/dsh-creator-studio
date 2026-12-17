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
        .map(item => ({
          id: String(item?.id ?? '').trim(),
          name: String(item?.name ?? item?.id ?? '').trim(),
          description: typeof item?.description === 'string' && item.description.trim() ? item.description.trim() : undefined,
          broken: typeof item?.broken === 'string' && item.broken.trim() ? item.broken.trim() : undefined,
          order: Number.isFinite(Number(item?.order)) ? Number(item.order) : Number.MAX_SAFE_INTEGER,
        }))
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
