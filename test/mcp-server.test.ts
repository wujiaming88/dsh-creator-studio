import { afterEach, describe, expect, it, vi } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';

const cleanup: Array<() => Promise<void> | void> = [];
afterEach(async () => { for (const fn of cleanup.splice(0).reverse()) await fn(); });

async function setup() {
  const callbacks: any[] = [];
  let status = 200; let raw: string | undefined; let body: any = { ok: true, result: { title: 'T', deliverableCount: 2 } };
  const server = http.createServer(async (req, res) => {
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
    callbacks.push({ url: req.url, authorization: req.headers.authorization, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) });
    res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(raw ?? JSON.stringify(body));
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/tool';
  const keys = ['CS_MCP_URL', 'CS_MCP_TOKEN', 'CS_MCP_SESSION'] as const;
  const saved = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  process.env.CS_MCP_URL = url; process.env.CS_MCP_TOKEN = 'secret-token'; process.env.CS_MCP_SESSION = 'creator-studio-s1';
  const stdin = process.stdin as any;
  const originalSetEncoding = stdin.setEncoding; const originalOn = stdin.on;
  let handler: ((chunk: string) => void) | undefined;
  stdin.setEncoding = () => stdin;
  stdin.on = (event: string, next: any) => { if (event === 'data') handler = next; return stdin; };
  const writes: string[] = [];
  const writeSpy = vi.spyOn(process.stdout, 'write').mockImplementation(((chunk: any) => { writes.push(String(chunk)); return true; }) as any);
  vi.resetModules();
  await import('../src/host/remote/mcp-server');
  const messages = () => writes.join('').split('\n').filter(Boolean).map(line => JSON.parse(line));
  const send = (value: unknown) => handler!(JSON.stringify(value) + '\n');
  const next = async (count: number) => await vi.waitFor(() => { const list = messages(); if (list.length < count) throw new Error('等待 MCP 响应'); return list[count - 1]; });
  cleanup.push(async () => {
    writeSpy.mockRestore(); stdin.setEncoding = originalSetEncoding; stdin.on = originalOn;
    for (const key of keys) { if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key]!; }
    server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); vi.resetModules();
  });
  return {
    callbacks, send, next, messages, url,
    setResponse(nextStatus: number, nextBody: any, nextRaw?: string) { status = nextStatus; body = nextBody; raw = nextRaw; },
    resetResponse() { status = 200; body = { ok: true, result: { title: 'T', deliverableCount: 2 } }; raw = undefined; },
  };
}
const settle = () => new Promise(resolve => setTimeout(resolve, 30));

describe('Studio MCP server script', () => {
  it('speaks MCP initialize, ping, tools/list and forwards Studio and media tools with metadata call ids', async () => {
    const f = await setup();
    f.send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } });
    expect((await f.next(1)).result).toMatchObject({ protocolVersion: '2024-11-05', serverInfo: { name: 'creator-studio' } });
    f.send({ jsonrpc: '2.0', method: 'notifications/initialized' });
    f.send({ jsonrpc: '2.0', id: 2, method: 'ping' });
    expect((await f.next(2)).result).toEqual({});
    f.send({ jsonrpc: '2.0', method: 'ping' });
    await settle(); expect(f.messages()).toHaveLength(2);
    f.send({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
    const tools = (await f.next(3)).result.tools;
    expect(tools.map((tool: any) => tool.name)).toEqual(['creator_studio_brief_save', 'creator_studio_execution_complete', 'creator_studio_image_generate', 'creator_studio_audio_generate', 'creator_studio_video_generate', 'creator_studio_3d_generate']);
    expect(tools.find((tool: any) => tool.name === 'creator_studio_image_generate').inputSchema).toMatchObject({ type: 'object', properties: { request: { type: 'object' } }, required: ['request'], additionalProperties: false });
    expect(tools.find((tool: any) => tool.name === 'creator_studio_video_generate').inputSchema.properties.action.enum).toEqual(['create', 'wait', 'get']);
    f.send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'creator_studio_brief_save', arguments: { title: '任务', content: '正文' }, _meta: { callId: 'call-1' } } });
    expect((await f.next(4)).result).toMatchObject({ isError: false });
    expect(f.callbacks[0]).toMatchObject({ authorization: 'Bearer secret-token', body: { sessionId: 'creator-studio-s1', name: 'creator_studio_brief_save', args: { title: '任务', content: '正文' }, callId: 'call-1' } });
    expect((await f.next(4)).result.content[0].text).toContain('任务书《T》已保存');
    f.send({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'creator_studio_execution_complete', arguments: {}, _meta: { 'claudecode/toolUseId': 'call-2' } } });
    expect((await f.next(5)).result.content[0].text).toContain('标记为完成');
    expect(f.callbacks[1].body).toMatchObject({ name: 'creator_studio_execution_complete', args: {}, callId: 'call-2' });
    f.send({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'creator_studio_other', _meta: { progressToken: 'call-3' } } });
    expect((await f.next(6)).result.content[0].text).toBe(JSON.stringify({ title: 'T', deliverableCount: 2 }));
    expect(f.callbacks[2].body).toMatchObject({ name: 'creator_studio_other', args: {}, callId: 'call-3' });
    f.setResponse(200, { ok: true, result: { kind: 'image', files: ['/tmp/a.png'], message: '已生成' } });
    f.send({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'creator_studio_image_generate', arguments: { request: { prompt: '白杯' } }, _meta: { callId: 'call-4' } } });
    expect((await f.next(7)).result).toMatchObject({ isError: false });
    expect(f.callbacks[3].body).toMatchObject({ name: 'creator_studio_image_generate', args: { request: { prompt: '白杯' } }, callId: 'call-4' });
    expect(JSON.parse((await f.next(7)).result.content[0].text)).toEqual({ kind: 'image', files: ['/tmp/a.png'], message: '已生成' });
    f.send({ jsonrpc: '2.0', id: 8, method: 'tools/call', params: {} });
    await f.next(8);
    expect(f.callbacks[4].body).toMatchObject({ name: '', args: {}, callId: expect.any(String) });
  });
  it('reports tool errors, HTTP failures, non-Error throws and unknown methods', async () => {
    const f = await setup();
    f.send({ jsonrpc: '2.0', id: 1, method: 'initialize' });
    expect((await f.next(1)).result.protocolVersion).toBe('2025-11-25');
    f.setResponse(200, { ok: false, error: { message: '工具失败' } });
    f.send({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'creator_studio_brief_save' } });
    expect((await f.next(2)).result).toMatchObject({ isError: true, content: [{ text: '工具失败' }] });
    f.setResponse(500, null, 'oops');
    f.send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'creator_studio_brief_save' } });
    expect((await f.next(3)).result.content[0].text).toBe('雕龙阁工具调用失败（HTTP 500）');
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => { throw 'raw failure'; }) as any;
    try {
      f.send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'creator_studio_brief_save' } });
      expect((await f.next(4)).result).toMatchObject({ isError: true, content: [{ text: 'raw failure' }] });
    } finally { globalThis.fetch = originalFetch; }
    f.send({ jsonrpc: '2.0', id: 5, method: 'unknown/method' });
    expect((await f.next(5)).error).toEqual({ code: -32601, message: 'Method not found: unknown/method' });
    f.send({ jsonrpc: '2.0', method: 'unknown/notification' });
    f.send({ jsonrpc: '2.0', id: 6 });
    f.send('{ not json');
    f.send({});
    await settle();
    expect(f.messages()).toHaveLength(6);
    expect(f.messages()[5].error).toEqual({ code: -32601, message: 'Method not found: ' });
    f.send({ jsonrpc: '2.0', id: 7, method: 'tools/list' });
    expect((await f.next(7)).result.tools).toHaveLength(6);
  });
});