import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type {
  ChannelPack,
  CreationAttachment,
  CreationDraft,
  MainApproval,
  MainJob,
  RoleProfile,
  Skill,
  TaskBrief,
  TextModelSelection,
} from '../../shared/types';

/** Durable Studio state. Every collection keeps its display order in `ordinal`. */
export const bots = sqliteTable('bots', {
  id: text('id').primaryKey(),
  ordinal: integer('ordinal').notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  instructions: text('instructions').notNull(),
  skillIds: text('skill_ids', { mode: 'json' }).$type<string[]>().notNull(),
  revision: integer('revision').notNull(),
  updatedAt: text('updated_at').notNull(),
  execution: text('execution', { mode: 'json' }).$type<RoleProfile['execution']>().notNull(),
  model: text('model', { mode: 'json' }).$type<TextModelSelection | null>(),
});

export const skills = sqliteTable('skills', {
  id: text('id').primaryKey(),
  ordinal: integer('ordinal').notNull(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  draftFiles: text('draft_files', { mode: 'json' }).$type<Skill['draftFiles']>().notNull(),
  stableVersion: integer('stable_version').notNull(),
  stableHistory: text('stable_history', { mode: 'json' }).$type<number[]>().notNull(),
  versions: text('versions', { mode: 'json' }).$type<Skill['versions']>().notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const channels = sqliteTable('channels', {
  id: text('id').primaryKey(),
  ordinal: integer('ordinal').notNull(),
  name: text('name').notNull(),
  platform: text('platform').notNull(),
  format: text('format').notNull(),
  color: text('color').notNull(),
  context: text('context').notNull(),
  revision: integer('revision').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const creations = sqliteTable('creations', {
  id: text('id').primaryKey(),
  ordinal: integer('ordinal').notNull(),
  idea: text('idea').notNull(),
  roleId: text('role_id').notNull(),
  roleName: text('role_name').notNull(),
  channelIds: text('channel_ids', { mode: 'json' }).$type<string[]>().notNull(),
  channelNames: text('channel_names', { mode: 'json' }).$type<string[]>().notNull(),
  attachments: text('attachments', { mode: 'json' }).$type<CreationAttachment[]>().notNull(),
  briefSessionId: text('brief_session_id').notNull(),
  briefAgentPreset: text('brief_agent_preset'),
  brief: text('brief', { mode: 'json' }).$type<TaskBrief | null>(),
  executionSessionId: text('execution_session_id'),
  executionAgentPreset: text('execution_agent_preset'),
  executedAt: text('executed_at'),
  completedAt: text('completed_at'),
  archivedAt: text('archived_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const creationDrafts = sqliteTable('creation_drafts', {
  id: integer('id').primaryKey(),
  idea: text('idea').notNull(),
  roleId: text('role_id'),
  channelIds: text('channel_ids', { mode: 'json' }).$type<string[]>().notNull(),
  attachments: text('attachments', { mode: 'json' }).$type<CreationAttachment[]>().notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const mainConversations = sqliteTable('main_conversations', {
  id: text('id').primaryKey(),
  ordinal: integer('ordinal').notNull(),
  title: text('title').notNull(),
  titleEdited: integer('title_edited', { mode: 'boolean' }).notNull(),
  active: integer('active', { mode: 'boolean' }).notNull(),
  sessionId: text('session_id').notNull(),
  agentPreset: text('agent_preset'),
  model: text('model', { mode: 'json' }).$type<TextModelSelection | null>(),
  archivedAt: text('archived_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  lastActiveAt: text('last_active_at').notNull(),
});

export const mainJobs = sqliteTable('main_jobs', {
  id: text('id').primaryKey(),
  ordinal: integer('ordinal').notNull(),
  kind: text('kind').notNull(),
  status: text('status').notNull(),
  title: text('title').notNull(),
  mainSessionId: text('main_session_id').notNull(),
  workerSessionId: text('worker_session_id'),
  creationId: text('creation_id'),
  roleId: text('role_id'),
  roleName: text('role_name'),
  skillId: text('skill_id'),
  skillName: text('skill_name'),
  summary: text('summary'),
  error: text('error'),
  compare: text('compare', { mode: 'json' }).$type<unknown>(),
  lastEvent: text('last_event'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  completedAt: text('completed_at'),
});

export const mainApprovals = sqliteTable('main_approvals', {
  id: text('id').primaryKey(),
  ordinal: integer('ordinal').notNull(),
  kind: text('kind').notNull(),
  status: text('status').notNull(),
  title: text('title').notNull(),
  detail: text('detail').notNull(),
  contentDigest: text('content_digest').notNull(),
  createdAt: text('created_at').notNull(),
  decidedAt: text('decided_at'),
  mainSessionId: text('main_session_id').notNull(),
  creationId: text('creation_id'),
  skillId: text('skill_id'),
  jobId: text('job_id'),
});

/** Only Drizzle-owned Studio state lives here. MemOS owns its own database. */
export const studioSchema = { bots, skills, channels, creations, creationDrafts, mainConversations, mainJobs, mainApprovals };
