import type { Project, Run, RunStep } from '../shared/types';
import { countErrors, countWarnings } from './generator';

export type IdFactory = (prefix: string) => string;

function runStatus(project: Project): Run['status'] {
  if (project.status === 'exported') return 'completed';
  if (project.status === 'approved') return 'ready_to_export';
  if (project.status === 'needs_changes') return 'needs_attention';
  return 'waiting_confirmation';
}

export function refreshRun(run: Run, project: Project, now: string): Run {
  const errors = countErrors(project.review);
  const warnings = countWarnings(project.review);
  const generated = project.status !== 'idea';
  const confirmed = project.status === 'approved' || project.status === 'exported';
  const exported = project.status === 'exported';
  const steps: RunStep[] = [
    {
      id: 'research',
      label: '拆解选题',
      roleId: 'role-researcher',
      status: generated ? 'done' : 'waiting',
      detail: generated ? '把简报拆成核心判断与来源卡。' : '等待内容简报。',
    },
    {
      id: 'master',
      label: '母稿起草',
      roleId: 'role-editor',
      status: generated ? 'done' : 'waiting',
      detail: generated ? '已形成可继续编辑的母稿。' : '等待开始生成。',
    },
    {
      id: 'adapt',
      label: '渠道改写',
      roleId: 'role-writer',
      status: project.variants.length ? 'done' : 'waiting',
      detail: project.variants.length ? `已生成 ${project.variants.length} 篇渠道稿。` : '等待母稿。',
    },
    {
      id: 'review',
      label: '自动审稿',
      roleId: 'role-reviewer',
      status: !project.review ? 'waiting' : errors ? 'error' : 'done',
      detail: !project.review
        ? '等待生成后运行校验。'
        : errors
          ? `有 ${errors} 个硬问题需要修改${warnings ? `，另有 ${warnings} 个提醒` : ''}。`
          : `校验通过${warnings ? `，保留 ${warnings} 个提醒` : ''}。`,
    },
    {
      id: 'confirm',
      label: '人工确认',
      status: confirmed ? 'done' : project.status === 'in_review' ? 'active' : 'waiting',
      detail: confirmed
        ? `由${project.approval?.by ?? '创作者'}确认。`
        : project.status === 'in_review'
          ? '请确认版本内容；修改后确认会失效。'
          : '硬问题清零后开放确认。',
    },
    {
      id: 'export',
      label: '导出内容包',
      status: exported ? 'done' : confirmed ? 'active' : 'waiting',
      detail: exported
        ? '已生成带版本号与哈希的导出包。'
        : confirmed
          ? '可以导出 JSON 内容包。'
          : '等待人工确认。',
    },
  ];
  return { ...run, status: runStatus(project), updatedAt: now, steps };
}

export function createRun(project: Project, now: string, makeId: IdFactory): Run {
  const base: Run = {
    id: makeId('run'),
    projectId: project.id,
    title: project.title,
    status: 'waiting_confirmation',
    createdAt: now,
    updatedAt: now,
    steps: [],
  };
  return refreshRun(base, project, now);
}

export function hasBlockingReview(project: Project): boolean {
  return countErrors(project.review) > 0;
}
