import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AgentSessionError, createDshAgentSessionBridge, type AgentSessionCall } from '../src/host/agent-session';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-session-'));
  dirs.push(dir);
  return dir;
}

function defaultEvents() {
  return [
    {
      type: 'assistant/message', seq: 8,
      data: { message: { content: [{ type: 'reasoning', text: '思考' }, { type: 'text', text: '第一段' }] }, usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 } },
    },
    {
      type: 'assistant/message', seq: 9,
      data: { message: { content: [{ type: 'text', text: '最终输出' }] }, usage: { inputTokens: 20, outputTokens: 10, totalTokens: 30 } },
    },
    { type: 'turn/end', seq: 10, data: { turn: 1, reason: { kind: 'completed' } } },
  ];
}

function harness(options: {
  events?: any[];
  resolveError?: Error;
  resolvedId?: string;
  mountError?: Error;
  createError?: Error;
  followupError?: Error;
  idleError?: Error;
  disposeError?: Error;
  noPrompt?: boolean;
  sessionId?: string;
  noSeq?: boolean;
  noHeader?: boolean;
  agentId?: string;
  noDispose?: boolean;
  resolvedUndefined?: boolean;
} = {}) {
  const sections: any[] = [];
  const followups: any[] = [];
  const created: any[] = [];
  let disposeCount = 0;
  let eventReadFrom: number | undefined;
  const events = options.events ?? defaultEvents();
  const resolve = vi.fn(async (id?: string) => {
    if (options.resolveError) throw options.resolveError;
    if (options.resolvedUndefined) return undefined;
    return { id: options.resolvedId ?? id ?? 'default-preset' };
  });
  const mount = vi.fn(async (_ctx: any, id: string) => {
    if (options.mountError) throw options.mountError;
    return { id };
  });
  const create = vi.fn(async (createOptions: any) => {
    if (options.createError) throw options.createError;
    const ctx = {
      get: (name: string) => name === 'systemPrompt'
        ? (options.noPrompt ? undefined : { section: (section: any) => { sections.push(section); } })
        : undefined,
    };
    await createOptions.setup(ctx);
    const session = {
      ...(options.noHeader ? {} : { header: { id: options.sessionId ?? createOptions.sessionId } }),
      ...(options.noSeq ? {} : { seq: 7 }),
      readEvents: vi.fn(async (fromSeq: number) => {
        eventReadFrom = fromSeq;
        return events.filter(event => event.seq >= fromSeq);
      }),
    };
    const handle = {
      agent: {
        session,
        ...(options.agentId !== undefined ? { id: options.agentId } : {}),
        followup: vi.fn((message: any) => { followups.push(message); if (options.followupError) throw options.followupError; }),
        whenIdle: vi.fn(async () => { if (options.idleError) throw options.idleError; }),
      },
      ...(options.noDispose ? {} : {
        dispose: vi.fn(async () => { disposeCount += 1; if (options.disposeError) throw options.disposeError; }),
      }),
    };
    created.push({ options: createOptions, handle });
    return handle;
  });
  return {
    services: { agents: { create }, agentPresets: { resolve, mount } },
    create, resolve, mount, sections, followups, created, eventReadFrom: () => eventReadFrom, disposeCount: () => disposeCount,
  };
}

const call = (overrides: Partial<AgentSessionCall> = {}): AgentSessionCall => ({
  task: 'research',
  agentPreset: 'researcher',
  provider: 'provider-a',
  model: 'model-a',
  system: '岗位职责与渠道上下文',
  user: '请完成研究。',
  maxTokens: 1200,
  ...overrides,
});

describe('DSH Agent Session bridge', () => {
  it('is unavailable without agents.create, agentPresets.resolve or agentPresets.mount', async () => {
    const dir = await tempDir();
    expect(createDshAgentSessionBridge({}, { rootDir: dir })).toBeNull();
    expect(createDshAgentSessionBridge({ agents: {} }, { rootDir: dir })).toBeNull();
    expect(createDshAgentSessionBridge({ agents: { create() {} }, agentPresets: {} }, { rootDir: dir })).toBeNull();
    expect(createDshAgentSessionBridge({ agents: { create() {} }, agentPresets: { resolve() {} } }, { rootDir: dir })).toBeNull();
  });

  it('creates a real session with the role preset, scoped prompt, follow-up and usage readback', async () => {
    const dir = await tempDir();
    const h = harness();
    const ticks = [100, 142];
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir, now: () => ticks.shift()! })!;
    const result = await bridge.run(call());

    expect(h.resolve).toHaveBeenCalledWith('researcher');
    expect(h.mount).toHaveBeenCalledWith(expect.anything(), 'researcher');
    expect(h.sections).toEqual([{ name: 'creator-studio:session-context', order: 450, text: '岗位职责与渠道上下文' }]);
    const creation = h.created[0].options;
    expect(creation.sessionId).toMatch(/^creator-studio-/);
    expect(creation.meta).toEqual({ cwd: path.join(dir, 'sessions', creation.sessionId), agentPreset: 'researcher' });
    expect(creation.agentOptions).toEqual({ provider: 'provider-a', model: 'model-a', maxTokens: 1200 });
    expect((await stat(creation.meta.cwd)).isDirectory()).toBe(true);
    expect(h.followups[0]).toMatchObject({
      role: 'user',
      source: { kind: 'user' },
      content: [{ type: 'text', text: '请完成研究。' }],
    });
    expect(h.followups[0].id).toEqual(expect.any(String));
    expect(h.eventReadFrom()).toBe(7);
    expect(result).toEqual({
      sessionId: creation.sessionId,
      text: '最终输出',
      usage: { inputTokens: 30, outputTokens: 15, totalTokens: 45 },
      agentPreset: 'researcher',
      durationMs: 42,
    });
    expect(h.disposeCount()).toBe(1);
  });

  it('resolves the DSH default preset when the role leaves agentId null and omits maxTokens', async () => {
    const dir = await tempDir();
    const h = harness({ sessionId: 'actual-session-id' });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const result = await bridge.run(call({ agentPreset: null, maxTokens: undefined }));
    expect(h.resolve).toHaveBeenCalledWith(undefined);
    expect(h.created[0].options.meta.agentPreset).toBe('default-preset');
    expect(h.created[0].options.agentOptions).toEqual({ provider: 'provider-a', model: 'model-a' });
    expect(result.sessionId).toBe('actual-session-id');
    expect(result.agentPreset).toBe('default-preset');
    expect(result.durationMs).toEqual(expect.any(Number));
    expect(h.eventReadFrom()).toBe(7);
  });

  it('maps preset resolution failures before creating a session', async () => {
    const dir = await tempDir();
    const failed = harness({ resolveError: new Error('没有默认 preset') });
    const bridge = createDshAgentSessionBridge(failed.services, { rootDir: dir })!;
    await expect(bridge.run(call())).rejects.toMatchObject({ name: 'AgentSessionError', code: 'AGENT_PRESET_UNAVAILABLE' });
    expect(failed.create).not.toHaveBeenCalled();

    const empty = harness({ resolvedId: '' });
    const bridge2 = createDshAgentSessionBridge(empty.services, { rootDir: dir })!;
    await expect(bridge2.run(call())).rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE' });
  });

  it('creates the isolated session working directory and maps setup failures to SESSION_CREATE_FAILED', async () => {
    const dir = await tempDir();
    const file = path.join(dir, 'not-a-directory');
    await writeFile(file, 'x');
    const mkdirFail = harness();
    const bridge = createDshAgentSessionBridge(mkdirFail.services, { rootDir: file })!;
    await expect(bridge.run(call())).rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });
    expect(mkdirFail.resolve).toHaveBeenCalledTimes(1);
    expect(mkdirFail.create).not.toHaveBeenCalled();

    for (const failure of [
      harness({ createError: new Error('factory failed') }),
      harness({ mountError: new Error('preset broken') }),
      harness({ noPrompt: true }),
    ]) {
      const bridge = createDshAgentSessionBridge(failure.services, { rootDir: dir })!;
      await expect(bridge.run(call())).rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });
      expect(failure.disposeCount()).toBe(0);
    }
  });

  it('maps follow-up and idle failures to SESSION_FAILED and still disposes', async () => {
    const dir = await tempDir();
    for (const h of [
      harness({ followupError: new Error('inbox full') }),
      harness({ idleError: new Error('loop broke') }),
    ]) {
      const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
      await expect(bridge.run(call())).rejects.toMatchObject({ name: 'AgentSessionError', code: 'SESSION_FAILED' });
      expect(h.disposeCount()).toBe(1);
    }
  });

  it('surfaces turn errors and aborted turns without treating partial text as success', async () => {
    const dir = await tempDir();
    const failed = harness({
      events: [
        { type: 'assistant/message', seq: 8, data: { message: { content: [{ type: 'text', text: '部分' }] } } },
        { type: 'turn/end', seq: 9, data: { turn: 1, reason: { kind: 'error', error: { message: '模型额度不足', code: 'QUOTA' } } } },
      ],
    });
    const bridge = createDshAgentSessionBridge(failed.services, { rootDir: dir })!;
    await expect(bridge.run(call())).rejects.toThrow(/模型额度不足/);
    expect(failed.disposeCount()).toBe(1);

    for (const kind of ['aborted', 'interrupted'] as const) {
      const h = harness({ events: [{ type: 'turn/end', seq: 8, data: { turn: 1, reason: { kind } } }] });
      const inner = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
      await expect(inner.run(call())).rejects.toMatchObject({ code: 'SESSION_ABORTED' });
    }
  });

  it('maps empty assistant text and accepts missing usage', async () => {
    const dir = await tempDir();
    for (const events of [
      [{ type: 'turn/end', seq: 8, data: { turn: 1, reason: { kind: 'completed' } } }],
      [{ type: 'assistant/message', seq: 8, data: { message: { content: [{ type: 'reasoning', text: '只有思考' }] } } }, { type: 'turn/end', seq: 9, data: { turn: 1, reason: { kind: 'completed' } } }],
      [{ type: 'assistant/message', seq: 8, data: { message: { content: [{ type: 'text', text: '   ' }] } } }],
    ]) {
      const h = harness({ events });
      const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
      await expect(bridge.run(call())).rejects.toMatchObject({ code: 'EMPTY_RESPONSE' });
    }

    const noUsage = harness({ events: [{ type: 'assistant/message', seq: 8, data: { message: { content: [{ type: 'text', text: 'OK' }] } } }] });
    const bridge = createDshAgentSessionBridge(noUsage.services, { rootDir: dir })!;
    const result = await bridge.run(call());
    expect(result.text).toBe('OK');
    expect(result).not.toHaveProperty('usage');
  });

  it('ignores teardown failures after a successful read', async () => {
    const dir = await tempDir();
    const h = harness({ disposeError: new Error('teardown failed') });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    await expect(bridge.run(call())).resolves.toMatchObject({ text: '最终输出' });
    expect(h.disposeCount()).toBe(1);
    expect(new AgentSessionError('x').name).toBe('AgentSessionError');
  });

  it('covers sparse usage, non-array content, missing ids or seq, missing dispose and non-Error failures', async () => {
    const dir = await tempDir();
    const events = [
      { type: 'assistant/message', seq: 8, data: { message: { content: '不是数组' } } },
      { type: 'assistant/message', seq: 9, data: { message: { content: [{ type: 'text', text: '有效文本' }] }, usage: { inputTokens: 1, outputTokens: 2 } } },
      { type: 'assistant/message', seq: 10, data: { message: { content: [{ type: 'text', text: '最后文本' }] }, usage: {} } },
      { type: 'assistant/message', seq: 11, data: { message: { content: [{ type: 'text', text: '最后文本 2' }] }, usage: { inputTokens: Number.NaN, outputTokens: 1 } } },
      { type: 'turn/end', seq: 12, data: { turn: 1, reason: { kind: 'completed' } } },
    ];
    const h = harness({ events, noSeq: true, noHeader: true, agentId: 'agent-fallback' });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const result = await bridge.run(call());
    expect(result.sessionId).toBe('agent-fallback');
    expect(result.text).toBe('最后文本 2');
    expect(result.usage).toEqual({ inputTokens: 1, outputTokens: 2, totalTokens: 3 });
    expect(h.eventReadFrom()).toBe(0);

    const generatedId = harness({ events: defaultEvents(), noHeader: true, noDispose: true });
    const bridge2 = createDshAgentSessionBridge(generatedId.services, { rootDir: dir })!;
    const result2 = await bridge2.run(call());
    expect(result2.sessionId).toBe(generatedId.created[0].options.sessionId);
    expect(generatedId.disposeCount()).toBe(0);

    const infinite = harness({ events: [
      { type: 'assistant/message', seq: 8, data: { message: { content: [{ type: 'text', text: 'OK' }] }, usage: { inputTokens: 1, outputTokens: 2, totalTokens: Infinity } } },
    ] });
    const bridge3 = createDshAgentSessionBridge(infinite.services, { rootDir: dir })!;
    expect((await bridge3.run(call())).usage).toEqual({ inputTokens: 1, outputTokens: 2, totalTokens: 3 });

    for (const reason of [
      { kind: 'error', failure: { message: '失败字段消息' } },
      { kind: 'error', error: { reason: '配额用尽' } },
      { kind: 'error' },
    ]) {
      const turn = harness({ events: [{ type: 'turn/end', seq: 8, data: { turn: 1, reason } }] });
      const inner = createDshAgentSessionBridge(turn.services, { rootDir: dir })!;
      await expect(inner.run(call())).rejects.toMatchObject({ code: 'SESSION_FAILED' });
    }

    const nonError = harness();
    nonError.services.agentPresets.resolve = vi.fn(async () => { throw '字符串解析错误'; }) as any;
    const bridge4 = createDshAgentSessionBridge(nonError.services, { rootDir: dir })!;
    await expect(bridge4.run(call())).rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE' });

    const nonErrorCreate = harness();
    nonErrorCreate.services.agents.create = vi.fn(async () => { throw '字符串创建错误'; }) as any;
    const bridge5 = createDshAgentSessionBridge(nonErrorCreate.services, { rootDir: dir })!;
    await expect(bridge5.run(call())).rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });

    const unresolved = harness({ resolvedUndefined: true });
    const bridge6 = createDshAgentSessionBridge(unresolved.services, { rootDir: dir })!;
    await expect(bridge6.run(call())).rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE' });
  });
});
