import { describe, expect, it } from 'vitest';
import { createDshLlmBridge, errorMessage, LlmCallError } from '../src/host/llm';

describe('DSH model catalog adapter', () => {
  it('is unavailable without llm or modelController services', () => {
    expect(createDshLlmBridge({})).toBeNull();
    expect(createDshLlmBridge({ llm: {} })).not.toBeNull();
    expect(createDshLlmBridge({ modelController: {} })).not.toBeNull();
    expect(new LlmCallError('x').code).toBe('LLM_ERROR');
    expect(new LlmCallError('x', 'MODEL_CATALOG_FAILED').code).toBe('MODEL_CATALOG_FAILED');
    expect(errorMessage(new Error('boom'))).toBe('boom');
    expect(errorMessage('plain')).toBe('plain');
    expect(errorMessage(42)).toBe('42');
  });

  it('normalizes a modelController catalog with providers, models, default and failures', async () => {
    const bridge = createDshLlmBridge({ modelController: { catalog: async () => ({
      groups: [
        { id: 'ark', name: '方舟', models: [{ id: 'deepseek', name: 'DeepSeek' }, { id: '', name: 'bad' }, { name: '无 id' }] },
        { id: 'no-name', models: [{ id: 'm1' }, { id: 'm2', name: 42 }] },
        { id: '', name: 'no-id' },
        { id: 7, name: '数字 id', models: [{ id: 9, name: '数字模型' }] },
      ],
      default: { provider: 'ark', model: 'deepseek' },
      failures: [
        { id: 'p1', name: '供应商一', message: '密钥过期' },
        { id: 'p2' },
        null,
      ],
    }) } })!;
    const catalog = await bridge.catalog();
    expect(catalog).toEqual({
      available: true,
      providers: [
        { id: 'ark', name: '方舟', models: [{ id: 'deepseek', name: 'DeepSeek' }] },
        { id: 'no-name', name: 'no-name', models: [{ id: 'm1', name: 'm1' }, { id: 'm2', name: '42' }] },
        { id: '7', name: '数字 id', models: [{ id: '9', name: '数字模型' }] },
      ],
      default: { provider: 'ark', model: 'deepseek' },
      failures: [
        { id: 'p1', name: '供应商一', message: '密钥过期' },
        { id: 'p2', name: 'p2', message: '目录读取失败。' },
        { id: '', name: '模型服务', message: '目录读取失败。' },
      ],
    });
  });

  it('preserves adapter reasoning efforts, descriptions, default efforts and default route reasoning', async () => {
    const bridge = createDshLlmBridge({ modelController: { catalog: async () => ({
      groups: [{
        id: 'ark', name: '方舟',
        models: [
          {
            id: 'ds', name: 'DeepSeek',
            reasoning: {
              efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High', description: '更深入' }, { id: '', name: 'bad' }, null],
              defaultEffort: 'high',
            },
          },
          { id: 'plain', name: 'Plain', reasoning: { efforts: [], defaultEffort: 'high' } },
          { id: 'bad-default', reasoning: { efforts: [{ id: 'low', name: 'Low' }], defaultEffort: 'ghost' } },
          { id: 'bad-reasoning', reasoning: { efforts: 'nope' } },
        ],
      }],
      default: { provider: 'ark', model: 'ds', reasoningEffort: 'high' },
    }) } })!;
    expect(await bridge.catalog()).toEqual({
      available: true,
      providers: [{
        id: 'ark', name: '方舟',
        models: [
          { id: 'ds', name: 'DeepSeek', reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High', description: '更深入' }], defaultEffort: 'high' } },
          { id: 'plain', name: 'Plain' },
          { id: 'bad-default', name: 'bad-default', reasoning: { efforts: [{ id: 'low', name: 'Low' }] } },
          { id: 'bad-reasoning', name: 'bad-reasoning' },
        ],
      }],
      default: { provider: 'ark', model: 'ds', reasoningEffort: 'high' },
      failures: [],
    });
    const noEffort = createDshLlmBridge({ modelController: { catalog: async () => ({ groups: [], default: { provider: 'p', model: 'm', reasoningEffort: '' } }) } })!;
    expect((await noEffort.catalog()).default).toEqual({ provider: 'p', model: 'm' });
  });

  it('sanitizes missing fields and invalid defaults from modelController', async () => {
    const bridge = createDshLlmBridge({ modelController: { catalog: async () => ({
      groups: [{ id: 'g', name: 12, models: 'not-array' }, { id: 'h', models: [{ id: 'ok' }] }],
      default: { provider: 'g' },
      failures: 'no',
    }) } })!;
    expect(await bridge.catalog()).toEqual({
      available: true,
      providers: [{ id: 'g', name: '12', models: [] }, { id: 'h', name: 'h', models: [{ id: 'ok', name: 'ok' }] }],
      default: null, failures: [],
    });
    const empty = createDshLlmBridge({ modelController: { catalog: async () => null } })!;
    expect(await empty.catalog()).toEqual({ available: true, providers: [], default: null, failures: [] });
    const badDefault = createDshLlmBridge({ modelController: { catalog: async () => ({ groups: [], default: { provider: 1, model: 'm' } }) } })!;
    expect((await badDefault.catalog()).default).toBeNull();
  });

  it('falls back to llm.listProviders/listModels when modelController fails or is absent', async () => {
    const bridge = createDshLlmBridge({
      modelController: { catalog: async () => { throw new Error('catalog 不可用'); } },
      llm: {
        listProviders: async () => [
          { id: 'ark', name: '方舟' },
          { id: 'plain' },
          { id: '' }, { name: '无 id' },
        ],
        listModels: async (id: string) => {
          if (id === 'plain') return [{ id: 'a' }, { id: 'b', name: 'B' }, { id: '' }];
          return [{ id: 'deepseek', name: 'DeepSeek' }];
        },
      },
    })!;
    expect(await bridge.catalog()).toEqual({
      available: true,
      providers: [
        { id: 'ark', name: '方舟', models: [{ id: 'deepseek', name: 'DeepSeek' }] },
        { id: 'plain', name: 'plain', models: [{ id: 'a', name: 'a' }, { id: 'b', name: 'B' }] },
      ],
      default: null, failures: [],
    });

    const noListModels = createDshLlmBridge({ llm: { listProviders: async () => [{ id: 'p', name: 'P' }] } })!;
    expect((await noListModels.catalog()).providers).toEqual([{ id: 'p', name: 'P', models: [] }]);

    const nonArray = createDshLlmBridge({ llm: { listProviders: async () => 'nope', listModels: async () => 'nope' } })!;
    expect(await nonArray.catalog()).toEqual({ available: true, providers: [], default: null, failures: [] });
  });

  it('records per-provider and whole-catalog failures while keeping other providers', async () => {
    let call = 0;
    const bridge = createDshLlmBridge({ llm: {
      listProviders: async () => [
        { id: 'good', name: '可用供应商' },
        { id: 'bad', name: '故障供应商' },
        { id: 'throws-string' },
      ],
      listModels: async (id: string) => {
        call += 1;
        if (id === 'good') return [{ id: 'g1', name: 'G1' }];
        if (id === 'bad') throw new Error('模型列表超时');
        throw '字符串错误';
      },
    } })!;
    expect(await bridge.catalog()).toEqual({
      available: true,
      providers: [{ id: 'good', name: '可用供应商', models: [{ id: 'g1', name: 'G1' }] }],
      default: null,
      failures: [
        { id: 'bad', name: '故障供应商', message: '模型列表超时' },
        { id: 'throws-string', name: 'throws-string', message: '字符串错误' },
      ],
    });
    expect(call).toBe(3);

    const allFail = createDshLlmBridge({ llm: { listProviders: async () => { throw new Error('目录连接失败'); } } })!;
    expect(await allFail.catalog()).toEqual({
      available: true, providers: [], default: null,
      failures: [{ id: 'catalog', name: '模型目录', message: '目录连接失败' }],
    });
    const allFailString = createDshLlmBridge({ llm: { listProviders: async () => { throw '字符串目录错误'; } } })!;
    expect((await allFailString.catalog()).failures[0].message).toBe('字符串目录错误');
  });

  it('returns unavailable when no listing capability exists and reports controller failures otherwise', async () => {
    expect(await createDshLlmBridge({ llm: {} })!.catalog()).toEqual({ available: false, providers: [], default: null, failures: [] });
    expect(await createDshLlmBridge({ modelController: {} })!.catalog()).toEqual({ available: false, providers: [], default: null, failures: [] });
    const failedController = createDshLlmBridge({ modelController: { catalog: async () => { throw new Error('控制器失败'); } } })!;
    expect(await failedController.catalog()).toEqual({
      available: true, providers: [], default: null,
      failures: [{ id: 'catalog', name: '模型目录', message: '控制器失败' }],
    });
    const stringError = createDshLlmBridge({ modelController: { catalog: async () => { throw '字符串错误'; } } })!;
    expect((await stringError.catalog()).failures[0].message).toBe('字符串错误');
    const nonFn = createDshLlmBridge({ modelController: { catalog: 'not function' }, llm: {} })!;
    expect(await nonFn.catalog()).toEqual({ available: false, providers: [], default: null, failures: [] });
  });
});
