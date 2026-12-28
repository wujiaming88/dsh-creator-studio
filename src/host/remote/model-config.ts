import { createHash } from 'node:crypto';
import type { LocalModelSource, RemoteModelCatalogView, RemoteModelConfigView, RemoteModelProviderView, RemoteModelSyncRequest } from '../../shared/remote';

export interface RemoteModelServices {
  settings?: any;
  credentials?: any;
  llm?: { catalog(): Promise<any> } | null;
}

const PI_AI_NS = 'llm-pi-ai';
const DEFAULT_MODEL_NS = 'agent-default-model';
const PROVIDER_ID = /^[A-Za-z0-9_.-]{1,80}$/;
const MODEL_ID = /^[A-Za-z0-9_.:@/-]{1,160}$/;
const CREDENTIAL_REF = /^[A-Za-z_][A-Za-z0-9_]*$/;
const ALLOWED_PROVIDER_FIELDS = new Set([
  'apiKeyEnv', 'displayName', 'api', 'baseURL', 'models', 'modelOverrides', 'compat',
  'defaultContextWindow', 'defaultMaxTokens', 'defaultInput', 'reasoning', 'thinkingBudgets',
  'cacheRetention', 'transport', 'timeoutMs', 'streamIdleTimeoutMs', 'maxRequestImageBytes',
  'maxRequestImages', 'retryPolicy',
]);

function isRecord(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function modelConfigError(code: string, message: string): Error & { code: string } {
  return Object.assign(new Error(message), { code });
}

function isConflict(error: unknown): boolean {
  const value = error as { code?: unknown; message?: unknown } | null;
  return value?.code === 'SETTINGS_CONFLICT' || /changed since|revision/i.test(String(value?.message ?? ''));
}

function findDescriptor(settings: any, redactSecrets: boolean): any {
  if (!settings || typeof settings.describe !== 'function') return undefined;
  const descriptors = settings.describe(redactSecrets ? { redactSecrets: true } : undefined) || [];
  return descriptors.find((item: any) => item?.ns === PI_AI_NS)
    || descriptors.find((item: any) => typeof item?.ns === 'string' && item.ns.includes(PI_AI_NS) && isRecord(item?.value?.providers))
    || descriptors.find((item: any) => isRecord(item?.value?.providers) && item?.schema);
}

function findDescriptorFor(settings: any, ns: string, redactSecrets: boolean): any {
  if (!settings || typeof settings.describe !== 'function') return undefined;
  const descriptors = settings.describe(redactSecrets ? { redactSecrets: true } : undefined) || [];
  return descriptors.find((item: any) => item?.ns === ns);
}

function sanitizeProviderConfig(raw: unknown): Record<string, unknown> {
  if (!isRecord(raw)) return {};
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (ALLOWED_PROVIDER_FIELDS.has(key) && value !== undefined) out[key] = value;
  }
  delete out.apiKey;
  if (typeof out.apiKeyEnv === 'string' && !CREDENTIAL_REF.test(out.apiKeyEnv)) delete out.apiKeyEnv;
  if (out.models !== undefined) {
    if (!Array.isArray(out.models)) delete out.models;
    else {
      const models = out.models.filter(model => isRecord(model) && typeof model.id === 'string' && model.id.length > 0);
      if (models.length) out.models = models; else delete out.models;
    }
  }
  return out;
}

function modelsFromConfig(config: Record<string, unknown>): Array<{ id: string; name?: string }> {
  if (!Array.isArray(config.models)) return [];
  return config.models
    .filter((model): model is Record<string, any> => isRecord(model) && typeof model.id === 'string' && model.id.length > 0)
    .map(model => ({ id: model.id, ...(typeof model.name === 'string' && model.name ? { name: model.name } : {}) }));
}

async function catalogOf(llm: RemoteModelServices['llm']): Promise<RemoteModelCatalogView> {
  try {
    const raw = await llm?.catalog?.();
    if (!raw || typeof raw.available !== 'boolean') return { available: false, providers: [], default: null, failures: [] };
    return {
      available: raw.available,
      providers: catalogProvidersOf(raw),
      ...(Array.isArray(raw.routableProviders) ? { routableProviders: raw.routableProviders.filter((id: unknown): id is string => typeof id === 'string' && id.length > 0) } : {}),
      default: raw.default && typeof raw.default.provider === 'string' && typeof raw.default.model === 'string' ? { provider: raw.default.provider, model: raw.default.model } : null,
      failures: Array.isArray(raw.failures) ? raw.failures : [],
    };
  } catch {
    return { available: false, providers: [], default: null, failures: [] };
  }
}

function generatedCredentialRef(providerId: string): string {
  const safe = providerId.replace(/[^A-Za-z0-9]/g, '_').toUpperCase();
  const hash = createHash('sha256').update(providerId).digest('hex').slice(0, 8).toUpperCase();
  return `CREATOR_STUDIO_${safe}_${hash}_API_KEY`;
}

/** DSH model controllers return `groups`; lower-level test fixtures use `providers`. Accept both. */
export function catalogProvidersOf(raw: any): RemoteModelCatalogView['providers'] {
  const source = Array.isArray(raw?.providers) ? raw.providers : Array.isArray(raw?.groups) ? raw.groups : [];
  return source.map((provider: any) => ({
    id: String(provider?.id ?? ''),
    ...(typeof provider?.name === 'string' ? { name: provider.name } : {}),
    models: Array.isArray(provider?.models)
      ? provider.models
        .filter((model: any) => isRecord(model) && typeof model.id === 'string' && model.id.length > 0)
        .map((model: any) => ({ id: model.id, ...(typeof model.name === 'string' && model.name ? { name: model.name } : {}) }))
      : [],
  })).filter((provider: any) => provider.id);
}

export async function listLocalModelSources(services: RemoteModelServices): Promise<LocalModelSource[]> {
  const descriptor = findDescriptor(services.settings, false);
  if (!descriptor) return [];
  const rawProviders = isRecord(descriptor.value?.providers) ? descriptor.value.providers : {};
  const catalog = await catalogOf(services.llm);
  const sources: LocalModelSource[] = [];
  for (const [id, raw] of Object.entries(rawProviders)) {
    const config = sanitizeProviderConfig(raw);
    if (!Object.keys(config).length) continue;
    const apiKeyEnv = typeof config.apiKeyEnv === 'string' ? config.apiKeyEnv : undefined;
    let credentialConfigured = Boolean(isRecord(raw) && typeof raw.apiKey === 'string' && raw.apiKey.trim());
    if (!credentialConfigured && apiKeyEnv && typeof services.credentials?.describe === 'function') {
      try { credentialConfigured = (await services.credentials.describe(apiKeyEnv)).configured === true; } catch { /* absent */ }
    }
    const models = modelsFromConfig(config);
    if (!models.length) {
      const match = catalog.providers.find(provider => provider.id === id);
      if (match) models.push(...match.models);
    }
    sources.push({
      id,
      displayName: typeof config.displayName === 'string' && config.displayName ? config.displayName : id,
      ...(typeof config.api === 'string' && config.api ? { api: config.api } : {}),
      ...(typeof config.baseURL === 'string' && config.baseURL ? { baseURL: config.baseURL } : {}),
      models,
      ...(apiKeyEnv ? { apiKeyEnv } : {}),
      credentialConfigured,
    });
  }
  return sources.sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export async function readLocalModelProvider(services: RemoteModelServices, providerId: string, options: { includeCredential?: boolean } = {}): Promise<{ provider: Record<string, unknown>; credential?: { ref: string; value: string } } | null> {
  if (!PROVIDER_ID.test(providerId)) return null;
  const descriptor = findDescriptor(services.settings, false);
  if (!descriptor) return null;
  const rawProviders = isRecord(descriptor.value?.providers) ? descriptor.value.providers : {};
  const raw = rawProviders[providerId];
  if (!isRecord(raw)) return null;
  const provider = sanitizeProviderConfig(raw);
  if (!Object.keys(provider).length) return null;
  if (options.includeCredential === false) return { provider };
  let ref = typeof provider.apiKeyEnv === 'string' ? provider.apiKeyEnv : '';
  let value = typeof raw.apiKey === 'string' && raw.apiKey.trim() ? raw.apiKey : '';
  if (!value && ref && typeof services.credentials?.resolve === 'function') {
    try { value = (await services.credentials.resolve(ref))?.value || ''; } catch { /* missing */ }
  }
  if (value) {
    if (!ref) { ref = generatedCredentialRef(providerId); provider.apiKeyEnv = ref; }
    return { provider, credential: { ref, value } };
  }
  return { provider };
}

/** Settings may become visible before the live catalog refreshes; both are authoritative admission facts. */
export function remoteModelConfigured(settings: any, providerId: string, modelId: string): boolean {
  const descriptor = findDescriptor(settings, true);
  const rawProviders = isRecord(descriptor?.value?.providers) ? descriptor.value.providers : {};
  const raw = rawProviders[providerId];
  if (!isRecord(raw)) return false;
  const config = sanitizeProviderConfig(raw);
  if (!Object.keys(config).length) return false;
  if (!Array.isArray(config.models) || !config.models.length) return true;
  return config.models.some(model => isRecord(model) && model.id === modelId);
}

export async function describeRemoteModelConfig(services: RemoteModelServices): Promise<RemoteModelConfigView> {
  const catalog = await catalogOf(services.llm);
  const descriptor = findDescriptor(services.settings, true);
  if (!descriptor) {
    const state = defaultAvailability(catalog.default, [], catalog);
    return { available: false, providers: [], catalog, default: catalog.default, ...(typeof state.available === 'boolean' ? { defaultAvailable: state.available } : {}), ...(state.message ? { defaultMessage: state.message } : {}), message: '远端 DSH 没有提供模型配置服务。' };
  }
  const rawProviders = isRecord(descriptor.value?.providers) ? descriptor.value.providers : {};
  const providers: RemoteModelProviderView[] = [];
  for (const [id, raw] of Object.entries(rawProviders)) {
    const config = sanitizeProviderConfig(raw);
    if (!Object.keys(config).length) continue;
    const apiKeyEnv = typeof config.apiKeyEnv === 'string' ? config.apiKeyEnv : undefined;
    let credentialConfigured = false;
    if (apiKeyEnv && typeof services.credentials?.describe === 'function') {
      try { credentialConfigured = (await services.credentials.describe(apiKeyEnv)).configured === true; } catch { /* absent */ }
    }
    const models = modelsFromConfig(config);
    if (!models.length) {
      const match = catalog.providers.find(provider => provider.id === id);
      if (match) models.push(...match.models);
    }
    providers.push({
      id,
      displayName: typeof config.displayName === 'string' && config.displayName ? config.displayName : id,
      ...(typeof config.api === 'string' && config.api ? { api: config.api } : {}),
      ...(typeof config.baseURL === 'string' && config.baseURL ? { baseURL: config.baseURL } : {}),
      models,
      ...(apiKeyEnv ? { apiKeyEnv } : {}),
      credentialConfigured,
      configured: true,
    });
  }
  providers.sort((a, b) => a.displayName.localeCompare(b.displayName));
  const defaultState = defaultAvailability(catalog.default, providers, catalog);
  return {
    available: true,
    providers,
    catalog,
    default: catalog.default,
    ...(typeof defaultState.available === 'boolean' ? { defaultAvailable: defaultState.available } : {}),
    ...(defaultState.message ? { defaultMessage: defaultState.message } : {}),
    ...(providers.length ? {} : { message: '远端还没有配置模型服务。' }),
  };
}

function defaultAvailability(defaultModel: RemoteModelCatalogView['default'], providers: RemoteModelProviderView[], catalog: RemoteModelCatalogView): { available?: boolean; message?: string } {
  if (!defaultModel) return { available: false, message: '远端 DSH 没有设置默认模型。' };
  if (!catalog.available) return { message: '远端模型目录暂不可用，无法确认默认模型状态。' };
  if (Array.isArray(catalog.routableProviders) && !catalog.routableProviders.includes(defaultModel.provider)) {
    return { available: false, message: `默认模型服务「${defaultModel.provider}」当前不在远端可路由的模型服务中。` };
  }
  const configured = providers.find(provider => provider.id === defaultModel.provider);
  const catalogProvider = catalog.providers.find(provider => provider.id === defaultModel.provider);
  if (!configured && !catalogProvider) {
    return { available: false, message: `默认模型服务「${defaultModel.provider}」尚未配置。` };
  }
  const label = configured?.displayName || catalogProvider?.name || defaultModel.provider;
  if (configured?.apiKeyEnv && !configured.credentialConfigured) {
    return { available: false, message: `默认模型服务「${label}」的凭据尚未配置。` };
  }
  const models = configured?.models ?? catalogProvider?.models ?? [];
  if (models.length && !models.some(model => model.id === defaultModel.model)) {
    return { available: false, message: `默认模型 ${defaultModel.model} 不在模型服务「${label}」的模型列表中。` };
  }
  return { available: true };
}

export async function applyRemoteModelConfig(services: RemoteModelServices, input: unknown): Promise<RemoteModelConfigView> {
  if (!isRecord(input)) throw modelConfigError('MODEL_CONFIG_ERROR', '模型配置格式不正确');
  const request = input as Partial<RemoteModelSyncRequest>;
  const providerId = typeof request.providerId === 'string' ? request.providerId : '';
  if (!PROVIDER_ID.test(providerId)) throw modelConfigError('MODEL_CONFIG_ERROR', '模型服务标识无效');
  const provider = sanitizeProviderConfig(request.provider);
  if (!Object.keys(provider).length) throw modelConfigError('MODEL_CONFIG_ERROR', '模型服务配置为空');
  const credential = isRecord(request.credential) && typeof request.credential.ref === 'string' && typeof request.credential.value === 'string'
    ? { ref: request.credential.ref, value: request.credential.value } : undefined;
  if (request.credential !== undefined && !credential) throw modelConfigError('MODEL_CONFIG_ERROR', '模型凭据格式不正确');
  if (credential) {
    if (!CREDENTIAL_REF.test(credential.ref)) throw modelConfigError('MODEL_CONFIG_ERROR', '模型凭据引用无效');
    if (!credential.value.trim() || credential.value.length > 8192 || /[\0\r\n]/.test(credential.value)) throw modelConfigError('MODEL_CONFIG_ERROR', '模型凭据无效');
    if (provider.apiKeyEnv && provider.apiKeyEnv !== credential.ref) throw modelConfigError('MODEL_CONFIG_ERROR', '模型服务与凭据引用不一致');
    provider.apiKeyEnv = credential.ref;
  }
  if (!services.settings || typeof services.settings.update !== 'function') throw modelConfigError('MODEL_CONFIG_UNAVAILABLE', '远端 DSH 没有提供模型配置服务');
  if (!findDescriptor(services.settings, true)) throw modelConfigError('MODEL_CONFIG_UNAVAILABLE', '远端 DSH 没有模型提供方配置入口');
  if (credential && (!services.credentials || typeof services.credentials.set !== 'function')) throw modelConfigError('MODEL_CONFIG_UNAVAILABLE', '远端 DSH 没有提供凭据服务');
  let credentialWasConfigured = false;
  if (credential) {
    try { credentialWasConfigured = (await services.credentials.describe(credential.ref)).configured === true; } catch { /* absent */ }
    await services.credentials.set(credential.ref, credential.value);
  }
  try {
    let saved = false;
    for (let attempt = 0; attempt < 3 && !saved; attempt++) {
      const descriptor = findDescriptor(services.settings, true);
      if (!descriptor) throw modelConfigError('MODEL_CONFIG_UNAVAILABLE', '远端 DSH 没有模型提供方配置入口');
      try {
        await services.settings.update(descriptor.ns, { providers: { [providerId]: provider } }, descriptor.revision);
        saved = true;
      } catch (error) {
        if (attempt < 2 && isConflict(error)) continue;
        throw error;
      }
    }
    if (!saved) throw modelConfigError('MODEL_CONFIG_CONFLICT', '模型配置写入冲突');
  } catch (error) {
    if (credential && !credentialWasConfigured) {
      try { await services.credentials.unset(credential.ref); } catch { /* best-effort rollback */ }
    }
    const value = error as { code?: unknown } | null;
    if (typeof value?.code === 'string' && value.code.startsWith('MODEL_CONFIG_')) throw error;
    throw modelConfigError(isConflict(error) ? 'MODEL_CONFIG_CONFLICT' : 'MODEL_CONFIG_ERROR', '远端模型配置未保存');
  }
  return describeRemoteModelConfig(services);
}

/** Change only the remote DSH default model; existing conversations and Bot defaults stay untouched. */
export async function applyRemoteDefaultModel(services: RemoteModelServices, input: unknown): Promise<RemoteModelConfigView> {
  if (!isRecord(input)) throw modelConfigError('MODEL_CONFIG_ERROR', '默认模型格式不正确');
  const providerId = typeof input.provider === 'string' ? input.provider : '';
  const modelId = typeof input.model === 'string' ? input.model : '';
  if (!PROVIDER_ID.test(providerId)) throw modelConfigError('MODEL_CONFIG_ERROR', '模型服务标识无效');
  if (!MODEL_ID.test(modelId)) throw modelConfigError('MODEL_CONFIG_ERROR', '模型标识无效');
  if (!services.settings || (typeof services.settings.update !== 'function' && typeof services.settings.replace !== 'function' && typeof services.settings.mutate !== 'function')) throw modelConfigError('MODEL_CONFIG_UNAVAILABLE', '远端 DSH 没有提供模型配置服务');
  const descriptor = findDescriptor(services.settings, true);
  if (!descriptor) throw modelConfigError('MODEL_CONFIG_UNAVAILABLE', '远端 DSH 没有模型提供方配置入口');
  const rawProviders = isRecord(descriptor.value?.providers) ? descriptor.value.providers : {};
  const raw = rawProviders[providerId];
  if (!isRecord(raw)) throw modelConfigError('MODEL_CONFIG_ERROR', `远端没有配置模型服务「${providerId}」`);
  const provider = sanitizeProviderConfig(raw);
  if (!Object.keys(provider).length) throw modelConfigError('MODEL_CONFIG_ERROR', `远端没有配置模型服务「${providerId}」`);
  const models = modelsFromConfig(provider);
  if (models.length && !models.some(model => model.id === modelId)) {
    throw modelConfigError('MODEL_CONFIG_ERROR', `模型服务「${providerId}」中没有模型 ${modelId}`);
  }
  const apiKeyEnv = typeof provider.apiKeyEnv === 'string' ? provider.apiKeyEnv : undefined;
  if (apiKeyEnv && services.credentials && typeof services.credentials.describe === 'function') {
    let configured = false;
    try { configured = (await services.credentials.describe(apiKeyEnv)).configured === true; } catch { /* absent */ }
    if (!configured) throw modelConfigError('MODEL_CONFIG_ERROR', `模型服务「${providerId}」的凭据尚未配置，请先同步凭据。`);
  }
  if (!findDescriptorFor(services.settings, DEFAULT_MODEL_NS, true)) throw modelConfigError('MODEL_CONFIG_UNAVAILABLE', '远端 DSH 没有提供默认模型配置入口');
  let saved = false;
  try {
    for (let attempt = 0; attempt < 3 && !saved; attempt++) {
      const current = findDescriptorFor(services.settings, DEFAULT_MODEL_NS, true);
      if (!current) throw modelConfigError('MODEL_CONFIG_UNAVAILABLE', '远端 DSH 没有提供默认模型配置入口');
      try {
        if (typeof services.settings.replace === 'function') {
          await services.settings.replace(current.ns, { provider: providerId, model: modelId }, current.revision);
        } else if (typeof services.settings.mutate === 'function') {
          await services.settings.mutate(current.ns, [
            { op: 'set', path: ['provider'], value: providerId },
            { op: 'set', path: ['model'], value: modelId },
            { op: 'unset', path: ['reasoningEffort'] },
          ], current.revision);
        } else {
          await services.settings.update(current.ns, { provider: providerId, model: modelId }, current.revision);
        }
        saved = true;
      } catch (error) {
        if (attempt < 2 && isConflict(error)) continue;
        throw error;
      }
    }
    if (!saved) throw modelConfigError('MODEL_CONFIG_CONFLICT', '默认模型写入冲突');
  } catch (error) {
    const value = error as { code?: unknown } | null;
    if (typeof value?.code === 'string' && value.code.startsWith('MODEL_CONFIG_')) throw error;
    throw modelConfigError(isConflict(error) ? 'MODEL_CONFIG_CONFLICT' : 'MODEL_CONFIG_ERROR', '默认模型未保存');
  }
  return describeRemoteModelConfig(services);
}
