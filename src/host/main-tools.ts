import type { StudioEngine } from './studio';
import {
  MAIN_JOB_STATUS_TOOL_NAME,
  MAIN_REQUEST_PUBLISH_TOOL_NAME,
  MAIN_SKILL_COMPARE_TOOL_NAME,
  MAIN_SKILL_FOLLOWUP_TOOL_NAME,
  MAIN_SKILL_START_TOOL_NAME,
  MAIN_SNAPSHOT_TOOL_NAME,
  MAIN_TASK_REVISE_TOOL_NAME,
  MAIN_TASK_START_TOOL_NAME,
} from '../shared/constants';

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

/** The Host session id the caller's DSH agent is attached to. */
export function callingSessionId(exec: any): string {
  return String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? '').trim();
}

interface ActionToolInput {
  name: string;
  description: string;
  properties: Record<string, unknown>;
  required?: string[];
  action: string;
  render: (args: Record<string, unknown>, result: any) => string;
  timeoutMs?: number;
}

export function createMainTools(engine: Pick<StudioEngine, 'dispatch' | 'snapshot'>): any[] {
  function actionTool(input: ActionToolInput): any {
    return {
      name: input.name,
      description: input.description,
      parameters: {
        type: 'object',
        properties: input.properties,
        ...(input.required?.length ? { required: input.required } : {}),
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object', additionalProperties: true },
        render: (args: unknown, result: unknown) => [{
          type: 'text',
          text: input.render(record(args), result),
        }],
      },
      host: 'independent',
      timeoutMs: input.timeoutMs ?? 30000,
      isConcurrencySafe: () => false,
      async execute(args: unknown, exec?: any): Promise<unknown> {
        if (!args || typeof args !== 'object' || Array.isArray(args)) {
          throw new Error(`${input.name} 需要一个对象参数。`);
        }
        const sessionId = callingSessionId(exec);
        if (!sessionId) throw new Error('无法识别当前 DSH 会话，操作未执行。');
        const response = await engine.dispatch({
          type: input.action,
          payload: { ...(args as Record<string, unknown>), mainSessionId: sessionId },
        });
        return response.result;
      },
    };
  }

  const actionTools: any[] = [
    actionTool({
      name: MAIN_TASK_START_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：为用户的创作想法选择一个领域 Bot 与一个或多个平台，启动真实的 DSH 任务书工作会话并创建主 Bot 任务。只创建任务书会话，不提交任务书、不启动执行；调用前先读 snapshot。缺 Bot / 平台时先用 DSH 原生 ask_user_question 弹窗让用户选择；意图已经明确时直接派发，不要每条消息都问。用户随对话附了文件时，默认自动继承当前待用附件；明确不用时传 attachmentIds: []。',
      properties: {
        idea: { type: 'string', description: '用户的完整创作想法或需求。' },
        roleId: { type: 'string', description: '执行这个任务的领域 Bot id（来自 snapshot 的 roles）。' },
        channelIds: { type: 'array', items: { type: 'string' }, minItems: 1, description: '目标平台 id 列表（来自 snapshot 的 channels）。' },
        attachmentIds: { type: 'array', items: { type: 'string' }, description: '可选的附件 id 列表，来自 snapshot.pendingAttachments。省略时继承全部待用附件；不需要附件时传 []。' },
      },
      required: ['idea', 'roleId', 'channelIds'],
      action: 'main.task.start',
      render: (_args, value) => `已派发任务书工作会话：作业 jobId=${value?.jobId}，creationId=${value?.creationId}，workerSessionId=${value?.sessionId}。请向用户说明已交给对应领域 Bot 起草任务书；保存后还需要用户在页面确认才会执行。`,
    }),
    actionTool({
      name: MAIN_TASK_REVISE_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：把用户对任务书的修改意见或执行中的补充要求发回同一个工作会话。先读 snapshot：任务尚未执行时用于修改任务书，旧的待确认执行卡会失效，新任务书保存后 Host 创建新卡；execution 任务为 running/waiting 时，Host 会把补充要求作为 steer 追加到正在执行的同一个执行会话，不重写任务书、不新建任务或确认卡。执行已结束 / 失败 / 中断时拒绝。',
      properties: {
        creationId: { type: 'string', description: '主 Bot 任务或 snapshot 中的 creationId。' },
        message: { type: 'string', description: '完整、忠于用户本意的修改意见或补充要求。' },
      },
      required: ['creationId', 'message'],
      action: 'main.task.revise',
      render: (_args, value) => value?.target === 'execution'
        ? `补充要求已追加到正在执行的 Bot（creationId=${value?.creationId}，jobId=${value?.jobId}）。它会在同一执行会话中结合原任务书继续；没有重写任务书、没有新建任务或确认卡。请告诉用户无需重新确认。`
        : `修改意见已发回任务书工作会话（creationId=${value?.creationId}，jobId=${value?.jobId}）。请告诉用户等待工作 Bot 更新；完成后会生成新的确认卡。`,
    }),
    actionTool({
      name: MAIN_JOB_STATUS_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：读取主 Bot 派出的一个任务或全部任务的确定状态、摘要、错误与关联会话 id。任务状态以 Host 返回为准。',
      properties: {
        jobId: { type: 'string', description: '要查询的 jobId；省略时返回全部任务和确认卡。' },
      },
      action: 'main.job.status',
      render: (_args, value) => JSON.stringify(value),
    }),
    actionTool({
      name: MAIN_SKILL_START_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：发起新建或迭代 Skill 的真实 DSH 工作会话。新建不要传 skillId；迭代已有 Skill 必须传 skillId。只启动会话并保存草稿，不发布、不自动绑定 Bot；发布必须另建确认卡。',
      properties: {
        request: { type: 'string', description: '用户想要创建或修改的完整需求。' },
        mode: { type: 'string', enum: ['new', 'iterate'], description: 'new = 新建；iterate = 迭代现有 Skill。省略时按是否提供 skillId 推断。' },
        skillId: { type: 'string', description: '迭代已有 Skill 时必传的 id。' },
      },
      required: ['request'],
      action: 'main.skill.start',
      render: (_args, value) => `Skill 工作会话已启动：jobId=${value?.jobId}，workerSessionId=${value?.sessionId}${value?.skillId ? `，skillId=${value.skillId}` : ''}。请告诉用户已派给 Skill 工作会话；草稿保存后会收到事件，发布仍需用户确认。`,
    }),
    actionTool({
      name: MAIN_SKILL_FOLLOWUP_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：把用户对 Skill 草稿的反馈发回同一个 Skill 创作 / 迭代工作会话。用 jobId 精确定位，或用 skillId 找最近的 Skill 任务。',
      properties: {
        message: { type: 'string', description: '完整、忠于用户本意的反馈。' },
        jobId: { type: 'string', description: '要续发的 Skill 任务 id。' },
        skillId: { type: 'string', description: '没有 jobId 时，用 Skill id 找最近的任务。' },
      },
      required: ['message'],
      action: 'main.skill.followup',
      render: (_args, value) => `反馈已发回 Skill 工作会话（jobId=${value?.jobId}）。请告诉用户正在继续处理；保存后会再次通知。`,
    }),
    actionTool({
      name: MAIN_SKILL_COMPARE_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：用真实 DSH 会话对同一 Skill 的两个候选版本做 A/B（默认 stable 对 draft，可启用 judge）。后台运行，结果写入任务并通知主 Bot；绝不修改 Skill、stable 或草稿。两个候选内容相同会被拒绝。',
      properties: {
        skillId: { type: 'string', description: '要对比的 Skill id。' },
        input: { type: 'string', description: '给两个候选执行的同一测试任务。' },
        a: { type: 'string', description: 'A 候选：stable、draft 或版本号；省略为 stable。' },
        b: { type: 'string', description: 'B 候选：stable、draft 或版本号；省略为 draft。' },
        judge: { type: 'boolean', description: '是否加第三个评审会话；默认 true。' },
        criteria: { type: 'string', description: '评审标准；省略时用默认标准。' },
      },
      required: ['skillId', 'input'],
      action: 'main.skill.compare',
      render: (_args, value) => `A/B 对比已在后台开始（jobId=${value?.jobId}）。结果不会写回 Skill；完成后 Host 会通知你。`,
    }),
    actionTool({
      name: MAIN_REQUEST_PUBLISH_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：为已有 Skill 草稿创建发布确认卡。只有用户明确要求发布时才调用；本身不发布，必须由用户在雕龙阁页面点击确认。草稿与 stable 无差异时会被拒绝。',
      properties: {
        skillId: { type: 'string', description: '准备发布的 Skill id。' },
        jobId: { type: 'string', description: '可选：相关的 Skill 任务 id。' },
      },
      required: ['skillId'],
      action: 'main.request.publish',
      render: (_args, value) => `已创建发布确认卡「${value?.title ?? '发布 Skill'}」（${value?.approvalId}）。请提醒用户到雕龙阁创作页的「待确认」里点击确认；用户点击前不会发布。`,
    }),
  ];

  const snapshotTool: any = {
    name: MAIN_SNAPSHOT_TOOL_NAME,
    description: '由雕龙阁主 Bot 调用：读取最新的 Bot、平台、Skill 目录、任务、待确认卡与当前待用附件。开始新话题或处理任务前先调用；任务和确认状态以这里返回为准。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args: unknown, value: unknown) => [{
        type: 'text',
        text: JSON.stringify(value),
      }],
    },
    host: 'independent',
    timeoutMs: 30000,
    isConcurrencySafe: () => false,
    async execute(args: unknown, exec?: any): Promise<unknown> {
      if (args === null || typeof args !== 'object' || Array.isArray(args)) {
        throw new Error(`${MAIN_SNAPSHOT_TOOL_NAME} 需要一个对象参数。`);
      }
      const sessionId = callingSessionId(exec);
      if (!sessionId) throw new Error('无法识别当前 DSH 会话，无法读取主 Bot 状态。');
      const response = await engine.dispatch({ type: 'main.job.status', payload: { mainSessionId: sessionId } });
      const snapshot = response.snapshot;
      const scoped = (response.result ?? {}) as {
        jobs?: unknown[];
        approvals?: unknown[];
        pendingAttachments?: Array<{ id: string; name: string; kind: string }>;
      };
      const conversation = snapshot.mainConversations.find(
        item => item.sessionId === sessionId && !item.archivedAt,
      ) ?? null;
      return {
        main: conversation
          ? {
              conversationId: conversation.id,
              title: conversation.title,
              sessionId: conversation.sessionId,
              model: conversation.model,
              agentPreset: conversation.agentPreset,
            }
          : null,
        roles: snapshot.roles.map(role => ({ id: role.id, name: role.name, description: role.description })),
        channels: snapshot.channels.map(channel => ({ id: channel.id, name: channel.name, platform: channel.platform, format: channel.format })),
        skills: snapshot.skills.map(skill => {
          const stable = skill.versions.find(version => version.version === skill.stableVersion);
          return {
            id: skill.id,
            name: skill.name,
            slug: skill.slug,
            description: skill.description,
            stableVersion: skill.stableVersion,
            draftChanged: Boolean(stable && !skillFilesUnchanged(skill.draftFiles, stable.files)),
          };
        }),
        pendingAttachments: (scoped.pendingAttachments ?? []).map(attachment => ({
          id: attachment.id,
          name: attachment.name,
          kind: attachment.kind,
        })),
        jobs: scoped.jobs ?? [],
        approvals: scoped.approvals ?? [],
      };
    },
  };

  return [snapshotTool, ...actionTools];
}

function skillFilesUnchanged(a: Array<{ path: string; content: string }>, b: Array<{ path: string; content: string }>): boolean {
  if (a.length !== b.length) return false;
  const map = new Map(b.map(file => [file.path, file.content]));
  return a.every(file => map.get(file.path) === file.content);
}
