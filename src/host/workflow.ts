import type { Project, Run, RunStep, Workflow, WorkflowStep } from '../shared/types';
import { countErrors, countWarnings } from './generator';

export type IdFactory = (prefix: string) => string;

const KINDS: WorkflowStep['kind'][] = ['research', 'master', 'adapt', 'review', 'confirm', 'export'];

const DEFAULT_INSTRUCTIONS: Record<WorkflowStep['kind'], string> = {
  research: '把简报拆成真实问题、核心判断与可追溯来源；未经证实的推断不要写成事实。',
  master: '写出一份可直接继续编辑的母稿：有场景、有判断、有依据、有下一步。',
  adapt: '按各渠道的定位与规则上下文重写，保留同一事实基础，不直接截短。',
  review: '用确定性规则检查缺失字段、缺失渠道、过期稿与绝对化表达；硬问题阻塞确认，建议只提醒。',
  confirm: '由你确认当前版本；任何正文修改都会让旧确认与旧导出引用失效。',
  export: '把当前母稿、渠道稿与确认记录打包为可核对的 JSON 内容包。',
};

export function defaultWorkflowSteps(): WorkflowStep[] {
  return [
    { id: 'research', kind: 'research', title: '拆解选题', roleId: 'role-researcher', instruction: DEFAULT_INSTRUCTIONS.research },
    { id: 'master', kind: 'master', title: '母稿起草', roleId: 'role-editor', instruction: DEFAULT_INSTRUCTIONS.master },
    { id: 'adapt', kind: 'adapt', title: '渠道改写', roleId: 'role-writer', instruction: DEFAULT_INSTRUCTIONS.adapt },
    { id: 'review', kind: 'review', title: '自动审稿', roleId: 'role-reviewer', instruction: DEFAULT_INSTRUCTIONS.review },
    { id: 'confirm', kind: 'confirm', title: '人工确认', instruction: DEFAULT_INSTRUCTIONS.confirm },
    { id: 'export', kind: 'export', title: '导出内容包', instruction: DEFAULT_INSTRUCTIONS.export },
  ];
}

function flow(
  id: string,
  name: string,
  description: string,
  now: string,
  overrides: Partial<Record<WorkflowStep['kind'], { title?: string; instruction?: string; roleId?: string }>> = {},
): Workflow {
  return {
    id,
    name,
    description,
    revision: 1,
    updatedAt: now,
    steps: defaultWorkflowSteps().map(step => ({ ...step, ...(overrides[step.kind] ?? {}) })),
  };
}

/** Three starter lines: every line shares the same lifecycle gates, different roles and editorial instructions. */
export function defaultWorkflows(now: string): Workflow[] {
  return [
    flow('flow-multichannel', '一篇母稿 · 多渠道', '同一判断，按渠道各自重写。', now),
    flow('flow-depth', '深度图文', '把一个问题讲透，适合长图文与深度帖子。', now, {
      research: {
        title: '溯源',
        instruction: '先找出一手依据、反例与关键差异，写下哪里仍然不确定。',
      },
      master: {
        title: '立论',
        instruction: '用一个反常识判断开篇，给出三层论证与可执行的方法，避免空泛口号。',
      },
      adapt: {
        title: '分层改写',
        instruction: '把母稿改写成有节奏的深度内容：每条平台都要保留论证链，不要切成碎片口号。',
      },
      review: {
        title: '事实与表达复核',
        instruction: '核对事实依据、绝对化措辞与渠道定位，提醒保留反方视角。',
      },
    }),
    flow('flow-fast', '快讯快评', '从一个新变化出发，快速写出清晰短评。', now, {
      research: {
        title: '抓住变化',
        instruction: '只提取最新变化、影响对象与一个值得追问的问题，不堆背景。',
      },
      master: {
        title: '下判断',
        instruction: '开头直接给出判断，三段内说清为什么，结尾给读者一个可以立即验证的动作。',
      },
      adapt: {
        title: '快改分发',
        instruction: '用短段落和前置结论适配每个渠道，保留事实主语，不为篇幅重复。',
      },
      review: {
        title: '快检',
        instruction: '快速确认事实与渠道定位，标出绝对化判断。',
      },
    }),
  ];
}

export function findWorkflow(workflows: Workflow[] | undefined, id: string | undefined): Workflow | undefined {
  return (workflows ?? []).find(workflow => workflow.id === id);
}

export function workflowForProject(project: Project | undefined, workflows?: Workflow[]): Workflow {
  return project?.workflowSnapshot
    ?? findWorkflow(workflows, project?.workflowId)
    ?? (workflows && workflows[0])
    ?? {
      id: 'flow-default',
      name: '标准内容生产流',
      description: '',
      steps: defaultWorkflowSteps(),
      revision: 1,
      updatedAt: '',
    };
}

function runStatus(project: Project): Run['status'] {
  if (project.status === 'exported') return 'completed';
  if (project.status === 'approved') return 'ready_to_export';
  if (project.status === 'needs_changes') return 'needs_attention';
  return 'waiting_confirmation';
}

export function refreshRun(run: Run, project: Project, now: string, workflow?: Workflow): Run {
  const errors = countErrors(project.review);
  const warnings = countWarnings(project.review);
  const generated = project.status !== 'idea';
  const confirmed = project.status === 'approved' || project.status === 'exported';
  const exported = project.status === 'exported';
  const stale = project.variants.filter(variant => variant.stale).length;
  const activeWorkflow = workflow ?? workflowForProject(project);

  const steps: RunStep[] = activeWorkflow.steps.map((step): RunStep => {
    let status: RunStep['status'] = 'waiting';
    let detail = '';
    switch (step.kind) {
      case 'research':
        status = generated ? 'done' : 'waiting';
        detail = generated ? '已拆分问题、判断与来源。' : '等待内容简报。';
        break;
      case 'master':
        status = generated ? 'done' : 'waiting';
        detail = generated ? '已形成可继续编辑的母稿。' : '等待开始生成。';
        break;
      case 'adapt':
        if (!project.variants.length) {
          status = 'waiting';
          detail = '等待母稿。';
        } else if (stale) {
          status = 'error';
          detail = `${stale} 篇渠道稿已过期，需要重新生成。`;
        } else {
          status = 'done';
          detail = `已生成 ${project.variants.length} 篇渠道稿。`;
        }
        break;
      case 'review':
        if (!project.review) {
          status = 'waiting';
          detail = '等待生成后运行校验。';
        } else if (errors) {
          status = 'error';
          detail = `有 ${errors} 个硬问题需要修改${warnings ? `，另有 ${warnings} 个提醒` : ''}。`;
        } else {
          status = 'done';
          detail = `校验通过${warnings ? `，保留 ${warnings} 个提醒` : ''}。`;
        }
        break;
      case 'confirm':
        status = confirmed ? 'done' : project.status === 'in_review' ? 'active' : 'waiting';
        detail = confirmed
          ? `由${project.approval?.by ?? '创作者'}确认。`
          : project.status === 'in_review'
            ? '等待你确认当前版本。'
            : '硬问题清零后可确认。';
        break;
      case 'export':
        status = exported ? 'done' : confirmed ? 'active' : 'waiting';
        detail = exported
          ? '已生成发布包、渠道素材与 JSON 校验记录。'
          : confirmed
            ? '可以导出发布包。'
            : '等待人工确认。';
        break;
    }
    const session = project.generation?.sessions?.find(item => item.kind === step.kind);
    return {
      id: step.id,
      label: step.title,
      ...(step.roleId ? { roleId: step.roleId } : {}),
      status,
      detail,
      ...(session?.sessionId ? { sessionId: session.sessionId } : {}),
      ...(session?.agentPreset ? { agentPreset: session.agentPreset } : {}),
    };
  });

  return {
    ...run,
    status: runStatus(project),
    updatedAt: now,
    steps,
    workflowId: activeWorkflow.id,
    workflowName: activeWorkflow.name,
    workflowRevision: activeWorkflow.revision,
    ...(project.generation?.modelLabel ?? run.modelLabel
      ? { modelLabel: project.generation?.modelLabel ?? run.modelLabel }
      : {}),
  };
}

export function createRun(project: Project, now: string, makeId: IdFactory, workflow?: Workflow): Run {
  const base: Run = {
    id: makeId('run'),
    projectId: project.id,
    title: project.title,
    status: 'waiting_confirmation',
    createdAt: now,
    updatedAt: now,
    steps: [],
  };
  return refreshRun(base, project, now, workflow ?? workflowForProject(project));
}

export function hasBlockingReview(project: Project): boolean {
  return countErrors(project.review) > 0;
}

export function isWorkflowKind(value: unknown): value is WorkflowStep['kind'] {
  return typeof value === 'string' && (KINDS as string[]).includes(value);
}
