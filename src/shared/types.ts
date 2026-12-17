export type ProjectStatus = 'idea' | 'in_review' | 'needs_changes' | 'approved' | 'exported';

export interface SourceCard {
  id: string;
  title: string;
  note: string;
  url?: string;
}

export interface MasterDraft {
  thesis: string;
  body: string;
  sources: SourceCard[];
  updatedAt: string;
}

export interface Variant {
  id: string;
  channelId: string;
  title: string;
  body: string;
  hashtags: string[];
  updatedAt: string;
  /** Set when the shared master changes after this channel draft was produced. */
  stale?: boolean;
}

export interface ReviewIssue {
  id: string;
  channelId?: string;
  level: 'error' | 'warning';
  code: string;
  message: string;
  suggestion: string;
}

export interface ReviewResult {
  issues: ReviewIssue[];
  reviewedAt: string;
  summary: string;
  score: number;
}

export interface Approval {
  by: string;
  at: string;
  note: string;
}

export interface Project {
  id: string;
  title: string;
  brief: string;
  angle: string;
  channelIds: string[];
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  master: MasterDraft;
  variants: Variant[];
  review: ReviewResult | null;
  approval: Approval | null;
  exportId?: string;
  runId?: string;
  isSample?: boolean;
  workflowId?: string;
  /** Immutable workflow snapshot captured when this project was last generated. */
  workflowSnapshot?: Workflow;
  generation?: GenerationSnapshot;
  masterRevision?: number;
  /** Media assets deliberately attached to a channel for the publish pack. */
  attachments?: ProjectAttachment[];
}

export interface ProjectAttachment {
  mediaId: string;
  channelId: string;
  addedAt: string;
}

export interface SkillVersion {
  version: number;
  content: string;
  note: string;
  createdAt: string;
}

export type MediaCapability = 'image' | 'video' | 'audio' | '3d';

export interface MediaSkillSpec {
  capability: MediaCapability;
  defaultPrompt: string;
  docsUrl?: string;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  color: string;
  draft: string;
  stableVersion: number;
  /** Stable pointer history, oldest first. Rollback walks this stack. */
  stableHistory: number[];
  versions: SkillVersion[];
  updatedAt: string;
  /** Present on executable built-in media skills. Their text stays usage notes. */
  media?: MediaSkillSpec;
  builtin?: boolean;
}

export interface RoleProfile {
  id: string;
  name: string;
  /** Agent 设定：这个岗位是谁、负责什么、如何工作；整段进入真实会话的 system prompt。 */
  instructions: string;
  skillIds: string[];
  revision: number;
  updatedAt: string;
  /** 岗位在哪个执行环境、由哪个 Agent 执行；工作流节点通过岗位继承这份绑定。 */
  execution: RoleExecution;
}

export interface RoleExecution {
  /** 当前只开放 `dsh`；未来可扩展为本地 / 远端 claude-code、codex 环境。 */
  environmentId: string;
  /** `null` 表示使用该环境的默认 Agent。 */
  agentId: string | null;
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

/** 运行时从宿主读取的执行环境 / Agent 目录，不写入 studio.json。 */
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
  /** 对产物、受众与渠道特点的定位描述；作为自然语言上下文进入生成会话。 */
  context: string;
  revision: number;
  updatedAt: string;
}

export interface ModelProfile {
  id: string;
  name: string;
  provider: string;
  /** Concrete model id for a configured provider (optional for placeholders). */
  model?: string;
  endpoint?: string;
  /** DSH credential reference name; never the secret value. */
  credentialRef?: string;
  capability: 'text' | MediaCapability;
  status: 'ready' | 'preview' | 'not_configured';
  description: string;
  note: string;
  revision?: number;
  updatedAt?: string;
}

export type WorkflowStepKind = 'research' | 'master' | 'adapt' | 'review' | 'confirm' | 'export';

export interface WorkflowStep {
  id: string;
  kind: WorkflowStepKind;
  title: string;
  roleId?: string;
  instruction: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  revision: number;
  updatedAt: string;
}

export interface TextModelSelection {
  provider: string;
  model: string;
  label: string;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens?: number;
}

export interface GenerationSnapshot {
  workflowId: string;
  workflowName: string;
  workflowRevision: number;
  modelLabel?: string;
  provider?: string;
  model?: string;
  usage?: TokenUsage;
  generatedAt: string;
  /** 本次生成实际创建过的 DSH Agent Session（按自动步骤顺序）。 */
  sessions?: GenerationSessionTrace[];
}

export interface GenerationSessionTrace {
  kind: WorkflowStepKind;
  roleId?: string;
  roleName?: string;
  sessionId: string;
  agentPreset?: string;
  durationMs?: number;
  usage?: TokenUsage;
}

export interface StudioSettings {
  textModel: TextModelSelection | null;
}

export interface RunStep {
  id: string;
  label: string;
  roleId?: string;
  status: 'done' | 'active' | 'waiting' | 'error';
  detail: string;
  sessionId?: string;
  agentPreset?: string;
}

export interface Run {
  id: string;
  projectId: string;
  title: string;
  status: 'waiting_confirmation' | 'ready_to_export' | 'completed' | 'needs_attention';
  createdAt: string;
  updatedAt: string;
  steps: RunStep[];
  workflowId?: string;
  workflowName?: string;
  workflowRevision?: number;
  modelLabel?: string;
}

export interface Activity {
  id: string;
  kind: 'project' | 'review' | 'approval' | 'export' | 'skill' | 'role' | 'workflow' | 'channel' | 'model' | 'media';
  text: string;
  at: string;
  projectId?: string;
}

export interface ExportRecord {
  id: string;
  projectId: string;
  title: string;
  version: number;
  hash: string;
  createdAt: string;
  fileName: string;
  bytes: number;
  /** Human-readable UTF-8 files generated for manual publishing. Absent on old exports. */
  publishFiles?: ExportFile[];
  /** Channel-bound media snapshots copied into the export at the approved version. */
  mediaFiles?: ExportMediaFile[];
}

export interface ExportFile {
  /** `manifest` or a channel id. Used in the download URL. */
  key: string;
  kind: 'manifest' | 'channel';
  label: string;
  channelId?: string;
  fileName: string;
  bytes: number;
}

export interface ExportMediaFile {
  /** `channelId:mediaId`, unique inside an export record. */
  key: string;
  mediaId: string;
  channelId: string;
  channelName: string;
  capability: MediaCapability;
  fileName: string;
  mime: string;
  bytes: number;
}

export interface MediaGeneration {
  id: string;
  skillId: string;
  skillName: string;
  capability: MediaCapability;
  provider: string;
  model: string;
  modelLabel: string;
  endpoint: string;
  credentialRef: string;
  prompt: string;
  sourceImageUrl?: string;
  status: 'pending' | 'succeeded' | 'failed';
  taskId?: string;
  /** Local filename under <studioRoot>/media/. Never a URL or absolute path. */
  fileName?: string;
  mime?: string;
  bytes?: number;
  width?: number;
  height?: number;
  durationMs?: number;
  format?: string;
  usage?: Record<string, number>;
  error?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface StudioData {
  /** 只接受最新结构；设计阶段不做旧数据迁移。 */
  version: 5;
  roles: RoleProfile[];
  skills: Skill[];
  channels: ChannelPack[];
  models: ModelProfile[];
  workflows: Workflow[];
  settings: StudioSettings;
  projects: Project[];
  runs: Run[];
  activities: Activity[];
  exports: ExportRecord[];
  media: MediaGeneration[];
  /** 仅随 snapshot 返回的运行时目录；持久化数据中不包含。 */
  executionCatalog?: ExecutionCatalog;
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
  exportUrl(exportId: string, fileKey?: string): string;
  exportMediaUrl?(exportId: string, mediaKey: string): string;
  exportPackageUrl?(exportId: string): string;
  mediaUrl?(mediaId: string): string;
}
