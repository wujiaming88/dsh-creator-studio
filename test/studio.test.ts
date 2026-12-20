import { afterEach, describe, expect, it } from 'vitest';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine, errorMessage } from '../src/host/studio';
import { AgentSessionError } from '../src/host/agent-session';
import { createSeedData } from '../src/host/seed';
import { makeSkillFolder, skillMdOf } from '../src/host/skill-folder';
import {
  TEST_REASONING_MODEL,
  TEST_TEXT_MODEL,
  deterministicAgentSessions,
  deterministicExecutionBridge,
  deterministicLlm,
  type DeterministicAgentSessions,
} from './deterministic-model';
import { makeStudioFixture, type StudioFixture } from './support';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

const fixturePool: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixturePool.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixturePool.push(item);
  return item;
}

async function resultOf<T = any>(engine: StudioEngine, type: string, payload: Record<string, unknown>): Promise<T> {
  return (await engine.dispatch({ type, payload })).result as T;
}

async function freshRoot(): Promise<string> {
  const rootDir = await mkdtemp(path.join(tmpdir(), 'creator-studio-v03-'));
  dirs.push(rootDir);
  return rootDir;
}

async function manualEngine(options: { sessions?: DeterministicAgentSessions | null; llm?: any; execution?: any } = {}) {
  const rootDir = await freshRoot();
  let tick = 0;
  const engine = new StudioEngine({
    rootDir,
    ...(options.sessions !== undefined ? { agentSessions: options.sessions } : {}),
    ...(options.llm !== undefined ? { llm: options.llm } : {}),
    ...(options.execution !== undefined ? { execution: options.execution } : {}),
    now: () => Date.parse('2026-03-03T08:00:00.000Z') + tick++ * 1000,
  });
  return { engine, rootDir };
}

async function startBrief(f: StudioFixture, overrides: Record<string, unknown> = {}) {
  return resultOf<{ creationId: string; sessionId: string }>(f.engine, 'creation.start', {
    idea: '想写一篇关于上下文工程的文章，面向工程团队，核心是把上下文当作设计问题。',
    roleId: 'role-llm-research',
    channelIds: ['xiaohongshu', 'x'],
    ...overrides,
  });
}

describe('StudioEngine v6 seed and persistence', () => {
  it('seeds four domain roles, ten Skills (six editorial + four generation) and three channels with no legacy collections', async () => {
    const f = await fixture();
    const snapshot = await f.engine.snapshot();
    expect(snapshot.version).toBe(9);
    expect(snapshot.roles.map(role => role.name)).toEqual(['大模型研究', '云原生技术', 'AI 产品与创业', '软件工程与架构']);
    expect(snapshot.roles.every(role => !('skills' in role) && role.skillIds.length === 6)).toBe(true);
    expect(snapshot.roles.every(role => role.model?.provider === 'test' && role.model.model === 'deterministic')).toBe(true);
    expect(snapshot.skills.map(skill => skill.name)).toEqual(['来源核查', '母稿结构', '小红书语感', '审稿红线', '封面简报', '视频分镜', '图像生成', '视频生成', '音频生成', '3D 生成']);
    expect(snapshot.skills.slice(0, 6).every(skill => !skill.id.includes('generation'))).toBe(true);
    expect(snapshot.channels.map(channel => channel.id)).toEqual(['xiaohongshu', 'x', 'bilibili']);
    expect(snapshot).not.toHaveProperty('settings');
    expect(snapshot.creations).toEqual([]);
    expect(snapshot.executionCatalog?.environments[0].agents.length).toBeGreaterThan(0);

    const saved = JSON.parse(await readFile(path.join(f.dir, 'studio.json'), 'utf8'));
    expect(saved.version).toBe(9);
    expect(saved).not.toHaveProperty('settings');
    expect(saved.roles.every((role: any) => role.model?.provider === 'test')).toBe(true);
    expect(saved.creations).toEqual([]);
    expect(saved.executionCatalog).toBeUndefined();
    for (const retired of ['projects', 'workflows', 'runs', 'models', 'activities', 'exports', 'media', 'launches']) {
      expect(saved).not.toHaveProperty(retired);
    }
  });

  it('snapshots are isolated clones and a new engine reloads persisted state', async () => {
    const f = await fixture();
    const first = await f.engine.snapshot();
    first.roles[0].name = '被调用方改动';
    first.skills[0].draftFiles = [{ ...first.skills[0].draftFiles[0], content: '被改动' }];
    first.channels[0].name = '改掉';
    const second = await f.engine.snapshot();
    expect(second.roles[0].name).toBe('大模型研究');
    expect(skillMdOf(second.skills[0].draftFiles)).toContain('链接要保留原始标题');
    expect(second.skills[0].draftFiles.some(file => file.path === 'references/source-card-template.md')).toBe(true);
    expect(second.channels[0].name).toBe('小红书图文');

    await f.engine.dispatch({ type: 'role.save', payload: { roleId: 'role-ai-product', description: '更新后的领域简介' } });
    const reloaded = new StudioEngine({ rootDir: f.dir });
    const after = await reloaded.snapshot();
    expect(after.roles.find(role => role.id === 'role-ai-product')?.description).toBe('更新后的领域简介');
    expect(after.roles.find(role => role.id === 'role-ai-product')?.model).toEqual(TEST_TEXT_MODEL);
  });

  it('serializes concurrent dispatches and snapshot waits for queued writes', async () => {
    const f = await fixture();
    await f.engine.snapshot();
    const pending = f.engine.dispatch({ type: 'channel.save', payload: { name: '并发渠道', platform: '测试', format: '帖子', context: '读者喜欢短句。' } });
    const snapshot = await f.engine.snapshot();
    expect(snapshot.channels.some(channel => channel.name === '并发渠道')).toBe(true);
    await pending;
    const [a, b] = await Promise.all([
      f.engine.dispatch({ type: 'channel.save', payload: { name: '并发 B', platform: 'X', format: '短帖', context: '直接。' } }),
      f.engine.dispatch({ type: 'channel.save', payload: { name: '并发 C', platform: 'X', format: '短帖', context: '具体。' } }),
    ]);
    const after = await f.engine.snapshot();
    expect(after.channels.some(channel => channel.name === '并发 B')).toBe(true);
    expect(after.channels.some(channel => channel.name === '并发 C')).toBe(true);
    expect(a.snapshot.channels).not.toBe(b.snapshot.channels);
  });

  it('uses an injected makeId and default makeId when saving new records', async () => {
    const rootDir = await freshRoot();
    let seq = 0;
    const engine = new StudioEngine({ rootDir, makeId: prefix => `${prefix}_${++seq}` });
    const role = await resultOf<{ roleId: string }>(engine, 'role.save', { name: '新领域', description: '', instructions: '你是这个领域的协作 Bot。' });
    expect(role.roleId).toBe('role_1');
    const channel = await resultOf<{ channelId: string }>(engine, 'channel.save', { name: '新渠道', platform: '平台', format: '文章', context: '写长文。' });
    expect(channel.channelId).toBe('channel_2');
    const root2 = await freshRoot();
    const defaultEngine = new StudioEngine({ rootDir: root2 });
    const snapshot = await defaultEngine.snapshot();
    expect(snapshot.version).toBe(9);
    expect(snapshot.roles.every(role => role.model === null)).toBe(true);
    expect(snapshot).not.toHaveProperty('settings');
  });

  it('reports corrupt state with stable codes and rejects v5 data without migration', async () => {
    const malformed = await freshRoot();
    await writeFile(path.join(malformed, 'studio.json'), '{bad json', 'utf8');
    await expect(new StudioEngine({ rootDir: malformed }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });

    const oldRoot = await freshRoot();
    await writeFile(path.join(oldRoot, 'studio.json'), JSON.stringify({ version: 5, roles: [], skills: [], channels: [], models: [], workflows: [], settings: { textModel: null }, projects: [], runs: [], activities: [], exports: [], media: [] }), 'utf8');
    await expect(new StudioEngine({ rootDir: oldRoot }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE', message: expect.stringContaining('结构不受支持') });

    const unreadable = await freshRoot();
    await mkdir(path.join(unreadable, 'studio.json'));
    await expect(new StudioEngine({ rootDir: unreadable }).snapshot()).rejects.toMatchObject({ code: 'IO_ERROR' });
  });

  it('rejects structurally invalid v8 files across every collection', async () => {
    const now = '2026-03-03T08:00:00.000Z';
    const valid = createSeedData(now);
    const badVariants: any[] = [];
    const push = (mutate: (draft: any) => void) => { const draft = structuredClone(valid as any); mutate(draft); badVariants.push(draft); };
    const creation = (overrides: Record<string, unknown> = {}) => ({
      id: 'c', idea: 'i', roleId: 'r', roleName: 'R', channelIds: [], channelNames: [], attachments: [],
      briefSessionId: 's', briefAgentPreset: null, brief: null, createdAt: now, updatedAt: now, ...overrides,
    });
    push(draft => { draft.version = 5; });
    push(draft => { draft.roles = {}; });
    push(draft => { delete draft.roles[0].description; });
    push(draft => { draft.roles[0].skillIds = [42]; });
    push(draft => { draft.roles[0].execution.agentId = 42; });
    push(draft => { draft.roles[0].updatedAt = null; });
    push(draft => { draft.skills = {}; });
    push(draft => { draft.roles = [null]; });
    push(draft => { draft.skills = [null]; });
    push(draft => { draft.channels = [null]; });
    push(draft => { draft.creations = [null]; });
    push(draft => { draft.creations = [creation({ brief: 7 })]; });
    push(draft => { draft.creations = [creation({ attachments: [null] })]; });
    push(draft => { draft.creations = [creation({ attachments: [{ id: 'a' }] })]; });
    push(draft => { draft.creationDraft = []; });
    push(draft => { delete draft.skills[0].draftFiles; });
    push(draft => { delete draft.skills[0].slug; });
    push(draft => { draft.skills[0].versions[0].files = 'not-an-array'; });
    push(draft => { delete draft.skills[0].versions[0].files; });
    push(draft => { draft.skills[0].stableHistory = ['1']; });
    push(draft => { draft.skills[0].versions[0].note = 7; });
    push(draft => { draft.channels = {}; });
    push(draft => { delete draft.channels[0].context; });
    push(draft => { delete draft.channels[0].updatedAt; });
    push(draft => { draft.creations = {}; });
    push(draft => { draft.creations = [creation({ executionSessionId: 3 })]; });
    push(draft => { draft.creations = [creation({ brief: { title: 't', content: 'x' } })]; });
    push(draft => { draft.creations = [creation({ executedAt: 42 })]; });
    push(draft => { draft.creations = [{ ...creation(), attachments: undefined }]; });
    push(draft => { draft.creations = [creation({ completedAt: 42 })]; });
    push(draft => { draft.creations = [creation({ archivedAt: 42 })]; });
    push(draft => { draft.creations = [creation({ attachments: [{ id: 'a', kind: 'image', name: 'a.png', mediaType: 'image/png', uploadBytes: 1, createdAt: now }] })]; });
    push(draft => { draft.creations = [creation({ attachments: [{ id: 'a', kind: 'file', name: 'a.txt', mediaType: 'text/plain', uploadBytes: 1, createdAt: now, file: { attachmentId: 1, name: 'a.txt', bytes: 1 } }] })]; });
    push(draft => { draft.creationDraft = { idea: '草稿', roleId: null, channelIds: [], attachments: 'bad', createdAt: now, updatedAt: now }; });
    push(draft => { draft.creationDraft = { idea: '草稿', roleId: null, channelIds: [42], attachments: [], createdAt: now, updatedAt: now }; });
    push(draft => { delete draft.roles[0].model; });
    push(draft => { draft.roles[0].model = {}; });
    push(draft => { draft.roles[0].model = { provider: '', model: 'm', label: 'M' }; });
    push(draft => { draft.roles[0].model = { provider: 'p', model: '', label: 'M' }; });
    push(draft => { draft.roles[0].model = { provider: 'p', model: 'm', label: 7 }; });
    push(draft => { draft.roles[0].model = { provider: 'p', model: 'm', label: 'M', reasoningEffort: 7 }; });
    push(draft => { draft.roles[0].model = { provider: 'p', model: 'm', label: 'M', reasoningEffort: 'high', reasoningLabel: 7 }; });
    badVariants.push(null);
    for (const variant of badVariants) {
      const root = await freshRoot();
      await writeFile(path.join(root, 'studio.json'), JSON.stringify(variant), 'utf8');
      await expect(new StudioEngine({ rootDir: root }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    }
  });

  it('accepts optional creation fields and a null Bot model when loading valid state', async () => {
    const now = '2026-03-03T08:00:00.000Z';
    const data: any = createSeedData(now);
    data.roles[0].model = null;
    data.creations = [
      { id: 'c0', idea: 'i', roleId: 'r', roleName: 'R', channelIds: [], channelNames: [], attachments: [], briefSessionId: 's', briefAgentPreset: null, brief: null, createdAt: now, updatedAt: now },
      { id: 'c1', idea: 'i', roleId: 'r', roleName: 'R', channelIds: [], channelNames: [], attachments: [], briefSessionId: 's', briefAgentPreset: 'writer', brief: { title: 't', content: 'x', submittedAt: now }, createdAt: now, updatedAt: now, executionSessionId: 'e', executionAgentPreset: null, executedAt: now },
    ];
    const root = await freshRoot();
    await writeFile(path.join(root, 'studio.json'), JSON.stringify(data), 'utf8');
    const snapshot = await new StudioEngine({ rootDir: root }).snapshot();
    expect(snapshot.creations).toHaveLength(2);
    expect(snapshot.roles[0].model).toBeNull();
  });

  it('upgrades v8 data once by adding the empty main Bot collections while preserving old data', async () => {
    const now = '2026-03-03T08:00:00.000Z';
    const seed: any = createSeedData(now);
    const legacy = {
      version: 8,
      roles: seed.roles,
      skills: seed.skills,
      channels: seed.channels,
      creations: [{
        id: 'legacy-creation', idea: '旧任务', roleId: seed.roles[0].id, roleName: seed.roles[0].name,
        channelIds: [], channelNames: [], attachments: [], briefSessionId: 'legacy-session',
        briefAgentPreset: null, brief: null, createdAt: now, updatedAt: now,
      }],
      creationDraft: null,
    };
    const root = await freshRoot();
    await writeFile(path.join(root, 'studio.json'), JSON.stringify(legacy), 'utf8');
    const snapshot = await new StudioEngine({ rootDir: root }).snapshot();
    expect(snapshot.version).toBe(9);
    expect(snapshot.roles).toHaveLength(4);
    expect(snapshot.roles.every(role => role.model === null)).toBe(true);
    expect(snapshot.roles.every(role => role.skillIds.length === 6 && !('model' in role.execution))).toBe(true);
    expect(snapshot.mainBot).toBeNull();
    expect(snapshot.jobs).toEqual([]);
    expect(snapshot.approvals).toEqual([]);
    expect(snapshot.creations[0].id).toBe('legacy-creation');
    const saved = JSON.parse(await readFile(path.join(root, 'studio.json'), 'utf8'));
    expect(saved.version).toBe(9);
    expect(saved.roles.every((role: any) => role.model === null)).toBe(true);
    expect(saved.mainBot).toBeNull();
    expect(saved.jobs).toEqual([]);
    expect(saved.approvals).toEqual([]);
    const reloaded = await new StudioEngine({ rootDir: root }).snapshot();
    expect(reloaded.roles.map(role => role.model)).toEqual(snapshot.roles.map(role => role.model));
  });

  it('rejects v7 and malformed v8 data without writing over the original file', async () => {
    const now = '2026-03-03T08:00:00.000Z';
    const seed: any = createSeedData(now);
    const legacy = {
      version: 7,
      roles: seed.roles.map(({ model: _model, ...role }: any) => role),
      skills: seed.skills,
      channels: seed.channels,
      settings: { textModel: null },
      creations: [],
      creationDraft: null,
    };
    const root = await freshRoot();
    await writeFile(path.join(root, 'studio.json'), JSON.stringify(legacy), 'utf8');
    await expect(new StudioEngine({ rootDir: root }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });

    const malformedRoot = await freshRoot();
    await writeFile(path.join(malformedRoot, 'studio.json'), JSON.stringify({ ...legacy, settings: { textModel: { provider: 'only' } } }), 'utf8');
    await expect(new StudioEngine({ rootDir: malformedRoot }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    const badV8Root = await freshRoot();
    const badV8 = { ...legacy, version: 8, roles: [{ ...legacy.roles[0], model: { provider: 'only' } }] };
    await writeFile(path.join(badV8Root, 'studio.json'), JSON.stringify(badV8), 'utf8');
    await expect(new StudioEngine({ rootDir: badV8Root }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
  });

  it('reports corrupt Skill stable pointers without mutating state', async () => {
    const root = await freshRoot();
    const data: any = createSeedData('2026-03-03T08:00:00.000Z');
    data.skills[0].versions = [];
    data.skills[0].stableHistory = [1, 2];
    await writeFile(path.join(root, 'studio.json'), JSON.stringify(data), 'utf8');
    const engine = new StudioEngine({ rootDir: root });
    await expect(resultOf(engine, 'skill.publish', { skillId: data.skills[0].id })).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    await expect(resultOf(engine, 'skill.rollback', { skillId: data.skills[0].id })).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    const folder = makeSkillFolder('source-check', '更新', '# 更新\n\n- 内容。');
    await expect(resultOf(engine, 'skill.upload', { files: folder })).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    expect((await engine.snapshot()).skills[0].versions).toEqual([]);
  });

  it('reports execution catalog failures without breaking the snapshot', async () => {
    const rootDir = await freshRoot();
    const unavailable = new StudioEngine({ rootDir });
    expect((await unavailable.snapshot()).executionCatalog?.environments[0]).toMatchObject({ available: false });
    const throwing = new StudioEngine({ rootDir: await freshRoot(), execution: { async catalog() { throw new Error('目录炸了'); } } });
    const catalog = (await throwing.snapshot()).executionCatalog!;
    expect(catalog.environments[0].available).toBe(false);
    expect(catalog.environments[0].message).toContain('目录炸了');
  });

  it('applies optional execution catalog from a bridge', async () => {
    const { engine } = await manualEngine({ execution: deterministicExecutionBridge() });
    const snapshot = await engine.snapshot();
    expect(snapshot.executionCatalog?.environments[0].available).toBe(true);
  });
});

describe('StudioEngine model, role and channel operations', () => {
  it('reads the DSH model catalog and saves a Bot model with reasoning metadata', async () => {
    const { engine } = await manualEngine();
    expect(await resultOf(engine, 'model.catalog', {})).toMatchObject({ available: false, providers: [] });
    const { engine: llmEngine } = await manualEngine({ llm: deterministicLlm() });
    expect((await resultOf<any>(llmEngine, 'model.catalog', {})).providers[0]).toMatchObject({
      id: 'test',
      models: [{ id: 'deterministic', reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'high' } }],
    });
    const { engine: throwing } = await manualEngine({ llm: { async catalog() { throw new Error('目录失败'); } } });
    await expect(throwing.dispatch({ type: 'model.catalog' })).rejects.toThrow('目录失败');
    await expect(throwing.dispatch({ type: 'model.text.save', payload: { provider: 'p', model: 'm' } })).rejects.toMatchObject({ code: 'UNKNOWN_ACTION' });

    await resultOf(throwing, 'role.save', {
      roleId: 'role-llm-research',
      model: { provider: ' p ', model: ' m ', label: '', reasoningEffort: ' high ', reasoningLabel: ' High ' },
    });
    let role = (await throwing.snapshot()).roles.find(item => item.id === 'role-llm-research')!;
    expect(role.model).toEqual({ provider: 'p', model: 'm', label: 'm', reasoningEffort: 'high', reasoningLabel: 'High' });
    await resultOf(throwing, 'role.save', { roleId: role.id, description: '只改简介', model: undefined });
    role = (await throwing.snapshot()).roles.find(item => item.id === role.id)!;
    expect(role.model?.reasoningEffort).toBe('high');
    await resultOf(throwing, 'role.save', { roleId: role.id, model: { provider: 'p', model: 'm', label: '模型 M', reasoningLabel: 'ignored' } });
    expect((await throwing.snapshot()).roles.find(item => item.id === role.id)!.model).toEqual({ provider: 'p', model: 'm', label: '模型 M' });
    await resultOf(throwing, 'role.save', { roleId: role.id, model: null });
    expect((await throwing.snapshot()).roles.find(item => item.id === role.id)!.model).toBeNull();
    const invalid: any[] = [
      'bad',
      { provider: ' ', model: 'm' },
      { provider: 'p', model: '' },
      { provider: 'p', model: 'm', reasoningEffort: 7 },
      { provider: 'p', model: 'm', reasoningEffort: 'x'.repeat(81) },
    ];
    for (const model of invalid) {
      await expect(resultOf(throwing, 'role.save', { roleId: role.id, model })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    }
  });

  it('creates, updates and deletes domain roles with validation', async () => {
    const f = await fixture();
    const created = await resultOf<{ roleId: string; revision: number }>(f.engine, 'role.save', {
      name: '  数据工程  ',
      description: '把数据平台的工程实践写清楚。',
      instructions: '你是数据工程领域的协作 Bot。',
      skillIds: ['skill-source-check', 'skill-source-check', 'skill-review-gate', 42],
      execution: { environmentId: 'dsh', agentId: 'researcher' },
    });
    expect(created).toMatchObject({ revision: 1 });
    const createdRole = (await f.engine.snapshot()).roles.find(role => role.id === created.roleId)!;
    expect(createdRole).toMatchObject({
      name: '数据工程', description: '把数据平台的工程实践写清楚。', instructions: '你是数据工程领域的协作 Bot。',
      skillIds: ['skill-source-check', 'skill-review-gate'], execution: { environmentId: 'dsh', agentId: 'researcher' },
    });

    const updated = await resultOf<{ revision: number }>(f.engine, 'role.save', {
      id: created.roleId, description: '新的简介', execution: { agentId: '   ' }, skillIds: [],
    });
    expect(updated.revision).toBe(2);
    const afterUpdate = (await f.engine.snapshot()).roles.find(role => role.id === created.roleId)!;
    expect(afterUpdate).toMatchObject({ name: '数据工程', description: '新的简介', instructions: '你是数据工程领域的协作 Bot。', skillIds: [], execution: { environmentId: 'dsh', agentId: null } });
    const longDescription = '长'.repeat(200);
    await resultOf(f.engine, 'role.save', { roleId: created.roleId, description: longDescription });
    expect((await f.engine.snapshot()).roles.find(role => role.id === created.roleId)!.description).toHaveLength(160);

    await expect(resultOf(f.engine, 'role.save', { description: '缺名称' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'role.save', { name: '缺设定' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'role.save', { name: '坏 Skill', instructions: 'x', skillIds: ['missing'] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'role.save', { name: '坏环境', instructions: 'x', execution: { environmentId: 'claude-code', agentId: null } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'role.save', { name: '坏 Agent', instructions: 'x', execution: { agentId: 'a'.repeat(121) } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'role.save', { roleId: 'role_missing', name: '更新不存在' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    await resultOf(f.engine, 'role.delete', { roleId: created.roleId });
    expect((await f.engine.snapshot()).roles.some(role => role.id === created.roleId)).toBe(false);
    await expect(resultOf(f.engine, 'role.delete', { roleId: created.roleId })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'role.delete', {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    // Leave exactly one and then refuse to delete the final role.
    const initial = (await f.engine.snapshot()).roles;
    for (const role of initial.slice(1)) await resultOf(f.engine, 'role.delete', { roleId: role.id });
    await expect(resultOf(f.engine, 'role.delete', { roleId: initial[0].id })).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('creates, updates and deletes channels while keeping the last channel', async () => {
    const f = await fixture();
    const created = await resultOf<{ channelId: string; revision: number }>(f.engine, 'channel.save', {
      name: '  公众号深度  ', platform: '微信公众号', format: '长文', context: '读者愿意读完整论证。', color: '#123456',
    });
    expect(created.revision).toBe(1);
    const saved = (await f.engine.snapshot()).channels.find(channel => channel.id === created.channelId)!;
    expect(saved).toMatchObject({ name: '公众号深度', platform: '微信公众号', format: '长文', context: '读者愿意读完整论证。', color: '#123456' });
    const updated = await resultOf<{ revision: number }>(f.engine, 'channel.save', { channelId: created.channelId, name: '新名字', color: '   ' });
    expect(updated.revision).toBe(2);
    const afterUpdate = (await f.engine.snapshot()).channels.find(channel => channel.id === created.channelId)!;
    expect(afterUpdate).toMatchObject({ name: '新名字', platform: '微信公众号', color: '#123456' });

    await expect(resultOf(f.engine, 'channel.save', { platform: 'x', format: 'x', context: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'channel.save', { name: 'x', platform: 'x', format: 'x', context: 'x', id: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'channel.save', { name: ' ', platform: 'x', format: 'x', context: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await resultOf(f.engine, 'channel.delete', { channelId: created.channelId });
    await expect(resultOf(f.engine, 'channel.delete', { channelId: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'channel.delete', {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const rest = (await f.engine.snapshot()).channels;
    for (const channel of rest.slice(1)) await resultOf(f.engine, 'channel.delete', { channelId: channel.id });
    await expect(resultOf(f.engine, 'channel.delete', { channelId: rest[0].id })).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('rejects unknown actions and preserves state on failed dispatch', async () => {
    const f = await fixture();
    const before = await f.engine.snapshot();
    await expect(f.engine.dispatch({ type: 'project.create', payload: {} })).rejects.toMatchObject({ code: 'UNKNOWN_ACTION' });
    await expect(f.engine.dispatch({ type: 'role.save', payload: { name: '', instructions: '' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(await f.engine.snapshot()).toEqual(before);
    expect(errorMessage(new Error('boom'))).toBe('boom');
    expect(errorMessage('plain')).toBe('plain');
  });
});

describe('StudioEngine Skill lifecycle and Agent save path', () => {
  it('publishes a draft, tracks history and rolls back to the previous stable version', async () => {
    const f = await fixture();
    const before = (await f.engine.snapshot()).skills.find(skill => skill.id === 'skill-source-check')!;
    const published = await resultOf<{ version: number }>(f.engine, 'skill.publish', { skillId: before.id });
    expect(published.version).toBe(2);
    let saved = (await f.engine.snapshot()).skills.find(skill => skill.id === before.id)!;
    expect(saved).toMatchObject({ stableVersion: 2, stableHistory: [1, 2] });
    expect(saved.versions.map(version => version.version)).toEqual([1, 2]);
    expect(saved.versions[1].note).toBe('发布新版本');
    expect(saved.versions[1].files).toEqual(saved.draftFiles);
    await expect(resultOf(f.engine, 'skill.publish', { skillId: before.id })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    const nextFiles = makeSkillFolder(
      'source-check',
      '更新后的核查方法；在发布前核对事实时使用。',
      '# 来源核查\n\n新的稳定核查方法。\n\n- 增加可核对的时间。',
      [{ path: 'references/dates.md', content: '# 日期记录\n\n- 记录每一条来源的时间。' }],
    );
    const notePublished = await resultOf<{ version: number }>(f.engine, 'skill.agentSave', { skillId: before.id, files: nextFiles });
    expect(notePublished).toEqual({ skillId: before.id, created: false, slug: 'source-check' });
    await resultOf(f.engine, 'skill.publish', { skillId: before.id, note: ' 加入时间线 ' });
    saved = (await f.engine.snapshot()).skills.find(skill => skill.id === before.id)!;
    expect(saved.versions[2].note).toBe('加入时间线');

    const rollback = await resultOf<{ version: number }>(f.engine, 'skill.rollback', { skillId: before.id });
    expect(rollback.version).toBe(2);
    saved = (await f.engine.snapshot()).skills.find(skill => skill.id === before.id)!;
    expect(saved.stableVersion).toBe(2);
    expect(saved.stableHistory).toEqual([1, 2]);
    expect(saved.draftFiles).toEqual(saved.versions.find(version => version.version === 2)!.files);
    await resultOf(f.engine, 'skill.rollback', { skillId: before.id });
    await expect(resultOf(f.engine, 'skill.rollback', { skillId: before.id })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(resultOf(f.engine, 'skill.publish', { skillId: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'skill.publish', {})).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('refuses to delete a Skill bound to a role and allows deleting an unbound Skill', async () => {
    const f = await fixture();
    await expect(resultOf(f.engine, 'skill.delete', { skillId: 'skill-source-check' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await resultOf(f.engine, 'role.save', { roleId: 'role-llm-research', skillIds: [] });
    await resultOf(f.engine, 'role.save', { roleId: 'role-cloud-native', skillIds: [] });
    await resultOf(f.engine, 'role.save', { roleId: 'role-ai-product', skillIds: [] });
    await resultOf(f.engine, 'role.save', { roleId: 'role-software-architecture', skillIds: [] });
    const created = await resultOf<{ skillId: string; slug: string }>(f.engine, 'skill.agentSave', {
      slug: 'new-method',
      name: '新方法',
      category: '写作',
      files: makeSkillFolder('new-method', '用于测试的新方法；在测试场景使用。', '# 新方法\n\n- 先问目标。'),
    });
    expect(created.slug).toBe('new-method');
    await resultOf(f.engine, 'skill.delete', { skillId: created.skillId });
    expect((await f.engine.snapshot()).skills.some(skill => skill.id === created.skillId)).toBe(false);
    await expect(resultOf(f.engine, 'skill.delete', { skillId: created.skillId })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('agentSave creates a stable v1 Skill and later only rewrites its draft', async () => {
    const f = await fixture();
    const firstFiles = makeSkillFolder(
      'reader-questions',
      '用五个问题检查文章是否值得写；在初稿自审时使用。',
      '# 读者问题清单\n\n1. 这能解决谁的什么问题？',
      [{ path: 'references/questions.md', content: '# 问题卡片\n\n- 谁最需要这份答案？' }],
    );
    const created = await resultOf<{ skillId: string; created: boolean; slug: string }>(f.engine, 'skill.agentSave', {
      slug: 'reader-questions', name: ' 读者问题清单 ', category: '', files: firstFiles,
    });
    expect(created.created).toBe(true);
    expect(created.slug).toBe('reader-questions');
    let saved = (await f.engine.snapshot()).skills.find(skill => skill.id === created.skillId)!;
    expect(saved).toMatchObject({
      slug: 'reader-questions', name: '读者问题清单', description: '用五个问题检查文章是否值得写；在初稿自审时使用。', category: '自定义', icon: 'skill', stableVersion: 1,
      stableHistory: [1],
    });
    expect(saved.draftFiles).toEqual(firstFiles);
    expect(saved.versions[0]).toMatchObject({ version: 1, note: '由 Agent 创建', files: firstFiles });
    expect(saved.versions[0].files.some(file => file.path === 'references/questions.md')).toBe(true);

    const nextFiles = makeSkillFolder(
      'reader-questions',
      '新的说明；在需要读者检查时使用。',
      '# 读者问题清单\n\n1. 这能解决谁的什么问题？\n2. 为什么现在重要？',
      [{ path: 'references/questions.md', content: '# 新问题卡片\n\n- 有没有具体读者？' }],
    );
    const updated = await resultOf<{ created: boolean }>(f.engine, 'skill.agentSave', {
      skillId: created.skillId, files: nextFiles, name: '新名称', category: '核实',
    });
    expect(updated.created).toBe(false);
    saved = (await f.engine.snapshot()).skills.find(skill => skill.id === created.skillId)!;
    expect(saved).toMatchObject({ name: '新名称', description: '新的说明；在需要读者检查时使用。', category: '核实', stableVersion: 1 });
    expect(skillMdOf(saved.draftFiles)).toContain('为什么现在重要');
    expect(skillMdOf(saved.versions[0].files)).not.toContain('为什么现在重要');
    expect(saved.draftFiles.some(file => file.path === 'references/questions.md')).toBe(true);

    const thirdFiles = makeSkillFolder('reader-questions', '新的说明；在需要读者检查时使用。', '# 读者问题清单\n\n1. 这能解决谁的什么问题？', []);
    await resultOf(f.engine, 'skill.agentSave', { skillId: created.skillId, files: thirdFiles });
    saved = (await f.engine.snapshot()).skills.find(skill => skill.id === created.skillId)!;
    expect(saved.name).toBe('新名称');
    expect(saved.category).toBe('核实');
    expect(saved.draftFiles.map(file => file.path)).toEqual(['SKILL.md']);
    await expect(resultOf(f.engine, 'skill.agentSave', { skillId: created.skillId, files: thirdFiles, name: '' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'skill.agentSave', { skillId: created.skillId, files: thirdFiles, slug: 'different-slug' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(resultOf(f.engine, 'skill.agentSave', { skillId: created.skillId })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await expect(resultOf(f.engine, 'skill.agentSave', { files: firstFiles })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'skill.agentSave', { slug: 'Bad_Slug', name: '缺正文', files: firstFiles })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'skill.agentSave', { slug: 'missing-body', name: '缺正文' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'skill.agentSave', { skillId: 'missing', files: firstFiles })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('StudioEngine two-stage creation: brief then confirmed execution', () => {
  it('starts a real-session brief launch, records context and passes role/skills/channels', async () => {
    const f = await fixture();
    const idea = '  想写一篇关于上下文工程的文章。\n背景：团队上下文越来越长。\n方向：讲清楚取舍。  ';
    const result = await startBrief(f, { idea, roleId: 'role-cloud-native', channelIds: ['x', 'x', 'bilibili', 'missing-throw'] }).catch((error: any) => error);
    // Unknown channel is rejected before launching.
    expect(result).toMatchObject({ code: 'VALIDATION_ERROR' });
    const ok = await startBrief(f, { idea, roleId: 'role-cloud-native', channelIds: ['x', 'x', 'bilibili'] });
    expect(ok.sessionId).toBeTruthy();
    const snapshot = await f.engine.snapshot();
    const record = snapshot.creations.find(item => item.id === ok.creationId)!;
    expect(record).toMatchObject({
      idea: idea.trim(), roleId: 'role-cloud-native', roleName: '云原生技术',
      channelIds: ['x', 'bilibili'], channelNames: ['X thread', 'B 站视频策划'],
      briefSessionId: ok.sessionId, briefAgentPreset: 'writer', brief: null,
    });
    expect(record.executionSessionId).toBeUndefined();
    expect(record.updatedAt).toBe(record.createdAt);
    expect(f.sessions.briefLaunches).toHaveLength(1);
    const call = f.sessions.briefLaunches[0];
    expect(call.idea).toBe(idea.trim());
    expect(call.role.id).toBe('role-cloud-native');
    expect(call.skills.map(skill => skill.id)).toEqual([
      'skill-image-generation', 'skill-video-generation', 'skill-audio-generation', 'skill-3d-generation',
      'skill-source-check', 'skill-editorial-angle', 'skill-xhs-voice', 'skill-review-gate', 'skill-cover-brief', 'skill-video-outline',
    ]);
    expect(call.channels.map(channel => channel.id)).toEqual(['x', 'bilibili']);
    expect(call).toMatchObject({ provider: 'test', model: 'deterministic', agentPreset: null });
  });

  it('validates brief launch inputs before calling the session bridge', async () => {
    const f = await fixture();
    await expect(startBrief(f, { idea: '   ' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(startBrief(f, { roleId: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(startBrief(f, { channelIds: [] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(startBrief(f, { channelIds: ['missing'] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(f.sessions.briefLaunches).toHaveLength(0);

    const defaults = deterministicAgentSessions();
    const defaultEngine = new StudioEngine({ rootDir: await freshRoot(), agentSessions: defaults });
    await resultOf(defaultEngine, 'creation.start', { idea: 'x', roleId: 'role-llm-research', channelIds: ['x'] });
    const defaultCall = defaults.briefLaunches[0];
    expect(defaultCall).not.toHaveProperty('provider');
    expect(defaultCall).not.toHaveProperty('model');
    expect(defaultCall).not.toHaveProperty('reasoningEffort');
    const noBridge = new StudioEngine({ rootDir: await freshRoot() });
    await expect(resultOf(noBridge, 'creation.start', { idea: 'x', roleId: 'role-llm-research', channelIds: ['x'] })).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
  });

  it('uses the current Bot model and reasoning for its brief, and can clear back to DSH defaults', async () => {
    const f = await fixture();
    await resultOf(f.engine, 'role.save', { roleId: 'role-llm-research', model: { ...TEST_REASONING_MODEL } });
    await startBrief(f);
    expect(f.sessions.briefLaunches[0]).toMatchObject({ provider: 'test', model: 'deterministic', reasoningEffort: 'high', agentPreset: null });
    await resultOf(f.engine, 'role.save', { roleId: 'role-llm-research', model: null });
    await startBrief(f);
    const defaultCall = f.sessions.briefLaunches[1];
    expect(defaultCall).not.toHaveProperty('provider');
    expect(defaultCall).not.toHaveProperty('model');
    expect(defaultCall).not.toHaveProperty('reasoningEffort');
    await resultOf(f.engine, 'role.save', {
      roleId: 'role-cloud-native',
      model: { provider: 'other', model: 'deterministic', label: 'Other', reasoningEffort: 'low', reasoningLabel: 'Low' },
    });
    await startBrief(f, { roleId: 'role-cloud-native' });
    expect(f.sessions.briefLaunches[2]).toMatchObject({ provider: 'other', model: 'deterministic', reasoningEffort: 'low' });
    expect(f.sessions.briefLaunches[0]).toMatchObject({ provider: 'test', model: 'deterministic', reasoningEffort: 'high' });
  });

  it('maps native brief launch errors to stable codes and writes no creation on failure', async () => {
    const f = await fixture();
    const before = await f.engine.snapshot();
    f.sessions.launchBrief = async () => { throw new AgentSessionError('preset 不可用', 'AGENT_PRESET_UNAVAILABLE'); };
    await expect(startBrief(f)).rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE', message: 'preset 不可用' });
    f.sessions.launchBrief = async () => { throw new Error('崩溃'); };
    await expect(startBrief(f)).rejects.toMatchObject({ code: 'MODEL_ERROR', message: expect.stringContaining('崩溃') });
    expect((await f.engine.snapshot()).creations).toEqual(before.creations);
  });

  it('saves Agent-submitted task briefs through the session id and supports updates', async () => {
    const f = await fixture();
    const started = await startBrief(f);
    const submitted = await resultOf<{ creationId: string; title: string }>(f.engine, 'brief.submit', {
      sessionId: started.sessionId, title: '  上下文工程不是拼提示词  ', content: '  # 任务书\n\n背景与目标……  ',
    });
    expect(submitted).toEqual({ creationId: started.creationId, title: '上下文工程不是拼提示词' });
    let record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record.brief).toMatchObject({ title: '上下文工程不是拼提示词', content: '# 任务书\n\n背景与目标……' });
    expect(record.brief?.submittedAt).toBe(record.updatedAt);
    await resultOf(f.engine, 'brief.submit', { sessionId: started.sessionId, title: '更新后的标题', content: '更新后的内容' });
    record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record.brief).toMatchObject({ title: '更新后的标题', content: '更新后的内容' });

    await expect(resultOf(f.engine, 'brief.submit', { sessionId: 'not-our-session', title: 't', content: 'c' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'brief.submit', { sessionId: started.sessionId, title: ' ', content: 'c' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'brief.submit', { sessionId: started.sessionId, title: 't', content: ' ' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'brief.submit', { title: 't', content: 'c' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('does not start execution until the user confirms, and uses the edited brief plus current role/skills', async () => {
    const f = await fixture();
    const started = await startBrief(f);
    expect(f.sessions.executionLaunches).toHaveLength(0);
    await resultOf(f.engine, 'brief.submit', { sessionId: started.sessionId, title: '原任务书', content: '原任务书正文' });
    expect(f.sessions.executionLaunches).toHaveLength(0);

    // Changes after the brief was generated must be reflected in the execution context.
    await resultOf(f.engine, 'role.save', { roleId: 'role-llm-research', instructions: '更新后的领域设定。', execution: { agentId: 'researcher' }, model: { ...TEST_REASONING_MODEL } });
    await resultOf(f.engine, 'skill.agentSave', {
      skillId: 'skill-source-check',
      files: makeSkillFolder('source-check', '更新后的核查方法；在发布前使用。', '# 来源核查\n\n新的稳定核查方法。'),
    });
    await resultOf(f.engine, 'skill.publish', { skillId: 'skill-source-check', note: '确认后的版本' });

    const executed = await resultOf<{ creationId: string; sessionId: string }>(f.engine, 'creation.execute', {
      creationId: started.creationId, title: '我改过的任务书', content: '我确认并修改后的任务书正文。',
    });
    expect(executed.creationId).toBe(started.creationId);
    expect(executed.sessionId).toMatch(/^creator-studio-test-/);
    const record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record).toMatchObject({
      brief: { title: '我改过的任务书', content: '我确认并修改后的任务书正文。' },
      executionSessionId: executed.sessionId, executionAgentPreset: 'researcher',
    });
    expect(record.executedAt).toBeTruthy();
    expect(f.sessions.executionLaunches).toHaveLength(1);
    const call = f.sessions.executionLaunches[0];
    expect(call.brief).toEqual({ title: '我改过的任务书', content: '我确认并修改后的任务书正文。' });
    expect(call.idea).toContain('上下文工程');
    expect(call.role.instructions).toBe('更新后的领域设定。');
    expect(call.role.execution.agentId).toBe('researcher');
    expect(call.skills.find(skill => skill.id === 'skill-source-check')?.stableVersion).toBe(2);
    expect(call).toMatchObject({ provider: 'test', model: 'deterministic', reasoningEffort: 'high', agentPreset: 'researcher' });

    await expect(resultOf(f.engine, 'creation.execute', { creationId: started.creationId, title: '再次', content: '再次' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(resultOf(f.engine, 'brief.submit', { sessionId: started.sessionId, title: '再改', content: '再改' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('validates execution inputs and handles missing role/channel/bridge', async () => {
    const f = await fixture();
    const started = await startBrief(f);
    await resultOf(f.engine, 'brief.submit', { sessionId: started.sessionId, title: '任务书', content: '任务书正文' });
    await expect(resultOf(f.engine, 'creation.execute', { creationId: 'missing', title: 't', content: 'c' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(resultOf(f.engine, 'creation.execute', { creationId: started.creationId, title: ' ', content: 'c' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'creation.execute', { creationId: started.creationId, title: 't', content: '' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(resultOf(f.engine, 'creation.execute', { title: 't', content: 'c' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    // A separate creation whose role is deleted later cannot execute.
    const second = await startBrief(f, { roleId: 'role-software-architecture' });
    await resultOf(f.engine, 'role.delete', { roleId: 'role-software-architecture' });
    await expect(resultOf(f.engine, 'creation.execute', { creationId: second.creationId, title: 't', content: 'c' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    // Delete a channel selected by a third creation after starting it.
    const third = await startBrief(f, { roleId: 'role-ai-product', channelIds: ['bilibili'] });
    await resultOf(f.engine, 'channel.delete', { channelId: 'bilibili' });
    await expect(resultOf(f.engine, 'creation.execute', { creationId: third.creationId, title: 't', content: 'c' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    // Bridge missing at confirm time.
    const withoutBridge = new StudioEngine({ rootDir: f.dir });
    await expect(resultOf(withoutBridge, 'creation.execute', { creationId: started.creationId, title: 't', content: 'c' })).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
  });

  it('maps execution launch errors and leaves the creation ready for retry', async () => {
    const f = await fixture();
    const started = await startBrief(f);
    await resultOf(f.engine, 'brief.submit', { sessionId: started.sessionId, title: '任务书', content: '正文' });
    f.sessions.launchExecution = async () => { throw new AgentSessionError('首轮启动失败', 'SESSION_START_FAILED'); };
    await expect(resultOf(f.engine, 'creation.execute', { creationId: started.creationId, title: '任务书', content: '正文' })).rejects.toMatchObject({ code: 'SESSION_START_FAILED' });
    f.sessions.launchExecution = async () => { throw new Error('连接中断'); };
    await expect(resultOf(f.engine, 'creation.execute', { creationId: started.creationId, title: '任务书', content: '正文' })).rejects.toMatchObject({ code: 'MODEL_ERROR' });
    const record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record.executionSessionId).toBeUndefined();
    expect(record.brief).toBeTruthy();
  });

  it('starts a Skill authoring session for new and existing Skills and maps errors', async () => {
    const f = await fixture();
    const newSession = await resultOf<any>(f.engine, 'skill.authoring.start', {});
    expect(newSession.sessionId).toMatch(/^creator-studio-test-/);
    expect(newSession.skillId).toBeUndefined();
    expect(f.sessions.authoringLaunches[0].skill).toBeUndefined();
    expect(f.sessions.authoringLaunches[0]).toMatchObject({ agentPreset: null });
    expect(f.sessions.authoringLaunches[0]).not.toHaveProperty('provider');
    expect(f.sessions.authoringLaunches[0]).not.toHaveProperty('model');

    const existing = await resultOf<any>(f.engine, 'skill.authoring.start', { skillId: 'skill-xhs-voice' });
    expect(existing.skillId).toBe('skill-xhs-voice');
    expect(f.sessions.authoringLaunches[1].skill?.name).toBe('小红书语感');
    await expect(resultOf(f.engine, 'skill.authoring.start', { id: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    f.sessions.launchSkillAuthoring = async () => { throw new AgentSessionError('暂无模型', 'MODEL_UNAVAILABLE'); };
    await expect(resultOf(f.engine, 'skill.authoring.start', {})).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    f.sessions.launchSkillAuthoring = async () => { throw new Error('无法启动'); };
    await expect(resultOf(f.engine, 'skill.authoring.start', {})).rejects.toMatchObject({ code: 'MODEL_ERROR' });

    const noBridge = new StudioEngine({ rootDir: await freshRoot() });
    await expect(resultOf(noBridge, 'skill.authoring.start', {})).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
  });
});
