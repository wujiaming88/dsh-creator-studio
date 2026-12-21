/**
 * 雕龙阁 v0.10.0 边界 / 持久化对象的 Zod schema。
 *
 * 终态 `StudioData` 不包含 `version` 与 `memories`（长期记忆由 MemOS 管理）。
 * `z.object` 默认丢弃未知字段：旧 JSON 携带的 `version` / `memories` 会被 strip，
 * 但缺少 `mainConversations` 等必需字段仍会解析失败。
 *
 * 这里的类型别名统一以 `FromSchema` 结尾，避免与 `types.ts` 中的接口同名。
 */
import { z } from 'zod';

export const skillFileSchema = z.object({
  path: z.string(),
  content: z.string(),
});

export const skillVersionSchema = z.object({
  version: z.number(),
  files: z.array(skillFileSchema),
  note: z.string(),
  createdAt: z.string(),
});

export const skillSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  icon: z.string(),
  color: z.string(),
  draftFiles: z.array(skillFileSchema),
  stableVersion: z.number(),
  stableHistory: z.array(z.number()),
  versions: z.array(skillVersionSchema),
  updatedAt: z.string(),
});

export const roleExecutionSchema = z.object({
  environmentId: z.string(),
  agentId: z.string().nullable(),
});

export const textModelSelectionSchema = z.object({
  provider: z.string().min(1, '不能为空'),
  model: z.string().min(1, '不能为空'),
  label: z.string(),
  reasoningEffort: z.string().optional(),
  reasoningLabel: z.string().optional(),
});

export const roleProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  instructions: z.string(),
  skillIds: z.array(z.string()),
  revision: z.number(),
  updatedAt: z.string(),
  execution: roleExecutionSchema,
  model: textModelSelectionSchema.nullable(),
});

export const executionAgentSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  isDefault: z.boolean().optional(),
  broken: z.string().optional(),
});

export const executionEnvironmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['dsh', 'claude-code', 'codex'], { error: '不支持的执行环境类型' }),
  available: z.boolean(),
  agents: z.array(executionAgentSchema),
  defaultAgentId: z.string().nullable(),
  message: z.string().optional(),
});

/** 运行时从宿主读取的目录，仅随 snapshot 返回，不写入持久化数据。 */
export const executionCatalogSchema = z.object({
  defaultEnvironmentId: z.string(),
  environments: z.array(executionEnvironmentSchema),
});

export const channelPackSchema = z.object({
  id: z.string(),
  name: z.string(),
  platform: z.string(),
  format: z.string(),
  color: z.string(),
  context: z.string(),
  revision: z.number(),
  updatedAt: z.string(),
});

export const creationImageRefSchema = z.object({
  attachmentId: z.string(),
  mediaType: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif'], {
    error: '仅支持 image/png、image/jpeg、image/webp、image/gif',
  }),
  bytes: z.number(),
  width: z.number(),
  height: z.number(),
  name: z.string().optional(),
  originalDimensions: z.object({ width: z.number(), height: z.number() }).optional(),
});

export const creationFileRefSchema = z.object({
  attachmentId: z.string(),
  name: z.string(),
  bytes: z.number(),
});

export const creationAttachmentSchema = z
  .object({
    id: z.string(),
    kind: z.enum(['image', 'file'], { error: '附件 kind 只能是 image 或 file' }),
    name: z.string(),
    mediaType: z.string(),
    uploadBytes: z.number().nonnegative('不能为负数'),
    createdAt: z.string(),
    conversationId: z.string().optional(),
    image: creationImageRefSchema.optional(),
    file: creationFileRefSchema.optional(),
  })
  .superRefine((attachment, ctx) => {
    if (attachment.kind === 'image' && !attachment.image) {
      ctx.addIssue({ code: 'custom', path: ['image'], message: '图片附件必须包含 image 引用' });
    }
    if (attachment.kind === 'file' && !attachment.file) {
      ctx.addIssue({ code: 'custom', path: ['file'], message: '文件附件必须包含 file 引用' });
    }
  });

export const creationDraftSchema = z.object({
  idea: z.string(),
  roleId: z.string().nullable(),
  channelIds: z.array(z.string()),
  attachments: z.array(creationAttachmentSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const tokenUsageSchema = z.object({
  inputTokens: z.number(),
  outputTokens: z.number(),
  totalTokens: z.number().optional(),
});

export const taskBriefSchema = z.object({
  title: z.string(),
  content: z.string(),
  submittedAt: z.string(),
});

export const creationRecordSchema = z.object({
  id: z.string(),
  idea: z.string(),
  roleId: z.string(),
  roleName: z.string(),
  channelIds: z.array(z.string()),
  channelNames: z.array(z.string()),
  attachments: z.array(creationAttachmentSchema),
  briefSessionId: z.string(),
  briefAgentPreset: z.string().nullable(),
  brief: taskBriefSchema.nullable(),
  executionSessionId: z.string().optional(),
  executionAgentPreset: z.string().nullable().optional(),
  executedAt: z.string().optional(),
  completedAt: z.string().optional(),
  archivedAt: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const mainJobSchema = z.object({
  id: z.string().min(1, '不能为空'),
  kind: z.enum(
    ['brief', 'execution', 'skill_authoring', 'skill_iteration', 'skill_compare'],
    { error: '不支持的 job kind' },
  ),
  status: z.enum(
    ['running', 'waiting', 'awaiting_confirmation', 'completed', 'failed', 'interrupted'],
    { error: '不支持的 job 状态' },
  ),
  title: z.string(),
  mainSessionId: z.string(),
  workerSessionId: z.string().optional(),
  creationId: z.string().optional(),
  roleId: z.string().optional(),
  roleName: z.string().optional(),
  skillId: z.string().optional(),
  skillName: z.string().optional(),
  summary: z.string().optional(),
  error: z.string().optional(),
  /** A/B 对比结果由 Host 写入，形状随能力演进；只要求是任意 JSON 值。 */
  compare: z.unknown().optional(),
  lastEvent: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  completedAt: z.string().optional(),
});

export const mainApprovalSchema = z.object({
  id: z.string().min(1, '不能为空'),
  kind: z.enum(['execute', 'publish'], { error: '不支持的确认卡类型' }),
  status: z.enum(['pending', 'approved', 'rejected', 'superseded'], { error: '不支持的确认卡状态' }),
  title: z.string(),
  detail: z.string(),
  contentDigest: z.string().regex(/^[a-f0-9]{64}$/, 'contentDigest 必须是 64 位小写十六进制'),
  createdAt: z.string(),
  decidedAt: z.string().optional(),
  mainSessionId: z.string().min(1, '不能为空'),
  creationId: z.string().optional(),
  skillId: z.string().optional(),
  jobId: z.string().optional(),
});

export const mainConversationSchema = z.object({
  id: z.string().min(1, '不能为空'),
  title: z.string().trim().min(1, '对话标题不能为空').max(60, '对话标题最多 60 个字符'),
  titleEdited: z.boolean(),
  // Empty only before the first main-session launch: the model can be picked
  // in the composer first, like DSH's native composer, without creating a session.
  sessionId: z.string(),
  agentPreset: z.string().nullable(),
  model: textModelSelectionSchema.nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastActiveAt: z.string(),
  archivedAt: z.string().optional(),
});

/** 运行时交付文件索引；文件本身在原生会话目录里，不进入 SQLite。 */
export const creationArtifactSchema = z.object({
  path: z.string().min(1),
  name: z.string().min(1),
  kind: z.enum(['image', 'markdown', 'text', 'other']),
  mediaType: z.string().min(1),
  bytes: z.number().nonnegative(),
  source: z.enum(['declared', 'discovered']),
});

export const studioDataSchema = z.object({
  roles: z.array(roleProfileSchema),
  skills: z.array(skillSchema),
  channels: z.array(channelPackSchema),
  creations: z.array(creationRecordSchema),
  mainConversations: z.array(mainConversationSchema),
  activeMainConversationId: z.string().nullable(),
  jobs: z.array(mainJobSchema),
  approvals: z.array(mainApprovalSchema),
  creationDraft: creationDraftSchema.nullable(),
  /** 仅 snapshot 携带的运行时目录；持久化数据中不包含。 */
  executionCatalog: executionCatalogSchema.optional(),
  /** 仅 snapshot 携带的运行时交付物索引；文件不写入数据库。 */
  artifacts: z.record(z.string(), z.array(creationArtifactSchema)).optional(),
}).superRefine((data, ctx) => {
  const ids = new Set<string>();
  const sessions = new Set<string>();
  for (const [index, conversation] of data.mainConversations.entries()) {
    if (ids.has(conversation.id)) {
      ctx.addIssue({ code: 'custom', path: ['mainConversations', index, 'id'], message: '主 Bot 对话 id 重复' });
    }
    ids.add(conversation.id);
    if (conversation.sessionId) {
      if (sessions.has(conversation.sessionId)) {
        ctx.addIssue({ code: 'custom', path: ['mainConversations', index, 'sessionId'], message: '主 Bot 会话重复归属多个对话' });
      }
      sessions.add(conversation.sessionId);
    }
  }
  if (data.activeMainConversationId !== null) {
    const active = data.mainConversations.find(conversation => conversation.id === data.activeMainConversationId);
    if (!active) {
      ctx.addIssue({ code: 'custom', path: ['activeMainConversationId'], message: '当前主 Bot 对话不存在' });
    } else if (active.archivedAt) {
      ctx.addIssue({ code: 'custom', path: ['activeMainConversationId'], message: '已归档的对话不能作为当前对话' });
    }
  }
});

export const actionRequestSchema = z.object({
  type: z.string().trim().min(1, '不能为空'),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export type SkillFileFromSchema = z.infer<typeof skillFileSchema>;
export type SkillVersionFromSchema = z.infer<typeof skillVersionSchema>;
export type SkillFromSchema = z.infer<typeof skillSchema>;
export type RoleExecutionFromSchema = z.infer<typeof roleExecutionSchema>;
export type TextModelSelectionFromSchema = z.infer<typeof textModelSelectionSchema>;
export type RoleProfileFromSchema = z.infer<typeof roleProfileSchema>;
export type ExecutionAgentFromSchema = z.infer<typeof executionAgentSchema>;
export type ExecutionEnvironmentFromSchema = z.infer<typeof executionEnvironmentSchema>;
export type ExecutionCatalogFromSchema = z.infer<typeof executionCatalogSchema>;
export type ChannelPackFromSchema = z.infer<typeof channelPackSchema>;
export type CreationImageRefFromSchema = z.infer<typeof creationImageRefSchema>;
export type CreationFileRefFromSchema = z.infer<typeof creationFileRefSchema>;
export type CreationAttachmentFromSchema = z.infer<typeof creationAttachmentSchema>;
export type CreationDraftFromSchema = z.infer<typeof creationDraftSchema>;
export type TokenUsageFromSchema = z.infer<typeof tokenUsageSchema>;
export type TaskBriefFromSchema = z.infer<typeof taskBriefSchema>;
export type CreationRecordFromSchema = z.infer<typeof creationRecordSchema>;
export type MainJobFromSchema = z.infer<typeof mainJobSchema>;
export type MainApprovalFromSchema = z.infer<typeof mainApprovalSchema>;
export type MainConversationFromSchema = z.infer<typeof mainConversationSchema>;
export type StudioDataFromSchema = z.infer<typeof studioDataSchema>;
export type ActionRequestFromSchema = z.infer<typeof actionRequestSchema>;

/** 解析终态 StudioData；失败时抛出 ZodError。 */
export function parseStudioData(value: unknown): StudioDataFromSchema {
  return studioDataSchema.parse(value);
}

/** 与 parseStudioData 相同，但不抛异常。 */
export function safeParseStudioData(value: unknown): z.ZodSafeParseResult<StudioDataFromSchema> {
  return studioDataSchema.safeParse(value);
}
