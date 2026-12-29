/** One UTF-8 text file in an Agent Skill folder. Paths are POSIX-relative to the skill root. */
export interface SkillFile {
  /** e.g. SKILL.md, references/source-card-template.md */
  path: string;
  content: string;
}

export interface SkillVersion {
  version: number;
  /** Complete immutable snapshot of the Skill folder (SKILL.md + optional resources). */
  files: SkillFile[];
  note: string;
  createdAt: string;
}

export interface Skill {
  id: string;
  /** Agent Skills `name` and folder name: 1-64 of a-z, 0-9 and single hyphens. Immutable after creation. */
  slug: string;
  /** Studio display title (may be Chinese); not the SKILL.md frontmatter `name`. */
  name: string;
  /** Mirrors the required SKILL.md frontmatter description (what + when). */
  description: string;
  category: string;
  icon: string;
  color: string;
  /** Current editable folder snapshot. A Skill always has SKILL.md at its root. */
  draftFiles: SkillFile[];
  stableVersion: number;
  /** Stable pointer history, oldest first. Rollback walks this stack. */
  stableHistory: number[];
  versions: SkillVersion[];
  updatedAt: string;
}

export interface RoleExecution {
  /** 当前只开放 `dsh`；未来可扩展为其他执行环境。 */
  environmentId: string;
  /** `null` 表示使用该环境的默认 Agent。 */
  agentId: string | null;
}

/**
 * 领域 Bot：每个创作会话固定选择一个 Bot，与它在同一条 DSH 会话里直聊、
 * 提交任务书并在确认后执行。内部类型 / JSON 字段沿用 RoleProfile / roleId / roles；
 * 对用户统一称 Bot。
 */
export interface RoleProfile {
  id: string;
  name: string;
  /** 领域简介：在创作入口与 Bot 卡里帮助用户选择。 */
  description: string;
  /** 领域设定：这个 Bot 的协作专长、关注点与工作边界；完整进入会话上下文。 */
  instructions: string;
  skillIds: string[];
  revision: number;
  updatedAt: string;
  execution: RoleExecution;
  /**
   * 这个 Bot 的模型与推理等级，用于它的全部对话与创作会话。
   * `null` 表示跟随 DSH 默认模型与默认推理等级。
   */
  model: TextModelSelection | null;
}

export interface ExecutionAgent {
  id: string;
  name: string;
  description?: string;
  isDefault?: boolean;
  /** 非空表示预设加载失败，不能作为新选择。 */
  broken?: string;
}

export interface ExecutionEnvironment {
  id: string;
  name: string;
  kind: 'dsh' | 'claude-code' | 'codex';
  available: boolean;
  agents: ExecutionAgent[];
  defaultAgentId: string | null;
  message?: string;
}

/** 运行时从宿主读取的执行环境 / Agent 目录，不写入 SQLite。 */
export interface ExecutionCatalog {
  defaultEnvironmentId: string;
  environments: ExecutionEnvironment[];
}

/** 会话级执行运行时：一个对话在首条消息后固定一个运行时。 */
export type ExecutionRuntimeId = 'dsh' | 'codex' | 'claude-code';

export interface RuntimeConversationConfig {
  /** ACP 会话的模型 ID；省略时使用运行时默认。 */
  model?: string;
  /** ACP 会话的推理强度 ID；省略时使用运行时默认。 */
  reasoningEffort?: string;
  /** ACP 会话的权限模式 ID；省略时使用安全默认。 */
  mode?: string;
}

export interface RuntimeOption {
  id: string;
  name?: string;
  description?: string;
}

export interface RuntimeInfo {
  id: ExecutionRuntimeId;
  name: string;
  available: boolean;
  prepared?: boolean;
  message?: string;
  cliVersion?: string;
  adapterVersion?: string;
  models?: RuntimeOption[];
  efforts?: RuntimeOption[];
  modes?: RuntimeOption[];
  defaultModelId?: string;
  defaultEffort?: string;
  defaultMode?: string;
}

export interface RuntimeCatalog {
  defaultRuntimeId: ExecutionRuntimeId;
  runtimes: RuntimeInfo[];
}

/** Normalized raster reference returned by DSH's durable attachment store. */
export interface CreationImageRef {
  attachmentId: string;
  mediaType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
  bytes: number;
  width: number;
  height: number;
  name?: string;
  originalDimensions?: { width: number; height: number };
}

/** Verbatim file reference returned by DSH's durable attachment store. */
export interface CreationFileRef {
  attachmentId: string;
  name: string;
  bytes: number;
}

/**
 * One user attachment captured with a creation. `uploadBytes` is the original
 * upload size (shown in Studio); `image` / `file` hold the durable DSH-native
 * reference which is replayed into both the brief and execution messages.
 */
export interface CreationAttachment {
  id: string;
  kind: 'image' | 'file';
  name: string;
  mediaType: string;
  uploadBytes: number;
  createdAt: string;
  /** Pending composer attachments stay with the conversation they were added to. */
  conversationId?: string;
  image?: CreationImageRef;
  file?: CreationFileRef;
}

export interface TextModelSelection {
  provider: string;
  model: string;
  label: string;
  /** DSH 模型适配器支持的推理等级 id；省略表示使用该模型默认等级。 */
  reasoningEffort?: string;
  /** 推理等级显示名（取自 DSH 模型目录）；用于目录暂时不可用时仍能显示。 */
  reasoningLabel?: string;
}

/**
 * Conversation-level model route chosen before its first message.
 * Absent means follow the Bot's saved default; `default` explicitly follows
 * DSH's current default; `custom` pins one provider/model/reasoning choice.
 */
export type ConversationModelOverride =
  | { mode: 'default' }
  | { mode: 'custom'; model: TextModelSelection };

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens?: number;
}

/** Agent 在任务书会话里提交、由用户确认或修改的结构化任务书。 */
export interface TaskBrief {
  title: string;
  /** 完整 Markdown 任务书；这是执行会话的核心输入，不是最终稿件。 */
  content: string;
  submittedAt: string;
}

export type CreationArtifactKind = 'image' | 'markdown' | 'text' | 'other';
export type CreationArtifactSource = 'declared' | 'discovered';

/**
 * One file from an execution session workspace that the conversation can
 * preview or download. These files stay in the native session directory; the
 * Studio DB stores no copy.
 */
export interface CreationArtifact {
  /** POSIX path relative to the execution session cwd, e.g. `images/cover.png`. */
  path: string;
  /** Basename shown to the user. */
  name: string;
  kind: CreationArtifactKind;
  mediaType: string;
  bytes: number;
  /** `declared` came from completion-tool deliverables; `discovered` is the legacy fallback. */
  source: CreationArtifactSource;
}

/**
 * 一次对话中的创作任务。任务书与执行发生在同一条会话里；用户确认前只保存任务书，
 * 确认后 Host 在同一 DSH 会话中发起执行轮次。这里只记录任务书与状态，不保存最终稿件。
 */
export interface CreationRecord {
  id: string;
  /** 这段创作归属的对话；一个对话同时至多有一条创作记录。 */
  conversationId: string;
  /** 用户在创作入口写下的想法、背景、诉求与方向。 */
  idea: string;
  roleId: string;
  roleName: string;
  /** User uploads carried from the composer into this conversation. */
  attachments: CreationAttachment[];
  brief: TaskBrief | null;
  executedAt?: string;
  /** User marked the execution work as finished; final copy remains in the native session. */
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * One persistent Bot conversation. The Bot is chosen in the composer before
 * the first message and cannot change afterwards. `botId` starts null on an
 * unsent draft; `sessionId` stays empty until the first message launches the
 * DSH session. A non-empty `sessionId` always has a non-null `botId`.
 */
export interface Conversation {
  id: string;
  botId: string | null;
  title: string;
  titleEdited: boolean;
  sessionId: string;
  agentPreset: string | null;
  /** Optional per-conversation model override; absent follows the Bot default. */
  modelOverride?: ConversationModelOverride;
  /** 会话级执行运行时；缺省为 DSH。有 sessionId 后不可再改。 */
  runtime?: ExecutionRuntimeId;
  /** ACP 运行时的会话级模型 / 推理强度 / 权限模式。 */
  runtimeConfig?: RuntimeConversationConfig;
  createdAt: string;
  updatedAt: string;
  lastActiveAt: string;
  archivedAt?: string;
}

export interface StudioData {
  roles: RoleProfile[];
  skills: Skill[];
  creations: CreationRecord[];
  conversations: Conversation[];
  activeConversationId: string | null;
  /** Pending composer attachments, grouped by conversationId. Text is never persisted. */
  pendingAttachments: CreationAttachment[];
  /** 仅随 snapshot 返回的运行时目录；持久化数据中不包含。 */
  executionCatalog?: ExecutionCatalog;
  /** 仅随 snapshot 返回的会话级运行时目录；不写入数据库。 */
  runtimeCatalog?: RuntimeCatalog;
  /** 仅随 snapshot 返回的交付文件索引；文件仍留在原生会话目录，不写入数据库。 */
  artifacts?: Record<string, CreationArtifact[]>;
}

export interface ActionRequest {
  type: string;
  payload?: Record<string, unknown>;
}

export interface ActionResponse {
  snapshot: StudioData;
  result?: unknown;
}

export interface UploadedAttachment { uploadId: string; bytes: number; }

export interface ApiLike {
  snapshot(): Promise<StudioData>;
  action(type: string, payload?: Record<string, unknown>): Promise<ActionResponse>;
  uploadAttachment?(file: Blob, meta: { name: string; mediaType: string }): Promise<UploadedAttachment>;
}
