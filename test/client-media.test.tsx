// @vitest-environment jsdom
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createClientPlugin } from '../src/client/factory';
import { makeStudioFixture, type StudioFixture } from './support';
import type { MediaGeneration, StudioData } from '../src/shared/types';

const ui = createClientPlugin(React);
const C = ui.__components;
let fx: StudioFixture;
beforeAll(async () => { fx = await makeStudioFixture(); });
afterAll(async () => { await fx.cleanup(); });
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const skillOf = (id: string) => fx.base.skills.find(skill => skill.id === id)!;

function mediaRecord(overrides: Partial<MediaGeneration> = {}): MediaGeneration {
  return {
    id: 'media_1',
    skillId: 'skill-media-seedream',
    skillName: '图像生成 · Seedream 5.5',
    capability: 'image',
    provider: 'ark',
    model: 'doubao-seedream-5-5-261028',
    modelLabel: 'Seedream 5.5',
    endpoint: 'https://ark.example/api/v3',
    credentialRef: 'ARK_API_KEY',
    prompt: '测试图像',
    status: 'succeeded',
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-06-01T00:00:00.000Z',
    ...overrides,
  };
}

function snapshotWith(media: MediaGeneration[]): StudioData {
  const next = structuredClone(fx.base);
  next.media = media;
  return next;
}

function customApi() {
  return {
    snapshot: vi.fn(),
    action: vi.fn(),
    exportUrl: (id: string) => `/custom-api/export/${id}`,
    mediaUrl: vi.fn((id: string) => `/custom-api/media/${id}`),
  };
}

function MediaHarness({ skill, initialMedia, models = fx.base.models, runAction, api, onClose = () => undefined }: any) {
  const [media, setMedia] = React.useState<MediaGeneration[]>(initialMedia);
  async function dispatch(type: string, payload: Record<string, unknown>, successMessage?: string) {
    const response = successMessage === undefined ? await runAction(type, payload) : await runAction(type, payload, successMessage);
    if (response?.snapshot?.media) setMedia(response.snapshot.media);
    return response;
  }
  return (
    <C.MediaRunModal
      skill={skill}
      models={models}
      media={media}
      api={api}
      onClose={onClose}
      runAction={dispatch}
    />
  );
}

describe('initial media Skills UI', () => {
  it('selects an initial media Skill and opens its generator from the library', () => {
    const runAction = vi.fn().mockResolvedValue(null);
    render(<C.SkillsPage snapshot={fx.base} runAction={runAction} />);
    expect(screen.queryByRole('button', { name: '生成媒体' })).toBeNull();
    expect(screen.getByRole('button', { name: /A\/B 调试/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /图像生成 · Seedream 5\.5/ }));
    expect(screen.getByText('初始媒体 · 图像')).toBeTruthy();
    expect(screen.getByText('图像模型档案')).toBeTruthy();
    expect(screen.getByText(/文本作为使用说明/)).toBeTruthy();
    expect(screen.getByRole('button', { name: '生成媒体' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /A\/B 调试/ })).toBeNull();
    expect((screen.getByRole('button', { name: /发布 stable/ }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: '生成媒体' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Seedream 5.5 · ark')).toBeTruthy();
    expect(screen.getByText(/2K · PNG · 无水印 · 自动入库/)).toBeTruthy();
    const docs = screen.getByRole('link', { name: '官方文档' });
    expect(docs.getAttribute('href')).toBe(skillOf('skill-media-seedream').media!.docsUrl);

    const prompt = screen.getByLabelText('提示词') as HTMLTextAreaElement;
    expect(prompt.value).toBe(skillOf('skill-media-seedream').media!.defaultPrompt);
    fireEvent.change(prompt, { target: { value: '   ' } });
    expect((screen.getByRole('button', { name: '生成图像' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(prompt, { target: { value: '一张新图' } });
    expect((screen.getByRole('button', { name: '生成图像' }) as HTMLButtonElement).disabled).toBe(false);

    const footerClose = screen.getAllByRole('button', { name: '关闭' }).find(button => button.textContent?.trim() === '关闭')!;
    fireEvent.click(footerClose);
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '生成媒体' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /来源核查/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: /A\/B 调试/ })).toBeTruthy();
  });

  it('renders a succeeded image with real metadata, custom URL and fallback URL', () => {
    const image = mediaRecord({
      fileName: 'media_1.png', format: 'png', mime: 'image/png', width: 2496, height: 1664,
      bytes: 4_928_324, usage: { total_tokens: 7 },
    });
    const api = customApi();
    const first = render(
      <C.MediaRunModal skill={skillOf('skill-media-seedream')} models={fx.base.models} media={[image]} api={api} onClose={vi.fn()} runAction={vi.fn()} />,
    );
    expect(screen.getByText('生成完成')).toBeTruthy();
    expect(screen.getByText('Seedream 5.5')).toBeTruthy();
    const img = screen.getByAltText('测试图像') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/custom-api/media/media_1');
    expect(api.mediaUrl).toHaveBeenCalledWith('media_1');
    expect(screen.getByText(/2496 × 1664 · PNG · 4\.7 MB/)).toBeTruthy();
    const download = screen.getByRole('link', { name: /下载原文件/ });
    expect(download.getAttribute('href')).toBe('/custom-api/media/media_1');
    expect(download.getAttribute('download')).toBe('media_1.png');
    expect(download.getAttribute('target')).toBe('_blank');
    first.unmount();

    const minimal = mediaRecord({ id: 'media_2', fileName: undefined, prompt: '极简配图' });
    render(
      <C.MediaRunModal skill={skillOf('skill-media-seedream')} models={fx.base.models} media={[minimal]} onClose={vi.fn()} runAction={vi.fn()} />,
    );
    const fallback = screen.getByAltText('极简配图') as HTMLImageElement;
    expect(fallback.getAttribute('src')).toBe('/creator-studio/api/media/media_2');
    expect(document.querySelectorAll('.cs-mediaMeta')).toHaveLength(0);
    expect(screen.getByRole('link', { name: /下载原文件/ }).getAttribute('href')).toBe('/creator-studio/api/media/media_2');
  });

  it('renders audio and video elements plus their duration metadata', () => {
    const audio = mediaRecord({
      id: 'media_audio', skillId: 'skill-media-seed-audio', skillName: '音频生成 · Seed Audio 1.5', capability: 'audio',
      modelLabel: 'Seed Audio 1.5', prompt: '口播', status: 'succeeded', fileName: 'media_audio.wav', format: 'wav',
      mime: 'audio/wav', bytes: 3_136_838, durationMs: 17_661,
    });
    const api = customApi();
    const first = render(
      <C.MediaRunModal skill={skillOf('skill-media-seed-audio')} models={fx.base.models} media={[audio]} api={api} onClose={vi.fn()} runAction={vi.fn()} />,
    );
    expect(screen.getByLabelText('口播文本')).toBeTruthy();
    expect(screen.getByRole('button', { name: '生成音频' })).toBeTruthy();
    const audioEl = screen.getByLabelText('生成的音频') as HTMLAudioElement;
    expect(audioEl.getAttribute('src')).toBe('/custom-api/media/media_audio');
    expect(screen.getByText(/17\.7 秒 · WAV · 3\.0 MB/)).toBeTruthy();
    first.unmount();

    const video = mediaRecord({
      id: 'media_video', skillId: 'skill-media-seedance', skillName: '视频生成 · Seedance 2.5 Flash', capability: 'video',
      modelLabel: 'Seedance 2.5 Flash', prompt: '镜头横移', status: 'succeeded', fileName: 'media_video.mp4',
      format: 'mp4', mime: 'video/mp4', bytes: 6_339_405, durationMs: 5_056,
    });
    render(
      <C.MediaRunModal skill={skillOf('skill-media-seedance')} models={fx.base.models} media={[video]} api={api} onClose={vi.fn()} runAction={vi.fn()} />,
    );
    const videoEl = screen.getByLabelText('生成的视频') as HTMLVideoElement;
    expect(videoEl.getAttribute('src')).toBe('/custom-api/media/media_video');
    expect(videoEl.hasAttribute('controls')).toBe(true);
    expect(screen.getByText(/5\.1 秒 · MP4 · 6\.0 MB/)).toBeTruthy();
  });

  it('submits a prompt, then updates the result and switches between history records', async () => {
    const old = mediaRecord({
      id: 'media_old', prompt: '上次失败', status: 'failed', error: '上次失败原因',
    });
    const fresh = mediaRecord({
      id: 'media_new', prompt: '新图像', fileName: 'media_new.png', format: 'png', mime: 'image/png',
      width: 100, height: 100, bytes: 12_345,
    });
    const api = customApi();
    const runAction = vi.fn().mockResolvedValue({ snapshot: snapshotWith([fresh, old]), result: { mediaId: 'media_new', status: 'succeeded' } });
    render(<MediaHarness skill={skillOf('skill-media-seedream')} initialMedia={[old]} api={api} runAction={runAction} />);
    expect(screen.getByText('生成失败')).toBeTruthy();
    expect(screen.getByText('上次失败原因')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('提示词'), { target: { value: '  新图像  ' } });
    fireEvent.click(screen.getByRole('button', { name: '生成图像' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('media.generate', { skillId: 'skill-media-seedream', prompt: '新图像' }));
    await waitFor(() => expect(screen.getByAltText('新图像')).toBeTruthy());
    expect(screen.getByText(/100 × 100 · PNG · 13 KB/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /上次失败/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /新图像/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /上次失败/ }));
    expect(screen.getByText('生成失败')).toBeTruthy();
    expect(screen.getByText('上次失败原因')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /新图像/ }));
    expect(screen.getByAltText('新图像')).toBeTruthy();
  });

  it('shows a fallback failure message when a record failed without details', () => {
    const failed = mediaRecord({ id: 'media_failed', status: 'failed', error: undefined });
    render(<C.MediaRunModal skill={skillOf('skill-media-seedream')} models={fx.base.models} media={[failed]} onClose={vi.fn()} runAction={vi.fn()} />);
    expect(screen.getByText('生成失败')).toBeTruthy();
    expect(screen.getByText('生成失败，请稍后重试。')).toBeTruthy();
  });

  it('guards empty prompts and shows a missing-model notice without a docs link', async () => {
    const noDocs = { ...skillOf('skill-media-seedream'), media: { ...skillOf('skill-media-seedream').media!, docsUrl: undefined } };
    const runAction = vi.fn().mockResolvedValue(null);
    const { container } = render(
      <C.MediaRunModal skill={noDocs} models={[]} media={[]} onClose={vi.fn()} runAction={runAction} />,
    );
    expect(screen.getByText('尚未配置图像模型')).toBeTruthy();
    expect(screen.getByText(/请先在「模型与渠道」/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: '官方文档' })).toBeNull();
    expect((screen.getByRole('button', { name: '生成图像' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.submit(container.querySelector('form')!);
    expect(runAction).not.toHaveBeenCalled();
    cleanup();

    const emptyPrompt = structuredClone(fx.base);
    const api = customApi();
    const retry = vi.fn().mockResolvedValue(null);
    const second = render(
      <C.MediaRunModal skill={skillOf('skill-media-seedream')} models={fx.base.models} media={[]} api={api} onClose={vi.fn()} runAction={retry} />,
    );
    fireEvent.change(screen.getByLabelText('提示词'), { target: { value: '   ' } });
    fireEvent.submit(second.container.querySelector('form')!);
    expect(retry).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('提示词'), { target: { value: '可以重试' } });
    fireEvent.click(screen.getByRole('button', { name: '生成图像' }));
    await waitFor(() => expect(retry).toHaveBeenCalledWith('media.generate', { skillId: 'skill-media-seedream', prompt: '可以重试' }));
    await waitFor(() => expect((screen.getByRole('button', { name: '生成图像' }) as HTMLButtonElement).disabled).toBe(false));
    expect(emptyPrompt.version).toBe(5);
  });
});

describe('media generation pending and 3D UI', () => {
  it('submits an image-to-3D task, shows pending state and then the saved ZIP artifact', async () => {
    const pending = mediaRecord({
      id: 'media_3d', skillId: 'skill-media-seed3d', skillName: '3D 生成 · Seed3D 2.0', capability: '3d',
      modelLabel: 'Seed3D 2.0', prompt: '从参考图生成 3D 模型', sourceImageUrl: 'https://cdn.test/ref.png',
      status: 'pending', taskId: 'cgt-3d', format: 'zip', mime: 'application/zip',
    });
    const runAction = vi.fn().mockResolvedValue({ snapshot: snapshotWith([pending]), result: { mediaId: 'media_3d', status: 'pending' } });
    render(<MediaHarness skill={skillOf('skill-media-seed3d')} initialMedia={[]} runAction={runAction} />);
    expect(screen.queryByLabelText('提示词')).toBeNull();
    expect(screen.queryByLabelText('口播文本')).toBeNull();
    expect(screen.getByText(/medium · OBJ \/ ZIP/)).toBeTruthy();
    expect(screen.getByText('Seed3D 2.0 · ark')).toBeTruthy();
    const generate = screen.getByRole('button', { name: '生成 3D' }) as HTMLButtonElement;
    expect(generate.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('参考图 URL'), { target: { value: ' https://cdn.test/ref.png ' } });
    expect(generate.disabled).toBe(false);
    fireEvent.click(generate);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('media.generate', { skillId: 'skill-media-seed3d', imageUrl: 'https://cdn.test/ref.png' }));
    await waitFor(() => expect(screen.getByText('正在生成…')).toBeTruthy());
    expect(screen.getByText(/cgt-3d/)).toBeTruthy();
    expect((screen.getByRole('button', { name: '生成中…' }) as HTMLButtonElement).disabled).toBe(true);

    runAction.mockResolvedValueOnce({
      snapshot: snapshotWith([{ ...pending, status: 'succeeded', fileName: 'media_3d.zip', bytes: 20_000_000 }]),
      result: { mediaId: 'media_3d', status: 'succeeded' },
    });
    fireEvent.click(screen.getByRole('button', { name: '刷新状态' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('media.refresh', { mediaId: 'media_3d' }));
    await waitFor(() => expect(screen.getByText('3D 文件包 · ZIP')).toBeTruthy());
    expect(screen.getByText(/含 OBJ、MTL 与贴图/)).toBeTruthy();
    expect(screen.getByText(/19\.1 MB/)).toBeTruthy();
    const link = screen.getByRole('link', { name: /下载 3D 压缩包/ });
    expect(link.getAttribute('href')).toBe('/creator-studio/api/media/media_3d');
    expect(link.getAttribute('download')).toBe('media_3d.zip');
    expect(link.getAttribute('target')).toBeNull();
    expect(screen.getByText('生成完成')).toBeTruthy();
  });

  it('auto-refreshes a pending task on a timer and stops polling after unmount', async () => {
    vi.useFakeTimers();
    const pending = mediaRecord({
      id: 'media_pending', skillId: 'skill-media-seedance', skillName: '视频生成 · Seedance 2.5 Flash', capability: 'video',
      modelLabel: 'Seedance 2.5 Flash', prompt: '第一版视频', status: 'pending', taskId: 'task-auto',
      format: 'mp4', mime: 'video/mp4',
    });
    const old = mediaRecord({
      id: 'media_old_video', skillId: 'skill-media-seedance', skillName: '视频生成 · Seedance 2.5 Flash', capability: 'video',
      modelLabel: 'Seedance 2.5 Flash', prompt: '旧视频', fileName: 'media_old_video.mp4', format: 'mp4', mime: 'video/mp4',
    });
    const runAction = vi.fn().mockResolvedValue({ snapshot: snapshotWith([pending, old]), result: { mediaId: 'media_pending', status: 'pending' } });
    const view = render(
      <C.MediaRunModal skill={skillOf('skill-media-seedance')} models={fx.base.models} media={[pending, old]} api={customApi()} onClose={vi.fn()} runAction={runAction} />,
    );
    expect(screen.getByText('正在生成…')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /生成中/ }).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('button', { name: /第一版视频/ })).toBeTruthy();
    expect(runAction).not.toHaveBeenCalled();

    await act(async () => { await vi.advanceTimersByTimeAsync(4000); });
    expect(runAction).toHaveBeenCalledWith('media.refresh', { mediaId: 'media_pending' });
    expect(runAction).toHaveBeenCalledTimes(1);

    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(runAction).toHaveBeenCalledTimes(2);

    view.unmount();
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    expect(runAction).toHaveBeenCalledTimes(2);
  });
});

describe('asset library page', () => {
  it('previews every media type, filters by type and usage, links usage and opens the bind dialog', async () => {
    const image = mediaRecord({
      id: 'media_asset_image', prompt: '暖炭桌面封面', fileName: 'cover.png', mime: 'image/png', format: 'png',
      bytes: 4096, width: 800, height: 600, modelLabel: 'Seedream 5.5',
    });
    const audio = mediaRecord({
      id: 'media_asset_audio', skillId: 'skill-media-seed-audio', skillName: '音频生成', capability: 'audio', prompt: '开场口播',
      fileName: 'voice.wav', format: 'wav', mime: 'audio/wav', bytes: 2048, durationMs: 5000, modelLabel: 'Seed Audio 1.5',
    });
    const video = mediaRecord({
      id: 'media_asset_video', skillId: 'skill-media-seedance', skillName: '视频生成', capability: 'video', prompt: '演示短片',
      fileName: 'clip.mp4', format: 'mp4', mime: 'video/mp4', bytes: 3 * 1024 * 1024, width: 1280, height: 720, durationMs: 5000, modelLabel: 'Seedance 2.0',
    });
    const model3d = mediaRecord({
      id: 'media_asset_3d', skillId: 'skill-media-seed3d', skillName: '3D 生成', capability: '3d', prompt: '立体标志',
      fileName: 'model.zip', format: 'zip', mime: 'application/zip', bytes: 512, modelLabel: 'Seed3D 2.0',
    });
    const pending = mediaRecord({ id: 'media_asset_pending', status: 'pending', prompt: '排队中的素材', fileName: undefined });
    const snapshot = snapshotWith([image, audio, video, model3d, pending]);
    const eligible = snapshot.projects.filter(project => project.status !== 'idea' && project.channelIds.length);
    const defaultProject = eligible[0];
    const usedProject = eligible[eligible.length - 1];
    snapshot.projects = snapshot.projects.map(project => project.id === usedProject.id
      ? { ...project, attachments: [{ mediaId: image.id, channelId: project.channelIds[0], addedAt: '2026-06-01T00:00:00.000Z' }] }
      : project.id === defaultProject.id
        ? { ...project, status: 'approved' as const }
        : project);
    const channel = snapshot.channels.find(item => item.id === usedProject.channelIds[0])!;
    const runAction = vi.fn().mockResolvedValue({ snapshot, result: {} });
    const onOpenProject = vi.fn();
    const api = customApi();
    render(<C.AssetsPage snapshot={snapshot} runAction={runAction} api={api} onOpenProject={onOpenProject} />);
    expect(screen.getByRole('heading', { name: '素材库' })).toBeTruthy();
    expect(screen.getByText('4 个素材')).toBeTruthy();
    expect(screen.getAllByText('未挂载到项目')).toHaveLength(3);
    expect(screen.getByAltText('暖炭桌面封面').getAttribute('src')).toBe('/custom-api/media/media_asset_image');
    expect(screen.getByLabelText('素材视频')).toBeTruthy();
    expect(screen.getByLabelText('素材音频')).toBeTruthy();
    expect(screen.getByText('3D 模型 · OBJ / ZIP')).toBeTruthy();
    expect(screen.queryByText('排队中的素材')).toBeNull();

    const imageCard = screen.getByAltText('暖炭桌面封面').closest('.cs-assetCard') as HTMLElement;
    const download = imageCard.querySelector('a[download]')!;
    expect(download.getAttribute('href')).toBe('/custom-api/media/media_asset_image');
    expect(download.getAttribute('download')).toBe('cover.png');
    const usage = screen.getByRole('button', { name: `打开《${usedProject.title}》 · ${channel.name}` });
    fireEvent.click(usage);
    expect(onOpenProject).toHaveBeenCalledWith(usedProject.id);

    fireEvent.click(screen.getByRole('button', { name: /^音频/ }));
    expect(screen.queryByAltText('暖炭桌面封面')).toBeNull();
    expect(screen.getByLabelText('素材音频')).toBeTruthy();
    const audioCard = screen.getByLabelText('素材音频').closest('.cs-assetCard') as HTMLElement;
    fireEvent.click(within(audioCard).getByRole('button', { name: /用于项目/ }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('用于项目')).toBeTruthy();
    expect((within(dialog).getByLabelText('挂载项目') as HTMLSelectElement).value).toBe(defaultProject.id);
    expect(within(dialog).getByText('保存后需重新确认当前版本')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '挂到发布包' }));
    expect(runAction).toHaveBeenCalledWith(
      'project.attachMedia',
      { projectId: defaultProject.id, channelId: defaultProject.channelIds[0], mediaId: audio.id },
      '素材已挂载，请重新确认后导出。',
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('switch', { name: '只看已使用' }));
    expect(screen.getByText('没有匹配的素材')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '清除筛选' }));
    expect(screen.getByText('4 个素材')).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: '只看已使用' }));
    expect(screen.getByAltText('暖炭桌面封面')).toBeTruthy();
    expect(screen.queryByLabelText('素材音频')).toBeNull();
    expect(screen.queryByLabelText('素材视频')).toBeNull();
    expect(screen.getByText('1 个素材')).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: '只看已使用' }));
    expect(screen.getByText('4 个素材')).toBeTruthy();
  });

  it('offers generation from the empty state and opens the chosen media Skill', () => {
    const snapshot = snapshotWith([]);
    const api = customApi();
    render(<C.AssetsPage snapshot={snapshot} runAction={vi.fn()} api={api} onOpenProject={vi.fn()} />);
    expect(screen.getByText('还没有素材')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /生成第一份素材/ }));
    expect(within(screen.getByRole('dialog')).getByText('生成素材')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /生成图像素材 · 图像生成 · Seedream 5.5/ }));
    expect(screen.getByLabelText('提示词')).toBeTruthy();
    expect(screen.getByRole('button', { name: '生成图像' })).toBeTruthy();
    expect(screen.getByRole('link', { name: '官方文档' })).toBeTruthy();
  });
});
