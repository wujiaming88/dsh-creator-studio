/**
 * Read-only model catalog adapter over DSH's optional `llm` and
 * `modelController` services. Text generation never uses this bridge: every
 * generation / Skill evaluation call goes through the real DSH Agent Session
 * boundary in `agent-session.ts`.
 */

/** Adapter-owned reasoning effort shown for an exact model route. */
export interface CatalogReasoningEffort {
  id: string;
  name: string;
  description?: string;
}

export interface CatalogReasoning {
  efforts: CatalogReasoningEffort[];
  defaultEffort?: string;
}

export interface CatalogModel {
  id: string;
  name: string;
  reasoning?: CatalogReasoning;
}

export interface CatalogProvider {
  id: string;
  name: string;
  models: CatalogModel[];
}

export interface ModelCatalog {
  available: boolean;
  providers: CatalogProvider[];
  default: { provider: string; model: string; reasoningEffort?: string } | null;
  failures: Array<{ id: string; name: string; message: string }>;
}

export interface LlmBridge {
  catalog(): Promise<ModelCatalog>;
}

export class LlmCallError extends Error {
  readonly code: string;
  constructor(message: string, code = 'LLM_ERROR') {
    super(message);
    this.name = 'LlmCallError';
    this.code = code;
  }
}

interface RawLlmServices {
  llm?: any;
  modelController?: any;
}

function normalizeReasoning(raw: any): CatalogReasoning | undefined {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.efforts)) return undefined;
  const efforts: CatalogReasoningEffort[] = raw.efforts
    .map((effort: any) => ({
      id: typeof effort?.id === 'string' ? effort.id : '',
      name: typeof effort?.name === 'string' ? effort.name : String(effort?.id ?? ''),
      ...(typeof effort?.description === 'string' ? { description: effort.description } : {}),
    }))
    .filter((effort: CatalogReasoningEffort) => effort.id);
  if (!efforts.length) return undefined;
  const defaultEffort = typeof raw.defaultEffort === 'string' && efforts.some(effort => effort.id === raw.defaultEffort)
    ? raw.defaultEffort
    : undefined;
  return { efforts, ...(defaultEffort === undefined ? {} : { defaultEffort }) };
}

function normalizeModel(model: any): CatalogModel | null {
  const id = String(model?.id ?? '');
  if (!id) return null;
  const reasoning = normalizeReasoning(model?.reasoning);
  return {
    id,
    name: String(model?.name ?? id),
    ...(reasoning ? { reasoning } : {}),
  };
}

function normalizeCatalog(raw: any): ModelCatalog {
  const groups = Array.isArray(raw?.groups) ? raw.groups : [];
  const providers: CatalogProvider[] = groups.map((group: any) => ({
    id: String(group?.id ?? ''),
    name: String(group?.name ?? group?.id ?? '模型服务'),
    models: Array.isArray(group?.models)
      ? group.models.map(normalizeModel).filter((model: CatalogModel | null): model is CatalogModel => Boolean(model))
      : [],
  })).filter((provider: CatalogProvider) => provider.id);
  const rawDefault = raw?.default;
  const defaultValue = rawDefault && typeof rawDefault.provider === 'string' && typeof rawDefault.model === 'string'
    ? {
      provider: rawDefault.provider,
      model: rawDefault.model,
      ...(typeof rawDefault.reasoningEffort === 'string' && rawDefault.reasoningEffort
        ? { reasoningEffort: rawDefault.reasoningEffort }
        : {}),
    }
    : null;
  const failures = Array.isArray(raw?.failures)
    ? raw.failures.map((failure: any) => ({
      id: String(failure?.id ?? ''),
      name: String(failure?.name ?? failure?.id ?? '模型服务'),
      message: String(failure?.message ?? '目录读取失败。'),
    }))
    : [];
  return { available: true, providers, default: defaultValue, failures };
}

export function createDshLlmBridge(services: RawLlmServices): LlmBridge | null {
  const { llm, modelController } = services;
  if (!llm && !modelController) return null;
  const canList = Boolean(llm && typeof llm.listProviders === 'function');

  return {
    async catalog(): Promise<ModelCatalog> {
      if (modelController && typeof modelController.catalog === 'function') {
        try {
          return normalizeCatalog(await modelController.catalog());
        } catch (error) {
          // Fall through to the lower-level provider/model listing.
          if (!canList) {
            return { available: true, providers: [], default: null, failures: [{ id: 'catalog', name: '模型目录', message: errorMessage(error) }] };
          }
        }
      }
      if (!canList) return { available: false, providers: [], default: null, failures: [] };
      let providers: CatalogProvider[] = [];
      const failures: ModelCatalog['failures'] = [];
      try {
        const rawProviders = await llm.listProviders();
        for (const raw of Array.isArray(rawProviders) ? rawProviders : []) {
          const id = String(raw?.id ?? '');
          if (!id) continue;
          try {
            const models = typeof llm.listModels === 'function' ? await llm.listModels(id) : [];
            providers.push({
              id,
              name: String(raw?.name ?? id),
              models: (Array.isArray(models) ? models : [])
                .map(normalizeModel)
                .filter((model: CatalogModel | null): model is CatalogModel => Boolean(model)),
            });
          } catch (error) {
            failures.push({ id, name: String(raw?.name ?? id), message: errorMessage(error) });
          }
        }
      } catch (error) {
        failures.push({ id: 'catalog', name: '模型目录', message: errorMessage(error) });
      }
      return { available: true, providers, default: null, failures };
    },
  };
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
