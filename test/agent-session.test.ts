import { afterEach, describe, expect, it, vi } from 'vitest';
import { access, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  AgentSessionError,
  createDshAgentSessionBridge,
  type AgentSessionCall,
  type ConversationLaunchCall,
} from '../src/host/agent-session';
import { BRIEF_SAVE_TOOL_NAME, EXECUTION_COMPLETE_TOOL_NAME, SKILL_SAVE_TOOL_NAME } from '../src/shared/constants';
import { builtinRoles, builtinSkills } from '../src/host/seed';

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
  renameError?: Error;
  noTitleService?: boolean;
  neverIdle?: boolean;
  defaultModelSelection?: any;
  defaultModelError?: Error;
  noDefaultModel?: boolean;
} = {}) {
  const sections: any[] = [];
  const followups: any[] = [];
  const created: any[] = [];
  const titles: any[] = [];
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
    const whenIdle = vi.fn(() => options.neverIdle ? new Promise<void>(() => {}) : options.idleError ? Promise.reject(options.idleError) : Promise.resolve());
    const handle = {
      agent: {
        session,
        ...(options.agentId !== undefined ? { id: options.agentId } : {}),
        followup: vi.fn((message: any) => { followups.push(message); if (options.followupError) throw options.followupError; }),
        whenIdle,
      },
      ...(options.noDispose ? {} : {
        dispose: vi.fn(async () => { disposeCount += 1; if (options.disposeError) throw options.disposeError; }),
      }),
    };
    created.push({ options: createOptions, handle });
    return handle;
  });
  const rename = vi.fn(async (session: any, title: string) => {
    titles.push({ session, title });
    if (options.renameError) throw options.renameError;
  });
  const currentSelection = vi.fn(() => {
    if (options.defaultModelError) throw options.defaultModelError;
    return options.defaultModelSelection ?? { provider: 'default-provider', model: 'default-model', reasoningEffort: 'max' };
  });
  const services: any = {
    agents: { create },
    agentPresets: { resolve, mount },
    ...(options.noTitleService ? {} : { sessionTitle: { rename } }),
    ...(options.noDefaultModel ? {} : { agentDefaultModel: { currentSelection } }),
  };
  return {
    services,
    create, resolve, mount, sections, followups, created, titles, currentSelection,
    eventReadFrom: () => eventReadFrom, disposeCount: () => disposeCount,
  };
}

const call = (overrides: Partial<AgentSessionCall> = {}): AgentSessionCall => ({
  task: 'skill-a',
  agentPreset: 'researcher',
  provider: 'provider-a',
  model: 'model-a',
  system: 'Bot 职责与绑定 Skill 上下文',
  user: '请完成这次对比。',
  maxTokens: 1200,
  ...overrides,
});

function conversationCall(overrides: Partial<ConversationLaunchCall> = {}): ConversationLaunchCall {
  const role = builtinRoles('2026-03-03T08:00:00.000Z')[0];
  return {
    greeting: '我想写一篇关于上下文工程的文章。\n背景：团队里的上下文越来越长。',
    role,
    skills: builtinSkills('2026-03-03T08:00:00.000Z'),
    provider: 'provider-a',
    model: 'model-a',
    agentPreset: null,
    ...overrides,
  };
}

const NATIVE_SKILL_MODULES = [
  '@deepseek-ai/dsh-skill-filesystem',
  '@deepseek-ai/dsh-tool-skill',
];

function enableNativeSkills(h: ReturnType<typeof harness>, id = 'default-preset', modules = NATIVE_SKILL_MODULES) {
  h.services.agentPresets.inspectCompositions = vi.fn(() => [
    { id, modules: modules.map(moduleName => ({ moduleName })) },
  ]);
  return h;
}

describe('DSH Agent Session bridge', () => {
  it('is unavailable without agents.create, agentPresets.resolve or agentPresets.mount', async () => {
    const dir = await tempDir();
    expect(createDshAgentSessionBridge({}, { rootDir: dir })).toBeNull();
    expect(createDshAgentSessionBridge({ agents: {} }, { rootDir: dir })).toBeNull();
    expect(createDshAgentSessionBridge({ agents: { create() {} }, agentPresets: {} }, { rootDir: dir })).toBeNull();
    expect(createDshAgentSessionBridge({ agents: { create() {} }, agentPresets: { resolve() {} } }, { rootDir: dir })).toBeNull();
  });

  it('creates a one-shot session for A/B with preset, scoped prompt, follow-up and usage readback', async () => {
    const dir = await tempDir();
    const h = harness();
    const ticks = [100, 142];
    const onAgent = vi.fn();
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir, now: () => ticks.shift()!, onAgent })!;
    const result = await bridge.run(call());

    expect(h.resolve).toHaveBeenCalledWith('researcher');
    expect(h.mount).toHaveBeenCalledWith(expect.anything(), 'researcher');
    expect(h.sections).toEqual([{ name: 'creator-studio:session-context', order: 450, text: 'Bot 职责与绑定 Skill 上下文' }]);
    const creation = h.created[0].options;
    expect(onAgent).toHaveBeenCalledWith(h.created[0].handle.agent);
    expect(creation.sessionId).toMatch(/^creator-studio-/);
    expect(creation.meta).toEqual({ cwd: path.join(dir, 'sessions', creation.sessionId), agentPreset: 'researcher' });
    expect(creation.agentOptions).toEqual({ provider: 'provider-a', model: 'model-a', maxTokens: 1200 });
    expect((await stat(creation.meta.cwd)).isDirectory()).toBe(true);
    expect(h.followups[0]).toMatchObject({
      role: 'user', source: { kind: 'creator-studio' }, content: [{ type: 'text', text: '请完成这次对比。' }],
    });
    expect(h.followups[0].id).toEqual(expect.any(String));
    expect(h.eventReadFrom()).toBe(7);
    expect(result).toEqual({
      sessionId: creation.sessionId, text: '最终输出',
      usage: { inputTokens: 30, outputTokens: 15, totalTokens: 45 }, agentPreset: 'researcher', durationMs: 42,
    });
    expect(h.disposeCount()).toBe(1);
  });

  it('passes an explicit reasoning effort and resolves the live DSH default for calls without a Bot route', async () => {
    const dir = await tempDir();
    const h = harness();
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    await bridge.run(call({ reasoningEffort: 'high' }));
    expect(h.created[0].options.agentOptions).toEqual({ provider: 'provider-a', model: 'model-a', reasoningEffort: 'high', maxTokens: 1200 });
    expect(h.currentSelection).not.toHaveBeenCalled();
    const defaults = harness();
    await createDshAgentSessionBridge(defaults.services, { rootDir: dir })!.run(call({ provider: undefined, model: undefined, reasoningEffort: undefined, maxTokens: undefined }));
    expect(defaults.currentSelection).toHaveBeenCalledTimes(1);
    expect(defaults.created[0].options.agentOptions).toEqual({ provider: 'default-provider', model: 'default-model', reasoningEffort: 'max' });
    const withCap = harness();
    await createDshAgentSessionBridge(withCap.services, { rootDir: dir })!.run(call({ provider: undefined, model: undefined, maxTokens: 42 }));
    expect(withCap.created[0].options.agentOptions).toEqual({ provider: 'default-provider', model: 'default-model', reasoningEffort: 'max', maxTokens: 42 });
  });

  it('carries the Bot reasoning effort into a brief and resolves the DSH default for a model:null Bot', async () => {
    const dir = await tempDir();
    const withReasoning = harness({ neverIdle: true });
    await createDshAgentSessionBridge(withReasoning.services, { rootDir: dir })!.launchConversation(conversationCall({ reasoningEffort: 'max' }));
    expect(withReasoning.created[0].options.agentOptions).toEqual({ provider: 'provider-a', model: 'model-a', reasoningEffort: 'max' });
    const defaults = harness({ neverIdle: true });
    await createDshAgentSessionBridge(defaults.services, { rootDir: dir })!.launchConversation(conversationCall({ provider: undefined, model: undefined, reasoningEffort: undefined }));
    expect(defaults.created[0].options.agentOptions).toEqual({ provider: 'default-provider', model: 'default-model', reasoningEffort: 'max' });
  });

  it('reads DSH default selection on every launch and handles optional or unavailable default settings', async () => {
    const dir = await tempDir();
    const live = harness({ neverIdle: true });
    let selection: any = { provider: 'default-provider', model: 'model-one', reasoningEffort: 'low' };
    live.services.agentDefaultModel.currentSelection = vi.fn(() => selection);
    const bridge = createDshAgentSessionBridge(live.services, { rootDir: dir })!;
    const defaultBrief = conversationCall({ provider: undefined, model: undefined, reasoningEffort: undefined });
    await bridge.launchConversation(defaultBrief);
    selection = { provider: 'default-provider', model: 'model-two' };
    await bridge.launchConversation(defaultBrief);
    expect(live.created[0].options.agentOptions).toEqual({ provider: 'default-provider', model: 'model-one', reasoningEffort: 'low' });
    expect(live.created[1].options.agentOptions).toEqual({ provider: 'default-provider', model: 'model-two' });
    expect(live.services.agentDefaultModel.currentSelection).toHaveBeenCalledTimes(2);

    const missing = harness({ neverIdle: true, noDefaultModel: true });
    await expect(createDshAgentSessionBridge(missing.services, { rootDir: dir })!.launchConversation(defaultBrief))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE', message: expect.stringContaining('DSH 未配置默认模型') });
    expect(missing.created).toHaveLength(0);

    const invalid = harness({ neverIdle: true, defaultModelSelection: { provider: ' ', model: 'model-a' } });
    await expect(createDshAgentSessionBridge(invalid.services, { rootDir: dir })!.launchConversation(defaultBrief))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    expect(invalid.created).toHaveLength(0);

    const throwing = harness({ neverIdle: true, defaultModelError: new Error('配置读取失败') });
    await expect(createDshAgentSessionBridge(throwing.services, { rootDir: dir })!.launchConversation(defaultBrief))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE', message: expect.stringContaining('配置读取失败') });
    expect(throwing.created).toHaveLength(0);
  });

  it('resolves the DSH default preset when no preset is passed and omits maxTokens', async () => {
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
  });

  it('maps preset resolution failures before creating a session', async () => {
    const dir = await tempDir();
    const failed = harness({ resolveError: new Error('没有默认 preset') });
    const bridge = createDshAgentSessionBridge(failed.services, { rootDir: dir })!;
    await expect(bridge.run(call())).rejects.toMatchObject({ name: 'AgentSessionError', code: 'AGENT_PRESET_UNAVAILABLE' });
    expect(failed.create).not.toHaveBeenCalled();
    const empty = harness({ resolvedId: '' });
    await expect(createDshAgentSessionBridge(empty.services, { rootDir: dir })!.run(call())).rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE' });
  });

  it('creates an isolated working directory and maps setup failures to SESSION_CREATE_FAILED', async () => {
    const dir = await tempDir();
    const file = path.join(dir, 'not-a-directory');
    await writeFile(file, 'x');
    const mkdirFail = harness();
    await expect(createDshAgentSessionBridge(mkdirFail.services, { rootDir: file })!.run(call())).rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });
    expect(mkdirFail.resolve).toHaveBeenCalledTimes(1);
    expect(mkdirFail.create).not.toHaveBeenCalled();

    for (const failure of [harness({ createError: new Error('factory failed') }), harness({ mountError: new Error('preset broken') }), harness({ noPrompt: true })]) {
      await expect(createDshAgentSessionBridge(failure.services, { rootDir: dir })!.run(call())).rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });
      expect(failure.disposeCount()).toBe(0);
    }
  });

  it('maps follow-up and idle failures to SESSION_FAILED and still disposes', async () => {
    const dir = await tempDir();
    for (const h of [harness({ followupError: new Error('inbox full') }), harness({ idleError: new Error('loop broke') })]) {
      await expect(createDshAgentSessionBridge(h.services, { rootDir: dir })!.run(call())).rejects.toMatchObject({ name: 'AgentSessionError', code: 'SESSION_FAILED' });
      expect(h.disposeCount()).toBe(1);
    }
  });

  it('surfaces turn errors and aborted turns without treating partial text as success', async () => {
    const dir = await tempDir();
    const failed = harness({ events: [
      { type: 'assistant/message', seq: 8, data: { message: { content: [{ type: 'text', text: '部分' }] } } },
      { type: 'turn/end', seq: 9, data: { turn: 1, reason: { kind: 'error', error: { message: '模型额度不足', code: 'QUOTA' } } } },
    ] });
    await expect(createDshAgentSessionBridge(failed.services, { rootDir: dir })!.run(call())).rejects.toThrow(/模型额度不足/);
    expect(failed.disposeCount()).toBe(1);
    for (const kind of ['aborted', 'interrupted'] as const) {
      const h = harness({ events: [{ type: 'turn/end', seq: 8, data: { turn: 1, reason: { kind } } }] });
      await expect(createDshAgentSessionBridge(h.services, { rootDir: dir })!.run(call())).rejects.toMatchObject({ code: 'SESSION_ABORTED' });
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
      await expect(createDshAgentSessionBridge(h.services, { rootDir: dir })!.run(call())).rejects.toMatchObject({ code: 'EMPTY_RESPONSE' });
    }
    const noUsage = harness({ events: [{ type: 'assistant/message', seq: 8, data: { message: { content: [{ type: 'text', text: 'OK' }] } } }] });
    const result = await createDshAgentSessionBridge(noUsage.services, { rootDir: dir })!.run(call());
    expect(result.text).toBe('OK');
    expect(result).not.toHaveProperty('usage');
  });

  it('ignores teardown failures after a successful read', async () => {
    const dir = await tempDir();
    const h = harness({ disposeError: new Error('teardown failed') });
    await expect(createDshAgentSessionBridge(h.services, { rootDir: dir })!.run(call())).resolves.toMatchObject({ text: '最终输出' });
    expect(h.disposeCount()).toBe(1);
    expect(new AgentSessionError('x').name).toBe('AgentSessionError');
  });

  it('covers sparse usage, non-array content, missing ids/seq, missing dispose and non-Error failures', async () => {
    const dir = await tempDir();
    const events = [
      { type: 'assistant/message', seq: 8, data: { message: { content: '不是数组' } } },
      { type: 'assistant/message', seq: 9, data: { message: { content: [{ type: 'text', text: '有效文本' }] }, usage: { inputTokens: 1, outputTokens: 2 } } },
      { type: 'assistant/message', seq: 10, data: { message: { content: [{ type: 'text', text: '最后文本' }] }, usage: {} } },
      { type: 'assistant/message', seq: 11, data: { message: { content: [{ type: 'text', text: '最后文本 2' }] }, usage: { inputTokens: Number.NaN, outputTokens: 1 } } },
      { type: 'turn/end', seq: 12, data: { turn: 1, reason: { kind: 'completed' } } },
    ];
    const h = harness({ events, noSeq: true, noHeader: true, agentId: 'agent-fallback' });
    const result = await createDshAgentSessionBridge(h.services, { rootDir: dir })!.run(call());
    expect(result.sessionId).toBe('agent-fallback');
    expect(result.text).toBe('最后文本 2');
    expect(result.usage).toEqual({ inputTokens: 1, outputTokens: 2, totalTokens: 3 });
    expect(h.eventReadFrom()).toBe(0);

    const generatedId = harness({ events: defaultEvents(), noHeader: true, noDispose: true });
    const result2 = await createDshAgentSessionBridge(generatedId.services, { rootDir: dir })!.run(call());
    expect(result2.sessionId).toBe(generatedId.created[0].options.sessionId);
    expect(generatedId.disposeCount()).toBe(0);

    const infinite = harness({ events: [{ type: 'assistant/message', seq: 8, data: { message: { content: [{ type: 'text', text: 'OK' }] }, usage: { inputTokens: 1, outputTokens: 2, totalTokens: Infinity } } }] });
    expect((await createDshAgentSessionBridge(infinite.services, { rootDir: dir })!.run(call())).usage).toEqual({ inputTokens: 1, outputTokens: 2, totalTokens: 3 });

    for (const reason of [{ kind: 'error', failure: { message: '失败字段消息' } }, { kind: 'error', error: { reason: '配额用尽' } }, { kind: 'error' }]) {
      const turn = harness({ events: [{ type: 'turn/end', seq: 8, data: { turn: 1, reason } }] });
      await expect(createDshAgentSessionBridge(turn.services, { rootDir: dir })!.run(call())).rejects.toMatchObject({ code: 'SESSION_FAILED' });
    }

    const nonError = harness();
    nonError.services.agentPresets.resolve = vi.fn(async () => { throw '字符串解析错误'; }) as any;
    await expect(createDshAgentSessionBridge(nonError.services, { rootDir: dir })!.run(call())).rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE' });
    const nonErrorCreate = harness();
    nonErrorCreate.services.agents.create = vi.fn(async () => { throw '字符串创建错误'; }) as any;
    await expect(createDshAgentSessionBridge(nonErrorCreate.services, { rootDir: dir })!.run(call())).rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });
    const unresolved = harness({ resolvedUndefined: true });
    await expect(createDshAgentSessionBridge(unresolved.services, { rootDir: dir })!.run(call())).rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE' });
  });
});


describe('DSH direct Bot conversation launches', () => {
  it('creates one persistent conversation session with the Bot, native Skill catalog and first message', async () => {
    const dir = await tempDir();
    const h = enableNativeSkills(harness(), 'researcher');
    const role = builtinRoles('')[1];
    const launched = await createDshAgentSessionBridge(h.services, { rootDir: dir })!.launchConversation(
      conversationCall({ role, greeting: '我想写云原生稳定性。\n第二行', agentPreset: 'researcher' }),
    );
    expect(launched.resumed).toBe(false);
    expect(launched.agentPreset).toBe('researcher');
    expect(h.created[0].options.meta.agentPreset).toBe('researcher');
    expect(h.sections[0].text).toContain(`## Bot：${role.name}`);
    expect(h.sections[0].text).toContain('## 已绑定的 Skill（DSH 原生）');
    expect(h.sections[0].text).toContain('调用 DSH 的 `skill` 工具');
    expect(h.sections[0].text).not.toContain('不要边看原文边逐句换同义词');
    expect(h.followups[0].content).toEqual([{ type: 'text', text: '我想写云原生稳定性。\n第二行' }]);
    expect(h.titles[0].title.startsWith(`${role.name} · `)).toBe(true);
    const cwd = h.created[0].options.meta.cwd;
    expect(await readFile(path.join(cwd, '.dsh', 'skills', 'xhs-publish-guard', 'SKILL.md'), 'utf8')).toContain('name: xhs-publish-guard');
    expect(JSON.parse(await readFile(path.join(cwd, '.creator-studio', 'skills.json'), 'utf8'))).toMatchObject({
      version: 1, slugs: expect.arrayContaining(['xhs-publish-guard', 'xhs-deep-read']),
    });
  });

  it('uses inline stable Skill content for presets without native skill plugins and does not mount files', async () => {
    const dir = await tempDir();
    const h = harness();
    const launched = await createDshAgentSessionBridge(h.services, { rootDir: dir })!.launchConversation(conversationCall());
    expect(launched.resumed).toBe(false);
    expect(h.sections[0].text).toContain('## 已绑定的 Skill（stable）');
    expect(h.sections[0].text).toContain('### 小红书发布合规与限流应对');
    expect(h.sections[0].text).toContain('先读通知');
    expect(h.sections[0].text).not.toContain('## 已绑定的 Skill（DSH 原生）');
    const cwd = h.created[0].options.meta.cwd;
    await expect(access(path.join(cwd, '.dsh', 'skills'))).rejects.toThrow();
  });

  it('starts a conversation with no Skills and falls back to a plain greeting when the user text is blank', async () => {
    const dir = await tempDir();
    const h = enableNativeSkills(harness({ noTitleService: true }));
    const launched = await createDshAgentSessionBridge(h.services, { rootDir: dir })!.launchConversation(
      conversationCall({ skills: [], greeting: '   ' }),
    );
    expect(launched.sessionId).toBeTruthy();
    expect(h.sections[0].text).toContain('（本次没有绑定 Skill。）');
    expect(h.followups[0].content).toEqual([{ type: 'text', text: '你好。' }]);
    expect(h.titles).toEqual([]);
    const cwd = h.created[0].options.meta.cwd;
    await expect(access(path.join(cwd, '.dsh', 'skills'))).rejects.toThrow();
  });

  it('resumes an existing conversation with the current Bot context, then reuses a live agent without creating another session', async () => {
    const dir = await tempDir();
    const h = harness();
    const resume = vi.fn(async (resumeOptions: any) => {
      const ctx = {
        get: (service: string) => service === 'systemPrompt'
          ? { section: (section: any) => { h.sections.push(section); } }
          : undefined,
      };
      await resumeOptions.setup(ctx);
      return {
        agent: {
          session: { header: { id: resumeOptions.resumeSessionId, agentPreset: 'resumed-preset' } },
          followup: vi.fn(),
        },
      };
    });
    h.services.agents.resume = resume;
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const launched = await bridge.launchConversation(conversationCall({ sessionId: 'existing-session', agentPreset: 'researcher' }));
    expect(launched).toEqual({ sessionId: 'existing-session', agentPreset: 'resumed-preset', resumed: true });
    expect(resume).toHaveBeenCalledTimes(1);
    expect(resume.mock.calls[0][0].resumeSessionId).toBe('existing-session');
    expect(h.sections[0].name).toBe('creator-studio:session-context');
    expect(h.sections[0].order).toBe(450);
    expect(h.sections[0].text).toContain('## Bot：大模型研究');
    expect(h.created).toHaveLength(0);

    const agent = {
      id: 'existing-session',
      session: { header: { id: 'existing-session', agentPreset: 'researcher' } },
      followup: vi.fn(),
      model: { select: vi.fn() },
    };
    const h2 = harness();
    h2.services.agents.get = vi.fn(() => agent);
    const again = await createDshAgentSessionBridge(h2.services, { rootDir: dir })!.launchConversation(conversationCall({
      sessionId: 'existing-session', provider: 'provider-a', model: 'model-a', reasoningEffort: 'high',
    }));
    expect(again.resumed).toBe(true);
    expect(resume).toHaveBeenCalledTimes(1);
    expect(agent.model.select).toHaveBeenCalledWith({ provider: 'provider-a', model: 'model-a', reasoningEffort: 'high' });
  });

  it('maps an unavailable resume capability and a rejected resume to SESSION_RESUME_FAILED', async () => {
    const dir = await tempDir();
    const missing = harness();
    await expect(createDshAgentSessionBridge(missing.services, { rootDir: dir })!.launchConversation(
      conversationCall({ sessionId: 'legacy-session' }),
    )).rejects.toMatchObject({ code: 'SESSION_RESUME_FAILED', message: expect.stringContaining('不支持恢复') });
    const failed = harness();
    failed.services.agents.resume = vi.fn(async () => { throw new Error('resume boom'); });
    await expect(createDshAgentSessionBridge(failed.services, { rootDir: dir })!.launchConversation(
      conversationCall({ sessionId: 'legacy-session' }),
    )).rejects.toMatchObject({ code: 'SESSION_RESUME_FAILED', message: expect.stringContaining('resume boom') });
  });

  it('maps conversation launch setup, create and first-turn failures without leaking a live handle', async () => {
    const dir = await tempDir();
    await expect(createDshAgentSessionBridge(harness({ resolveError: new Error('no preset') }).services, { rootDir: dir })!
      .launchConversation(conversationCall({ agentPreset: null }))).rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE' });
    await expect(createDshAgentSessionBridge(harness({ mountError: new Error('mount boom') }).services, { rootDir: dir })!
      .launchConversation(conversationCall())).rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });
    await expect(createDshAgentSessionBridge(harness({ createError: new Error('create boom') }).services, { rootDir: dir })!
      .launchConversation(conversationCall())).rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });
    const failed = harness({ followupError: new Error('inbox closed') });
    await expect(createDshAgentSessionBridge(failed.services, { rootDir: dir })!.launchConversation(conversationCall()))
      .rejects.toMatchObject({ code: 'SESSION_START_FAILED', message: expect.stringContaining('inbox closed') });
    expect(failed.disposeCount()).toBe(1);
    const failedWithBadDispose = harness({ followupError: new Error('inbox closed'), disposeError: new Error('dispose boom') });
    await expect(createDshAgentSessionBridge(failedWithBadDispose.services, { rootDir: dir })!.launchConversation(conversationCall()))
      .rejects.toMatchObject({ code: 'SESSION_START_FAILED' });
  });

  it('admits conversation attachments into the first user message and rejects missing admission', async () => {
    const dir = await tempDir();
    const image = {
      id: 'a-image', kind: 'image', name: '参考图.png', mediaType: 'image/png', uploadBytes: 8, createdAt: '2026-03-03T08:00:00.000Z',
      image: { attachmentId: 'sha256:image', mediaType: 'image/png', bytes: 8, width: 10, height: 10 },
    };
    const file = {
      id: 'a-file', kind: 'file', name: '资料.pdf', mediaType: 'application/pdf', uploadBytes: 12, createdAt: '2026-03-03T08:00:00.000Z',
      file: { attachmentId: 'sha256:file', name: '资料.pdf', bytes: 12 },
    };
    const admitted = vi.fn(async (content: any[]) => content);
    const h = harness();
    h.services.attachments = { admitPromptContent: admitted };
    await createDshAgentSessionBridge(h.services, { rootDir: dir })!.launchConversation(
      conversationCall({ attachments: [image as any, file as any] }),
    );
    expect(admitted).toHaveBeenCalledTimes(1);
    expect(admitted.mock.calls[0][0]).toEqual([
      { type: 'text', text: expect.any(String) },
      { type: 'image', attachment: image.image, encodedBytes: 8 },
      { type: 'file', attachment: file.file },
    ]);
    const missing = harness();
    await expect(createDshAgentSessionBridge(missing.services, { rootDir: dir })!.launchConversation(
      conversationCall({ attachments: [file as any] }),
    )).rejects.toMatchObject({ code: 'ATTACHMENTS_UNAVAILABLE' });
    const rejecting = harness();
    rejecting.services.attachments = { admitPromptContent: vi.fn(async () => { throw new Error('admit boom'); }) };
    await expect(createDshAgentSessionBridge(rejecting.services, { rootDir: dir })!.launchConversation(
      conversationCall({ attachments: [file as any] }),
    )).rejects.toMatchObject({ code: 'ATTACHMENTS_UNAVAILABLE', message: expect.stringContaining('admit boom') });
  });

  it('creates Skill authoring sessions with the authoring prompt and optional request', async () => {
    const dir = await tempDir();
    const h = harness();
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const launched = await bridge.launchSkillAuthoring({ request: '帮我做一个资料卡 Skill' });
    expect(launched.agentPreset).toBe('default-preset');
    expect(h.sections[0].text).toContain('这是一次新建 Skill 的会话');
    expect(h.sections[0].text).toContain(SKILL_SAVE_TOOL_NAME);
    expect(h.titles[0].title).toBe('新建 Skill');
    const userText = h.followups[0].content[0].text as string;
    expect(userText.startsWith('我想创建一个新的 Skill')).toBe(true);
    expect(userText).toContain('## 用户需求\n帮我做一个资料卡 Skill');

    const skill = builtinSkills('2026-03-03T08:00:00.000Z')[0];
    const h2 = harness({ noTitleService: true });
    await createDshAgentSessionBridge(h2.services, { rootDir: dir })!.launchSkillAuthoring({ skill, request: '再精简一些' });
    expect(h2.sections[0].text).toContain(`id: ${skill.id}`);
    expect(h2.followups[0].content[0].text).toContain(`我想继续迭代 Skill「${skill.name}」`);
    expect(h2.followups[0].content[0].text).toContain('## 用户需求\n再精简一些');
  });

  it('follows up a resumed conversation with Host text and attachments, using its live agent when present', async () => {
    const dir = await tempDir();
    const h = harness();
    const agent = {
      id: 'existing', session: { header: { id: 'existing', agentPreset: 'researcher' } },
      followup: vi.fn(),
    };
    h.services.agents.get = vi.fn((id: string) => id === 'existing' ? agent : undefined);
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const file = {
      id: 'a-file', kind: 'file', name: '资料.pdf', mediaType: 'application/pdf', uploadBytes: 12,
      createdAt: '2026-03-03T08:00:00.000Z', file: { attachmentId: 'sha256:file', name: '资料.pdf', bytes: 12 },
    };
    const admitted = vi.fn(async (content: any[]) => content);
    h.services.attachments = { admitPromptContent: admitted };
    expect(await bridge.followup!('existing', '[用户已确认任务书，开始执行]', [file as any])).toBe(true);
    expect(agent.followup).toHaveBeenCalledTimes(1);
    expect(agent.followup.mock.calls[0][0]).toMatchObject({
      role: 'user', source: { kind: 'creator-studio' },
      content: [{ type: 'text', text: '[用户已确认任务书，开始执行]' }, { type: 'file', attachment: file.file }],
    });
    expect(await bridge.followup!('missing', 'hello')).toBe(false);
    agent.followup.mockImplementationOnce(() => { throw new Error('closed'); });
    expect(await bridge.followup!('existing', 'hello')).toBe(false);
  });
});
