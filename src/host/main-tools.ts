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
  MEMORY_FORGET_TOOL_NAME,
  MEMORY_SAVE_TOOL_NAME,
  MEMORY_SEARCH_TOOL_NAME,
  MEMORY_SUGGEST_TOOL_NAME,
} from '../shared/constants';

const MEMORY_KINDS = ['preference', 'decision', 'fact'];
const MEMORY_SCOPES = ['global', 'bot', 'skill', 'project'];

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

/** The Host session id the caller's DSH agent is attached to. */
export function callingSessionId(exec: any): string {
  return String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? '').trim();
}

function textOfContent(content: unknown): string {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map(block => (block && typeof block === 'object' && (block as any).type === 'text' ? String((block as any).text ?? '') : ''))
    .join('');
}

/**
 * The latest message a person actually wrote in this DSH session. Host notices
 * use source.kind = 'creator-studio' and are deliberately ignored.
 */
export async function latestRealUserMessage(exec: any): Promise<string> {
  try {
    const session = exec?.agent?.session;
    if (!session || typeof session.readEvents !== 'function') return '';
    const end = Number.isFinite(Number(session.seq)) ? Number(session.seq) : 0;
    const events = await session.readEvents(Math.max(0, end - 80));
    if (!Array.isArray(events)) return '';
    for (let index = events.length - 1; index >= 0; index -= 1) {
      const event = events[index] as any;
      if (event?.type !== 'user/message') continue;
      if (event?.data?.source?.kind === 'creator-studio') continue;
      const text = textOfContent(event?.data?.content).trim();
      if (text) return text;
    }
  } catch {
    // An unreadable live session is treated as no evidence: memory becomes a candidate.
  }
  return '';
}

interface ActionToolInput {
  name: string;
  description: string;
  properties: Record<string, unknown>;
  required?: string[];
  action: string;
  render: (args: Record<string, unknown>, result: any) => string;
  extra?: (exec: any) => Promise<Record<string, unknown>>;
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
        const extra = input.extra ? await input.extra(exec) : {};
        const response = await engine.dispatch({
          type: input.action,
          payload: { ...(args as Record<string, unknown>), ...extra, mainSessionId: sessionId },
        });
        return response.result;
      },
    };
  }

  const actionTools: any[] = [
    actionTool({
      name: MAIN_TASK_START_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：为用户的创作想法选择一个领域 Bot 与一个或多个平台，启动真实的 DSH 任务书工作会话并创建主 Bot 任务。只创建任务书会话，不提交任务书、不启动执行；调用前先读 snapshot，缺 Bot / 平台时先问用户。',
      properties: {
        idea: { type: 'string', description: '用户的完整创作想法或需求。' },
        roleId: { type: 'string', description: '执行这个任务的领域 Bot id（来自 snapshot 的 roles）。' },
        channelIds: { type: 'array', items: { type: 'string' }, minItems: 1, description: '目标平台 id 列表（来自 snapshot 的 channels）。' },
      },
      required: ['idea', 'roleId', 'channelIds'],
      action: 'main.task.start',
      render: (_args, value) => `已派发任务书工作会话：作业 jobId=${value?.jobId}，creationId=${value?.creationId}，workerSessionId=${value?.sessionId}。请向用户说明已交给对应领域 Bot 起草任务书；保存后还需要用户在页面确认才会执行。`,
    }),
    actionTool({
      name: MAIN_TASK_REVISE_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：把用户对任务书的修改意见发回同一个任务书工作会话。只能在任务尚未执行时调用；旧的待确认执行卡会失效，新任务书保存后 Host 会创建新卡。',
      properties: {
        creationId: { type: 'string', description: '主 Bot 任务或 snapshot 中的 creationId。' },
        message: { type: 'string', description: '完整、忠于用户本意的修改意见。' },
      },
      required: ['creationId', 'message'],
      action: 'main.task.revise',
      render: (_args, value) => `修改意见已发回任务书工作会话（creationId=${value?.creationId}，jobId=${value?.jobId}）。请告诉用户等待工作 Bot 更新；完成后会生成新的确认卡。`,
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
      render: (_args, value) => `已创建发布确认卡「${value?.title ?? '发布 Skill'}」（${value?.approvalId}）。请提醒用户到雕龙阁主 Bot 页面点击确认；用户点击前不会发布。`,
    }),
    actionTool({
      name: MEMORY_SAVE_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：仅当用户在本轮明确要求“记住 / 记下 / 不要忘记”某条事实或偏好时调用。Host 会核对最近一条真实用户消息：有明确依据才写为 active；否则只写为候选，需要用户在记忆页确认。不要用这个工具保存临时任务进度、推断、密钥或方法（方法应进 Skill）。',
      properties: {
        kind: { type: 'string', enum: MEMORY_KINDS, description: '记忆类型：preference / decision / fact。' },
        scope: { type: 'string', enum: MEMORY_SCOPES, description: '作用域：global / bot / skill / project。' },
        scopeId: { type: 'string', description: '非 global 必填：Bot id、Skill id 或项目名。' },
        text: { type: 'string', description: '要长期记住的简洁事实。' },
        pinned: { type: 'boolean', description: '是否置顶；候选不能置顶。默认 false。' },
      },
      required: ['kind', 'scope', 'text'],
      action: 'memory.save',
      extra: async exec => ({ userMessage: await latestRealUserMessage(exec) }),
      render: (_args, value) => {
        const entry = value?.entry;
        return entry?.status === 'active'
          ? `已保存为 active 记忆（${entry.id}）。`
          : `已保存为候选记忆（${entry?.id ?? 'unknown'}）。Host 没有在当前用户消息中确认“记住”的依据，需要用户在记忆页确认后才会进入召回；请如实告诉用户。`;
      },
    }),
    actionTool({
      name: MEMORY_SEARCH_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：按关键词、作用域和作用域对象搜索可召回的 active 且已启用的记忆。候选、暂停、已被替代的记忆不会返回。',
      properties: {
        query: { type: 'string', description: '搜索关键词；省略时按作用域列出。' },
        scope: { type: 'string', enum: MEMORY_SCOPES, description: '限定作用域。' },
        scopeId: { type: 'string', description: '限定作用域对象。' },
        limit: { type: 'integer', minimum: 1, maximum: 20, description: '返回条数，默认 8，最多 20。' },
      },
      action: 'memory.search',
      render: (_args, value) => JSON.stringify(value),
    }),
    actionTool({
      name: MEMORY_SUGGEST_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：把值得以后记住的事实、偏好或决策保存为候选记忆。候选不会参与召回，直到用户在记忆页确认；重复候选会合并。不要保存做事方法（属于 Skill）或临时进度。',
      properties: {
        kind: { type: 'string', enum: MEMORY_KINDS, description: '记忆类型。' },
        scope: { type: 'string', enum: MEMORY_SCOPES, description: '作用域。' },
        scopeId: { type: 'string', description: '非 global 必填：Bot id、Skill id 或项目名。' },
        text: { type: 'string', description: '候选记忆内容。' },
      },
      required: ['kind', 'scope', 'text'],
      action: 'memory.suggest',
      render: (_args, value) => value?.created === false
        ? `已有相同的记忆或候选（${value?.entry?.id ?? 'unknown'}），没有重复创建。`
        : `已保存候选记忆（${value?.entry?.id ?? 'unknown'}），等待用户在记忆页确认 / 忽略。`,
    }),
    actionTool({
      name: MEMORY_FORGET_TOOL_NAME,
      description: '由雕龙阁主 Bot 调用：仅在用户明确要求忘掉或删除某条记忆时调用。需要 memoryId；可先用 snapshot 或搜索找到它。删除后不会参与召回。',
      properties: {
        memoryId: { type: 'string', description: '要删除的记忆 id。' },
      },
      required: ['memoryId'],
      action: 'memory.remove',
      render: (_args, value) => `已删除记忆 ${value?.deletedId ?? ''}。`,
    }),
  ];

  const snapshotTool: any = {
    name: MAIN_SNAPSHOT_TOOL_NAME,
    description: '由雕龙阁主 Bot 调用：读取最新的 Bot、平台、Skill 目录、任务、待确认卡、核心记忆与待整理候选数量。开始新话题或处理任务前先调用；任务和确认状态以这里返回为准。',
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
      const allMemories = snapshot.memories ?? [];
      return {
        main: snapshot.mainBot
          ? { sessionId: snapshot.mainBot.sessionId, model: snapshot.mainBot.model, agentPreset: snapshot.mainBot.agentPreset }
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
        jobs: snapshot.jobs,
        approvals: snapshot.approvals,
        memories: allMemories.filter(entry => entry.status === 'active' && entry.enabled && !entry.supersededBy),
        candidateMemoryCount: allMemories.filter(entry => entry.status === 'candidate' && !entry.supersededBy).length,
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
