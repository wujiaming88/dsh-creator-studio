import { describe, expect, it } from 'vitest';
import { createSeedData } from '../src/host/seed';
import { createRun, hasBlockingReview, refreshRun } from '../src/host/workflow';
import type { Project, ReviewIssue, ReviewResult, Run } from '../src/shared/types';

let seq = 0;
const data = createSeedData('2026-01-02T03:04:05.000Z', prefix => `${prefix}_${++seq}`);
const now = '2026-02-03T04:05:06.000Z';
const base = data.projects[0];
const emptyRun: Run = {
  id: 'run_test', projectId: base.id, title: base.title, status: 'waiting_confirmation',
  createdAt: now, updatedAt: now, steps: [],
};

function issue(level: 'error' | 'warning', code: string): ReviewIssue {
  return { id: `${level}_${code}`, level, code, message: code, suggestion: code };
}

function review(errors: number, warnings: number): ReviewResult {
  const issues = [
    ...Array.from({ length: errors }, (_, index) => issue('error', `error_${index}`)),
    ...Array.from({ length: warnings }, (_, index) => issue('warning', `warning_${index}`)),
  ];
  return { issues, reviewedAt: now, summary: 'summary', score: Math.max(0, 100 - errors * 25 - warnings * 5) };
}

function step(run: Run, id: string) {
  return run.steps.find(item => item.id === id)!;
}

describe('workflow step projection', () => {
  it('shows waiting steps for an idea with no generated content', () => {
    const idea: Project = {
      ...base, status: 'idea', variants: [], review: null, approval: null,
      master: { ...base.master, thesis: '', body: '', sources: [] },
    };
    delete idea.runId;
    const run = refreshRun(emptyRun, idea, now);
    expect(run.status).toBe('waiting_confirmation');
    expect(step(run, 'research')).toMatchObject({ status: 'waiting', detail: '等待内容简报。' });
    expect(step(run, 'master')).toMatchObject({ status: 'waiting', detail: '等待开始生成。' });
    expect(step(run, 'adapt')).toMatchObject({ status: 'waiting', detail: '等待母稿。' });
    expect(step(run, 'review')).toMatchObject({ status: 'waiting', detail: '等待生成后运行校验。' });
    expect(step(run, 'confirm')).toMatchObject({ status: 'waiting' });
    expect(step(run, 'export')).toMatchObject({ status: 'waiting' });
    expect(hasBlockingReview(idea)).toBe(false);

    const created = createRun(idea, now, prefix => `${prefix}_1`);
    expect(created.projectId).toBe(idea.id);
    expect(created.id).toBe('run_1');
    expect(created.steps).toHaveLength(6);
  });

  it('marks errors and records warnings in the review and confirm steps', () => {
    const project: Project = {
      ...base,
      status: 'needs_changes',
      approval: null,
      review: review(1, 1),
    };
    const run = refreshRun(emptyRun, project, now);
    expect(run.status).toBe('needs_attention');
    expect(step(run, 'research').status).toBe('done');
    expect(step(run, 'master').detail).toBe('已形成可继续编辑的母稿。');
    expect(step(run, 'adapt').detail).toContain(base.variants.length);
    expect(step(run, 'review')).toMatchObject({
      status: 'error',
      detail: expect.stringContaining('有 1 个硬问题需要修改，另有 1 个提醒。'),
    });
    expect(step(run, 'confirm').status).toBe('waiting');
    expect(step(run, 'export').status).toBe('waiting');
    expect(hasBlockingReview(project)).toBe(true);
  });

  it('shows a passing review with a warning, then ready to export after approval', () => {
    const passed: Project = { ...base, status: 'in_review', approval: null, review: review(0, 1) };
    let run = refreshRun(emptyRun, passed, now);
    expect(run.status).toBe('waiting_confirmation');
    expect(step(run, 'review')).toMatchObject({
      status: 'done',
      detail: expect.stringContaining('校验通过，保留 1 个提醒。'),
    });
    expect(step(run, 'confirm').status).toBe('active');
    expect(step(run, 'export').status).toBe('waiting');

    const clean: Project = { ...base, status: 'in_review', approval: null, review: review(0, 0) };
    run = refreshRun(emptyRun, clean, now);
    expect(step(run, 'review').detail).toBe('校验通过。');

    const approved: Project = { ...base, status: 'approved', approval: null, review: review(0, 0) };
    run = refreshRun(emptyRun, approved, now);
    expect(run.status).toBe('ready_to_export');
    expect(step(run, 'confirm')).toMatchObject({ status: 'done', detail: '由创作者确认。' });
    expect(step(run, 'export')).toMatchObject({ status: 'active', detail: '可以导出发布包。' });
  });

  it('attributes an exported run to its approver', () => {
    const exported: Project = {
      ...base,
      status: 'exported',
      review: review(0, 0),
      approval: { by: '审稿人', at: now, note: '' },
    };
    const run = refreshRun(emptyRun, exported, now);
    expect(run.status).toBe('completed');
    expect(step(run, 'confirm').detail).toBe('由审稿人确认。');
    expect(step(run, 'export')).toMatchObject({ status: 'done', detail: '已生成发布包、渠道素材与 JSON 校验记录。' });
  });
});
