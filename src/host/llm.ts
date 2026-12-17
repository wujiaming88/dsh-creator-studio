/**
 * Thin adapter over DSH's optional `llm` and `modelController` services.
 * The plugin never reads, stores or returns provider credentials: DSH resolves
 * them when the call is dispatched. Outside DSH (tests / standalone preview)
 * the bridge is absent and text generation is unavailable until a bridge is provided.
 */

export interface CatalogModel {
  id: string;
  name: string;
}

export interface CatalogProvider {
  id: string;
  name: string;
  models: CatalogModel[];
}

export interface ModelCatalog {
  available: boolean;
  providers: CatalogProvider[];
  default: { provider: string; model: string } | null;
  failures: Array<{ id: string; name: string; message: string }>;
}

export interface GenerateCall {
  provider: string;
  model: string;
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
}

export interface GenerateResult {
  text: string;
  usage?: { inputTokens: number; outputTokens: number; totalTokens?: number };
  finishReason?: string;
}

export interface LlmBridge {
  catalog(): Promise<ModelCatalog>;
  generate(call: GenerateCall): Promise<GenerateResult>;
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

function normalizeCatalog(raw: any): ModelCatalog {
  const groups = Array.isArray(raw?.groups) ? raw.groups : [];
  const providers: CatalogProvider[] = groups.map((group: any) => ({
    id: String(group?.id ?? ''),
    name: String(group?.name ?? group?.id ?? '模型服务'),
    models: Array.isArray(group?.models)
      ? group.models.map((model: any) => ({ id: String(model?.id ?? ''), name: String(model?.name ?? model?.id ?? '') }))
        .filter((model: any) => model.id)
      : [],
  })).filter((provider: CatalogProvider) => provider.id);
  const rawDefault = raw?.default;
  const defaultValue = rawDefault && typeof rawDefault.provider === 'string' && typeof rawDefault.model === 'string'
    ? { provider: rawDefault.provider, model: rawDefault.model }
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
  if (!llm || typeof llm.stream !== 'function') return null;

  return {
    async catalog(): Promise<ModelCatalog> {
      if (modelController && typeof modelController.catalog === 'function') {
        try {
          return normalizeCatalog(await modelController.catalog());
        } catch (error) {
          // Fall through to the lower-level provider/model listing.
          if (!llm.listProviders) {
            return { available: true, providers: [], default: null, failures: [{ id: 'catalog', name: '模型目录', message: errorMessage(error) }] };
          }
        }
      }
      if (typeof llm.listProviders !== 'function') return { available: false, providers: [], default: null, failures: [] };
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
              models: (Array.isArray(models) ? models : []).map((model: any) => ({
                id: String(model?.id ?? ''),
                name: String(model?.name ?? model?.id ?? ''),
              })).filter((model: CatalogModel) => model.id),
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

    async generate(call: GenerateCall): Promise<GenerateResult> {
      let text = '';
      let usage: GenerateResult['usage'];
      let finishReason: string | undefined;
      let stream: AsyncIterable<any>;
      try {
        stream = llm.stream({
          provider: call.provider,
          model: call.model,
          system: call.system,
          messages: [{ role: 'user', content: [{ type: 'text', text: call.user }] }],
          temperature: call.temperature ?? 0.4,
          maxTokens: call.maxTokens ?? 3200,
        });
      } catch (error) {
        throw new LlmCallError(`模型调用失败：${errorMessage(error)}`);
      }
      for await (const chunk of stream) {
        if (!chunk || typeof chunk !== 'object') continue;
        if (chunk.type === 'text-delta' && typeof chunk.text === 'string') text += chunk.text;
        if (chunk.type === 'usage' && chunk.usage) {
          const inputTokens = Number(chunk.usage.inputTokens ?? 0);
          const outputTokens = Number(chunk.usage.outputTokens ?? 0);
          usage = {
            inputTokens,
            outputTokens,
            ...(chunk.usage.totalTokens !== undefined
              ? { totalTokens: Number(chunk.usage.totalTokens) }
              : { totalTokens: inputTokens + outputTokens }),
          };
        }
        if (chunk.type === 'finish') {
          finishReason = String(chunk.reason?.kind ?? '');
          if (chunk.reason?.kind === 'error' || chunk.reason?.kind === 'aborted') {
            const failure = chunk.reason.failure ?? {};
            const message = String(failure.message ?? '模型调用未完成。');
            const code = String(failure.code ?? (chunk.reason.kind === 'aborted' ? 'ABORTED' : 'LLM_ERROR'));
            throw new LlmCallError(`模型调用失败：${message}`, code);
          }
        }
      }
      if (!text.trim()) throw new LlmCallError('模型没有返回可用文本。', 'EMPTY_RESPONSE');
      return { text, ...(usage ? { usage } : {}), ...(finishReason ? { finishReason } : {}) };
    },
  };
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
