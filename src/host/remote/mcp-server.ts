import { randomUUID } from 'node:crypto';
import { createMediaTools } from '../media-tools';

const STUDIO_TOOLS = [
  {
    name: 'creator_studio_brief_save',
    description: '把当前雕龙阁 Bot 对话里的任务书保存回雕龙阁，等待用户确认或修改。只有当前会话是雕龙阁启动的 Bot 对话且已经写出完整任务书时才调用。title 是简短的创作项目题目；content 是完整 Markdown 任务书正文。保存不会启动执行。',
    inputSchema: {
      type: 'object',
      properties: { title: { type: 'string', description: '简短的创作项目题目，建议 20 字以内。' }, content: { type: 'string', description: '完整 Markdown 任务书正文。' } },
      required: ['title', 'content'], additionalProperties: false,
    },
  },
  {
    name: 'creator_studio_execution_complete',
    description: '把当前雕龙阁 Bot 对话里的创作任务标记为「已完成」。只有用户已确认任务书并进入执行、全部交付物完成且自检通过时才调用。用 deliverables 登记用户真正需要下载的交付文件相对路径数组（如 ["笔记定稿.md", "images/01-cover.png"]）；不要包含依赖、脚本、临时文件或过程日志。重复调用是幂等的。',
    inputSchema: {
      type: 'object',
      properties: { deliverables: { type: 'array', items: { type: 'string' }, maxItems: 80, description: '用户需要下载的交付文件相对路径。' } },
      additionalProperties: false,
    },
  },
];
const TOOLS = [
  ...STUDIO_TOOLS,
  ...createMediaTools({ runtime: {} }).map((tool: any) => ({ name: tool.name, description: tool.description, inputSchema: tool.parameters })),
];

let buffer = '';
const url = process.env.CS_MCP_URL || '';
const token = process.env.CS_MCP_TOKEN || '';
const sessionId = process.env.CS_MCP_SESSION || '';

function send(value: unknown): void { process.stdout.write(JSON.stringify(value) + '\n'); }

async function callTool(name: string, args: unknown, callId: string): Promise<any> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ sessionId, name, args: args ?? {}, callId }),
  });
  let body: any = null;
  try { body = await response.json(); } catch { /* invalid response */ }
  if (!response.ok || !body?.ok) throw new Error(body?.error?.message || `雕龙阁工具调用失败（HTTP ${response.status}）`);
  return body.result;
}

async function handle(message: any): Promise<void> {
  const method = typeof message?.method === 'string' ? message.method : '';
  if (method === 'initialize') {
    send({ jsonrpc: '2.0', id: message.id, result: { protocolVersion: message.params?.protocolVersion || '2025-11-25', capabilities: { tools: {} }, serverInfo: { name: 'creator-studio', version: '0.29.6' } } });
    return;
  }
  if (method === 'notifications/initialized') return;
  if (method === 'ping') { if (message.id !== undefined) send({ jsonrpc: '2.0', id: message.id, result: {} }); return; }
  if (method === 'tools/list') { send({ jsonrpc: '2.0', id: message.id, result: { tools: TOOLS } }); return; }
  if (method === 'tools/call') {
    const name = String(message.params?.name || '');
    const args = message.params?.arguments ?? {};
    const meta = message.params?._meta ?? {};
    const callId = String(meta.callId || meta['claudecode/toolUseId'] || meta.progressToken || randomUUID());
    try {
      const result = await callTool(name, args, callId);
      const text = name === 'creator_studio_brief_save'
        ? `任务书《${result?.title || ''}》已保存。请告诉用户：在当前对话的任务卡里确认或修改任务书，确认后才会在同一对话开始执行。`
        : name === 'creator_studio_execution_complete'
          ? `已将创作《${result?.title || ''}》标记为完成，并登记 ${result?.deliverableCount ?? 0} 个交付文件。请向用户简要汇报实际交付物与仍未解决的问题。`
          : JSON.stringify(result ?? null);
      send({ jsonrpc: '2.0', id: message.id, result: { content: [{ type: 'text', text }], isError: false } });
    } catch (error) {
      send({ jsonrpc: '2.0', id: message.id, result: { content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }], isError: true } });
    }
    return;
  }
  if (message.id !== undefined) send({ jsonrpc: '2.0', id: message.id, error: { code: -32601, message: `Method not found: ${method}` } });
}

process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk: string) => {
  buffer += chunk;
  let index: number;
  while ((index = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, index); buffer = buffer.slice(index + 1);
    if (!line.trim()) continue;
    let message: any;
    try { message = JSON.parse(line); } catch { continue; }
    void handle(message);
  }
});
