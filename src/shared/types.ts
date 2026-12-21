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
 * 领域 Bot：用户每次创作选择一个 Bot，与它在一条 DSH 会话里协作完成。
 * 内部类型 / JSON 字段沿用 RoleProfile / roleId / roles，保持对已发布 v0.3.x 数据的兼容；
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
   * 这个 Bot 的模型与推理等级，用于它的任务书与执行会话。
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

export interface ChannelPack {
  id: string;
  name: string;
  platform: string;
  format: string;
  color: string;
  /** 对产物、受众与渠道特点的定位描述；作为自然语言上下文进入创作会话。 */
  context: string;
  revision: number;
  updatedAt: string;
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
  /** Pending composer attachments stay with the main conversation they were added to. */
  conversationId?: string;
  image?: CreationImageRef;
  file?: CreationFileRef;
}

/** Saved composer state: one local draft that survives reloads and navigation. */
export interface CreationDraft {
  idea: string;
  roleId: string | null;
  channelIds: string[];
  attachments: CreationAttachment[];
  createdAt: string;
  updatedAt: string;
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
 * One file from an execution session workspace that the main conversation can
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
 * 一次创作的会话链路：先由任务书会话生成任务书，用户确认/修改后，
 * 再启动携带 Bot 设定与 stable Skill 的执行会话。这里只记录会话与任务书，
 * 不保存任何最终稿件。
 */
export interface CreationRecord {
  id: string;
  /** 用户在创作入口写下的想法、背景、诉求与方向。 */
  idea: string;
  roleId: string;
  roleName: string;
  channelIds: string[];
  channelNames: string[];
  /** User uploads carried from the composer through brief and execution sessions. */
  attachments: CreationAttachment[];
  briefSessionId: string;
  briefAgentPreset: string | null;
  brief: TaskBrief | null;
  executionSessionId?: string;
  executionAgentPreset?: string | null;
  executedAt?: string;
  /** User marked the execution work as finished; final copy remains in the native session. */
  completedAt?: string;
  /** Archived records stay recoverable but leave the active lifecycle list. */
  archivedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type MainJobKind = 'brief' | 'execution' | 'skill_authoring' | 'skill_iteration' | 'skill_compare';
export type MainJobStatus = 'running' | 'waiting' | 'awaiting_confirmation' | 'completed' | 'failed' | 'interrupted';

/** One delegation from the main Bot to a real worker session (or an A/B run). */
export interface MainJob {
  id: string;
  kind: MainJobKind;
  status: MainJobStatus;
  title: string;
  mainSessionId: string;
  workerSessionId?: string;
  creationId?: string;
  roleId?: string;
  roleName?: string;
  skillId?: string;
  skillName?: string;
  summary?: string;
  error?: string;
  /** A/B result returned by the Host; never written back to the Skill. */
  compare?: unknown;
  /** Last worker event persisted for status projection (descriptive, not authoritative). */
  lastEvent?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export type MainApprovalKind = 'execute' | 'publish';
export type MainApprovalStatus = 'pending' | 'approved' | 'rejected' | 'superseded';

/** A deterministic user-confirmation card required before an irreversible step. */
export interface MainApproval {
  id: string;
  kind: MainApprovalKind;
  status: MainApprovalStatus;
  title: string;
  detail: string;
  /** SHA-256 of the exact brief or Skill draft shown on the card. */
  contentDigest: string;
  createdAt: string;
  decidedAt?: string;
  /** The main conversation whose task produced this approval card. */
  mainSessionId: string;
  creationId?: string;
  skillId?: string;
  jobId?: string;
}

/**
 * One persistent main-Bot conversation. `sessionId` stays empty while the
 * conversation is only a local draft and gets its DSH session on first send.
 */
export interface MainConversation {
  id: string;
  title: string;
  titleEdited: boolean;
  sessionId: string;
  agentPreset: string | null;
  /** null follows DSH's current default model; a route only affects the main Bot. */
  model: TextModelSelection | null;
  createdAt: string;
  updatedAt: string;
  lastActiveAt: string;
  archivedAt?: string;
}

export interface StudioData {
  roles: RoleProfile[];
  skills: Skill[];
  channels: ChannelPack[];
  creations: CreationRecord[];
  mainConversations: MainConversation[];
  activeMainConversationId: string | null;
  jobs: MainJob[];
  approvals: MainApproval[];
  /** Latest saved composer draft (idea, selection and attachments). */
  creationDraft: CreationDraft | null;
  /** 仅随 snapshot 返回的运行时目录；持久化数据中不包含。 */
  executionCatalog?: ExecutionCatalog;
  /** 仅随 snapshot 返回的交付文件索引；文件仍留在原生执行会话目录，不写入数据库。 */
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

export interface ApiLike {
  snapshot(): Promise<StudioData>;
  action(type: string, payload?: Record<string, unknown>): Promise<ActionResponse>;
}
