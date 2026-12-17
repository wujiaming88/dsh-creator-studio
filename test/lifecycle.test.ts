import { afterEach, describe, expect, it } from 'vitest';
import { StudioEngine } from '../src/host/studio';
import { buildBriefPrompt, buildExecutionPrompt } from '../src/host/session-prompt';
import { makeSkillFolder, prepareUploadedSkillFolder, SkillFolderError } from '../src/host/skill-folder';
import { makeStudioFixture, type StudioFixture } from './support';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

async function act<T = any>(engine: StudioEngine, type: string, payload: Record<string, unknown> = {}): Promise<T> {
  return (await engine.dispatch({ type, payload })).result as T;
}

const imageBase64 = Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64');
const fileBase64 = Buffer.from('参考资料：上下文需要取舍。\n', 'utf8').toString('base64');

async function addImage(engine: StudioEngine, name = '参考图.png') {
  return act<{ attachmentId: string; attachment: any }>(engine, 'creation.attachment.add', { name, mediaType: 'image/png', data: imageBase64 });
}

async function addFile(engine: StudioEngine, name = '资料.txt') {
  return act<{ attachmentId: string; attachment: any }>(engine, 'creation.attachment.add', { name, mediaType: 'text/plain', data: fileBase64 });
}

const uploadedFolder = makeSkillFolder(
  'uploaded-method',
  '上传的可复用方法；用于验证上传即用。',
  '# 上传方法\n\n1. 先读材料。\n2. 再写结论。',
  [{ path: 'references/check.md', content: '检查清单：事实、边界、来源。\n' }],
);

describe('creation draft and native attachments', () => {
  it('persists a draft, uploads image/file references and validates uploads', async () => {
    const f = await fixture();
    await expect(act(f.engine, 'creation.draft.save', { idea: '   ', roleId: 'missing', channelIds: [] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const saved = await act(f.engine, 'creation.draft.save', {
      idea: '  我想写一篇关于上下文工程的文章。  ',
      roleId: 'role-llm-research',
      channelIds: ['x', 'x', 'missing'],
    });
    expect(saved.draft).toMatchObject({ idea: '我想写一篇关于上下文工程的文章。', roleId: 'role-llm-research', channelIds: ['x'], attachments: [] });

    const image = await addImage(f.engine);
    expect(image.attachment).toMatchObject({
      kind: 'image', name: '参考图.png', mediaType: 'image/png', uploadBytes: 4,
      image: { attachmentId: 'sha256:test-image-1', mediaType: 'image/png', bytes: 4, width: 800, height: 600 },
    });
    const file = await addFile(f.engine);
    expect(file.attachment).toMatchObject({
      kind: 'file', name: '资料.txt', mediaType: 'text/plain', uploadBytes: Buffer.byteLength('参考资料：上下文需要取舍。\n'),
      file: { attachmentId: 'sha256:test-file-2', name: '资料.txt' },
    });

    await expect(act(f.engine, 'creation.attachment.add', { name: '坏.txt', mediaType: 'text/plain', data: '不是 base64' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('有效的上传数据') });
    await expect(act(f.engine, 'creation.attachment.add', { name: '空.txt', mediaType: 'text/plain', data: '' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('有效的上传数据') });
    await expect(act(f.engine, 'creation.attachment.add', {
      name: '过大.bin', mediaType: 'application/octet-stream', data: Buffer.alloc(20 * 1024 * 1024 + 1).toString('base64'),
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('上限') });
    await expect(act(f.engine, 'creation.attachment.remove', { attachmentId: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    const reloaded = new StudioEngine({ rootDir: f.dir });
    const persisted = await reloaded.snapshot();
    expect(persisted.creationDraft).toMatchObject({ idea: '我想写一篇关于上下文工程的文章。', roleId: 'role-llm-research', channelIds: ['x'] });
    expect(persisted.creationDraft?.attachments.map(item => item.id)).toEqual([image.attachmentId, file.attachmentId]);
    f.attachments.saveImage = async () => { throw new Error('附件存储不可用'); };
    await expect(addImage(f.engine, '失败.png')).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('附件存储不可用') });

    await act(f.engine, 'creation.attachment.remove', { attachmentId: image.attachmentId });
    expect((await f.engine.snapshot()).creationDraft?.attachments.map(item => item.id)).toEqual([file.attachmentId]);
    expect(await act(f.engine, 'creation.draft.clear')).toEqual({ cleared: true });
    expect((await f.engine.snapshot()).creationDraft).toBeNull();
  });

  it('allows uploads with an empty idea, caps count, clears on last remove and reports missing bridge', async () => {
    const f = await fixture();
    const first = await addImage(f.engine);
    let draft = await f.engine.snapshot();
    expect(draft.creationDraft).toMatchObject({ idea: '', roleId: null, channelIds: [] });
    expect(draft.creationDraft?.attachments).toHaveLength(1);
    await act(f.engine, 'creation.attachment.remove', { attachmentId: first.attachmentId });
    expect((await f.engine.snapshot()).creationDraft).toBeNull();

    for (let index = 0; index < 8; index += 1) await addFile(f.engine, `附件-${index}.txt`);
    await expect(addFile(f.engine, '第九个.txt')).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('最多添加 8 个') });
    draft = await f.engine.snapshot();
    expect(draft.creationDraft?.attachments).toHaveLength(8);

    const root = await fixture();
    const noBridge = new StudioEngine({ rootDir: root.dir, now: () => Date.now() });
    await expect(addImage(noBridge)).rejects.toMatchObject({ code: 'ATTACHMENTS_UNAVAILABLE' });
  });

  it('replays the same image and file blocks into brief and execution prompts, then clears the draft', async () => {
    const f = await fixture();
    await act(f.engine, 'creation.draft.save', {
      idea: ' 用参考图和资料写一篇上下文取舍文章。 ', roleId: 'role-llm-research', channelIds: ['x'],
    });
    const image = await addImage(f.engine);
    const file = await addFile(f.engine);
    await expect(act(f.engine, 'creation.start', {
      idea: '用参考图和资料写一篇上下文取舍文章。', roleId: 'role-llm-research', channelIds: ['x'], attachmentIds: ['missing'],
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const started = await act<{ creationId: string; sessionId: string }>(f.engine, 'creation.start', {
      idea: '用参考图和资料写一篇上下文取舍文章。', roleId: 'role-llm-research', channelIds: ['x'],
      attachmentIds: [image.attachmentId, file.attachmentId],
    });
    const afterStart = await f.engine.snapshot();
    expect(afterStart.creationDraft).toBeNull();
    const record = afterStart.creations.find(item => item.id === started.creationId)!;
    expect(record.attachments.map(item => item.id)).toEqual([image.attachmentId, file.attachmentId]);
    const briefCall = f.sessions.briefLaunches[0];
    expect(briefCall.attachments?.map(item => item.id)).toEqual([image.attachmentId, file.attachmentId]);
    const briefPrompt = buildBriefPrompt(briefCall);
    expect(briefPrompt).toContain('## 本次附件（2）');
    expect(briefPrompt).toContain('- 图片：参考图.png');
    expect(briefPrompt).toContain('- 文件：资料.txt');
    expect(briefPrompt).toContain('请将附件作为任务背景的一部分');

    await act(f.engine, 'brief.submit', { sessionId: started.sessionId, title: '上下文取舍任务书', content: '# 任务书\n\n结合参考图和资料。' });
    const executed = await act<{ sessionId: string }>(f.engine, 'creation.execute', {
      creationId: started.creationId, title: '上下文取舍任务书', content: '# 任务书\n\n结合参考图和资料。',
    });
    expect(executed.sessionId).toBeTruthy();
    const executionCall = f.sessions.executionLaunches[0];
    expect(executionCall.attachments?.map(item => item.id)).toEqual([image.attachmentId, file.attachmentId]);
    const executionPrompt = buildExecutionPrompt(executionCall);
    expect(executionPrompt).toContain('## 本次附件（2）');
    expect(executionPrompt).toContain('参考图.png');
    expect(executionPrompt).toContain('资料.txt');
  });

  it('uses all saved draft attachments when attachmentIds is omitted', async () => {
    const f = await fixture();
    const image = await addImage(f.engine, '默认选择的图.png');
    const started = await act<{ creationId: string; sessionId: string }>(f.engine, 'creation.start', {
      idea: '默认使用草稿里的全部附件', roleId: 'role-llm-research', channelIds: ['x'],
    });
    expect(f.sessions.briefLaunches[0].attachments?.map(item => item.id)).toEqual([image.attachmentId]);
    const record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record.attachments).toHaveLength(1);
    expect((await f.engine.snapshot()).creationDraft).toBeNull();
  });
});

describe('creation lifecycle', () => {
  it('moves through execution, completion, archive, restore and deletion with guarded transitions', async () => {
    const f = await fixture();
    const started = await act<{ creationId: string; sessionId: string }>(f.engine, 'creation.start', {
      idea: '生命周期测试', roleId: 'role-llm-research', channelIds: ['x'],
    });
    await expect(act(f.engine, 'creation.complete', { creationId: started.creationId })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(act(f.engine, 'creation.reopen', { creationId: started.creationId })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(act(f.engine, 'creation.delete', { creationId: started.creationId })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    const archived = await act(f.engine, 'creation.archive', { creationId: started.creationId });
    expect(archived.archivedAt).toBeTruthy();
    await expect(act(f.engine, 'creation.complete', { creationId: started.creationId })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await act(f.engine, 'creation.restore', { creationId: started.creationId });
    let record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record.archivedAt).toBeUndefined();

    await act(f.engine, 'brief.submit', { sessionId: started.sessionId, title: '任务书', content: '正文' });
    await act(f.engine, 'creation.execute', { creationId: started.creationId, title: '任务书', content: '正文' });
    const completed = await act(f.engine, 'creation.complete', { creationId: started.creationId });
    expect(completed.completedAt).toBeTruthy();
    const again = await act(f.engine, 'creation.complete', { creationId: started.creationId });
    expect(again.completedAt).toBe(completed.completedAt);
    await expect(act(f.engine, 'creation.archive', { creationId: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await act(f.engine, 'creation.archive', { creationId: started.creationId });
    await expect(act(f.engine, 'creation.reopen', { creationId: started.creationId })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await act(f.engine, 'creation.restore', { creationId: started.creationId });
    const reopened = await act(f.engine, 'creation.reopen', { creationId: started.creationId });
    expect(reopened.creationId).toBe(started.creationId);
    record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record.completedAt).toBeUndefined();

    await act(f.engine, 'creation.archive', { creationId: started.creationId });
    expect(await act(f.engine, 'creation.delete', { creationId: started.creationId })).toEqual({ creationId: started.creationId, deleted: true });
    expect((await f.engine.snapshot()).creations).toHaveLength(0);
  });

  it('reuses a record into a fresh draft with filtered selections and attachments, but never overwrites a draft', async () => {
    const f = await fixture();
    const image = await addImage(f.engine);
    const started = await act<{ creationId: string; sessionId: string }>(f.engine, 'creation.start', {
      idea: '复用同一份资料再写一版', roleId: 'role-llm-research', channelIds: ['x'], attachmentIds: [image.attachmentId],
    });
    await act(f.engine, 'creation.draft.save', { idea: '当前草稿', roleId: 'role-cloud-native', channelIds: ['bilibili'] });
    await expect(act(f.engine, 'creation.reuse', { creationId: started.creationId })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await act(f.engine, 'creation.draft.clear');
    await act(f.engine, 'role.delete', { roleId: 'role-llm-research' });
    await act(f.engine, 'channel.delete', { channelId: 'x' });
    const reused = await act(f.engine, 'creation.reuse', { creationId: started.creationId });
    expect(reused.draft).toMatchObject({ idea: '复用同一份资料再写一版', roleId: null, channelIds: [] });
    expect(reused.draft.attachments).toHaveLength(1);
    expect(reused.draft.attachments[0].id).toBe(image.attachmentId);
    await expect(act(f.engine, 'creation.reuse', { creationId: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('removes deleted live selections from the saved draft', async () => {
    const f = await fixture();
    await act(f.engine, 'creation.draft.save', { idea: '选项清理', roleId: 'role-ai-product', channelIds: ['bilibili', 'x'] });
    await act(f.engine, 'role.delete', { roleId: 'role-ai-product' });
    await act(f.engine, 'channel.delete', { channelId: 'x' });
    const draft = (await f.engine.snapshot()).creationDraft!;
    expect(draft.roleId).toBeNull();
    expect(draft.channelIds).toEqual(['bilibili']);
  });
});

describe('manual Skill upload', () => {
  it('validates a folder and makes it immediately stable and bindable, then updates stable on re-upload', async () => {
    const f = await fixture();
    const uploaded = await act<{ skillId: string; slug: string; created: boolean; updated: boolean; version: number }>(f.engine, 'skill.upload', { files: uploadedFolder });
    expect(uploaded).toMatchObject({ slug: 'uploaded-method', created: true, updated: true, version: 1 });
    let snapshot = await f.engine.snapshot();
    const skill = snapshot.skills.find(item => item.id === uploaded.skillId)!;
    expect(skill).toMatchObject({ name: 'uploaded-method', category: '上传', stableVersion: 1, stableHistory: [1] });
    expect(skill.versions[0].note).toBe('通过上传创建');
    expect(skill.versions[0].files).toEqual(uploadedFolder);
    expect(skill.draftFiles).toEqual(uploadedFolder);

    await act(f.engine, 'role.save', { roleId: 'role-llm-research', skillIds: ['skill-source-check', uploaded.skillId] });
    const started = await act(f.engine, 'creation.start', { idea: '用上传 Skill 开始创作', roleId: 'role-llm-research', channelIds: ['x'] });
    expect(started.sessionId).toBeTruthy();
    expect(f.sessions.briefLaunches[0].skills.some(item => item.id === uploaded.skillId && item.stableVersion === 1)).toBe(true);

    const nextFolder = makeSkillFolder('uploaded-method', '更新后的上传说明。', '# 上传方法\n\n- 先核对来源。\n- 再给结论。');
    const updated = await act(f.engine, 'skill.upload', { files: nextFolder });
    expect(updated).toMatchObject({ skillId: uploaded.skillId, created: false, updated: true, version: 2 });
    snapshot = await f.engine.snapshot();
    const updatedSkill = snapshot.skills.find(item => item.id === uploaded.skillId)!;
    expect(updatedSkill).toMatchObject({ stableVersion: 2, stableHistory: [1, 2], description: '更新后的上传说明。' });
    expect(updatedSkill.versions.map(item => item.note)).toEqual(['通过上传创建', '通过上传更新']);
    expect(updatedSkill.draftFiles).toEqual(nextFolder);

    const same = await act(f.engine, 'skill.upload', { files: nextFolder });
    expect(same).toMatchObject({ skillId: uploaded.skillId, created: false, updated: false, version: 2 });
    expect((await f.engine.snapshot()).skills.find(item => item.id === uploaded.skillId)?.versions).toHaveLength(2);
  });

  it('accepts a single root folder, derives root-level slug from frontmatter, and rejects invalid folders without state change', async () => {
    const f = await fixture();
    const prefixed = uploadedFolder.map(file => ({ ...file, path: `my-folder-method/${file.path}` }));
    await expect(act(f.engine, 'skill.upload', { files: prefixed })).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('一致') });
    const wrapped = makeSkillFolder(
      'folder-upload',
      '从文件夹上传。',
      '# 文件夹上传\n\n- 通过。',
      [{ path: 'references/a.md', content: 'A' }],
    ).map(file => ({ ...file, path: `folder-upload/${file.path}` }));
    const created = await act(f.engine, 'skill.upload', { files: wrapped });
    expect(created).toMatchObject({ slug: 'folder-upload', created: true, version: 1 });
    const rootOnly = makeSkillFolder('root-zip-skill', 'ZIP 根目录方法。', '# 根目录\n\n- 可校验。');
    const rootCreated = await act(f.engine, 'skill.upload', { files: rootOnly });
    expect(rootCreated).toMatchObject({ slug: 'root-zip-skill', created: true, version: 1 });

    const before = await f.engine.snapshot();
    await expect(act(f.engine, 'skill.upload', { files: [{ path: 'README.md', content: 'no skill' }] })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(act(f.engine, 'skill.upload', { files: [{ path: 'broken/SKILL.md', content: '---\nname: broken\ndescription: x\n---\n\nbody' }, { path: 'other/a.md', content: 'x' }] }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(act(f.engine, 'skill.upload', { files: [{ path: 'bad/SKILL.md', content: '---\nname: bad\ndescription: ""\n---\n\nbody' }] }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect((await f.engine.snapshot()).skills).toHaveLength(before.skills.length);
  });
});

describe('uploaded Skill folder preparation', () => {
  const problem = (run: () => unknown): string => {
    try {
      run();
    } catch (error) {
      expect(error).toBeInstanceOf(SkillFolderError);
      return (error as Error).message;
    }
    throw new Error('expected SkillFolderError');
  };

  it('derives slug from root frontmatter or a single top folder and requires SKILL.md', () => {
    expect(prepareUploadedSkillFolder(uploadedFolder).slug).toBe('uploaded-method');
    const nested = uploadedFolder.map(file => ({ ...file, path: `uploaded-method/${file.path}` }));
    expect(prepareUploadedSkillFolder(nested).slug).toBe('uploaded-method');
    expect(problem(() => prepareUploadedSkillFolder([]))).toContain('至少需要 SKILL.md');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'README.md', content: 'hi' }]))).toContain('根目录必须包含 SKILL.md');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'SKILL.md', content: 'no frontmatter' }]))).toContain('frontmatter');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'SKILL.md', content: '---\nname: x\ndescription: y\n\nbody' }]))).toContain('没有以 --- 正确闭合');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'SKILL.md', content: '---\nname: x\n---\nbody' }]))).toContain('description');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'SKILL.md', content: '---\nname: [\n---\nbody' }]))).toContain('YAML frontmatter 无效');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'SKILL.md', content: '- list\n' }]))).toContain('frontmatter');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'SKILL.md', content: '---\n- list\n---\n\nbody' }]))).toContain('YAML 映射');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'SKILL.md', content: 42 }]))).toContain('必须是字符串');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'SKILL.md', content: '---\nname: 1\n---\nbody' }]))).toContain('缺少必填字段 name');
    expect(problem(() => prepareUploadedSkillFolder([{ path: 'SKILL.md', content: '---\nname: " "\ndescription: x\n---\nbody' }]))).toContain('name 不能为空');
    expect(problem(() => prepareUploadedSkillFolder([null]))).toContain('需要包含 path 和 content');
  });
});
