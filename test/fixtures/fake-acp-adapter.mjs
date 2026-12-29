import { appendFileSync } from 'node:fs';
let buffer = '';
function logProbeResponse(message) {
  if (process.env.FAKE_ACP_PROBE_LOG && [9101, 9102, 9103].includes(message.id)) appendFileSync(process.env.FAKE_ACP_PROBE_LOG, JSON.stringify(message) + '\n');
}
if (process.env.FAKE_ACP_EXIT_EARLY) { process.stderr.write('boot failure'); process.exit(1); }
if (process.env.FAKE_ACP_STDERR) process.stderr.write(process.env.FAKE_ACP_STDERR);
let sessionId = 'fake-acp-session';
let pendingPermission = null;
let promptCount = 0;
let config = { model: 'm1', effort: 'low', mode: 'acceptEdits' };
const options = () => [
  { configId: 'model', name: 'Model', category: 'model', type: 'select', currentValue: config.model, options: [{ value: 'm1', name: 'Model 1' }, { value: 'm2', name: 'Model 2' }] },
  { configId: 'effort', name: 'Effort', category: 'thought_level', type: 'select', currentValue: config.effort, options: [{ value: 'low', name: 'Low' }, { value: 'high', name: 'High' }] },
  { configId: 'mode', name: 'Mode', category: 'mode', type: 'select', currentValue: config.mode, options: [{ value: 'acceptEdits', name: 'Accept edits' }, { value: 'default', name: 'Manual' }] },
];
function send(value) { process.stdout.write(JSON.stringify(value) + '\n'); }
function notify(method, params) { send({ jsonrpc: '2.0', method, params }); }
function respond(id, result) { send({ jsonrpc: '2.0', id, result }); }
function update(value) { notify('session/update', { sessionId, update: value }); }
function finishTurn() {
  update({ sessionUpdate: 'agent_message_chunk', messageId: 'msg-' + promptCount, content: { type: 'text', text: 'hello ' } });
  update({ sessionUpdate: 'agent_message_chunk', messageId: 'msg-' + promptCount, content: { type: 'text', text: 'world' } });
  update({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'end_turn' });
}
function handle(message) {
  logProbeResponse(message);
  if (message.id === 9001 && message.error) { process.stderr.write('unsupported:' + message.error.message); return; }
  if (message.method === undefined && pendingPermission && message.id === pendingPermission.id) {
    const permission = pendingPermission; pendingPermission = null; permission.resolve(message);
    update({ sessionUpdate: 'state_update', state: 'running' });
    setTimeout(finishTurn, 5);
    return;
  }
  const { id, method, params } = message;
  if (method === 'initialize') {
    const version = process.env.FAKE_ACP_PROTOCOL === '1' ? 1 : 2;
    respond(id, { ...(process.env.FAKE_ACP_NO_PROTOCOL ? {} : { protocolVersion: version }), info: { name: 'fake-acp', version: '1.0.0' }, ...(process.env.FAKE_ACP_NO_CAPABILITIES ? {} : { capabilities: { session: { prompt: { image: {} }, mcp: { stdio: {} }, systemPrompt: {}, options: {} } } }) });
    if (process.env.FAKE_ACP_UNSUPPORTED_REQUEST) send({ jsonrpc: '2.0', id: 9001, method: 'session/unknown_request', params: {} });
    if (process.env.FAKE_ACP_PROBE_REQUESTS) {
      send({ jsonrpc: '2.0', id: 9101, method: 'session/request_permission', params: { sessionId, title: 'Probe?', subject: { type: 'tool_call', toolCall: { toolCallId: 'probe-call', title: 'Probe', kind: 'execute' } }, options: [{ optionId: 'cancel', name: 'Cancel', kind: 'reject_once' }] } });
      send({ jsonrpc: '2.0', id: 9102, method: 'elicitation/create', params: { sessionId, mode: 'form', message: 'Need input', requestedSchema: { type: 'object', properties: {} } } });
      send({ jsonrpc: '2.0', id: 9103, method: 'session/unknown_probe', params: {} });
    }
    return;
  }
  if (method === 'session/new') {
    sessionId = 'fake-acp-session';
    if (process.env.FAKE_ACP_NO_SESSION) { respond(id, { configOptions: options() }); return; }
    respond(id, { sessionId, ...(process.env.FAKE_ACP_NO_CONFIG ? {} : { configOptions: options() }) });
    return;
  }
  if (method === 'session/resume') {
    sessionId = process.env.FAKE_ACP_RESUME_MISMATCH ? 'other-session' : String(params?.sessionId || sessionId);
    update({ sessionUpdate: 'state_update', state: 'idle' });
    respond(id, { ...(process.env.FAKE_ACP_RESUME_MISMATCH ? { sessionId: 'other-session' } : {}), configOptions: options() });
    return;
  }
  if (method === 'session/set_config_option') {
    if (params.configId === 'model') config.model = String(params.value);
    if (params.configId === 'effort') config.effort = String(params.value);
    if (params.configId === 'mode') config.mode = String(params.value);
    respond(id, { configOptions: options() });
    return;
  }
  if (method === 'session/set_title') { respond(id, { title: String(params?.title || '') }); return; }
  if (method === '_session/steering') { respond(id, { accepted: true }); return; }
  if (method === 'session/prompt') {
    promptCount += 1;
    const text = (params.prompt || []).map(block => block.text || '').join('');
    if (process.env.FAKE_ACP_EXIT_ON_PROMPT) { process.exit(1); }
    if (process.env.FAKE_ACP_NO_MESSAGE_ID) { respond(id, {}); return; }
    respond(id, { messageId: 'msg-' + promptCount });
    update({ sessionUpdate: 'state_update', state: 'running' });
    if (text.includes('permission')) {
      pendingPermission = { id: 1000 + promptCount, resolve: () => {} };
      send({ jsonrpc: '2.0', id: pendingPermission.id, method: 'session/request_permission', params: { sessionId, title: 'Run tool?', description: 'Allow fake tool?', subject: { type: 'tool_call', toolCall: { toolCallId: 'call-1', title: 'Fake tool', kind: 'execute' } }, options: [{ optionId: 'allow-once', name: 'Yes', kind: 'allow_once' }, { optionId: 'reject', name: 'No', kind: 'reject_once' }] } });
    } else if (text.includes('cancel')) {
      // Wait for session/cancel.
    } else {
      setTimeout(finishTurn, 5);
    }
    return;
  }
  if (method === 'session/cancel') {
    update({ sessionUpdate: 'state_update', state: 'idle', stopReason: 'cancelled' });
    return;
  }
  if (method === 'session/close') { respond(id, {}); setTimeout(() => process.exit(0), 20); return; }
  if (method === 'elicitation/create') { respond(id, { action: 'decline' }); return; }
  if (id !== undefined) send({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } });
}
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { buffer += chunk; let index; while ((index = buffer.indexOf('\n')) >= 0) { const line = buffer.slice(0, index); buffer = buffer.slice(index + 1); if (!line.trim()) continue; try { handle(JSON.parse(line)); } catch { /* ignore malformed */ } } });