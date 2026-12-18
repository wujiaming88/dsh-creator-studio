import type { StudioEngine } from './studio';
import { EXECUTION_COMPLETE_TOOL_NAME } from '../shared/constants';

function currentSessionId(exec: any): string {
  return String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? '').trim();
}

/**
 * Agent-facing completion signal for a Studio execution session. The Host
 * derives the creation from the calling DSH session, so the Agent never passes
 * internal ids. Resumed execution sessions keep this global tool.
 */
export function createExecutionCompleteTool(engine: Pick<StudioEngine, 'dispatch'>): any {
  return {
    name: EXECUTION_COMPLETE_TOOL_NAME,
    description: [
      '把当前雕龙阁执行会话标记为「已完成」。',
      '只有当当前会话是雕龙阁启动的执行会话，并且任务书要求的全部交付物都已完成、自检通过时才调用；还在生成、只完成一部分、或仍等待用户确认时不要调用。',
      '调用不代表交付物自动合格：调用前确认交付物可访问、关键内容已核对。重复调用是幂等的。',
    ].join(''),
    parameters: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          creationId: { type: 'string' },
          title: { type: 'string' },
          completedAt: { type: 'string' },
          alreadyCompleted: { type: 'boolean' },
        },
        required: ['creationId', 'title', 'completedAt', 'alreadyCompleted'],
        additionalProperties: false,
      },
      render: (_args: unknown, value: any) => [{
        type: 'text',
        text: value.alreadyCompleted
          ? `创作《${value.title}》此前已标记完成（${value.completedAt}）。请向用户简要说明当前交付物状态。`
          : `已将创作《${value.title}》标记为完成。请向用户简要汇报实际交付物与仍未解决的问题。`,
      }],
    },
    host: 'independent',
    timeoutMs: 30000,
    isConcurrencySafe: () => false,
    async execute(args: unknown, exec: any): Promise<unknown> {
      if (!args || typeof args !== 'object' || Array.isArray(args)) {
        throw new Error('creator_studio_execution_complete 需要一个对象参数。');
      }
      const sessionId = currentSessionId(exec);
      if (!sessionId) throw new Error('无法识别当前 DSH 会话，创作尚未标记完成。');
      const response = await engine.dispatch({
        type: 'execution.complete',
        payload: { sessionId },
      });
      return response.result;
    },
  };
}
