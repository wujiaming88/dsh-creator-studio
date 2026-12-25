import { afterEach, describe, expect, it, vi } from 'vitest';
import { access, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  AgentSessionError,
  createDshAgentSessionBridge,
  type AgentSessionCall,
  type BriefLaunchCall,
} from '../src/host/agent-session';
import { BRIEF_SAVE_TOOL_NAME, EXECUTION_COMPLETE_TOOL_NAME, SKILL_SAVE_TOOL_NAME } from '../src/shared/constants';
import { builtinRoles, builtinSkills, builtinChannels } from '../src/host/seed';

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
  system: 'Bot 职责与渠道上下文',
  user: '请完成这次对比。',
  maxTokens: 1200,
  ...overrides,
});

function briefCall(overrides: Partial<BriefLaunchCall> = {}): BriefLaunchCall {
  const role = builtinRoles('2026-03-03T08:00:00.000Z')[0];
  return {
    idea: '我想写一篇关于上下文工程的文章。\n背景：团队里的上下文越来越长。',
    role,
    skills: builtinSkills('2026-03-03T08:00:00.000Z'),
    channels: builtinChannels('2026-03-03T08:00:00.000Z').slice(0, 2),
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
    expect(h.sections).toEqual([{ name: 'creator-studio:session-context', order: 450, text: 'Bot 职责与渠道上下文' }]);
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
    await createDshAgentSessionBridge(withReasoning.services, { rootDir: dir })!.launchBrief(briefCall({ reasoningEffort: 'max' }));
    expect(withReasoning.created[0].options.agentOptions).toEqual({ provider: 'provider-a', model: 'model-a', reasoningEffort: 'max' });
    const defaults = harness({ neverIdle: true });
    await createDshAgentSessionBridge(defaults.services, { rootDir: dir })!.launchBrief(briefCall({ provider: undefined, model: undefined, reasoningEffort: undefined }));
    expect(defaults.created[0].options.agentOptions).toEqual({ provider: 'default-provider', model: 'default-model', reasoningEffort: 'max' });
  });

  it('reads DSH default selection on every launch and handles optional or unavailable default settings', async () => {
    const dir = await tempDir();
    const live = harness({ neverIdle: true });
    let selection: any = { provider: 'default-provider', model: 'model-one', reasoningEffort: 'low' };
    live.services.agentDefaultModel.currentSelection = vi.fn(() => selection);
    const bridge = createDshAgentSessionBridge(live.services, { rootDir: dir })!;
    const defaultBrief = briefCall({ provider: undefined, model: undefined, reasoningEffort: undefined });
    await bridge.launchBrief(defaultBrief);
    selection = { provider: 'default-provider', model: 'model-two' };
    await bridge.launchBrief(defaultBrief);
    expect(live.created[0].options.agentOptions).toEqual({ provider: 'default-provider', model: 'model-one', reasoningEffort: 'low' });
    expect(live.created[1].options.agentOptions).toEqual({ provider: 'default-provider', model: 'model-two' });
    expect(live.services.agentDefaultModel.currentSelection).toHaveBeenCalledTimes(2);

    const missing = harness({ neverIdle: true, noDefaultModel: true });
    await expect(createDshAgentSessionBridge(missing.services, { rootDir: dir })!.launchBrief(defaultBrief))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE', message: expect.stringContaining('DSH 未配置默认模型') });
    expect(missing.created).toHaveLength(0);

    const invalid = harness({ neverIdle: true, defaultModelSelection: { provider: ' ', model: 'model-a' } });
    await expect(createDshAgentSessionBridge(invalid.services, { rootDir: dir })!.launchBrief(defaultBrief))
      .rejects.toMatchObject({ code: 'MODEL_UNAVAILABLE' });
    expect(invalid.created).toHaveLength(0);

    const throwing = harness({ neverIdle: true, defaultModelError: new Error('配置读取失败') });
    await expect(createDshAgentSessionBridge(throwing.services, { rootDir: dir })!.launchBrief(defaultBrief))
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

describe('DSH native session launches', () => {
  it('mounts stable Bot Skills into the brief session cwd and switches the prompt to DSH native loading', async () => {
    const dir = await tempDir();
    const h = enableNativeSkills(harness({ neverIdle: true }));
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const base = briefCall();
    const source = base.skills.find(skill => skill.slug === 'source-check')!;
    const draftMarker = 'DRAFT ONLY MUST NOT BE MOUNTED';
    const skills = base.skills.map(skill => skill.slug === 'source-check'
      ? { ...skill, draftFiles: skill.draftFiles.map(file => file.path === 'SKILL.md' ? { ...file, content: `${file.content}\n${draftMarker}` } : file) }
      : skill);
    const launched = await bridge.launchBrief({ ...base, skills });
    const cwd = path.join(dir, 'sessions', launched.sessionId);
    const stable = source.versions.find(version => version.version === source.stableVersion)!;
    for (const file of stable.files) {
      expect(await readFile(path.join(cwd, '.dsh', 'skills', 'source-check', file.path), 'utf8')).toBe(file.content);
    }
    expect(await readFile(path.join(cwd, '.dsh', 'skills', 'source-check', 'SKILL.md'), 'utf8')).not.toContain(draftMarker);

    const text = h.followups[0].content[0].text;
    expect(text).toContain('## 已绑定的 Skill（DSH 原生）');
    expect(text).toContain('`source-check`（来源核查）');
    expect(text).toContain('先调用 DSH 的 `skill` 工具加载本次绑定的全部 Skill');
    expect(text).not.toContain('## 已绑定的 Skill（stable）');
    expect(text).not.toContain('一条事实对应至少一个来源卡');
    expect(h.services.agentPresets.inspectCompositions).toHaveBeenCalledTimes(1);
  });

  it('mounts native Skills for execution with the current stable folder and native prompt', async () => {
    const dir = await tempDir();
    const h = enableNativeSkills(harness({ neverIdle: true }), 'researcher');
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const base = briefCall({ role: builtinRoles('')[0], agentPreset: 'researcher' });
    const source = base.skills.find(skill => skill.slug === 'source-check')!;
    const draftMarker = 'PUBLIC DRAFT SHOULD NOT BE MOUNTED';
    const skills = base.skills.map(skill => skill.slug === 'source-check'
      ? { ...skill, draftFiles: [{ path: 'SKILL.md', content: `---\nname: source-check\ndescription: x\n---\n\n${draftMarker}\n` }] }
      : skill);
    const launched = await bridge.launchExecution({
      ...base,
      skills,
      brief: { title: '上下文工程的三条边界', content: '只使用已确认的任务书内容。' },
      briefFile: '/tmp/creator-studio/briefs/c1.md',
    });
    const cwd = path.join(dir, 'sessions', launched.sessionId);
    for (const file of source.versions.find(version => version.version === source.stableVersion)!.files) {
      expect(await readFile(path.join(cwd, '.dsh', 'skills', 'source-check', file.path), 'utf8')).toBe(file.content);
    }
    const text = h.followups[0].content[0].text;
    expect(text).toContain('# 开始执行');
    expect(text).toContain('/tmp/creator-studio/briefs/c1.md');
    expect(text).toContain('请完整阅读任务书文件');
    expect(text).toContain('DSH 的 `skill` 工具');
    expect(text).toContain(EXECUTION_COMPLETE_TOOL_NAME);
    expect(text).not.toContain('只使用已确认的任务书内容');
    expect(text).not.toContain('## 已绑定的 Skill（DSH 原生）');
    expect(text).not.toContain('## 已绑定的 Skill（stable）');
    expect(text).not.toContain(draftMarker);
    expect(h.sections[0].text).toContain('完整阅读任务书文件');
    expect(h.sections[0].text).toContain(EXECUTION_COMPLETE_TOOL_NAME);
  });

  it('does not mention a Skill tool or mount files for execution with no bound Skills', async () => {
    const dir = await tempDir();
    const h = enableNativeSkills(harness({ neverIdle: true }), 'researcher');
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const base = briefCall({ role: builtinRoles('')[0], agentPreset: 'researcher' });
    const launched = await bridge.launchExecution({
      ...base,
      skills: [],
      brief: { title: '无绑定 Skill', content: '本次不应使用未绑定的生成 Skill。' },
      briefFile: '/tmp/creator-studio/briefs/no-skills.md',
    });
    const text = h.followups[0].content[0].text;
    expect(text).toContain('# 开始执行');
    expect(text).toContain('/tmp/creator-studio/briefs/no-skills.md');
    expect(text).not.toContain('`skill` 工具');
    expect(text).not.toContain('.dsh/skills');
    expect(text).not.toContain('image-generation');
    await expect(access(path.join(dir, 'sessions', launched.sessionId, '.dsh', 'skills'))).rejects.toThrow();
  });

  it('falls back to inline stable Skill folders when the preset lacks native skill plugins or inspection fails', async () => {
    const dir = await tempDir();
    const missingProvider = enableNativeSkills(harness({ neverIdle: true }), 'default-preset', ['@deepseek-ai/dsh-tool-skill']);
    const launchedMissingProvider = await createDshAgentSessionBridge(missingProvider.services, { rootDir: dir })!.launchBrief(briefCall());
    expect(missingProvider.followups[0].content[0].text).toContain('## 已绑定的 Skill（stable）');
    expect(missingProvider.followups[0].content[0].text).toContain('一条事实对应至少一个来源卡');
    await expect(access(path.join(dir, 'sessions', launchedMissingProvider.sessionId, '.dsh', 'skills'))).rejects.toThrow();

    const brokenInspection = harness({ neverIdle: true });
    brokenInspection.services.agentPresets.inspectCompositions = vi.fn(() => { throw new Error('registry busy'); });
    await createDshAgentSessionBridge(brokenInspection.services, { rootDir: dir })!.launchBrief(briefCall());
    expect(brokenInspection.followups[0].content[0].text).toContain('## 已绑定的 Skill（stable）');
    expect(brokenInspection.followups[0].content[0].text).toContain('一条事实对应至少一个来源卡');

    const invalidInspection = harness({ neverIdle: true });
    invalidInspection.services.agentPresets.inspectCompositions = vi.fn(() => 'not-an-array');
    await createDshAgentSessionBridge(invalidInspection.services, { rootDir: dir })!.launchBrief(briefCall());
    expect(invalidInspection.followups[0].content[0].text).toContain('## 已绑定的 Skill（stable）');
    expect(invalidInspection.followups[0].content[0].text).toContain('一条事实对应至少一个来源卡');
  });

  it('falls back to inline Skills when a stable folder cannot be mounted or no Skill is bound', async () => {
    const dir = await tempDir();
    const h = enableNativeSkills(harness({ neverIdle: true }));
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const base = briefCall();
    const missingStable = { ...base.skills[0], stableVersion: 999 };
    const launched = await bridge.launchBrief({ ...base, skills: [missingStable] });
    expect(h.followups[0].content[0].text).toContain('## 已绑定的 Skill（stable）');
    expect(h.followups[0].content[0].text).toContain('（这个 Skill 当前没有正文。）');
    await expect(access(path.join(dir, 'sessions', launched.sessionId, '.dsh', 'skills'))).rejects.toThrow();

    await bridge.launchBrief({ ...base, skills: [] });
    expect(h.followups[1].content[0].text).toContain('## 已绑定的 Skill（stable）\n（本次没有绑定 Skill。）');
    expect(h.followups[1].content[0].text).not.toContain('## 已绑定的 Skill（DSH 原生）');
  });

  it('launches a brief session immediately, keeps the handle live and pins a task-brief title', async () => {
    const dir = await tempDir();
    const h = harness({ neverIdle: true });
    const onAgent = vi.fn();
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir, onAgent })!;
    const launched = await bridge.launchBrief(briefCall({ role: builtinRoles('')[1], idea: '我想写云原生稳定性。\n第二行', agentPreset: 'researcher' }));
    expect(onAgent).toHaveBeenCalledWith(h.created[0].handle.agent);
    expect(launched.agentPreset).toBe('researcher');
    expect(launched.sessionId).toBe(h.created[0].options.sessionId);
    expect(h.created[0].handle.agent.whenIdle).not.toHaveBeenCalled();
    expect(h.disposeCount()).toBe(0);
    const creation = h.created[0].options;
    expect(creation.meta).toEqual({ cwd: path.join(dir, 'sessions', creation.sessionId), agentPreset: 'researcher' });
    expect(creation.agentOptions).toEqual({ provider: 'provider-a', model: 'model-a' });
    expect(h.sections).toHaveLength(1);
    expect(h.sections[0].name).toBe('creator-studio:session-context');
    expect(h.sections[0].text).toContain('任务书会话');
    expect(h.sections[0].text).toContain(BRIEF_SAVE_TOOL_NAME);
    expect(h.followups).toHaveLength(1);
    expect(h.followups[0]).toMatchObject({ role: 'user', source: { kind: 'creator-studio' } });
    const text = h.followups[0].content[0].text;
    expect(text).toContain('我想写云原生稳定性');
    expect(text).toContain('## 领域 Bot：云原生技术');
    expect(text).toContain('## 已绑定的 Skill（stable）');
    expect(text).toContain('## 本次指定的交付平台');
    expect(text).toContain('X thread');
    expect(text).toContain(BRIEF_SAVE_TOOL_NAME);
    expect(text).toContain('不要自行启动执行会话');
    expect(h.titles[0].session).toBe(h.created[0].handle.agent.session);
    expect(h.titles[0].title).toBe('云原生技术 · 任务书 · 我想写云原生稳定性。');
  });

  it('uses the default preset for briefs and tolerates a broken title service or missing header id', async () => {
    const dir = await tempDir();
    const h = harness({ renameError: new Error('rename unavailable'), noHeader: true, noTitleService: true });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const launched = await bridge.launchBrief(briefCall({ idea: '', agentPreset: null }));
    expect(launched.sessionId).toBe(h.created[0].options.sessionId);
    expect(launched.agentPreset).toBe('default-preset');
    expect(h.titles).toHaveLength(0);
    expect(h.sections[0].text).toContain('任务书会话');

    const withBrokenRename = harness({ renameError: new Error('rename unavailable') });
    const launched2 = await createDshAgentSessionBridge(withBrokenRename.services, { rootDir: dir })!.launchBrief(briefCall({ idea: '   ' }));
    expect(launched2.sessionId).toBeTruthy();
    expect(withBrokenRename.titles[0].title).toBe('大模型研究 · 任务书');
  });

  it('maps brief launch setup/start failures and disposes only when the follow-up fails', async () => {
    const dir = await tempDir();
    await expect(createDshAgentSessionBridge(harness({ resolveError: new Error('no preset') }).services, { rootDir: dir })!.launchBrief(briefCall())).rejects.toMatchObject({ code: 'AGENT_PRESET_UNAVAILABLE' });
    await expect(createDshAgentSessionBridge(harness({ createError: new Error('create failed') }).services, { rootDir: dir })!.launchBrief(briefCall())).rejects.toMatchObject({ code: 'SESSION_CREATE_FAILED' });
    const failed = harness({ followupError: new Error('inbox closed') });
    await expect(createDshAgentSessionBridge(failed.services, { rootDir: dir })!.launchBrief(briefCall())).rejects.toMatchObject({ code: 'SESSION_START_FAILED', message: expect.stringContaining('inbox closed') });
    expect(failed.disposeCount()).toBe(1);

    const failedWithBadDispose = harness({ followupError: new Error('inbox closed'), disposeError: new Error('dispose failed') });
    await expect(createDshAgentSessionBridge(failedWithBadDispose.services, { rootDir: dir })!.launchBrief(briefCall())).rejects.toMatchObject({ code: 'SESSION_START_FAILED' });
    expect(failedWithBadDispose.disposeCount()).toBe(1);
  });

  it('launches execution with the short mounted prompt even when the preset lacks native skill plugins', async () => {
    const dir = await tempDir();
    const h = harness({ neverIdle: true });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const base = briefCall({ role: builtinRoles('')[0], agentPreset: 'researcher' });
    const stable = base.skills.map(skill => skill.id === 'skill-source-check' ? { ...skill, draft: 'PUBLIC DRAFT SHOULD NOT BE USED' } : skill);
    const launched = await bridge.launchExecution({
      ...base,
      skills: stable,
      brief: { title: '上下文工程的三条边界', content: '## 背景\n只使用已确认的任务书内容。' },
      briefFile: '/tmp/creator-studio/briefs/c2.md',
    });
    expect(launched.sessionId).toBeTruthy();
    expect(h.disposeCount()).toBe(0);
    expect(h.followups[0]).toMatchObject({ role: 'user', source: { kind: 'creator-studio' } });
    const text = h.followups[0].content[0].text;
    expect(text).toContain('# 开始执行');
    expect(text).toContain('/tmp/creator-studio/briefs/c2.md');
    expect(text).toContain('请完整阅读任务书文件');
    expect(text).toContain('当前工作目录的 `.dsh/skills/<slug>/SKILL.md`');
    expect(text).toContain(EXECUTION_COMPLETE_TOOL_NAME);
    expect(text).not.toContain('只使用已确认的任务书内容');
    expect(text).not.toContain('## 领域 Bot：大模型研究');
    expect(text).not.toContain('## 已绑定的 Skill（stable）');
    expect(text).not.toContain('一条事实对应至少一个来源卡');
    expect(text).not.toContain('## 本次要交付的平台');
    expect(text).not.toContain('PUBLIC DRAFT SHOULD NOT BE USED');
    const cwd = path.join(dir, 'sessions', launched.sessionId);
    const source = stable.find(skill => skill.id === 'skill-source-check')!;
    expect(await readFile(path.join(cwd, '.dsh', 'skills', 'source-check', 'SKILL.md'), 'utf8'))
      .toContain(source.versions.find(version => version.version === source.stableVersion)!.files.find(file => file.path === 'SKILL.md')!.content.split('\n')[0]);
    expect(h.titles[0].title).toBe('大模型研究 · 执行 · 上下文工程的三条边界');
    expect(h.sections[0].text).toContain('完整阅读任务书文件并直接按任务书执行');
    expect(h.sections[0].text).toContain(EXECUTION_COMPLETE_TOOL_NAME);
    expect(h.sections[0].text).toContain('大模型研究');
  });

  it('falls back to the inline execution prompt only when the Skill folders cannot be mounted', async () => {
    const dir = await tempDir();
    const h = enableNativeSkills(harness({ neverIdle: true }));
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const base = briefCall({ role: builtinRoles('')[0], agentPreset: 'researcher' });
    const missingStable = { ...base.skills[0], stableVersion: 999 };
    const launched = await bridge.launchExecution({
      ...base,
      skills: [missingStable],
      brief: { title: '回退任务书', content: '回退时仍需可独立执行的任务书正文。' },
      briefFile: '/tmp/fallback-not-used.md',
    });
    const text = h.followups[0].content[0].text;
    expect(text).toContain('### 回退任务书');
    expect(text).toContain('回退时仍需可独立执行的任务书正文');
    expect(text).toContain('## 已绑定的 Skill（stable）');
    expect(text).toContain('（这个 Skill 当前没有正文。）');
    expect(text).toContain('## 本次要交付的平台');
    expect(text).toContain('小红书图文');
    expect(text).toContain(EXECUTION_COMPLETE_TOOL_NAME);
    expect(text).not.toContain('当前工作目录的 `.dsh/skills/<slug>/SKILL.md`');
    await expect(access(path.join(dir, 'sessions', launched.sessionId, '.dsh', 'skills'))).rejects.toThrow();
  });

  it('launches Skill authoring sessions for a new Skill and an existing Skill with tool guidance', async () => {
    const dir = await tempDir();
    const h = harness({ neverIdle: true });
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const base = briefCall();
    const created = await bridge.launchSkillAuthoring({ agentPreset: null });
    expect(created.sessionId).toBeTruthy();
    expect(h.created[0].options.agentOptions).toEqual({ provider: 'default-provider', model: 'default-model', reasoningEffort: 'max' });
    expect(h.titles[0].title).toBe('新建 Skill');
    expect(h.sections[0].text).toContain(SKILL_SAVE_TOOL_NAME);
    expect(h.sections[0].text).toContain('第一次保存不要传 skillId');
    expect(h.followups[0].content[0].text).toContain('我想创建一个新的 Skill');
    expect(h.followups[0].content[0].text).toContain(SKILL_SAVE_TOOL_NAME);
    expect(h.followups[0].content[0].text).toContain('第一次保存不要传 skillId');
    expect(h.followups[0]).toMatchObject({ role: 'user', source: { kind: 'creator-studio' } });

    const existing = await bridge.launchSkillAuthoring({ skill: base.skills[0] });
    expect(h.currentSelection).toHaveBeenCalledTimes(2);
    expect(h.created[1].options.agentOptions).toEqual({ provider: 'default-provider', model: 'default-model', reasoningEffort: 'max' });
    expect(h.titles[1].title).toBe('Skill 迭代 · 来源核查');
    expect(h.sections[1].text).toContain('skill-source-check');
    expect(h.followups[1].content[0].text).toContain('我想继续迭代 Skill「来源核查」');
    expect(h.followups[1].content[0].text).toContain('当前 stable：');
    expect(h.followups[1].content[0].text).toContain('链接要保留原始标题');
    expect(h.followups[1].content[0].text).toContain(SKILL_SAVE_TOOL_NAME);
    expect(h.followups[1]).toMatchObject({ role: 'user', source: { kind: 'creator-studio' } });
    expect(h.disposeCount()).toBe(0);
  });

  it('admits image and file attachments into both brief and execution first messages', async () => {
    const dir = await tempDir();
    const h = harness({ neverIdle: true });
    const admitPromptContent = vi.fn(async (content: any[]) => content.map(part => part.type === 'image' ? { type: 'image', attachment: part.attachment } : part));
    h.services.attachments = { admitPromptContent };
    const bridge = createDshAgentSessionBridge(h.services, { rootDir: dir })!;
    const attachments = [
      {
        id: 'att-img', kind: 'image', name: '参考图.png', mediaType: 'image/png', uploadBytes: 1234, createdAt: '2026-03-03T08:00:00.000Z',
        image: { attachmentId: 'sha256:abc', mediaType: 'image/png', bytes: 900, width: 800, height: 600, name: '参考图.png' },
      },
      {
        id: 'att-file', kind: 'file', name: '资料.txt', mediaType: 'text/plain', uploadBytes: 42, createdAt: '2026-03-03T08:00:00.000Z',
        file: { attachmentId: 'sha256:def', name: '资料.txt', bytes: 42 },
      },
    ] as any;
    await bridge.launchBrief(briefCall({ attachments }));
    expect(admitPromptContent).toHaveBeenCalledTimes(1);
    expect(admitPromptContent.mock.calls[0][0]).toEqual([
      { type: 'text', text: expect.stringContaining('## 本次附件（2）') },
      { type: 'image', attachment: attachments[0].image, encodedBytes: 1234 },
      { type: 'file', attachment: attachments[1].file },
    ]);
    expect(h.followups[0].content[0].text).toContain('参考图.png');
    expect(h.followups[0].content[1]).toEqual({ type: 'image', attachment: attachments[0].image });
    expect(h.followups[0].content[2]).toEqual({ type: 'file', attachment: attachments[1].file });

    await bridge.launchExecution({
      ...briefCall({ attachments }),
      brief: { title: '上下文取舍', content: '结合参考图与资料。' },
      briefFile: '/tmp/creator-studio/briefs/c3.md',
    });
    expect(admitPromptContent).toHaveBeenCalledTimes(2);
    expect(admitPromptContent.mock.calls[1][0][1]).toMatchObject({ type: 'image', attachment: { attachmentId: 'sha256:abc' }, encodedBytes: 1234 });
    expect(h.followups[1].content[0].text).toContain('## 本次附件（2）');
    expect(h.followups[1].content[1]).toEqual({ type: 'image', attachment: attachments[0].image });
    expect(h.followups[1].content[2]).toEqual({ type: 'file', attachment: attachments[1].file });
  });

  it('refuses to launch with attachments when DSH attachment admission is missing or rejects', async () => {
    const dir = await tempDir();
    const attachment = [{
      id: 'att', kind: 'file', name: 'a.txt', mediaType: 'text/plain', uploadBytes: 1, createdAt: '2026-03-03T08:00:00.000Z',
      file: { attachmentId: 'sha256:aaa', name: 'a.txt', bytes: 1 },
    }] as any;
    const missing = harness({ neverIdle: true });
    const missingBridge = createDshAgentSessionBridge(missing.services, { rootDir: dir })!;
    await expect(missingBridge.launchBrief(briefCall({ attachments: attachment }))).rejects.toMatchObject({ code: 'ATTACHMENTS_UNAVAILABLE' });
    expect(missing.created).toHaveLength(0);

    const rejecting = harness({ neverIdle: true });
    rejecting.services.attachments = { admitPromptContent: vi.fn(async () => { throw new Error('too many images'); }) };
    const rejectingBridge = createDshAgentSessionBridge(rejecting.services, { rootDir: dir })!;
    await expect(rejectingBridge.launchExecution({ ...briefCall({ attachments: attachment }), brief: { title: 't', content: 'c' }, briefFile: '/tmp/c.md' }))
      .rejects.toMatchObject({ code: 'ATTACHMENTS_UNAVAILABLE', message: expect.stringContaining('too many images') });
    expect(rejecting.created).toHaveLength(0);
  });
});
