import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type {
  Conversation,
  ConversationModelOverride,
  CreationAttachment,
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

export const creations = sqliteTable('creations', {
  id: text('id').primaryKey(),
  ordinal: integer('ordinal').notNull(),
  conversationId: text('conversation_id').notNull(),
  idea: text('idea').notNull(),
  roleId: text('role_id').notNull(),
  roleName: text('role_name').notNull(),
  attachments: text('attachments', { mode: 'json' }).$type<CreationAttachment[]>().notNull(),
  brief: text('brief', { mode: 'json' }).$type<TaskBrief | null>(),
  executedAt: text('executed_at'),
  completedAt: text('completed_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const pendingAttachments = sqliteTable('pending_attachments', {
  id: integer('id').primaryKey(),
  attachments: text('attachments', { mode: 'json' }).$type<CreationAttachment[]>().notNull(),
});

export const conversations = sqliteTable('conversations', {
  id: text('id').primaryKey(),
  ordinal: integer('ordinal').notNull(),
  botId: text('bot_id'),
  title: text('title').notNull(),
  titleEdited: integer('title_edited', { mode: 'boolean' }).notNull(),
  active: integer('active', { mode: 'boolean' }).notNull(),
  sessionId: text('session_id').notNull(),
  agentPreset: text('agent_preset'),
  modelOverride: text('model_override', { mode: 'json' }).$type<ConversationModelOverride>(),
  runtime: text('runtime'),
  runtimeConfig: text('runtime_config', { mode: 'json' }).$type<Conversation['runtimeConfig']>(),
  archivedAt: text('archived_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  lastActiveAt: text('last_active_at').notNull(),
});

/** Only Drizzle-owned Studio state lives here. MemOS owns its own database. */
export const studioSchema = { bots, skills, creations, pendingAttachments, conversations };
