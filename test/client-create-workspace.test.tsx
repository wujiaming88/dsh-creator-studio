// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { MainApproval, MainJob, StudioData } from '../src/shared/types';
import { addCreation, uiBrief, uiSnapshot, setUiMainConversation } from './client-support';
import { TEST_REASONING_MODEL, TEST_TEXT_MODEL } from './deterministic-model';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

const digest = 'a'.repeat(64);

function approval(over: Partial<MainApproval> = {}): MainApproval {
  return {
    id: 'approval_1', kind: 'execute', status: 'pending', title: '开始创作《上下文工程》',
    detail: 'Bot：大模型研究 · 平台：小红书图文', contentDigest: digest, createdAt: '2026-03-03T08:00:00.000Z',
    jobId: 'job_brief', creationId: 'creation_1', mainSessionId: 'main-session', ...over,
  };
}

function job(over: Partial<MainJob> = {}): MainJob {
  return {
    id: 'job_brief', kind: 'brief', status: 'running', title: '上下文工程', mainSessionId: 'main-session',
    workerSessionId: 'worker-brief', createdAt: '2026-03-03T08:00:00.000Z', updatedAt: '2026-03-03T08:00:00.000Z', ...over,
  };
}

function mainSnapshot(over: Partial<StudioData> = {}): StudioData {
  const snap = uiSnapshot();
  setUiMainConversation(snap, {
    sessionId: 'main-session', agentPreset: 'main', model: { ...TEST_TEXT_MODEL },
  });
  snap.jobs = [];
  snap.approvals = [];
  return { ...snap, ...over };
}

function actionFor(snapshot: StudioData): any {
  return vi.fn(async (type: string, payload: Record<string, unknown> = {}) => {
    if (type === 'model.catalog') {
      return {
        snapshot,
        result: {
          available: true,
          providers: [{ id: 'test', name: '测试服务', models: [{ id: 'deterministic', name: '测试模型' }] }],
          default: { provider: 'test', model: 'deterministic' },
          failures: [],
        },
      };
    }
    if (type === 'main.start') return { snapshot, result: { sessionId: 'main-session' } };
    if (type === 'main.chat') {
      const active = snapshot.mainConversations.find(item => item.id === snapshot.activeMainConversationId);
      return { snapshot, result: { sessionId: active?.sessionId ?? 'main-session', resumed: Boolean(active?.sessionId), attachmentCount: 0 } };
    }
    if (type === 'main.approval.decide') {
      return { snapshot, result: { status: payload.approved ? 'approved' : 'rejected', approvalId: payload.approvalId } };
    }
    return { snapshot, result: {} };
  });
}

function chatAccess(entries: any[] = []) {
  const binding = {
    eventSource: {
      getSnapshot: () => ({ entries, hasMore: false }),
      subscribe: () => () => {},
    },
    session: {
      getSnapshot: () => ({ running: false, loadingOlder: false, openState: 'ready', lastAgentError: null }),
      subscribe: () => () => {},
      loadOlder: vi.fn().mockResolvedValue(undefined),
    },
  };
  return {
    retainSession: vi.fn(() => ({ ready: Promise.resolve(binding), release: vi.fn() })),
  };
}

function setup(snapshot = mainSnapshot(), chat = chatAccess()) {
  const runAction = actionFor(snapshot);
  const onOpenSession = vi.fn().mockResolvedValue(true);
  render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={onOpenSession} mainChat={chat} />);
  return { snapshot, runAction, onOpenSession, chat };
}

function workbench() {
  return screen.getByRole('dialog', { name: '工作台' });
}

function workbenchButton(name: string | RegExp) {
  return within(workbench()).getByRole('button', { name });
}

function openWorkbench(tab?: '待确认' | '任务' | '创作记录') {
  fireEvent.click(screen.getByRole('button', { name: /^工作台/ }));
  if (tab) {
    fireEvent.click(within(workbench()).getByRole('button', { name: new RegExp(`^${tab}(?: \\d+)?$`) }));
  }
  return workbench();
}

describe('CreatePage composer-centric workspace', () => {
  it('keeps composer first and opens pending, tasks and records on demand in the workbench drawer', () => {
    const snapshot = mainSnapshot();
    addCreation(snapshot, { id: 'creation_pending', roleName: '云原生技术', brief: uiBrief({ title: '待定的任务书' }) });
    addCreation(snapshot, {
      id: 'creation_done', roleName: '大模型研究', brief: uiBrief({ title: '已启动的创作' }),
      executionSessionId: 'exec-1', executedAt: '2026-03-03T08:01:00.000Z',
      attachments: [{
        id: 'att_1', kind: 'file', name: '资料.txt', mediaType: 'text/plain', uploadBytes: 12,
        createdAt: '2026-03-03T08:00:00.000Z', file: { attachmentId: 'sha256:file', name: '资料.txt', bytes: 12 },
      }] as any,
    });
    snapshot.approvals = [approval()];
    snapshot.jobs = [
      job({ id: 'job_run', status: 'running', title: '进行中的任务', workerSessionId: 'worker-run' }),
      job({ id: 'job_wait', status: 'waiting', title: '等待中的任务', workerSessionId: undefined }),
      job({ id: 'job_done', status: 'completed', title: '已完成的任务', workerSessionId: undefined }),
    ];
    const { onOpenSession } = setup(snapshot);

    expect(screen.getByRole('heading', { name: '创作' })).toBeTruthy();
    expect(screen.getByLabelText('给主 Bot 发消息')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '待确认' })).toBeNull();
    expect(screen.queryByRole('dialog', { name: '工作台' })).toBeNull();
    expect(screen.getByRole('button', { name: '工作台，2 项待确认' })).toBeTruthy();
    expect(screen.queryByText('有 2 项等待你确认。')).toBeNull();
    expect(screen.queryByText('待定的任务书')).toBeNull();
    expect(screen.queryByRole('navigation', { name: '创作工作台' })).toBeNull();
    expect(screen.queryByRole('button', { name: '模型' })).toBeNull();
    expect(screen.getByRole('button', { name: '主 Bot 模型：测试模型' }).getAttribute('title')).toContain('测试模型');
    const openSession = screen.getByRole('button', { name: '在 DSH 中打开' });
    expect(openSession.textContent).toBe('');
    expect(openSession.getAttribute('title')).toBe('在 DSH 中打开主 Bot 会话（DSH 原生视图）');

    openWorkbench();
    expect(workbenchButton('待确认 2').getAttribute('aria-pressed')).toBe('true');
    expect(within(workbench()).getByText('开始创作《上下文工程》')).toBeTruthy();
    expect(within(workbench()).getByText('待确认任务书')).toBeTruthy();
    expect(within(workbench()).getByText('待定的任务书')).toBeTruthy();

    fireEvent.click(workbenchButton('任务 3'));
    expect(within(workbench()).getByText('进行中的任务')).toBeTruthy();
    expect(within(workbench()).getByText('已完成的任务')).toBeTruthy();
    fireEvent.click(within(workbench()).getByRole('button', { name: '打开「进行中的任务」的工作会话' }));
    expect(onOpenSession).toHaveBeenCalledWith('worker-run');

    fireEvent.click(workbenchButton('创作记录 2'));
    expect(within(workbench()).getByText('待定的任务书')).toBeTruthy();
    expect(within(workbench()).getByText('已启动的创作')).toBeTruthy();
    expect(within(workbench()).getByTitle('1 个附件：资料.txt')).toBeTruthy();
    expect(workbenchButton('创作记录 2').getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(workbenchButton('关闭'));
    expect(screen.queryByRole('dialog', { name: '工作台' })).toBeNull();
    expect(screen.getByLabelText('给主 Bot 发消息')).toBeTruthy();
    expect(screen.getByRole('button', { name: '工作台，2 项待确认' })).toBeTruthy();
  });

  it('shows quiet empty states and keeps the one composer available without a main Bot session', () => {
    const snapshot = mainSnapshot({ mainConversations: [], activeMainConversationId: null, jobs: [], approvals: [], creations: [] });
    setup(snapshot);

    const modelTrigger = screen.getByRole('button', { name: '主 Bot 模型：跟随 DSH 默认模型' }) as HTMLButtonElement;
    expect(modelTrigger.disabled).toBe(false);
    expect(modelTrigger.getAttribute('title')).toBe('跟随 DSH 默认模型');
    expect(screen.queryByRole('button', { name: '开始对话' })).toBeNull();
    expect(screen.queryByRole('button', { name: '继续对话' })).toBeNull();
    expect(screen.queryByRole('button', { name: '在 DSH 中打开' })).toBeNull();
    expect(screen.getByText('跟随 DSH 默认模型')).toBeTruthy();
    expect(screen.queryByText('说说你想创作什么')).toBeNull();
    expect(screen.getByLabelText('给主 Bot 发消息')).toBeTruthy();

    openWorkbench();
    expect(within(workbench()).getByText('还没有创作记录。')).toBeTruthy();
    fireEvent.click(workbenchButton('待确认'));
    expect(within(workbench()).getByText('没有等待你确认的卡片')).toBeTruthy();
    fireEvent.click(workbenchButton('任务'));
    expect(within(workbench()).getByText('还没有任务')).toBeTruthy();
    fireEvent.click(workbenchButton('创作记录'));
    expect(within(workbench()).getByText('还没有创作记录。')).toBeTruthy();
  });

  it('renders the retained main Bot conversation and opens the model modal from the chat header', async () => {
    const snapshot = mainSnapshot();
    snapshot.mainConversations[0].model = { ...TEST_REASONING_MODEL };
    const entries = [
      {
        type: 'event',
        event: {
          type: 'user/message', seq: 2, time: 1,
          data: { role: 'user', source: { kind: 'creator-studio' }, content: [{ type: 'text', text: '帮我写一篇上下文工程文章' }] },
        },
      },
      {
        type: 'event',
        event: {
          type: 'assistant/message', seq: 3, time: 2,
          data: { turn: 1, step: 1, message: { role: 'assistant', content: [{ type: 'text', text: '已经安排大模型研究起草任务书。' }] } },
        },
      },
    ];
    const { chat, onOpenSession } = setup(snapshot, chatAccess(entries));
    expect(await screen.findByText('帮我写一篇上下文工程文章')).toBeTruthy();
    expect(screen.getByText('已经安排大模型研究起草任务书。')).toBeTruthy();
    expect(chat.retainSession).toHaveBeenCalledWith('main-session');
    const modelButton = screen.getByRole('button', { name: '主 Bot 模型：测试模型 · High' }) as HTMLButtonElement;
    expect(modelButton.getAttribute('title')).toContain('High');
    expect(modelButton.disabled).toBe(false);
    fireEvent.click(modelButton);
    const menu = screen.getByRole('menu', { name: '主 Bot 模型设置' });
    expect(within(menu).getByRole('menuitem', { name: /^模型/ })).toBeTruthy();
    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull();
    expect(document.activeElement).toBe(modelButton);

    fireEvent.click(screen.getByRole('button', { name: '在 DSH 中打开' }));
    await waitFor(() => expect(onOpenSession).toHaveBeenCalledWith('main-session'));
  });

  it('resolves main Bot approvals in the pending view and reports rejection, stale cards and failed replies', async () => {
    const snapshot = mainSnapshot({ approvals: [approval()] });
    const { runAction } = setup(snapshot);
    openWorkbench('待确认');

    runAction.mockResolvedValueOnce({ snapshot, result: { status: 'rejected', approvalId: 'approval_1' } });
    fireEvent.click(screen.getByRole('button', { name: '拒绝' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.approval.decide', { approvalId: 'approval_1', approved: false }));
    expect(await screen.findByText('已拒绝；任务书或草稿仍然保留，可以继续修改。')).toBeTruthy();

    runAction.mockResolvedValueOnce({ snapshot, result: { status: 'approved', approvalId: 'approval_1' } });
    fireEvent.click(screen.getByRole('button', { name: '确认 开始创作《上下文工程》' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.approval.decide', { approvalId: 'approval_1', approved: true }));
    expect(await screen.findByText('已确认，Host 已按确认内容触发下一步。')).toBeTruthy();

    runAction.mockResolvedValueOnce({ snapshot, result: { stale: true } });
    fireEvent.click(screen.getByRole('button', { name: '拒绝' }));
    expect(await screen.findByText(/旧卡已失效/)).toBeTruthy();

    runAction.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: '拒绝' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(4));
    expect(screen.queryByText(/旧卡已失效/)).toBeNull();
  });

  it('moves from the pending queue into the focused brief review with a return to the conversation', () => {
    const snapshot = mainSnapshot();
    addCreation(snapshot, { index: 1, id: 'creation_first', roleName: '大模型研究', brief: uiBrief({ title: '第一份待确认任务书' }) });
    addCreation(snapshot, { index: 2, id: 'creation_second', roleName: '云原生技术', brief: uiBrief({ title: '第二份待确认任务书' }) });
    setup(snapshot);

    const dialog = openWorkbench('待确认');
    expect(within(dialog).getAllByRole('button', { name: '审阅任务书' })).toHaveLength(2);
    fireEvent.click(within(dialog).getAllByRole('button', { name: '审阅任务书' })[0]);
    expect((screen.getByLabelText('任务书标题') as HTMLInputElement).value).toBe('第二份待确认任务书');
    expect(screen.queryByRole('dialog', { name: '工作台' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '第一份待确认任务书' }));
    expect((screen.getByLabelText('任务书标题') as HTMLInputElement).value).toBe('第一份待确认任务书');
    fireEvent.click(screen.getByRole('button', { name: '返回对话' }));
    expect(screen.getByLabelText('给主 Bot 发消息')).toBeTruthy();
  });

  it('falls back to the idea and omits channel separators when a pending brief is blank', () => {
    const snapshot = mainSnapshot();
    addCreation(snapshot, {
      id: 'creation_blank', idea: '只有灵感还空着', brief: uiBrief({ title: '   ', content: '正文' }),
      channelIds: [], channelNames: [],
    });
    setup(snapshot);
    openWorkbench('待确认');
    expect(within(workbench()).getByText('只有灵感还空着')).toBeTruthy();
    const subtitle = document.querySelector('.cs-briefQueue .cs-mainItemSub');
    expect(subtitle?.textContent).toContain('大模型研究');
    expect(subtitle?.textContent).not.toContain('· ·');
  });
});

describe('merged 创作 entry in App shell', () => {
  it('uses 创作 as the default section and folds pending approvals and briefs into its single badge', async () => {
    const snapshot = mainSnapshot({ approvals: [approval()] });
    addCreation(snapshot, { brief: uiBrief({ title: '待确认消息' }) });
    const api = {
      snapshot: vi.fn().mockResolvedValue(snapshot),
      action: vi.fn().mockResolvedValue({ snapshot, result: {} }),
    };
    const view = render(<ui.App __api={api} />);
    expect(await screen.findByRole('heading', { name: '创作' })).toBeTruthy();
    const nav = screen.getByRole('navigation', { name: '工作区' });
    expect(within(nav).queryByRole('button', { name: '主 Bot' })).toBeNull();
    expect(within(nav).getByRole('button', { name: '创作 2' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByLabelText('给主 Bot 发消息')).toBeTruthy();
    expect(screen.getByRole('button', { name: '工作台，2 项待确认' })).toBeTruthy();
    expect(screen.queryByText('有 2 项等待你确认。')).toBeNull();
    view.unmount();

    render(<ui.App __api={api} __view="main" />);
    expect(await screen.findByRole('heading', { name: '创作' })).toBeTruthy();
    expect(within(screen.getByRole('navigation', { name: '工作区' })).getByRole('button', { name: '创作 2' }).getAttribute('aria-current')).toBe('page');
  });
});
