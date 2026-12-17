import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { StudioEngine } from '../src/host/studio';
import { MediaCallError, mediaMime, type MediaBridge, type MediaCall, type MediaDownload, type MediaSubmission } from '../src/host/media';
import { ARK_MEDIA_CREDENTIAL_REF, ARK_MEDIA_ENDPOINT } from '../src/host/media-library';
import { createSeedData } from '../src/host/seed';
import type { StudioData } from '../src/shared/types';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

const NOW = Date.parse('2026-06-01T08:00:00.000Z');

function fixedIds() {
  let seq = 0;
  let media = 0;
  return (prefix: string) => prefix === 'media' ? `media_${++media}` : `${prefix}_${++seq}`;
}

async function makeDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-media-'));
  dirs.push(dir);
  return dir;
}

async function createEngine(options: { media?: MediaBridge | null; makeId?: (prefix: string) => string } = {}) {
  const rootDir = await makeDir();
  let tick = 0;
  const engine = new StudioEngine({
    rootDir,
    now: () => NOW + tick++ * 1000,
    makeId: options.makeId ?? fixedIds(),
    ...(options.media !== undefined ? { media: options.media } : {}),
  });
  return { engine, rootDir };
}

async function writeSeed(rootDir: string, mutate: (data: any) => void = () => undefined): Promise<void> {
  const data: any = createSeedData(new Date(NOW).toISOString(), fixedIds());
  mutate(data);
  await writeFile(path.join(rootDir, 'studio.json'), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function fakeMedia(options: {
  submit?: (call: MediaCall) => Promise<MediaSubmission> | MediaSubmission;
  poll?: (call: MediaCall & { taskId: string }) => Promise<MediaSubmission> | MediaSubmission;
  download?: (call: MediaCall, url: string) => Promise<MediaDownload> | MediaDownload;
} = {}) {
  const submitted: MediaCall[] = [];
  const polled: Array<MediaCall & { taskId: string }> = [];
  const downloads: Array<{ call: MediaCall; url: string }> = [];
  const bridge: MediaBridge = {
    submit: vi.fn(async (call: MediaCall) => {
      submitted.push(call);
      const fallback: MediaSubmission = {
        status: 'succeeded',
        fileUrl: 'https://cdn.test/image.png',
        format: 'png',
        mime: 'image/png',
        width: 32,
        height: 24,
        usage: { total_tokens: 7 },
      };
      return options.submit?.(call) ?? fallback;
    }),
    poll: vi.fn(async (call: MediaCall & { taskId: string }) => {
      polled.push(call);
      const fallback: MediaSubmission = { status: 'pending', taskId: call.taskId };
      return options.poll?.(call) ?? fallback;
    }),
    download: vi.fn(async (call: MediaCall, url: string) => {
      downloads.push({ call, url });
      const fallback: MediaDownload = { bytes: new Uint8Array([1, 2, 3]), contentType: 'image/png' };
      return options.download?.(call, url) ?? fallback;
    }),
  };
  return { bridge, submitted, polled, downloads };
}

const imageCall = (overrides: Partial<MediaCall> = {}): MediaCall => ({
  capability: 'image',
  provider: 'ark',
  model: 'doubao-seedream-5-5-261028',
  endpoint: ARK_MEDIA_ENDPOINT,
  credentialRef: ARK_MEDIA_CREDENTIAL_REF,
  prompt: '暖炭桌面',
  ...overrides,
});

describe('initial multimodal Skill library and v3 migration', () => {
  it('seeds four executable initial media Skills and four real model profiles', async () => {
    const { engine } = await createEngine();
    const snapshot = await engine.snapshot();
    expect(snapshot.version).toBe(3);
    expect(snapshot.media).toEqual([]);
    expect(snapshot.skills).toHaveLength(10);
    const mediaSkills = snapshot.skills.filter(skill => skill.media);
    expect(mediaSkills.map(skill => [skill.id, skill.media!.capability])).toEqual([
      ['skill-media-seedream', 'image'],
      ['skill-media-seedance', 'video'],
      ['skill-media-seed-audio', 'audio'],
      ['skill-media-seed3d', '3d'],
    ]);
    for (const skill of mediaSkills) {
      expect(skill.builtin).toBe(true);
      expect(skill.stableVersion).toBe(1);
      expect(skill.draft).toBe(skill.versions[0].content);
      expect(skill.media!.docsUrl).toMatch(/^https:\/\/docs\.volcengine\.com\//);
    }
    expect(mediaSkills.find(skill => skill.id === 'skill-media-seed3d')!.media!.defaultPrompt).toBe('');
    expect(snapshot.models.some(model => model.id === 'model-cover-slot')).toBe(false);
    expect(snapshot.models.some(model => model.id === 'model-video-slot')).toBe(false);
    const mediaModels = snapshot.models.filter(model => model.capability !== 'text');
    expect(mediaModels.map(model => [model.capability, model.model, model.provider, model.endpoint, model.credentialRef])).toEqual([
      ['image', 'doubao-seedream-5-5-261028', 'ark', ARK_MEDIA_ENDPOINT, ARK_MEDIA_CREDENTIAL_REF],
      ['video', 'doubao-seedance-2-5-flash-261115', 'ark', ARK_MEDIA_ENDPOINT, ARK_MEDIA_CREDENTIAL_REF],
      ['audio', 'doubao-seed-audio-1-5-261128', 'ark', ARK_MEDIA_ENDPOINT, ARK_MEDIA_CREDENTIAL_REF],
      ['3d', 'doubao-seed3d-2-0-260328', 'ark', ARK_MEDIA_ENDPOINT, ARK_MEDIA_CREDENTIAL_REF],
    ]);
  });

  it('upgrades v2 data, installs the initial library once and keeps existing edits', async () => {
    const { engine, rootDir } = await createEngine();
    await engine.snapshot();
    // Build a v2-shaped file from a fresh seed: no media array, no media Skills,
    // old placeholder slots, and one user-edited Skill draft.
    const legacy: any = createSeedData(new Date(NOW).toISOString(), fixedIds());
    legacy.version = 2;
    delete legacy.media;
    legacy.skills = legacy.skills.filter((skill: any) => !skill.media);
    legacy.skills[0].draft = '我的旧版自定义草稿';
    legacy.models = legacy.models.filter((model: any) => model.capability === 'text').concat([
      { id: 'model-cover-slot', name: '封面图能力槽', provider: '未连接', capability: 'image', status: 'not_configured', description: '', note: '', revision: 1, updatedAt: NOW.toString() },
      { id: 'model-video-slot', name: '视频能力槽', provider: '未连接', capability: 'video', status: 'not_configured', description: '', note: '', revision: 1, updatedAt: NOW.toString() },
    ]);
    await writeFile(path.join(rootDir, 'studio.json'), JSON.stringify(legacy), 'utf8');
    const reader = new StudioEngine({ rootDir, now: () => NOW });
    const upgraded = await reader.snapshot();
    expect(upgraded.version).toBe(3);
    expect(upgraded.skills).toHaveLength(10);
    expect(upgraded.skills[0].draft).toBe('我的旧版自定义草稿');
    expect(upgraded.skills.filter(skill => skill.media)).toHaveLength(4);
    expect(upgraded.media).toEqual([]);
    expect(upgraded.models.some(model => model.id === 'model-cover-slot')).toBe(false);
    expect(upgraded.models.some(model => model.id === 'model-video-slot')).toBe(false);
    expect(upgraded.models.filter(model => model.capability !== 'text')).toHaveLength(4);
    const stored = JSON.parse(await readFile(path.join(rootDir, 'studio.json'), 'utf8'));
    expect(stored.version).toBe(3);
    expect(stored.media).toEqual([]);
    expect(stored.skills).toHaveLength(10);
    // Reopening is idempotent (no duplicate initial Skills or models).
    const reopened = await new StudioEngine({ rootDir, now: () => NOW }).snapshot();
    expect(reopened.skills).toHaveLength(10);
    expect(reopened.models).toHaveLength(4);
    expect(reopened.models.some(model => model.capability === 'text' || model.id === 'model-local-text')).toBe(false);
  });

  it('does not duplicate a user media model that already matches a built-in model', async () => {
    const { engine, rootDir } = await createEngine();
    await engine.snapshot();
    const data: any = createSeedData(new Date(NOW).toISOString(), fixedIds());
    data.version = 2;
    delete data.media;
    data.skills = data.skills.filter((skill: any) => !skill.media);
    data.models = data.models.filter((model: any) => !model.credentialRef && model.id !== 'model-cover-slot' && model.id !== 'model-video-slot');
    data.models.push({
      id: 'my-seedream', name: '用户自己的图像模型', provider: 'ark', capability: 'image',
      model: 'doubao-seedream-5-5-261028', endpoint: 'https://custom.example/v3', credentialRef: 'MY_KEY', status: 'preview',
      description: '自定义', note: '自定义', revision: 4, updatedAt: '2026-01-01T00:00:00.000Z',
    });
    data.models.push({ ...data.models[0], id: 'unrelated-untouched' });
    await writeFile(path.join(rootDir, 'studio.json'), JSON.stringify(data), 'utf8');
    const upgraded = await new StudioEngine({ rootDir, now: () => NOW }).snapshot();
    expect(upgraded.models.some(model => model.id === 'model-image-seedream')).toBe(false);
    expect(upgraded.models.find(model => model.id === 'my-seedream')).toMatchObject({ endpoint: 'https://custom.example/v3', revision: 4 });
    // Unrelated placeholder-like data is preserved too.
    expect(upgraded.models.some(model => model.id === 'unrelated-untouched')).toBe(true);
  });

  it('refreshes untouched v2 role copy and persists v3 data when only role migration changed', async () => {
    const { engine, rootDir } = await createEngine();
    await engine.snapshot();
    const data: any = createSeedData(new Date(NOW).toISOString(), fixedIds());
    const visual = data.roles.find((role: any) => role.id === 'role-visual');
    visual.description = '负责封面简报、配图规划与素材槽位，不接管文字判断。';
    visual.instructions = '先读标题与核心判断。\n每张图只承担一个信息任务。\n生成图片前先确认图片模型槽位是否已连接。';
    visual.tools = ['封面简报', '图片能力槽（未连接）'];
    visual.revision = 2;
    const video = data.roles.find((role: any) => role.id === 'role-video');
    video.description = '我自己的视频岗位描述';
    video.tools = ['视频脚本', '分镜清单', '视频能力槽（未连接）'];
    const custom = data.roles.find((role: any) => role.id === 'role-researcher');
    custom.tools = ['我的自定义工具'];
    await writeFile(path.join(rootDir, 'studio.json'), JSON.stringify(data), 'utf8');
    const reread = new StudioEngine({ rootDir, now: () => NOW }).snapshot();
    const upgraded = await reread;
    const visualAfter = upgraded.roles.find(role => role.id === 'role-visual')!;
    expect(visualAfter).toMatchObject({
      description: '负责封面简报、配图规划与图像生成，不接管文字判断。',
      tools: ['封面简报', '图像生成 · Seedream 5.5'],
      revision: 3,
    });
    expect(visualAfter.instructions).toContain('需要配图时调用「图像生成 · Seedream 5.5」');
    expect(visualAfter.instructions).not.toContain('未连接');
    const videoAfter = upgraded.roles.find(role => role.id === 'role-video')!;
    expect(videoAfter.description).toBe('我自己的视频岗位描述');
    expect(videoAfter.tools).toEqual(['视频脚本', '分镜清单', '视频生成 · Seedance 2.5 Flash']);
    expect(videoAfter.revision).toBe(2);
    expect(upgraded.roles.find(role => role.id === 'role-researcher')!.tools).toEqual(['我的自定义工具']);
    const stored = JSON.parse(await readFile(path.join(rootDir, 'studio.json'), 'utf8'));
    expect(stored.roles.find((role: any) => role.id === 'role-visual').tools).toEqual(['封面简报', '图像生成 · Seedream 5.5']);
    // The idempotent second read does not bump revisions again.
    const again = await new StudioEngine({ rootDir, now: () => NOW }).snapshot();
    expect(again.roles.find(role => role.id === 'role-visual')!.revision).toBe(3);
  });
});

describe('media.generate engine flow', () => {
  it('generates an image through an initial Skill and persists bytes plus metadata', async () => {
    const media = fakeMedia();
    const { engine, rootDir } = await createEngine({ media: media.bridge });
    const before = await engine.snapshot();
    const response = await engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: '  暖炭桌面  ' } });
    expect(response.result).toEqual({ mediaId: 'media_1', status: 'succeeded' });
    expect(media.submitted).toEqual([imageCall({ prompt: '暖炭桌面' })]);
    expect(media.downloads).toEqual([{ call: imageCall({ prompt: '暖炭桌面' }), url: 'https://cdn.test/image.png' }]);
    const record = response.snapshot.media[0];
    expect(record).toMatchObject({
      id: 'media_1', skillId: 'skill-media-seedream', skillName: '图像生成 · Seedream 5.5', capability: 'image',
      provider: 'ark', model: 'doubao-seedream-5-5-261028', modelLabel: 'Seedream 5.5',
      endpoint: ARK_MEDIA_ENDPOINT, credentialRef: ARK_MEDIA_CREDENTIAL_REF,
      prompt: '暖炭桌面', status: 'succeeded', fileName: 'media_1.png', mime: 'image/png', format: 'png',
      bytes: 3, width: 32, height: 24, usage: { total_tokens: 7 },
    });
    expect(Date.parse(record.completedAt!)).toBeGreaterThanOrEqual(Date.parse(record.createdAt));
    expect(response.snapshot.activities[0]).toMatchObject({ kind: 'media', text: expect.stringContaining('图像生成 · Seedream 5.5') });
    expect(response.snapshot.projects).toHaveLength(before.projects.length);
    const bytes = await readFile(path.join(rootDir, 'media', 'media_1.png'));
    expect(Array.from(bytes)).toEqual([1, 2, 3]);
    const artifact = await engine.readMedia('media_1');
    expect(Array.from(artifact.bytes)).toEqual([1, 2, 3]);
    expect(artifact.contentType).toBe('image/png');
    expect(artifact.record.id).toBe('media_1');
    const saved = JSON.parse(await readFile(path.join(rootDir, 'studio.json'), 'utf8'));
    expect(saved.media).toHaveLength(1);
    expect(JSON.stringify(saved)).not.toContain('ARK_API_KEY=');
  });

  it('uses content-type and format fallbacks when a bridge omits metadata', async () => {
    const media = fakeMedia({
      submit: () => ({ status: 'succeeded', fileUrl: 'data:image/jpeg;base64,AAEC' }),
      download: () => ({ bytes: new Uint8Array([4, 5]), contentType: 'image/jpeg; charset=binary' }),
    });
    const { engine } = await createEngine({ media: media.bridge });
    const response = await engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'fallback' } });
    const record = response.snapshot.media[0];
    expect(record.format).toBe('png');
    expect(record.fileName).toBe('media_1.png');
    expect(record.mime).toBe('image/jpeg');
    expect(record.width).toBeUndefined();
    expect(record.durationMs).toBeUndefined();
    expect(record.usage).toBeUndefined();
  });

  it('validates Skill, bridge, prompt and model configuration', async () => {
    const media = fakeMedia();
    const { engine, rootDir } = await createEngine({ media: media.bridge });
    await expect(engine.dispatch({ type: 'media.generate', payload: { skillId: 'ghost', prompt: 'x' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-source-check', prompt: 'x' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: '   ' } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x'.repeat(4001) } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(media.submitted).toHaveLength(0);

    const noBridge = await createEngine();
    await expect(noBridge.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } })).rejects.toMatchObject({ code: 'MEDIA_UNAVAILABLE' });

    for (const [mutator, code] of [
      [(data: any) => { data.models.find((model: any) => model.capability === 'image').capability = 'video'; }, 'MEDIA_NOT_CONFIGURED'],
      [(data: any) => { delete data.models.find((model: any) => model.capability === 'image').endpoint; }, 'MEDIA_NOT_CONFIGURED'],
      [(data: any) => { delete data.models.find((model: any) => model.capability === 'image').credentialRef; }, 'MEDIA_CREDENTIAL_MISSING'],
      [(data: any) => { data.models.find((model: any) => model.capability === 'image').model = '  '; }, 'MEDIA_NOT_CONFIGURED'],
    ] as Array<[(data: any) => void, string]>) {
      const dir = await makeDir();
      await writeSeed(dir, mutator);
      const configured = new StudioEngine({ rootDir: dir, now: () => NOW, makeId: fixedIds(), media: media.bridge });
      await expect(configured.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } })).rejects.toMatchObject({ code });
    }
    // Silence the unused temp variable warning for the first engine while proving it was initialized.
    expect(rootDir).toBeTruthy();
  });

  it('validates and submits image-to-3D tasks with the default prompt and source URL', async () => {
    const media = fakeMedia({ submit: () => ({ status: 'pending', taskId: 'cgt-3d', format: 'zip', mime: 'application/zip' }) });
    const { engine } = await createEngine({ media: media.bridge });
    for (const imageUrl of ['', 'not a url', 'ftp://cdn.test/a.png', `https://cdn.test/${'a'.repeat(8200)}`]) {
      await expect(engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seed3d', imageUrl } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    }
    const response = await engine.dispatch({
      type: 'media.generate',
      payload: { skillId: 'skill-media-seed3d', imageUrl: 'https://cdn.test/reference.png' },
    });
    expect(response.result).toEqual({ mediaId: 'media_1', status: 'pending' });
    expect(media.submitted).toEqual([{
      capability: '3d', provider: 'ark', model: 'doubao-seed3d-2-0-260328', endpoint: ARK_MEDIA_ENDPOINT,
      credentialRef: ARK_MEDIA_CREDENTIAL_REF, prompt: '从参考图生成 3D 模型', imageUrl: 'https://cdn.test/reference.png',
    }]);
    expect(response.snapshot.media[0]).toMatchObject({
      status: 'pending', taskId: 'cgt-3d', format: 'zip', mime: 'application/zip', sourceImageUrl: 'https://cdn.test/reference.png',
    });
    expect(media.downloads).toHaveLength(0);
  });

  it('records a failed remote task and maps bridge errors without committing partial state', async () => {
    const failed = fakeMedia({ submit: () => ({ status: 'failed', error: 'quota exhausted' }) });
    const { engine } = await createEngine({ media: failed.bridge });
    const response = await engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } });
    expect(response.snapshot.media[0]).toMatchObject({ status: 'failed', error: 'quota exhausted' });
    expect(response.snapshot.media[0].completedAt).toBeTruthy();
    expect(failed.downloads).toHaveLength(0);

    const failedNoMessage = fakeMedia({ submit: () => ({ status: 'failed' }) });
    const second = await createEngine({ media: failedNoMessage.bridge });
    const noMessage = await second.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } });
    expect(noMessage.snapshot.media[0].error).toBe('媒体生成失败。');

    const missingUrl = fakeMedia({ submit: () => ({ status: 'succeeded', format: 'png' }) });
    const third = await createEngine({ media: missingUrl.bridge });
    await expect(third.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } })).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
    expect((await third.engine.snapshot()).media).toEqual([]);

    const downloadFailure = fakeMedia({ download: () => { throw new MediaCallError('disk stream broke', 'MEDIA_DOWNLOAD_FAILED'); } });
    const fourth = await createEngine({ media: downloadFailure.bridge });
    await expect(fourth.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } })).rejects.toMatchObject({ code: 'MEDIA_DOWNLOAD_FAILED', message: 'disk stream broke' });
    expect((await fourth.engine.snapshot()).media).toEqual([]);

    const callError = fakeMedia({ submit: () => { throw new MediaCallError('Ark rejected it', 'MEDIA_API_ERROR'); } });
    const fifth = await createEngine({ media: callError.bridge });
    await expect(fifth.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } })).rejects.toMatchObject({ code: 'MEDIA_API_ERROR', message: 'Ark rejected it' });

    const plainError = fakeMedia({ submit: () => { throw new Error('plain upstream error'); } });
    const sixth = await createEngine({ media: plainError.bridge });
    await expect(sixth.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } })).rejects.toMatchObject({ message: 'plain upstream error' });

    const stringError = fakeMedia({ submit: () => { throw 'something odd'; } });
    const seventh = await createEngine({ media: stringError.bridge });
    await expect(seventh.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } })).rejects.toMatchObject({ code: 'MEDIA_ERROR', message: '媒体生成失败，请稍后重试。' });
  });
});

describe('async video and 3D task lifecycle', () => {
  it('submits a video task, polls through pending to success and persists MP4 bytes', async () => {
    let pollCount = 0;
    const media = fakeMedia({
      submit: () => ({ status: 'pending', taskId: 'task-1', format: 'mp4', mime: 'video/mp4' }),
      poll: () => {
        pollCount += 1;
        return pollCount === 1 ? { status: 'pending', taskId: 'task-1' } : {
          status: 'succeeded', taskId: 'task-1', fileUrl: 'https://cdn.test/video.mp4', format: 'mp4', mime: 'video/mp4',
          durationMs: 5000, usage: { completion_tokens: 108900 },
        };
      },
      download: () => ({ bytes: new Uint8Array([9, 8, 7, 6, 5]), contentType: 'video/mp4' }),
    });
    const { engine, rootDir } = await createEngine({ media: media.bridge });
    const submitted = await engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedance', prompt: '镜头横移' } });
    expect(submitted.result).toEqual({ mediaId: 'media_1', status: 'pending' });
    expect(media.submitted[0]).toMatchObject({
      capability: 'video', provider: 'ark', model: 'doubao-seedance-2-5-flash-261115',
      endpoint: ARK_MEDIA_ENDPOINT, credentialRef: ARK_MEDIA_CREDENTIAL_REF, prompt: '镜头横移',
    });
    expect(submitted.snapshot.media[0]).toMatchObject({ status: 'pending', taskId: 'task-1', format: 'mp4', mime: 'video/mp4' });
    expect(submitted.snapshot.media[0].fileName).toBeUndefined();

    const first = await engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } });
    expect(first.result).toEqual({ mediaId: 'media_1', status: 'pending' });
    expect(first.snapshot.media[0].updatedAt).not.toBe(submitted.snapshot.media[0].updatedAt);
    expect(media.polled[0]).toEqual({
      capability: 'video', provider: 'ark', model: 'doubao-seedance-2-5-flash-261115',
      endpoint: ARK_MEDIA_ENDPOINT, credentialRef: ARK_MEDIA_CREDENTIAL_REF, prompt: '镜头横移', taskId: 'task-1',
    });
    expect(media.downloads).toHaveLength(0);

    const second = await engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } });
    expect(second.result).toEqual({ mediaId: 'media_1', status: 'succeeded' });
    const record = second.snapshot.media[0];
    expect(record).toMatchObject({
      status: 'succeeded', fileName: 'media_1.mp4', mime: 'video/mp4', format: 'mp4', bytes: 5,
      durationMs: 5000, usage: { completion_tokens: 108900 }, taskId: 'task-1',
    });
    expect(media.downloads[0].url).toBe('https://cdn.test/video.mp4');
    expect(Array.from(await readFile(path.join(rootDir, 'media', 'media_1.mp4')))).toEqual([9, 8, 7, 6, 5]);
    expect(second.snapshot.activities[0]).toMatchObject({ kind: 'media', text: expect.stringContaining('Seedance') });

    const third = await engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } });
    expect(third.result).toEqual({ mediaId: 'media_1', status: 'succeeded' });
    expect(media.polled).toHaveLength(2);
  });

  it('completes image-to-3D polling, keeps the source URL for the task and saves a ZIP', async () => {
    const media = fakeMedia({
      submit: () => ({ status: 'pending', taskId: 'task-3d', format: 'zip', mime: 'application/zip' }),
      poll: () => ({ status: 'succeeded', taskId: 'task-3d', fileUrl: 'https://cdn.test/model.zip' }),
      download: () => ({ bytes: new Uint8Array([80, 75, 3, 4]), contentType: 'application/zip' }),
    });
    const { engine, rootDir } = await createEngine({ media: media.bridge });
    await engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seed3d', imageUrl: 'https://cdn.test/ref.png' } });
    const refreshed = await engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } });
    expect(media.polled[0]).toMatchObject({ capability: '3d', taskId: 'task-3d', imageUrl: 'https://cdn.test/ref.png' });
    expect(refreshed.snapshot.media[0]).toMatchObject({
      status: 'succeeded', fileName: 'media_1.zip', mime: 'application/zip', format: 'zip', bytes: 4,
    });
    const artifact = await engine.readMedia('media_1');
    expect(artifact.contentType).toBe('application/zip');
    expect(Array.from(await readFile(path.join(rootDir, 'media', 'media_1.zip')))).toEqual([80, 75, 3, 4]);
  });

  it('handles failed tasks, missing task ids and missing files', async () => {
    const pendingOnly = fakeMedia({ submit: () => ({ status: 'pending' }) });
    const missingTask = await createEngine({ media: pendingOnly.bridge });
    await missingTask.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedance', prompt: 'x' } });
    await expect(missingTask.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    await expect(missingTask.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'ghost' } })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(missingTask.engine.dispatch({ type: 'media.refresh', payload: {} })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    const failed = fakeMedia({ submit: () => ({ status: 'pending', taskId: 'task-fail' }), poll: () => ({ status: 'failed', taskId: 'task-fail', error: 'render exploded' }) });
    const failedEngine = await createEngine({ media: failed.bridge });
    await failedEngine.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedance', prompt: 'x' } });
    const exhausted = await failedEngine.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } });
    expect(exhausted.result).toEqual({ mediaId: 'media_1', status: 'failed' });
    expect(exhausted.snapshot.media[0]).toMatchObject({ status: 'failed', error: 'render exploded', completedAt: expect.any(String) });
    expect(exhausted.snapshot.activities[0]).toMatchObject({ kind: 'media', text: expect.stringContaining('失败') });
    const again = await failedEngine.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } });
    expect(again.result).toEqual({ mediaId: 'media_1', status: 'failed' });
    expect(failed.polled).toHaveLength(1);

    const failNoMessage = fakeMedia({ submit: () => ({ status: 'pending', taskId: 'task-fail' }), poll: () => ({ status: 'failed', taskId: 'task-fail' }) });
    const second = await createEngine({ media: failNoMessage.bridge });
    await second.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedance', prompt: 'x' } });
    const noError = await second.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } });
    expect(noError.snapshot.media[0].error).toBe('媒体任务生成失败。');

    const successNoUrl = fakeMedia({ submit: () => ({ status: 'pending', taskId: 'task-no-url' }), poll: () => ({ status: 'succeeded', taskId: 'task-no-url' }) });
    const third = await createEngine({ media: successNoUrl.bridge });
    await third.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedance', prompt: 'x' } });
    await expect(third.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } })).rejects.toMatchObject({ code: 'MEDIA_OUTPUT_INVALID' });
    expect((await third.engine.snapshot()).media[0]).toMatchObject({ status: 'pending' });

    const media = fakeMedia();
    const { engine } = await createEngine({ media: media.bridge });
    await expect(engine.readMedia('ghost')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(engine.readMedia('media_1')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('keeps pending state on poll and download errors and reports a missing bridge', async () => {
    const pollError = fakeMedia({ submit: () => ({ status: 'pending', taskId: 'task-x' }), poll: () => { throw new MediaCallError('poll failed', 'MEDIA_REQUEST_FAILED'); } });
    const first = await createEngine({ media: pollError.bridge });
    await first.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedance', prompt: 'x' } });
    await expect(first.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } })).rejects.toMatchObject({ code: 'MEDIA_REQUEST_FAILED' });
    expect((await first.engine.snapshot()).media[0].status).toBe('pending');

    const downloadError = fakeMedia({
      submit: () => ({ status: 'pending', taskId: 'task-y' }),
      poll: () => ({ status: 'succeeded', taskId: 'task-y', fileUrl: 'https://cdn.test/v.mp4', format: 'mp4', mime: 'video/mp4' }),
      download: () => { throw new MediaCallError('download failed', 'MEDIA_DOWNLOAD_FAILED'); },
    });
    const second = await createEngine({ media: downloadError.bridge });
    await second.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedance', prompt: 'x' } });
    await expect(second.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } })).rejects.toMatchObject({ code: 'MEDIA_DOWNLOAD_FAILED' });
    expect((await second.engine.snapshot()).media[0].status).toBe('pending');
    await expect(second.engine.readMedia('media_1')).rejects.toMatchObject({ code: 'NOT_FOUND' });

    const plain = fakeMedia({ submit: () => ({ status: 'pending', taskId: 'task-z' }), poll: () => { throw new Error('poll exploded'); } });
    const third = await createEngine({ media: plain.bridge });
    await third.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedance', prompt: 'x' } });
    await expect(third.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } })).rejects.toMatchObject({ message: 'poll exploded' });

    const odd = fakeMedia({ submit: () => ({ status: 'pending', taskId: 'task-odd' }), poll: () => { throw 'poll odd'; } });
    const fourth = await createEngine({ media: odd.bridge });
    await fourth.engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedance', prompt: 'x' } });
    await expect(fourth.engine.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } })).rejects.toMatchObject({ code: 'MEDIA_ERROR' });

    // A pending record reopened without a media bridge cannot be polled.
    const noBridge = new StudioEngine({ rootDir: first.rootDir, now: () => NOW });
    await expect(noBridge.dispatch({ type: 'media.refresh', payload: { mediaId: 'media_1' } })).rejects.toMatchObject({ code: 'MEDIA_UNAVAILABLE' });
  });

  it('reports a missing stored artifact and supports 3D MIME fallback', async () => {
    const media = fakeMedia();
    const { engine, rootDir } = await createEngine({ media: media.bridge });
    await engine.dispatch({ type: 'media.generate', payload: { skillId: 'skill-media-seedream', prompt: 'x' } });
    await rm(path.join(rootDir, 'media', 'media_1.png'));
    await expect(engine.readMedia('media_1')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(mediaMime('3d', 'zip')).toBe('application/zip');
  });
});

describe('model profile media fields', () => {
  it('saves 3D capability, endpoint and credentialRef without storing any secret value', async () => {
    const { engine } = await createEngine();
    const created = await engine.dispatch({
      type: 'model.save',
      payload: {
        name: '自定义 3D', provider: 'ark', capability: '3d', model: 'custom-3d',
        endpoint: 'https://ark.example/api/v3', credentialRef: 'CUSTOM_KEY',
      },
    });
    const model = created.snapshot.models.find(item => item.name === '自定义 3D')!;
    expect(model).toMatchObject({ capability: '3d', status: 'preview', endpoint: 'https://ark.example/api/v3', credentialRef: 'CUSTOM_KEY' });
    const updated = await engine.dispatch({ type: 'model.save', payload: { id: model.id, credentialRef: '' } });
    expect(updated.snapshot.models.find(item => item.id === model.id)!.credentialRef).toBeUndefined();
    const blank = await engine.dispatch({ type: 'model.save', payload: { name: '空媒体', provider: '未连接' } });
    expect(blank.snapshot.models.find(item => item.name === '空媒体')!.note).toBe('尚未配置模型。');
    expect(blank.snapshot.models.find(item => item.name === '空媒体')!.status).toBe('not_configured');
  });
});
