import { describe, expect, it } from 'vitest';
import { bodyWithHashtags, buildPublishExport, type PublishExportInput } from '../src/host/publish-export';
import type { ChannelPack, Project } from '../src/shared/types';

function channel(id: string, name: string): ChannelPack {
  return { id, name } as ChannelPack;
}

function makeInput(overrides: Partial<Project> = {}, channels?: ChannelPack[]): PublishExportInput {
  const project = {
    title: '发布测试',
    approval: { by: '审稿人', at: '2026-01-02T03:04:05.000Z', note: '确认备注' },
    variants: [
      { channelId: 'xiaohongshu', title: '小红书标题', body: '小红书正文\n\n#效率', hashtags: ['#效率', '团队协作', '#团队协作', '#'] },
      { channelId: 'x', title: 'X 标题', body: '1/ X 正文\n\n#工作方法', hashtags: ['#工作方法', '#团队协作'] },
    ],
    ...overrides,
  } as unknown as Project;
  return {
    exportId: 'export_test',
    version: 2,
    exportedAt: '2026-01-02T04:00:00.000Z',
    project,
    channels: channels ?? [channel('xiaohongshu', '小红书图文'), channel('x', 'X thread'), channel('bilibili', 'B 站视频策划')],
  };
}

describe('publish-ready export files', () => {
  it('merges only missing hashtags, deduplicates and leaves the approved body intact', () => {
    expect(bodyWithHashtags({
      body: '正文\n\n#已有',
      hashtags: ['#已有', '新标签', '新标签', '#', '#新标签', ''],
    })).toBe('正文\n\n#已有 #新标签');
    expect(bodyWithHashtags({ body: '正文\n#已有', hashtags: ['#已有'] })).toBe('正文\n#已有');
    expect(bodyWithHashtags({ body: '正文  \n\n', hashtags: undefined as unknown as string[] })).toBe('正文');
    expect(bodyWithHashtags({ body: '正文。', hashtags: ['#效率'] })).toBe('正文。\n\n#效率');
  });

  it('builds one title/body TXT per channel plus a publish checklist without duplicate tags', () => {
    const files = buildPublishExport(makeInput());
    expect(files.map(file => file.key)).toEqual(['manifest', 'xiaohongshu', 'x']);
    expect(files.map(file => file.kind)).toEqual(['manifest', 'channel', 'channel']);
    const manifest = files[0];
    const xhs = files[1];
    const x = files[2];
    expect(manifest.fileName).toBe('export_test-manifest.txt');
    expect(xhs.fileName).toBe('export_test-xiaohongshu.txt');
    expect(x.fileName).toBe('export_test-x.txt');
    for (const file of files) {
      expect(file.bytes).toBe(Buffer.byteLength(file.text, 'utf8'));
      expect(file.text).toContain('确认人：审稿人 · 确认时间：2026-01-02 11:04（北京时间）');
    }
    expect(xhs.text).toContain('【标题】\n小红书标题\n\n【正文（含话题标签）】\n小红书正文\n\n#效率 #团队协作\n');
    expect(xhs.text.match(/#效率/g)).toHaveLength(1);
    expect(xhs.text.match(/#团队协作/g)).toHaveLength(1);
    expect(x.text).toContain('【标题】\nX 标题');
    expect(x.text).toContain('1/ X 正文\n\n#工作方法 #团队协作\n');
    expect(x.text.match(/#工作方法/g)).toHaveLength(1);
    expect(x.text.match(/#团队协作/g)).toHaveLength(1);
    expect(manifest.text).toContain('《发布测试》发布清单');
    expect(manifest.text).toContain('版本 v2 · 导出编号 export_test');
    expect(manifest.text).toContain('确认备注：确认备注');
    expect(manifest.text).toContain('- 小红书图文 → export_test-xiaohongshu.txt');
    expect(manifest.text).toContain('- X thread → export_test-x.txt');
    expect(manifest.text).not.toContain('B 站视频策划 →');
    expect(manifest.text).toContain('这是人工发布用的文字稿');
    expect(manifest.text).toContain('不包含未绑定到该渠道的媒体文件');
    expect(manifest.text).toContain('不是发布稿');
    expect(manifest.text).toContain('export_test.json');
  });

  it('lists bound media under their own channel in the manifest', () => {
    const files = buildPublishExport({
      ...makeInput(),
      media: [
        { channelId: 'xiaohongshu', fileName: 'export_test-xiaohongshu-01-cover.png', capability: 'image' },
        { channelId: 'xiaohongshu', fileName: 'export_test-xiaohongshu-02-voice.wav', capability: 'audio' },
        { channelId: 'x', fileName: 'export_test-x-01-clip.mp4', capability: 'video' },
        { channelId: 'bilibili', fileName: 'not-attached.zip', capability: '3d' },
      ],
    });
    const manifest = files[0].text;
    const xhsAt = manifest.indexOf('- 小红书图文 → export_test-xiaohongshu.txt');
    const xhsCoverAt = manifest.indexOf('  · 素材：export_test-xiaohongshu-01-cover.png（图像）');
    const xhsVoiceAt = manifest.indexOf('  · 素材：export_test-xiaohongshu-02-voice.wav（音频）');
    const xAt = manifest.indexOf('- X thread → export_test-x.txt');
    const xClipAt = manifest.indexOf('  · 素材：export_test-x-01-clip.mp4（视频）');
    expect(xhsAt).toBeGreaterThan(-1);
    expect(xhsCoverAt).toBeGreaterThan(xhsAt);
    expect(xhsVoiceAt).toBeGreaterThan(xhsCoverAt);
    expect(xAt).toBeGreaterThan(xhsVoiceAt);
    expect(xClipAt).toBeGreaterThan(xAt);
    expect(manifest).not.toContain('not-attached.zip');
    expect(manifest).toContain('完整发布包 ZIP');
    expect(files).toHaveLength(3);
  });

  it('falls back to the export time and local creator when approval metadata is absent or malformed', () => {
    const noApproval = makeInput({ approval: null as any });
    const files = buildPublishExport({ ...noApproval, exportedAt: '2026-01-02T03:04:05.000Z' });
    expect(files[0].text).toContain('确认人：本地创作者 · 确认时间：2026-01-02 11:04（北京时间）');
    expect(files[0].text).not.toContain('确认备注：');
    expect(files[1].text).toContain('确认人：本地创作者 · 确认时间：2026-01-02 11:04（北京时间）');

    const malformed = makeInput({ approval: { by: '审稿人', at: 'not-a-date', note: '' } as any });
    expect(buildPublishExport({ ...malformed, exportedAt: '2026-01-02T03:04:05.000Z' })[1].text)
      .toContain('确认时间：not-a-date');
  });
});
