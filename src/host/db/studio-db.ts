import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { asc } from 'drizzle-orm';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { studioDataSchema } from '../../shared/schemas';
import type {
  ChannelPack,
  CreationAttachment,
  CreationDraft,
  CreationRecord,
  MainApproval,
  MainConversation,
  MainJob,
  RoleProfile,
  Skill,
  StudioData,
  TaskBrief,
} from '../../shared/types';
import {
  bots,
  channels,
  creationDrafts,
  creations,
  mainApprovals,
  mainConversations,
  mainJobs,
  skills,
  studioSchema,
} from './schema';

export const STUDIO_SCHEMA_VERSION = 2;
export const STUDIO_DB_FILENAME = 'studio.db';

const MAIN_CONVERSATIONS_DDL = `
CREATE TABLE IF NOT EXISTS main_conversations (
  id TEXT PRIMARY KEY,
  ordinal INTEGER NOT NULL,
  title TEXT NOT NULL,
  title_edited INTEGER NOT NULL,
  active INTEGER NOT NULL,
  session_id TEXT NOT NULL,
  agent_preset TEXT,
  model TEXT,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_active_at TEXT NOT NULL
);`;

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
CREATE TABLE IF NOT EXISTS channels (
  id TEXT PRIMARY KEY,
  ordinal INTEGER NOT NULL,
  name TEXT NOT NULL,
  platform TEXT NOT NULL,
  format TEXT NOT NULL,
  color TEXT NOT NULL,
  context TEXT NOT NULL,
  revision INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS creations (
  id TEXT PRIMARY KEY,
  ordinal INTEGER NOT NULL,
  idea TEXT NOT NULL,
  role_id TEXT NOT NULL,
  role_name TEXT NOT NULL,
  channel_ids TEXT NOT NULL,
  channel_names TEXT NOT NULL,
  attachments TEXT NOT NULL,
  brief_session_id TEXT NOT NULL,
  brief_agent_preset TEXT,
  brief TEXT,
  execution_session_id TEXT,
  execution_agent_preset TEXT,
  executed_at TEXT,
  completed_at TEXT,
  archived_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS creation_drafts (
  id INTEGER PRIMARY KEY,
  idea TEXT NOT NULL,
  role_id TEXT,
  channel_ids TEXT NOT NULL,
  attachments TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
${MAIN_CONVERSATIONS_DDL}
CREATE TABLE IF NOT EXISTS main_jobs (
  id TEXT PRIMARY KEY,
  ordinal INTEGER NOT NULL,
  kind TEXT NOT NULL,
  status TEXT NOT NULL,
  title TEXT NOT NULL,
  main_session_id TEXT NOT NULL,
  worker_session_id TEXT,
  creation_id TEXT,
  role_id TEXT,
  role_name TEXT,
  skill_id TEXT,
  skill_name TEXT,
  summary TEXT,
  error TEXT,
  compare TEXT,
  last_event TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  completed_at TEXT
);
CREATE TABLE IF NOT EXISTS main_approvals (
  id TEXT PRIMARY KEY,
  ordinal INTEGER NOT NULL,
  kind TEXT NOT NULL,
  status TEXT NOT NULL,
  title TEXT NOT NULL,
  detail TEXT NOT NULL,
  content_digest TEXT NOT NULL,
  created_at TEXT NOT NULL,
  decided_at TEXT,
  main_session_id TEXT NOT NULL,
  creation_id TEXT,
  skill_id TEXT,
  job_id TEXT
);
CREATE INDEX IF NOT EXISTS main_jobs_status_idx ON main_jobs(status);
CREATE INDEX IF NOT EXISTS main_approvals_status_idx ON main_approvals(status);
`;

type BetterDb = BetterSQLite3Database<typeof studioSchema>;

/**
 * Drizzle-owned SQLite database for Studio business state.
 *
 * This is the terminal v0.14 format: a fresh database is seeded directly.
 * Legacy studio.json / memory.json are never read or migrated. Long-term
 * memory is owned by MemOS and lives in its own runtime database.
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
      // A rejected open (wrong schema version, corrupt tables, locked WAL switch)
      // must not leave the half-open SQLite handle behind.
      this.sqlite.close();
      throw error;
    }
  }

  private initialize(): void {
    const version = Number(this.sqlite.pragma('user_version', { simple: true }));
    if (version === 0) {
      // Terminal format: only an empty/new database is initialized. Existing
      // legacy JSON files are ignored; we never auto-upgrade their format.
      this.sqlite.transaction(() => {
        this.sqlite.exec(INITIAL_SCHEMA);
        this.sqlite.pragma(`user_version = ${STUDIO_SCHEMA_VERSION}`);
      })();
      return;
    }
    if (version !== STUDIO_SCHEMA_VERSION) {
      throw new Error(`不支持的本地数据库版本：${version}`);
    }
    // Verify the Drizzle-owned tables exist when the version marker is set.
    const tables = new Set(
      (this.sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as Array<{ name: string }>).map(row => row.name),
    );
    for (const name of ['bots', 'skills', 'channels', 'creations', 'main_conversations', 'main_jobs', 'main_approvals']) {
      if (!tables.has(name)) throw new Error(`本地数据库缺少数据表：${name}`);
    }
  }

  read(): StudioData {
    const roleRows = this.db.select().from(bots).orderBy(asc(bots.ordinal)).all();
    const skillRows = this.db.select().from(skills).orderBy(asc(skills.ordinal)).all();
    const channelRows = this.db.select().from(channels).orderBy(asc(channels.ordinal)).all();
    const creationRows = this.db.select().from(creations).orderBy(asc(creations.ordinal)).all();
    const draftRow = this.db.select().from(creationDrafts).all()[0];
    const conversationRows = this.db.select().from(mainConversations).orderBy(asc(mainConversations.ordinal)).all();
    const activeConversationRows = conversationRows.filter(row => row.active);
    if (activeConversationRows.length > 1) throw new Error('本地数据库存在多个当前主 Bot 对话');
    const jobRows = this.db.select().from(mainJobs).orderBy(asc(mainJobs.ordinal)).all();
    const approvalRows = this.db.select().from(mainApprovals).orderBy(asc(mainApprovals.ordinal)).all();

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
    const channelList: ChannelPack[] = channelRows.map(row => ({
      id: row.id,
      name: row.name,
      platform: row.platform,
      format: row.format,
      color: row.color,
      context: row.context,
      revision: row.revision,
      updatedAt: row.updatedAt,
    }));
    const creationList: CreationRecord[] = creationRows.map(row => ({
      id: row.id,
      idea: row.idea,
      roleId: row.roleId,
      roleName: row.roleName,
      channelIds: row.channelIds,
      channelNames: row.channelNames,
      attachments: row.attachments,
      briefSessionId: row.briefSessionId,
      briefAgentPreset: row.briefAgentPreset,
      brief: row.brief ?? null,
      ...(row.executionSessionId !== null ? { executionSessionId: row.executionSessionId } : {}),
      ...(row.executionAgentPreset !== null ? { executionAgentPreset: row.executionAgentPreset } : {}),
      ...(row.executedAt !== null ? { executedAt: row.executedAt } : {}),
      ...(row.completedAt !== null ? { completedAt: row.completedAt } : {}),
      ...(row.archivedAt !== null ? { archivedAt: row.archivedAt } : {}),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
    const draft: CreationDraft | null = draftRow ? {
      idea: draftRow.idea,
      roleId: draftRow.roleId,
      channelIds: draftRow.channelIds,
      attachments: draftRow.attachments,
      createdAt: draftRow.createdAt,
      updatedAt: draftRow.updatedAt,
    } : null;
    const conversationList: MainConversation[] = conversationRows.map(row => ({
      id: row.id,
      title: row.title,
      titleEdited: row.titleEdited,
      sessionId: row.sessionId,
      agentPreset: row.agentPreset,
      model: row.model ?? null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      lastActiveAt: row.lastActiveAt,
      ...(row.archivedAt !== null ? { archivedAt: row.archivedAt } : {}),
    }));
    const activeMainConversationId = activeConversationRows[0]?.id ?? null;
    const jobList: MainJob[] = jobRows.map(row => ({
      id: row.id,
      kind: row.kind as MainJob['kind'],
      status: row.status as MainJob['status'],
      title: row.title,
      mainSessionId: row.mainSessionId,
      ...(row.workerSessionId !== null ? { workerSessionId: row.workerSessionId } : {}),
      ...(row.creationId !== null ? { creationId: row.creationId } : {}),
      ...(row.roleId !== null ? { roleId: row.roleId } : {}),
      ...(row.roleName !== null ? { roleName: row.roleName } : {}),
      ...(row.skillId !== null ? { skillId: row.skillId } : {}),
      ...(row.skillName !== null ? { skillName: row.skillName } : {}),
      ...(row.summary !== null ? { summary: row.summary } : {}),
      ...(row.error !== null ? { error: row.error } : {}),
      ...(row.compare !== null ? { compare: row.compare } : {}),
      ...(row.lastEvent !== null ? { lastEvent: row.lastEvent } : {}),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      ...(row.completedAt !== null ? { completedAt: row.completedAt } : {}),
    }));
    const approvalList: MainApproval[] = approvalRows.map(row => ({
      id: row.id,
      kind: row.kind as MainApproval['kind'],
      status: row.status as MainApproval['status'],
      title: row.title,
      detail: row.detail,
      contentDigest: row.contentDigest,
      createdAt: row.createdAt,
      ...(row.decidedAt !== null ? { decidedAt: row.decidedAt } : {}),
      mainSessionId: row.mainSessionId,
      ...(row.creationId !== null ? { creationId: row.creationId } : {}),
      ...(row.skillId !== null ? { skillId: row.skillId } : {}),
      ...(row.jobId !== null ? { jobId: row.jobId } : {}),
    }));

    return studioDataSchema.parse({
      roles,
      skills: skillList,
      channels: channelList,
      creations: creationList,
      mainConversations: conversationList,
      activeMainConversationId,
      jobs: jobList,
      approvals: approvalList,
      creationDraft: draft,
    }) as StudioData;
  }

  /** Atomically replace the durable snapshot. The in-memory engine commits only after this succeeds. */
  write(data: StudioData): void {
    this.db.transaction(tx => {
      tx.delete(bots).run();
      tx.delete(skills).run();
      tx.delete(channels).run();
      tx.delete(creations).run();
      tx.delete(creationDrafts).run();
      tx.delete(mainConversations).run();
      tx.delete(mainJobs).run();
      tx.delete(mainApprovals).run();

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
      if (data.channels.length) {
        tx.insert(channels).values(data.channels.map((channel, ordinal) => ({
          id: channel.id,
          ordinal,
          name: channel.name,
          platform: channel.platform,
          format: channel.format,
          color: channel.color,
          context: channel.context,
          revision: channel.revision,
          updatedAt: channel.updatedAt,
        }))).run();
      }
      if (data.creations.length) {
        tx.insert(creations).values(data.creations.map((creation, ordinal) => ({
          id: creation.id,
          ordinal,
          idea: creation.idea,
          roleId: creation.roleId,
          roleName: creation.roleName,
          channelIds: creation.channelIds,
          channelNames: creation.channelNames,
          attachments: creation.attachments as CreationAttachment[],
          briefSessionId: creation.briefSessionId,
          briefAgentPreset: creation.briefAgentPreset,
          brief: creation.brief as TaskBrief | null,
          executionSessionId: creation.executionSessionId ?? null,
          executionAgentPreset: creation.executionAgentPreset ?? null,
          executedAt: creation.executedAt ?? null,
          completedAt: creation.completedAt ?? null,
          archivedAt: creation.archivedAt ?? null,
          createdAt: creation.createdAt,
          updatedAt: creation.updatedAt,
        }))).run();
      }
      if (data.creationDraft) {
        tx.insert(creationDrafts).values({
          id: 1,
          idea: data.creationDraft.idea,
          roleId: data.creationDraft.roleId,
          channelIds: data.creationDraft.channelIds,
          attachments: data.creationDraft.attachments,
          createdAt: data.creationDraft.createdAt,
          updatedAt: data.creationDraft.updatedAt,
        }).run();
      }
      if (data.mainConversations.length) {
        tx.insert(mainConversations).values(data.mainConversations.map((conversation, ordinal) => ({
          id: conversation.id,
          ordinal,
          title: conversation.title,
          titleEdited: conversation.titleEdited,
          active: conversation.id === data.activeMainConversationId,
          sessionId: conversation.sessionId,
          agentPreset: conversation.agentPreset,
          model: conversation.model,
          archivedAt: conversation.archivedAt ?? null,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt,
          lastActiveAt: conversation.lastActiveAt,
        }))).run();
      }
      if (data.jobs.length) {
        tx.insert(mainJobs).values(data.jobs.map((job, ordinal) => ({
          id: job.id,
          ordinal,
          kind: job.kind,
          status: job.status,
          title: job.title,
          mainSessionId: job.mainSessionId,
          workerSessionId: job.workerSessionId ?? null,
          creationId: job.creationId ?? null,
          roleId: job.roleId ?? null,
          roleName: job.roleName ?? null,
          skillId: job.skillId ?? null,
          skillName: job.skillName ?? null,
          summary: job.summary ?? null,
          error: job.error ?? null,
          compare: job.compare === undefined ? null : job.compare,
          lastEvent: job.lastEvent ?? null,
          createdAt: job.createdAt,
          updatedAt: job.updatedAt,
          completedAt: job.completedAt ?? null,
        }))).run();
      }
      if (data.approvals.length) {
        tx.insert(mainApprovals).values(data.approvals.map((approval, ordinal) => ({
          id: approval.id,
          ordinal,
          kind: approval.kind,
          status: approval.status,
          title: approval.title,
          detail: approval.detail,
          contentDigest: approval.contentDigest,
          createdAt: approval.createdAt,
          decidedAt: approval.decidedAt ?? null,
          mainSessionId: approval.mainSessionId,
          creationId: approval.creationId ?? null,
          skillId: approval.skillId ?? null,
          jobId: approval.jobId ?? null,
        }))).run();
      }
    });
  }

  close(): void {
    this.sqlite.close();
  }
}
