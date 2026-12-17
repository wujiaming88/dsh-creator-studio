import type { ChannelPack, ExportFile, MediaCapability, Project, Variant } from '../shared/types';

export interface BuiltPublishFile extends ExportFile {
  text: string;
}

export interface PublishMediaSummary {
  channelId: string;
  fileName: string;
  capability: MediaCapability;
}

export interface PublishExportInput {
  exportId: string;
  version: number;
  exportedAt: string;
  project: Project;
  channels: ChannelPack[];
  media?: PublishMediaSummary[];
}

const MEDIA_LABELS: Record<MediaCapability, string> = { image: '图像', video: '视频', audio: '音频', '3d': '3D' };

function characters(text: string): number {
  return Array.from(text).length;
}

function localDisplayTime(iso: string | undefined): string {
  if (!iso) return '未记录';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const beijing = new Date(date.getTime() + 8 * 60 * 60 * 1000).toISOString();
  return `${beijing.slice(0, 10)} ${beijing.slice(11, 16)}（北京时间）`;
}

function normalizeHashtags(hashtags: string[] | undefined): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of hashtags ?? []) {
    const tag = raw.trim();
    if (!tag) continue;
    const normalized = tag.startsWith('#') ? tag : `#${tag}`;
    if (normalized === '#') continue;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }
  return result;
}

/** Keep the approved body intact; only add tags the body does not already contain. */
export function bodyWithHashtags(variant: Pick<Variant, 'body' | 'hashtags'>): string {
  const body = variant.body.trimEnd();
  const missing = normalizeHashtags(variant.hashtags).filter(tag => !body.includes(tag));
  if (!missing.length) return body;
  const lines = body.split('\n');
  const lastLine = lines[lines.length - 1].trim();
  if (/^(?:#[^\s#]+\s*)+$/u.test(lastLine)) {
    lines[lines.length - 1] = `${lines[lines.length - 1].trimEnd()} ${missing.join(' ')}`;
    return lines.join('\n');
  }
  return `${body}\n\n${missing.join(' ')}`;
}

function channelFileName(exportId: string, channelId: string): string {
  return `${exportId}-${channelId}.txt`;
}

function channelText(input: PublishExportInput, channel: ChannelPack, variant: Variant): string {
  const confirmation = confirmationLines(input);
  return [
    `《${input.project.title}》 · ${channel.name}发布稿`,
    `版本 v${input.version} · 导出编号 ${input.exportId}`,
    `确认人：${confirmation.by} · 确认时间：${confirmation.time}`,
    '',
    '【标题】',
    variant.title,
    '',
    '【正文（含话题标签）】',
    bodyWithHashtags(variant),
    '',
  ].join('\n');
}

function confirmationLines(input: PublishExportInput): { by: string; time: string } {
  const approval = input.project.approval;
  return {
    by: approval?.by ?? '本地创作者',
    time: localDisplayTime(approval?.at ?? input.exportedAt),
  };
}

function manifestText(input: PublishExportInput, summaries: string[]): string {
  const approval = input.project.approval;
  const confirmation = confirmationLines(input);
  const lines: string[] = [
    `《${input.project.title}》发布清单`,
    `版本 v${input.version} · 导出编号 ${input.exportId}`,
    `确认人：${confirmation.by} · 确认时间：${confirmation.time}`,
  ];
  if (approval?.note) lines.push(`确认备注：${approval.note}`);
  lines.push('', '发布文件', ...summaries,
    '- 发布清单 → 本文件',
    '',
    '怎么用',
    '1. 打开对应渠道的 .txt 文件，分别复制【标题】和【正文（含话题标签）】。',
    '2. 小红书等平台的标题和正文分开填写；请以对应平台当前编辑器为准。',
    '3. X thread 没有独立标题栏；标题供归档或首帖参考，正文可直接作为线程文案。',
    '4. 话题标签已并入正文；若正文原本已含标签，不会重复添加。',
    '5. 这是人工发布用的文字稿；Creator Studio 不会自动登录或发布到平台，也不包含未绑定到该渠道的媒体文件。',
    '6. 已挂载的渠道素材列在对应渠道下面，并与发布清单、JSON 校验记录一起放入完整发布包 ZIP。',
    '',
    '校验文件',
    `- ${input.exportId}.json → 仅用于版本校验 / 归档（contentHash 与 approval），不是发布稿。`,
    '',
  );
  return lines.join('\n');
}

export function buildPublishExport(input: PublishExportInput): BuiltPublishFile[] {
  const channelFiles: BuiltPublishFile[] = [];
  const summaries: string[] = [];
  for (const channel of input.channels) {
    const variant = input.project.variants.find(item => item.channelId === channel.id);
    if (!variant) continue;
    const text = channelText(input, channel, variant);
    const fileName = channelFileName(input.exportId, channel.id);
    channelFiles.push({
      key: channel.id,
      kind: 'channel',
      label: channel.name,
      channelId: channel.id,
      fileName,
      bytes: Buffer.byteLength(text, 'utf8'),
      text,
    });
    summaries.push(
      `- ${channel.name} → ${fileName}（标题 ${characters(variant.title)} 字 · 正文 ${characters(variant.body)} 字 · ${normalizeHashtags(variant.hashtags).length} 个标签）`,
    );
    for (const media of input.media?.filter(item => item.channelId === channel.id) ?? []) {
      summaries.push(`  · 素材：${media.fileName}（${MEDIA_LABELS[media.capability]}）`);
    }
  }
  const manifestFileName = `${input.exportId}-manifest.txt`;
  const manifest: BuiltPublishFile = {
    key: 'manifest',
    kind: 'manifest',
    label: '发布清单',
    fileName: manifestFileName,
    bytes: 0,
    text: '',
  };
  manifest.text = manifestText(input, summaries);
  manifest.bytes = Buffer.byteLength(manifest.text, 'utf8');
  return [manifest, ...channelFiles];
}
