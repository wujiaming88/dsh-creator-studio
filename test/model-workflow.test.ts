import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine } from '../src/host/studio';
import { createDshLlmBridge, LlmCallError, type GenerateCall, type LlmBridge } from '../src/host/llm';
import { buildModelPrompt, generateWithModel } from '../src/host/model-generation';
import { createSeedData } from '../src/host/seed';
import type { Project, StudioData } from '../src/shared/types';

const tempDirs: string[] = [];
afterEach(async () => {
  while (tempDirs.length) await rm(tempDirs.pop()!, { recursive: true, force: true });
});

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-model-'));
  tempDirs.push(dir);
  return dir;
}

function fixedId() {
  let seq = 0;
  return (prefix: string) => `${prefix}_${++seq}`;
}

function seed() {
  return createSeedData('2026-03-01T00:00:00.000Z', fixedId());
}

function modelJson(channelIds: string[]) {
  return JSON.stringify({
    thesis: '模型给出的核心判断',
    body: '模型写出的母稿第一段。\n\n模型写出的母稿第二段。',
    sources: [{ title: '模型来源', note: '根据项目简报整理', url: 'https://example.com/source' }],
    variants: channelIds.map(channelId => ({
      channelId,
      title: channelId === 'xiaohongshu' ? '模型渠道标题' : '模型写出的深度标题',
      body: '这是一段模型渠道正文，包含判断、依据和行动建议。'.repeat(6),
      hashtags: ['模型', '#渠道', '#方法'],
    })),
  });
}

async function fakeBridge(text = modelJson(['xiaohongshu', 'bilibili'])) {
  const calls: GenerateCall[] = [];
  const bridge: LlmBridge = {
    catalog: vi.fn(async () => ({
      available: true,
      providers: [{ id: 'provider-a', name: 'Provider A', models: [{ id: 'model-a', name: 'Model A' }] }],
      default: { provider: 'provider-a', model: 'model-a' },
      failures: [],
    })),
    generate: vi.fn(async (call: GenerateCall) => {
      calls.push(call);
      return { text, usage: { inputTokens: 110, outputTokens: 240, totalTokens: 350 } };
    }),
  };
  return { bridge, calls };
}

async function createEngine(bridge: LlmBridge | null = null) {
  const dir = await tempDir();
  let tick = 0;
  const engine = new StudioEngine({
    ...(bridge ? { llm: bridge } : {}),
    rootDir: dir,
    now: () => Date.parse('2026-04-01T00:00:00.000Z') + tick++ * 1000,
    makeId: fixedId(),
  });
  return { engine, dir };
}

describe('DSH LLM bridge', () => {
  it('returns null without a streaming llm service', () => {
    expect(createDshLlmBridge({})).toBeNull();
    expect(createDshLlmBridge({ llm: {} })).toBeNull();
  });

  it('normalizes modelController catalog data', async () => {
    const bridge = createDshLlmBridge({
      llm: { stream: async function* () {} },
      modelController: {
        catalog: async () => ({
          default: { provider: 'p1', model: 'm1' },
          groups: [
            { id: 'p1', name: '服务一', models: [{ id: 'm1', name: '模型一' }, { id: '', name: '坏数据' }] },
            { id: '', name: '无效服务', models: [{ id: 'm2', name: '模型二' }] },
            { id: 'p2', models: [{ id: 'm3' }] },
          ],
          failures: [{ id: 'x', name: '失效服务', message: '无凭据' }],
        }),
      },
    })!;
    const catalog = await bridge.catalog();
    expect(catalog.available).toBe(true);
    expect(catalog.default).toEqual({ provider: 'p1', model: 'm1' });
    expect(catalog.providers).toEqual([
      { id: 'p1', name: '服务一', models: [{ id: 'm1', name: '模型一' }] },
      { id: 'p2', name: 'p2', models: [{ id: 'm3', name: 'm3' }] },
    ]);
    expect(catalog.failures).toEqual([{ id: 'x', name: '失效服务', message: '无凭据' }]);
  });

  it('falls back to provider and model listing when the catalog fails', async () => {
    const listModels = vi.fn(async (provider: string) => {
      if (provider === 'broken') throw new Error('模型列表不可读');
      return [{ id: 'm1', name: '模型一' }, { id: '' }];
    });
    const bridge = createDshLlmBridge({
      llm: {
        stream: async function* () {},
        listProviders: async () => [{ id: 'p1' }, { id: 'broken', name: '坏服务' }, { id: '' }],
        listModels,
      },
      modelController: { catalog: async () => { throw new Error('目录不可读'); } },
    })!;
    const catalog = await bridge.catalog();
    expect(catalog.available).toBe(true);
    expect(catalog.default).toBeNull();
    expect(catalog.providers).toEqual([{ id: 'p1', name: 'p1', models: [{ id: 'm1', name: '模型一' }] }]);
    expect(catalog.failures).toEqual([{ id: 'broken', name: '坏服务', message: '模型列表不可读' }]);

    const noProviders = createDshLlmBridge({ llm: { stream: async function* () {} } })!;
    expect(await noProviders.catalog()).toEqual({ available: false, providers: [], default: null, failures: [] });
  });

  it('reports catalog failures without a second listing API or from the provider list', async () => {
    const direct = createDshLlmBridge({
      llm: { stream: async function* () {} },
      modelController: { catalog: async () => { throw new Error('服务未就绪'); } },
    })!;
    expect(await direct.catalog()).toMatchObject({
      available: true,
      providers: [],
      failures: [{ id: 'catalog', name: '模型目录', message: '服务未就绪' }],
    });

    const thrown = createDshLlmBridge({
      llm: {
        stream: async function* () {},
        listProviders: async () => { throw new Error('列表失败'); },
      },
    })!;
    expect(await thrown.catalog()).toMatchObject({
      available: true,
      failures: [{ id: 'catalog', name: '模型目录', message: '列表失败' }],
    });
  });

  it('streams text and usage and forwards explicit options', async () => {
    const seen: any[] = [];
    const bridge = createDshLlmBridge({
      llm: {
        stream(options: any) {
          seen.push(options);
          return (async function* () {
            yield null;
            yield { type: 'text-delta', text: '第一段' };
            yield { type: 'text-delta', text: '第二段' };
            yield { type: 'usage', usage: { inputTokens: '4', outputTokens: 6, totalTokens: 10 } };
            yield { type: 'finish', reason: { kind: 'stop' } };
          })();
        },
      },
    })!;
    const result = await bridge.generate({ provider: 'p1', model: 'm1', system: '系统', user: '用户', temperature: 0.2, maxTokens: 99 });
    expect(result).toEqual({ text: '第一段第二段', usage: { inputTokens: 4, outputTokens: 6, totalTokens: 10 }, finishReason: 'stop' });
    expect(seen[0]).toMatchObject({
      provider: 'p1', model: 'm1', system: '系统', temperature: 0.2, maxTokens: 99,
      messages: [{ role: 'user', content: [{ type: 'text', text: '用户' }] }],
    });

    const defaultBridge = createDshLlmBridge({
      llm: {
        stream: () => (async function* () {
          yield { type: 'text-delta', text: 'ok' };
          yield { type: 'usage', usage: { inputTokens: 1, outputTokens: 2 } };
        })(),
      },
    })!;
    expect(await defaultBridge.generate({ provider: 'p', model: 'm', system: 's', user: 'u' })).toEqual({
      text: 'ok', usage: { inputTokens: 1, outputTokens: 2, totalTokens: 3 },
    });
  });

  it('maps empty responses, synchronous failures and stream finish failures to LlmCallError', async () => {
    const empty = createDshLlmBridge({ llm: { stream: () => (async function* () { yield { type: 'text-delta', text: '   ' }; })() } })!;
    await expect(empty.generate({ provider: 'p', model: 'm', system: 's', user: 'u' })).rejects.toMatchObject({
      name: 'LlmCallError', code: 'EMPTY_RESPONSE',
    });

    const sync = createDshLlmBridge({ llm: { stream: () => { throw new Error('没有网络'); } } })!;
    await expect(sync.generate({ provider: 'p', model: 'm', system: 's', user: 'u' })).rejects.toThrow('模型调用失败：没有网络');

    const failed = createDshLlmBridge({
      llm: {
        stream: () => (async function* () {
          yield { type: 'text-delta', text: '半截' };
          yield { type: 'finish', reason: { kind: 'error', failure: { code: 'RATE_LIMITED', message: '请求过多' } } };
        })(),
      },
    })!;
    await expect(failed.generate({ provider: 'p', model: 'm', system: 's', user: 'u' })).rejects.toMatchObject({
      code: 'RATE_LIMITED', message: '模型调用失败：请求过多',
    });

    const aborted = createDshLlmBridge({
      llm: {
        stream: () => (async function* () {
          yield { type: 'finish', reason: { kind: 'aborted' } };
        })(),
      },
    })!;
    await expect(aborted.generate({ provider: 'p', model: 'm', system: 's', user: 'u' })).rejects.toMatchObject({
      code: 'ABORTED', message: '模型调用失败：模型调用未完成。',
    });
    expect(new LlmCallError('x', 'CUSTOM').code).toBe('CUSTOM');
  });
});

describe('model prompt and output normalization', () => {
  it('feeds editorial steps, role instructions, stable skills, channel rules and existing master', () => {
    const data = seed();
    const workflow = structuredClone(data.workflows[0]);
    const research = workflow.steps.find(step => step.kind === 'research')!;
    research.instruction = 'STEP_INSTRUCTION_研究';
    const role = data.roles.find(item => item.skillIds.includes('skill-xhs-voice'))!;
    role.instructions = 'ROLE_INSTRUCTION_岗位';
    role.tagline = 'ROLE_TAGLINE';
    const bound = data.skills.find(skill => skill.id === 'skill-xhs-voice')!;
    const stable = bound.versions.find(version => version.version === bound.stableVersion)!.content;
    bound.draft = 'DRAFT_ONLY_DO_NOT_SEND';
    research.roleId = role.id;
    const prompt = buildModelPrompt({
      title: '标题', brief: '', angle: '', channelIds: ['xiaohongshu', 'unknown'],
      channels: data.channels, workflow, roles: data.roles, skills: data.skills,
      provider: 'p', model: 'm', modelLabel: 'M', existingMaster: { thesis: '旧判断', body: '旧正文' },
    });
    expect(prompt.user).toContain('STEP_INSTRUCTION_研究');
    expect(prompt.user).toContain('ROLE_INSTRUCTION_岗位');
    expect(prompt.user).toContain('ROLE_TAGLINE');
    expect(prompt.user).toContain('小红书语感');
    expect(prompt.user).toContain(stable.slice(0, 40));
    expect(prompt.user).not.toContain('DRAFT_ONLY_DO_NOT_SEND');
    expect(prompt.user).toContain('已有母稿');
    expect(prompt.user).toContain('旧判断');
    expect(prompt.user).toContain('旧正文');
    expect(prompt.user).toContain('unknown');
    expect(prompt.user).toContain('（未填写，围绕标题写一版可继续编辑的初稿）');
    expect(prompt.system).toContain('只返回一个 JSON 对象');
  });

  it('uses safe defaults for an unbound workflow and an empty brief', () => {
    const data = seed();
    const workflow = structuredClone(data.workflows[0]);
    workflow.steps = workflow.steps.map(step => ({ ...step, roleId: 'ghost-role', instruction: '' }));
    const prompt = buildModelPrompt({
      title: '标题', brief: '简短说明', angle: '角度', channelIds: ['xiaohongshu'],
      channels: data.channels.map(channel => ({ ...channel, ruleLines: [] })), workflow,
      roles: [], skills: [], provider: 'p', model: 'm', modelLabel: 'M',
    });
    expect(prompt.user).toContain('未指定岗位');
    expect(prompt.user).toContain('简短说明');
    expect(prompt.user).not.toContain('已有母稿');
    const emptyWorkflow = { ...workflow, steps: workflow.steps.filter(step => step.kind === 'confirm') };
    const empty = buildModelPrompt({
      title: '标题', brief: '', angle: '', channelIds: ['xiaohongshu'], channels: data.channels,
      workflow: emptyWorkflow, roles: [], skills: [], provider: 'p', model: 'm', modelLabel: 'M',
    });
    expect(empty.user).toContain('没有额外指令');
  });

  async function generateParsed(raw: string, overrides: Record<string, unknown> = {}) {
    const data = seed();
    const bridge = { generate: async () => ({ text: raw, usage: { inputTokens: 8, outputTokens: 16 } }), catalog: async () => ({ available: false, providers: [], default: null, failures: [] }) };
    return generateWithModel({
      title: '测试选题', brief: '一段来自项目简报的依据。', angle: '', channelIds: ['xiaohongshu'],
      channels: data.channels, workflow: data.workflows[0], roles: data.roles, skills: data.skills,
      provider: 'p', model: 'm', modelLabel: 'M', bridge, now: '2026-04-01T00:00:00.000Z',
      makeId: fixedId(), ...overrides,
    });
  }

  it('parses fenced JSON and normalizes sources, hashtags and usage', async () => {
    const raw = [
      '```json',
      JSON.stringify({
        thesis: ' 一个判断 ', body: ' 正文第一段\n\n正文第二段 ',
        sources: [
          { title: 'A', note: 'B', url: 'https://a.example' }, { title: '无说明' },
          { title: 'C' }, { title: 'D' }, { title: 'E' }, { title: 'F' }, 'bad', null,
        ],
        variants: [{ channelId: 'xiaohongshu', title: '标题', body: '正文', hashtags: ['话题', '#现成', '', 1] }],
      }),
      '```',
    ].join('\n');
    const result = await generateParsed(raw);
    expect(result.master.thesis).toBe('一个判断');
    expect(result.master.body).toBe('正文第一段\n\n正文第二段');
    expect(result.master.sources).toHaveLength(5);
    expect(result.master.sources[0]).toMatchObject({ title: 'A', note: 'B', url: 'https://a.example' });
    expect(result.master.sources[1].note).toBe('一段来自项目简报的依据');
    expect(result.master.sources.every(source => source.title && source.note)).toBe(true);
    expect(result.variants).toHaveLength(1);
    expect(result.variants[0].hashtags).toEqual(['#话题', '#现成']);
    expect(result.usage).toEqual({ inputTokens: 8, outputTokens: 16 });
  });

  it('accepts JSON surrounded by prose and falls back to a brief source card', async () => {
    const raw = `说明文字\n${JSON.stringify({
      thesis: '判断', body: '正文', variants: [{ channelId: 'xiaohongshu', title: '标题', body: '正文' }],
    })}\n尾注`;
    const result = await generateParsed(raw);
    expect(result.master.sources).toHaveLength(1);
    expect(result.master.sources[0]).toMatchObject({ title: '项目简报', note: '一段来自项目简报的依据' });
    const fallback = await generateParsed(JSON.stringify({
      thesis: '判断', body: '正文', variants: [{ channelId: 'xiaohongshu', title: '标题', body: '正文' }],
    }), { brief: '' });
    expect(fallback.master.sources[0].note).toBe('由创作者提供的选题背景。');
  });

  it('rejects invalid JSON, missing core fields and incomplete channel variants', async () => {
    await expect(generateParsed('not json')).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
    await expect(generateParsed('{broken')).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
    await expect(generateParsed(JSON.stringify({ body: '正文', variants: [] }))).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
    await expect(generateParsed(JSON.stringify({ thesis: '判断', variants: [] }))).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
    await expect(generateParsed(JSON.stringify({ thesis: '判断', body: '正文', variants: [] }))).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
    await expect(generateParsed(JSON.stringify({
      thesis: '判断', body: '正文', variants: [{ channelId: 'xiaohongshu', title: '', body: '正文' }],
    }))).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
    await expect(generateParsed(JSON.stringify({
      thesis: '判断', body: '正文', variants: [{ channelId: 'xiaohongshu', title: '标题', body: '' }],
    }))).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
    await expect(generateParsed('[]')).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
  });
});

describe('StudioEngine model workflow', () => {
  it('saves editable workflows and validates every structural invariant', async () => {
    const { engine } = await createEngine();
    const before = await engine.snapshot();
    const workflow = structuredClone(before.workflows[1]);
    workflow.name = '改名后的深度流程';
    workflow.steps[0].title = '新的拆题标题';
    workflow.steps[0].instruction = '新的步骤要求';
    workflow.steps[0].roleId = before.roles[0].id;
    const saved = await engine.dispatch({
      type: 'workflow.save',
      payload: { workflowId: workflow.id, name: workflow.name, description: '新说明', steps: workflow.steps },
    });
    expect(saved.result).toEqual({ workflowId: workflow.id, revision: before.workflows[1].revision + 1 });
    const next = saved.snapshot.workflows.find(item => item.id === workflow.id)!;
    expect(next.name).toBe('改名后的深度流程');
    expect(next.steps[0].title).toBe('新的拆题标题');
    expect(saved.snapshot.activities[0]).toMatchObject({ kind: 'workflow' });

    const missing = workflow.steps.slice(0, 5);
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: missing } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: [...missing, missing[0]] } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: [...missing, { ...missing[0], kind: 'bad' }] } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: 'bad' } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: [...missing, { ...missing[0], title: '' }] } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: [...missing, { ...missing[0], roleId: 'ghost' }] } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: 'ghost', steps: workflow.steps } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'project.create', payload: { title: 'x', channelIds: ['xiaohongshu'], workflowId: 'ghost' } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('configures models, validates media profiles and requires DSH for all text generation', async () => {
    const catalog = { available: true, providers: [], default: null, failures: [] };
    const bridge: LlmBridge = { catalog: vi.fn(async () => catalog), generate: vi.fn(async () => ({ text: '{}' })) };
    const { engine } = await createEngine(bridge);
    expect(await engine.dispatch({ type: 'model.catalog' })).toMatchObject({ result: catalog });
    expect(bridge.catalog).toHaveBeenCalledTimes(1);
    const early = await engine.dispatch({ type: 'project.create', payload: { title: '尚未选模型', brief: '', channelIds: ['xiaohongshu'] } });
    await expect(engine.dispatch({ type: 'project.generate', payload: { projectId: (early.result as any).projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_NOT_CONFIGURED' });
    await expect(engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId: 'project-book-series', channelId: 'xiaohongshu' } }))
      .rejects.toMatchObject({ code: 'MODEL_NOT_CONFIGURED' });
    await expect(engine.dispatch({ type: 'model.text.save', payload: { provider: '', model: 'm' } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const saved = await engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } });
    expect(saved.snapshot.settings).toEqual({ generationEngine: 'dsh', textModel: { provider: 'p', model: 'm', label: 'm' } });
    expect(saved.snapshot.activities[0]).toMatchObject({ kind: 'model' });
    await expect(engine.dispatch({ type: 'settings.save', payload: { generationEngine: 'local' } }))
      .rejects.toMatchObject({ code: 'UNKNOWN_ACTION' });

    const created = await engine.dispatch({ type: 'model.save', payload: { name: '封面模型', provider: '图片服务', capability: 'image', model: 'img-1' } });
    let project = created.snapshot.models.find(model => model.name === '封面模型')!;
    expect(project).toMatchObject({ status: 'preview', capability: 'image', model: 'img-1', revision: 1 });
    await expect(engine.dispatch({ type: 'model.save', payload: { name: '', provider: 'x' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'model.save', payload: { name: '文本', provider: 'x', capability: 'text' } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'model.save', payload: { id: 'ghost', name: 'x', provider: 'y' } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
    const updated = await engine.dispatch({
      type: 'model.save',
      payload: { id: project.id, endpoint: 'https://api.example.com', note: '自定义备注' },
    });
    project = updated.snapshot.models.find(model => model.id === project.id)!;
    expect(project).toMatchObject({ endpoint: 'https://api.example.com', note: '自定义备注', revision: 2 });
    const blank = await engine.dispatch({ type: 'model.save', payload: { name: '空模型', provider: '服务' } });
    expect(blank.snapshot.models.find(model => model.name === '空模型')).toMatchObject({ status: 'not_configured', capability: 'image' });

    const noBridge = await createEngine();
    expect((await noBridge.engine.dispatch({ type: 'model.catalog' })).result).toEqual({ available: false, providers: [], default: null, failures: [] });
    const noBridgeProject = await noBridge.engine.dispatch({ type: 'project.create', payload: { title: '没有模型桥', brief: '', channelIds: ['xiaohongshu'] } });
    await expect(noBridge.engine.dispatch({ type: 'project.generate', payload: { projectId: (noBridgeProject.result as any).projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_NOT_CONFIGURED' });
    await noBridge.engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm', label: '显示名' } });
    expect((await noBridge.engine.snapshot()).settings).toEqual({ generationEngine: 'dsh', textModel: { provider: 'p', model: 'm', label: '显示名' } });
    await expect(noBridge.engine.dispatch({ type: 'project.generate', payload: { projectId: (noBridgeProject.result as any).projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    await expect(noBridge.engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId: 'project-book-series', channelId: 'xiaohongshu' } }))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
  });

  it('generates a complete model draft, stores provenance and exports workflow and generation metadata', async () => {
    const { bridge, calls } = await fakeBridge();
    const { engine } = await createEngine(bridge);
    const before = await engine.snapshot();
    const workflow = structuredClone(before.workflows[1]);
    workflow.steps[0].instruction = 'PROMPT_CUSTOM_STEP';
    await engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: workflow.steps } });
    await engine.dispatch({ type: 'model.text.save', payload: { provider: 'provider-a', model: 'model-a', label: 'Model A' } });
    const created = await engine.dispatch({
      type: 'project.create',
      payload: { title: '模型项目', brief: '一份模型测试简报', angle: '一个判断', channelIds: ['xiaohongshu', 'bilibili'], workflowId: workflow.id },
    });
    const projectId = (created.result as any).projectId as string;
    const generated = await engine.dispatch({ type: 'project.generate', payload: { projectId } });
    expect(generated.result).toMatchObject({ projectId, engine: 'dsh', workflowId: workflow.id });
    const project = generated.snapshot.projects.find(item => item.id === projectId)!;
    expect(project.master.thesis).toBe('模型给出的核心判断');
    expect(project.variants).toHaveLength(2);
    expect(project.variants.every(variant => variant.stale === false)).toBe(true);
    expect(project.generation).toMatchObject({
      engine: 'dsh', provider: 'provider-a', model: 'model-a', modelLabel: 'Model A',
      workflowId: workflow.id, workflowName: workflow.name, usage: { inputTokens: 110, outputTokens: 240, totalTokens: 350 },
      workflowRevision: workflow.revision + 1,
    });
    expect(project.workflowSnapshot?.steps[0].instruction).toBe('PROMPT_CUSTOM_STEP');
    expect(project.status).toBe('in_review');
    expect(project.runId).toBeTruthy();
    const run = generated.snapshot.runs.find(item => item.id === project.runId)!;
    expect(run).toMatchObject({ engine: 'dsh', modelLabel: 'Model A', workflowName: workflow.name, workflowId: workflow.id });
    expect(calls[0].system).toContain('只返回一个 JSON 对象');
    expect(calls[0].user).toContain('PROMPT_CUSTOM_STEP');
    expect(generated.snapshot.activities[0]).toMatchObject({ kind: 'review' });
    expect(generated.snapshot.activities[0].text).toContain('Model A');

    await engine.dispatch({ type: 'project.approve', payload: { projectId } });
    const exported = await engine.dispatch({ type: 'project.export', payload: { projectId } });
    const exportId = (exported.result as any).exportId as string;
    const bundle = await engine.readExport(exportId);
    expect(JSON.parse(bundle.text)).toMatchObject({
      generator: 'dsh-llm',
      workflow: { id: workflow.id, revision: workflow.revision + 1 },
      generation: { engine: 'dsh', model: 'model-a' },
    });
  });

  it('does not silently fall back when the model fails or is missing', async () => {
    const invalid = await fakeBridge('not json');
    const { engine } = await createEngine(invalid.bridge);
    await engine.dispatch({ type: 'model.text.save', payload: { provider: 'provider-a', model: 'model-a' } });
    const created = await engine.dispatch({
      type: 'project.create',
      payload: { title: '失败项目', brief: '简报', channelIds: ['xiaohongshu'] },
    });
    const projectId = (created.result as any).projectId as string;
    await expect(engine.dispatch({ type: 'project.generate', payload: { projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
    const after = await engine.snapshot();
    const project = after.projects.find(item => item.id === projectId)!;
    expect(project.master.body).toBe('');
    expect(project.variants).toEqual([]);
    expect(after.runs).toHaveLength(created.snapshot.runs.length);
    expect(after.activities[0].text).toContain('新建选题');

    const getLlm = await fakeBridge();
    const directError = await createEngine();
    await directError.engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } });
    const errorProject = await directError.engine.dispatch({
      type: 'project.create', payload: { title: '无桥', brief: '', channelIds: ['xiaohongshu'] },
    });
    await expect(directError.engine.dispatch({ type: 'project.generate', payload: { projectId: (errorProject.result as any).projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });

    const broken = await createEngine({ ...getLlm.bridge, generate: vi.fn(async () => { throw new Error('未知上游错误'); }) });
    await broken.engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } });
    const brokenProject = await broken.engine.dispatch({
      type: 'project.create', payload: { title: '错误', brief: '', channelIds: ['xiaohongshu'] },
    });
    await expect(broken.engine.dispatch({ type: 'project.generate', payload: { projectId: (brokenProject.result as any).projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_ERROR' });
  });

  it('marks variants stale after master edits and regenerates one channel at a time', async () => {
    const { bridge, calls } = await fakeBridge();
    const { engine } = await createEngine(bridge);
    await engine.dispatch({ type: 'model.text.save', payload: { provider: 'provider-a', model: 'model-a' } });
    const created = await engine.dispatch({
      type: 'project.create', payload: { title: '双渠道', brief: '简报', channelIds: ['xiaohongshu', 'bilibili'] },
    });
    const projectId = (created.result as any).projectId as string;
    await engine.dispatch({ type: 'project.generate', payload: { projectId } });
    const edited = await engine.dispatch({
      type: 'project.updateMaster', payload: { projectId, thesis: '新判断', body: '新母稿正文。' },
    });
    let project = edited.snapshot.projects.find(item => item.id === projectId)!;
    expect(project.variants.every(variant => variant.stale)).toBe(true);
    expect(project.review?.issues.filter(issue => issue.code === 'stale_variant')).toHaveLength(2);
    expect(project.status).toBe('needs_changes');
    const masterBefore = project.master;
    const originalVariantId = project.variants.find(variant => variant.channelId === 'xiaohongshu')!.id;

    await expect(engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId, channelId: 'x' } }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId, channelId: 'ghost' } }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });

    const first = await engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId, channelId: 'xiaohongshu' } });
    project = first.snapshot.projects.find(item => item.id === projectId)!;
    expect(first.result).toMatchObject({ remainingStale: 1, channelId: 'xiaohongshu' });
    expect(project.variants.find(variant => variant.channelId === 'xiaohongshu')!.id).not.toBe(originalVariantId);
    expect(project.variants.find(variant => variant.channelId === 'xiaohongshu')!.stale).toBe(false);
    expect(project.variants.find(variant => variant.channelId === 'bilibili')!.stale).toBe(true);
    expect(project.status).toBe('needs_changes');
    expect(calls[1].user).toContain('已有母稿');
    expect(calls[1].user).toContain('新判断');
    expect(project.master).toEqual(masterBefore);

    const second = await engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId, channelId: 'bilibili' } });
    project = second.snapshot.projects.find(item => item.id === projectId)!;
    expect(second.result).toMatchObject({ remainingStale: 0 });
    expect(project.status).toBe('in_review');
    expect(project.review?.issues.some(issue => issue.code === 'stale_variant')).toBe(false);

    await expect(engine.dispatch({ type: 'settings.save', payload: { generationEngine: 'local' } }))
      .rejects.toMatchObject({ code: 'UNKNOWN_ACTION' });
    expect(project.generation).toMatchObject({ engine: 'dsh', provider: 'provider-a', model: 'model-a' });
  });

  it('upgrades and persists a v1 workspace without changing its content', async () => {
    const dir = await tempDir();
    const legacy = seed() as any;
    legacy.version = 1;
    delete legacy.workflows;
    delete legacy.settings;
    for (const project of legacy.projects as Project[]) {
      delete project.workflowId;
      delete project.workflowSnapshot;
      delete project.generation;
      delete project.masterRevision;
    }
    for (const model of legacy.models as any[]) {
      delete model.revision;
      delete model.updatedAt;
      delete model.endpoint;
    }
    const before = JSON.stringify(legacy.projects);
    await writeFile(path.join(dir, 'studio.json'), JSON.stringify(legacy), 'utf8');
    const engine = new StudioEngine({ rootDir: dir, now: () => Date.parse('2026-05-01T00:00:00.000Z') });
    const snapshot = await engine.snapshot();
    expect(snapshot.version).toBe(3);
    expect(snapshot.workflows).toHaveLength(3);
    expect(snapshot.settings).toEqual({ generationEngine: 'dsh', textModel: null });
    expect(snapshot.models.some(model => model.capability === 'text')).toBe(false);
    expect(snapshot.projects.every(project => project.workflowId === snapshot.workflows[0].id)).toBe(true);
    expect(snapshot.models.every(model => model.revision === 1 && model.updatedAt)).toBe(true);
    expect(JSON.stringify(snapshot.projects.map(({ workflowId, ...rest }) => rest))).toBe(before);
    expect(snapshot.projects[0].master).toEqual(legacy.projects[0].master);
    expect(snapshot.projects[0].approval).toEqual(legacy.projects[0].approval);
    const stored = JSON.parse(await readFile(path.join(dir, 'studio.json'), 'utf8'));
    expect(stored.version).toBe(3);
    expect(stored.workflows).toHaveLength(3);
  });
  it('normalizes a legacy local setting to DSH and removes the retired local template profile', async () => {
    const dir = await tempDir();
    const legacy: any = seed();
    legacy.settings = { generationEngine: 'local', textModel: { provider: 'p', model: 'm', label: 'M' } };
    legacy.projects[0].generation.engine = 'local';
    legacy.models.push({
      id: 'model-local-text', name: 'Studio 本地模板', provider: '本机 · 离线', capability: 'text', status: 'ready',
      description: '旧本地模板', note: '旧', revision: 2, updatedAt: '2025-01-01T00:00:00.000Z',
    });
    await writeFile(path.join(dir, 'studio.json'), JSON.stringify(legacy), 'utf8');
    const engine = new StudioEngine({ rootDir: dir, now: () => Date.parse('2026-06-01T00:00:00.000Z') });
    const snapshot = await engine.snapshot();
    expect(snapshot.settings).toEqual({ generationEngine: 'dsh', textModel: { provider: 'p', model: 'm', label: 'M' } });
    expect(snapshot.models.some(model => model.id === 'model-local-text' || model.capability === 'text')).toBe(false);
    expect(snapshot.models).toHaveLength(4);
    expect(snapshot.projects[0].generation?.engine).toBe('legacy');
    expect(snapshot.projects[1].generation?.engine).toBe('legacy');
    const stored = JSON.parse(await readFile(path.join(dir, 'studio.json'), 'utf8'));
    expect(stored.settings.generationEngine).toBe('dsh');
    expect(stored.models.some((model: any) => model.capability === 'text')).toBe(false);
    expect(snapshot.projects.map(project => project.title)).toEqual(legacy.projects.map((project: Project) => project.title));
  });

});
