import { describe, expect, it, vi } from 'vitest';
import { applyRemoteDefaultModel, applyRemoteModelConfig, catalogProvidersOf, describeRemoteModelConfig, listLocalModelSources, readLocalModelProvider, remoteModelConfigured } from '../src/host/remote/model-config';

const catalog = { available: true, providers: [{ id: 'ark', name: 'ark', models: [{ id: 'm1', name: 'M1' }] }], default: null, failures: [] };
const llm = { catalog: async () => structuredClone(catalog) };

function settingsFixture(initial: any = { providers: {} }) {
  let value = structuredClone(initial);
  let revision = 0;
  let defaultValue = { provider: 'deepseek-official', model: 'deepseek-flash' };
  let defaultRevision = 0;
  function checkConflict(expected: number | undefined, current: number) {
    if (expected !== undefined && expected !== current) throw Object.assign(new Error('changed since'), { code: 'SETTINGS_CONFLICT' });
  }
  const settings = {
    describe: vi.fn(() => [
      { ns: 'llm-pi-ai', revision, value: structuredClone(value), schema: {} },
      { ns: 'agent-default-model', revision: defaultRevision, value: structuredClone(defaultValue), schema: {} },
    ]),
    update: vi.fn(async (ns: string, patch: any, expected?: number) => {
      if (ns === 'agent-default-model') {
        checkConflict(expected, defaultRevision);
        defaultValue = { ...defaultValue, ...patch };
        defaultRevision++;
        return;
      }
      checkConflict(expected, revision);
      value = { ...value, ...patch, providers: { ...value.providers, ...(patch.providers || {}) } };
      revision++;
    }),
    replace: vi.fn(async (ns: string, section: any, expected?: number) => {
      if (ns !== 'agent-default-model') throw new Error('unexpected namespace');
      checkConflict(expected, defaultRevision);
      defaultValue = { ...section };
      defaultRevision++;
    }),
    mutate: vi.fn(async (ns: string, ops: any[], expected?: number) => {
      if (ns !== 'agent-default-model') throw new Error('unexpected namespace');
      checkConflict(expected, defaultRevision);
      for (const op of ops) {
        if (op.op === 'set') defaultValue = { ...defaultValue, [op.path[0]]: op.value };
        if (op.op === 'unset') { const next = { ...defaultValue }; delete next[op.path[0]]; defaultValue = next; }
      }
      defaultRevision++;
    }),
  };
  return { settings, get value() { return value; }, get defaultValue() { return defaultValue; }, bump() { revision++; }, bumpDefault() { defaultRevision++; } };
}

function credentialsFixture(initial: Record<string, string> = {}) {
  const secrets = new Map(Object.entries(initial));
  return {
    secrets,
    describe: vi.fn(async (ref: string) => ({ configured: secrets.has(ref), writable: true })),
    resolve: vi.fn(async (ref: string) => secrets.has(ref) ? { value: secrets.get(ref)!, source: 'file' } : undefined),
    set: vi.fn(async (ref: string, value: string) => { secrets.set(ref, value); }),
    unset: vi.fn(async (ref: string) => { secrets.delete(ref); }),
  };
}

const localProvider = {
  displayName: 'ark', apiKeyEnv: 'ARK_API_KEY', api: 'openai-responses',
  baseURL: 'https://ark.example/api/v3', models: [{ id: 'm1', name: 'M1' }],
};

describe('remote model configuration', () => {
  it('lists local providers without exposing credential values or apiKey fields', async () => {
    const settings = settingsFixture({ providers: { ark: { ...localProvider, apiKey: 'inline-secret' } } });
    const credentials = credentialsFixture({ ARK_API_KEY: 'local-key' });
    const sources = await listLocalModelSources({ settings: settings.settings, credentials, llm });
    expect(sources).toEqual([{
      id: 'ark', displayName: 'ark', api: 'openai-responses', baseURL: 'https://ark.example/api/v3',
      models: [{ id: 'm1', name: 'M1' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: true,
    }]);
    const text = JSON.stringify(sources);
    expect(text).not.toContain('local-key');
    expect(text).not.toContain('inline-secret');
  });

  it('reads a local provider and resolves its credential for explicit sync', async () => {
    const settings = settingsFixture({ providers: { ark: localProvider } });
    const credentials = credentialsFixture({ ARK_API_KEY: 'local-key' });
    const result = await readLocalModelProvider({ settings: settings.settings, credentials, llm }, 'ark');
    expect(result?.provider).toEqual(localProvider);
    expect(result?.credential).toEqual({ ref: 'ARK_API_KEY', value: 'local-key' });
  });

  it('moves an inline local apiKey into a generated credential reference', async () => {
    const settings = settingsFixture({ providers: { ark: { displayName: 'ark', api: 'openai-responses', baseURL: 'https://ark.example', models: [{ id: 'm1' }], apiKey: 'inline-secret' } } });
    const result = await readLocalModelProvider({ settings: settings.settings, credentials: credentialsFixture(), llm }, 'ark');
    expect(result?.provider.apiKey).toBeUndefined();
    expect(result?.credential).toEqual({ ref: expect.stringMatching(/^CREATOR_STUDIO_ARK_[A-F0-9]{8}_API_KEY$/), value: 'inline-secret' });
    expect(result?.provider.apiKeyEnv).toBe(result?.credential?.ref);
  });

  it('applies remote provider settings and credential atomically enough to retry conflicts', async () => {
    const settings = settingsFixture();
    const credentials = credentialsFixture();
    let calls = 0;
    const original = settings.settings.update.getMockImplementation()!;
    settings.settings.update.mockImplementation(async (ns: string, patch: any, expected?: number) => {
      calls++;
      if (calls === 1) { settings.bump(); throw Object.assign(new Error('changed since'), { code: 'SETTINGS_CONFLICT' }); }
      return original(ns, patch, expected);
    });
    const result = await applyRemoteModelConfig({ settings: settings.settings, credentials, llm }, {
      providerId: 'ark', provider: localProvider, credential: { ref: 'ARK_API_KEY', value: 'remote-key' },
    });
    expect(settings.settings.update).toHaveBeenCalledTimes(2);
    expect(settings.settings.update).toHaveBeenLastCalledWith('llm-pi-ai', { providers: { ark: localProvider } }, 1);
    expect(credentials.set).toHaveBeenCalledWith('ARK_API_KEY', 'remote-key');
    expect(settings.value.providers.ark).toEqual(localProvider);
    expect(result.providers).toEqual([{
      id: 'ark', displayName: 'ark', api: 'openai-responses', baseURL: 'https://ark.example/api/v3',
      models: [{ id: 'm1', name: 'M1' }], apiKeyEnv: 'ARK_API_KEY', credentialConfigured: true, configured: true,
    }]);
    expect(JSON.stringify(result)).not.toContain('remote-key');
  });

  it('rolls back a newly written credential when the settings write fails', async () => {
    const settings = settingsFixture();
    settings.settings.update.mockRejectedValue(new Error('write failed'));
    const credentials = credentialsFixture();
    await expect(applyRemoteModelConfig({ settings: settings.settings, credentials, llm }, {
      providerId: 'ark', provider: localProvider, credential: { ref: 'ARK_API_KEY', value: 'remote-key' },
    })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    expect(credentials.set).toHaveBeenCalledWith('ARK_API_KEY', 'remote-key');
    expect(credentials.unset).toHaveBeenCalledWith('ARK_API_KEY');
  });

  it('reports unavailable remote settings without inventing providers', async () => {
    const result = await describeRemoteModelConfig({ settings: undefined, credentials: credentialsFixture(), llm });
    expect(result).toMatchObject({ available: false, providers: [], default: null, message: expect.stringContaining('没有提供模型配置服务') });
  });
});

describe('remote model configuration edge cases', () => {
  it('tolerates missing services, missing descriptors and malformed catalogs', async () => {
    expect(await listLocalModelSources({ settings: undefined, credentials: credentialsFixture(), llm })).toEqual([]);
    expect(await readLocalModelProvider({ settings: undefined, credentials: credentialsFixture(), llm }, 'ark')).toBeNull();
    const noSettings = await describeRemoteModelConfig({ settings: undefined, credentials: undefined, llm: undefined });
    expect(noSettings).toMatchObject({ available: false, providers: [], catalog: { available: false, providers: [], default: null } });
    const nullDescribe = { describe: vi.fn(() => null) };
    expect(await listLocalModelSources({ settings: nullDescribe, credentials: credentialsFixture(), llm })).toEqual([]);
    const suffixed = settingsFixture({ providers: { ark: localProvider } });
    suffixed.settings.describe.mockReturnValue([{ ns: 'custom/llm-pi-ai', revision: 0, value: { providers: { ark: localProvider } } }] as any);
    expect((await listLocalModelSources({ settings: suffixed.settings, credentials: credentialsFixture(), llm }))[0]?.id).toBe('ark');
    const schemaOnly = { describe: vi.fn(() => [{ ns: 'unknown', revision: 0, value: { providers: { ark: localProvider } }, schema: {} }]) };
    expect((await listLocalModelSources({ settings: schemaOnly, credentials: credentialsFixture(), llm }))[0]?.id).toBe('ark');
    const brokenCatalog = { catalog: vi.fn(async () => { throw new Error('catalog down'); }) };
    expect((await describeRemoteModelConfig({ settings: suffixed.settings, credentials: credentialsFixture(), llm: brokenCatalog })).catalog).toEqual({ available: false, providers: [], default: null, failures: [] });
    const malformedCatalog = { catalog: vi.fn(async () => ({ available: true, providers: [{ name: 'missing id', models: [{ id: 'm1' }] }, { id: 'ark', name: 'ark', models: [{ id: 'm1' }, { name: 'no-id' }, null] }], default: { provider: 1 }, failures: 'bad' })) };
    const described = await describeRemoteModelConfig({ settings: suffixed.settings, credentials: credentialsFixture(), llm: malformedCatalog });
    expect(described.catalog.providers).toEqual([{ id: 'ark', name: 'ark', models: [{ id: 'm1' }] }]);
    expect(described.catalog.default).toBeNull();
    expect(described.catalog.failures).toEqual([]);
    expect(await describeRemoteModelConfig({ settings: suffixed.settings, credentials: credentialsFixture(), llm: { catalog: async () => ({ available: 'yes' }) } })).toMatchObject({ catalog: { available: false } });
  });

  it('sanitizes invalid provider fields, filters malformed models and falls back to catalog models', async () => {
    const settings = settingsFixture({ providers: {
      ark: { apiKeyEnv: 'bad ref!', apiKey: 'inline', headers: { authorization: 'secret' }, models: [{ id: '' }, { name: 'missing id' }, null, { id: 'm1', name: 'M1' }] },
      plain: { displayName: '', api: '', baseURL: '', models: 'bad' },
    } });
    const sources = await listLocalModelSources({ settings: settings.settings, credentials: credentialsFixture(), llm });
    expect(sources).toEqual([
      { id: 'ark', displayName: 'ark', models: [{ id: 'm1', name: 'M1' }], credentialConfigured: true },
      { id: 'plain', displayName: 'plain', models: [], credentialConfigured: false },
    ]);
    expect(JSON.stringify(sources)).not.toContain('secret');
    expect(await readLocalModelProvider({ settings: settings.settings, credentials: credentialsFixture(), llm }, 'ark')).toMatchObject({ provider: { models: [{ id: 'm1', name: 'M1' }] }, credential: { value: 'inline' } });
    expect(await readLocalModelProvider({ settings: settingsFixture({ providers: { onlyKey: { apiKey: 'secret' } } }).settings, credentials: credentialsFixture(), llm }, 'onlyKey')).toBeNull();
    expect(await readLocalModelProvider({ settings: settings.settings, credentials: credentialsFixture(), llm }, 'missing')).toBeNull();
    expect(await readLocalModelProvider({ settings: settings.settings, credentials: credentialsFixture(), llm }, 'bad id')).toBeNull();
  });

  it('handles credential describe and resolve failures without marking providers configured', async () => {
    const settings = settingsFixture({ providers: { ark: localProvider } });
    const credentials = credentialsFixture({ ARK_API_KEY: 'local-key' });
    credentials.describe.mockRejectedValue(new Error('store down'));
    credentials.resolve.mockRejectedValue(new Error('store down'));
    const sources = await listLocalModelSources({ settings: settings.settings, credentials, llm });
    expect(sources[0].credentialConfigured).toBe(false);
    const read = await readLocalModelProvider({ settings: settings.settings, credentials, llm }, 'ark');
    expect(read).toEqual({ provider: localProvider });
    const described = await describeRemoteModelConfig({ settings: settings.settings, credentials, llm });
    expect(described.providers[0].credentialConfigured).toBe(false);
    const noDescribe = { resolve: credentials.resolve };
    expect((await listLocalModelSources({ settings: settings.settings, credentials: noDescribe, llm }))[0].credentialConfigured).toBe(false);
    expect((await describeRemoteModelConfig({ settings: settings.settings, credentials: noDescribe, llm })).providers[0].credentialConfigured).toBe(false);
  });

  it('rejects malformed sync payloads before touching settings or credentials', async () => {
    const settings = settingsFixture();
    const credentials = credentialsFixture();
    const services = { settings: settings.settings, credentials, llm };
    await expect(applyRemoteModelConfig(services, null)).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteModelConfig(services, { providerId: 'bad id', provider: localProvider })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteModelConfig(services, { providerId: 'ark', provider: {} })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteModelConfig(services, { providerId: 'ark', provider: localProvider, credential: null })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteModelConfig(services, { providerId: 'ark', provider: localProvider, credential: { ref: 'bad ref', value: 'x' } })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteModelConfig(services, { providerId: 'ark', provider: localProvider, credential: { ref: 'ARK_API_KEY', value: '' } })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteModelConfig(services, { providerId: 'ark', provider: localProvider, credential: { ref: 'ARK_API_KEY', value: 'x'.repeat(9000) } })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteModelConfig(services, { providerId: 'ark', provider: localProvider, credential: { ref: 'ARK_API_KEY', value: 'line\nbreak' } })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteModelConfig(services, { providerId: 'ark', provider: localProvider, credential: { ref: 'OTHER_KEY', value: 'x' } })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteModelConfig({ settings: undefined, credentials, llm }, { providerId: 'ark', provider: localProvider })).rejects.toMatchObject({ code: 'MODEL_CONFIG_UNAVAILABLE' });
    await expect(applyRemoteModelConfig({ settings: { update: vi.fn() }, credentials, llm }, { providerId: 'ark', provider: localProvider })).rejects.toMatchObject({ code: 'MODEL_CONFIG_UNAVAILABLE' });
    await expect(applyRemoteModelConfig({ settings: settings.settings, credentials: undefined, llm }, { providerId: 'ark', provider: localProvider, credential: { ref: 'ARK_API_KEY', value: 'x' } })).rejects.toMatchObject({ code: 'MODEL_CONFIG_UNAVAILABLE' });
    expect(settings.settings.update).not.toHaveBeenCalled();
    expect(credentials.set).not.toHaveBeenCalled();
  });

  it('retries three conflicts, preserves an existing credential, and maps conflict errors', async () => {
    const settings = settingsFixture();
    settings.settings.update.mockRejectedValue(Object.assign(new Error('changed since revision 1'), { code: 'SETTINGS_CONFLICT' }));
    const credentials = credentialsFixture({ ARK_API_KEY: 'existing' });
    await expect(applyRemoteModelConfig({ settings: settings.settings, credentials, llm }, {
      providerId: 'ark', provider: localProvider, credential: { ref: 'ARK_API_KEY', value: 'replacement' },
    })).rejects.toMatchObject({ code: 'MODEL_CONFIG_CONFLICT' });
    expect(settings.settings.update).toHaveBeenCalledTimes(3);
    expect(credentials.unset).not.toHaveBeenCalled();
    const settings2 = settingsFixture();
    settings2.settings.update.mockRejectedValue(new Error('network down'));
    const credentials2 = credentialsFixture();
    credentials2.unset.mockRejectedValue(new Error('rollback failed'));
    await expect(applyRemoteModelConfig({ settings: settings2.settings, credentials: credentials2, llm }, {
      providerId: 'ark', provider: localProvider, credential: { ref: 'ARK_API_KEY', value: 'new' },
    })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    expect(credentials2.unset).toHaveBeenCalledWith('ARK_API_KEY');
    const settings3 = settingsFixture();
    settings3.settings.update.mockRejectedValue(Object.assign(new Error('conflict'), { code: 'MODEL_CONFIG_CONFLICT' }));
    await expect(applyRemoteModelConfig({ settings: settings3.settings, credentials: credentialsFixture(), llm }, { providerId: 'ark', provider: localProvider })).rejects.toMatchObject({ code: 'MODEL_CONFIG_CONFLICT' });
  });

  it('accepts a saved provider configuration before the live catalog refreshes', async () => {
    const settings = settingsFixture({ providers: { ark: localProvider } });
    expect(remoteModelConfigured(settings.settings, 'ark', 'm1')).toBe(true);
    expect(remoteModelConfigured(settings.settings, 'ark', 'other')).toBe(false);
    expect(remoteModelConfigured(settings.settings, 'missing', 'm1')).toBe(false);
    expect(remoteModelConfigured(settingsFixture({ providers: { catalogOnly: { displayName: 'catalog' } } }).settings, 'catalogOnly', 'm1')).toBe(true);
    expect(remoteModelConfigured(undefined, 'ark', 'm1')).toBe(false);
  });

  it('reports missing descriptor during update and covers provider fallback display fields', async () => {
    const settings = settingsFixture({ providers: { ark: { models: [{ id: 'm1' }] } } });
    const described = await describeRemoteModelConfig({ settings: settings.settings, credentials: credentialsFixture(), llm });
    expect(described.providers).toEqual([{ id: 'ark', displayName: 'ark', models: [{ id: 'm1' }], configured: true, credentialConfigured: false }]);
    settings.settings.describe.mockReturnValueOnce([{ ns: 'llm-pi-ai', revision: 0, value: { providers: {} } }] as any).mockReturnValueOnce([] as any);
    await expect(applyRemoteModelConfig({ settings: settings.settings, credentials: credentialsFixture(), llm }, { providerId: 'ark', provider: localProvider })).rejects.toMatchObject({ code: 'MODEL_CONFIG_UNAVAILABLE' });
    const empty = await describeRemoteModelConfig({ settings: settingsFixture().settings, credentials: credentialsFixture(), llm });
    expect(empty).toMatchObject({ available: true, providers: [], message: '远端还没有配置模型服务。' });
  });

  it('skips empty provider configs and fills missing models from the catalog', async () => {
    const settings = settingsFixture({ providers: { ark: { displayName: 'ark' }, empty: { apiKey: 'only' }, weird: null } });
    const credentials = credentialsFixture();
    const sources = await listLocalModelSources({ settings: settings.settings, credentials, llm });
    expect(sources).toEqual([{ id: 'ark', displayName: 'ark', models: [{ id: 'm1', name: 'M1' }], credentialConfigured: false }]);
    expect(await readLocalModelProvider({ settings: settings.settings, credentials, llm }, 'weird')).toBeNull();
    const described = await describeRemoteModelConfig({ settings: settings.settings, credentials, llm });
    expect(described.providers).toEqual([{ id: 'ark', displayName: 'ark', models: [{ id: 'm1', name: 'M1' }], configured: true, credentialConfigured: false }]);
    expect(remoteModelConfigured(settings.settings, 'empty', 'm1')).toBe(false);
    expect(remoteModelConfigured(settings.settings, 'weird', 'm1')).toBe(false);
  });
});

describe('remote model catalog groups and default model selection', () => {
  it('reads DSH groups catalogs, routable providers and default availability', async () => {
    const settings = settingsFixture({ providers: { ark: localProvider } });
    const credentials = credentialsFixture({ ARK_API_KEY: 'key' });
    const groupLlm = { catalog: async () => ({ available: true, groups: [{ id: 'ark', name: 'Ark', models: [{ id: 'm1', name: 'M1' }] }], routableProviders: ['ark'], default: { provider: 'deepseek-official', model: 'deepseek-flash' }, failures: [] }) };
    const described = await describeRemoteModelConfig({ settings: settings.settings, credentials, llm: groupLlm });
    expect(described.catalog).toEqual({ available: true, providers: [{ id: 'ark', name: 'Ark', models: [{ id: 'm1', name: 'M1' }] }], routableProviders: ['ark'], default: { provider: 'deepseek-official', model: 'deepseek-flash' }, failures: [] });
    expect(described.defaultAvailable).toBe(false);
    expect(described.defaultMessage).toContain('deepseek-official');
    const readyLlm = { catalog: async () => ({ available: true, groups: [{ id: 'ark', name: 'ark', models: [{ id: 'm1' }] }], routableProviders: ['ark'], default: { provider: 'ark', model: 'm1' }, failures: [] }) };
    expect((await describeRemoteModelConfig({ settings: settings.settings, credentials, llm: readyLlm })).defaultAvailable).toBe(true);
    expect(catalogProvidersOf({ groups: [{ id: '', models: [] }, { id: 'x', models: [{ id: '' }, null, { id: 'm' }] }] })).toEqual([{ id: 'x', models: [{ id: 'm' }] }]);
  });

  it('explains every unavailable default-model condition', async () => {
    const credentials = credentialsFixture();
    const settings = settingsFixture({ providers: { ark: localProvider } });
    const base = { settings: settings.settings, credentials, llm: { catalog: async () => ({ available: true, groups: [{ id: 'ark', name: 'ark', models: [{ id: 'm1' }] }], routableProviders: ['ark'], default: null, failures: [] }) } };
    expect(await describeRemoteModelConfig(base)).toMatchObject({ defaultAvailable: false, defaultMessage: '远端 DSH 没有设置默认模型。' });
    const down = await describeRemoteModelConfig({ ...base, llm: { catalog: async () => ({ available: false, default: { provider: 'ark', model: 'm1' } }) } });
    expect(down.defaultAvailable).toBeUndefined();
    expect(down.defaultMessage).toContain('无法确认');
    const excluded = await describeRemoteModelConfig({ ...base, llm: { catalog: async () => ({ available: true, groups: [{ id: 'ark', name: 'ark', models: [{ id: 'm1' }] }], routableProviders: ['other'], default: { provider: 'ark', model: 'm1' } }) } });
    expect(excluded.defaultMessage).toContain('不在远端可路由');
    const missingCredential = await describeRemoteModelConfig({ ...base, llm: { catalog: async () => ({ available: true, groups: [{ id: 'ark', name: 'ark', models: [{ id: 'm1' }] }], routableProviders: ['ark'], default: { provider: 'ark', model: 'm1' } }) } });
    expect(missingCredential.defaultMessage).toContain('凭据尚未配置');
    const missingModel = await describeRemoteModelConfig({ ...base, credentials: credentialsFixture({ ARK_API_KEY: 'key' }), llm: { catalog: async () => ({ available: true, groups: [{ id: 'ark', name: 'ark', models: [{ id: 'm1' }] }], routableProviders: ['ark'], default: { provider: 'ark', model: 'missing' } }) } });
    expect(missingModel.defaultMessage).toContain('不在模型服务');
    const notConfigured = await describeRemoteModelConfig({ settings: settingsFixture({ providers: {} }).settings, credentials, llm: { catalog: async () => ({ available: true, groups: [], routableProviders: ['ark'], default: { provider: 'ark', model: 'm1' } }) } });
    expect(notConfigured.defaultMessage).toContain('尚未配置');
    const catalogOnlySettings = settingsFixture({ providers: {} });
    const catalogOnly = await describeRemoteModelConfig({ settings: catalogOnlySettings.settings, credentials, llm: { catalog: async () => ({ available: true, groups: [{ id: 'deepseek-official', name: 'DeepSeek', models: [{ id: 'other' }] }], routableProviders: ['deepseek-official'], default: { provider: 'deepseek-official', model: 'deepseek-flash' } }) } });
    expect(catalogOnly.defaultMessage).toContain('不在模型服务');
    const catalogOnlyOk = await describeRemoteModelConfig({ settings: catalogOnlySettings.settings, credentials, llm: { catalog: async () => ({ available: true, groups: [{ id: 'deepseek-official', name: 'DeepSeek', models: [{ id: 'deepseek-flash' }] }], routableProviders: ['deepseek-official'], default: { provider: 'deepseek-official', model: 'deepseek-flash' } }) } });
    expect(catalogOnlyOk.defaultAvailable).toBe(true);
  });

  it('does not resolve or migrate a local credential when credential sync is off', async () => {
    const settings = settingsFixture({ providers: { ark: { displayName: 'ark', apiKey: 'inline-secret', models: [{ id: 'm1' }] } } });
    const credentials = credentialsFixture({ ARK_API_KEY: 'local-key' });
    const result = await readLocalModelProvider({ settings: settings.settings, credentials, llm }, 'ark', { includeCredential: false });
    expect(result).toEqual({ provider: { displayName: 'ark', models: [{ id: 'm1' }] } });
    expect(credentials.resolve).not.toHaveBeenCalled();
  });

  it('sets the remote default model with CAS retry and reports the refreshed view', async () => {
    const settings = settingsFixture({ providers: { ark: localProvider } });
    const credentials = credentialsFixture({ ARK_API_KEY: 'key' });
    const dynamicLlm = { catalog: async () => ({ available: true, groups: [{ id: 'ark', name: 'ark', models: [{ id: 'm1', name: 'M1' }] }], routableProviders: ['ark'], default: settings.defaultValue, failures: [] }) };
    const original = settings.settings.replace.getMockImplementation()!;
    let calls = 0;
    settings.settings.replace.mockImplementation(async (ns: string, section: any, expected?: number) => {
      calls++;
      if (calls === 1) { settings.bumpDefault(); throw Object.assign(new Error('changed since'), { code: 'SETTINGS_CONFLICT' }); }
      return original(ns, section, expected);
    });
    const view = await applyRemoteDefaultModel({ settings: settings.settings, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' });
    expect(settings.settings.replace).toHaveBeenCalledTimes(2);
    expect(settings.settings.replace).toHaveBeenLastCalledWith('agent-default-model', { provider: 'ark', model: 'm1' }, 1);
    expect(view).toMatchObject({ defaultAvailable: true, default: { provider: 'ark', model: 'm1' } });
  });

  it('falls back to mutate or update and validates default-model requests', async () => {
    const settings = settingsFixture({ providers: { ark: localProvider } });
    const credentials = credentialsFixture({ ARK_API_KEY: 'key' });
    const dynamicLlm = { catalog: async () => ({ available: true, groups: [{ id: 'ark', name: 'ark', models: [{ id: 'm1' }] }], routableProviders: ['ark'], default: settings.defaultValue, failures: [] }) };
    const mutateOnly = { describe: settings.settings.describe, update: settings.settings.update, mutate: settings.settings.mutate };
    await applyRemoteDefaultModel({ settings: mutateOnly, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' });
    expect(settings.settings.mutate).toHaveBeenCalledWith('agent-default-model', [
      { op: 'set', path: ['provider'], value: 'ark' },
      { op: 'set', path: ['model'], value: 'm1' },
      { op: 'unset', path: ['reasoningEffort'] },
    ], 0);
    const updateOnly = { describe: settings.settings.describe, update: settings.settings.update };
    await applyRemoteDefaultModel({ settings: updateOnly, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' });
    expect(settings.settings.update).toHaveBeenCalledWith('agent-default-model', { provider: 'ark', model: 'm1' }, 1);
    const services = { settings: settings.settings, credentials, llm: dynamicLlm };
    await expect(applyRemoteDefaultModel(services, null)).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteDefaultModel(services, { provider: 'bad id', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteDefaultModel(services, { provider: 'ark', model: 'bad model' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteDefaultModel({ settings: undefined, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_UNAVAILABLE' });
    await expect(applyRemoteDefaultModel({ settings: { describe: vi.fn() } as any, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_UNAVAILABLE' });
    const noPiDescriptor = { describe: vi.fn(() => [{ ns: 'agent-default-model', revision: 0, value: { provider: 'ark', model: 'm1' } }]), replace: vi.fn() };
    await expect(applyRemoteDefaultModel({ settings: noPiDescriptor, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_UNAVAILABLE' });
    const noProvider = settingsFixture({ providers: {} });
    await expect(applyRemoteDefaultModel({ settings: noProvider.settings, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    const emptyProvider = settingsFixture({ providers: { ark: { apiKey: 'only' } } });
    await expect(applyRemoteDefaultModel({ settings: emptyProvider.settings, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteDefaultModel(services, { provider: 'ark', model: 'missing' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    await expect(applyRemoteDefaultModel({ ...services, credentials: credentialsFixture() }, { provider: 'ark', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
    const noDefaultDescriptor = { ...settings.settings, describe: vi.fn(() => [{ ns: 'llm-pi-ai', revision: 0, value: { providers: { ark: localProvider } }, schema: {} }]) };
    await expect(applyRemoteDefaultModel({ settings: noDefaultDescriptor, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_UNAVAILABLE' });
    const conflictSettings = settingsFixture({ providers: { ark: localProvider } });
    conflictSettings.settings.replace.mockRejectedValue(Object.assign(new Error('changed since revision'), { code: 'SETTINGS_CONFLICT' }));
    await expect(applyRemoteDefaultModel({ settings: conflictSettings.settings, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_CONFLICT' });
    expect(conflictSettings.settings.replace).toHaveBeenCalledTimes(3);
    const brokenSettings = settingsFixture({ providers: { ark: localProvider } });
    brokenSettings.settings.replace.mockRejectedValue(new Error('network down'));
    await expect(applyRemoteDefaultModel({ settings: brokenSettings.settings, credentials, llm: dynamicLlm }, { provider: 'ark', model: 'm1' })).rejects.toMatchObject({ code: 'MODEL_CONFIG_ERROR' });
  });
});

