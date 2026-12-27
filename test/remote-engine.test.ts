import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm, mkdir, writeFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { StudioEngine, briefDigest, type StudioRuntimeHooks } from '../src/host/studio';
import { deterministicAgentSessions, deterministicAttachments } from './deterministic-model';
import { createBriefSaveTool, toolOperationMetadata } from '../src/host/brief-tool';
import { createExecutionCompleteTool } from '../src/host/execution-tool';
import { createSkillSaveTool } from '../src/host/skill-tool';

const fixtures: Array<{engine: StudioEngine; dir: string}> = [];
afterEach(async () => {
  for (const f of fixtures.splice(0)) { f.engine.close(); await rm(f.dir, { recursive: true, force: true }); }
});
async function fixture(runtime: StudioRuntimeHooks = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), 'studio-remote-engine-'));
  const sessions = deterministicAgentSessions();
  const engine = new StudioEngine({ rootDir: dir, runtime, agentSessions: sessions, attachments: deterministicAttachments() });
  const f = { engine, dir, sessions }; fixtures.push(f); await engine.init(); return f;
}
async function act(engine: StudioEngine, type: string, payload: Record<string, unknown> = {}): Promise<any> {
  return (await engine.dispatch({ type, payload })).result;
}
async function start(engine: StudioEngine, conversationId?: string) {
  const botId = (await engine.snapshot()).roles[0].id;
  return act(engine, 'conversation.chat', { text: '创作需求', botId, ...(conversationId ? { conversationId } : {}) });
}
async function brief(engine: StudioEngine, sessionId: string) {
  return act(engine, 'brief.submit', { sessionId, title: '任务书', content: '正文' });
}
async function execute(engine: StudioEngine, creationId: string, extra = {}) {
  return act(engine, 'creation.execute', { creationId, title: '任务书', content: '正文', ...extra });
}

describe('remote engine transaction and lifecycle boundary', () => {
  it('creates the explicit remote target without reusing placeholders or existing IDs', async () => {
    const f = await fixture({allowExplicitConversationIds:true}); const placeholder = await act(f.engine, 'conversation.create');
    const created = await act(f.engine, 'conversation.create', {conversationId:'remote-target',reusePlaceholder:false});
    expect(created).toEqual({conversationId:'remote-target',created:true});
    expect((await f.engine.snapshot()).conversations.map(c=>c.id)).toContain(placeholder.conversationId);
    await expect(act(f.engine, 'conversation.create', {conversationId:'remote-target'})).rejects.toMatchObject({code:'CONFLICT'});
    for (const conversationId of ['../escape','','x'.repeat(161),42]) await expect(act(f.engine, 'conversation.create', {conversationId})).rejects.toMatchObject({code:'VALIDATION_ERROR'});
    const local = await fixture(); const fallback = await act(local.engine, 'conversation.create', {conversationId:'untrusted-target'}); expect(fallback.conversationId).not.toBe('untrusted-target');
  });
  it('allows opted-in preset selection only before the explicit target starts', async () => {
    const f = await fixture({allowPresetSelection:true}); const created = await act(f.engine, 'conversation.create'); const conversationId = created.conversationId;
    expect(await act(f.engine, 'conversation.preset.set', {conversationId,agentPreset:' custom-preset '})).toEqual({conversationId,agentPreset:'custom-preset'});
    expect(await act(f.engine, 'conversation.preset.set', {conversationId,agentPreset:null})).toEqual({conversationId,agentPreset:null});
    for (const agentPreset of [undefined,42,'',' ','x'.repeat(161)]) await expect(act(f.engine, 'conversation.preset.set', {conversationId,agentPreset})).rejects.toMatchObject({code:'VALIDATION_ERROR'});
    await expect(act(f.engine, 'conversation.preset.set', {conversationId:'missing',agentPreset:'a'})).rejects.toMatchObject({code:'NOT_FOUND'});
    await act(f.engine, 'conversation.preset.set', {conversationId,agentPreset:'custom-preset'}); await start(f.engine, conversationId);
    expect(f.sessions.conversationLaunches[0].agentPreset).toBe('custom-preset');
    await expect(act(f.engine, 'conversation.preset.set', {conversationId,agentPreset:null})).rejects.toMatchObject({code:'INVALID_STATE'});
    const other = await act(f.engine, 'conversation.create'); await act(f.engine, 'conversation.archive', {conversationId:other.conversationId});
    await expect(act(f.engine, 'conversation.preset.set', {conversationId:other.conversationId,agentPreset:'a'})).rejects.toMatchObject({code:'INVALID_STATE'});
    const local = await fixture(); await expect(act(local.engine, 'conversation.preset.set', {agentPreset:'a'})).rejects.toMatchObject({code:'UNKNOWN_ACTION'});
  });
  it('replays only validated durable receipts without reapplying business or commit effects', async () => {
    let replay = false; const check = vi.fn(); const commit = vi.fn();
    const f = await fixture({assertAction:check,commit,replay:() => replay ? {result:{saved:true}} : undefined});
    await act(f.engine, 'conversation.create'); replay = true; const before = await f.engine.snapshot();
    const response = await f.engine.dispatch({type:'conversation.create'});
    expect(response.result).toEqual({saved:true}); expect(response.snapshot).toEqual(before);
    expect(commit).toHaveBeenCalledOnce(); expect(check).toHaveBeenCalledTimes(3);
  });
  it('supports explicit fresh conversations while keeping legacy placeholder reuse', async () => {
    const f = await fixture(); const first = await act(f.engine, 'conversation.create');
    const reused = await act(f.engine, 'conversation.create'); expect(reused.conversationId).toBe(first.conversationId);
    const fresh = await act(f.engine, 'conversation.create', {reusePlaceholder:false}); expect(fresh.conversationId).not.toBe(first.conversationId);
  });
  it('exposes the current v5 database and atomically commits business and control rows', async () => {
    const runtimeCommit = vi.fn((db, next, result, type) => {
      expect(db.inTransaction).toBe(true); expect(next.conversations[0].id).toBe(result.conversationId); expect(type).toBe('conversation.create');
      db.prepare('INSERT INTO control VALUES (?)').run('runtime');
    });
    const f = await fixture({ commit: runtimeCommit }); const db = await f.engine.controlDatabase();
    expect(db.pragma('user_version', { simple: true })).toBe(5); db.exec('CREATE TABLE control (id TEXT)');
    const response = await f.engine.dispatch({ type: 'conversation.create' }, { commit(sqlite, next, result: any) {
      expect(sqlite).toBe(db); expect(sqlite.inTransaction).toBe(true);
      expect(next.conversations[0].id).toBe(result.conversationId); sqlite.prepare('INSERT INTO control VALUES (?)').run('operation');
    } });
    expect(runtimeCommit).toHaveBeenCalledOnce(); expect(db.prepare('SELECT id FROM control').all()).toEqual([{id:'runtime'}, {id:'operation'}]);
    expect(db.prepare('SELECT id FROM conversations').get()).toEqual({id:(response.result as any).conversationId});
    f.engine.close(); await expect(f.engine.controlDatabase()).rejects.toMatchObject({code:'INVALID_STATE'});
  });

  it('rolls back control and business rows and keeps memory unchanged on commit failure', async () => {
    const f = await fixture(); const db = await f.engine.controlDatabase(); db.exec('CREATE TABLE control (id TEXT)');
    const before = await f.engine.snapshot();
    await expect(f.engine.dispatch({type:'conversation.create'}, {commit(sqlite) { sqlite.exec("INSERT INTO control VALUES ('rolled-back')"); throw new Error('CAS rejected'); }})).rejects.toThrow('CAS rejected');
    expect(await f.engine.snapshot()).toEqual(before); expect(db.prepare('SELECT * FROM control').all()).toEqual([]);
    expect(db.prepare('SELECT * FROM conversations').all()).toEqual([]);
  });

  it('rechecks the runtime fence inside the transaction and never commits stale state', async () => {
    let checks = 0; const f = await fixture({ assertAction(_data, type) {
      if (type === 'conversation.create' && ++checks === 2) throw new Error('fenced');
    } });
    await expect(act(f.engine, 'conversation.create')).rejects.toThrow('fenced');
    expect(checks).toBe(2); expect((await f.engine.snapshot()).conversations).toEqual([]);
  });

  it('fails at the entrance before invoking native or file effects', async () => {
    const f = await fixture({ assertAction() { throw new Error('abandon requested'); } });
    await expect(start(f.engine)).rejects.toThrow('abandon requested'); expect(f.sessions.conversationLaunches).toEqual([]);
  });

  it('targets explicit conversations without changing the active pointer and isolates attachment trays', async () => {
    const f = await fixture(); const first = await act(f.engine, 'conversation.create');
    await act(f.engine, 'conversation.rename', {conversationId:first.conversationId, title:'first'});
    await start(f.engine, first.conversationId);
    const second = await act(f.engine, 'conversation.create');
    const attachment = await act(f.engine, 'attachment.add', {conversationId:first.conversationId,name:'file.txt',data:Buffer.from('data').toString('base64')});
    expect((await f.engine.snapshot()).pendingAttachments).toEqual([]);
    expect((await f.engine.snapshot(first.conversationId)).pendingAttachments).toHaveLength(1);
    expect((await f.engine.snapshot()).activeConversationId).toBe(second.conversationId);
    await expect(f.engine.snapshot('missing')).rejects.toMatchObject({code:'NOT_FOUND'});
    const sent = await act(f.engine, 'conversation.chat', {conversationId:first.conversationId,text:'continue',attachmentIds:[]}); expect(sent.conversationId).toBe(first.conversationId);
    expect((await f.engine.snapshot()).activeConversationId).toBe(second.conversationId);
    await expect(act(f.engine, 'attachment.remove', {conversationId:second.conversationId, attachmentId:attachment.attachmentId})).rejects.toMatchObject({code:'NOT_FOUND'});
    await act(f.engine, 'attachment.remove', {conversationId:first.conversationId, attachmentId:attachment.attachmentId});
    await act(f.engine, 'attachment.add', {conversationId:first.conversationId,data:Buffer.from('a').toString('base64')});
    await act(f.engine, 'attachment.add', {conversationId:second.conversationId,data:Buffer.from('b').toString('base64')});
    await act(f.engine, 'attachment.clear', {conversationId:first.conversationId});
    expect((await f.engine.snapshot()).pendingAttachments).toHaveLength(1);
    for (const type of ['conversation.chat','attachment.add','attachment.clear','attachment.remove']) {
      const payload = {conversationId:'missing',text:'a',data:Buffer.from('a').toString('base64'),attachmentId:'missing'};
      await expect(act(f.engine,type,payload)).rejects.toMatchObject({code:'NOT_FOUND'});
    }
    await act(f.engine, 'conversation.archive', {conversationId:first.conversationId});
    await expect(start(f.engine,first.conversationId)).rejects.toMatchObject({code:'INVALID_STATE'});
  });

  it('requires an existing brief and the current saved brief digest before execution', async () => {
    const f = await fixture(); const sent = await start(f.engine);
    await expect(execute(f.engine,sent.creationId)).rejects.toMatchObject({code:'INVALID_STATE'});
    await brief(f.engine,sent.sessionId); const saved = (await f.engine.snapshot()).creations[0].brief!;
    await expect(execute(f.engine,sent.creationId,{expectedBriefDigest:'stale'})).rejects.toMatchObject({code:'CONFLICT'});
    expect(f.sessions.followups).toEqual([]);
    await execute(f.engine,sent.creationId,{expectedBriefDigest:briefDigest(saved)}); expect(f.sessions.followups).toHaveLength(1);
  });

  it('uses runtime file hooks and returns committed result when the post-commit view fails', async () => {
    let fail = false; const writer = vi.fn(async () => '/remote/immutable/brief.md'); const manifest = vi.fn(async () => {});
    const f = await fixture({writeBriefFile:writer,writeArtifactManifest:manifest,collectArtifacts:async () => {if (fail) throw new Error('index unreadable'); return [];}});
    const sent = await start(f.engine); await brief(f.engine,sent.sessionId); await execute(f.engine,sent.creationId);
    await act(f.engine, 'attachment.add', {conversationId:sent.conversationId,data:Buffer.from('a').toString('base64')});
    const other = await act(f.engine, 'conversation.create', {reusePlaceholder:false});
    await act(f.engine, 'attachment.add', {conversationId:other.conversationId,data:Buffer.from('b').toString('base64')});
    fail = true; const response = await f.engine.dispatch({type:'execution.complete',payload:{sessionId:sent.sessionId,deliverables:['result.txt']}});
    expect(response.viewUnavailable).toBe(true); expect(response.result).toMatchObject({creationId:sent.creationId,deliverableCount:1});
    expect(response.snapshot.creations[0].completedAt).toBeTruthy(); expect(manifest).toHaveBeenCalledOnce(); expect(writer).toHaveBeenCalledTimes(2);
    expect(response.snapshot.pendingAttachments).toHaveLength(1); expect(response.snapshot.pendingAttachments[0].conversationId).toBe(other.conversationId);
    expect((await f.engine.controlDatabase()).prepare('SELECT completed_at FROM creations').get()).toEqual({completed_at:response.snapshot.creations[0].completedAt});
    fail = false; expect((await f.engine.snapshot()).creations[0].completedAt).toBeTruthy();
  });

  it('does not publish completion when staged manifest or runtime commit fails', async () => {
    let stageFail = true; let commitFail = false;
    const f = await fixture({writeArtifactManifest:async () => {if(stageFail) throw new Error('disk full');},commit(_db,_next,_result,type) {if(commitFail && type==='execution.complete') throw new Error('pointer CAS');}});
    const sent = await start(f.engine); await brief(f.engine,sent.sessionId); await execute(f.engine,sent.creationId);
    await expect(act(f.engine,'execution.complete',{sessionId:sent.sessionId,deliverables:['result.txt']})).rejects.toThrow('disk full');
    expect((await f.engine.snapshot()).creations[0].completedAt).toBeUndefined();
    stageFail = false; commitFail = true; await expect(act(f.engine,'execution.complete',{sessionId:sent.sessionId,deliverables:[]})).rejects.toThrow('pointer CAS');
    expect((await f.engine.snapshot()).creations[0].completedAt).toBeUndefined();
  });

  it('never turns abandoned work into completed work and allows archival only at true abandonment', async () => {
    let abandoned = false; const f = await fixture({isAbandoned:() => abandoned});
    const sent = await start(f.engine); await brief(f.engine,sent.sessionId);
    await expect(act(f.engine,'conversation.archive',{conversationId:sent.conversationId})).rejects.toMatchObject({code:'INVALID_STATE'});
    abandoned = true;
    for (const [type,payload] of [['brief.submit',{sessionId:sent.sessionId,title:'t',content:'c'}],['creation.execute',{creationId:sent.creationId,title:'t',content:'c'}],['conversation.chat',{conversationId:sent.conversationId,text:'again'}]] as const) {
      await expect(act(f.engine,type,payload)).rejects.toMatchObject({code:'INVALID_STATE'});
    }
    await act(f.engine,'conversation.archive',{conversationId:sent.conversationId});
    expect((await f.engine.snapshot()).creations[0].completedAt).toBeUndefined();
  });

  it('invalidates old artifact URLs after archive, deletion, or abandonment and gates unfinished tasks', async () => {
    let abandoned = false; const info = vi.fn(async () => ({artifact:{path:'result.txt'},absolutePath:'/remote/result.txt'} as any));
    const f = await fixture({isAbandoned:() => abandoned,artifactFileInfo:info}); const sent = await start(f.engine);
    await expect(f.engine.artifactFileInfo(sent.creationId,'result.txt')).rejects.toMatchObject({code:'INVALID_STATE'}); expect(info).not.toHaveBeenCalled();
    await brief(f.engine,sent.sessionId); await execute(f.engine,sent.creationId);
    await expect(f.engine.artifactFileInfo(sent.creationId,'result.txt')).rejects.toMatchObject({code:'INVALID_STATE'});
    await act(f.engine,'execution.complete',{sessionId:sent.sessionId});
    expect((await f.engine.artifactFileInfo(sent.creationId,'result.txt')).absolutePath).toBe('/remote/result.txt');
    abandoned = true; await expect(f.engine.artifactFileInfo(sent.creationId,'result.txt')).rejects.toMatchObject({code:'INVALID_STATE'});
    await expect(act(f.engine,'execution.complete',{sessionId:sent.sessionId})).rejects.toMatchObject({code:'INVALID_STATE'});
    expect((await f.engine.snapshot()).artifacts).toBeUndefined(); abandoned = false;
    await act(f.engine,'conversation.archive',{conversationId:sent.conversationId});
    await expect(f.engine.artifactFileInfo(sent.creationId,'result.txt')).rejects.toMatchObject({code:'INVALID_STATE'});
    await act(f.engine,'conversation.delete',{conversationId:sent.conversationId}); await expect(f.engine.artifactFileInfo(sent.creationId,'result.txt')).rejects.toMatchObject({code:'NOT_FOUND'});
  });

  it('preserves local artifact validation for real files and rejects archived old URLs', async () => {
    const f = await fixture(); const sent = await start(f.engine); await brief(f.engine,sent.sessionId); await execute(f.engine,sent.creationId);
    const dir = path.join(f.dir,'sessions',sent.sessionId); await mkdir(dir,{recursive:true}); await writeFile(path.join(dir,'result.txt'),'result');
    await act(f.engine,'execution.complete',{sessionId:sent.sessionId,deliverables:['result.txt']});
    expect((await f.engine.artifactFileInfo(sent.creationId,'result.txt')).absolutePath).toBe(await realpath(path.join(dir,'result.txt')));
    await act(f.engine,'conversation.archive',{conversationId:sent.conversationId}); await expect(f.engine.artifactFileInfo(sent.creationId,'result.txt')).rejects.toMatchObject({code:'INVALID_STATE'});
  });
});

describe('public DSH tool execution identity', () => {
  it('renders completion counts when older receipts omit them', () => {
    const tool = createExecutionCompleteTool({dispatch:async () => ({snapshot:{} as any})});
    for (const alreadyCompleted of [true,false]) expect(tool.output.render({}, {alreadyCompleted,title:'t',completedAt:'now'})[0].text).toContain('0 个');
  });
  it('does not invent operation IDs without a stable call ID', () => {
    expect(toolOperationMetadata({},'session','tool')).toEqual({}); expect(toolOperationMetadata({callId:' '},'session','tool')).toEqual({});
  });
  it.each([createBriefSaveTool,createExecutionCompleteTool,createSkillSaveTool])('adds trusted metadata without changing the model schema', async factory => {
    const dispatch = vi.fn(async (_action: any) => ({snapshot:{} as any,result:{ok:true}})); const tool = factory({dispatch});
    const exec = {callId:'stable-call',rootCallId:'root-call',agent:{session:{id:'session'}}};
    await tool.execute({title:'title',content:'body',files:[],_tool:{operationId:'forged'}},exec);
    const payload = dispatch.mock.calls[0]![0].payload;
    expect(payload._tool).toEqual({callId:'stable-call',rootCallId:'root-call',operationId:JSON.stringify(['session',tool.name,'stable-call'])});
    expect(tool.parameters.properties._tool).toBeUndefined();
    const first = payload._tool; await tool.execute({title:'title',content:'body',files:[]},exec); expect(dispatch.mock.calls[1]![0].payload._tool).toEqual(first);
  });
  it('does not trust model metadata in legacy calls without a public call ID', async () => {
    for (const factory of [createBriefSaveTool,createExecutionCompleteTool,createSkillSaveTool]) {
      const dispatch = vi.fn(async (_action: any) => ({snapshot:{} as any,result:{}})); const tool = factory({dispatch});
      await tool.execute({title:'t',content:'c',files:[],_tool:{operationId:'forged'}},{agent:{session:{id:'session'}}});
      expect(dispatch.mock.calls[0]![0].payload._tool).toBeUndefined();
    }
    expect(toolOperationMetadata({callId:'c'},'s','t')).toEqual({_tool:{callId:'c',operationId:JSON.stringify(['s','t','c'])}});
  });
});
