import type { ProjectStatus, ReviewResult, Run } from '../shared/types';

export type Tone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger';

export interface StatusMeta {
  label: string;
  tone: Tone;
  hint: string;
}

export const PROJECT_STATUS: Record<ProjectStatus, StatusMeta> = {
  idea: { label: '待生成', tone: 'neutral', hint: '还没有初稿，先把简报写清楚。' },
  in_review: { label: '待确认', tone: 'warning', hint: '自动校验已通过，等你确认这个版本。' },
  needs_changes: { label: '待修改', tone: 'danger', hint: '有硬问题需要解决，修改后再送审。' },
  approved: { label: '已确认', tone: 'success', hint: '人工确认已绑定到这个版本，可以导出发布文件。' },
  exported: { label: '已导出', tone: 'info', hint: '发布文件已生成，可直接复制发布。' },
};

export const RUN_STATUS: Record<Run['status'], StatusMeta> = {
  waiting_confirmation: { label: '等待确认', tone: 'warning', hint: '内容已经准备好，等待创作者确认。' },
  ready_to_export: { label: '可以导出', tone: 'success', hint: '人工确认已完成，可以导出发布文件。' },
  completed: { label: '已完成', tone: 'info', hint: '发布文件已生成并留档。' },
  needs_attention: { label: '需要处理', tone: 'danger', hint: '有硬问题或内容被退回修改。' },
};

export const MODEL_CAPABILITY_LABEL: Record<string, string> = {
  text: '文本',
  image: '图片',
  video: '视频',
  audio: '语音',
  '3d': '3D',
};

export function statusOf(status: string): StatusMeta {
  return PROJECT_STATUS[status as ProjectStatus] ?? { label: status, tone: 'neutral', hint: '' };
}

export function clipText(text: string, max: number): string {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  return `${chars.slice(0, Math.max(0, max - 1)).join('')}…`;
}

export function previewText(text: string, max = 90): string {
  return clipText(text.replace(/\s+/g, ' ').trim(), max);
}

export function errorCount(review: ReviewResult | null): number {
  return review?.issues.filter(issue => issue.level === 'error').length ?? 0;
}

export function warningCount(review: ReviewResult | null): number {
  return review?.issues.filter(issue => issue.level === 'warning').length ?? 0;
}

export function relativeTime(iso: string, nowMs = Date.now()): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return iso;
  const seconds = Math.max(0, Math.floor((nowMs - then) / 1000));
  if (seconds < 60) return '刚刚';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 天前`;
  const date = new Date(then);
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}

export function issueBadge(review: ReviewResult | null): string {
  if (!review) return '尚未审稿';
  const errors = errorCount(review);
  const warnings = warningCount(review);
  if (errors) return `${errors} 个硬问题`;
  if (warnings) return `${warnings} 个提醒`;
  return '全部通过';
}

export function stageIndex(status: ProjectStatus): number {
  if (status === 'idea') return 1;
  if (status === 'needs_changes') return 2;
  if (status === 'in_review') return 3;
  if (status === 'approved') return 4;
  return 5;
}

export interface DiffSummary {
  added: number;
  removed: number;
}

export function diffSummary(before: string, after: string): DiffSummary {
  const a = before.split('\n');
  const b = after.split('\n');
  if (a.length * b.length > 200000) {
    return { added: Math.max(0, b.length - a.length), removed: Math.max(0, a.length - b.length) };
  }
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const lcs = dp[a.length][b.length];
  return { added: b.length - lcs, removed: a.length - lcs };
}
