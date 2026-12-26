import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BUILT_IN_AGENT_PRESET_COPY, createDshExecutionBridge } from '../src/host/execution';
import { StudioEngine } from '../src/host/studio';
import { deterministicExecutionBridge, deterministicLlm } from './deterministic-model';
import { readStudioDb } from './sqlite-helpers';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-execution-'));
  dirs.push(dir);
  return dir;
}

let seq = 0;
function makeId(prefix: string): string {
  return `${prefix}_${++seq}`;
}

describe('DSH Agent Preset catalog bridge', () => {
  it('is unavailable without an agentPresets.list service', () => {
    expect(createDshExecutionBridge(null)).toBeNull();
    expect(createDshExecutionBridge({})).toBeNull();
  });

  it('normalizes, orders and marks the resolved default Agent', async () => {
    const service = {
      list: vi.fn(async () => [
        { id: 'b', name: 'Beta', order: 2 },
        { id: 'a', name: 'Alpha', order: 1, description: '默认写作 Agent' },
        { id: 'bad', name: '', broken: '依赖加载失败' },
        { id: '', name: '无效条目' },
        null,
      ]),
      resolve: vi.fn(async () => ({ id: 'a' })),
    };
    const catalog = await createDshExecutionBridge(service)!.catalog();
    expect(catalog.defaultEnvironmentId).toBe('dsh');
    expect(catalog.environments).toHaveLength(1);
    const dsh = catalog.environments[0];
    expect(dsh).toMatchObject({ id: 'dsh', name: 'DSH', kind: 'dsh', available: true, defaultAgentId: 'a' });
    expect(dsh.agents).toEqual([
      { id: 'a', name: 'Alpha', description: '默认写作 Agent', isDefault: true },
      { id: 'b', name: 'Beta', isDefault: false },
      { id: 'bad', name: 'bad', broken: '依赖加载失败', isDefault: false },
    ]);
    expect(dsh.message).toBeUndefined();
  });

  it('keeps the environment usable when no default is resolved or the preset list is empty', async () => {
    const noDefault = {
      list: async () => [{ id: 'writer', name: 'Writer' }],
      resolve: async () => { throw new Error('agent-preset/no-default'); },
    };
    const first = (await createDshExecutionBridge(noDefault)!.catalog()).environments[0];
    expect(first).toMatchObject({ available: true, defaultAgentId: null });
    expect(first.agents[0]).toMatchObject({ id: 'writer', isDefault: false });

    const noResolve = createDshExecutionBridge({ list: async () => [{ id: 'writer' }] })!;
    const second = (await noResolve.catalog()).environments[0];
    expect(second.defaultAgentId).toBeNull();
    expect(second.agents[0].name).toBe('writer');

    const empty = (await createDshExecutionBridge({ list: async () => 'bad' })!.catalog()).environments[0];
    expect(empty).toMatchObject({ available: true, agents: [], defaultAgentId: null, message: 'DSH 当前没有可用的 Agent Preset。' });
  });

  it('localizes built-in Agent presets with DSH Chinese copy while preserving custom metadata', async () => {
    const builtIns = createDshExecutionBridge({
      list: async () => [
        { id: 'standard', order: 1 },
        { id: 'chat', order: 2 },
        { id: 'ptc', order: 3 },
        { id: 'minimal', order: 4 },
        { id: 'cordis', order: 5 },
      ],
      resolve: async () => ({ id: 'ptc' }),
    })!;
    const agents = (await builtIns.catalog()).environments[0].agents;
    expect(agents.map(agent => agent.name)).toEqual(['标准模式', '聊天模式', 'PTC 模式', '极简模式', '创造模式']);
    expect(agents.find(agent => agent.id === 'ptc')).toMatchObject({
      name: 'PTC 模式', description: BUILT_IN_AGENT_PRESET_COPY.ptc.description, isDefault: true,
    });
    expect(agents.find(agent => agent.id === 'standard')?.description).toContain('适合大多数任务');
    expect(agents.find(agent => agent.id === 'chat')?.description).toContain('不读写文件');

    const custom = createDshExecutionBridge({
      list: async () => [
        { id: 'standard', name: '团队标准', description: '自有说明', order: 1 },
        { id: 'custom', name: '自定义 Agent', order: 2 },
        { id: 'named-by-id', order: 3 },
      ],
    })!;
    expect((await custom.catalog()).environments[0].agents).toEqual([
      { id: 'standard', name: '团队标准', description: '自有说明', isDefault: false },
      { id: 'custom', name: '自定义 Agent', isDefault: false },
      { id: 'named-by-id', name: 'named-by-id', isDefault: false },
    ]);
  });

  it('reports a list failure as an unavailable DSH environment', async () => {
    const failed = createDshExecutionBridge({
      list: async () => { throw new Error('目录连接失败'); },
      resolve: async () => ({ id: 'a' }),
    })!;
    const catalog = await failed.catalog();
    expect(catalog.environments[0]).toMatchObject({
      id: 'dsh', available: false, agents: [], defaultAgentId: null, message: 'DSH Agent 目录读取失败：目录连接失败',
    });

    const unknown = createDshExecutionBridge({ list: async () => { throw '字符串错误'; } })!;
    expect((await unknown.catalog()).environments[0].message).toContain('未知错误');
  });
});

describe('runtime execution catalog', () => {
  it('attaches the catalog to snapshots and dispatch responses without persisting it', async () => {
    const dir = await tempDir();
    const engine = new StudioEngine({
      rootDir: dir,
      llm: deterministicLlm(),
      execution: deterministicExecutionBridge(),
      makeId,
      now: () => Date.parse('2026-07-01T00:00:00.000Z'),
    });
    const snapshot = await engine.snapshot();
    expect(snapshot.executionCatalog?.environments[0].agents.map(agent => agent.id)).toEqual(['writer', 'researcher', 'broken']);
    expect(snapshot.executionCatalog?.environments[0].defaultAgentId).toBe('writer');
    const response = await engine.dispatch({ type: 'role.save', payload: { roleId: 'role-llm-research', model: { provider: 'p', model: 'm', label: 'm' } } });
    expect(response.snapshot.executionCatalog?.defaultEnvironmentId).toBe('dsh');
    const stored = readStudioDb(dir);
    expect(stored.executionCatalog).toBeUndefined();
    expect(stored).not.toHaveProperty('version');
    expect(stored).not.toHaveProperty('memories');
  });

  it('uses an unavailable DSH catalog when no bridge is wired or the bridge throws', async () => {
    const bare = new StudioEngine({ rootDir: await tempDir(), makeId });
    const first = (await bare.snapshot()).executionCatalog!.environments[0];
    expect(first).toMatchObject({ id: 'dsh', available: false, agents: [], message: '未连接 DSH Agent 目录。' });

    const broken = new StudioEngine({
      rootDir: await tempDir(),
      makeId,
      execution: { catalog: async () => { throw new Error('执行环境桥异常'); } },
    });
    const second = (await broken.snapshot()).executionCatalog!.environments[0];
    expect(second).toMatchObject({ id: 'dsh', available: false, agents: [] });
    expect(second.message).toContain('执行环境目录读取失败：执行环境桥异常');
  });
});

describe('role execution binding', () => {
  it('seeds domain roles with the environment default Agent and the built-in Agent Harness role with standard', async () => {
    const engine = new StudioEngine({
      rootDir: await tempDir(),
      execution: deterministicExecutionBridge(),
      makeId,
    });
    const snapshot = await engine.snapshot();
    expect(snapshot.roles).toHaveLength(5);
    expect(snapshot.roles.slice(0, 4).every(role => role.execution.environmentId === 'dsh' && role.execution.agentId === null)).toBe(true);
    expect(snapshot.roles[4]).toMatchObject({
      id: 'role_116735304fb1',
      name: 'Agent Harness研究员',
      execution: { environmentId: 'dsh', agentId: 'standard' },
    });
  });

  it('saves environment and Agent on roles, defaults new roles, and rejects invalid environments', async () => {
    const dir = await tempDir();
    const engine = new StudioEngine({ rootDir: dir, execution: deterministicExecutionBridge(), makeId });
    const before = await engine.snapshot();
    const selected = await engine.dispatch({
      type: 'role.save',
      payload: { id: 'role-llm-research', execution: { environmentId: 'dsh', agentId: 'researcher' } },
    });
    expect(selected.snapshot.roles.find(role => role.id === 'role-llm-research')!.execution).toEqual({ environmentId: 'dsh', agentId: 'researcher' });
    const cleared = await engine.dispatch({
      type: 'role.save',
      payload: { id: 'role-llm-research', execution: { environmentId: 'dsh', agentId: '' } },
    });
    expect(cleared.snapshot.roles.find(role => role.id === 'role-llm-research')!.execution).toEqual({ environmentId: 'dsh', agentId: null });
    await expect(engine.dispatch({
      type: 'role.save',
      payload: { id: 'role-llm-research', execution: { environmentId: 'claude-code', agentId: 'x' } },
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({
      type: 'role.save',
      payload: { id: 'role-llm-research', execution: { environmentId: 'dsh', agentId: 'x'.repeat(121) } },
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const created = await engine.dispatch({ type: 'role.save', payload: { name: '执行实验员', instructions: '验证执行环境绑定。' } });
    const role = created.snapshot.roles.find(item => item.name === '执行实验员')!;
    expect(role.execution).toEqual({ environmentId: 'dsh', agentId: null });
    expect('tools' in role).toBe(false);
    expect(role.skillIds).toEqual([]);
    expect(created.snapshot.roles).toHaveLength(before.roles.length + 1);

    const stored = readStudioDb(dir);
    expect(stored.roles.find(item => item.name === '执行实验员')?.execution).toEqual({ environmentId: 'dsh', agentId: null });
  });

});
