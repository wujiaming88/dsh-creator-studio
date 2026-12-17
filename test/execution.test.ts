import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createDshExecutionBridge } from '../src/host/execution';
import { StudioEngine } from '../src/host/studio';
import { createSeedData } from '../src/host/seed';
import { deterministicExecutionBridge, deterministicLlm } from './deterministic-model';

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
    const response = await engine.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } });
    expect(response.snapshot.executionCatalog?.defaultEnvironmentId).toBe('dsh');
    const stored = JSON.parse(await readFile(path.join(dir, 'studio.json'), 'utf8'));
    expect(stored.executionCatalog).toBeUndefined();
    expect(stored.version).toBe(5);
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
  it('seeds every role on the DSH environment with the environment default Agent', async () => {
    const engine = new StudioEngine({
      rootDir: await tempDir(),
      execution: deterministicExecutionBridge(),
      makeId,
    });
    const snapshot = await engine.snapshot();
    expect(snapshot.roles).toHaveLength(6);
    expect(snapshot.roles.every(role => role.execution.environmentId === 'dsh' && role.execution.agentId === null)).toBe(true);
    expect(snapshot.workflows.every(workflow => workflow.steps.every(step => !('execution' in step)))).toBe(true);
  });

  it('saves environment and Agent on roles, defaults new roles, and rejects invalid environments', async () => {
    const dir = await tempDir();
    const engine = new StudioEngine({ rootDir: dir, execution: deterministicExecutionBridge(), makeId });
    const before = await engine.snapshot();
    const selected = await engine.dispatch({
      type: 'role.save',
      payload: { id: 'role-editor', execution: { environmentId: 'dsh', agentId: 'researcher' } },
    });
    expect(selected.snapshot.roles.find(role => role.id === 'role-editor')!.execution).toEqual({ environmentId: 'dsh', agentId: 'researcher' });
    const cleared = await engine.dispatch({
      type: 'role.save',
      payload: { id: 'role-editor', execution: { environmentId: 'dsh', agentId: '' } },
    });
    expect(cleared.snapshot.roles.find(role => role.id === 'role-editor')!.execution).toEqual({ environmentId: 'dsh', agentId: null });
    await expect(engine.dispatch({
      type: 'role.save',
      payload: { id: 'role-editor', execution: { environmentId: 'claude-code', agentId: 'x' } },
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({
      type: 'role.save',
      payload: { id: 'role-editor', execution: { environmentId: 'dsh', agentId: 'x'.repeat(121) } },
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const created = await engine.dispatch({ type: 'role.save', payload: { name: '执行实验员', instructions: '验证执行环境绑定。' } });
    const role = created.snapshot.roles.find(item => item.name === '执行实验员')!;
    expect(role.execution).toEqual({ environmentId: 'dsh', agentId: null });
    expect('tools' in role).toBe(false);
    expect(role.skillIds).toEqual([]);
    expect(created.snapshot.roles).toHaveLength(before.roles.length + 1);

    const stored = JSON.parse(await readFile(path.join(dir, 'studio.json'), 'utf8'));
    expect(stored.roles.find((item: any) => item.name === '执行实验员').execution).toEqual({ environmentId: 'dsh', agentId: null });
  });

  it('does not migrate older or partial data shapes', async () => {
    const dir = await tempDir();
    const old = createSeedData('2026-07-01T00:00:00.000Z', makeId) as any;
    old.version = 3;
    await writeFile(path.join(dir, 'studio.json'), JSON.stringify(old), 'utf8');
    await expect(new StudioEngine({ rootDir: dir }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });

    const partial = createSeedData('2026-07-01T00:00:00.000Z', makeId) as any;
    delete partial.roles[0].execution;
    const other = await tempDir();
    await writeFile(path.join(other, 'studio.json'), JSON.stringify(partial), 'utf8');
    await expect(new StudioEngine({ rootDir: other }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
  });
});
