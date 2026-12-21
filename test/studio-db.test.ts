import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { StudioDatabase } from '../src/host/db/studio-db';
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
const DIGEST = 'b'.repeat(64);

function fullState(): StudioData {
  const data = createSeedData(NOW);
  data.creationDraft = {
    idea: '正在构思的草稿',
    roleId: 'role-llm-research',
    channelIds: ['xiaohongshu'],
    attachments: [],
    createdAt: NOW,
    updatedAt: NOW,
  };
  data.mainConversations = [{
    id: 'conversation-1',
    title: '之前的创作对话',
    titleEdited: false,
    sessionId: 'main-s1',
    agentPreset: 'researcher',
    model: { provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'high', reasoningLabel: 'High' },
    createdAt: NOW,
    updatedAt: NOW,
    lastActiveAt: NOW,
  }];
  data.activeMainConversationId = 'conversation-1';
  data.creations = [
    {
      id: 'creation_full', idea: '完整字段', roleId: 'role-llm-research', roleName: '大模型研究',
      channelIds: ['xiaohongshu'], channelNames: ['小红书图文'], attachments: [],
      briefSessionId: 'brief-s1', briefAgentPreset: 'writer',
      brief: { title: '任务书标题', content: '# 正文', submittedAt: NOW },
      executionSessionId: 'exec-s1', executionAgentPreset: 'researcher', executedAt: NOW, completedAt: NOW, archivedAt: NOW,
      createdAt: NOW, updatedAt: NOW,
    },
    {
      id: 'creation_min', idea: '最小字段', roleId: 'role-llm-research', roleName: '大模型研究',
      channelIds: [], channelNames: [], attachments: [], briefSessionId: 'brief-s2', briefAgentPreset: null,
      brief: null, createdAt: NOW, updatedAt: NOW,
    },
  ];
  data.jobs = [
    {
      id: 'job_full', kind: 'skill_compare', status: 'completed', title: '完整任务', mainSessionId: 'main-s1',
      workerSessionId: 'worker-s1', creationId: 'creation_full', roleId: 'role-llm-research', roleName: '大模型研究',
      skillId: 'skill-source-check', skillName: '来源核查', summary: '已比较', error: '无错误路径', compare: { judge: { winner: 'A' } },
      lastEvent: 'job event', createdAt: NOW, updatedAt: NOW, completedAt: NOW,
    },
    { id: 'job_min', kind: 'brief', status: 'waiting', title: '最小任务', mainSessionId: 'main-s1', createdAt: NOW, updatedAt: NOW },
  ];
  data.approvals = [
    {
      id: 'approval_full', kind: 'publish', status: 'approved', title: '完整确认', detail: '发布说明', contentDigest: DIGEST,
      createdAt: NOW, decidedAt: NOW, mainSessionId: 'main-s1', creationId: 'creation_full', skillId: 'skill-source-check', jobId: 'job_full',
    },
    { id: 'approval_min', kind: 'execute', status: 'pending', title: '最小确认', detail: '确认说明', contentDigest: DIGEST, createdAt: NOW, mainSessionId: 'main-s1' },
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
      expect(read.creations[0]).toMatchObject({ executionAgentPreset: 'researcher', executedAt: NOW, completedAt: NOW, archivedAt: NOW });
      expect(read.jobs[0]).toMatchObject({ summary: '已比较', error: '无错误路径', compare: { judge: { winner: 'A' } }, lastEvent: 'job event', completedAt: NOW });
      expect(read.approvals[0]).toMatchObject({ decidedAt: NOW, creationId: 'creation_full', skillId: 'skill-source-check', jobId: 'job_full' });
      expect(read.mainConversations[0]).toMatchObject({ agentPreset: 'researcher', model: { reasoningEffort: 'high' } });
      expect(read.activeMainConversationId).toBe('conversation-1');
    } finally {
      db.close();
    }
  });

  it('round-trips an empty terminal state and omits absent optional values', async () => {
    const dir = await tempDir();
    const db = new StudioDatabase(dir);
    try {
      const empty: StudioData = {
        roles: [], skills: [], channels: [], creations: [], mainConversations: [], activeMainConversationId: null, jobs: [], approvals: [], creationDraft: null,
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
    db.close();
    const raw = new Database(path.join(dir, 'studio.db'));
    raw.pragma('user_version = 99');
    raw.close();
    expect(() => new StudioDatabase(dir)).toThrow('不支持的本地数据库版本：99');
    const rawAgain = new Database(path.join(dir, 'studio.db'));
    rawAgain.pragma('user_version = 1');
    rawAgain.close();
    expect(() => new StudioDatabase(dir)).toThrow('不支持的本地数据库版本：1');
  });

  it('rejects a versioned database whose Drizzle-owned table is missing', async () => {
    const dir = await tempDir();
    const db = new StudioDatabase(dir);
    db.close();
    const raw = new Database(path.join(dir, 'studio.db'));
    raw.exec('DROP TABLE main_jobs');
    raw.close();
    expect(() => new StudioDatabase(dir)).toThrow('本地数据库缺少数据表：main_jobs');
  });
});
