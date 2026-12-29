/**
 * 雕龙阁 v0.19 边界 / 持久化对象的 Zod schema。
 *
 * 终态 `StudioData` 不包含 `version` 与 `memories`（长期记忆由 MemOS 管理）。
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

export const conversationModelOverrideSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('default') }),
  z.object({ mode: z.literal('custom'), model: textModelSelectionSchema }),
]);

export const executionRuntimeIdSchema = z.enum(['dsh', 'codex', 'claude-code'], { error: '不支持的执行运行时' });

export const runtimeConversationConfigSchema = z.object({
  model: z.string().min(1).max(240).optional(),
  reasoningEffort: z.string().min(1).max(120).optional(),
  mode: z.string().min(1).max(120).optional(),
}).strict();

export const runtimeOptionSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  description: z.string().optional(),
});

export const runtimeInfoSchema = z.object({
  id: executionRuntimeIdSchema,
  name: z.string(),
  available: z.boolean(),
  prepared: z.boolean().optional(),
  message: z.string().optional(),
  cliVersion: z.string().optional(),
  adapterVersion: z.string().optional(),
  models: z.array(runtimeOptionSchema).optional(),
  efforts: z.array(runtimeOptionSchema).optional(),
  modes: z.array(runtimeOptionSchema).optional(),
  defaultModelId: z.string().optional(),
  defaultEffort: z.string().optional(),
  defaultMode: z.string().optional(),
});

export const runtimeCatalogSchema = z.object({
  defaultRuntimeId: executionRuntimeIdSchema,
  runtimes: z.array(runtimeInfoSchema),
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
  conversationId: z.string().min(1, '不能为空'),
  idea: z.string(),
  roleId: z.string(),
  roleName: z.string(),
  attachments: z.array(creationAttachmentSchema),
  brief: taskBriefSchema.nullable(),
  executedAt: z.string().optional(),
  completedAt: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const conversationSchema = z.object({
  id: z.string().min(1, '不能为空'),
  botId: z.string().nullable(),
  title: z.string().trim().min(1, '对话标题不能为空').max(60, '对话标题最多 60 个字符'),
  titleEdited: z.boolean(),
  // Empty only before the first message launches the Bot session.
  sessionId: z.string(),
  agentPreset: z.string().nullable(),
  modelOverride: conversationModelOverrideSchema.optional(),
  runtime: executionRuntimeIdSchema.optional(),
  runtimeConfig: runtimeConversationConfigSchema.optional(),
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
  creations: z.array(creationRecordSchema),
  conversations: z.array(conversationSchema),
  activeConversationId: z.string().nullable(),
  pendingAttachments: z.array(creationAttachmentSchema),
  /** 仅 snapshot 携带的运行时目录；持久化数据中不包含。 */
  executionCatalog: executionCatalogSchema.optional(),
  /** 仅 snapshot 携带的会话级运行时目录；不写入数据库。 */
  runtimeCatalog: runtimeCatalogSchema.optional(),
  /** 仅 snapshot 携带的运行时交付物索引；文件不写入数据库。 */
  artifacts: z.record(z.string(), z.array(creationArtifactSchema)).optional(),
}).superRefine((data, ctx) => {
  const ids = new Set<string>();
  const sessions = new Set<string>();
  const conversationIds = new Set<string>();
  const creationConversations = new Set<string>();
  for (const [index, conversation] of data.conversations.entries()) {
    if (ids.has(conversation.id)) {
      ctx.addIssue({ code: 'custom', path: ['conversations', index, 'id'], message: '对话 id 重复' });
    }
    ids.add(conversation.id);
    conversationIds.add(conversation.id);
    if (conversation.sessionId) {
      if (sessions.has(conversation.sessionId)) {
        ctx.addIssue({ code: 'custom', path: ['conversations', index, 'sessionId'], message: 'DSH 会话重复归属多个对话' });
      }
      sessions.add(conversation.sessionId);
      if (!conversation.botId) {
        ctx.addIssue({ code: 'custom', path: ['conversations', index, 'botId'], message: '已开始的对话必须绑定 Bot' });
      }
    }
    if (conversation.botId && !data.roles.some(role => role.id === conversation.botId)) {
      ctx.addIssue({ code: 'custom', path: ['conversations', index, 'botId'], message: '对话绑定的 Bot 不存在' });
    }
  }
  for (const [index, creation] of data.creations.entries()) {
    if (!conversationIds.has(creation.conversationId)) {
      ctx.addIssue({ code: 'custom', path: ['creations', index, 'conversationId'], message: '创作归属的对话不存在' });
    }
    if (creationConversations.has(creation.conversationId)) {
      ctx.addIssue({ code: 'custom', path: ['creations', index, 'conversationId'], message: '一个对话同时只能有一条创作记录' });
    }
    creationConversations.add(creation.conversationId);
    if (!data.roles.some(role => role.id === creation.roleId)) {
      ctx.addIssue({ code: 'custom', path: ['creations', index, 'roleId'], message: '创作使用的 Bot 不存在' });
    }
  }
  if (data.activeConversationId !== null) {
    const active = data.conversations.find(conversation => conversation.id === data.activeConversationId);
    if (!active) {
      ctx.addIssue({ code: 'custom', path: ['activeConversationId'], message: '当前对话不存在' });
    } else if (active.archivedAt) {
      ctx.addIssue({ code: 'custom', path: ['activeConversationId'], message: '已归档的对话不能作为当前对话' });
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
export type CreationImageRefFromSchema = z.infer<typeof creationImageRefSchema>;
export type CreationFileRefFromSchema = z.infer<typeof creationFileRefSchema>;
export type CreationAttachmentFromSchema = z.infer<typeof creationAttachmentSchema>;
export type TokenUsageFromSchema = z.infer<typeof tokenUsageSchema>;
export type TaskBriefFromSchema = z.infer<typeof taskBriefSchema>;
export type CreationRecordFromSchema = z.infer<typeof creationRecordSchema>;
export type ConversationFromSchema = z.infer<typeof conversationSchema>;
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
