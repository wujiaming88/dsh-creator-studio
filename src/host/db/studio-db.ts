import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { asc } from 'drizzle-orm';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { studioDataSchema } from '../../shared/schemas';
import type {
  Conversation,
  CreationAttachment,
  CreationRecord,
  RoleProfile,
  Skill,
  StudioData,
  TaskBrief,
} from '../../shared/types';
import {
  bots,
  conversations,
  creations,
  pendingAttachments,
  skills,
  studioSchema,
} from './schema';

export const STUDIO_SCHEMA_VERSION = 6;
export const STUDIO_DB_FILENAME = 'studio.db';

const INITIAL_SCHEMA = `
CREATE TABLE IF NOT EXISTS bots (
  id TEXT PRIMARY KEY,
  ordinal INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  instructions TEXT NOT NULL,
  skill_ids TEXT NOT NULL,
  revision INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  execution TEXT NOT NULL,
  model TEXT
);
CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  ordinal INTEGER NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  draft_files TEXT NOT NULL,
  stable_version INTEGER NOT NULL,
  stable_history TEXT NOT NULL,
  versions TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  ordinal INTEGER NOT NULL,
  bot_id TEXT,
  title TEXT NOT NULL,
  title_edited INTEGER NOT NULL,
  active INTEGER NOT NULL,
  session_id TEXT NOT NULL,
  agent_preset TEXT,
  model_override TEXT,
  runtime TEXT,
  runtime_config TEXT,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_active_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS creations (
  id TEXT PRIMARY KEY,
  ordinal INTEGER NOT NULL,
  conversation_id TEXT NOT NULL UNIQUE,
  idea TEXT NOT NULL,
  role_id TEXT NOT NULL,
  role_name TEXT NOT NULL,
  attachments TEXT NOT NULL,
  brief TEXT,
  executed_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pending_attachments (
  id INTEGER PRIMARY KEY,
  attachments TEXT NOT NULL
);
`;

type BetterDb = BetterSQLite3Database<typeof studioSchema>;

/**
 * Drizzle-owned SQLite database for Studio business state.
 *
 * This is the v0.20 format: fresh databases are seeded directly. A v0.19.1
 * (user_version 4) database is migrated in place by adding the nullable
 * conversations.model_override column; business data is kept. Legacy
 * studio.json / memory.json and v1–v3 databases are still never read.
 * Long-term memory is owned by MemOS and lives elsewhere.
 */
export class StudioDatabase {
  readonly file: string;
  readonly sqlite: Database.Database;
  readonly db: BetterDb;
  /** True only when this constructor created a brand-new empty schema. */
  readonly fresh: boolean;

  constructor(rootDir: string) {
    mkdirSync(rootDir, { recursive: true });
    this.file = path.join(rootDir, STUDIO_DB_FILENAME);
    this.sqlite = new Database(this.file);
    try {
      this.sqlite.pragma('journal_mode = WAL');
      this.sqlite.pragma('foreign_keys = ON');
      this.sqlite.pragma('busy_timeout = 5000');
      this.db = drizzle(this.sqlite, { schema: studioSchema });
      const version = Number(this.sqlite.pragma('user_version', { simple: true }));
      this.fresh = version === 0;
      this.initialize();
    } catch (error) {
      // A rejected open must not leave the half-open SQLite handle behind.
      this.sqlite.close();
      throw error;
    }
  }

  private initialize(): void {
    const version = Number(this.sqlite.pragma('user_version', { simple: true }));
    if (version === 0) {
      this.sqlite.transaction(() => {
        this.sqlite.exec(INITIAL_SCHEMA);
        this.sqlite.pragma(`user_version = ${STUDIO_SCHEMA_VERSION}`);
      })();
      return;
    }
    if (version === 4 || version === 5) {
      this.migrateLegacy(version);
      return;
    }
    if (version !== STUDIO_SCHEMA_VERSION) {
      throw new Error(`不支持的本地数据库版本：${version}`);
    }
    this.assertTables();
  }

  private assertTables(): void {
    const tables = new Set(
      (this.sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as Array<{ name: string }>).map(row => row.name),
    );
    for (const name of ['bots', 'skills', 'conversations', 'creations', 'pending_attachments']) {
      if (!tables.has(name)) throw new Error(`本地数据库缺少数据表：${name}`);
    }
  }

  /**
   * v0.19.x stored no per-conversation model choice; v0.27.x stored no
   * session-level execution runtime. Nullable additive columns keep every
   * existing Bot, Skill, conversation and creation intact. Absence of a
   * runtime continues to mean DSH.
   */
  private migrateLegacy(version: number): void {
    this.sqlite.transaction(() => {
      this.assertTables();
      const columns = this.sqlite.prepare("PRAGMA table_info('conversations')").all() as Array<{ name: string }>;
      if (version === 4 && !columns.some(column => column.name === 'model_override')) {
        this.sqlite.exec('ALTER TABLE conversations ADD COLUMN model_override TEXT');
      }
      if (!columns.some(column => column.name === 'runtime')) {
        this.sqlite.exec('ALTER TABLE conversations ADD COLUMN runtime TEXT');
      }
      if (!columns.some(column => column.name === 'runtime_config')) {
        this.sqlite.exec('ALTER TABLE conversations ADD COLUMN runtime_config TEXT');
      }
      this.sqlite.pragma(`user_version = ${STUDIO_SCHEMA_VERSION}`);
    })();
  }

  read(): StudioData {
    const roleRows = this.db.select().from(bots).orderBy(asc(bots.ordinal)).all();
    const skillRows = this.db.select().from(skills).orderBy(asc(skills.ordinal)).all();
    const creationRows = this.db.select().from(creations).orderBy(asc(creations.ordinal)).all();
    const pendingRow = this.db.select().from(pendingAttachments).all()[0];
    const conversationRows = this.db.select().from(conversations).orderBy(asc(conversations.ordinal)).all();
    const activeConversationRows = conversationRows.filter(row => row.active);
    if (activeConversationRows.length > 1) throw new Error('本地数据库存在多个当前对话');

    const roles: RoleProfile[] = roleRows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      instructions: row.instructions,
      skillIds: row.skillIds,
      revision: row.revision,
      updatedAt: row.updatedAt,
      execution: row.execution,
      model: row.model ?? null,
    }));
    const skillList: Skill[] = skillRows.map(row => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      category: row.category,
      icon: row.icon,
      color: row.color,
      draftFiles: row.draftFiles,
      stableVersion: row.stableVersion,
      stableHistory: row.stableHistory,
      versions: row.versions,
      updatedAt: row.updatedAt,
    }));
    const creationList: CreationRecord[] = creationRows.map(row => ({
      id: row.id,
      conversationId: row.conversationId,
      idea: row.idea,
      roleId: row.roleId,
      roleName: row.roleName,
      attachments: row.attachments,
      brief: row.brief ?? null,
      ...(row.executedAt !== null ? { executedAt: row.executedAt } : {}),
      ...(row.completedAt !== null ? { completedAt: row.completedAt } : {}),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
    const conversationList: Conversation[] = conversationRows.map(row => ({
      id: row.id,
      botId: row.botId,
      title: row.title,
      titleEdited: row.titleEdited,
      sessionId: row.sessionId,
      agentPreset: row.agentPreset,
      ...(row.modelOverride !== null ? { modelOverride: row.modelOverride } : {}),
      ...(row.runtime ? { runtime: row.runtime as Conversation['runtime'] } : {}),
      ...(row.runtimeConfig ? { runtimeConfig: row.runtimeConfig } : {}),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      lastActiveAt: row.lastActiveAt,
      ...(row.archivedAt !== null ? { archivedAt: row.archivedAt } : {}),
    }));

    return studioDataSchema.parse({
      roles,
      skills: skillList,
      creations: creationList,
      conversations: conversationList,
      activeConversationId: activeConversationRows[0]?.id ?? null,
      pendingAttachments: pendingRow?.attachments ?? [],
    }) as StudioData;
  }

  /** Atomically replace the durable snapshot. The in-memory engine commits only after this succeeds. */
  write(data: StudioData, commit?: (sqlite: Database.Database) => void): void {
    this.db.transaction(tx => {
      tx.delete(bots).run();
      tx.delete(skills).run();
      tx.delete(creations).run();
      tx.delete(pendingAttachments).run();
      tx.delete(conversations).run();

      if (data.roles.length) {
        tx.insert(bots).values(data.roles.map((role, ordinal) => ({
          id: role.id,
          ordinal,
          name: role.name,
          description: role.description,
          instructions: role.instructions,
          skillIds: role.skillIds,
          revision: role.revision,
          updatedAt: role.updatedAt,
          execution: role.execution,
          model: role.model,
        }))).run();
      }
      if (data.skills.length) {
        tx.insert(skills).values(data.skills.map((skill, ordinal) => ({
          id: skill.id,
          ordinal,
          slug: skill.slug,
          name: skill.name,
          description: skill.description,
          category: skill.category,
          icon: skill.icon,
          color: skill.color,
          draftFiles: skill.draftFiles,
          stableVersion: skill.stableVersion,
          stableHistory: skill.stableHistory,
          versions: skill.versions,
          updatedAt: skill.updatedAt,
        }))).run();
      }
      if (data.creations.length) {
        tx.insert(creations).values(data.creations.map((creation, ordinal) => ({
          id: creation.id,
          ordinal,
          conversationId: creation.conversationId,
          idea: creation.idea,
          roleId: creation.roleId,
          roleName: creation.roleName,
          attachments: creation.attachments as CreationAttachment[],
          brief: creation.brief as TaskBrief | null,
          executedAt: creation.executedAt ?? null,
          completedAt: creation.completedAt ?? null,
          createdAt: creation.createdAt,
          updatedAt: creation.updatedAt,
        }))).run();
      }
      if (data.pendingAttachments.length) {
        tx.insert(pendingAttachments).values({
          id: 1,
          attachments: data.pendingAttachments as CreationAttachment[],
        }).run();
      }
      if (data.conversations.length) {
        tx.insert(conversations).values(data.conversations.map((conversation, ordinal) => ({
          id: conversation.id,
          ordinal,
          botId: conversation.botId,
          title: conversation.title,
          titleEdited: conversation.titleEdited,
          active: conversation.id === data.activeConversationId,
          sessionId: conversation.sessionId,
          agentPreset: conversation.agentPreset,
          modelOverride: conversation.modelOverride ?? null,
          runtime: conversation.runtime ?? null,
          runtimeConfig: conversation.runtimeConfig ?? null,
          archivedAt: conversation.archivedAt ?? null,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt,
          lastActiveAt: conversation.lastActiveAt,
        }))).run();
      }
      commit?.(this.sqlite);
    });
  }

  close(): void {
    this.sqlite.close();
  }
}
