import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { StudioDatabase, STUDIO_SCHEMA_VERSION } from '../src/host/db/studio-db';
import { createSeedData } from '../src/host/seed';
import type { StudioData } from '../src/shared/types';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-db-'));
  dirs.push(dir);
  return dir;
}

const NOW = '2026-12-20T10:00:00.000Z';

function fullState(): StudioData {
  const data = createSeedData(NOW);
  data.pendingAttachments = [{
    id: 'attachment_pending', kind: 'file', name: '草稿资料.txt', mediaType: 'text/plain', uploadBytes: 12,
    createdAt: NOW, conversationId: 'conversation-1', file: { attachmentId: 'sha256:file', name: '草稿资料.txt', bytes: 12 },
  }];
  data.conversations = [
    {
      id: 'conversation-1', botId: 'role-llm-research', title: '之前的创作对话', titleEdited: false,
      sessionId: 'main-s1', agentPreset: 'researcher', createdAt: NOW, updatedAt: NOW, lastActiveAt: NOW,
      modelOverride: {
        mode: 'custom',
        model: { provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'high', reasoningLabel: 'High' },
      },
    },
    {
      id: 'conversation-2', botId: null, title: '新对话', titleEdited: true, sessionId: '', agentPreset: null,
      archivedAt: NOW, createdAt: NOW, updatedAt: NOW, lastActiveAt: NOW, modelOverride: { mode: 'default' },
      runtime: 'codex', runtimeConfig: { model: 'deepseek-v4.1', reasoningEffort: 'max', mode: 'workspace-write' },
    },
  ];
  data.activeConversationId = 'conversation-1';
  data.creations = [
    {
      id: 'creation_full', conversationId: 'conversation-1', idea: '完整字段', roleId: 'role-llm-research', roleName: '大模型研究',
      attachments: [], brief: { title: '任务书标题', content: '# 正文', submittedAt: NOW },
      executedAt: NOW, completedAt: NOW, createdAt: NOW, updatedAt: NOW,
    },
    {
      id: 'creation_min', conversationId: 'conversation-2', idea: '最小字段', roleId: 'role-llm-research', roleName: '大模型研究',
      attachments: [], brief: null, createdAt: NOW, updatedAt: NOW,
    },
  ];
  return data;
}

describe('StudioDatabase terminal Drizzle storage', () => {
  it('round-trips every optional field and public object shape', async () => {
    const dir = await tempDir();
    const db = new StudioDatabase(dir);
    try {
      const state = fullState();
      db.write(state);
      const read = db.read();
      expect(read).toEqual(state);
      expect(read.creations[0]).toMatchObject({ conversationId: 'conversation-1', executedAt: NOW, completedAt: NOW });
      expect(read.conversations[0]).toMatchObject({ botId: 'role-llm-research', agentPreset: 'researcher' });
      expect(read.conversations[0].modelOverride).toMatchObject({ mode: 'custom', model: { model: 'deterministic' } });
      expect(read.conversations[1]).toMatchObject({ botId: null, archivedAt: NOW });
      expect(read.conversations[1].modelOverride).toEqual({ mode: 'default' });
      expect(read.conversations[1]).toMatchObject({ runtime: 'codex', runtimeConfig: { model: 'deepseek-v4.1', reasoningEffort: 'max', mode: 'workspace-write' } });
      expect(read.activeConversationId).toBe('conversation-1');
      expect(read.pendingAttachments[0]).toMatchObject({ conversationId: 'conversation-1', name: '草稿资料.txt' });
    } finally {
      db.close();
    }
  });

  it('round-trips an empty terminal state and omits absent optional values', async () => {
    const dir = await tempDir();
    const db = new StudioDatabase(dir);
    try {
      const empty: StudioData = {
        roles: [], skills: [], creations: [], conversations: [], activeConversationId: null, pendingAttachments: [],
      };
      db.write(empty);
      expect(db.read()).toEqual(empty);
    } finally {
      db.close();
    }
  });

  it('migrates a v0.19.1 v4 database in place without losing Studio data', async () => {
    const dir = await tempDir();
    const original = fullState();
    const db = new StudioDatabase(dir);
    db.write(original);
    db.close();
    const raw = new Database(path.join(dir, 'studio.db'));
    raw.exec('ALTER TABLE conversations DROP COLUMN model_override');
    raw.exec('ALTER TABLE conversations DROP COLUMN runtime');
    raw.exec('ALTER TABLE conversations DROP COLUMN runtime_config');
    raw.pragma('user_version = 4');
    raw.close();

    const migrated = new StudioDatabase(dir);
    try {
      expect(STUDIO_SCHEMA_VERSION).toBe(6);
      expect(Number(migrated.sqlite.pragma('user_version', { simple: true }))).toBe(6);
      const columns = migrated.sqlite.prepare("PRAGMA table_info('conversations')").all() as Array<{ name: string }>;
      expect(columns.some(column => column.name === 'model_override')).toBe(true);
      expect(columns.some(column => column.name === 'runtime')).toBe(true);
      expect(columns.some(column => column.name === 'runtime_config')).toBe(true);
      const read = migrated.read();
      expect(read.roles).toEqual(original.roles);
      expect(read.skills).toEqual(original.skills);
      expect(read.creations).toEqual(original.creations);
      expect(read.pendingAttachments).toEqual(original.pendingAttachments);
      expect(read.conversations).toEqual(original.conversations.map(({ modelOverride: _override, runtime: _runtime, runtimeConfig: _runtimeConfig, ...conversation }) => conversation));
      expect(read.activeConversationId).toBe(original.activeConversationId);
    } finally {
      migrated.close();
    }
  });

  it('migrates a v5 database to v6 by adding session runtime columns without losing data', async () => {
    const dir = await tempDir();
    const original = fullState();
    const db = new StudioDatabase(dir);
    db.write(original);
    db.close();
    const raw = new Database(path.join(dir, 'studio.db'));
    raw.exec('ALTER TABLE conversations DROP COLUMN runtime');
    raw.exec('ALTER TABLE conversations DROP COLUMN runtime_config');
    raw.pragma('user_version = 5');
    raw.close();
    const migrated = new StudioDatabase(dir);
    try {
      expect(Number(migrated.sqlite.pragma('user_version', { simple: true }))).toBe(6);
      const columns = migrated.sqlite.prepare("PRAGMA table_info('conversations')").all() as Array<{ name: string }>;
      expect(columns.some(column => column.name === 'runtime')).toBe(true);
      expect(columns.some(column => column.name === 'runtime_config')).toBe(true);
      const read = migrated.read();
      expect(read.conversations).toEqual(original.conversations.map(({ runtime: _runtime, runtimeConfig: _runtimeConfig, ...conversation }) => conversation));
      expect(read.roles).toEqual(original.roles);
      expect(read.creations).toEqual(original.creations);
    } finally {
      migrated.close();
    }
  });

  it('rejects old and unknown SQLite schema versions without migrating them', async () => {
    const dir = await tempDir();
    const db = new StudioDatabase(dir);
    expect(STUDIO_SCHEMA_VERSION).toBe(6);
    db.close();
    const raw = new Database(path.join(dir, 'studio.db'));
    raw.pragma('user_version = 99');
    raw.close();
    expect(() => new StudioDatabase(dir)).toThrow('不支持的本地数据库版本：99');
    for (const oldVersion of [1, 2, 3]) {
      const rawAgain = new Database(path.join(dir, 'studio.db'));
      rawAgain.pragma(`user_version = ${oldVersion}`);
      rawAgain.close();
      expect(() => new StudioDatabase(dir)).toThrow(`不支持的本地数据库版本：${oldVersion}`);
    }
  });

  it('rejects a versioned database whose Drizzle-owned table is missing', async () => {
    const dir = await tempDir();
    const db = new StudioDatabase(dir);
    db.close();
    const raw = new Database(path.join(dir, 'studio.db'));
    raw.exec('DROP TABLE conversations');
    raw.close();
    expect(() => new StudioDatabase(dir)).toThrow('本地数据库缺少数据表：conversations');
  });
});
