import { afterEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine } from '../src/host/studio';
import { configureTestModel, deterministicAgentSessions, deterministicExecutionBridge, deterministicLlm } from './deterministic-model';
import type { MediaGeneration } from '../src/shared/types';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

const IMAGE_BYTES = Buffer.from([137, 80, 78, 71, 1, 2, 3, 4]);

function mediaRecord(overrides: Partial<MediaGeneration> = {}): MediaGeneration {
  return {
    id: 'media_cover', skillId: 'skill-media-seedream', skillName: '图像生成 · Seedream 5.5',
    capability: 'image', prompt: '一张暖色桌面封面', status: 'succeeded', fileName: 'cover.png',
    provider: 'ark', model: 'doubao-seedream-5-5-261028', modelLabel: 'Seedream 5.5',
    endpoint: 'https://ark.example/api/v3', credentialRef: 'ARK_API_KEY',
    mime: 'image/png', format: 'png', bytes: IMAGE_BYTES.byteLength,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', ...overrides,
  };
}

async function createEngine(options: { media?: MediaGeneration[]; files?: Record<string, Buffer>; seedMedia?: boolean } = {}) {
  const rootDir = await mkdtemp(path.join(tmpdir(), 'creator-studio-assets-'));
  dirs.push(rootDir);
  let seq = 0;
  let tick = 0;
  const engine = new StudioEngine({ rootDir, llm: deterministicLlm(), agentSessions: deterministicAgentSessions(), execution: deterministicExecutionBridge(), makeId: prefix => `${prefix}_${++seq}`, now: () => Date.parse('2026-01-02T03:04:05.000Z') + tick++ * 1000 });
  await configureTestModel(engine);
  if (options.seedMedia) {
    await engine.snapshot();
    if (options.media) {
      const file = path.join(rootDir, 'studio.json');
      const data = JSON.parse(await readFile(file, 'utf8'));
      data.media = options.media;
      await writeFile(file, JSON.stringify(data), 'utf8');
      await mkdir(path.join(rootDir, 'media'), { recursive: true });
      for (const [name, bytes] of Object.entries(options.files ?? {})) {
        await writeFile(path.join(rootDir, 'media', name), bytes);
      }
    }
    return { engine: await reload(rootDir), rootDir };
  }
  return { engine, rootDir };
}

async function reload(rootDir: string): Promise<StudioEngine> {
  return new StudioEngine({ rootDir, llm: deterministicLlm(), agentSessions: deterministicAgentSessions(), execution: deterministicExecutionBridge(), now: () => Date.parse('2026-03-02T03:04:05.000Z') });
}

async function action(engine: StudioEngine, type: string, payload: Record<string, unknown>) {
  return (await engine.dispatch({ type, payload })).result as any;
}

async function createProject(engine: StudioEngine, channels = ['xiaohongshu', 'x'], title = '素材闭环测试') {
  const created = await action(engine, 'project.create', {
    title, brief: '从真实需求出发，把内容与渠道素材放进同一个发布包。', angle: '素材也应属于项目版本。', channelIds: channels,
  });
  return created.projectId as string;
}

function entriesOf(bytes: Buffer) {
  const entries: Array<{ name: string; data: Buffer }> = [];
  let offset = 0;
  while (bytes.readUInt32LE(offset) === 0x04034b50) {
    const size = bytes.readUInt32LE(offset + 18);
    const nameLength = bytes.readUInt16LE(offset + 26);
    const extraLength = bytes.readUInt16LE(offset + 28);
    const name = bytes.subarray(offset + 30, offset + 30 + nameLength).toString('utf8');
    const start = offset + 30 + nameLength + extraLength;
    entries.push({ name, data: bytes.subarray(start, start + size) });
    offset = start + size;
  }
  return entries;
}

describe('channel-bound assets', () => {
  it('validates attachments and invalidates approval when the asset tray changes', async () => {
    const { engine, rootDir } = await createEngine({
      seedMedia: true,
      media: [mediaRecord(), mediaRecord({ id: 'media_pending', status: 'pending', fileName: undefined })],
      files: { 'cover.png': IMAGE_BYTES },
    });
    const ideaId = await createProject(engine, ['xiaohongshu'], '还没生成的选题');
    await expect(engine.dispatch({ type: 'project.attachMedia', payload: { projectId: ideaId, channelId: 'xiaohongshu', mediaId: 'media_cover' } }))
      .rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(engine.dispatch({ type: 'project.detachMedia', payload: { projectId: ideaId, channelId: 'xiaohongshu', mediaId: 'media_cover' } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND', message: '这个素材还没有绑定到当前渠道。' });

    const ghostId = await createProject(engine, ['xiaohongshu'], '幽灵渠道选题');
    await engine.dispatch({ type: 'project.generate', payload: { projectId: ghostId } });
    const dataFile = path.join(rootDir, 'studio.json');
    const ghostData = JSON.parse(await readFile(dataFile, 'utf8'));
    ghostData.projects.find((item: any) => item.id === ghostId).channelIds = ['ghost'];
    await writeFile(dataFile, JSON.stringify(ghostData), 'utf8');
    const ghostEngine = await reload(rootDir);
    await expect(ghostEngine.dispatch({ type: 'project.attachMedia', payload: { projectId: ghostId, channelId: 'ghost', mediaId: 'media_cover' } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND', message: '找不到这个渠道。' });
    await expect(ghostEngine.dispatch({ type: 'project.detachMedia', payload: { projectId: ghostId, channelId: 'ghost', mediaId: 'media_cover' } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND', message: '找不到这个渠道。' });

    const id = await createProject(engine);
    await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    await engine.dispatch({ type: 'project.approve', payload: { projectId: id, note: '初版确认' } });
    await expect(engine.dispatch({ type: 'project.attachMedia', payload: { projectId: id, channelId: 'bilibili', mediaId: 'media_cover' } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: '这个渠道不在当前内容里。' });
    await expect(engine.dispatch({ type: 'project.attachMedia', payload: { projectId: id, channelId: 'xiaohongshu', mediaId: 'missing' } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: '只能挂载生成成功的素材。' });
    await expect(engine.dispatch({ type: 'project.attachMedia', payload: { projectId: id, channelId: 'xiaohongshu', mediaId: 'media_pending' } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    let response = await engine.dispatch({ type: 'project.attachMedia', payload: { projectId: id, channelId: 'xiaohongshu', mediaId: 'media_cover' } });
    expect(response.result).toEqual({ projectId: id, channelId: 'xiaohongshu', mediaId: 'media_cover' });
    let project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('in_review');
    expect(project.approval).toBeNull();
    expect(project.attachments).toEqual([{ mediaId: 'media_cover', channelId: 'xiaohongshu', addedAt: expect.any(String) }]);
    expect(response.snapshot.activities[0].text).toContain('添加了图像素材');

    response = await engine.dispatch({ type: 'project.attachMedia', payload: { projectId: id, channelId: 'xiaohongshu', mediaId: 'media_cover' } });
    project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.attachments).toHaveLength(1);

    await expect(engine.dispatch({ type: 'project.detachMedia', payload: { projectId: id, channelId: 'bilibili', mediaId: 'media_cover' } }))
      .rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    response = await engine.dispatch({ type: 'project.detachMedia', payload: { projectId: id, channelId: 'xiaohongshu', mediaId: 'media_cover' } });
    project = response.snapshot.projects.find(item => item.id === id)!;
    expect(project.status).toBe('in_review');
    expect(project.approval).toBeNull();
    expect(project.attachments).toEqual([]);
    expect(response.snapshot.activities[0].text).toContain('移除了图像素材');
    await expect(engine.dispatch({ type: 'project.detachMedia', payload: { projectId: id, channelId: 'xiaohongshu', mediaId: 'media_cover' } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('copies channel-bound originals into the export, lists them in the manifest and builds a complete ZIP', async () => {
    const { engine, rootDir } = await createEngine({
      seedMedia: true,
      media: [mediaRecord(), mediaRecord({ id: 'media_audio', skillId: 'skill-media-audio', capability: 'audio', fileName: 'voice.wav', mime: 'audio/wav', format: 'wav', prompt: '开场音频', bytes: 3 })],
      files: { 'cover.png': IMAGE_BYTES, 'voice.wav': Buffer.from('wav') },
    });
    const id = await createProject(engine);
    await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    await engine.dispatch({ type: 'project.approve', payload: { projectId: id } });
    await engine.dispatch({ type: 'project.attachMedia', payload: { projectId: id, channelId: 'xiaohongshu', mediaId: 'media_cover' } });
    await engine.dispatch({ type: 'project.attachMedia', payload: { projectId: id, channelId: 'xiaohongshu', mediaId: 'media_audio' } });
    await engine.dispatch({ type: 'project.attachMedia', payload: { projectId: id, channelId: 'x', mediaId: 'media_cover' } });
    await engine.dispatch({ type: 'project.approve', payload: { projectId: id, note: '素材已核对' } });
    const response = await engine.dispatch({ type: 'project.export', payload: { projectId: id } });
    const exportId = (response.result as any).exportId as string;
    const project = response.snapshot.projects.find(item => item.id === id)!;
    const record = response.snapshot.exports.find(item => item.id === exportId)!;
    expect(record.mediaFiles).toHaveLength(3);
    expect(record.mediaFiles!.map(file => file.key)).toEqual([
      'xiaohongshu:media_cover', 'xiaohongshu:media_audio', 'x:media_cover',
    ]);
    expect(record.mediaFiles![0]).toMatchObject({
      mediaId: 'media_cover', channelId: 'xiaohongshu', channelName: '小红书图文', capability: 'image',
      fileName: `${exportId}-xiaohongshu-01-cover.png`, mime: 'image/png', bytes: IMAGE_BYTES.byteLength,
    });
    expect(record.mediaFiles![1].fileName).toBe(`${exportId}-xiaohongshu-02-voice.wav`);
    expect(record.mediaFiles![2].fileName).toBe(`${exportId}-x-01-cover.png`);
    for (const file of record.mediaFiles!) {
      const stored = await readFile(path.join(rootDir, 'exports', file.fileName));
      expect(stored.byteLength).toBe(file.bytes);
    }
    const manifest = await engine.readExportFile(exportId, 'manifest');
    expect(manifest.text).toContain(`素材：${exportId}-xiaohongshu-01-cover.png（图像）`);
    expect(manifest.text).toContain(`素材：${exportId}-xiaohongshu-02-voice.wav（音频）`);
    expect(manifest.text).toContain(`素材：${exportId}-x-01-cover.png（图像）`);
    expect(manifest.text).toContain('完整发布包 ZIP');

    const downloaded = await engine.readExportMedia(exportId, 'xiaohongshu:media_cover');
    expect(downloaded.file.channelId).toBe('xiaohongshu');
    expect(downloaded.bytes).toEqual(IMAGE_BYTES);
    const bundle = JSON.parse((await engine.readExport(exportId)).text);
    expect(bundle.project.attachments).toHaveLength(3);
    expect(project.exportId).toBe(exportId);

    const archive = await engine.readExportArchive(exportId);
    const entries = entriesOf(archive.bytes);
    expect(entries.map(entry => entry.name)).toEqual([
      record.publishFiles![0].fileName, record.publishFiles![1].fileName, record.publishFiles![2].fileName,
      record.mediaFiles![0].fileName, record.mediaFiles![1].fileName, record.mediaFiles![2].fileName, record.fileName,
    ]);
    expect(entries[4].data.toString()).toBe('wav');
    expect(JSON.parse(entries[6].data.toString()).contentHash).toMatch(/^[a-f0-9]{64}$/);
    expect(entries[1].data.toString()).toContain('【标题】');
    await rm(path.join(rootDir, 'media', 'cover.png'));
    await rm(path.join(rootDir, 'media', 'voice.wav'));
    const afterSourceRemoval = await engine.readExportArchive(exportId);
    expect(entriesOf(afterSourceRemoval.bytes)).toHaveLength(7);
    expect((await engine.readExportMedia(exportId, 'xiaohongshu:media_cover')).bytes).toEqual(IMAGE_BYTES);
  });

  it('reports missing and unreadable source or export parts instead of silently skipping assets', async () => {
    const { engine, rootDir } = await createEngine({ seedMedia: true, media: [mediaRecord()], files: { 'cover.png': IMAGE_BYTES } });
    const id = await createProject(engine, ['xiaohongshu']);
    await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    await engine.dispatch({ type: 'project.approve', payload: { projectId: id } });
    await engine.dispatch({ type: 'project.attachMedia', payload: { projectId: id, channelId: 'xiaohongshu', mediaId: 'media_cover' } });
    await engine.dispatch({ type: 'project.approve', payload: { projectId: id } });

    await rm(path.join(rootDir, 'media', 'cover.png'));
    await expect(engine.dispatch({ type: 'project.export', payload: { projectId: id } }))
      .rejects.toMatchObject({ code: 'NOT_FOUND', message: '绑定的素材文件不存在，请重新挂载后再导出。' });
    expect((await engine.snapshot()).exports).toHaveLength(0);

    await mkdir(path.join(rootDir, 'media', 'cover.png'));
    await expect((await reload(rootDir)).dispatch({ type: 'project.export', payload: { projectId: id } }))
      .rejects.toMatchObject({ code: 'IO_ERROR' });
    await rm(path.join(rootDir, 'media', 'cover.png'), { recursive: true, force: true });
    await writeFile(path.join(rootDir, 'media', 'cover.png'), IMAGE_BYTES);

    const dataPath = path.join(rootDir, 'studio.json');
    let data = JSON.parse(await readFile(dataPath, 'utf8'));
    data.media[0].status = 'failed';
    await writeFile(dataPath, JSON.stringify(data), 'utf8');
    await expect((await reload(rootDir)).dispatch({ type: 'project.export', payload: { projectId: id } }))
      .rejects.toMatchObject({ code: 'INVALID_STATE', message: '绑定的素材已不可用，请移除后重新导出。' });
    data.media[0].status = 'succeeded';
    await writeFile(dataPath, JSON.stringify(data), 'utf8');

    const finalEngine = await reload(rootDir);
    const exported = await finalEngine.dispatch({ type: 'project.export', payload: { projectId: id } });
    const exportId = (exported.result as any).exportId as string;
    const record = (await finalEngine.snapshot()).exports.find(item => item.id === exportId)!;
    await expect(finalEngine.readExportMedia(exportId, 'xiaohongshu:missing')).rejects.toMatchObject({ code: 'NOT_FOUND', message: '找不到这个发布包素材。' });
    await expect(finalEngine.readExportMedia('missing', 'xiaohongshu:media_cover')).rejects.toMatchObject({ code: 'NOT_FOUND', message: '找不到这个导出包。' });
    await expect(finalEngine.readExportArchive('missing')).rejects.toMatchObject({ code: 'NOT_FOUND', message: '找不到这个导出包。' });

    const exportedMedia = path.join(rootDir, 'exports', record.mediaFiles![0].fileName);
    const exportedBytes = await readFile(exportedMedia);
    await rm(exportedMedia);
    await expect(finalEngine.readExportMedia(exportId, 'xiaohongshu:media_cover')).rejects.toMatchObject({ code: 'NOT_FOUND', message: '发布包素材不存在。' });
    await expect(finalEngine.readExportArchive(exportId)).rejects.toMatchObject({ code: 'NOT_FOUND', message: '发布包素材不存在。' });
    await writeFile(exportedMedia, exportedBytes);

    data = JSON.parse(await readFile(dataPath, 'utf8'));
    data.exports[0].mediaFiles[0].fileName = '../evil.png';
    await writeFile(dataPath, JSON.stringify(data), 'utf8');
    await expect((await reload(rootDir)).readExportMedia(exportId, 'xiaohongshu:media_cover')).rejects.toMatchObject({ message: '导出文件名不安全。' });
    data.exports[0].mediaFiles[0].fileName = record.mediaFiles![0].fileName;
    await writeFile(dataPath, JSON.stringify(data), 'utf8');

    await rm(path.join(rootDir, 'exports', record.mediaFiles![0].fileName));
    await mkdir(path.join(rootDir, 'exports', record.mediaFiles![0].fileName));
    await expect((await reload(rootDir)).readExportMedia(exportId, 'xiaohongshu:media_cover')).rejects.toMatchObject({ code: 'IO_ERROR' });
  });

  it('treats legacy exports without publish files as unarchivable while keeping their JSON readable', async () => {
    const { engine, rootDir } = await createEngine();
    const id = await createProject(engine, ['xiaohongshu']);
    await engine.dispatch({ type: 'project.generate', payload: { projectId: id } });
    await engine.dispatch({ type: 'project.approve', payload: { projectId: id } });
    const exported = await engine.dispatch({ type: 'project.export', payload: { projectId: id } });
    const exportId = (exported.result as any).exportId as string;
    expect((await engine.snapshot()).exports[0].mediaFiles).toEqual([]);
    const file = path.join(rootDir, 'studio.json');
    const data = JSON.parse(await readFile(file, 'utf8'));
    delete data.exports[0].publishFiles;
    delete data.exports[0].mediaFiles;
    await writeFile(file, JSON.stringify(data), 'utf8');
    const legacy = await reload(rootDir);
    await expect(legacy.readExportArchive(exportId)).rejects.toMatchObject({ code: 'NOT_FOUND', message: '这个导出没有可打包的发布文件。' });
    expect(JSON.parse((await legacy.readExport(exportId)).text).format).toBe('dsh-creator-studio.export');
  });
});
