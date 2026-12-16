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
}

export interface SkillVersion {
  version: number;
  content: string;
  note: string;
  createdAt: string;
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
}

export interface RoleProfile {
  id: string;
  name: string;
  tagline: string;
  description: string;
  color: string;
  initials: string;
  instructions: string;
  skillIds: string[];
  tools: string[];
  revision: number;
  updatedAt: string;
}

export interface ChannelPack {
  id: string;
  name: string;
  platform: string;
  format: string;
  tagline: string;
  description: string;
  color: string;
  maxTitle: number;
  minBody: number;
  maxBody: number;
  minHashtags: number;
  ruleLines: string[];
}

export interface ModelProfile {
  id: string;
  name: string;
  provider: string;
  /** Concrete model id for a configured provider (optional for placeholders). */
  model?: string;
  endpoint?: string;
  capability: 'text' | 'image' | 'video' | 'audio';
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
  engine: 'local' | 'dsh';
  workflowId: string;
  workflowName: string;
  workflowRevision: number;
  modelLabel?: string;
  provider?: string;
  model?: string;
  usage?: TokenUsage;
  generatedAt: string;
}

export interface StudioSettings {
  generationEngine: 'local' | 'dsh';
  textModel: TextModelSelection | null;
}

export interface RunStep {
  id: string;
  label: string;
  roleId?: string;
  status: 'done' | 'active' | 'waiting' | 'error';
  detail: string;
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
  engine?: 'local' | 'dsh';
  modelLabel?: string;
}

export interface Activity {
  id: string;
  kind: 'project' | 'review' | 'approval' | 'export' | 'skill' | 'role' | 'workflow' | 'model';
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
}

export interface StudioData {
  version: 2;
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
  exportUrl(exportId: string): string;
}
