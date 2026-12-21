import type { StudioEngine } from './studio';
import { BRIEF_SAVE_TOOL_NAME } from '../shared/constants';

function currentSessionId(exec: any): string {
  return String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? '').trim();
}

/**
 * Agent-facing save path for the task brief produced in a native DSH brief
 * session. The Host derives the creation record from the calling session id,
 * so the Agent never needs to handle internal record ids. It is registered
 * only on Creator Studio agent scopes, including DSH-side resumed agents, and
 * refuses calls from any session that is not one of our brief sessions.
 */
export function createBriefSaveTool(engine: Pick<StudioEngine, 'dispatch'>): any {
  return {
    name: BRIEF_SAVE_TOOL_NAME,
    description: [
      '把你在雕龙阁任务书会话里与用户打磨出的任务书保存回雕龙阁，等待用户确认或修改。',
      '只有当当前会话是雕龙阁启动的任务书会话、并且你已经写出一份完整任务书时才调用；普通内容创作或其他编程会话不要调用。',
      'title 是简短的创作项目题目；content 是完整 Markdown 任务书（背景、目标、读者、角度、框架、各渠道交付、核查清单、边界、交付标准）。',
      '第一次调用会保存草稿；用户继续在本次会话里提出修改后，再次调用以更新。保存不会启动执行会话，必须由用户在雕龙阁确认后才会启动。',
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
        text: `任务书《${value.title}》已保存。请告诉用户：回雕龙阁确认或修改任务书，确认后才会启动执行会话。`,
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
        payload: { ...(args as Record<string, unknown>), sessionId },
      });
      return response.result;
    },
  };
}
