import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { MemoryError, MemoryStore, hasExplicitRememberCue } from '../src/host/memory';
import type { MemoryEntry } from '../src/shared/types';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

async function root(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-memory-'));
  dirs.push(dir);
  return dir;
}

async function store(dir?: string): Promise<{ store: MemoryStore; dir: string }> {
  const rootDir = dir ?? await root();
  let tick = 0;
  const value = new MemoryStore({ rootDir, now: () => Date.parse('2026-03-03T08:00:00.000Z') + tick++ * 1000, makeId: prefix => `${prefix}_${tick}` });
  await value.init();
  return { store: value, dir: rootDir };
}

const entry = (over: Partial<MemoryEntry> = {}): MemoryEntry => ({
  id: 'memory_existing', kind: 'fact', scope: 'global', text: '已有记忆。', pinned: false, enabled: true,
  status: 'active', formedBy: 'user', createdAt: '2026-03-03T08:00:00.000Z', updatedAt: '2026-03-03T08:00:00.000Z', ...over,
});

describe('MemoryStore persistence and validation', () => {
  it('initializes an empty file lazily, saves, lists copies and reloads', async () => {
    const { store: first, dir } = await store();
    expect(first.list()).toEqual([]);
    expect(first.exportData()).toEqual({ version: 1, entries: [] });
    const saved = await first.save({ kind: 'preference', scope: 'global', text: ' 短标题。 ', pinned: true });
    expect(saved).toMatchObject({ created: true, entry: { kind: 'preference', text: '短标题。', status: 'active', enabled: true, formedBy: 'user', pinned: true } });
    expect(JSON.parse(await readFile(path.join(dir, 'memory.json'), 'utf8')).entries).toHaveLength(1);
    const copy = first.list();
    copy[0].text = '改副本';
    expect(first.list()[0].text).toBe('短标题。');

    const duplicate = await first.save({ kind: 'preference', scope: 'global', text: '短标题。' });
    expect(duplicate).toMatchObject({ created: false, entry: { id: saved.entry.id } });
    expect(first.list()).toHaveLength(1);

    await first.save({ id: saved.entry.id, text: '更新后的内容。', pinned: false });
    expect(first.list()[0]).toMatchObject({ text: '更新后的内容。', pinned: false });
    const second = new MemoryStore({ rootDir: dir });
    await second.init();
    expect(second.list()).toEqual(first.list());
    await second.init();
    expect(second.list()).toHaveLength(1);
  });

  it('reports corrupt, unsupported and IO failures without overwriting', async () => {
    const dir = await root();
    const file = path.join(dir, 'memory.json');
    await writeFile(file, '{bad', 'utf8');
    await expect(new MemoryStore({ rootDir: dir }).init()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    expect(await readFile(file, 'utf8')).toBe('{bad');

    await writeFile(file, JSON.stringify({ version: 2, entries: [] }), 'utf8');
    await expect(new MemoryStore({ rootDir: dir }).init()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });
    await writeFile(file, JSON.stringify({ version: 1, entries: [{ id: 'x' }] }), 'utf8');
    await expect(new MemoryStore({ rootDir: dir }).init()).rejects.toMatchObject({ code: 'CORRUPT_STATE' });

    const directory = await root();
    const badPath = path.join(directory, 'memory.json');
    const { mkdir } = await import('node:fs/promises');
    await mkdir(badPath);
    await expect(new MemoryStore({ rootDir: directory }).init()).rejects.toMatchObject({ code: 'IO_ERROR' });
  });

  it('validates save fields and reports persistence failures', async () => {
    const { store: s } = await store();
    await expect(s.save(null)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ id: 'missing', kind: 'fact', scope: 'global', text: 'x' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(s.save({ kind: 'learning', scope: 'global', text: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'bad', text: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'global', scopeId: 'bot', text: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'bot', text: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'global', text: '   ' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'global', text: 'x'.repeat(2001) })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'global', text: 'x', pinned: 'yes' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'global', text: 'x', enabled: 'yes' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'global', text: 'x', status: 'bad' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'global', text: 'x', supersedes: 'bad' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.save({ kind: 'fact', scope: 'global', text: 'x', supersedes: ['missing'] })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const saved = await s.save({ kind: 'fact', scope: 'global', text: '原来的事实。' });
    await expect(s.save({ id: saved.entry.id, kind: 'fact', scope: 'global', text: 'x', supersedes: [saved.entry.id] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const fileRoot = await root();
    const { mkdir } = await import('node:fs/promises');
    const broken = new MemoryStore({ rootDir: fileRoot });
    await broken.init();
    await mkdir(path.join(fileRoot, 'memory.json'));
    await expect(broken.save({ kind: 'fact', scope: 'global', text: 'x' })).rejects.toMatchObject({ code: 'IO_ERROR' });
  });

  it('recognises explicit remember requests in Chinese and English', () => {
    expect(hasExplicitRememberCue('请记住我的读者是工程团队')).toBe(true);
    expect(hasExplicitRememberCue('remember my tone')).toBe(true);
    expect(hasExplicitRememberCue('别忘记我不喜欢夸张标题')).toBe(true);
    expect(hasExplicitRememberCue('我最近在写专栏')).toBe(false);
    expect(hasExplicitRememberCue('随便聊聊')).toBe(false);
  });
});

describe('MemoryStore update, replacement, remove and generation', () => {
  it('updates flags in place, replaces semantic edits and keeps history', async () => {
    const { store: s } = await store();
    const { entry: saved } = await s.save({ kind: 'fact', scope: 'global', text: '原始事实。' });
    const pinned = await s.update(saved.id, { pinned: true, enabled: false });
    expect(pinned).toMatchObject({ id: saved.id, pinned: true, enabled: false, text: '原始事实。' });
    await expect(s.update('missing', { pinned: true })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(s.update(saved.id, null)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.update(saved.id, { status: 'candidate' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(s.update(saved.id, { text: '   ' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const other = await s.save({ kind: 'fact', scope: 'global', text: '另一条事实。' });
    await expect(s.update(saved.id, { text: '另一条事实。' })).rejects.toMatchObject({ code: 'INVALID_STATE' });

    const replaced = await s.update(saved.id, { text: '新的事实。', kind: 'decision', pinned: true, enabled: true });
    expect(replaced.id).not.toBe(saved.id);
    expect(replaced).toMatchObject({ text: '新的事实。', kind: 'decision', supersedes: [saved.id], formedBy: 'user' });
    const rows = s.list();
    expect(rows.find(row => row.id === saved.id)).toMatchObject({ supersededBy: replaced.id, pinned: false });
    expect(rows.find(row => row.id === other.entry.id)?.text).toBe('另一条事实。');
    await expect(s.update(saved.id, { text: '再改。' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    expect((await s.search('事实')).map(row => row.id)).toEqual(expect.arrayContaining([other.entry.id, replaced.id]));
    expect((await s.search('新'))[0]).toMatchObject({ id: replaced.id });
    expect(s.core().map(row => row.id)).toEqual(expect.arrayContaining([other.entry.id, replaced.id]));

    const removed = await s.remove(replaced.id);
    expect(removed).toEqual({ deletedId: replaced.id });
    expect(s.list().find(row => row.id === saved.id)?.supersededBy).toBeUndefined();
    await expect(s.remove('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('round-trips update for no-op fields and keeps candidate flags off', async () => {
    const { store: s } = await store();
    const { entry: candidate } = await s.suggest({ kind: 'fact', scope: 'global', text: '候选。', pinned: true });
    expect(candidate).toMatchObject({ status: 'candidate', pinned: false, enabled: false, formedBy: 'main_bot' });
    const updated = await s.update(candidate.id, { pinned: true, enabled: true });
    expect(updated).toMatchObject({ status: 'candidate', pinned: false, enabled: false });
    const { entry: active } = await s.save({ kind: 'preference', scope: 'bot', scopeId: 'role-1', text: '偏好。' });
    expect(await s.update(active.id, { pinned: true })).toMatchObject({ pinned: true, enabled: true });
    expect(await s.update(active.id, { scope: 'project', scopeId: 'proj', text: '偏好。' })).toMatchObject({ scope: 'project', scopeId: 'proj' });
  });

  it('confirms candidates, merges duplicate active entries and hides replaced records', async () => {
    const { store: s } = await store();
    await expect(s.confirm('missing')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const { entry: candidate } = await s.suggest({ kind: 'fact', scope: 'global', text: '候选事实。' });
    expect(await s.confirm(candidate.id)).toMatchObject({ entry: { status: 'active', enabled: true } });
    expect(await s.confirm(candidate.id)).toMatchObject({ entry: { status: 'active' } });
    const duplicateSuggestion = await s.suggest({ kind: 'fact', scope: 'global', text: '候选事实。' });
    expect(duplicateSuggestion.entry.id).toBe(candidate.id);
    const second = await s.save({ kind: 'fact', scope: 'global', text: '另一条候选。' });
    await s.importEntries([entry({ id: 'pending_duplicate', text: '候选事实。', status: 'candidate', pinned: false, enabled: false, formedBy: 'import' })]);
    const pending = s.list().find(row => row.id === 'pending_duplicate')!;
    expect(await s.confirm(pending.id)).toMatchObject({ merged: true });
    expect(s.list().some(row => row.id === pending.id)).toBe(false);
    expect(second.entry.id).toBeTruthy();
  });

  it('records source and supersedes ids on new memories', async () => {
    const { store: s } = await store();
    const { entry: first } = await s.save({ kind: 'fact', scope: 'global', text: '第一版。' }, { sourceSessionId: 's1', sourceJobId: 'j1', formedBy: 'host_decision' });
    expect(first).toMatchObject({ sourceSessionId: 's1', sourceJobId: 'j1', formedBy: 'host_decision' });
    const { entry: second } = await s.save({ kind: 'fact', scope: 'global', text: '第二版。', supersedes: [first.id] });
    expect(second.supersedes).toEqual([first.id]);
    expect(s.list().find(row => row.id === first.id)).toMatchObject({ supersededBy: second.id, pinned: false });
    await s.remove(first.id);
    expect(s.list().find(row => row.id === second.id)?.supersedes).toBeUndefined();
  });
});

describe('MemoryStore recall and import/export', () => {
  it('filters search by active, enabled, scope, scopeId and bounds the limit', async () => {
    const { store: s } = await store();
    const a = await s.save({ kind: 'preference', scope: 'global', text: '标题要短。', pinned: true });
    const b = await s.save({ kind: 'fact', scope: 'bot', scopeId: 'role-1', text: '这个 Bot 喜欢工程例子。' });
    await s.save({ kind: 'decision', scope: 'skill', scopeId: 'skill-1', text: 'Skill 用表格。' });
    await s.save({ kind: 'fact', scope: 'project', scopeId: 'proj', text: '项目受众是工程师。' });
    await s.save({ kind: 'fact', scope: 'global', text: '被暂停的标题事实。', enabled: false });
    await s.suggest({ kind: 'fact', scope: 'global', text: '标题候选事实。' });
    await expect(s.search('x', { scope: 'bad' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.search('x', { limit: 0 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.search('x', { limit: 1.5 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect((await s.search('')).length).toBe(4);
    expect(await s.search('')).toHaveLength(4);
    expect(await s.search('', { limit: 2 })).toHaveLength(2);
    expect(await s.search('', { limit: 99 })).toHaveLength(4);
    expect(await s.search('工程', { scope: 'bot' })).toMatchObject([{ id: b.entry.id }]);
    expect(await s.search('项目', { scopeId: 'proj' })).toMatchObject([{ scopeId: 'proj' }]);
    expect(await s.search('标题')).toMatchObject([{ id: a.entry.id }]);
    expect(await s.search('不存在的词')).toEqual([]);
    expect(await s.search('', { scope: 'bot', scopeId: 'role-1' })).toMatchObject([{ id: b.entry.id }]);
  });

  it('builds the bounded core from active enabled records with pinned and context ranking', async () => {
    const { store: s } = await store();
    const global = await s.save({ kind: 'fact', scope: 'global', text: '全局事实。' });
    await s.save({ kind: 'fact', scope: 'project', scopeId: 'p', text: '项目事实。' });
    await s.save({ kind: 'fact', scope: 'bot', scopeId: 'role-1', text: 'Bot 事实。' });
    await s.save({ kind: 'fact', scope: 'skill', scopeId: 'skill-1', text: 'Skill 事实。' });
    await s.save({ kind: 'fact', scope: 'global', text: '暂停事实。', enabled: false });
    await s.suggest({ kind: 'fact', scope: 'global', text: '候选事实。' });
    const replaced = await s.save({ kind: 'fact', scope: 'global', text: '将被替换的事实。' });
    await s.update(replaced.entry.id, { text: '替换后的事实。' });
    const core = s.core({}, 10000);
    expect(core.map(row => row.text)).toEqual(expect.arrayContaining(['全局事实。', '项目事实。', '替换后的事实。']));
    expect(core.map(row => row.text)).not.toEqual(expect.arrayContaining(['Bot 事实。', 'Skill 事实。', '暂停事实。', '候选事实。', '将被替换的事实。']));
    expect(s.core({ roleId: 'role-1', skillIds: ['skill-1'] }, 10000).map(row => row.text)).toEqual(expect.arrayContaining(['Bot 事实。', 'Skill 事实。']));
    const limited = s.core({}, 30);
    expect(limited.length).toBeGreaterThanOrEqual(1);
    expect(limited.every(row => row.text.length > 0)).toBe(true);
    await s.update(global.entry.id, { pinned: true });
    expect(s.core({}, 10000)[0].id).toBe(global.entry.id);
  });

  it('exports and imports valid files only, merges by id, marks formedBy import and keeps max size', async () => {
    const { store: s } = await store();
    const a = await s.save({ kind: 'fact', scope: 'global', text: '原条目。' });
    const { entry: candidate } = await s.suggest({ kind: 'fact', scope: 'global', text: '候选条目。' });
    const exported = s.exportData();
    expect(exported.entries).toHaveLength(2);
    const newEntry = entry({ id: 'imported_1', text: '导入条目。', status: 'candidate', pinned: true, enabled: true, formedBy: 'user' });
    const updated = { ...a.entry, text: '导入覆盖。', formedBy: 'user' as const };
    const result = await s.importEntries({ version: 1, entries: [updated, newEntry] });
    expect(result).toEqual({ imported: 1, updated: 1, total: 3 });
    expect(s.list().find(row => row.id === a.entry.id)).toMatchObject({ text: '导入覆盖。', formedBy: 'import' });
    expect(s.list().find(row => row.id === 'imported_1')).toMatchObject({ formedBy: 'import', pinned: false, enabled: false });
    expect(s.list().find(row => row.id === candidate.id)?.text).toBe('候选条目。');

    const arrayImport = await s.importEntries([entry({ id: 'array_1', text: '数组导入。' })]);
    expect(arrayImport).toMatchObject({ imported: 1, total: 4 });
    await expect(s.importEntries(null)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.importEntries({ version: 2, entries: [] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.importEntries({ version: 1, entries: [{ id: 'x' }] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.importEntries({ version: 1, entries: [entry({ id: 'dup' }), entry({ id: 'dup' })] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.importEntries([entry({ id: 'self', supersedes: ['self'] })])).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.importEntries([entry({ id: 'dangling', supersedes: ['missing'] })])).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.importEntries([entry({ id: 'ok' })], 'bad')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(s.importEntries([entry({ id: 'bad', kind: 'learning' as any })])).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const replace = await s.importEntries({ version: 1, entries: [entry({ id: 'replace_1', text: '替换导入。' })] }, 'replace');
    expect(replace).toEqual({ imported: 1, updated: 0, total: 1 });
    expect(s.list().map(row => row.id)).toEqual(['replace_1']);

    const many = Array.from({ length: 500 }, (_, index) => entry({ id: `bulk_${index}`, text: `批量 ${index}。` }));
    await expect(s.importEntries(many)).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await s.importEntries(many, 'replace');
    await expect(s.save({ kind: 'fact', scope: 'global', text: '第 501 条。' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(s.suggest({ kind: 'fact', scope: 'global', text: '第 501 条候选。' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    expect(s.list()).toHaveLength(500);
  });
});
