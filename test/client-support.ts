import type { Conversation, CreationRecord, StudioData, TaskBrief } from '../src/shared/types';
import { createSeedData } from '../src/host/seed';
import { TEST_TEXT_MODEL } from './deterministic-model';
import { afterEach } from 'vitest';
import { clearCachedRemoteSnapshots } from '../src/client/remote/session-store';

// Radix Switch renders a hidden form input (sized via ResizeObserver) when it
// sits inside a <form>. jsdom, unlike DSH Desktop's browser, has no
// ResizeObserver; install a no-op observer only in that test environment.
if (typeof window !== 'undefined' && typeof (window as any).ResizeObserver === 'undefined') {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (window as any).ResizeObserver = ResizeObserverStub;
  (globalThis as any).ResizeObserver = ResizeObserverStub;
}

// Browser snapshot caches are an enhancement; clear them between tests so one
// fixture cannot seed the next test's workspace.
afterEach(() => {
  clearCachedRemoteSnapshots();
  try { window.localStorage.removeItem('creator-studio.sidebar.collapsed'); } catch { /* storage may be unavailable */ }
});

export const UI_NOW = '2026-03-03T08:00:00.000Z';

export function uiSnapshot(): StudioData {
  const data = createSeedData(UI_NOW);
  for (const role of data.roles) role.model = { ...TEST_TEXT_MODEL };
  data.executionCatalog = {
    defaultEnvironmentId: 'dsh',
    environments: [{
      id: 'dsh', name: 'DSH', kind: 'dsh', available: true, defaultAgentId: 'writer',
      agents: [
        { id: 'writer', name: '写作 Agent', isDefault: true },
        { id: 'researcher', name: '调研 Agent' },
        { id: 'broken', name: '失效 Agent', broken: '依赖加载失败' },
      ],
    }],
  };
  return data;
}

export function uiConversation(overrides: Partial<Conversation> = {}): Conversation {
  return {
    id: 'conversation-1',
    botId: 'role-llm-research',
    title: '之前的创作对话',
    titleEdited: false,
    sessionId: 'main-session',
    agentPreset: null,
    createdAt: UI_NOW,
    updatedAt: UI_NOW,
    lastActiveAt: UI_NOW,
    ...overrides,
  };
}

/** Install one active Bot conversation into a client snapshot for tests. */
export function setUiConversation(data: StudioData, overrides: Partial<Conversation> = {}): Conversation {
  const conversation = uiConversation(overrides);
  data.conversations = [conversation];
  data.activeConversationId = conversation.id;
  return conversation;
}

export function uiBrief(overrides: Partial<TaskBrief> = {}): TaskBrief {
  return {
    title: '上下文工程不是塞更多材料',
    content: '# 任务书\n\n## 背景\n团队里的上下文越来越长。\n\n## 目标\n写清楚三条取舍。',
    submittedAt: UI_NOW,
    ...overrides,
  };
}

export function addCreation(
  data: StudioData,
  overrides: Partial<CreationRecord> & { index?: number } = {},
): CreationRecord {
  const index = overrides.index ?? data.creations.length + 1;
  const { index: _index, ...fields } = overrides;
  const creation: CreationRecord = {
    id: `creation_${index}`,
    conversationId: data.conversations[0]?.id ?? 'conversation-1',
    idea: '想写一篇关于上下文工程的文章，面向工程团队。',
    roleId: 'role-llm-research',
    roleName: '大模型研究',
    attachments: [],
    brief: null,
    createdAt: UI_NOW,
    updatedAt: UI_NOW,
    ...fields,
  };
  data.creations.unshift(creation);
  return creation;
}
