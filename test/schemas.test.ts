import { describe, expect, it } from 'vitest';
import {
  actionRequestSchema,
  conversationSchema,
  creationAttachmentSchema,
  creationFileRefSchema,
  creationImageRefSchema,
  creationRecordSchema,
  executionAgentSchema,
  executionCatalogSchema,
  executionEnvironmentSchema,
  parseStudioData,
  roleExecutionSchema,
  roleProfileSchema,
  safeParseStudioData,
  skillFileSchema,
  skillSchema,
  skillVersionSchema,
  studioDataSchema,
  taskBriefSchema,
  textModelSelectionSchema,
  tokenUsageSchema,
} from '../src/shared/schemas';

const NOW = '2026-12-20T12:00:00.000Z';
const skillFile = { path: 'SKILL.md', content: '# 示例 Skill\n' };
const skillVersion = { version: 1, files: [skillFile], note: '初始版本', createdAt: NOW };
const skill = {
  id: 'skill-1', slug: 'demo-skill', name: '示例 Skill', description: '演示用的 Skill', category: '写作',
  icon: 'pen', color: '#4F6BED', draftFiles: [skillFile], stableVersion: 1, stableHistory: [1], versions: [skillVersion], updatedAt: NOW,
};
const roleExecution = { environmentId: 'dsh', agentId: null };
const textModelSelection = { provider: 'deepseek', model: 'deepseek-chat', label: 'DeepSeek Chat' };
const roleProfile = {
  id: 'role-1', name: '测试 Bot', description: '帮助完成测试任务', instructions: '按步骤完成测试',
  skillIds: ['skill-1'], revision: 1, updatedAt: NOW, execution: roleExecution, model: null,
};
const executionAgent = { id: 'default', name: '默认 Agent' };
const executionEnvironment = { id: 'dsh', name: 'DSH', kind: 'dsh', available: true, agents: [executionAgent], defaultAgentId: null };
const executionCatalog = { defaultEnvironmentId: 'dsh', environments: [executionEnvironment] };
const imageRef = { attachmentId: 'att-image', mediaType: 'image/png', bytes: 1234, width: 800, height: 600 };
const fileRef = { attachmentId: 'att-file', name: 'notes.pdf', bytes: 4321 };
const imageAttachment = { id: 'attachment-image', kind: 'image', name: 'cover.png', mediaType: 'image/png', uploadBytes: 1234, createdAt: NOW, image: imageRef };
const fileAttachment = { id: 'attachment-file', kind: 'file', name: 'notes.pdf', mediaType: 'application/pdf', uploadBytes: 4321, createdAt: NOW, file: fileRef };
const tokenUsage = { inputTokens: 10, outputTokens: 20 };
const taskBrief = { title: '冬日阅读笔记', content: '# 任务书\n\n写一篇笔记。', submittedAt: NOW };
const creationRecord = {
  id: 'creation-1', conversationId: 'conversation-1', idea: '写一篇关于冬日阅读的笔记',
  roleId: 'role-1', roleName: '测试 Bot', attachments: [imageAttachment], brief: taskBrief, createdAt: NOW, updatedAt: NOW,
};
const conversation = {
  id: 'conversation-1', botId: 'role-1', title: '冬日阅读', titleEdited: false, sessionId: 'session-main',
  agentPreset: null, createdAt: NOW, updatedAt: NOW, lastActiveAt: NOW,
};
const pendingAttachments = [fileAttachment];
const minimalStudioData = { roles: [], skills: [], creations: [], conversations: [], activeConversationId: null, pendingAttachments: [] };
const fullStudioData = {
  roles: [roleProfile], skills: [skill], creations: [creationRecord], conversations: [conversation],
  activeConversationId: 'conversation-1', pendingAttachments, executionCatalog,
};

type LooseSchema = { safeParse(value: unknown): { success: boolean } };
const minimalCases: Array<[string, LooseSchema, unknown]> = [
  ['skillFileSchema', skillFileSchema, skillFile],
  ['skillVersionSchema', skillVersionSchema, skillVersion],
  ['skillSchema', skillSchema, skill],
  ['roleExecutionSchema', roleExecutionSchema, roleExecution],
  ['roleProfileSchema', roleProfileSchema, roleProfile],
  ['executionAgentSchema', executionAgentSchema, executionAgent],
  ['executionEnvironmentSchema', executionEnvironmentSchema, executionEnvironment],
  ['executionCatalogSchema', executionCatalogSchema, executionCatalog],
  ['creationImageRefSchema', creationImageRefSchema, imageRef],
  ['creationFileRefSchema', creationFileRefSchema, fileRef],
  ['creationAttachmentSchema', creationAttachmentSchema, imageAttachment],
  ['textModelSelectionSchema', textModelSelectionSchema, textModelSelection],
  ['tokenUsageSchema', tokenUsageSchema, tokenUsage],
  ['taskBriefSchema', taskBriefSchema, taskBrief],
  ['creationRecordSchema', creationRecordSchema, creationRecord],
  ['conversationSchema', conversationSchema, conversation],
  ['studioDataSchema（最小）', studioDataSchema, minimalStudioData],
  ['studioDataSchema（完整）', studioDataSchema, fullStudioData],
  ['actionRequestSchema', actionRequestSchema, { type: 'conversation.chat' }],
];

describe('最小合法对象', () => {
  for (const [name, schema, value] of minimalCases) {
    it(`${name} 通过`, () => {
      expect(schema.safeParse(value).success).toBe(true);
    });
  }
});

describe('Skill / Bot / execution schemas', () => {
  it('校验 Skill 嵌套字段与 Bot 模型', () => {
    expect(skillSchema.safeParse({ ...skill, versions: [{ ...skillVersion, version: '1' }] }).success).toBe(false);
    expect(skill.versions[0]).toBeDefined();
    expect(roleProfileSchema.safeParse({ ...roleProfile, model: textModelSelection }).success).toBe(true);
    expect(roleProfileSchema.safeParse({ ...roleProfile, model: 'x' }).success).toBe(false);
    expect(roleExecutionSchema.safeParse({ ...roleExecution, agentId: 1 }).success).toBe(false);
    expect(executionEnvironmentSchema.safeParse({ ...executionEnvironment, kind: 'other' }).success).toBe(false);
    expect(executionCatalogSchema.safeParse({}).success).toBe(false);
  });
});

describe('创作与会话 schemas', () => {
  it('附件 kind 必须匹配对应引用', () => {
    expect(creationAttachmentSchema.safeParse(imageAttachment).success).toBe(true);
    expect(creationAttachmentSchema.safeParse({ ...imageAttachment, image: undefined }).success).toBe(false);
    expect(creationAttachmentSchema.safeParse({ ...fileAttachment, file: undefined }).success).toBe(false);
    expect(creationImageRefSchema.safeParse({ ...imageRef, mediaType: 'image/svg+xml' }).success).toBe(false);
    expect(creationFileRefSchema.safeParse({ ...fileRef, name: 1 }).success).toBe(false);
  });

  it('creationRecord 要求 conversationId 与合法 brief', () => {
    expect(creationRecordSchema.safeParse({ ...creationRecord, conversationId: '' }).success).toBe(false);
    expect(creationRecordSchema.safeParse({ ...creationRecord, brief: { ...taskBrief, title: 1 } }).success).toBe(false);
    expect(creationRecordSchema.safeParse({ ...creationRecord, brief: null }).success).toBe(true);
    expect(creationRecordSchema.safeParse({ ...creationRecord, executedAt: NOW, completedAt: NOW }).success).toBe(true);
  });

  it('conversation 允许未开始对话为空 Bot / session，但开始后必须绑定 Bot', () => {
    expect(conversationSchema.safeParse({ ...conversation, botId: null, sessionId: '' }).success).toBe(true);
    expect(conversationSchema.safeParse({ ...conversation, botId: null, sessionId: 's' }).success).toBe(true);
    expect(conversationSchema.safeParse({ ...conversation, title: '  ' }).success).toBe(false);
    expect(conversationSchema.safeParse({ ...conversation, modelOverride: { mode: 'default' } }).success).toBe(true);
    expect(conversationSchema.safeParse({
      ...conversation, modelOverride: { mode: 'custom', model: textModelSelection },
    }).success).toBe(true);
    expect(conversationSchema.safeParse({ ...conversation, modelOverride: { mode: 'custom', model: null } }).success).toBe(false);
    expect(conversationSchema.safeParse({ ...conversation, modelOverride: { mode: 'other' } }).success).toBe(false);
  });
});

describe('StudioData 约束', () => {
  it('接受完整数据并保留运行时执行目录与附件', () => {
    expect(studioDataSchema.safeParse(fullStudioData).success).toBe(true);
    const parsed = parseStudioData(fullStudioData);
    expect(parsed.conversations[0]).toEqual(conversation);
    expect(parsed.pendingAttachments).toEqual(pendingAttachments);
    expect(parsed.creations[0].brief?.title).toBe('冬日阅读笔记');
  });

  it('拒绝缺失终态字段与非法类型', () => {
    for (const key of ['roles', 'skills', 'creations', 'conversations', 'activeConversationId', 'pendingAttachments']) {
      const rest: Record<string, unknown> = { ...minimalStudioData };
      delete rest[key];
      expect(studioDataSchema.safeParse(rest).success, key).toBe(false);
    }
    expect(studioDataSchema.safeParse({ ...minimalStudioData, conversations: 'x' }).success).toBe(false);
    expect(safeParseStudioData(fullStudioData).success).toBe(true);
    expect(safeParseStudioData({}).success).toBe(false);
  });

  it('要求已开始对话绑定 Bot、会话唯一、创作归属对话且每个对话至多一条创作', () => {
    expect(studioDataSchema.safeParse({ ...fullStudioData, conversations: [{ ...conversation, botId: null }] }).success).toBe(false);
    expect(studioDataSchema.safeParse({ ...fullStudioData, conversations: [{ ...conversation, botId: 'missing' }] }).success).toBe(false);
    expect(studioDataSchema.safeParse({
      ...fullStudioData,
      conversations: [conversation, { ...conversation, id: 'conversation-2', botId: 'role-1' }],
    }).success).toBe(false);
    expect(studioDataSchema.safeParse({ ...fullStudioData, creations: [{ ...creationRecord, conversationId: 'missing' }] }).success).toBe(false);
    expect(studioDataSchema.safeParse({
      ...fullStudioData,
      creations: [creationRecord, { ...creationRecord, id: 'creation-2' }],
    }).success).toBe(false);
    expect(studioDataSchema.safeParse({
      ...fullStudioData,
      conversations: [{ ...conversation, botId: 'missing' }],
      creations: [],
    }).success).toBe(false);
  });

  it('当前对话必须存在且未归档；已归档对话不得作为当前对话', () => {
    expect(studioDataSchema.safeParse({ ...fullStudioData, activeConversationId: 'missing' }).success).toBe(false);
    expect(studioDataSchema.safeParse({
      ...fullStudioData,
      conversations: [{ ...conversation, archivedAt: NOW }],
    }).success).toBe(false);
    expect(studioDataSchema.safeParse({ ...fullStudioData, activeConversationId: null }).success).toBe(true);
  });
});
