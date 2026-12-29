import { afterEach, describe, expect, it } from 'vitest';
import { Readable } from 'node:stream';
import { StudioEngine } from '../src/host/studio';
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
  return act<{ attachmentId: string; attachment: any }>(engine, 'attachment.add', { name, mediaType: 'image/png', data: imageBase64 });
}

async function addFile(engine: StudioEngine, name = '资料.txt') {
  return act<{ attachmentId: string; attachment: any }>(engine, 'attachment.add', { name, mediaType: 'text/plain', data: fileBase64 });
}

const uploadedFolder = makeSkillFolder(
  'uploaded-method',
  '上传的可复用方法；用于验证上传即用。',
  '# 上传方法\n\n1. 先读材料。\n2. 再写结论。',
  [{ path: 'references/check.md', content: '检查清单：事实、边界、来源。\n' }],
);

describe('pending attachments for the active Bot conversation', () => {
  it('creates a placeholder conversation, uploads image/file references and validates uploads', async () => {
    const f = await fixture();
    const image = await addImage(f.engine);
    expect(image.attachment).toMatchObject({
      kind: 'image', name: '参考图.png', mediaType: 'image/png', uploadBytes: 4,
      image: { attachmentId: 'sha256:test-image-1', mediaType: 'image/png', bytes: 4, width: 800, height: 600 },
      conversationId: expect.any(String),
    });
    const file = await addFile(f.engine);
    expect(file.attachment).toMatchObject({
      kind: 'file', name: '资料.txt', mediaType: 'text/plain', uploadBytes: Buffer.byteLength('参考资料：上下文需要取舍。\n'),
      file: { attachmentId: 'sha256:test-file-2', name: '资料.txt' },
    });

    await expect(act(f.engine, 'attachment.add', { name: '坏.txt', mediaType: 'text/plain', data: '不是 base64' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('有效的上传数据') });
    await expect(act(f.engine, 'attachment.add', { name: '空.txt', mediaType: 'text/plain', data: '' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('有效的上传数据') });
    await expect(act(f.engine, 'attachment.add', {
      name: '过大.bin', mediaType: 'application/octet-stream', data: Buffer.alloc(20 * 1024 * 1024 + 1).toString('base64'),
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('旧版 JSON 上传上限') });
    await expect(act(f.engine, 'attachment.remove', { attachmentId: 'missing' })).rejects.toMatchObject({ code: 'NOT_FOUND' });

    const reloaded = new StudioEngine({ rootDir: f.dir });
    const persisted = await reloaded.snapshot();
    expect(persisted.conversations).toHaveLength(1);
    expect(persisted.conversations[0]).toMatchObject({ botId: null, title: '新对话', sessionId: '' });
    expect(persisted.pendingAttachments.map(item => item.id)).toEqual([image.attachmentId, file.attachmentId]);
    expect(persisted.creations).toEqual([]);

    f.attachments.saveImage = async () => { throw new Error('附件存储不可用'); };
    await expect(addImage(f.engine, '失败.png')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR', message: expect.stringContaining('附件存储不可用'),
    });

    await act(f.engine, 'attachment.remove', { attachmentId: image.attachmentId });
    expect((await f.engine.snapshot()).pendingAttachments.map(item => item.id)).toEqual([file.attachmentId]);
    expect(await act(f.engine, 'attachment.clear')).toEqual({ cleared: true });
    expect((await f.engine.snapshot()).pendingAttachments).toEqual([]);
  });

  it('consumes streaming uploads by uploadId and rejects invalid or expired uploads', async () => {
    const f = await fixture();
    const stored = await f.engine.saveUploadStream(Readable.from([Buffer.from('流式资料')]));
    expect(stored.bytes).toBe(Buffer.byteLength('流式资料'));
    const added = await act<{ attachmentId: string; attachment: any }>(f.engine, 'attachment.add', {
      name: '流式.txt', mediaType: 'text/plain', uploadId: stored.uploadId,
    });
    expect(added.attachment).toMatchObject({ kind: 'file', name: '流式.txt', uploadBytes: stored.bytes });
    expect(Buffer.from(f.attachments.files[0].data).toString()).toBe('流式资料');
    expect((await f.engine.snapshot()).pendingAttachments.map(item => item.id)).toEqual([added.attachmentId]);

    await expect(act(f.engine, 'attachment.add', { name: '重复.txt', mediaType: 'text/plain', uploadId: stored.uploadId }))
      .rejects.toMatchObject({ code: 'NOT_FOUND', message: expect.stringContaining('上传内容已失效') });
    await expect(act(f.engine, 'attachment.add', { name: '坏.txt', mediaType: 'text/plain', uploadId: '../../etc/passwd' }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('上传标识无效') });
    await expect(act(f.engine, 'attachment.add', { name: '空.txt', mediaType: 'text/plain', uploadId: 'upload-' + '0'.repeat(36) }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
    const interrupted = new Readable({ read() { this.destroy(new Error('network cut')); } });
    await expect(f.engine.saveUploadStream(interrupted)).rejects.toMatchObject({ code: 'IO_ERROR', message: '上传附件失败，请重试。' });
  });

  it('caps the tray at eight files and reports a missing attachment bridge', async () => {
    const f = await fixture();
    const first = await addImage(f.engine);
    await act(f.engine, 'attachment.remove', { attachmentId: first.attachmentId });
    expect((await f.engine.snapshot()).pendingAttachments).toEqual([]);

    for (let index = 0; index < 8; index += 1) await addFile(f.engine, `附件-${index}.txt`);
    await expect(addFile(f.engine, '第九个.txt')).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('最多添加 8 个') });
    expect((await f.engine.snapshot()).pendingAttachments).toHaveLength(8);

    const root = await fixture();
    const noBridge = new StudioEngine({ rootDir: root.dir, now: () => Date.now() });
    await expect(addImage(noBridge)).rejects.toMatchObject({ code: 'ATTACHMENTS_UNAVAILABLE' });
  });

  it('sends the tray attachments with the first message and reuses the same session for confirmation without re-sending them', async () => {
    const f = await fixture();
    const image = await addImage(f.engine);
    const file = await addFile(f.engine);
    await expect(act(f.engine, 'conversation.chat', {
      text: '用参考图和资料写一篇上下文取舍文章。', botId: 'role-llm-research', attachmentIds: [image.attachmentId, 'missing'],
    })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const started = await act<{ creationId: string; sessionId: string; conversationId: string }>(f.engine, 'conversation.chat', {
      text: '用参考图和资料写一篇上下文取舍文章。', botId: 'role-llm-research',
      attachmentIds: [image.attachmentId, file.attachmentId],
    });
    const afterStart = await f.engine.snapshot();
    expect(afterStart.pendingAttachments).toEqual([]);
    const record = afterStart.creations.find(item => item.id === started.creationId)!;
    expect(record.attachments.map(item => item.id)).toEqual([image.attachmentId, file.attachmentId]);
    const call = f.sessions.conversationLaunches[0];
    expect(call.attachments?.map(item => item.id)).toEqual([image.attachmentId, file.attachmentId]);
    expect(call.greeting).toBe('用参考图和资料写一篇上下文取舍文章。');

    await act(f.engine, 'brief.submit', { sessionId: started.sessionId, title: '上下文取舍任务书', content: '# 任务书\n\n结合参考图和资料。' });
    const executed = await act<{ sessionId: string }>(f.engine, 'creation.execute', {
      creationId: started.creationId, title: '上下文取舍任务书', content: '# 任务书\n\n结合参考图和资料。',
    });
    expect(executed.sessionId).toBe(started.sessionId);
    // The confirmed execution prompt only points at the brief file; attachments already live in the same session history.
    expect(f.sessions.followups[0]).toMatchObject({ sessionId: started.sessionId });
    expect(f.sessions.followups[0].attachments).toBeUndefined();
    expect(f.sessions.followups[0].text).not.toContain('## 本次附件');
    expect((await f.engine.snapshot()).creations[0].attachments).toHaveLength(2);
  });

  it('uses all pending attachments when attachmentIds is omitted and keeps other conversations isolated', async () => {
    const f = await fixture();
    const image = await addImage(f.engine, '默认选择的图.png');
    await act(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    const firstConversation = (await f.engine.snapshot()).activeConversationId;
    const started = await act<{ creationId: string; sessionId: string }>(f.engine, 'conversation.chat', { text: '默认使用草稿里的全部附件' });
    expect(f.sessions.conversationLaunches[0].attachments?.map(item => item.id)).toEqual([image.attachmentId]);
    const record = (await f.engine.snapshot()).creations.find(item => item.id === started.creationId)!;
    expect(record.attachments).toHaveLength(1);
    expect((await f.engine.snapshot()).pendingAttachments).toEqual([]);

    const other = await addFile(f.engine, '另一段对话的资料.txt');
    const created = await act<{ conversationId: string }>(f.engine, 'conversation.create');
    expect(created.conversationId).not.toBe(firstConversation);
    // The new conversation starts with an empty visible tray, while the file still belongs to the previous one.
    expect((await f.engine.snapshot()).pendingAttachments).toEqual([]);
    await expect(act(f.engine, 'attachment.remove', { attachmentId: other.attachmentId })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const cleared = await act(f.engine, 'conversation.select', { conversationId: firstConversation });
    expect(cleared.conversationId).toBe(firstConversation);
    expect((await f.engine.snapshot()).pendingAttachments.map(item => item.id)).toEqual([other.attachmentId]);
    await act(f.engine, 'attachment.clear');
    expect((await f.engine.snapshot()).pendingAttachments).toEqual([]);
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

    await act(f.engine, 'role.save', { roleId: 'role-llm-research', skillIds: ['skill_3a0a08e6cb26', uploaded.skillId] });
    const started = await act(f.engine, 'conversation.chat', { text: '用上传 Skill 开始创作', botId: 'role-llm-research' });
    expect(started.sessionId).toBeTruthy();
    expect(f.sessions.conversationLaunches[0].skills.some(item => item.id === uploaded.skillId && item.stableVersion === 1)).toBe(true);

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
