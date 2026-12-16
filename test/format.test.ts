import { describe, expect, it } from 'vitest';
import {
  PROJECT_STATUS,
  RUN_STATUS,
  MODEL_CAPABILITY_LABEL,
  clipText,
  previewText,
  statusOf,
  errorCount,
  warningCount,
  relativeTime,
  issueBadge,
  stageIndex,
  diffSummary,
} from '../src/client/format';

describe('client format helpers', () => {
  it('exposes labels for every workflow state', () => {
    expect(PROJECT_STATUS.idea.label).toBe('待生成');
    expect(PROJECT_STATUS.in_review.label).toBe('待确认');
    expect(PROJECT_STATUS.needs_changes.label).toBe('待修改');
    expect(PROJECT_STATUS.approved.label).toBe('已确认');
    expect(PROJECT_STATUS.exported.label).toBe('已导出');
    expect(RUN_STATUS.waiting_confirmation.label).toBe('等待确认');
    expect(RUN_STATUS.ready_to_export.label).toBe('可以导出');
    expect(RUN_STATUS.completed.label).toBe('已完成');
    expect(RUN_STATUS.needs_attention.label).toBe('需要处理');
    expect(MODEL_CAPABILITY_LABEL.text).toBe('文本');
    expect(statusOf('in_review')).toMatchObject({ label: '待确认', tone: 'warning' });
    expect(statusOf('future-state')).toEqual({ label: 'future-state', tone: 'neutral', hint: '' });
  });

  it('clips text and previews flattened content', () => {
    expect(clipText('你好🙂世界', 4)).toBe('你好🙂…');
    expect(clipText('abcd', 0)).toBe('…');
    expect(clipText('abcd', 4)).toBe('abcd');
    expect(previewText(' 第一行\n\n第二行\t第三行 ', 90)).toBe('第一行 第二行 第三行');
    expect(previewText('abcdef', 4)).toBe('abc…');
  });

  it('counts review issues and formats issue badges', () => {
    const review = {
      issues: [
        { id: '1', level: 'error' as const, code: 'a', message: 'a', suggestion: 'a' },
        { id: '2', level: 'warning' as const, code: 'b', message: 'b', suggestion: 'b' },
      ],
      reviewedAt: '2026-01-02T00:00:00.000Z',
      summary: 'x',
      score: 70,
    };
    expect(errorCount(review)).toBe(1);
    expect(warningCount(review)).toBe(1);
    expect(errorCount(null)).toBe(0);
    expect(warningCount(null)).toBe(0);
    expect(issueBadge(review)).toBe('1 个硬问题');
    expect(issueBadge({ ...review, issues: [review.issues[1]] })).toBe('1 个提醒');
    expect(issueBadge({ ...review, issues: [] })).toBe('全部通过');
    expect(issueBadge(null)).toBe('尚未审稿');
  });

  it('expresses relative times in Chinese', () => {
    const iso = '2026-01-02T00:00:00.000Z';
    const base = Date.parse(iso);
    expect(relativeTime(iso, base + 30_000)).toBe('刚刚');
    expect(relativeTime(iso, base + 5 * 60_000)).toBe('5 分钟前');
    expect(relativeTime(iso, base + 2 * 3_600_000)).toBe('2 小时前');
    expect(relativeTime(iso, base + 3 * 86_400_000)).toBe('3 天前');
    const date = new Date(base);
    expect(relativeTime(iso, base + 10 * 86_400_000)).toBe(`${date.getMonth() + 1} 月 ${date.getDate()} 日`);
    expect(relativeTime('not-a-date', base)).toBe('not-a-date');
    expect(relativeTime(iso, base - 5000)).toBe('刚刚');
  });

  it('maps project states to stage positions', () => {
    expect(stageIndex('idea')).toBe(1);
    expect(stageIndex('needs_changes')).toBe(2);
    expect(stageIndex('in_review')).toBe(3);
    expect(stageIndex('approved')).toBe(4);
    expect(stageIndex('exported')).toBe(5);
  });

  it('summarises line differences with a bounded LCS', () => {
    expect(diffSummary('a\nb\nc', 'a\nx\nc\nd')).toEqual({ added: 2, removed: 1 });
    expect(diffSummary('same', 'same')).toEqual({ added: 0, removed: 0 });
    const largeBefore = Array.from({ length: 501 }, () => 'line').join('\n');
    const largeAfter = Array.from({ length: 500 }, () => 'line').join('\n');
    expect(diffSummary(largeBefore, largeAfter)).toEqual({ added: 0, removed: 1 });
  });
});
