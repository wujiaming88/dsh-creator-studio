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
    },
    {
      id: 'conversation-2', botId: null, title: '新对话', titleEdited: true, sessionId: '', agentPreset: null,
      archivedAt: NOW, createdAt: NOW, updatedAt: NOW, lastActiveAt: NOW,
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
      expect(read.conversations[1]).toMatchObject({ botId: null, archivedAt: NOW });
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

  it('rejects old and unknown SQLite schema versions without migrating them', async () => {
    const dir = await tempDir();
    const db = new StudioDatabase(dir);
    expect(STUDIO_SCHEMA_VERSION).toBe(4);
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
