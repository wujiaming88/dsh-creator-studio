import type { StudioEngine } from './studio';
import { EXECUTION_COMPLETE_TOOL_NAME } from '../shared/constants';
import { toolOperationMetadata } from './brief-tool';

function currentSessionId(exec: any): string {
  return String(exec?.agent?.session?.id ?? exec?.agent?.session?.header?.id ?? exec?.agent?.id ?? '').trim();
}

/**
 * Agent-facing completion signal for a Studio execution session. The Host
 * derives the creation from the calling DSH session, so the Agent never passes
 * internal ids. It is registered only on Creator Studio agent scopes,
 * including resumed execution sessions.
 */
export function createExecutionCompleteTool(engine: Pick<StudioEngine, 'dispatch'>): any {
  return {
    name: EXECUTION_COMPLETE_TOOL_NAME,
    description: [
      '把当前雕龙阁 Bot 对话里的创作任务标记为「已完成」。',
      '只有当同一条对话已经由用户确认任务书并进入执行，任务书要求的全部交付物都已完成、自检通过时才调用；还在生成、只完成一部分、或仍等待用户确认时不要调用。',
      '调用时用 deliverables 登记用户真正需要下载的交付文件：传相对当前执行会话工作目录的路径数组（如 "笔记定稿.md"、"images/01-cover.png"），按用户最需要先看的顺序排列。不要登记 .work、.dsh、node_modules、依赖、脚本、临时文件或过程日志；只登记实际存在、已核对、可用于交付的文件。',
      '登记后当前对话会直接展示预览 / 下载入口。调用不代表交付物自动合格：调用前确认交付物可访问、关键内容已核对。重复调用是幂等的，重复传入清单会更新登记。',
    ].join(''),
    parameters: {
      type: 'object',
      properties: {
        deliverables: {
          type: 'array',
          items: { type: 'string' },
          maxItems: 80,
          description: '用户需要下载的交付文件相对路径；例如 ["笔记定稿.md", "笔记定稿.txt", "images/01-cover.png"]。不要包含依赖、脚本、临时文件或过程日志。',
        },
      },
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
          deliverableCount: { type: 'number' },
        },
        required: ['creationId', 'title', 'completedAt', 'alreadyCompleted', 'deliverableCount'],
        additionalProperties: false,
      },
      render: (_args: unknown, value: any) => [{
        type: 'text',
        text: value.alreadyCompleted
          ? `创作《${value.title}》此前已标记完成（${value.completedAt}）。当前登记 ${value.deliverableCount ?? 0} 个交付文件；请向用户简要说明当前交付物状态。`
          : `已将创作《${value.title}》标记为完成，并登记 ${value.deliverableCount ?? 0} 个交付文件。当前对话会直接展示可预览 / 下载的交付文件；请向用户简要汇报实际交付物与仍未解决的问题。`,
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
      const extra = args as Record<string, unknown>;
      const response = await engine.dispatch({
        type: 'execution.complete',
        payload: {
          sessionId,
          ...toolOperationMetadata(exec, sessionId, EXECUTION_COMPLETE_TOOL_NAME),
          ...(extra.deliverables !== undefined ? { deliverables: extra.deliverables } : {}),
        },
      });
      return response.result;
    },
  };
}
