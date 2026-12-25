import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createDshAgentSessionBridge } from '../src/host/agent-session';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

async function root() {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-main-bridge-'));
  dirs.push(dir);
  return dir;
}

function makeAgent(id: string, options: {
  events?: any[]; noHeader?: boolean; noSeq?: boolean; readError?: Error; idleError?: Error;
  whenIdle?: Promise<void>; followupError?: Error; steerError?: Error; selectError?: Error; noModel?: boolean; noFollowup?: boolean;
  noSteer?: boolean; noRead?: boolean; idOnly?: boolean;
} = {}) {
  const followups: any[] = [];
  const steers: any[] = [];
  const selections: any[] = [];
  const agent: any = {
    id,
    session: {
      ...(options.noHeader ? {} : { header: { id, agentPreset: 'main-preset' } }),
      ...(options.noSeq ? {} : { seq: 100 }),
      ...(options.noRead ? {} : {
        readEvents: vi.fn(async (fromSeq: number) => {
          if (options.readError) throw options.readError;
          return (options.events ?? []).filter(event => event.seq === undefined || event.seq >= fromSeq);
        }),
      }),
    },
    whenIdle: vi.fn(() => options.whenIdle ?? (options.idleError ? Promise.reject(options.idleError) : Promise.resolve())),
    ...(options.noFollowup ? {} : {
      followup: vi.fn((message: any) => { if (options.followupError) throw options.followupError; followups.push(message); }),
    }),
    ...(options.noSteer ? {} : {
      steer: vi.fn((message: any) => { if (options.steerError) throw options.steerError; steers.push(message); }),
    }),
    ...(options.noModel ? {} : {
      model: { select: vi.fn((route: any) => { if (options.selectError) throw options.selectError; selections.push(route); }) },
    }),
  };
  return { agent, followups, steers, selections };
}

function services(options: {
  createAgent?: any; getAgent?: any; resumeAgent?: any; noResume?: boolean; resumeError?: Error;
  noCreate?: boolean; mountError?: Error; noSystemPrompt?: boolean; defaultError?: Error; noDefault?: boolean;
} = {}) {
  const sections: any[] = [];
  const create = vi.fn(async (input: any) => {
    if (options.noCreate) return options.createAgent(input);
    await input.setup({
      get: (name: string) => name === 'systemPrompt' && !options.noSystemPrompt ? { section: (section: any) => sections.push(section) } : undefined,
    });
    return options.createAgent ?? makeAgent('creator-studio-main-1');
  });
  const resume = options.noResume ? undefined : vi.fn(async (input: any) => {
    if (options.resumeError) throw options.resumeError;
    await input.setup({
      get: (name: string) => name === 'systemPrompt' && !options.noSystemPrompt ? { section: (section: any) => sections.push(section) } : undefined,
    });
    return options.resumeAgent ?? makeAgent('creator-studio-main-resumed');
  });
  return {
    sections,
    create,
    resume,
    services: {
      agents: {
        ...(options.noCreate ? {} : { create }),
        ...(options.getAgent !== undefined ? { get: vi.fn(() => options.getAgent) } : {}),
        ...(resume ? { resume } : {}),
      },
      agentPresets: { resolve: vi.fn(async (id: any) => ({ id: id ?? 'main-preset' })), mount: vi.fn(async () => { if (options.mountError) throw options.mountError; }) },
      sessionTitle: { rename: vi.fn(async () => undefined) },
      ...(options.noDefault ? {} : { agentDefaultModel: { currentSelection: options.defaultError ? () => { throw options.defaultError; } : () => ({ provider: 'default-provider', model: 'default-model' }) } }),
    },
  };
}

const text = { systemText: '主 Bot 系统提示', greeting: '你好，我是主 Bot。' };

describe('main session launch and resume', () => {
  it('creates a fresh persistent main session with its own route and greeting', async () => {
    const h = services();
    const onAgent = vi.fn();
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: await root(), onAgent })!;
    const result = await bridge.launchMain!({ ...text, provider: 'p', model: 'm', reasoningEffort: 'high' });
    expect(result).toEqual({ sessionId: 'creator-studio-main-1', agentPreset: 'main-preset', resumed: false });
    const input = h.create.mock.calls[0][0];
    expect(input.agentOptions).toEqual({ provider: 'p', model: 'm', reasoningEffort: 'high' });
    expect(input.meta.agentPreset).toBe('main-preset');
    expect(input.meta.cwd).toContain('/sessions/creator-studio-');
    expect(h.sections[0].text).toBe(text.systemText);
    const handle = await h.create.mock.results[0].value;
    expect(onAgent).toHaveBeenCalledWith(handle.agent);
    expect(handle.followups[0]).toMatchObject({ role: 'user', source: { kind: 'creator-studio' }, content: [{ type: 'text', text: text.greeting }] });

    const again = await bridge.launchMain!({ ...text, sessionId: 'creator-studio-main-1', provider: 'p2', model: 'm2' });
    expect(again).toEqual({ sessionId: 'creator-studio-main-1', agentPreset: 'main-preset', resumed: true });
    expect(handle.selections.at(-1)).toEqual({ provider: 'p2', model: 'm2' });
    await expect(bridge.launchMain!({ ...text, sessionId: 'creator-studio-main-1', provider: 'p2', model: 'm2', reasoningEffort: 'low' })).resolves.toMatchObject({ resumed: true });
    expect(handle.selections.at(-1)).toEqual({ provider: 'p2', model: 'm2', reasoningEffort: 'low' });
    await expect(bridge.launchMain!({ ...text, sessionId: 'creator-studio-main-1' })).resolves.toMatchObject({ resumed: true });
    expect(handle.selections).toHaveLength(2);
    expect(h.create).toHaveBeenCalledTimes(1);
  });

  it('uses agent id when the session has no header and supports a missing session title service', async () => {
    const agent = makeAgent('agent-only-id', { noHeader: true });
    const h = services({ createAgent: agent });
    delete (h.services as any).sessionTitle;
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: await root() })!;
    const result = await bridge.launchMain!(text);
    expect(result).toEqual({ sessionId: 'agent-only-id', agentPreset: 'main-preset', resumed: false });
    expect(agent.followups).toHaveLength(1);
  });

  it('attaches an agent returned by the shared agents map and ignores model-select errors', async () => {
    const existing = makeAgent('creator-studio-main-map', { selectError: new Error('old host') });
    const h = services({ getAgent: existing.agent });
    const onAgent = vi.fn();
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: await root(), onAgent })!;
    const result = await bridge.launchMain!({ ...text, sessionId: 'creator-studio-main-map', provider: 'p', model: 'm' });
    expect(result).toMatchObject({ sessionId: 'creator-studio-main-map', resumed: true });
    expect(existing.selections).toEqual([]);
    expect(h.resume).not.toHaveBeenCalled();
    expect(onAgent).toHaveBeenCalledWith(existing.agent);
    expect(await bridge.followup!('creator-studio-main-map', '继续')).toBe(true);
    expect(onAgent).toHaveBeenCalledTimes(2);
    expect(existing.followups.at(-1).content[0].text).toBe('继续');
    expect(existing.followups.at(-1).source.kind).toBe('creator-studio');
    expect(await bridge.steer!('creator-studio-main-map', '先核对年份')).toBe(true);
    expect(onAgent).toHaveBeenCalledTimes(3);
    expect(existing.steers.at(-1).content[0].text).toBe('先核对年份');
    expect(existing.steers.at(-1).source.kind).toBe('creator-studio');
  });

  it('resumes an inactive session, mounts its prompt and applies the stored route', async () => {
    const resumed = makeAgent('creator-studio-main-resumed');
    const h = services({ resumeAgent: resumed, getAgent: undefined });
    const onAgent = vi.fn();
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: await root(), onAgent })!;
    const result = await bridge.launchMain!({ ...text, sessionId: 'creator-studio-main-resumed', provider: 'p', model: 'm', reasoningEffort: 'high' });
    expect(result).toEqual({ sessionId: 'creator-studio-main-resumed', agentPreset: 'main-preset', resumed: true });
    expect(onAgent).toHaveBeenCalledWith(resumed.agent);
    expect(h.resume).toHaveBeenCalledWith(expect.objectContaining({ resumeSessionId: 'creator-studio-main-resumed', agentOptions: { provider: 'p', model: 'm', reasoningEffort: 'high' } }));
    expect(h.sections.at(-1)).toMatchObject({ name: 'creator-studio:main-context', order: 450, text: text.systemText });
    expect(resumed.selections[0]).toEqual({ provider: 'p', model: 'm', reasoningEffort: 'high' });
    expect(await bridge.selectModel!('creator-studio-main-resumed', { provider: 'p3', model: 'm3' })).toBe(true);
    expect(resumed.selections.at(-1)).toEqual({ provider: 'p3', model: 'm3' });
    expect(await bridge.selectModel!('creator-studio-main-resumed', { provider: 'p3', model: 'm3', reasoningEffort: 'low' })).toBe(true);
    expect(resumed.selections.at(-1)).toEqual({ provider: 'p3', model: 'm3', reasoningEffort: 'low' });
  });

  it('reports resume failures clearly', async () => {
    const noResume = services({ getAgent: undefined });
    delete (noResume.services.agents as any).resume;
    const b1 = createDshAgentSessionBridge(noResume.services, { rootDir: await root() })!;
    await expect(b1.launchMain!({ ...text, sessionId: 'gone' })).rejects.toMatchObject({ code: 'SESSION_RESUME_FAILED', message: expect.stringContaining('不支持恢复') });

    const failing = services({ resumeError: new Error('会话不存在') });
    const b2 = createDshAgentSessionBridge(failing.services, { rootDir: await root() })!;
    await expect(b2.launchMain!({ ...text, sessionId: 'gone' })).rejects.toMatchObject({ code: 'SESSION_RESUME_FAILED', message: expect.stringContaining('会话不存在') });

    const noPrompt = services({ noSystemPrompt: true });
    const b3 = createDshAgentSessionBridge(noPrompt.services, { rootDir: await root() })!;
    await expect(b3.launchMain!({ ...text, sessionId: 'gone' })).rejects.toMatchObject({ code: 'SESSION_RESUME_FAILED', message: expect.stringContaining('systemPrompt') });
  });
});

describe('main session follow-up, watching and model selection', () => {
  it('returns false for follow-up when the session is not live or throws', async () => {
    const h = services({ getAgent: makeAgent('m1', { followupError: new Error('closed') }).agent });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: await root() })!;
    expect(await bridge.followup!('m1', 'x')).toBe(false);
    const noFollowup = services({ getAgent: makeAgent('m2', { noFollowup: true }).agent });
    const b2 = createDshAgentSessionBridge(noFollowup.services, { rootDir: await root() })!;
    expect(await b2.followup!('m2', 'x')).toBe(false);
    const absent = services({ getAgent: undefined });
    const b3 = createDshAgentSessionBridge(absent.services, { rootDir: await root() })!;
    expect(await b3.followup!('m3', 'x')).toBe(false);
    expect(await b3.followup!('m3', 'x')).toBe(false);
    expect(await b3.selectModel!('missing', { provider: 'p', model: 'm' })).toBe(false);
  });

  it('returns false for steering when the session is not live, unsupported or throws', async () => {
    const h = services({ getAgent: makeAgent('m1', { steerError: new Error('closed') }).agent });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: await root() })!;
    expect(await bridge.steer!('m1', 'x')).toBe(false);
    const noSteer = services({ getAgent: makeAgent('m2', { noSteer: true }).agent });
    const b2 = createDshAgentSessionBridge(noSteer.services, { rootDir: await root() })!;
    expect(await b2.steer!('m2', 'x')).toBe(false);
    const absent = services({ getAgent: undefined });
    const b3 = createDshAgentSessionBridge(absent.services, { rootDir: await root() })!;
    expect(await b3.steer!('missing', 'x')).toBe(false);
  });

  it('selects models only for valid live agents and routes', async () => {
    const agent = makeAgent('m1');
    const h = services({ getAgent: agent.agent });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: await root() })!;
    expect(await bridge.selectModel!('m1', {})).toBe(false);
    expect(await bridge.selectModel!('m1', { provider: 'p' })).toBe(false);
    expect(await bridge.selectModel!('m1', { provider: 'p', model: 'm' })).toBe(true);
    expect(agent.selections[0]).toEqual({ provider: 'p', model: 'm' });
    const failing = services({ getAgent: makeAgent('m2', { selectError: new Error('no') }).agent });
    const b2 = createDshAgentSessionBridge(failing.services, { rootDir: await root() })!;
    const noModel = services({ getAgent: makeAgent('m3', { noModel: true }).agent });
    const b3 = createDshAgentSessionBridge(noModel.services, { rootDir: await root() })!;
    expect(await b3.selectModel!('m3', { provider: 'p', model: 'm' })).toBe(false);
    expect(await b3.followup!('m3', 'x')).toBe(true);
  });

  it('watches idle turns, reports the last assistant text and dispatches errors and aborts', async () => {
    const events = [
      { seq: 1, type: 'assistant/message', data: { message: { content: [{ type: 'reasoning', text: 'thinking' }, { type: 'text', text: '第一段' }] } } },
      { seq: 2, type: 'assistant/message', data: { message: { content: [{ type: 'text', text: '最终回复' }] } } },
      { seq: 3, type: 'turn/end', data: { reason: { kind: 'completed' } } },
    ];
    const h = services({ getAgent: makeAgent('main-watch', { events, noSeq: true }).agent });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: await root() })!;
    const listener = vi.fn();
    const off = bridge.watch!('main-watch', listener);
    await vi.waitFor(() => expect(listener).toHaveBeenCalledWith({ kind: 'idle', text: '最终回复' }));
    expect((h.services.agents as any).get('main-watch').session.readEvents.mock.calls[0][0]).toBe(0);
    off();

    const aborted = makeAgent('aborted', { events: [{ type: 'turn/end', data: { reason: { kind: 'interrupted' } } }] });
    const b2 = createDshAgentSessionBridge(services({ getAgent: aborted.agent }).services, { rootDir: await root() })!;
    const l2 = vi.fn();
    b2.watch!('aborted', l2);
    await vi.waitFor(() => expect(l2).toHaveBeenCalledWith({ kind: 'aborted' }));

    const failed = makeAgent('failed', { events: [{ type: 'turn/end', data: { reason: { kind: 'error', failure: { reason: 'quota' } } } }] });
    const b3 = createDshAgentSessionBridge(services({ getAgent: failed.agent }).services, { rootDir: await root() })!;
    const l3 = vi.fn();
    b3.watch!('failed', l3);
    await vi.waitFor(() => expect(l3).toHaveBeenCalledWith({ kind: 'error', message: 'quota' }));

    const err = makeAgent('err', { events: [{ type: 'turn/end', data: { reason: { kind: 'error', error: { message: '模型挂了' } } } }] });
    const b4 = createDshAgentSessionBridge(services({ getAgent: err.agent }).services, { rootDir: await root() })!;
    const l4 = vi.fn();
    b4.watch!('err', l4);
    await vi.waitFor(() => expect(l4).toHaveBeenCalledWith({ kind: 'error', message: '模型挂了' }));

    const unknown = makeAgent('unknown', { events: [{ type: 'turn/end', data: { reason: { kind: 'error' } } }] });
    const b5 = createDshAgentSessionBridge(services({ getAgent: unknown.agent }).services, { rootDir: await root() })!;
    const l5 = vi.fn();
    b5.watch!('unknown', l5);
    await vi.waitFor(() => expect(l5).toHaveBeenCalledWith({ kind: 'error', message: '未知错误' }));
  });

  it('keeps watching fail-open and respects unsubscription', async () => {
    const readError = makeAgent('read-error', { readError: new Error('no log') });
    const b1 = createDshAgentSessionBridge(services({ getAgent: readError.agent }).services, { rootDir: await root() })!;
    const l1 = vi.fn();
    b1.watch!('read-error', l1);
    await vi.waitFor(() => expect(l1).toHaveBeenCalledWith({ kind: 'idle', text: '' }));

    const idleError = makeAgent('idle-error', { idleError: new Error('idle failed') });
    const b2 = createDshAgentSessionBridge(services({ getAgent: idleError.agent }).services, { rootDir: await root() })!;
    const l2 = vi.fn();
    b2.watch!('idle-error', l2);
    await vi.waitFor(() => expect(l2).toHaveBeenCalledWith({ kind: 'error', message: 'idle failed' }));

    let resolveIdle!: () => void;
    const pending = makeAgent('pending', { whenIdle: new Promise<void>(resolve => { resolveIdle = resolve; }) });
    const b3 = createDshAgentSessionBridge(services({ getAgent: pending.agent }).services, { rootDir: await root() })!;
    const l3 = vi.fn();
    const off = b3.watch!('pending', l3);
    off();
    resolveIdle();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(l3).not.toHaveBeenCalled();

    const missing = services({ getAgent: undefined });
    const b4 = createDshAgentSessionBridge(missing.services, { rootDir: await root() })!;
    const l4 = vi.fn();
    const cancel = b4.watch!('missing', l4);
    cancel();
    expect(l4).not.toHaveBeenCalled();

    const noRead = makeAgent('no-read', { noRead: true, noSeq: true });
    const b5 = createDshAgentSessionBridge(services({ getAgent: noRead.agent }).services, { rootDir: await root() })!;
    const l5 = vi.fn();
    b5.watch!('no-read', l5);
    await vi.waitFor(() => expect(l5).toHaveBeenCalledWith({ kind: 'idle', text: '' }));
  });
});
