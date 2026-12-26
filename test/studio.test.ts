import { afterEach, describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { StudioEngine, errorMessage } from '../src/host/studio';
import { AgentSessionError } from '../src/host/agent-session';
import { StudioDatabase } from '../src/host/db/studio-db';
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
import { mutateStudioDb, readStudioDb, writeStudioDb } from './sqlite-helpers';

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
    ...overrides,
  });
}

describe('StudioEngine terminal SQLite seed and persistence', () => {
  it('seeds five built-in Bots and eight Skills without Platform data', async () => {
    const f = await fixture();
    const snapshot = await f.engine.snapshot();
    expect(snapshot).not.toHaveProperty('version');
    expect(snapshot).not.toHaveProperty('memories');
    expect(snapshot.roles.map(role => role.name)).toEqual(['大模型研究', '云原生技术', 'AI 产品与创业', '软件工程与架构', 'Agent Harness研究员']);
    expect(snapshot.roles.slice(0, 4).every(role => !('skills' in role) && role.skillIds.length === 1 && role.skillIds[0] === 'skill-review-gate')).toBe(true);
    expect(snapshot.roles[4].skillIds).toEqual(['skill_3a0a08e6cb26', 'skill_2cd28bd76430', 'skill-image-generation']);
    expect(snapshot.roles.every(role => role.model?.provider === 'test' && role.model.model === 'deterministic')).toBe(true);
    expect(snapshot.skills.map(skill => skill.name)).toEqual(['B 站视频策划', '审稿红线', '小红书发布合规与限流应对', '链接深读 · 小红书图文', '图像生成', '视频生成', '音频生成', '3D 生成']);
    expect(snapshot.skills.filter(skill => skill.category === '格式').map(skill => skill.slug)).toEqual(['bilibili-video-plan']);
    expect(snapshot.roles.slice(0, 4).every(role => role.skillIds.length === 1 && role.skillIds.every(id => id === 'skill-review-gate'))).toBe(true);
    expect(snapshot).not.toHaveProperty('channels');
    expect(snapshot).not.toHaveProperty('settings');
    expect(snapshot.creations).toEqual([]);
    expect(snapshot.conversations).toEqual([]);
    expect(snapshot.activeConversationId).toBeNull();
    expect(snapshot.pendingAttachments).toEqual([]);
    expect(snapshot.executionCatalog?.environments[0].agents.length).toBeGreaterThan(0);

    const saved = readStudioDb(f.dir);
    expect(saved).not.toHaveProperty('version');
    expect(saved).not.toHaveProperty('memories');
    expect(saved).not.toHaveProperty('settings');
    expect(saved.roles).toHaveLength(5);
    expect(saved.skills).toHaveLength(8);
    expect(saved).not.toHaveProperty('channels');
    expect(saved.roles.every((role: any) => role.model?.provider === 'test')).toBe(true);
    expect(saved.creations).toEqual([]);
    expect(saved.conversations).toEqual([]);
    expect(saved.activeConversationId).toBeNull();
    expect(saved.pendingAttachments).toEqual([]);
    expect(saved.executionCatalog).toBeUndefined();
    for (const retired of ['projects', 'workflows', 'runs', 'models', 'activities', 'exports', 'media', 'launches']) {
      expect(saved).not.toHaveProperty(retired);
    }
    expect(existsSync(path.join(f.dir, 'studio.db'))).toBe(true);
    expect(existsSync(path.join(f.dir, 'studio.json'))).toBe(false);
  });

  it('snapshots are isolated clones and a new engine reloads persisted state', async () => {
    const f = await fixture();
    const first = await f.engine.snapshot();
    first.roles[0].name = '被调用方改动';
    const review = first.skills.find(skill => skill.id === 'skill-review-gate')!;
    review.draftFiles = [{ ...review.draftFiles[0], content: '被改动' }];
    const second = await f.engine.snapshot();
    expect(second.roles[0].name).toBe('大模型研究');
    const secondReview = second.skills.find(skill => skill.id === 'skill-review-gate')!;
    expect(skillMdOf(secondReview.draftFiles)).toContain('核心判断缺失');
    expect(secondReview.draftFiles.some(file => file.path === 'references/red-lines.md')).toBe(true);

    await f.engine.dispatch({ type: 'role.save', payload: { roleId: 'role-ai-product', description: '更新后的领域简介' } });
    const reloaded = new StudioEngine({ rootDir: f.dir });
    const after = await reloaded.snapshot();
    expect(after.roles.find(role => role.id === 'role-ai-product')?.description).toBe('更新后的领域简介');
    expect(after.roles.find(role => role.id === 'role-ai-product')?.model).toEqual(TEST_TEXT_MODEL);
  });

  it('serializes concurrent dispatches and snapshot waits for queued writes', async () => {
    const f = await fixture();
    await f.engine.snapshot();
    const pending = f.engine.dispatch({ type: 'role.save', payload: { name: '并发 Bot', description: '测试并发', instructions: '先给判断。' } });
    const snapshot = await f.engine.snapshot();
    expect(snapshot.roles.some(role => role.name === '并发 Bot')).toBe(true);
    await pending;
    const [a, b] = await Promise.all([
      f.engine.dispatch({ type: 'role.save', payload: { name: '并发 B', description: '直接。', instructions: '先给判断。' } }),
      f.engine.dispatch({ type: 'role.save', payload: { name: '并发 C', description: '具体。', instructions: '先给判断。' } }),
    ]);
    const after = await f.engine.snapshot();
    expect(after.roles.some(role => role.name === '并发 B')).toBe(true);
    expect(after.roles.some(role => role.name === '并发 C')).toBe(true);
    expect(a.snapshot.roles).not.toBe(b.snapshot.roles);
  });

  it('uses an injected makeId and default makeId when saving new records', async () => {
    const rootDir = await freshRoot();
    let seq = 0;
    const engine = new StudioEngine({ rootDir, makeId: prefix => `${prefix}_${++seq}` });
    const role = await resultOf<{ roleId: string }>(engine, 'role.save', { name: '新领域', description: '', instructions: '你是这个领域的协作 Bot。' });
    expect(role.roleId).toBe('role_1');
    const skill = await resultOf<{ skillId: string }>(engine, 'skill.agentSave', {
      slug: 'new-method', name: '新方法', category: '核实',
      files: makeSkillFolder('new-method', '用于 makeId 测试的新方法；在核对结果时使用。', '# 新方法\n\n- 先核实，再下判断。'),
    });
    expect(skill.skillId).toBe('skill_2');
    const root2 = await freshRoot();
    const defaultEngine = new StudioEngine({ rootDir: root2 });
    const snapshot = await defaultEngine.snapshot();
    expect(snapshot).not.toHaveProperty('version');
    expect(snapshot).not.toHaveProperty('memories');
    expect(snapshot.roles.slice(0, 4).every(role => role.model === null)).toBe(true);
    expect(snapshot.roles[4].model?.model).toBe('deepseek-v4-1-flash-261214');
    expect(snapshot).not.toHaveProperty('settings');
  });

  it('ignores legacy studio.json (valid or malformed) and seeds the terminal studio.db directly', async () => {
    const now = '2026-03-03T08:00:00.000Z';
    const root = await freshRoot();
    const legacyFile = path.join(root, 'studio.json');
    const legacy = {
      version: 9,
      roles: [],
      skills: [],
      creations: [{
        id: 'legacy-creation', idea: '旧任务', roleId: 'role-llm-research', roleName: '大模型研究',
        attachments: [], briefSessionId: 'legacy-session',
        briefAgentPreset: null, brief: null, createdAt: now, updatedAt: now,
      }],
      creationDraft: null,
      mainConversations: [],
      activeMainConversationId: null,
      jobs: [],
      approvals: [],
      memories: [{ id: 'legacy-memory' }],
    };
    await writeFile(legacyFile, JSON.stringify(legacy), 'utf8');

    const snapshot = await new StudioEngine({ rootDir: root }).snapshot();
    expect(snapshot.roles.map(role => role.id)).toEqual(['role-llm-research', 'role-cloud-native', 'role-ai-product', 'role-software-architecture', 'role_116735304fb1']);
    expect(snapshot.skills).toHaveLength(8);
    expect(snapshot).not.toHaveProperty('channels');
    expect(snapshot.creations).toEqual([]);
    expect(snapshot).not.toHaveProperty('version');
    expect(snapshot).not.toHaveProperty('memories');
    expect(snapshot.conversations).toEqual([]);
    expect(snapshot.activeConversationId).toBeNull();
    expect(snapshot.pendingAttachments).toEqual([]);

    expect(existsSync(path.join(root, 'studio.db'))).toBe(true);
    const stored = readStudioDb(root);
    expect(stored.creations).toEqual([]);
    expect(stored.roles).toHaveLength(5);
    const legacyAfter = JSON.parse(await readFile(legacyFile, 'utf8'));
    expect(legacyAfter.creations[0].id).toBe('legacy-creation');

    const malformedRoot = await freshRoot();
    await writeFile(path.join(malformedRoot, 'studio.json'), '{bad json', 'utf8');
    const malformed = await new StudioEngine({ rootDir: malformedRoot }).snapshot();
    expect(malformed.creations).toEqual([]);
    expect(malformed.roles).toHaveLength(5);
  });

  it('reports corrupt database files and unopenable database paths with CORRUPT_STATE', async () => {
    const corrupt = await freshRoot();
    await writeFile(path.join(corrupt, 'studio.db'), 'this is not a SQLite database', 'utf8');
    await expect(new StudioEngine({ rootDir: corrupt }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });

    const unopenable = await freshRoot();
    await mkdir(path.join(unopenable, 'studio.db'));
    await expect(new StudioEngine({ rootDir: unopenable }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
  });

  it('rejects terminal SQLite rows that violate the StudioData schema', async () => {
    const now = '2026-03-03T08:00:00.000Z';
    const data = createSeedData(now);
    data.conversations = [{
      id: 'conversation-corrupt', botId: 'role-llm-research', title: '损坏对话', titleEdited: false,
      sessionId: 'session-corrupt', agentPreset: null, createdAt: now, updatedAt: now, lastActiveAt: now,
    }];
    data.activeConversationId = 'conversation-corrupt';
    const variants: Array<{ name: string; corrupt: (root: string) => void }> = [
      {
        name: 'conversations.bot_id',
        corrupt: root => mutateStudioDb(root, database => {
          database.sqlite.prepare('UPDATE conversations SET bot_id = ? WHERE id = ?').run('missing-bot', 'conversation-corrupt');
        }),
      },
      {
        name: 'skills.versions',
        corrupt: root => mutateStudioDb(root, database => {
          database.sqlite.prepare('UPDATE skills SET versions = ? WHERE id = ?').run('{not json', 'skill-review-gate');
        }),
      },
    ];
    for (const variant of variants) {
      const root = await freshRoot();
      writeStudioDb(root, structuredClone(data));
      variant.corrupt(root);
      await expect(new StudioEngine({ rootDir: root }).snapshot(), variant.name).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    }
  });

  it('round-trips optional creation fields and a null Bot model through SQLite', async () => {
    const now = '2026-03-03T08:00:00.000Z';
    const data = createSeedData(now);
    data.roles[0].model = null;
    data.roles[1].model = { provider: 'test', model: 'deterministic', label: '确定性模型' };
    data.conversations = [
      { id: 'conv0', botId: 'role-llm-research', title: '对话 0', titleEdited: false, sessionId: '', agentPreset: null, createdAt: now, updatedAt: now, lastActiveAt: now },
      { id: 'conv1', botId: 'role-llm-research', title: '对话 1', titleEdited: false, sessionId: 's1', agentPreset: 'writer', createdAt: now, updatedAt: now, lastActiveAt: now },
    ];
    data.activeConversationId = 'conv0';
    data.creations = [
      { id: 'c0', conversationId: 'conv0', idea: 'i', roleId: 'role-llm-research', roleName: '大模型研究', attachments: [], brief: null, createdAt: now, updatedAt: now },
      { id: 'c1', conversationId: 'conv1', idea: 'i', roleId: 'role-llm-research', roleName: '大模型研究', attachments: [], brief: { title: 't', content: 'x', submittedAt: now }, createdAt: now, updatedAt: now, executedAt: now, completedAt: now },
    ];
    const root = await freshRoot();
    writeStudioDb(root, data);

    const stored = readStudioDb(root);
    expect(stored.roles[0].model).toBeNull();
    expect(stored.roles[1].model).toEqual({ provider: 'test', model: 'deterministic', label: '确定性模型' });
    expect(stored.creations).toHaveLength(2);
    expect(stored.creations[0]).not.toHaveProperty('executedAt');
    expect(stored.creations[1]).toMatchObject({
      brief: { title: 't', content: 'x', submittedAt: now },
      conversationId: 'conv1', executedAt: now, completedAt: now,
    });
    expect(stored.conversations).toHaveLength(2);

    const snapshot = await new StudioEngine({ rootDir: root }).snapshot();
    expect(snapshot.creations).toHaveLength(2);
    expect(snapshot.roles[0].model).toBeNull();
    expect(snapshot.roles[1].model).toEqual({ provider: 'test', model: 'deterministic', label: '确定性模型' });
    expect(snapshot.creations[1]).toMatchObject({
      brief: { title: 't', content: 'x', submittedAt: now },
      conversationId: 'conv1', executedAt: now, completedAt: now,
    });
  });

  it('reports corrupt Skill stable pointers without mutating SQLite state', async () => {
    const root = await freshRoot();
    const data = createSeedData('2026-03-03T08:00:00.000Z');
    data.skills[0].versions = [];
    data.skills[0].stableHistory = [1, 2];
    writeStudioDb(root, data);
    const engine = new StudioEngine({ rootDir: root });
    await expect(resultOf(engine, 'skill.publish', { skillId: data.skills[0].id })).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    await expect(resultOf(engine, 'skill.rollback', { skillId: data.skills[0].id })).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    const folder = makeSkillFolder('bilibili-video-plan', '更新', '# 更新\n\n- 内容。');
    await expect(resultOf(engine, 'skill.upload', { files: folder })).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    expect((await engine.snapshot()).skills[0].versions).toEqual([]);
    expect(readStudioDb(root).skills[0].versions).toEqual([]);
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

describe('StudioEngine database shutdown lifecycle', () => {
  it('closes its SQLite handle so the database can be reopened in DELETE journal mode', async () => {
    const rootDir = await freshRoot();
    const engine = new StudioEngine({ rootDir });
    const opened = await engine.snapshot();
    expect(opened.roles.length).toBeGreaterThan(0);

    engine.close();
    engine.close();
    await expect(engine.snapshot()).rejects.toMatchObject({ code: 'INVALID_STATE' });

    const raw = new Database(path.join(rootDir, 'studio.db'));
    try {
      expect(raw.pragma('journal_mode = DELETE', { simple: true })).toBe('delete');
    } finally {
      raw.close();
    }

    const reopened = new StudioEngine({ rootDir });
    const snapshot = await reopened.snapshot();
    expect(snapshot.roles.length).toBe(opened.roles.length);
    reopened.close();
  });

  it('closes the half-open connection when StudioDatabase initialization fails', async () => {
    const rootDir = await freshRoot();
    const file = path.join(rootDir, 'studio.db');
    const seed = new Database(file);
    seed.pragma('user_version = 1');
    seed.close();

    expect(() => new StudioDatabase(rootDir)).toThrow(/不支持的本地数据库版本/);

    const probe = new Database(file);
    try {
      expect(probe.pragma('journal_mode = DELETE', { simple: true })).toBe('delete');
    } finally {
      probe.close();
    }
  });
});

describe('StudioEngine model and role operations', () => {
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
      skillIds: ['skill-review-gate', 'skill-review-gate', 'skill-bilibili-plan'],
      execution: { environmentId: 'dsh', agentId: 'researcher' },
    });
    expect(created).toMatchObject({ revision: 1 });
    const createdRole = (await f.engine.snapshot()).roles.find(role => role.id === created.roleId)!;
    expect(createdRole).toMatchObject({
      name: '数据工程', description: '把数据平台的工程实践写清楚。', instructions: '你是数据工程领域的协作 Bot。',
      skillIds: ['skill-review-gate', 'skill-bilibili-plan'], execution: { environmentId: 'dsh', agentId: 'researcher' },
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

    await expect(resultOf(f.engine, 'role.save', { name: '坏 Skill 类型', instructions: 'x', skillIds: ['skill-review-gate', 42] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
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
    const before = (await f.engine.snapshot()).skills.find(skill => skill.id === 'skill-review-gate')!;
    const secondFiles = makeSkillFolder(
      'review-redlines',
      before.description,
      '# 审稿红线\n\n第二版审稿方法。\n\n- 逐项核对来源与边界。',
    );
    const savedDraft = await resultOf<{ skillId: string; created: boolean; slug: string }>(f.engine, 'skill.agentSave', { skillId: before.id, files: secondFiles });
    expect(savedDraft).toEqual({ skillId: before.id, created: false, slug: 'review-redlines' });
    const published = await resultOf<{ version: number }>(f.engine, 'skill.publish', { skillId: before.id });
    expect(published.version).toBe(2);
    let saved = (await f.engine.snapshot()).skills.find(skill => skill.id === before.id)!;
    expect(saved).toMatchObject({ stableVersion: 2, stableHistory: [1, 2] });
    expect(saved.versions.map(version => version.version)).toEqual([1, 2]);
    expect(saved.versions[1].note).toBe('发布新版本');
    expect(saved.versions[1].files).toEqual(saved.draftFiles);
    await expect(resultOf(f.engine, 'skill.publish', { skillId: before.id })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    const nextFiles = makeSkillFolder(
      'review-redlines',
      before.description,
      '# 审稿红线\n\n新的稳定审稿方法。\n\n- 增加可核对的时间。',
      [{ path: 'references/dates.md', content: '# 日期记录\n\n- 记录每一条审稿项的时间。' }],
    );
    const notePublished = await resultOf<{ version: number }>(f.engine, 'skill.agentSave', { skillId: before.id, files: nextFiles });
    expect(notePublished).toEqual({ skillId: before.id, created: false, slug: 'review-redlines' });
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
    await expect(resultOf(f.engine, 'skill.delete', { skillId: 'skill-review-gate' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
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

describe('StudioEngine direct Bot conversation launch', () => {
  async function chat(f: StudioFixture, roleId: string, text = '想写一篇关于上下文工程的文章。') {
    await resultOf(f.engine, 'conversation.create', {});
    return resultOf<{ conversationId: string; sessionId: string; creationId: string }>(f.engine, 'conversation.chat', {
      text, botId: roleId,
    });
  }

  it('passes only the Bot-bound Skills and the Bot route to the first conversation launch', async () => {
    const f = await fixture();
    await resultOf(f.engine, 'role.save', {
      roleId: 'role-llm-research',
      skillIds: ['skill-review-gate', 'skill-image-generation'],
      model: { ...TEST_REASONING_MODEL },
    });
    const started = await chat(f, 'role-llm-research', '  讲清楚上下文取舍。\n第二行  ');
    expect(started.sessionId).toBeTruthy();
    expect(f.sessions.conversationLaunches).toHaveLength(1);
    const call = f.sessions.conversationLaunches[0];
    expect(call).toMatchObject({
      greeting: '讲清楚上下文取舍。\n第二行', provider: 'test', model: 'deterministic', reasoningEffort: 'high',
    });
    expect(call.skills.map(skill => skill.id)).toEqual(['skill-review-gate', 'skill-image-generation']);
    expect(call.skills.map(skill => skill.id)).not.toContain('skill-video-generation');
    expect(call.skills.map(skill => skill.id)).not.toContain('skill-bilibili-plan');
    const snapshot = await f.engine.snapshot();
    expect(snapshot.creations[0]).toMatchObject({
      idea: '讲清楚上下文取舍。\n第二行', roleId: 'role-llm-research', roleName: '大模型研究',
      conversationId: started.conversationId,
    });
    expect(snapshot.creations[0]).not.toHaveProperty('briefSessionId');
    expect(snapshot.creations[0]).not.toHaveProperty('executionSessionId');
    expect(snapshot.conversations[0]).toMatchObject({
      sessionId: started.sessionId, botId: 'role-llm-research', title: '讲清楚上下文取舍。 第二行',
    });
  });

  it('passes an optional format Skill only after it is explicitly bound to a Bot', async () => {
    const f = await fixture();
    await resultOf(f.engine, 'role.save', { roleId: 'role-llm-research', skillIds: ['skill-review-gate', 'skill-bilibili-plan'] });
    await chat(f, 'role-llm-research');
    expect(f.sessions.conversationLaunches[0].skills.map(skill => skill.id)).toEqual(['skill-review-gate', 'skill-bilibili-plan']);
    expect(f.sessions.conversationLaunches[0].skills[1]).toMatchObject({
      slug: 'bilibili-video-plan', stableVersion: 1, category: '格式',
    });
  });

  it('uses the Bot model and reasoning when starting a conversation, and clears back to DSH defaults', async () => {
    const f = await fixture();
    await resultOf(f.engine, 'role.save', { roleId: 'role-llm-research', model: { ...TEST_REASONING_MODEL } });
    await chat(f, 'role-llm-research');
    expect(f.sessions.conversationLaunches[0]).toMatchObject({
      provider: 'test', model: 'deterministic', reasoningEffort: 'high', agentPreset: null,
    });
    await resultOf(f.engine, 'role.save', { roleId: 'role-llm-research', model: null });
    await chat(f, 'role-llm-research');
    const defaultCall = f.sessions.conversationLaunches[1];
    expect(defaultCall).not.toHaveProperty('provider');
    expect(defaultCall).not.toHaveProperty('model');
    expect(defaultCall).not.toHaveProperty('reasoningEffort');
    await resultOf(f.engine, 'role.save', {
      roleId: 'role-cloud-native',
      model: { provider: 'other', model: 'deterministic', label: 'Other', reasoningEffort: 'low', reasoningLabel: 'Low' },
    });
    await chat(f, 'role-cloud-native');
    expect(f.sessions.conversationLaunches[2]).toMatchObject({ provider: 'other', model: 'deterministic', reasoningEffort: 'low' });
    expect(f.sessions.conversationLaunches[0]).toMatchObject({ provider: 'test', model: 'deterministic', reasoningEffort: 'high' });
  });

  it('maps native conversation launch errors to stable codes and writes no creation on failure', async () => {
    const f = await fixture();
    const before = await f.engine.snapshot();
    f.sessions.launchConversation = async () => { throw new AgentSessionError('preset 不可用', 'AGENT_PRESET_UNAVAILABLE'); };
    await resultOf(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    await expect(resultOf(f.engine, 'conversation.chat', { text: '失败也要干净' }))
      .rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE', message: 'preset 不可用' });
    let snapshot = await f.engine.snapshot();
    expect(snapshot.creations).toEqual(before.creations);
    expect(snapshot.conversations[0]).toMatchObject({ sessionId: '', botId: 'role-llm-research' });

    f.sessions.launchConversation = async () => { throw new Error('崩溃'); };
    await expect(resultOf(f.engine, 'conversation.chat', { text: '失败也要干净' }))
      .rejects.toMatchObject({ code: 'MODEL_ERROR', message: expect.stringContaining('崩溃') });
    snapshot = await f.engine.snapshot();
    expect(snapshot.creations).toEqual([]);

    const noBridge = new StudioEngine({ rootDir: await freshRoot() });
    await resultOf(noBridge, 'conversation.bot.set', { botId: 'role-llm-research' });
    await expect(resultOf(noBridge, 'conversation.chat', { text: '没有桥' })).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
  });

  it('rejects missing Bot references and a conversation whose Bot was removed from the database', async () => {
    const f = await fixture();
    await expect(resultOf(f.engine, 'conversation.bot.set', { botId: 'missing-role' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const conversation = await resultOf<{ conversationId: string }>(f.engine, 'conversation.create', {});
    await resultOf(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    await resultOf(f.engine, 'conversation.rename', { conversationId: conversation.conversationId, title: '改名' });
    // A sessionless placeholder with only a title may still be reset by another create.
    const reset = await resultOf<{ conversationId: string; created: boolean }>(f.engine, 'conversation.create', {});
    expect(reset).toMatchObject({ conversationId: conversation.conversationId, created: false });
    const snapshot = await f.engine.snapshot();
    expect(snapshot.conversations[0]).toMatchObject({ title: '新对话', titleEdited: false, botId: null });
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

    const existing = await resultOf<any>(f.engine, 'skill.authoring.start', { skillId: 'skill-review-gate' });
    expect(existing.skillId).toBe('skill-review-gate');
    expect(f.sessions.authoringLaunches[1].skill?.name).toBe('审稿红线');
    await expect(resultOf(f.engine, 'skill.authoring.start', { id: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    f.sessions.launchSkillAuthoring = async () => { throw new AgentSessionError('暂无模型', 'MODEL_UNAVAILABLE'); };
    await expect(resultOf(f.engine, 'skill.authoring.start', {})).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    f.sessions.launchSkillAuthoring = async () => { throw new Error('无法启动'); };
    await expect(resultOf(f.engine, 'skill.authoring.start', {})).rejects.toMatchObject({ code: 'MODEL_ERROR' });

    const noBridge = new StudioEngine({ rootDir: await freshRoot() });
    await expect(resultOf(noBridge, 'skill.authoring.start', {})).rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
  });
});
