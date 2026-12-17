import { afterEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine, StudioError, errorMessage } from '../src/host/studio';
import { configureTestModel, deterministicAgentSessions, deterministicLlm } from './deterministic-model';

const dirs: string[] = [];

afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

async function createEngine(options: { fixed?: boolean } = {}) {
  const rootDir = await mkdtemp(path.join(tmpdir(), 'creator-studio-test-'));
  dirs.push(rootDir);
  let tick = 0;
  let seq = 0;
  const base = Date.parse('2026-01-02T03:04:05.000Z');
  const engine = new StudioEngine({
    rootDir,
    llm: deterministicLlm(),
    agentSessions: deterministicAgentSessions(),
    now: () => base + tick++ * 1000,
    makeId: prefix => `${prefix}_${++seq}`,
  });
  await configureTestModel(engine);
  return { engine, rootDir };
}

async function freshRoot(): Promise<string> {
  const rootDir = await mkdtemp(path.join(tmpdir(), 'creator-studio-test-'));
  dirs.push(rootDir);
  return rootDir;
}

async function resultOf<T = any>(engine: StudioEngine, type: string, payload: Record<string, unknown>): Promise<T> {
  return (await engine.dispatch({ type, payload })).result as T;
}

async function createProject(engine: StudioEngine, title = '一个可以验证的选题', channels = ['xiaohongshu']) {
  const created = await resultOf<{ projectId: string }>(engine, 'project.create', {
    title,
    brief: '从真实问题出发，讲清楚一个可以马上验证的方法。',
    angle: '先把场景写清楚，再谈工具。',
    channelIds: channels,
  });
  return created.projectId;
}

describe('StudioEngine seed and persistence', () => {
  it('seeds reference data and three sample projects once', async () => {
    const { engine, rootDir } = await createEngine();
    const snapshot = await engine.snapshot();
    expect(snapshot.version).toBe(5);
    expect(snapshot.roles).toHaveLength(6);
    expect(snapshot.skills).toHaveLength(10);
    expect(snapshot.channels.map(item => item.id)).toEqual(['xiaohongshu', 'x', 'bilibili']);
    expect(snapshot.models).toHaveLength(4);
    expect(snapshot.models.some(model => model.capability === 'text')).toBe(false);
    expect(snapshot.settings).toEqual({ textModel: { label: '测试模型', provider: 'test', model: 'deterministic' } });
    expect(snapshot.projects.map(item => item.status)).toEqual(['in_review', 'approved', 'idea']);
    expect(snapshot.runs.length).toBeGreaterThanOrEqual(2);
    expect(snapshot.activities.length).toBeGreaterThanOrEqual(4);
    expect(snapshot.exports).toEqual([]);

    const saved = JSON.parse(await readFile(path.join(rootDir, 'studio.json'), 'utf8'));
    expect(saved.version).toBe(5);

    const second = new StudioEngine({ rootDir });
    const reloaded = await second.snapshot();
    expect(reloaded.projects).toHaveLength(3);
    expect(reloaded.roles).toHaveLength(6);
  });

  it('serializes concurrent dispatches and waits for in-flight writes in snapshot()', async () => {
    const { engine } = await createEngine();
    await engine.snapshot();
    const pending = engine.dispatch({
      type: 'project.create',
      payload: { title: '并发 A', channelIds: ['xiaohongshu'] },
    });
    const snapshot = await engine.snapshot();
    expect(snapshot.projects.some(project => project.title === '并发 A')).toBe(true);
    await pending;

    const [a, b] = await Promise.all([
      engine.dispatch({ type: 'project.create', payload: { title: '并发 B', channelIds: ['x'] } }),
      engine.dispatch({ type: 'project.create', payload: { title: '并发 C', channelIds: ['bilibili'] } }),
    ]);
    const after = await engine.snapshot();
    expect(after.projects.some(project => project.title === '并发 B')).toBe(true);
    expect(after.projects.some(project => project.title === '并发 C')).toBe(true);
    expect((a as any).snapshot.projects).not.toBe((b as any).snapshot.projects);
  });

  it('reports corrupt state files with a stable error code', async () => {
    const rootDir = await freshRoot();
    await writeFile(path.join(rootDir, 'studio.json'), '{bad json', 'utf8');
    await expect(new StudioEngine({ rootDir }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });

    const secondRoot = await freshRoot();
    await writeFile(path.join(secondRoot, 'studio.json'), JSON.stringify({ version: 1 }), 'utf8');
    await expect(new StudioEngine({ rootDir: secondRoot }).snapshot()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
  });
});

describe('StudioEngine edge paths', () => {
  it('shares a single initialization and records invalid payload shapes', async () => {
    const { engine } = await createEngine();
    await Promise.all([engine.init(), engine.init(), engine.snapshot()]);
    expect((await engine.snapshot()).version).toBe(5);
    await expect(engine.dispatch({ type: 'project.create', payload: null as any }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('maps non-ENOENT read failures to IO_ERROR', async () => {
    const rootDir = await freshRoot();
    await mkdir(path.join(rootDir, 'studio.json'));
    const engine = new StudioEngine({ rootDir });
    await expect(engine.snapshot()).rejects.toMatchObject({ name: 'StudioError', code: 'IO_ERROR' });
  });

  it('updates variant body and hashtags without a title, then blocks only structural hard errors', async () => {
    const { engine } = await createEngine();
    const id = await createProject(engine);
    await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    const generated = await engine.snapshot();
    const variant = generated.projects.find(item => item.id === id)!.variants[0];

    let response = await engine.dispatch({
      type: 'project.updateVariant',
      payload: {
        projectId: id,
        variantId: variant.id,
        body: `${variant.body}\n补一段可以验证的正文。`,
        hashtags: ['新标签', '#现成标签'],
      },
    });
    let updated = response.snapshot.projects.find(item => item.id === id)!.variants[0];
    expect(updated.title).toBe(variant.title);
    expect(updated.body).toContain('补一段可以验证的正文。');
    expect(updated.hashtags).toEqual(['#新标签', '#现成标签']);

    response = await engine.dispatch({
      type: 'project.updateVariant',
      payload: { projectId: id, variantId: variant.id, title: '长'.repeat(25) },
    });
    expect(response.snapshot.projects.find(item => item.id === id)!.status).toBe('in_review');
    expect(response.snapshot.projects.find(item => item.id === id)!.review?.issues.some(issue => issue.code === 'title_too_long')).toBe(false);
    response = await engine.dispatch({
      type: 'project.updateVariant',
      payload: { projectId: id, variantId: variant.id, title: '' },
    });
    expect(response.snapshot.projects.find(item => item.id === id)!.status).toBe('needs_changes');
    response = await engine.dispatch({ type: 'project.review', payload: { projectId: id } });
    expect(response.snapshot.projects.find(item => item.id === id)!.review?.issues.some(issue => issue.code === 'missing_title')).toBe(true);
  });

  it('compares saved Skill versions through real DSH sessions and folds in an optional judge', async () => {
    const { engine } = await createEngine();
    const preview = await resultOf<Record<string, any>>(engine, 'skill.compare', {
      skillId: 'skill-xhs-voice',
      input: '写一条发布说明',
    });
    expect(preview.candidates.a.label).toContain('稳定版');
    expect(preview.candidates.b.label).toBe('草稿');
    expect(preview.candidates.a.output).toContain('A 输出');
    expect(preview.candidates.b.output).toContain('B 输出');
    expect(preview.candidates.a.sessionId).toMatch(/^creator-studio-test-/);
    expect(preview.judge).toMatchObject({ winner: 'A', scores: { A: 8, B: 7 } });
    expect(preview.judge.sessionId).toMatch(/^creator-studio-test-/);
    expect(preview.usage.totalTokens).toBe(600);
  });

  it('can run A/B without a judge and never writes the compared Skill or a project', async () => {
    const { engine } = await createEngine();
    const before = await engine.snapshot();
    const preview = await resultOf<Record<string, any>>(engine, 'skill.compare', {
      skillId: 'skill-xhs-voice',
      input: '样例输入',
      judge: false,
    });
    expect(preview.judge).toBeNull();
    expect(preview.candidates.a.sessionId).not.toBe(preview.candidates.b.sessionId);
    expect(preview.usage.totalTokens).toBe(400);
    const after = await engine.snapshot();
    expect(after.skills).toEqual(before.skills);
    expect(after.projects).toEqual(before.projects);
    expect(after.activities.length).toBe(before.activities.length + 1);
  });

  it('creates and updates roles with only name, instructions, Skills and execution', async () => {
    const { engine } = await createEngine();
    const created = await resultOf<{ roleId: string }>(engine, 'role.save', {
      name: '测试岗位',
      instructions: '先看简报，再给判断。',
      skillIds: ['skill-editorial-angle'],
    });
    let snapshot = await engine.snapshot();
    let role = snapshot.roles.find(item => item.id === created.roleId)!;
    expect(role).toMatchObject({
      name: '测试岗位',
      instructions: '先看简报，再给判断。',
      revision: 1,
      skillIds: ['skill-editorial-angle'],
      execution: { environmentId: 'dsh', agentId: null },
    });
    expect('tagline' in role).toBe(false);
    expect('tools' in role).toBe(false);

    const updated = await resultOf<{ roleId: string }>(engine, 'role.save', {
      id: role.id,
      name: '测试岗位 2',
      instructions: '更新后的职责与定位。',
      skillIds: [],
    });
    snapshot = await engine.snapshot();
    role = snapshot.roles.find(item => item.id === updated.roleId)!;
    expect(role).toMatchObject({ name: '测试岗位 2', instructions: '更新后的职责与定位。', revision: 2, skillIds: [] });

    await expect(engine.dispatch({ type: 'role.save', payload: { id: 'nope', name: 'x', instructions: 'y' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'role.save', payload: { name: 'x', instructions: 'y', skillIds: ['nope'] } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'role.save', payload: { name: '', instructions: 'y' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'role.save', payload: { name: 'x', instructions: '   ' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'role.save', payload: { skillIds: [] } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('creates, edits, deletes and validates natural-language channels', async () => {
    const { engine } = await createEngine();
    const created = await resultOf<{ channelId: string }>(engine, 'channel.save', {
      name: '公众号长文',
      platform: '微信',
      format: '长图文',
      context: '写给愿意读完的人。先交代背景，再给出判断与依据。',
    });
    let snapshot = await engine.snapshot();
    let channel = snapshot.channels.find(item => item.id === created.channelId)!;
    expect(channel).toMatchObject({ revision: 1, context: '写给愿意读完的人。先交代背景，再给出判断与依据。' });
    expect('ruleLines' in channel).toBe(false);
    expect('maxTitle' in channel).toBe(false);

    snapshot = (await engine.dispatch({
      type: 'channel.save',
      payload: { id: channel.id, context: '更新后的自然语言规则：用具体例子解释判断。' },
    })).snapshot;
    channel = snapshot.channels.find(item => item.id === created.channelId)!;
    expect(channel.revision).toBe(2);
    expect(channel.context).toContain('用具体例子');
    snapshot = (await engine.dispatch({ type: 'channel.save', payload: { id: channel.id, color: '#123456' } })).snapshot;
    expect(snapshot.channels.find(item => item.id === channel.id)!.color).toBe('#123456');
    snapshot = (await engine.dispatch({ type: 'channel.save', payload: { id: channel.id, color: '' } })).snapshot;
    expect(snapshot.channels.find(item => item.id === channel.id)!.color).toBe('#123456');
    await expect(engine.dispatch({ type: 'channel.save', payload: { id: 'nope', name: 'x' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'channel.save', payload: { name: '', platform: 'x', format: 'y', context: 'z' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'channel.save', payload: { name: 'x', platform: 'y', format: 'z', context: '  ' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await expect(engine.dispatch({ type: 'channel.delete', payload: { channelId: 'xiaohongshu' } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await engine.dispatch({ type: 'channel.delete', payload: { channelId: channel.id } });
    snapshot = await engine.snapshot();
    expect(snapshot.channels.some(item => item.id === channel.id)).toBe(false);
    await expect(engine.dispatch({ type: 'channel.delete', payload: { channelId: channel.id } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});

describe('project lifecycle', () => {
  it('moves a fresh idea through generation, approval, export and download', async () => {
    const { engine } = await createEngine();
    const id = await createProject(engine, '可以导出的一次验证', ['xiaohongshu', 'x', 'bilibili']);
    let snapshot = await engine.snapshot();
    let project = snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('idea');
    expect(project.variants).toEqual([]);

    const generated = await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    snapshot = generated.snapshot;
    project = snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('in_review');
    expect(project.variants).toHaveLength(3);
    expect(project.review?.issues.filter(issue => issue.level === 'error')).toEqual([]);
    expect(project.runId).toBe((generated.result as any).runId);
    const run = snapshot.runs.find(item => item.id === project.runId)!;
    expect(run.status).toBe('waiting_confirmation');
    expect(run.steps.find(step => step.id === 'confirm')?.status).toBe('active');

    const approved = await engine.dispatch({ type: 'project.approve', payload: { projectId: id, note: '看过没有问题' } });
    snapshot = approved.snapshot;
    project = snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('approved');
    expect(project.approval).toMatchObject({ by: '本地创作者', note: '看过没有问题' });
    expect(snapshot.runs.find(item => item.id === project.runId)?.status).toBe('ready_to_export');

    const exported = await engine.dispatch({ type: 'project.export', payload: { projectId: id } });
    snapshot = exported.snapshot;
    project = snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('exported');
    expect(project.exportId).toBe((exported.result as any).exportId);
    expect(snapshot.exports[0]).toMatchObject({ projectId: id, version: 1, title: '可以导出的一次验证' });
    expect(snapshot.exports[0].hash).toMatch(/^[a-f0-9]{64}$/);
    expect(snapshot.runs.find(item => item.id === project.runId)?.status).toBe('completed');

    const downloaded = await engine.readExport(project.exportId!);
    expect(downloaded.record.fileName).toMatch(/^export_\d+\.json$/);
    const bundle = JSON.parse(downloaded.text);
    expect(bundle.format).toBe('dsh-creator-studio.export');
    expect(bundle.approval.note).toBe('看过没有问题');
    expect(bundle.contentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(bundle.project.variants).toHaveLength(3);

    const publishFiles = snapshot.exports[0].publishFiles!;
    expect(publishFiles.map(file => file.key)).toEqual(['manifest', 'xiaohongshu', 'x', 'bilibili']);
    expect(publishFiles.every(file => file.kind === 'manifest' || file.kind === 'channel')).toBe(true);
    expect(publishFiles.every(file => file.fileName.endsWith('.txt') && file.bytes > 0)).toBe(true);
    expect(publishFiles[0]).not.toHaveProperty('text');
    const channelFile = await engine.readExportFile(project.exportId!, 'xiaohongshu');
    expect(channelFile.file.kind).toBe('channel');
    expect(channelFile.text).toContain('【标题】');
    expect(channelFile.text).toContain('【正文（含话题标签）】');
    expect(channelFile.text).toContain(project.variants.find(item => item.channelId === 'xiaohongshu')!.title);
    expect(channelFile.text).toContain(project.variants.find(item => item.channelId === 'xiaohongshu')!.hashtags[0]);
    const manifestFile = await engine.readExportFile(project.exportId!, 'manifest');
    expect(manifestFile.file.kind).toBe('manifest');
    expect(manifestFile.text).toContain('这是人工发布用的文字稿');
    expect(manifestFile.text).toContain('xiaohongshu.txt');
    expect(manifestFile.text).toContain('不是发布稿');
    await expect(engine.readExportFile(project.exportId!, 'missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.readExportFile('missing', 'manifest')).rejects.toMatchObject({ code: 'NOT_FOUND' });

    await expect(engine.dispatch({ type: 'project.export', payload: { projectId: id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('rejects exporting an unapproved or missing project', async () => {
    const { engine } = await createEngine();
    const id = await createProject(engine);
    await expect(resultOf(engine, 'project.generate', { projectId: id })).resolves.toBeTruthy();
    await expect(engine.dispatch({ type: 'project.export', payload: { projectId: id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(engine.dispatch({ type: 'project.approve', payload: { projectId: 'nope' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'project.review', payload: { projectId: 'nope' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'project.updateMaster', payload: { projectId: 'nope' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'project.updateVariant', payload: { projectId: 'nope' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'project.requestChanges', payload: { projectId: id } })).resolves.toBeTruthy();
    await expect(engine.dispatch({ type: 'project.requestChanges', payload: { projectId: id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(engine.dispatch({ type: 'project.export', payload: { projectId: id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('blocks review errors, then reopens review after a fix and invalidates approval on edits', async () => {
    const { engine } = await createEngine();
    const id = await createProject(engine, '一个正常标题', ['xiaohongshu']);
    let response = await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    let project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('in_review');
    const variant = project.variants[0];

    response = await engine.dispatch({
      type: 'project.updateVariant',
      payload: { projectId: id, variantId: variant.id, title: '' },
    });
    project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('needs_changes');
    expect(project.review?.issues.some(issue => issue.code === 'missing_title')).toBe(true);
    expect(response.snapshot.projects.find(item => item.id === id)!.approval).toBeNull();
    await expect(engine.dispatch({ type: 'project.approve', payload: { projectId: id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    response = await engine.dispatch({
      type: 'project.updateVariant',
      payload: { projectId: id, variantId: variant.id, title: '短标题' },
    });
    project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('in_review');
    expect(project.review?.issues.filter(issue => issue.level === 'error')).toEqual([]);

    await engine.dispatch({ type: 'project.approve', payload: { projectId: id, note: '通过' } });
    let snapshot = await engine.snapshot();
    expect(snapshot.projects.find(item => item.id === id)?.status).toBe('approved');

    response = await engine.dispatch({
      type: 'project.updateMaster',
      payload: { projectId: id, thesis: '改过判断以后，需要重新确认。', body: '这是修改后的母稿正文。' },
    });
    project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('needs_changes');
    expect(project.review?.issues.some(issue => issue.code === 'stale_variant')).toBe(true);
    expect(project.approval).toBeNull();
    expect(project.exportId).toBeUndefined();
    expect(project.review?.issues.some(issue => issue.code === 'empty_master')).toBe(false);

    for (const variant of project.variants) {
      response = await engine.dispatch({
        type: 'project.regenerateVariant',
        payload: { projectId: id, channelId: variant.channelId },
      });
    }
    project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('in_review');
    expect(project.review?.issues.some(issue => issue.code === 'stale_variant')).toBe(false);

    response = await engine.dispatch({ type: 'project.review', payload: { projectId: id } });
    expect(response.snapshot.projects.find(item => item.id === id)?.status).toBe('in_review');
    await engine.dispatch({ type: 'project.approve', payload: { projectId: id } });
    response = await engine.dispatch({ type: 'project.review', payload: { projectId: id } });
    expect(response.snapshot.projects.find(item => item.id === id)?.status).toBe('approved');
    const exported = await engine.dispatch({ type: 'project.export', payload: { projectId: id } });
    expect((exported.result as any).exportId).toBeTruthy();
    const reviewedAfterExport = await engine.dispatch({ type: 'project.review', payload: { projectId: id } });
    expect(reviewedAfterExport.snapshot.projects.find(item => item.id === id)?.status).toBe('exported');
  });

  it('supports request changes, re-review and idea edits', async () => {
    const { engine } = await createEngine();
    const id = await createProject(engine);
    await expect(engine.dispatch({ type: 'project.review', payload: { projectId: id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    let response = await engine.dispatch({
      type: 'project.updateMaster',
      payload: { projectId: id, title: '只改选题标题', brief: '新的简报', angle: '新的角度' },
    });
    let project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('idea');
    expect(project.title).toBe('只改选题标题');
    expect(project.angle).toBe('新的角度');

    await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    response = await engine.dispatch({ type: 'project.requestChanges', payload: { projectId: id } });
    project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('needs_changes');
    expect(project.approval).toBeNull();

    response = await engine.dispatch({ type: 'project.review', payload: { projectId: id } });
    expect(response.snapshot.projects.find(item => item.id === id)?.status).toBe('in_review');
    await engine.dispatch({ type: 'project.requestChanges', payload: { projectId: id } });
    await expect(engine.dispatch({ type: 'project.requestChanges', payload: { projectId: id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
  });

  it('validates inputs and unknown operations', async () => {
    const { engine } = await createEngine();
    await expect(engine.dispatch({ type: 'project.create', payload: { channelIds: ['xiaohongshu'] } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'project.create', payload: { title: '没有渠道' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'project.create', payload: { title: '未知渠道', channelIds: ['nope'] } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const id = await createProject(engine);

    await expect(engine.dispatch({ type: 'project.generate', payload: { projectId: id, channelIds: [] } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'project.generate', payload: { projectId: id, channelIds: ['nope'] } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    await expect(engine.dispatch({ type: 'project.updateVariant', payload: { projectId: id, variantId: 'nope' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'some.unknown.action', payload: {} })).rejects.toMatchObject({ code: 'UNKNOWN_ACTION' });

    const deduped = await engine.dispatch({
      type: 'project.create',
      payload: { title: '去重渠道', brief: '', channelIds: ['x', 'x', 'bilibili'] },
    });
    const created = deduped.snapshot.projects.find(item => item.id === (deduped.result as any).projectId)!;
    expect(created.channelIds).toEqual(['x', 'bilibili']);
  });

  it('reads errors and exports consistently', async () => {
    const { engine } = await createEngine();
    await expect(engine.readExport('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const error = new StudioError('测试错误', 'TEST');
    expect(error.name).toBe('StudioError');
    expect(error.code).toBe('TEST');
    expect(errorMessage(error)).toBe('测试错误');
    expect(errorMessage(new Error('普通错误'))).toBe('普通错误');
    expect(errorMessage('字符串错误')).toBe('字符串错误');
  });
});

describe('Skill and role lifecycle', () => {
  it('saves drafts, publishes versions, rolls back and validates comparison requests', async () => {
    const { engine } = await createEngine();
    let snapshot = await engine.snapshot();
    const seeded = snapshot.skills.find(skill => skill.id === 'skill-xhs-voice')!;
    expect(seeded.draft).not.toBe(seeded.versions[0].content);

    let response = await engine.dispatch({ type: 'skill.publish', payload: { skillId: seeded.id, note: '发布语感更新' } });
    let skill = response.snapshot.skills.find(item => item.id === seeded.id)!;
    expect(skill.stableVersion).toBe(2);
    expect(skill.stableHistory).toEqual([1, 2]);
    expect(skill.versions.at(-1)).toMatchObject({ version: 2, note: '发布语感更新' });
    await expect(engine.dispatch({ type: 'skill.publish', payload: { skillId: seeded.id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    response = await engine.dispatch({ type: 'skill.rollback', payload: { skillId: seeded.id } });
    skill = response.snapshot.skills.find(item => item.id === seeded.id)!;
    expect(skill.stableVersion).toBe(1);
    expect(skill.draft).toBe(skill.versions[0].content);
    await expect(engine.dispatch({ type: 'skill.rollback', payload: { skillId: seeded.id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    await expect(engine.dispatch({ type: 'skill.saveDraft', payload: { skillId: seeded.id, content: '   ' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    response = await engine.dispatch({ type: 'skill.saveDraft', payload: { skillId: seeded.id, content: '新的草稿内容' } });
    skill = response.snapshot.skills.find(item => item.id === seeded.id)!;
    expect(skill.draft).toBe('新的草稿内容');
    expect(skill.stableVersion).toBe(1);
    response = await engine.dispatch({ type: 'skill.publish', payload: { skillId: seeded.id } });
    skill = response.snapshot.skills.find(item => item.id === seeded.id)!;
    expect(skill.stableVersion).toBe(3);
    expect(skill.versions.at(-1)?.note).toBe('发布新版本');
    const compared = await resultOf<Record<string, any>>(engine, 'skill.compare', {
      skillId: seeded.id, input: '比较历史版本', a: 1, b: 2, judge: false,
    });
    expect(compared.candidates.a).toMatchObject({ label: '历史版本 v1', version: 1 });
    expect(compared.candidates.b).toMatchObject({ label: '历史版本 v2', version: 2 });

    await expect(engine.dispatch({ type: 'skill.saveDraft', payload: { skillId: 'nope', content: 'x' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'skill.publish', payload: { skillId: 'nope' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'skill.rollback', payload: { skillId: 'nope' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'skill.compare', payload: { skillId: 'nope', input: '样例' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    snapshot = await engine.snapshot();
    expect(snapshot.skills.find(item => item.id === seeded.id)?.draft).toBe('新的草稿内容');
  });

  it('validates Skill comparison input, candidates and base version fields', async () => {
    const { engine } = await createEngine();
    await expect(engine.dispatch({ type: 'skill.compare', payload: { skillId: 'skill-xhs-voice', input: '   ' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'skill.compare', payload: { skillId: 'skill-xhs-voice', input: '测试', a: 'stable', b: 'stable' } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(engine.dispatch({ type: 'skill.compare', payload: { skillId: 'skill-xhs-voice', input: '测试', a: 999 } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'skill.compare', payload: { skillId: 'skill-xhs-voice', input: '测试', b: 'not-a-version' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('creates, updates and deletes custom Skills while protecting initial media and bound Skills', async () => {
    const { engine } = await createEngine();
    const created = await resultOf<{ skillId: string }>(engine, 'skill.create', {
      name: '事实核查',
      category: '编辑方法',
      description: '核查事实与观点的边界。',
      content: '# 事实核查\n- 先确认来源。',
    });
    let snapshot = await engine.snapshot();
    let skill = snapshot.skills.find(item => item.id === created.skillId)!;
    expect(skill).toMatchObject({
      name: '事实核查', category: '编辑方法', description: '核查事实与观点的边界。',
      stableVersion: 1, stableHistory: [1], draft: '# 事实核查\n- 先确认来源。',
    });
    expect(skill.versions).toHaveLength(1);
    expect(skill.versions[0].note).toBe('初始版本');

    await resultOf(engine, 'skill.update', { id: skill.id, name: '事实核查 2', description: '更新后的说明', category: '审稿' });
    snapshot = await engine.snapshot();
    skill = snapshot.skills.find(item => item.id === created.skillId)!;
    expect(skill).toMatchObject({ name: '事实核查 2', description: '更新后的说明', category: '审稿' });
    await resultOf(engine, 'skill.update', { skillId: skill.id });
    await resultOf(engine, 'skill.update', { skillId: skill.id, category: '' });
    snapshot = await engine.snapshot();
    expect(snapshot.skills.find(item => item.id === skill.id)!.category).toBe('自定义');

    await expect(engine.dispatch({ type: 'skill.update', payload: { id: 'nope', name: 'x' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'skill.update', payload: { id: skill.id, name: '   ' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'skill.create', payload: { name: '缺内容' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'skill.delete', payload: { skillId: 'skill-source-check' } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    const initialMedia = snapshot.skills.find(item => Boolean(item.media))!;
    await expect(engine.dispatch({ type: 'skill.delete', payload: { skillId: initialMedia.id } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(engine.dispatch({ type: 'skill.delete', payload: { skillId: 'nope' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await resultOf(engine, 'skill.delete', { skillId: skill.id });
    expect((await engine.snapshot()).skills.some(item => item.id === skill.id)).toBe(false);
  });

  it('rejects an unsafe export filename from a tampered local record', async () => {
    const { engine, rootDir } = await createEngine();
    const id = await createProject(engine);
    await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    await engine.dispatch({ type: 'project.approve', payload: { projectId: id } });
    const exported = await engine.dispatch({ type: 'project.export', payload: { projectId: id } });
    const exportId = (exported.result as any).exportId;
    const file = path.join(rootDir, 'studio.json');
    const data = JSON.parse(await readFile(file, 'utf8'));
    data.exports[0].fileName = '../evil.json';
    await writeFile(file, JSON.stringify(data), 'utf8');
    const second = new StudioEngine({ rootDir });
    await expect(second.readExport(exportId)).rejects.toMatchObject({ message: '导出文件名不安全。' });

    data.exports[0].fileName = `${exportId}.json`;
    data.exports[0].publishFiles[0].fileName = '../evil.txt';
    await writeFile(file, JSON.stringify(data), 'utf8');
    const third = new StudioEngine({ rootDir });
    await expect(third.readExportFile(exportId, 'manifest')).rejects.toMatchObject({ message: '导出文件名不安全。' });
  });

  it('reports a missing publish file without falling back to the JSON bundle', async () => {
    const { engine, rootDir } = await createEngine();
    const id = await createProject(engine);
    await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    await engine.dispatch({ type: 'project.approve', payload: { projectId: id } });
    const exported = await engine.dispatch({ type: 'project.export', payload: { projectId: id } });
    const exportId = (exported.result as any).exportId;
    const record = (await engine.snapshot()).exports.find(item => item.id === exportId)!;
    const manifest = record.publishFiles!.find(file => file.kind === 'manifest')!;
    await rm(path.join(rootDir, 'exports', manifest.fileName));
    await expect(engine.readExportFile(exportId, 'manifest')).rejects.toMatchObject({ code: 'NOT_FOUND', message: '发布文件不存在。' });
  });
});
