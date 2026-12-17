import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine } from '../src/host/studio';
import { createDshLlmBridge, errorMessage, LlmCallError, type LlmBridge } from '../src/host/llm';
import { generateWithModel, parseJsonObject, stableSkillContent, type ModelGenerationInput } from '../src/host/model-generation';
import { AgentSessionError, type AgentSessionBridge, type AgentSessionCall } from '../src/host/agent-session';
import { createSeedData } from '../src/host/seed';
import { configureTestModel, deterministicAgentSessions, deterministicLlm } from './deterministic-model';
import type { Workflow } from '../src/shared/types';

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

function modelMaster(extra: Record<string, unknown> = {}): string {
  return [
    '```json',
    JSON.stringify({
      thesis: '模型给出的核心判断',
      body: '模型写出的母稿第一段。\n\n模型写出的母稿第二段。',
      sources: [{ title: '模型来源', note: '根据项目简报整理', url: 'https://example.com/source' }],
      ...extra,
    }),
    '```',
  ].join('\n');
}

function modelAdapt(channelIds: string[]): string {
  return JSON.stringify({
    variants: channelIds.map(channelId => ({
      channelId,
      title: channelId === 'xiaohongshu' ? '模型渠道标题' : '模型写出的深度标题',
      body: '这是一段模型渠道正文，包含判断、依据和行动建议。'.repeat(6),
      hashtags: ['模型', '#渠道', '#方法'],
    })),
  });
}

function adaptChannelIds(user: string): string[] {
  return (/^本次需要改写的 channelId：(.*)$/m.exec(user)?.[1] ?? '')
    .split('、').map(id => id.trim()).filter(Boolean);
}

function makeInput(sessions: AgentSessionBridge, overrides: Partial<ModelGenerationInput> = {}): ModelGenerationInput {
  const data = seed();
  return {
    title: '模型项目',
    brief: '一份模型测试简报',
    angle: '一个判断',
    channelIds: ['xiaohongshu', 'bilibili'],
    channels: data.channels,
    workflow: data.workflows[0],
    roles: data.roles,
    skills: data.skills,
    provider: 'provider-a',
    model: 'model-a',
    modelLabel: 'Model A',
    bridge: sessions,
    now: '2026-04-01T00:00:00.000Z',
    makeId: fixedId(),
    ...overrides,
  };
}

function fakeSessions(overrides: {
  research?: string;
  master?: string;
  adapt?: (call: AgentSessionCall) => string;
  fail?: { task: AgentSessionCall['task']; error: Error };
} = {}) {
  const calls: AgentSessionCall[] = [];
  const bridge: AgentSessionBridge = {
    run: vi.fn(async (call: AgentSessionCall) => {
      calls.push(call);
      if (overrides.fail && overrides.fail.task === call.task) throw overrides.fail.error;
      let text: string;
      if (call.task === 'research') text = overrides.research ?? '研究记录：先核实事实，再列出三个待确认项。';
      else if (call.task === 'master') text = overrides.master ?? modelMaster();
      else if (call.task === 'adapt') text = overrides.adapt ? overrides.adapt(call) : modelAdapt(adaptChannelIds(call.user));
      else throw new Error(`unexpected task ${String(call.task)}`);
      return {
        sessionId: `session-${calls.length}`,
        text,
        usage: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
        agentPreset: call.agentPreset ?? 'default',
        durationMs: 25,
      };
    }),
  };
  return { bridge, calls };
}

async function createEngine(sessions: AgentSessionBridge | null = null, llm: LlmBridge | null = deterministicLlm()) {
  const dir = await tempDir();
  let tick = 0;
  const engine = new StudioEngine({
    rootDir: dir,
    ...(llm ? { llm } : {}),
    ...(sessions ? { agentSessions: sessions } : {}),
    now: () => Date.parse('2026-04-01T00:00:00.000Z') + tick++ * 1000,
    makeId: fixedId(),
  });
  return { engine, dir };
}

describe('DSH model catalog bridge', () => {
  it('returns null without llm or modelController', () => {
    expect(createDshLlmBridge({})).toBeNull();
  });

  it('normalizes modelController catalog data', async () => {
    const raw = {
      groups: [{ id: 'p1', name: 'Provider', models: [{ id: 'm1', name: 'Model 1' }, { id: '' }] }, { id: '' }],
      default: { provider: 'p1', model: 'm1' },
      failures: [{ id: 'p2', name: 'Bad', message: 'no auth' }],
    };
    const bridge = createDshLlmBridge({ modelController: { catalog: async () => raw } })!;
    expect(await bridge.catalog()).toEqual({
      available: true,
      providers: [{ id: 'p1', name: 'Provider', models: [{ id: 'm1', name: 'Model 1' }] }],
      default: { provider: 'p1', model: 'm1' },
      failures: [{ id: 'p2', name: 'Bad', message: 'no auth' }],
    });
  });

  it('falls back to provider and model listing when the catalog fails', async () => {
    const llm = {
      listProviders: vi.fn(async () => [{ id: 'p1', name: 'Provider' }, { id: 'p2', name: 'No models' }]),
      listModels: vi.fn(async (id: string) => {
        if (id === 'p1') return [{ id: 'm1', name: 'Model 1' }];
        throw new Error('model listing failed');
      }),
    };
    const bridge = createDshLlmBridge({ llm, modelController: { catalog: async () => { throw new Error('catalog failed'); } } })!;
    const catalog = await bridge.catalog();
    expect(catalog.available).toBe(true);
    expect(catalog.providers).toEqual([{ id: 'p1', name: 'Provider', models: [{ id: 'm1', name: 'Model 1' }] }]);
    expect(catalog.default).toBeNull();
    expect(catalog.failures).toEqual([{ id: 'p2', name: 'No models', message: 'model listing failed' }]);
  });

  it('reports catalog failures without a second listing API or from the provider list', async () => {
    const catalogError = createDshLlmBridge({ modelController: { catalog: async () => { throw new Error('boom'); } } })!;
    const first = await catalogError.catalog();
    expect(first.available).toBe(true);
    expect(first.failures[0]).toMatchObject({ id: 'catalog', message: 'boom' });

    const providerError = createDshLlmBridge({ llm: { listProviders: async () => { throw new Error('providers failed'); } } })!;
    expect((await providerError.catalog()).failures[0]).toMatchObject({ id: 'catalog', message: 'providers failed' });
    const noCatalog = createDshLlmBridge({ llm: {} })!;
    expect(await noCatalog.catalog()).toEqual({ available: false, providers: [], default: null, failures: [] });
  });

  it('normalizes empty catalogs, missing names, invalid defaults and malformed model rows', async () => {
    expect(errorMessage('字符串错误')).toBe('字符串错误');
    const sparse = createDshLlmBridge({ modelController: { catalog: async () => ({
      groups: [{ id: 'p', models: [{ id: 'm' }, { name: '无 ID' }] }, { id: '' }],
      default: { provider: 'p' },
      failures: [{}],
    }) } })!;
    expect(await sparse.catalog()).toEqual({
      available: true,
      providers: [{ id: 'p', name: 'p', models: [{ id: 'm', name: 'm' }] }],
      default: null,
      failures: [{ id: '', name: '模型服务', message: '目录读取失败。' }],
    });
    const empty = createDshLlmBridge({ modelController: { catalog: async () => ({}) } })!;
    expect(await empty.catalog()).toEqual({ available: true, providers: [], default: null, failures: [] });

    const withoutListModels = createDshLlmBridge({ llm: {
      listProviders: async () => [null, { id: 'p' }],
    } })!;
    expect((await withoutListModels.catalog()).providers).toEqual([{ id: 'p', name: 'p', models: [] }]);
    const malformedModels = createDshLlmBridge({ llm: {
      listProviders: async () => [{ id: 'p', name: 'P' }],
      listModels: async () => [{ id: 'm' }, { name: '无 ID' }],
    } })!;
    expect((await malformedModels.catalog()).providers).toEqual([{ id: 'p', name: 'P', models: [{ id: 'm', name: 'm' }] }]);
  });
});

describe('step-level DSH Agent Session generation', () => {
  it('runs research → master → adapt with each role preset, role/Skill context and channel context', async () => {
    const { bridge, calls } = fakeSessions({
      research: 'RESEARCH_NOTES_CUSTOM',
      master: modelMaster({ sources: [] }),
    });
    const base = seed();
    const roles = structuredClone(base.roles);
    const researcher = roles.find(role => role.id === 'role-researcher')!;
    researcher.execution.agentId = 'researcher';
    const editor = roles.find(role => role.id === 'role-editor')!;
    editor.execution.agentId = 'editor-preset';
    const writer = roles.find(role => role.id === 'role-writer')!;
    writer.execution.agentId = 'writer-preset';
    const workflow = base.workflows[0];
    workflow.steps.find(step => step.kind === 'research')!.instruction = '研究步骤自定义要求';
    const xhs = base.skills.find(skill => skill.id === 'skill-xhs-voice')!;
    const stable = stableSkillContent(xhs);

    const output = await generateWithModel(makeInput(bridge, { roles, workflow }));
    expect(calls.map(call => call.task)).toEqual(['research', 'master', 'adapt']);
    expect(calls.map(call => call.agentPreset)).toEqual(['researcher', 'editor-preset', 'writer-preset']);
    expect(calls.every(call => call.provider === 'provider-a' && call.model === 'model-a')).toBe(true);
    expect(calls[0].system).toContain('研究步骤自定义要求');
    expect(calls[0].system).toContain(researcher.instructions);
    expect(calls[0].user).toContain('选题标题：模型项目');
    expect(calls[1].user).toContain('RESEARCH_NOTES_CUSTOM');
    expect(calls[1].system).toContain(editor.instructions);
    expect(calls[2].system).toContain(writer.instructions);
    expect(calls[2].system).toContain(stable);
    expect(calls[2].system).not.toContain(xhs.draft);
    for (const channel of base.channels.filter(item => ['xiaohongshu', 'bilibili'].includes(item.id))) {
      expect(calls[2].system).toContain(channel.context);
    }
    expect(calls[2].system).not.toMatch(/标题最多|正文\s*\d+\s*[–-]\s*\d+|至少\s*\d+\s*个话题标签/);
    expect(calls[2].user).toContain('模型给出的核心判断');
    expect(calls[2].user).toContain('模型写出的母稿第一段。');

    expect(output.master.thesis).toBe('模型给出的核心判断');
    expect(output.master.sources).toHaveLength(1);
    expect(output.master.sources[0].title).toBe('项目简报');
    expect(output.variants).toHaveLength(2);
    expect(output.variants[0]).toMatchObject({ channelId: 'xiaohongshu', title: '模型渠道标题', stale: false });
    expect(output.variants[0].hashtags).toEqual(['#模型', '#渠道', '#方法']);
    expect(output.usage).toEqual({ inputTokens: 300, outputTokens: 150, totalTokens: 450 });
    expect(output.sessions).toHaveLength(3);
    expect(output.sessions.map(session => session.kind)).toEqual(['research', 'master', 'adapt']);
    expect(output.sessions[0]).toMatchObject({ roleId: 'role-researcher', roleName: '调研编辑', sessionId: 'session-1', agentPreset: 'researcher', durationMs: 25 });
    expect(output.sessions[2]).toMatchObject({ roleId: 'role-writer', agentPreset: 'writer-preset' });
  });

  it('keeps a supplied master and runs only adapt, returning usage and session for that step', async () => {
    const { bridge, calls } = fakeSessions({ adapt: () => `前言\n${modelAdapt(['x'])}\n后记` });
    const output = await generateWithModel(makeInput(bridge, {
      channelIds: ['x'],
      existingMaster: { thesis: '已有判断', body: '已有母稿正文。' },
    }));
    expect(calls.map(call => call.task)).toEqual(['adapt']);
    expect(calls[0].system).toContain(seed().channels.find(channel => channel.id === 'x')!.context);
    expect(calls[0].user).toContain('已有判断');
    expect(calls[0].user).toContain('已有母稿正文。');
    expect(output.master).toMatchObject({ thesis: '已有判断', body: '已有母稿正文。', sources: [] });
    expect(output.variants).toHaveLength(1);
    expect(output.variants[0].channelId).toBe('x');
    expect(output.usage).toEqual({ inputTokens: 100, outputTokens: 50, totalTokens: 150 });
    expect(output.sessions.map(session => session.kind)).toEqual(['adapt']);
  });

  it('includes the workflow description, empty-brief fallbacks and a clipped research record', async () => {
    const longNotes = '研'.repeat(7000);
    const { bridge, calls } = fakeSessions({ research: longNotes });
    const data = seed();
    data.workflows[0].description = '工作流描述文字';
    await generateWithModel(makeInput(bridge, { brief: '', angle: '', workflow: data.workflows[0] }));
    expect(calls[0].user).toContain('（未填写');
    expect(calls[0].user).toContain('工作流描述文字');
    expect(calls[0].user).toContain('（未指定');
    expect(calls[1].user).not.toContain('研'.repeat(6001));
  });

  it('normalizes fenced JSON, invalid sources, missing hashtags and no-usage results', async () => {
    const { bridge } = fakeSessions({
      master: `前缀\n${JSON.stringify({ thesis: '判断', body: '正文', sources: [{ title: '标题', note: '说明' }] })}\n后缀`,
      adapt: () => JSON.stringify({ variants: [{ channelId: 'xiaohongshu', title: '标题', body: '正文', hashtags: [] }] }),
    });
    const output = await generateWithModel(makeInput(bridge, {
      channelIds: ['xiaohongshu'],
      roles: seed().roles,
    }));
    expect(output.master.sources[0]).toMatchObject({ title: '标题', note: '说明' });
    expect(output.variants[0].hashtags).toEqual([]);
    expect(parseJsonObject('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it('handles array text blocks, sparse source rows, unknown channels and skipped empty hashtags', async () => {
    const { bridge, calls } = fakeSessions({
      master: JSON.stringify({
        thesis: ['判断一', '判断二'],
        body: ['正文一', '正文二'],
        sources: [
          { title: ['来源标题'], summary: '来源摘要', url: '' },
          { title: '', note: '', url: 'https://example.com/source' },
          'not-an-object',
          null,
        ],
      }),
      adapt: () => JSON.stringify({ variants: [
        { channelId: 'xiaohongshu', title: ['标题 A', '标题 B'], body: ['正文 A', '正文 B'], hashtags: [123, '标签', ''] },
        { channelId: 'ghost', title: '未知渠道标题', body: '未知渠道正文', hashtags: [] },
        { channelId: '', title: '缺少 channelId', body: '应被忽略', hashtags: [] },
        'not-an-object',
      ] }),
    });
    const output = await generateWithModel(makeInput(bridge, { channelIds: ['xiaohongshu', 'ghost'] }));
    expect(output.master.thesis).toBe('判断一\n\n判断二');
    expect(output.master.body).toBe('正文一\n\n正文二');
    expect(output.master.sources[0]).toMatchObject({ title: '来源标题', note: '来源摘要' });
    expect(output.master.sources[0]).not.toHaveProperty('url');
    expect(output.master.sources[1]).toMatchObject({ title: '项目简报', url: 'https://example.com/source' });
    expect(output.master.sources).toHaveLength(4);
    expect(output.variants[0]).toMatchObject({ channelId: 'xiaohongshu', title: '标题 A\n\n标题 B', body: '正文 A\n\n正文 B', hashtags: ['#标签'] });
    expect(output.variants[1].title).toBe('未知渠道标题');
    expect(calls[2].system).toContain('### ghost\n（渠道档案缺失）');
  });

  it('falls back to draft content when the stable version is missing and omits unreported usage/trace fields', async () => {
    const { bridge, calls } = fakeSessions();
    const bareBridge: AgentSessionBridge = {
      run: async call => {
        const result = await bridge.run(call);
        return { sessionId: result.sessionId, text: result.text };
      },
    };
    const data = seed();
    const roles = structuredClone(data.roles);
    const writer = roles.find(role => role.id === 'role-writer')!;
    const skills = structuredClone(data.skills);
    const template = skills[0];
    skills.push(
      { ...structuredClone(template), id: 'skill-draft-only', name: '只有草稿', stableVersion: 99, versions: [], draft: 'DRAFT_ONLY_CONTENT' },
      { ...structuredClone(template), id: 'skill-empty', name: '空 Skill', stableVersion: 1, draft: '', versions: [{ version: 1, content: '   ', note: '', createdAt: '2026-01-01T00:00:00.000Z' }] },
    );
    writer.skillIds = ['skill-draft-only', 'skill-empty'];
    const output = await generateWithModel(makeInput(bareBridge, {
      roles,
      skills,
      channelIds: ['x'],
      existingMaster: { thesis: '判断', body: '正文' },
    }));
    expect(calls[0].system).toContain('DRAFT_ONLY_CONTENT');
    expect(calls[0].system).not.toContain('空 Skill');
    expect(output.usage).toBeUndefined();
    expect(output.sessions[0]).not.toHaveProperty('usage');
    expect(output.sessions[0]).not.toHaveProperty('agentPreset');
    expect(output.sessions[0]).not.toHaveProperty('durationMs');
  });

  it('skips research when a workflow has no research step', async () => {
    const { bridge, calls } = fakeSessions();
    const data = seed();
    const workflow = structuredClone(data.workflows[0]);
    workflow.steps = workflow.steps.filter(step => step.kind !== 'research');
    const output = await generateWithModel(makeInput(bridge, { workflow }));
    expect(calls.map(call => call.task)).toEqual(['master', 'adapt']);
    expect(output.master.thesis).toBe('模型给出的核心判断');
  });

  it('reports missing workflow steps, invalid JSON and missing fields as explicit errors', async () => {
    const data = seed();
    const withoutMaster = structuredClone(data.workflows[0]);
    withoutMaster.steps = withoutMaster.steps.filter(step => step.kind !== 'master');
    const { bridge } = fakeSessions();
    await expect(generateWithModel(makeInput(bridge, { workflow: withoutMaster }))).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const withoutAdapt = structuredClone(data.workflows[0]);
    withoutAdapt.steps = withoutAdapt.steps.filter(step => step.kind !== 'adapt');
    await expect(generateWithModel(makeInput(bridge, { workflow: withoutAdapt }))).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    for (const [master, expected] of [
      ['not json', 'MODEL_OUTPUT_INVALID'],
      [JSON.stringify({ body: '正文' }), 'MODEL_OUTPUT_INVALID'],
      [JSON.stringify({ thesis: '判断' }), 'MODEL_OUTPUT_INVALID'],
    ] as const) {
      const broken = fakeSessions({ master });
      await expect(generateWithModel(makeInput(broken.bridge))).rejects.toMatchObject({ code: expected });
    }

    for (const adapt of [
      () => JSON.stringify({ variants: [] }),
      () => JSON.stringify({ variants: 'not-array' }),
      () => JSON.stringify({ variants: [{ channelId: 'xiaohongshu', title: '', body: '正文', hashtags: [] }] }),
      () => JSON.stringify({ variants: [{ channelId: 'xiaohongshu', title: '标题', body: '正文' }] }),
      () => 'bad json',
    ] as const) {
      const broken = fakeSessions({ adapt });
      await expect(generateWithModel(makeInput(broken.bridge))).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
    }
    const unknownChannel = fakeSessions({ adapt: () => '{"variants":[]}' });
    await expect(generateWithModel(makeInput(unknownChannel.bridge, {
      channelIds: ['ghost'],
      existingMaster: { thesis: '判断', body: '正文' },
    }))).rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });
  });

  it('rejects an unsupported role environment and a missing bridge without falling back', async () => {
    const data = seed();
    const roles = structuredClone(data.roles);
    roles.find(role => role.id === 'role-writer')!.execution.environmentId = 'other';
    const { bridge, calls } = fakeSessions();
    await expect(generateWithModel(makeInput(bridge, {
      roles,
      channelIds: ['x'],
      existingMaster: { thesis: '判断', body: '正文' },
    }))).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(calls).toHaveLength(0);
    await expect(generateWithModel(makeInput(null as unknown as AgentSessionBridge))).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
  });

  it('uses the default preset when a role leaves agentId null and tolerates missing role bindings', async () => {
    const data = seed();
    const roles = structuredClone(data.roles);
    roles.find(role => role.id === 'role-writer')!.execution.agentId = null;
    roles.find(role => role.id === 'role-researcher')!.skillIds = ['ghost-skill'];
    const { bridge, calls } = fakeSessions();
    const workflow = structuredClone(data.workflows[0]);
    workflow.steps.find(step => step.kind === 'research')!.roleId = 'ghost-role';
    await generateWithModel(makeInput(bridge, { roles, workflow }));
    expect(calls[0].agentPreset).toBeNull();
    expect(calls[0].system).not.toContain('ghost-skill');
    expect(calls[2].agentPreset).toBeNull();
  });
});

describe('StudioEngine session generation workflow', () => {
  it('saves editable workflows, enforces fixed stage order and supports create/delete', async () => {
    const { engine } = await createEngine(deterministicAgentSessions());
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
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: [...missing, { ...missing[0], kind: 'bad' }] } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: 'bad' } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: [...missing, { ...missing[0], title: '' }] } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: [...missing, { ...missing[0], roleId: 'ghost' }] } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const reordered = structuredClone(workflow.steps);
    [reordered[0], reordered[1]] = [reordered[1], reordered[0]];
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: workflow.id, steps: reordered } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'workflow.save', payload: { workflowId: 'ghost', steps: workflow.steps } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'project.create', payload: { title: 'x', channelIds: ['xiaohongshu'], workflowId: 'ghost' } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });

    const created = await engine.dispatch({ type: 'workflow.create', payload: { fromWorkflowId: workflow.id } });
    const newId = (created.result as any).workflowId as string;
    const createdFlow = created.snapshot.workflows.find(item => item.id === newId)!;
    expect(createdFlow.name).toContain('副本');
    expect(createdFlow.steps).toEqual(saved.snapshot.workflows.find(item => item.id === workflow.id)!.steps);
    expect(created.snapshot.activities[0]).toMatchObject({ kind: 'workflow' });

    const removed = await engine.dispatch({ type: 'workflow.delete', payload: { workflowId: newId } });
    expect(removed.snapshot.workflows.some(item => item.id === newId)).toBe(false);
    await expect(engine.dispatch({ type: 'workflow.delete', payload: { workflowId: 'ghost' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    for (const id of (await engine.snapshot()).workflows.map(item => item.id).slice(1)) {
      await engine.dispatch({ type: 'workflow.delete', payload: { workflowId: id } });
    }
    await expect(engine.dispatch({ type: 'workflow.delete', payload: { workflowId: (await engine.snapshot()).workflows[0].id } }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('requires model selection and a real DSH Agent Session bridge for generation', async () => {
    const withBridge = await createEngine(deterministicAgentSessions());
    await configureTestModel(withBridge.engine);
    const created = await withBridge.engine.dispatch({ type: 'project.create', payload: { title: '测试', brief: '简报', channelIds: ['xiaohongshu'] } });
    const projectId = (created.result as any).projectId as string;
    await withBridge.engine.dispatch({ type: 'project.generate', payload: { projectId } });

    const noSessions = await createEngine(null);
    const early = await noSessions.engine.dispatch({ type: 'project.create', payload: { title: '尚无模型', brief: '', channelIds: ['xiaohongshu'] } });
    await expect(noSessions.engine.dispatch({ type: 'project.generate', payload: { projectId: (early.result as any).projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_NOT_CONFIGURED' });
    await configureTestModel(noSessions.engine);
    await expect(noSessions.engine.dispatch({ type: 'project.generate', payload: { projectId: (early.result as any).projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    await expect(noSessions.engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId: 'project-book-series', channelId: 'xiaohongshu' } }))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });

    const noCatalog = await createEngine(null, null);
    expect((await noCatalog.engine.dispatch({ type: 'model.catalog' })).result).toEqual({ available: false, providers: [], default: null, failures: [] });
    const catalog = await createEngine(deterministicAgentSessions());
    expect((await catalog.engine.dispatch({ type: 'model.catalog' })).result).toMatchObject({ available: true, default: { provider: 'test', model: 'deterministic' } });
    await expect(catalog.engine.dispatch({ type: 'model.text.save', payload: { provider: '', model: 'm' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const saved = await catalog.engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } });
    expect(saved.snapshot.settings).toEqual({ textModel: { provider: 'p', model: 'm', label: 'm' } });
    await expect(catalog.engine.dispatch({ type: 'settings.save', payload: {} })).rejects.toMatchObject({ code: 'UNKNOWN_ACTION' });
  });

  it('generates with sessions, stores provenance and exports workflow and generation metadata', async () => {
    const { bridge, calls } = fakeSessions();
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
    expect(generated.result).toMatchObject({ projectId, workflowId: workflow.id });
    const project = generated.snapshot.projects.find(item => item.id === projectId)!;
    expect(project.master.thesis).toBe('模型给出的核心判断');
    expect(project.variants).toHaveLength(2);
    expect(project.variants.every(variant => variant.stale === false)).toBe(true);
    expect(project.generation).toMatchObject({
      provider: 'provider-a', model: 'model-a', modelLabel: 'Model A',
      workflowId: workflow.id, workflowName: workflow.name, usage: { inputTokens: 300, outputTokens: 150, totalTokens: 450 },
      workflowRevision: workflow.revision + 1,
    });
    expect(project.generation?.sessions?.map(session => session.kind)).toEqual(['research', 'master', 'adapt']);
    expect(project.generation?.sessions?.every(session => session.sessionId.startsWith('session-'))).toBe(true);
    expect(project.workflowSnapshot?.steps[0].instruction).toBe('PROMPT_CUSTOM_STEP');
    expect(project.status).toBe('in_review');
    expect(project.runId).toBeTruthy();
    const run = generated.snapshot.runs.find(item => item.id === project.runId)!;
    expect(run).toMatchObject({ modelLabel: 'Model A', workflowName: workflow.name, workflowId: workflow.id });
    expect(run.steps.find(step => step.id === 'research')?.sessionId).toBe('session-1');
    expect(run.steps.find(step => step.id === 'master')?.sessionId).toBe('session-2');
    expect(run.steps.find(step => step.id === 'adapt')?.sessionId).toBe('session-3');
    expect(calls.map(call => call.task)).toEqual(['research', 'master', 'adapt']);
    expect(calls[0].system).toContain('PROMPT_CUSTOM_STEP');
    expect(generated.snapshot.activities[0]).toMatchObject({ kind: 'review' });
    expect(generated.snapshot.activities[0].text).toContain('DSH Agent Session');
    expect(generated.snapshot.activities[0].text).toContain('Model A');

    await engine.dispatch({ type: 'project.approve', payload: { projectId } });
    const exported = await engine.dispatch({ type: 'project.export', payload: { projectId } });
    const bundle = await engine.readExport((exported.result as any).exportId);
    expect(JSON.parse(bundle.text)).toMatchObject({
      generator: 'dsh-llm',
      workflow: { id: workflow.id, revision: workflow.revision + 1 },
      generation: { model: 'model-a', sessions: expect.arrayContaining([expect.objectContaining({ kind: 'adapt' })]) },
    });
  });

  it('does not write a project when an Agent Session fails or returns invalid output', async () => {
    const failed = fakeSessions({ fail: { task: 'adapt', error: new AgentSessionError('会话中断', 'SESSION_FAILED') } });
    const { engine } = await createEngine(failed.bridge);
    await engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } });
    const created = await engine.dispatch({ type: 'project.create', payload: { title: '失败项目', brief: '简报', channelIds: ['xiaohongshu'] } });
    const projectId = (created.result as any).projectId as string;
    await expect(engine.dispatch({ type: 'project.generate', payload: { projectId } }))
      .rejects.toMatchObject({ code: 'SESSION_FAILED' });
    const after = await engine.snapshot();
    expect(after.projects.find(item => item.id === projectId)!.variants).toEqual([]);
    expect(after.runs).toHaveLength(created.snapshot.runs.length);

    const invalid = fakeSessions({ master: 'not json' });
    const second = await createEngine(invalid.bridge);
    await second.engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } });
    const invalidCreated = await second.engine.dispatch({ type: 'project.create', payload: { title: '不合法', brief: '', channelIds: ['xiaohongshu'] } });
    await expect(second.engine.dispatch({ type: 'project.generate', payload: { projectId: (invalidCreated.result as any).projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_OUTPUT_INVALID' });

    const unexpected = await createEngine({ run: async () => { throw new Error('未知上游错误'); } });
    await unexpected.engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } });
    const unexpectedCreated = await unexpected.engine.dispatch({ type: 'project.create', payload: { title: '未知失败', brief: '', channelIds: ['xiaohongshu'] } });
    await expect(unexpected.engine.dispatch({ type: 'project.generate', payload: { projectId: (unexpectedCreated.result as any).projectId } }))
      .rejects.toMatchObject({ code: 'MODEL_ERROR' });
  });

  it('marks variants stale and regenerates one channel through a fresh adapt session while retaining earlier traces', async () => {
    const { bridge, calls } = fakeSessions();
    const { engine } = await createEngine(bridge);
    await engine.dispatch({ type: 'model.text.save', payload: { provider: 'provider-a', model: 'model-a' } });
    const created = await engine.dispatch({ type: 'project.create', payload: { title: '双渠道', brief: '简报', channelIds: ['xiaohongshu', 'bilibili'] } });
    const projectId = (created.result as any).projectId as string;
    await engine.dispatch({ type: 'project.generate', payload: { projectId } });
    const edited = await engine.dispatch({ type: 'project.updateMaster', payload: { projectId, thesis: '新判断', body: '新母稿正文。' } });
    let project = edited.snapshot.projects.find(item => item.id === projectId)!;
    expect(project.variants.every(variant => variant.stale)).toBe(true);
    expect(project.review?.issues.filter(issue => issue.code === 'stale_variant')).toHaveLength(2);
    expect(project.status).toBe('needs_changes');
    const previousSessions = project.generation!.sessions!;

    await expect(engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId, channelId: 'x' } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId, channelId: 'ghost' } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    const originalVariantId = project.variants.find(variant => variant.channelId === 'xiaohongshu')!.id;
    const first = await engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId, channelId: 'xiaohongshu' } });
    project = first.snapshot.projects.find(item => item.id === projectId)!;
    expect(first.result).toMatchObject({ remainingStale: 1, channelId: 'xiaohongshu' });
    expect(project.variants.find(variant => variant.channelId === 'xiaohongshu')!.id).not.toBe(originalVariantId);
    expect(project.variants.find(variant => variant.channelId === 'xiaohongshu')!.stale).toBe(false);
    expect(project.variants.find(variant => variant.channelId === 'bilibili')!.stale).toBe(true);
    expect(calls.map(call => call.task)).toEqual(['research', 'master', 'adapt', 'adapt']);
    const sessions = project.generation!.sessions!;
    expect(sessions.map(session => session.kind)).toEqual(['research', 'master', 'adapt']);
    expect(sessions[0].sessionId).toBe(previousSessions[0].sessionId);
    expect(sessions[1].sessionId).toBe(previousSessions[1].sessionId);
    expect(sessions[2].sessionId).not.toBe(previousSessions[2].sessionId);
    expect(project.generation?.usage?.totalTokens).toBe(450);
    const run = first.snapshot.runs.find(item => item.id === project.runId)!;
    expect(run.steps.find(step => step.id === 'adapt')?.sessionId).toBe(sessions[2].sessionId);

    const second = await engine.dispatch({ type: 'project.regenerateVariant', payload: { projectId, channelId: 'bilibili' } });
    project = second.snapshot.projects.find(item => item.id === projectId)!;
    expect(project.variants.every(variant => !variant.stale)).toBe(true);
    expect(project.review?.issues.filter(issue => issue.code === 'stale_variant')).toHaveLength(0);
    expect(project.status).toBe('in_review');
    expect(second.result).toMatchObject({ remainingStale: 0, channelId: 'bilibili' });
  });

  it('fails cleanly on a broken session bridge during regeneration', async () => {
    const { bridge } = fakeSessions();
    const { engine } = await createEngine(bridge);
    await engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } });
    const created = await engine.dispatch({ type: 'project.create', payload: { title: '重生成失败', brief: '简报', channelIds: ['xiaohongshu'] } });
    const projectId = (created.result as any).projectId as string;
    await engine.dispatch({ type: 'project.generate', payload: { projectId } });
    const broken = fakeSessions({ fail: { task: 'adapt', error: new AgentSessionError('无权限', 'SESSION_CREATE_FAILED') } });
    // Same engine cannot swap bridges; use an engine at the same root with a failing bridge to verify state stays intact.
    const { engine: reopened } = { engine: new StudioEngine({ rootDir: (engine as any).rootDir, agentSessions: broken.bridge, llm: deterministicLlm() }) };
    await reopened.snapshot();
    await expect(reopened.dispatch({ type: 'project.regenerateVariant', payload: { projectId, channelId: 'xiaohongshu' } }))
      .rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });
    const after = await reopened.snapshot();
    expect(after.projects.find(item => item.id === projectId)!.generation!.sessions).toHaveLength(3);
  });
});
