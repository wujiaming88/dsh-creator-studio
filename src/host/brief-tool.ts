import type { StudioEngine } from './studio';
import { BRIEF_SAVE_TOOL_NAME } from '../shared/constants';

function currentSessionId(exec: any): string {
  return String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? '').trim();
}

/** Public DSH ToolRunContext.callId/rootCallId, not the transient execution token. */
export function toolOperationMetadata(exec: any, sessionId: string, toolName: string): Record<string, unknown> {
  if (typeof exec?.callId !== 'string' || !exec.callId.trim()) return {};
  const callId = exec.callId;
  return { _tool: {
    callId,
    ...(typeof exec.rootCallId === 'string' && exec.rootCallId ? { rootCallId: exec.rootCallId } : {}),
    operationId: JSON.stringify([sessionId, toolName, callId]),
  } };
}

/**
 * Agent-facing save path for the task brief produced in a Bot conversation.
 * The Host derives the conversation and creation from the calling session id,
 * so the Bot never handles internal record ids. It is registered only on
 * Creator Studio agent scopes and refuses calls from other sessions.
 */
export function createBriefSaveTool(engine: Pick<StudioEngine, 'dispatch'>): any {
  return {
    name: BRIEF_SAVE_TOOL_NAME,
    description: [
      '把你在雕龙阁 Bot 对话里与用户打磨出的任务书保存回雕龙阁，等待用户确认或修改。',
      '只有当当前会话是雕龙阁启动的 Bot 对话、并且你已经写出一份完整任务书时才调用；其他编程会话不要调用。',
      'title 是简短的创作项目题目；content 是完整 Markdown 任务书（背景、目标、读者、角度、框架、交付物、核查清单、边界、交付标准）。',
      '第一次调用会保存任务书；用户确认前继续提出修改时，再次调用以更新。保存不会启动执行，必须由用户在当前对话确认后才会开始执行。',
    ].join(''),
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: '简短的创作项目题目，建议 20 字以内。' },
        content: { type: 'string', description: '完整 Markdown 任务书正文。' },
      },
      required: ['title', 'content'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          creationId: { type: 'string' },
          title: { type: 'string' },
        },
        required: ['creationId', 'title'],
        additionalProperties: false,
      },
      render: (_args: unknown, value: any) => [{
        type: 'text',
        text: `任务书《${value.title}》已保存。请告诉用户：在当前对话的任务卡里确认或修改任务书，确认后才会在同一对话开始执行。`,
      }],
    },
    host: 'independent',
    timeoutMs: 30000,
    isConcurrencySafe: () => false,
    async execute(args: unknown, exec: any): Promise<unknown> {
      if (!args || typeof args !== 'object' || Array.isArray(args)) {
        throw new Error('creator_studio_brief_save 需要一个对象参数。');
      }
      const sessionId = currentSessionId(exec);
      if (!sessionId) throw new Error('无法识别当前 DSH 会话，任务书未保存。');
      const response = await engine.dispatch({
        type: 'brief.submit',
        payload: { title: (args as any).title, content: (args as any).content, sessionId, ...toolOperationMetadata(exec, sessionId, BRIEF_SAVE_TOOL_NAME) },
      });
      return response.result;
    },
  };
}
