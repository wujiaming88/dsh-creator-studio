import { describe, expect, it } from 'vitest';
import {
  actionRequestSchema,
  channelPackSchema,
  creationAttachmentSchema,
  creationDraftSchema,
  creationFileRefSchema,
  creationImageRefSchema,
  creationRecordSchema,
  executionAgentSchema,
  executionCatalogSchema,
  executionEnvironmentSchema,
  mainApprovalSchema,
  mainConversationSchema,
  mainJobSchema,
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
const DIGEST = 'a'.repeat(64);

const skillFile = { path: 'SKILL.md', content: '# 示例 Skill\n' };
const skillVersion = { version: 1, files: [skillFile], note: '初始版本', createdAt: NOW };
const skill = {
  id: 'skill-1',
  slug: 'demo-skill',
  name: '示例 Skill',
  description: '演示用的 Skill',
  category: '写作',
  icon: 'pen',
  color: '#4F6BED',
  draftFiles: [skillFile],
  stableVersion: 1,
  stableHistory: [1],
  versions: [skillVersion],
  updatedAt: NOW,
};
const roleExecution = { environmentId: 'dsh', agentId: null };
const textModelSelection = { provider: 'deepseek', model: 'deepseek-chat', label: 'DeepSeek Chat' };
const roleProfile = {
  id: 'role-1',
  name: '测试 Bot',
  description: '帮助完成测试任务',
  instructions: '按步骤完成测试',
  skillIds: ['skill-1'],
  revision: 1,
  updatedAt: NOW,
  execution: roleExecution,
  model: null,
};
const executionAgent = { id: 'default', name: '默认 Agent' };
const executionEnvironment = {
  id: 'dsh',
  name: 'DSH',
  kind: 'dsh',
  available: true,
  agents: [executionAgent],
  defaultAgentId: null,
};
const executionCatalog = { defaultEnvironmentId: 'dsh', environments: [executionEnvironment] };
const channelPack = {
  id: 'xiaohongshu',
  name: '小红书图文',
  platform: '小红书',
  format: '图文笔记',
  color: '#F25F7A',
  context: '平台上下文',
  revision: 1,
  updatedAt: NOW,
};
const imageRef = { attachmentId: 'att-image', mediaType: 'image/png', bytes: 1234, width: 800, height: 600 };
const fileRef = { attachmentId: 'att-file', name: 'notes.pdf', bytes: 4321 };
const imageAttachment = {
  id: 'attachment-image',
  kind: 'image',
  name: 'cover.png',
  mediaType: 'image/png',
  uploadBytes: 1234,
  createdAt: NOW,
  image: imageRef,
};
const fileAttachment = {
  id: 'attachment-file',
  kind: 'file',
  name: 'notes.pdf',
  mediaType: 'application/pdf',
  uploadBytes: 4321,
  createdAt: NOW,
  file: fileRef,
};
const creationDraft = {
  idea: '写一篇关于冬日阅读的笔记',
  roleId: null,
  channelIds: [],
  attachments: [],
  createdAt: NOW,
  updatedAt: NOW,
};
const tokenUsage = { inputTokens: 10, outputTokens: 20 };
const taskBrief = { title: '冬日阅读笔记', content: '# 任务书\n\n写一篇笔记。', submittedAt: NOW };
const creationRecord = {
  id: 'creation-1',
  idea: '写一篇关于冬日阅读的笔记',
  roleId: 'role-1',
  roleName: '测试 Bot',
  channelIds: ['xiaohongshu'],
  channelNames: ['小红书图文'],
  attachments: [],
  briefSessionId: 'session-brief',
  briefAgentPreset: null,
  brief: null,
  createdAt: NOW,
  updatedAt: NOW,
};
const mainJob = {
  id: 'job-1',
  kind: 'brief',
  status: 'running',
  title: '生成任务书',
  mainSessionId: 'session-main',
  createdAt: NOW,
  updatedAt: NOW,
};
const mainApproval = {
  id: 'approval-1',
  kind: 'execute',
  status: 'pending',
  title: '确认执行',
  detail: '确认后将启动执行会话。',
  contentDigest: DIGEST,
  createdAt: NOW,
  mainSessionId: 'session-main',
};
const mainConversation = {
  id: 'conversation-1',
  title: '之前的创作对话',
  titleEdited: false,
  sessionId: 'session-main',
  agentPreset: null,
  model: null,
  createdAt: NOW,
  updatedAt: NOW,
  lastActiveAt: NOW,
};
const minimalStudioData = {
  roles: [],
  skills: [],
  channels: [],
  creations: [],
  mainConversations: [],
  activeMainConversationId: null,
  jobs: [],
  approvals: [],
  creationDraft: null,
};
const fullStudioData = {
  roles: [roleProfile],
  skills: [skill],
  channels: [channelPack],
  creations: [creationRecord],
  mainConversations: [mainConversation],
  activeMainConversationId: 'conversation-1',
  jobs: [mainJob],
  approvals: [mainApproval],
  creationDraft,
  executionCatalog,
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
  ['channelPackSchema', channelPackSchema, channelPack],
  ['creationImageRefSchema', creationImageRefSchema, imageRef],
  ['creationFileRefSchema', creationFileRefSchema, fileRef],
  ['creationAttachmentSchema', creationAttachmentSchema, imageAttachment],
  ['creationDraftSchema', creationDraftSchema, creationDraft],
  ['textModelSelectionSchema', textModelSelectionSchema, textModelSelection],
  ['tokenUsageSchema', tokenUsageSchema, tokenUsage],
  ['taskBriefSchema', taskBriefSchema, taskBrief],
  ['creationRecordSchema', creationRecordSchema, creationRecord],
  ['mainJobSchema', mainJobSchema, mainJob],
  ['mainApprovalSchema', mainApprovalSchema, mainApproval],
  ['mainConversationSchema', mainConversationSchema, mainConversation],
  ['studioDataSchema（最小）', studioDataSchema, minimalStudioData],
  ['studioDataSchema（完整）', studioDataSchema, fullStudioData],
  ['actionRequestSchema', actionRequestSchema, { type: 'main.start' }],
];

describe('最小合法对象', () => {
  for (const [name, schema, value] of minimalCases) {
    it(`${name} 通过`, () => {
      expect(schema.safeParse(value).success).toBe(true);
    });
  }
});

describe('Skill schema', () => {
  it('skillFileSchema 拒绝非字符串字段', () => {
    expect(skillFileSchema.safeParse({ path: 'SKILL.md', content: 123 }).success).toBe(false);
    expect(skillFileSchema.safeParse({ path: 7, content: '正文' }).success).toBe(false);
    expect(skillFileSchema.safeParse({ content: '正文' }).success).toBe(false);
    expect(skillFileSchema.safeParse({ path: 'SKILL.md', content: null }).success).toBe(false);
  });

  it('skillSchema 校验嵌套的版本与文件', () => {
    expect(skillSchema.safeParse({ ...skill, versions: [{ ...skillVersion, version: '1' }] }).success).toBe(false);
    expect(skillSchema.safeParse({ ...skill, draftFiles: [{ path: 'SKILL.md', content: 1 }] }).success).toBe(false);
    expect(skillSchema.safeParse({ ...skill, stableHistory: ['1'] }).success).toBe(false);
    expect(skillSchema.safeParse({ ...skill, stableVersion: '1' }).success).toBe(false);
    expect(skillSchema.safeParse({ ...skill, updatedAt: undefined }).success).toBe(false);
    const twoVersions = {
      ...skill,
      stableVersion: 2,
      stableHistory: [1, 2],
      versions: [skillVersion, { ...skillVersion, version: 2, note: '修订' }],
    };
    expect(skillSchema.safeParse(twoVersions).success).toBe(true);
  });
});

describe('Bot / 执行环境 schema', () => {
  it('roleExecutionSchema 要求 agentId 为 string 或 null', () => {
    expect(roleExecutionSchema.safeParse({ environmentId: 'dsh', agentId: 'default' }).success).toBe(true);
    expect(roleExecutionSchema.safeParse({ environmentId: 'dsh', agentId: null }).success).toBe(true);
    expect(roleExecutionSchema.safeParse({ environmentId: 'dsh' }).success).toBe(false);
    expect(roleExecutionSchema.safeParse({ environmentId: 'dsh', agentId: 1 }).success).toBe(false);
  });

  it('roleProfileSchema 要求 model 为对象或 null', () => {
    expect(roleProfileSchema.safeParse({ ...roleProfile, model: textModelSelection }).success).toBe(true);
    expect(roleProfileSchema.safeParse({ ...roleProfile, model: { provider: '', model: 'm', label: 'M' } }).success).toBe(false);
    expect(roleProfileSchema.safeParse({ ...roleProfile, model: undefined }).success).toBe(false);
    expect(roleProfileSchema.safeParse({ ...roleProfile, skillIds: [1] }).success).toBe(false);
  });

  it('executionAgentSchema 校验可选字段', () => {
    expect(executionAgentSchema.safeParse({ id: 'a', name: 'A', description: '说明', isDefault: true, broken: '' }).success).toBe(true);
    expect(executionAgentSchema.safeParse({ id: 'a', name: 'A', isDefault: 'yes' }).success).toBe(false);
    expect(executionAgentSchema.safeParse({ id: 'a', name: 'A', broken: 1 }).success).toBe(false);
  });

  it.each(['dsh', 'claude-code', 'codex'])('executionEnvironmentSchema 接受 kind %s', (kind) => {
    expect(executionEnvironmentSchema.safeParse({ ...executionEnvironment, kind }).success).toBe(true);
  });

  it('executionEnvironmentSchema 拒绝非法环境类型与字段', () => {
    expect(executionEnvironmentSchema.safeParse({ ...executionEnvironment, kind: 'openai' }).success).toBe(false);
    expect(executionEnvironmentSchema.safeParse({ ...executionEnvironment, kind: 'DSH' }).success).toBe(false);
    expect(executionEnvironmentSchema.safeParse({ ...executionEnvironment, available: 'true' }).success).toBe(false);
    expect(executionEnvironmentSchema.safeParse({ ...executionEnvironment, defaultAgentId: undefined }).success).toBe(false);
    const brokenAgent = { ...executionEnvironment, agents: [{ ...executionAgent, broken: '预设加载失败' }], message: '有不可用预设' };
    expect(executionEnvironmentSchema.safeParse(brokenAgent).success).toBe(true);
  });

  it('executionCatalogSchema 要求目录字段完整', () => {
    expect(executionCatalogSchema.safeParse({ defaultEnvironmentId: 'dsh' }).success).toBe(false);
    expect(executionCatalogSchema.safeParse({ ...executionCatalog, environments: [{}] }).success).toBe(false);
  });
});

describe('平台 / 创作 schema', () => {
  it('channelPackSchema 要求可选的平台字段类型正确', () => {
    expect(channelPackSchema.safeParse({ ...channelPack, revision: '1' }).success).toBe(false);
    expect(channelPackSchema.safeParse({ ...channelPack, context: null }).success).toBe(false);
    expect(channelPackSchema.safeParse({ ...channelPack, id: undefined }).success).toBe(false);
  });

  it('creationImageRefSchema 仅允许四种图片媒体类型', () => {
    for (const mediaType of ['image/png', 'image/jpeg', 'image/webp', 'image/gif']) {
      expect(creationImageRefSchema.safeParse({ ...imageRef, mediaType }).success, mediaType).toBe(true);
    }
    for (const mediaType of ['image/svg+xml', 'image/bmp', 'application/pdf', 'IMAGE/PNG', '']) {
      expect(creationImageRefSchema.safeParse({ ...imageRef, mediaType }).success, mediaType).toBe(false);
    }
    expect(creationImageRefSchema.safeParse({ ...imageRef, originalDimensions: { width: 400, height: 300 }, name: '原图.png' }).success).toBe(true);
    expect(creationImageRefSchema.safeParse({ ...imageRef, originalDimensions: { width: 400 } }).success).toBe(false);
    expect(creationImageRefSchema.safeParse({ ...imageRef, bytes: '1234' }).success).toBe(false);
  });

  it('creationFileRefSchema 要求字符串名称与非负字节数', () => {
    expect(creationFileRefSchema.safeParse({ ...fileRef, name: 1 }).success).toBe(false);
    expect(creationFileRefSchema.safeParse({ ...fileRef, bytes: '4321' }).success).toBe(false);
    expect(creationFileRefSchema.safeParse({ attachmentId: 'att', name: 'a.pdf' }).success).toBe(false);
  });

  it('creationAttachmentSchema 要求 image / file 与 kind 对应', () => {
    expect(creationAttachmentSchema.safeParse(fileAttachment).success).toBe(true);
    const { image: _image, ...imageWithoutRef } = imageAttachment;
    expect(creationAttachmentSchema.safeParse(imageWithoutRef).success).toBe(false);
    expect(creationAttachmentSchema.safeParse({ ...imageAttachment, image: undefined, file: fileRef }).success).toBe(false);
    const { file: _file, ...fileWithoutRef } = fileAttachment;
    expect(creationAttachmentSchema.safeParse(fileWithoutRef).success).toBe(false);
    expect(creationAttachmentSchema.safeParse({ ...fileAttachment, file: undefined, image: imageRef }).success).toBe(false);
    expect(creationAttachmentSchema.safeParse({ ...imageAttachment, image: { ...imageRef, mediaType: 'image/svg+xml' } }).success).toBe(false);
    expect(creationAttachmentSchema.safeParse({ ...imageAttachment, kind: 'video' }).success).toBe(false);
    expect(creationAttachmentSchema.safeParse({ ...imageAttachment, uploadBytes: -1 }).success).toBe(false);
    const bothRefs = { ...imageAttachment, file: fileRef };
    expect(creationAttachmentSchema.safeParse(bothRefs).success).toBe(true);
    const originalDimensions = { ...imageAttachment, image: { ...imageRef, originalDimensions: { width: 1600, height: 1200 } } };
    expect(creationAttachmentSchema.safeParse(originalDimensions).success).toBe(true);
  });

  it('creationDraftSchema 校验草稿字段与附件', () => {
    const withAttachments = {
      ...creationDraft,
      roleId: 'role-1',
      channelIds: ['xiaohongshu'],
      attachments: [imageAttachment, fileAttachment],
    };
    expect(creationDraftSchema.safeParse(withAttachments).success).toBe(true);
    expect(creationDraftSchema.safeParse({ ...creationDraft, roleId: undefined }).success).toBe(false);
    expect(creationDraftSchema.safeParse({ ...creationDraft, roleId: 1 }).success).toBe(false);
    expect(creationDraftSchema.safeParse({ ...creationDraft, channelIds: [1] }).success).toBe(false);
    expect(creationDraftSchema.safeParse({ ...creationDraft, attachments: [{ ...fileAttachment, file: undefined }] }).success).toBe(false);
  });

  it('textModelSelectionSchema 拒绝空 provider / model', () => {
    expect(textModelSelectionSchema.safeParse({ ...textModelSelection, provider: '' }).success).toBe(false);
    expect(textModelSelectionSchema.safeParse({ ...textModelSelection, model: '' }).success).toBe(false);
    expect(textModelSelectionSchema.safeParse({ provider: 'deepseek', model: 'deepseek-chat' }).success).toBe(false);
    expect(textModelSelectionSchema.safeParse({ ...textModelSelection, label: 1 }).success).toBe(false);
    expect(textModelSelectionSchema.safeParse({ ...textModelSelection, reasoningEffort: 'high', reasoningLabel: '高' }).success).toBe(true);
    expect(textModelSelectionSchema.safeParse({ ...textModelSelection, reasoningEffort: 3 }).success).toBe(false);
    expect(textModelSelectionSchema.safeParse({ ...textModelSelection, reasoningLabel: false }).success).toBe(false);
  });

  it('tokenUsageSchema / taskBriefSchema 校验字段类型', () => {
    expect(tokenUsageSchema.safeParse({ inputTokens: 0, outputTokens: 0 }).success).toBe(true);
    expect(tokenUsageSchema.safeParse({ inputTokens: 1, outputTokens: 2, totalTokens: 3 }).success).toBe(true);
    expect(tokenUsageSchema.safeParse({ inputTokens: 0 }).success).toBe(false);
    expect(tokenUsageSchema.safeParse({ inputTokens: '1', outputTokens: 2 }).success).toBe(false);
    expect(tokenUsageSchema.safeParse({ inputTokens: 1, outputTokens: 2, totalTokens: null }).success).toBe(false);
    expect(taskBriefSchema.safeParse({ title: '标题', content: '正文' }).success).toBe(false);
    expect(taskBriefSchema.safeParse({ ...taskBrief, content: 1 }).success).toBe(false);
    expect(taskBriefSchema.safeParse({ ...taskBrief, title: null }).success).toBe(false);
  });

  it('creationRecordSchema 接受可选执行字段并校验 null brief', () => {
    const executed = {
      ...creationRecord,
      brief: taskBrief,
      briefAgentPreset: 'brief-preset',
      executionSessionId: 'session-exec',
      executionAgentPreset: 'exec-preset',
      executedAt: NOW,
      completedAt: NOW,
      archivedAt: NOW,
    };
    expect(creationRecordSchema.safeParse(executed).success).toBe(true);
    expect(creationRecordSchema.safeParse({ ...creationRecord, executionAgentPreset: null }).success).toBe(true);
    expect(creationRecordSchema.safeParse({ ...creationRecord, executionSessionId: 1 }).success).toBe(false);
    expect(creationRecordSchema.safeParse({ ...creationRecord, brief: { ...taskBrief, title: 1 } }).success).toBe(false);
    expect(creationRecordSchema.safeParse({ ...creationRecord, brief: undefined }).success).toBe(false);
    expect(creationRecordSchema.safeParse({ ...creationRecord, briefAgentPreset: undefined }).success).toBe(false);
    expect(creationRecordSchema.safeParse({ ...creationRecord, attachments: [{ ...imageAttachment, image: undefined }] }).success).toBe(false);
  });
});

describe('主 Bot schema', () => {
  it.each(['brief', 'execution', 'skill_authoring', 'skill_iteration', 'skill_compare'])('mainJobSchema 接受 kind %s', (kind) => {
    expect(mainJobSchema.safeParse({ ...mainJob, kind }).success).toBe(true);
  });

  it.each(['review', 'skill_publish', 'BRIEF', 'skill-compare', ''])('mainJobSchema 拒绝 kind %s', (kind) => {
    expect(mainJobSchema.safeParse({ ...mainJob, kind }).success).toBe(false);
  });

  it.each(['running', 'waiting', 'awaiting_confirmation', 'completed', 'failed', 'interrupted'])('mainJobSchema 接受 status %s', (status) => {
    expect(mainJobSchema.safeParse({ ...mainJob, status }).success).toBe(true);
  });

  it.each(['pending', 'done', 'cancelled', 'RUNNING', ''])('mainJobSchema 拒绝 status %s', (status) => {
    expect(mainJobSchema.safeParse({ ...mainJob, status }).success).toBe(false);
  });

  it('mainJobSchema 要求必填字段并校验可选字符串字段', () => {
    for (const key of ['id', 'kind', 'status', 'title', 'mainSessionId', 'createdAt', 'updatedAt']) {
      const rest: Record<string, unknown> = { ...mainJob };
      delete rest[key];
      expect(mainJobSchema.safeParse(rest).success, `缺少 ${key}`).toBe(false);
    }
    const optional = {
      ...mainJob,
      workerSessionId: 'session-worker',
      creationId: 'creation-1',
      roleId: 'role-1',
      roleName: '测试 Bot',
      skillId: 'skill-1',
      skillName: '示例 Skill',
      summary: '已完成',
      error: '失败原因',
      lastEvent: '最后事件',
      completedAt: NOW,
    };
    expect(mainJobSchema.safeParse(optional).success).toBe(true);
    for (const key of ['workerSessionId', 'creationId', 'roleId', 'roleName', 'skillId', 'skillName', 'summary', 'error', 'lastEvent', 'completedAt']) {
      expect(mainJobSchema.safeParse({ ...mainJob, [key]: 123 }).success, key).toBe(false);
    }
    expect(mainJobSchema.safeParse({ ...mainJob, id: '' }).success).toBe(false);
  });

  it('mainJobSchema 保留任意 compare 对象', () => {
    const compare = {
      winner: 'A',
      totals: { inputTokens: 10, outputTokens: 20 },
      rounds: [{ index: 1, scores: { a: 0.5, b: 0.75 }, notes: ['更清晰', '更具体'] }],
      note: null,
      flag: true,
      list: [1, 'two', { three: 3 }],
    };
    const result = mainJobSchema.safeParse({ ...mainJob, kind: 'skill_compare', status: 'completed', compare });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.compare).toEqual(compare);
    expect(mainJobSchema.safeParse({ ...mainJob, compare: 'A wins' }).success).toBe(true);
    expect(mainJobSchema.safeParse({ ...mainJob, compare: [1, 2, 3] }).success).toBe(true);
    expect(mainJobSchema.safeParse({ ...mainJob, compare: null }).success).toBe(true);
    expect(mainJobSchema.safeParse({ ...mainJob, compare: 0 }).success).toBe(true);
    expect(mainJobSchema.safeParse({ ...mainJob, compare: false }).success).toBe(true);
  });

  it.each(['execute', 'publish'])('mainApprovalSchema 接受 kind %s', (kind) => {
    expect(mainApprovalSchema.safeParse({ ...mainApproval, kind }).success).toBe(true);
  });

  it.each(['approve', 'EXECUTE', 'skill_publish', ''])('mainApprovalSchema 拒绝 kind %s', (kind) => {
    expect(mainApprovalSchema.safeParse({ ...mainApproval, kind }).success).toBe(false);
  });

  it.each(['pending', 'approved', 'rejected', 'superseded'])('mainApprovalSchema 接受 status %s', (status) => {
    expect(mainApprovalSchema.safeParse({ ...mainApproval, status }).success).toBe(true);
  });

  it.each(['done', 'pending_approval', 'APPROVED', ''])('mainApprovalSchema 拒绝 status %s', (status) => {
    expect(mainApprovalSchema.safeParse({ ...mainApproval, status }).success).toBe(false);
  });

  it('mainApprovalSchema 校验 64 位小写 hex contentDigest', () => {
    const invalid = [
      '',
      'a'.repeat(63),
      'a'.repeat(65),
      'A'.repeat(64),
      'g'.repeat(64),
      `${'a'.repeat(63)}-`,
      `0x${'a'.repeat(62)}`,
      '0123456789ABCDEF'.repeat(4),
    ];
    for (const contentDigest of invalid) {
      expect(mainApprovalSchema.safeParse({ ...mainApproval, contentDigest }).success, contentDigest).toBe(false);
    }
    expect(mainApprovalSchema.safeParse({ ...mainApproval, contentDigest: '0123456789abcdef'.repeat(4) }).success).toBe(true);
    expect(mainApprovalSchema.safeParse({ ...mainApproval, contentDigest: 123 }).success).toBe(false);
    expect(mainApprovalSchema.safeParse({ ...mainApproval, contentDigest: undefined }).success).toBe(false);
  });

  it('mainApprovalSchema 要求必填字段并校验可选字段', () => {
    for (const key of ['id', 'kind', 'status', 'title', 'detail', 'contentDigest', 'createdAt', 'mainSessionId']) {
      const rest: Record<string, unknown> = { ...mainApproval };
      delete rest[key];
      expect(mainApprovalSchema.safeParse(rest).success, `缺少 ${key}`).toBe(false);
    }
    expect(mainApprovalSchema.safeParse({ ...mainApproval, id: '' }).success).toBe(false);
    const decided = { ...mainApproval, status: 'approved', decidedAt: NOW, creationId: 'c', skillId: 's', jobId: 'j' };
    expect(mainApprovalSchema.safeParse(decided).success).toBe(true);
    for (const key of ['decidedAt', 'creationId', 'skillId', 'jobId']) {
      expect(mainApprovalSchema.safeParse({ ...mainApproval, [key]: 1 }).success, key).toBe(false);
    }
  });

  it('mainConversationSchema 允许启动会话前的空 sessionId 且 agentPreset / model 可为 null', () => {
    expect(mainConversationSchema.safeParse({ ...mainConversation, sessionId: '' }).success).toBe(true);
    expect(mainConversationSchema.safeParse({ ...mainConversation, sessionId: 1 }).success).toBe(false);
    expect(mainConversationSchema.safeParse({ ...mainConversation, agentPreset: 'main' }).success).toBe(true);
    expect(mainConversationSchema.safeParse({ ...mainConversation, model: textModelSelection }).success).toBe(true);
    expect(mainConversationSchema.safeParse({ ...mainConversation, model: { provider: '', model: 'm', label: 'M' } }).success).toBe(false);
    expect(mainConversationSchema.safeParse({ ...mainConversation, agentPreset: undefined }).success).toBe(false);
    expect(mainConversationSchema.safeParse({ ...mainConversation, model: undefined }).success).toBe(false);
    expect(mainConversationSchema.safeParse({ ...mainConversation, agentPreset: 1 }).success).toBe(false);
    expect(mainConversationSchema.safeParse({ ...mainConversation, createdAt: undefined }).success).toBe(false);
  });
});

describe('StudioData 与动作边界', () => {
  it('studioDataSchema 接受填充后的完整数据与运行时执行目录', () => {
    const parsed = studioDataSchema.parse(fullStudioData);
    expect(parsed.executionCatalog).toEqual(executionCatalog);
    expect(parsed.mainConversations[0]).toEqual(mainConversation);
    expect(parsed.activeMainConversationId).toBe('conversation-1');
    expect(parsed.creationDraft).toEqual(creationDraft);
    expect(parsed.roles[0]?.model).toBeNull();
    expect(parsed.creations[0]?.brief).toBeNull();
  });

  it('studioDataSchema 缺少 mainConversations 或 activeMainConversationId 失败', () => {
    const { mainConversations: _mainConversations, ...missingMainConversations } = minimalStudioData;
    expect(studioDataSchema.safeParse(missingMainConversations).success).toBe(false);
    const { activeMainConversationId: _active, ...missingActive } = minimalStudioData;
    expect(studioDataSchema.safeParse(missingActive).success).toBe(false);
  });

  it('studioDataSchema 要求全部终态字段', () => {
    for (const key of ['roles', 'skills', 'channels', 'creations', 'mainConversations', 'activeMainConversationId', 'jobs', 'approvals', 'creationDraft']) {
      const rest: Record<string, unknown> = { ...minimalStudioData };
      delete rest[key];
      expect(studioDataSchema.safeParse(rest).success, `缺少 ${key}`).toBe(false);
    }
  });

  it('studioDataSchema 校验嵌套 job / approval / model', () => {
    expect(studioDataSchema.safeParse({ ...minimalStudioData, jobs: [{ ...mainJob, kind: 'deploy' }] }).success).toBe(false);
    expect(studioDataSchema.safeParse({ ...minimalStudioData, jobs: [{ ...mainJob, status: 'pending' }] }).success).toBe(false);
    expect(studioDataSchema.safeParse({ ...minimalStudioData, approvals: [{ ...mainApproval, contentDigest: 'short' }] }).success).toBe(false);
    expect(studioDataSchema.safeParse({ ...minimalStudioData, mainConversations: [{ ...mainConversation, sessionId: '' }] }).success).toBe(true);
    expect(studioDataSchema.safeParse({ ...minimalStudioData, mainConversations: [{ ...mainConversation, agentPreset: 1 }] }).success).toBe(false);
    expect(studioDataSchema.safeParse({ ...minimalStudioData, mainConversations: [{ ...mainConversation, archivedAt: NOW }], activeMainConversationId: 'conversation-1' }).success).toBe(false);
    expect(studioDataSchema.safeParse({ ...minimalStudioData, roles: [{ ...roleProfile, model: { provider: '', model: 'm', label: 'M' } }] }).success).toBe(false);
    expect(studioDataSchema.safeParse({ ...minimalStudioData, executionCatalog: 'nope' }).success).toBe(false);
  });

  it('studioDataSchema 拒绝重复的对话 id / sessionId 与指向不存在对话的 active', () => {
    const withConversation = { ...minimalStudioData, mainConversations: [mainConversation], activeMainConversationId: 'conversation-1' };
    expect(studioDataSchema.safeParse(withConversation).success).toBe(true);
    expect(studioDataSchema.safeParse({
      ...withConversation,
      mainConversations: [mainConversation, { ...mainConversation, sessionId: '' }],
    }).success).toBe(false);
    expect(studioDataSchema.safeParse({
      ...withConversation,
      mainConversations: [mainConversation, { ...mainConversation, id: 'conversation-2' }],
    }).success).toBe(false);
    expect(studioDataSchema.safeParse({
      ...withConversation,
      activeMainConversationId: 'conversation-missing',
    }).success).toBe(false);
  });

  it('studioDataSchema 丢弃未知字段且不保留 version / memories', () => {
    const polluted = {
      ...fullStudioData,
      version: 9,
      memories: [{ id: 'memory-1', text: '旧记忆' }],
      unknownTop: 'drop',
      roles: [{ ...roleProfile, unknownRole: 'drop' }],
      skills: [{ ...skill, unknownSkill: 'drop' }],
      channels: [{ ...channelPack, unknownChannel: 'drop' }],
      creations: [{ ...creationRecord, unknownCreation: 'drop' }],
      mainConversations: [{ ...mainConversation, unknownMainBot: 'drop' }],
      jobs: [{ ...mainJob, compare: { winner: 'A' }, unknownJob: 'drop' }],
      approvals: [{ ...mainApproval, unknownApproval: 'drop' }],
      creationDraft: { ...creationDraft, unknownDraft: 'drop' },
      executionCatalog: { ...executionCatalog, unknownCatalog: 'drop' },
    };
    const result = studioDataSchema.safeParse(polluted);
    expect(result.success).toBe(true);
    if (!result.success) return;
    const parsed = result.data as unknown as Record<string, any>;
    expect(parsed).not.toHaveProperty('version');
    expect(parsed).not.toHaveProperty('memories');
    expect(parsed).not.toHaveProperty('unknownTop');
    expect(parsed.roles[0]).not.toHaveProperty('unknownRole');
    expect(parsed.skills[0]).not.toHaveProperty('unknownSkill');
    expect(parsed.channels[0]).not.toHaveProperty('unknownChannel');
    expect(parsed.creations[0]).not.toHaveProperty('unknownCreation');
    expect(parsed.mainConversations[0]).not.toHaveProperty('unknownMainBot');
    expect(parsed.jobs[0]).not.toHaveProperty('unknownJob');
    expect(parsed.jobs[0].compare).toEqual({ winner: 'A' });
    expect(parsed.approvals[0]).not.toHaveProperty('unknownApproval');
    expect(parsed.creationDraft).not.toHaveProperty('unknownDraft');
    expect(parsed.executionCatalog).not.toHaveProperty('unknownCatalog');
  });

  it('带旧字段的对象：version / memories 被 strip，但缺 mainConversations 仍失败', () => {
    const legacy = { ...minimalStudioData, version: 9, memories: [] };
    const parsed = studioDataSchema.parse(legacy) as Record<string, unknown>;
    expect(parsed).not.toHaveProperty('version');
    expect(parsed).not.toHaveProperty('memories');
    const { mainConversations: _mainConversations, ...missingMainConversations } = legacy;
    expect(studioDataSchema.safeParse(missingMainConversations).success).toBe(false);
  });

  it('actionRequestSchema 拒绝空 type 并裁剪首尾空白', () => {
    expect(actionRequestSchema.safeParse({ type: '' }).success).toBe(false);
    expect(actionRequestSchema.safeParse({ type: '   ' }).success).toBe(false);
    expect(actionRequestSchema.safeParse({ type: '\t\n' }).success).toBe(false);
    expect(actionRequestSchema.safeParse({ type: 1 }).success).toBe(false);
    expect(actionRequestSchema.safeParse({}).success).toBe(false);
    expect(actionRequestSchema.safeParse({ type: 'main.start', payload: null }).success).toBe(false);
    expect(actionRequestSchema.safeParse({ type: 'main.start', payload: 'not-object' }).success).toBe(false);
    expect(actionRequestSchema.safeParse({ type: 'main.start', payload: 42 }).success).toBe(false);
    const parsed = actionRequestSchema.parse({
      type: '  creation.draft.save  ',
      payload: { idea: '想法', nested: { n: 1 }, list: [true, null] },
    });
    expect(parsed.type).toBe('creation.draft.save');
    expect(parsed.payload).toEqual({ idea: '想法', nested: { n: 1 }, list: [true, null] });
    expect(actionRequestSchema.safeParse({ type: 'ping' }).success).toBe(true);
  });

  it('空值错误信息为中文', () => {
    const action = actionRequestSchema.safeParse({ type: '  ' });
    expect(action.success).toBe(false);
    if (!action.success) expect(action.error.issues[0]?.message).toBe('不能为空');
    const model = textModelSelectionSchema.safeParse({ provider: '', model: 'm', label: 'M' });
    expect(model.success).toBe(false);
    if (!model.success) expect(model.error.issues.map(issue => issue.message)).toContain('不能为空');
  });
});

describe('parseStudioData / safeParseStudioData', () => {
  it('parseStudioData 返回解析后的 StudioData', () => {
    const parsed = parseStudioData(fullStudioData);
    expect(parsed.roles[0]?.id).toBe('role-1');
    expect(parsed.jobs[0]).toEqual(mainJob);
    expect(parsed.approvals[0]?.contentDigest).toBe(DIGEST);
    expect(parsed.executionCatalog?.defaultEnvironmentId).toBe('dsh');
  });

  it('parseStudioData 对非法输入抛出异常', () => {
    expect(() => parseStudioData({ ...minimalStudioData, mainConversations: [{ ...mainConversation, agentPreset: 1 }] })).toThrow();
    expect(() => parseStudioData({})).toThrow();
  });

  it('safeParseStudioData 返回成功或失败而不抛出', () => {
    expect(safeParseStudioData(fullStudioData).success).toBe(true);
    const result = safeParseStudioData({ ...minimalStudioData, jobs: [{ ...mainJob, status: 'unknown' }] });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.length).toBeGreaterThan(0);
  });
});
