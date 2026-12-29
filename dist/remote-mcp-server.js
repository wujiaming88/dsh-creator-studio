// src/host/remote/mcp-server.ts
import { randomUUID } from "node:crypto";
var TOOLS = [
  {
    name: "creator_studio_brief_save",
    description: "\u628A\u5F53\u524D\u96D5\u9F99\u9601 Bot \u5BF9\u8BDD\u91CC\u7684\u4EFB\u52A1\u4E66\u4FDD\u5B58\u56DE\u96D5\u9F99\u9601\uFF0C\u7B49\u5F85\u7528\u6237\u786E\u8BA4\u6216\u4FEE\u6539\u3002\u53EA\u6709\u5F53\u524D\u4F1A\u8BDD\u662F\u96D5\u9F99\u9601\u542F\u52A8\u7684 Bot \u5BF9\u8BDD\u4E14\u5DF2\u7ECF\u5199\u51FA\u5B8C\u6574\u4EFB\u52A1\u4E66\u65F6\u624D\u8C03\u7528\u3002title \u662F\u7B80\u77ED\u7684\u521B\u4F5C\u9879\u76EE\u9898\u76EE\uFF1Bcontent \u662F\u5B8C\u6574 Markdown \u4EFB\u52A1\u4E66\u6B63\u6587\u3002\u4FDD\u5B58\u4E0D\u4F1A\u542F\u52A8\u6267\u884C\u3002",
    inputSchema: {
      type: "object",
      properties: { title: { type: "string", description: "\u7B80\u77ED\u7684\u521B\u4F5C\u9879\u76EE\u9898\u76EE\uFF0C\u5EFA\u8BAE 20 \u5B57\u4EE5\u5185\u3002" }, content: { type: "string", description: "\u5B8C\u6574 Markdown \u4EFB\u52A1\u4E66\u6B63\u6587\u3002" } },
      required: ["title", "content"],
      additionalProperties: false
    }
  },
  {
    name: "creator_studio_execution_complete",
    description: '\u628A\u5F53\u524D\u96D5\u9F99\u9601 Bot \u5BF9\u8BDD\u91CC\u7684\u521B\u4F5C\u4EFB\u52A1\u6807\u8BB0\u4E3A\u300C\u5DF2\u5B8C\u6210\u300D\u3002\u53EA\u6709\u7528\u6237\u5DF2\u786E\u8BA4\u4EFB\u52A1\u4E66\u5E76\u8FDB\u5165\u6267\u884C\u3001\u5168\u90E8\u4EA4\u4ED8\u7269\u5B8C\u6210\u4E14\u81EA\u68C0\u901A\u8FC7\u65F6\u624D\u8C03\u7528\u3002\u7528 deliverables \u767B\u8BB0\u7528\u6237\u771F\u6B63\u9700\u8981\u4E0B\u8F7D\u7684\u4EA4\u4ED8\u6587\u4EF6\u76F8\u5BF9\u8DEF\u5F84\u6570\u7EC4\uFF08\u5982 ["\u7B14\u8BB0\u5B9A\u7A3F.md", "images/01-cover.png"]\uFF09\uFF1B\u4E0D\u8981\u5305\u542B\u4F9D\u8D56\u3001\u811A\u672C\u3001\u4E34\u65F6\u6587\u4EF6\u6216\u8FC7\u7A0B\u65E5\u5FD7\u3002\u91CD\u590D\u8C03\u7528\u662F\u5E42\u7B49\u7684\u3002',
    inputSchema: {
      type: "object",
      properties: { deliverables: { type: "array", items: { type: "string" }, maxItems: 80, description: "\u7528\u6237\u9700\u8981\u4E0B\u8F7D\u7684\u4EA4\u4ED8\u6587\u4EF6\u76F8\u5BF9\u8DEF\u5F84\u3002" } },
      additionalProperties: false
    }
  }
];
var buffer = "";
var url = process.env.CS_MCP_URL || "";
var token = process.env.CS_MCP_TOKEN || "";
var sessionId = process.env.CS_MCP_SESSION || "";
function send(value) {
  process.stdout.write(JSON.stringify(value) + "\n");
}
async function callTool(name, args, callId) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ sessionId, name, args: args ?? {}, callId })
  });
  let body = null;
  try {
    body = await response.json();
  } catch {
  }
  if (!response.ok || !body?.ok) throw new Error(body?.error?.message || `\u96D5\u9F99\u9601\u5DE5\u5177\u8C03\u7528\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`);
  return body.result;
}
async function handle(message) {
  const method = typeof message?.method === "string" ? message.method : "";
  if (method === "initialize") {
    send({ jsonrpc: "2.0", id: message.id, result: { protocolVersion: message.params?.protocolVersion || "2025-11-25", capabilities: { tools: {} }, serverInfo: { name: "creator-studio", version: "0.28.0" } } });
    return;
  }
  if (method === "notifications/initialized") return;
  if (method === "ping") {
    if (message.id !== void 0) send({ jsonrpc: "2.0", id: message.id, result: {} });
    return;
  }
  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id: message.id, result: { tools: TOOLS } });
    return;
  }
  if (method === "tools/call") {
    const name = String(message.params?.name || "");
    const args = message.params?.arguments ?? {};
    const meta = message.params?._meta ?? {};
    const callId = String(meta.callId || meta["claudecode/toolUseId"] || meta.progressToken || randomUUID());
    try {
      const result = await callTool(name, args, callId);
      const text = name === "creator_studio_brief_save" ? `\u4EFB\u52A1\u4E66\u300A${result?.title || ""}\u300B\u5DF2\u4FDD\u5B58\u3002\u8BF7\u544A\u8BC9\u7528\u6237\uFF1A\u5728\u5F53\u524D\u5BF9\u8BDD\u7684\u4EFB\u52A1\u5361\u91CC\u786E\u8BA4\u6216\u4FEE\u6539\u4EFB\u52A1\u4E66\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u5728\u540C\u4E00\u5BF9\u8BDD\u5F00\u59CB\u6267\u884C\u3002` : name === "creator_studio_execution_complete" ? `\u5DF2\u5C06\u521B\u4F5C\u300A${result?.title || ""}\u300B\u6807\u8BB0\u4E3A\u5B8C\u6210\uFF0C\u5E76\u767B\u8BB0 ${result?.deliverableCount ?? 0} \u4E2A\u4EA4\u4ED8\u6587\u4EF6\u3002\u8BF7\u5411\u7528\u6237\u7B80\u8981\u6C47\u62A5\u5B9E\u9645\u4EA4\u4ED8\u7269\u4E0E\u4ECD\u672A\u89E3\u51B3\u7684\u95EE\u9898\u3002` : JSON.stringify(result ?? null);
      send({ jsonrpc: "2.0", id: message.id, result: { content: [{ type: "text", text }], isError: false } });
    } catch (error) {
      send({ jsonrpc: "2.0", id: message.id, result: { content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }], isError: true } });
    }
    return;
  }
  if (message.id !== void 0) send({ jsonrpc: "2.0", id: message.id, error: { code: -32601, message: `Method not found: ${method}` } });
}
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  buffer += chunk;
  let index;
  while ((index = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, index);
    buffer = buffer.slice(index + 1);
    if (!line.trim()) continue;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      continue;
    }
    void handle(message);
  }
});
