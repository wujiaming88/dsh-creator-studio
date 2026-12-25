import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import type { ChannelPack, CreationAttachment, RoleProfile, Skill, TaskBrief, TokenUsage } from '../shared/types';
import type { AttachmentBridge } from './attachments';
import {
  buildBriefPrompt,
  buildBriefSystemPrompt,
  buildExecutionPrompt,
  buildExecutionFallbackPrompt,
  buildSkillAuthoringPrompt,
  buildSkillAuthoringSystemPrompt,
} from './session-prompt';
import { mountBotSkills } from './skill-mount';
import { EXECUTION_COMPLETE_TOOL_NAME } from '../shared/constants';

/**
 * One complete DSH Agent Session turn used by Skill A/B comparison. The plugin
 * passes complete system and user context; DSH owns model routing, tools and
 * session persistence under the selected Agent preset.
 */
export interface AgentSessionCall {
  /** Plugin-level intent label used by local test bridges and diagnostics; DSH does not interpret it. */
  task?: 'skill-a' | 'skill-b' | 'skill-judge';
  /** Explicit preset id from the selected role, or null/undefined for the DSH default preset. */
  agentPreset?: string | null;
  /** Omitted with `model`; the bridge resolves DSH's current default model before creating the session. */
  provider?: string;
  model?: string;
  /** Adapter-owned reasoning effort for this exact model route. */
  reasoningEffort?: string;
  system: string;
  user: string;
  maxTokens?: number;
}

export interface AgentSessionResult {
  sessionId: string;
  text: string;
  usage?: TokenUsage;
  agentPreset?: string;
  durationMs?: number;
}

export interface BriefLaunchCall {
  idea: string;
  role: RoleProfile;
  skills: Skill[];
  channels: ChannelPack[];
  /** User uploads admitted by DSH, replayed as image / file content blocks. */
  attachments?: CreationAttachment[];
  /** Omitted with `model`; the bridge resolves DSH's current default model at launch time. */
  provider?: string;
  model?: string;
  /** Adapter-owned reasoning effort configured on the Bot. */
  reasoningEffort?: string;
  agentPreset?: string | null;
}

export interface ExecutionLaunchCall extends BriefLaunchCall {
  brief: Pick<TaskBrief, 'title' | 'content'>;
  /** Confirmed task brief Markdown file; the execution message points here. */
  briefFile: string;
}

export interface SkillAuthoringLaunchCall {
  skill?: Skill;
  /** Skill authoring uses DSH's default model and reasoning effort. */
  agentPreset?: string | null;
  /** Initial user demand relayed by the main Bot for an orchestrated authoring session. */
  request?: string;
}

export interface NativeSessionLaunch {
  sessionId: string;
  agentPreset: string | null;
}

export interface MainSessionCall {
  /** Existing main-Bot session to resume. Omit to create a fresh persistent main session. */
  sessionId?: string;
  provider?: string;
  model?: string;
  reasoningEffort?: string;
  systemText: string;
  greeting: string;
  /** Composer attachments carried by the first message of a fresh main session. */
  attachments?: CreationAttachment[];
}

export interface MainSessionLaunch extends NativeSessionLaunch {
  resumed: boolean;
}

export interface SessionIdleEvent {
  kind: 'idle' | 'error' | 'aborted';
  text?: string;
  message?: string;
}

/** Injectable boundary used by host tests and the real DSH Agent Session adapter. */
export interface AgentSessionBridge {
  run(call: AgentSessionCall): Promise<AgentSessionResult>;
  /** Create the durable task-brief session, enqueue its first turn, and return immediately. */
  launchBrief(call: BriefLaunchCall): Promise<NativeSessionLaunch>;
  /** Create the execution session from the user-confirmed task brief. */
  launchExecution(call: ExecutionLaunchCall): Promise<NativeSessionLaunch>;
  /** Create a native DSH session where the Agent authors a Skill through the save tool. */
  launchSkillAuthoring(call: SkillAuthoringLaunchCall): Promise<NativeSessionLaunch>;
  /** Create or resume the one persistent main-Bot session. */
  launchMain?(call: MainSessionCall): Promise<MainSessionLaunch>;
  /** Send a Host-originated message to a live native session; false when no live agent exists. */
  followup?(sessionId: string, text: string, attachments?: CreationAttachment[]): Promise<boolean>;
  /** Submit Host-originated steering for the nearest step boundary of a live native session. */
  steer?(sessionId: string, text: string, attachments?: CreationAttachment[]): Promise<boolean>;
  /** Observe one worker turn ending; used for questions, failures and quiet stops. */
  watch?(sessionId: string, listener: (event: SessionIdleEvent) => void): () => void;
  /** Apply a main-Bot model route to an already live session when DSH supports it. */
  selectModel?(sessionId: string, route: { provider?: string; model?: string; reasoningEffort?: string }): Promise<boolean>;
}

export class AgentSessionError extends Error {
  readonly code: string;

  constructor(message: string, code = 'SESSION_FAILED') {
    super(message);
    this.name = 'AgentSessionError';
    this.code = code;
  }
}

interface DshAgentServices {
  agents?: any;
  agentPresets?: any;
  sessionTitle?: any;
  attachments?: AttachmentBridge | null;
  /** DSH's deployment default model selection; read on every launch without a Bot route. */
  agentDefaultModel?: { currentSelection?: () => unknown } | null;
}

const NATIVE_SKILL_MODULES = [
  '@deepseek-ai/dsh-skill-filesystem',
  '@deepseek-ai/dsh-tool-skill',
] as const;

/**
 * Only replace the inline Skill prompt when this preset actually composes
 * DSH's filesystem provider and model-facing skill tool. A custom preset can
 * omit either; without both the mounted folders would not reach the model.
 */
function presetSupportsNativeSkills(agentPresets: any, presetId: string): boolean {
  if (typeof agentPresets?.inspectCompositions !== 'function') return false;
  try {
    const compositions = agentPresets.inspectCompositions();
    if (!Array.isArray(compositions)) return false;
    return compositions
      .filter((entry: any) => entry?.id === presetId)
      .some((entry: any) => NATIVE_SKILL_MODULES.every((moduleName: string) =>
        Array.isArray(entry.modules) && entry.modules.some((module: any) => module?.moduleName === moduleName)));
  } catch {
    return false;
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function textOf(content: unknown): string {
  if (!Array.isArray(content)) return '';
  return content
    .filter((block: any) => block?.type === 'text' && typeof block.text === 'string')
    .map((block: any) => block.text)
    .join('');
}

function addUsage(total: TokenUsage | undefined, next: any): TokenUsage | undefined {
  if (!next) return total;
  const inputTokens = Number(next.inputTokens ?? 0);
  const outputTokens = Number(next.outputTokens ?? 0);
  if (!Number.isFinite(inputTokens) || !Number.isFinite(outputTokens)) return total;
  const rawTotal = next.totalTokens !== undefined ? Number(next.totalTokens) : inputTokens + outputTokens;
  const totalTokens = Number.isFinite(rawTotal) ? rawTotal : inputTokens + outputTokens;
  const baseInput = total?.inputTokens ?? 0;
  const baseOutput = total?.outputTokens ?? 0;
  const baseTotal = total?.totalTokens ?? (baseInput + baseOutput);
  return {
    inputTokens: baseInput + inputTokens,
    outputTokens: baseOutput + outputTokens,
    totalTokens: baseTotal + totalTokens,
  };
}

function failureMessage(reason: any): string {
  const failure = reason?.error ?? reason?.failure ?? reason;
  return String(failure?.message ?? failure?.reason ?? '未知错误');
}

function shorten(text: string, max = 24): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function titleForBrief(role: RoleProfile, idea: string): string {
  const firstLine = idea.split(/\r?\n/).map(line => line.trim()).find(Boolean) ?? '';
  return firstLine ? `${role.name} · 任务书 · ${shorten(firstLine)}` : `${role.name} · 任务书`;
}

function titleForExecution(role: RoleProfile, title: string): string {
  return `${role.name} · 执行 · ${shorten(title.trim())}`;
}

/**
 * Build DSH AgentOptions from an already-resolved route. Every DSH session
 * must name a provider and model; callers without an explicit Bot route
 * resolve DSH's current `agentDefaultModel` selection before calling this.
 */
function agentOptionsFor(
  route: { provider?: string; model?: string; reasoningEffort?: string },
  extras: { maxTokens?: number } = {},
): Record<string, unknown> | undefined {
  const options: Record<string, unknown> = {};
  if (route.provider && route.model) {
    options.provider = route.provider;
    options.model = route.model;
    if (route.reasoningEffort) options.reasoningEffort = route.reasoningEffort;
  }
  if (extras.maxTokens) options.maxTokens = extras.maxTokens;
  return Object.keys(options).length ? options : undefined;
}

/**
 * Build the real DSH Agent Session boundary. `run` is the blocking one-shot
 * used by Skill A/B; `launchCreation` / `launchSkillAuthoring` create durable
 * native sessions, enqueue one first turn and return immediately. Live handles
 * stay attached to the plugin scope so the user can keep chatting in the
 * native DSH UI; the full role / Skill / channel context is in the first
 * durable user message, so it also survives a later resume or DSH restart.
 */
export function createDshAgentSessionBridge(
  services: DshAgentServices,
  options: { rootDir: string; now?: () => number; onAgent?: (agent: any) => void },
): AgentSessionBridge | null {
  const { agents, agentPresets, sessionTitle } = services;
  if (
    !agents || typeof agents.create !== 'function'
    || !agentPresets || typeof agentPresets.resolve !== 'function' || typeof agentPresets.mount !== 'function'
  ) return null;
  const clock = options.now ?? Date.now;
  const live = new Map<string, any>();

  function notifyAgent(agent: any): void {
    options.onAgent?.(agent);
  }

  /** Read the live DSH default model selection. Never write it back to Studio data. */
  function defaultModelRoute(): { provider: string; model: string; reasoningEffort?: string } {
    let selection: any;
    try {
      selection = typeof services.agentDefaultModel?.currentSelection === 'function'
        ? services.agentDefaultModel.currentSelection()
        : undefined;
    } catch (error) {
      throw new AgentSessionError(`无法读取 DSH 默认模型：${errorMessage(error)}`, 'MODEL_UNAVAILABLE');
    }
    const provider = typeof selection?.provider === 'string' ? selection.provider.trim() : '';
    const model = typeof selection?.model === 'string' ? selection.model.trim() : '';
    if (!provider || !model) {
      throw new AgentSessionError('DSH 未配置默认模型。请先在 DSH 设置中选择默认模型，或为这个 Bot 配置模型。', 'MODEL_UNAVAILABLE');
    }
    const reasoningEffort = typeof selection?.reasoningEffort === 'string' ? selection.reasoningEffort.trim() : '';
    return { provider, model, ...(reasoningEffort ? { reasoningEffort } : {}) };
  }

  function resolvedAgentOptions(
    route: { provider?: string; model?: string; reasoningEffort?: string },
    extras: { maxTokens?: number } = {},
  ): Record<string, unknown> | undefined {
    const selected = route.provider && route.model ? route : defaultModelRoute();
    return agentOptionsFor(selected, extras);
  }

  async function promptContent(userText: string, attachments: CreationAttachment[] | undefined): Promise<unknown[]> {
    const content: any[] = [{ type: 'text', text: userText }];
    for (const attachment of attachments ?? []) {
      if (attachment.kind === 'image' && attachment.image) {
        content.push({
          type: 'image',
          attachment: attachment.image,
          encodedBytes: Math.max(1, attachment.uploadBytes),
        });
      } else if (attachment.kind === 'file' && attachment.file) {
        content.push({ type: 'file', attachment: attachment.file });
      }
    }
    if (content.length === 1) return content;
    if (!services.attachments) {
      throw new AgentSessionError('DSH 附件服务当前不可用，无法发送已上传的附件。', 'ATTACHMENTS_UNAVAILABLE');
    }
    try {
      return await services.attachments.admitPromptContent(content);
    } catch (error) {
      throw new AgentSessionError(`无法发送已上传的附件：${errorMessage(error)}`, 'ATTACHMENTS_UNAVAILABLE');
    }
  }

  async function resolvePreset(requested: string | null | undefined): Promise<string> {
    let presetId = '';
    try {
      const resolved = await agentPresets.resolve(requested || undefined);
      presetId = String(resolved?.id ?? '');
    } catch (error) {
      throw new AgentSessionError(`无法解析 Bot 绑定的 Agent preset：${errorMessage(error)}`, 'AGENT_PRESET_UNAVAILABLE');
    }
    if (!presetId) throw new AgentSessionError('DSH 没有返回可用的 Agent preset。', 'AGENT_PRESET_UNAVAILABLE');
    return presetId;
  }

  async function makeWorkingDirectory(sessionId: string): Promise<string> {
    const cwd = path.join(options.rootDir, 'sessions', sessionId);
    try {
      await mkdir(cwd, { recursive: true });
    } catch (error) {
      throw new AgentSessionError(`无法创建会话工作目录：${errorMessage(error)}`, 'SESSION_CREATE_FAILED');
    }
    return cwd;
  }

  /**
   * Create the native session and enqueue its first user message. The handle is
   * intentionally kept live: disposing it during a turn would cancel the task.
   */
  async function launchNative(input: {
    agentPreset?: string | null;
    provider?: string;
    model?: string;
    reasoningEffort?: string;
    systemText: string;
    userText: string;
    /** Native prompt (name/description list + load instruction) when native mounting succeeds. */
    nativeUserText?: string;
    /** Short prompt used when Skill files were mounted but this preset has no native skill tool. */
    mountedUserText?: string;
    /** Bot-bound Skills to mount as project Skills in this fresh session cwd. */
    nativeSkills?: Skill[];
    /** Execution always mounts Skill files; briefs keep the native-capability gate. */
    mountPolicy?: 'native' | 'always';
    title: string;
    attachments?: CreationAttachment[];
  }): Promise<NativeSessionLaunch> {
    const presetId = await resolvePreset(input.agentPreset);
    const agentOptions = resolvedAgentOptions(input);
    const requestedId = `creator-studio-${randomUUID()}`;
    const cwd = await makeWorkingDirectory(requestedId);
    let userText = input.userText;
    const nativeSupported = presetSupportsNativeSkills(agentPresets, presetId);
    let skillsMounted = true;
    if (input.nativeSkills?.length) {
      const shouldMount = input.mountPolicy === 'always' || nativeSupported;
      skillsMounted = shouldMount ? Boolean(await mountBotSkills(cwd, input.nativeSkills)) : false;
    }
    if (input.nativeUserText && nativeSupported && skillsMounted) {
      userText = input.nativeUserText;
    } else if (input.mountedUserText && skillsMounted) {
      userText = input.mountedUserText;
    }
    const content = await promptContent(userText, input.attachments);
    let handle: any = null;
    try {
      handle = await agents.create({
        sessionId: requestedId,
        meta: { cwd, agentPreset: presetId },
        ...(agentOptions ? { agentOptions } : {}),
        setup: async (agentCtx: any) => {
          await agentPresets.mount(agentCtx, presetId);
          const systemPrompt = agentCtx.get?.('systemPrompt') ?? agentCtx.systemPrompt;
          if (!systemPrompt || typeof systemPrompt.section !== 'function') throw new Error('DSH 未提供 systemPrompt 服务');
          systemPrompt.section({ name: 'creator-studio:session-context', order: 450, text: input.systemText });
        },
      });
    } catch (error) {
      throw new AgentSessionError(`无法创建 DSH Agent Session：${errorMessage(error)}`, 'SESSION_CREATE_FAILED');
    }
    notifyAgent(handle?.agent);

    let sessionId = requestedId;
    try {
      sessionId = String(handle.agent?.session?.header?.id ?? handle.agent?.id ?? requestedId);
      live.set(sessionId, handle);
      handle.agent.followup({
        id: randomUUID(),
        role: 'user',
        source: { kind: 'creator-studio' },
        content,
      });
    } catch (error) {
      live.delete(sessionId);
      if (handle && typeof handle.dispose === 'function') {
        try {
          await handle.dispose();
        } catch {
          // Cleanup is best-effort; surface the follow-up error below.
        }
      }
      throw new AgentSessionError(`无法启动 DSH 会话首轮：${errorMessage(error)}`, 'SESSION_START_FAILED');
    }

    if (sessionTitle && typeof sessionTitle.rename === 'function') {
      try {
        await sessionTitle.rename(handle.agent.session, input.title);
      } catch {
        // A title is a convenience; the session is already created and running.
      }
    }
    return { sessionId, agentPreset: presetId };
  }

  return {
    async run(call: AgentSessionCall): Promise<AgentSessionResult> {
      const started = clock();
      const presetId = await resolvePreset(call.agentPreset);
      const agentOptions = resolvedAgentOptions(call, { maxTokens: call.maxTokens });
      const requestedId = `creator-studio-${randomUUID()}`;
      const cwd = await makeWorkingDirectory(requestedId);

      let handle: any = null;
      try {
        handle = await agents.create({
          sessionId: requestedId,
          meta: { cwd, agentPreset: presetId },
          ...(agentOptions ? { agentOptions } : {}),
          setup: async (agentCtx: any) => {
            await agentPresets.mount(agentCtx, presetId);
            const systemPrompt = agentCtx.get?.('systemPrompt') ?? agentCtx.systemPrompt;
            if (!systemPrompt || typeof systemPrompt.section !== 'function') throw new Error('DSH 未提供 systemPrompt 服务');
            systemPrompt.section({ name: 'creator-studio:session-context', order: 450, text: call.system });
          },
        });
      } catch (error) {
        throw new AgentSessionError(`无法创建 DSH Agent Session：${errorMessage(error)}`, 'SESSION_CREATE_FAILED');
      }
      notifyAgent(handle?.agent);

      try {
        const baseSeq = Number(handle.agent?.session?.seq ?? 0);
        handle.agent.followup({
          id: randomUUID(),
          role: 'user',
          content: [{ type: 'text', text: call.user }],
          source: { kind: 'creator-studio' },
        });
        await handle.agent.whenIdle();

        const events = await handle.agent.session.readEvents(baseSeq) as any[];
        let lastText = '';
        let usage: TokenUsage | undefined;
        for (const event of events) {
          if (event?.type === 'assistant/message') {
            const text = textOf(event.data?.message?.content);
            if (text.trim()) lastText = text;
            usage = addUsage(usage, event.data?.usage);
          }
          if (event?.type === 'turn/end') {
            const reason = event.data?.reason;
            if (reason?.kind === 'error') {
              throw new AgentSessionError(`DSH Agent Session 运行失败：${failureMessage(reason)}`, 'SESSION_FAILED');
            }
            if (reason?.kind === 'aborted' || reason?.kind === 'interrupted') {
              throw new AgentSessionError('DSH Agent Session 已中止。', 'SESSION_ABORTED');
            }
          }
        }
        if (!lastText.trim()) throw new AgentSessionError('DSH Agent Session 没有返回可用文本。', 'EMPTY_RESPONSE');
        return {
          sessionId: String(handle.agent.session.header?.id ?? handle.agent.id ?? requestedId),
          text: lastText,
          ...(usage ? { usage } : {}),
          agentPreset: presetId,
          durationMs: Math.max(0, clock() - started),
        };
      } catch (error) {
        if (error instanceof AgentSessionError) throw error;
        throw new AgentSessionError(`DSH Agent Session 调用失败：${errorMessage(error)}`, 'SESSION_FAILED');
      } finally {
        if (handle && typeof handle.dispose === 'function') {
          try {
            await handle.dispose();
          } catch {
            // The result is already captured; a teardown warning must not turn it into a failed turn.
          }
        }
      }
    },

    async launchBrief(call: BriefLaunchCall): Promise<NativeSessionLaunch> {
      return launchNative({
        agentPreset: call.agentPreset,
        ...(call.provider ? { provider: call.provider } : {}),
        ...(call.model ? { model: call.model } : {}),
        ...(call.reasoningEffort ? { reasoningEffort: call.reasoningEffort } : {}),
        systemText: buildBriefSystemPrompt(),
        userText: buildBriefPrompt(call),
        ...(call.skills.length ? { nativeUserText: buildBriefPrompt(call, { nativeSkills: true }), nativeSkills: call.skills } : {}),
        title: titleForBrief(call.role, call.idea),
        attachments: call.attachments,
      });
    },

    async launchExecution(call: ExecutionLaunchCall): Promise<NativeSessionLaunch> {
      const systemText = [
        `你是雕龙阁的领域 Bot「${call.role.name}」。`,
        '请完整阅读任务书文件并直接按任务书执行；任务书点名使用的 Skill 先加载再使用。',
        `全部交付物完成并自检后，调用 \`${EXECUTION_COMPLETE_TOOL_NAME}\` 标记本次创作完成，并在 \`deliverables\` 中登记用户真正需要下载的实际交付文件相对路径（如 "笔记定稿.md"、"images/01-cover.png"）；不要包含 .work、.dsh、node_modules、过程脚本、依赖、临时文件或日志。未完成前不要调用。主 Bot 对话会直接展示这些文件的预览 / 下载入口。`,
      ].join('');
      const promptInput = { briefFile: call.briefFile, ...(call.attachments?.length ? { attachments: call.attachments } : {}) };
      const hasBoundSkills = call.skills.length > 0;
      return launchNative({
        agentPreset: call.agentPreset,
        ...(call.provider ? { provider: call.provider } : {}),
        ...(call.model ? { model: call.model } : {}),
        ...(call.reasoningEffort ? { reasoningEffort: call.reasoningEffort } : {}),
        systemText,
        userText: buildExecutionFallbackPrompt(call),
        mountedUserText: buildExecutionPrompt(promptInput, hasBoundSkills ? { skillFilesAvailable: true } : {}),
        nativeUserText: buildExecutionPrompt(promptInput, hasBoundSkills ? { nativeSkills: true } : {}),
        nativeSkills: call.skills,
        mountPolicy: 'always',
        title: titleForExecution(call.role, call.brief.title),
        attachments: call.attachments,
      });
    },

    async launchSkillAuthoring(call: SkillAuthoringLaunchCall): Promise<NativeSessionLaunch> {
      const instructions = buildSkillAuthoringSystemPrompt(call.skill);
      const requestBlock = call.request ? `\n\n---\n\n## 用户需求（由主 Bot 转达）\n${call.request}` : '';
      return launchNative({
        agentPreset: call.agentPreset,
        systemText: instructions,
        userText: `${buildSkillAuthoringPrompt({ ...(call.skill ? { skill: call.skill } : {}) })}\n\n---\n\n## Skill 创作协作说明\n${instructions}${requestBlock}`,
        title: call.skill ? `Skill 迭代 · ${call.skill.name}` : '新建 Skill',
      });
    },

    async launchMain(call: MainSessionCall): Promise<MainSessionLaunch> {
      if (call.sessionId) {
        const sessionId = call.sessionId;
        let handle: any = live.get(sessionId);
        if (!handle) {
          const existingAgent = typeof agents.get === 'function' ? agents.get(sessionId) : undefined;
          if (existingAgent) handle = { agent: existingAgent };
        }
        if (!handle) {
          if (typeof agents.resume !== 'function') {
            throw new AgentSessionError('当前 DSH 不支持恢复主 Bot 会话，请重新创建主 Bot。', 'SESSION_RESUME_FAILED');
          }
          const presetId = await resolvePreset(null);
          const agentOptions = resolvedAgentOptions(call);
          try {
            handle = await agents.resume({
              resumeSessionId: sessionId,
              ...(agentOptions ? { agentOptions } : {}),
              setup: async (agentCtx: any) => {
                await agentPresets.mount(agentCtx, presetId);
                const systemPrompt = agentCtx.get?.('systemPrompt') ?? agentCtx.systemPrompt;
                if (!systemPrompt || typeof systemPrompt.section !== 'function') throw new Error('DSH 未提供 systemPrompt 服务');
                systemPrompt.section({ name: 'creator-studio:main-context', order: 450, text: call.systemText });
              },
            });
          } catch (error) {
            throw new AgentSessionError(`无法恢复主 Bot 会话：${errorMessage(error)}`, 'SESSION_RESUME_FAILED');
          }
          live.set(sessionId, handle);
        }
        notifyAgent(handle?.agent);
        try {
          if (call.provider && call.model && typeof handle.agent?.model?.select === 'function') {
            handle.agent.model.select({
              provider: call.provider,
              model: call.model,
              ...(call.reasoningEffort ? { reasoningEffort: call.reasoningEffort } : {}),
            });
          }
        } catch {
          // The stored route still applies the next time a fresh main session is created.
        }
        return {
          sessionId: String(handle.agent?.session?.header?.id ?? handle.agent?.id ?? sessionId),
          agentPreset: handle.agent?.session?.header?.agentPreset ?? null,
          resumed: true,
        };
      }
      const result = await launchNative({
        agentPreset: null,
        ...(call.provider ? { provider: call.provider } : {}),
        ...(call.model ? { model: call.model } : {}),
        ...(call.reasoningEffort ? { reasoningEffort: call.reasoningEffort } : {}),
        systemText: call.systemText,
        userText: call.greeting,
        ...(call.attachments?.length ? { attachments: call.attachments } : {}),
        title: '雕龙阁 · 主 Bot',
      });
      return { ...result, resumed: false };
    },

    async followup(sessionId: string, text: string, attachments?: CreationAttachment[]): Promise<boolean> {
      const handle = live.get(sessionId);
      const agent = handle?.agent ?? (typeof agents.get === 'function' ? agents.get(sessionId) : undefined);
      if (!agent || typeof agent.followup !== 'function') return false;
      notifyAgent(agent);
      try {
        const content = await promptContent(text, attachments);
        agent.followup({
          id: randomUUID(),
          role: 'user',
          source: { kind: 'creator-studio' },
          content,
        });
        return true;
      } catch {
        return false;
      }
    },

    async steer(sessionId: string, text: string, attachments?: CreationAttachment[]): Promise<boolean> {
      const handle = live.get(sessionId);
      const agent = handle?.agent ?? (typeof agents.get === 'function' ? agents.get(sessionId) : undefined);
      if (!agent || typeof agent.steer !== 'function') return false;
      notifyAgent(agent);
      try {
        const content = await promptContent(text, attachments);
        agent.steer({
          id: randomUUID(),
          role: 'user',
          source: { kind: 'creator-studio' },
          content,
        });
        return true;
      } catch {
        return false;
      }
    },

    watch(sessionId: string, listener: (event: SessionIdleEvent) => void): () => void {
      const handle = live.get(sessionId);
      const agent = handle?.agent ?? (typeof agents.get === 'function' ? agents.get(sessionId) : undefined);
      if (!agent) return () => {};
      let active = true;
      const currentSeq = Number(agent.session?.seq ?? 0);
      const baseSeq = Math.max(0, Number.isFinite(currentSeq) ? currentSeq - 80 : 0);
      void (async () => {
        try {
          await agent.whenIdle();
          if (!active) return;
          let events: any[] = [];
          try {
            events = typeof agent.session?.readEvents === 'function' ? await agent.session.readEvents(baseSeq) : [];
          } catch {
            events = [];
          }
          let text = '';
          let failure = '';
          let aborted = false;
          for (const event of events) {
            if (event?.type === 'assistant/message') {
              const candidate = textOf(event.data?.message?.content);
              if (candidate.trim()) text = candidate;
            }
            if (event?.type === 'turn/end') {
              const reason = event.data?.reason;
              if (reason?.kind === 'error') failure = failureMessage(reason);
              else if (reason?.kind === 'aborted' || reason?.kind === 'interrupted') aborted = true;
            }
          }
          if (!active) return;
          if (failure) listener({ kind: 'error', message: failure });
          else if (aborted) listener({ kind: 'aborted' });
          else listener({ kind: 'idle', text });
        } catch (error) {
          if (active) listener({ kind: 'error', message: errorMessage(error) });
        }
      })();
      return () => { active = false; };
    },

    async selectModel(sessionId: string, route: { provider?: string; model?: string; reasoningEffort?: string }): Promise<boolean> {
      const handle = live.get(sessionId);
      const agent = handle?.agent ?? (typeof agents.get === 'function' ? agents.get(sessionId) : undefined);
      if (!agent || typeof agent.model?.select !== 'function' || !route.provider || !route.model) return false;
      try {
        agent.model.select({
          provider: route.provider,
          model: route.model,
          ...(route.reasoningEffort ? { reasoningEffort: route.reasoningEffort } : {}),
        });
        return true;
      } catch {
        return false;
      }
    },
  };
}
