// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { MainApproval, MainJob, StudioData } from '../src/shared/types';
import { addCreation, uiBrief, uiSnapshot } from './client-support';
import { TEST_REASONING_MODEL, TEST_TEXT_MODEL } from './deterministic-model';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

const digest = 'a'.repeat(64);

function approval(over: Partial<MainApproval> = {}): MainApproval {
  return {
    id: 'approval_1', kind: 'execute', status: 'pending', title: '开始创作《上下文工程》',
    detail: 'Bot：大模型研究 · 平台：小红书图文', contentDigest: digest, createdAt: '2026-03-03T08:00:00.000Z',
    jobId: 'job_brief', creationId: 'creation_1', ...over,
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
  snap.mainBot = {
    sessionId: 'main-session', agentPreset: 'main', model: { ...TEST_TEXT_MODEL },
    createdAt: '2026-03-03T08:00:00.000Z', updatedAt: '2026-03-03T08:00:00.000Z',
  };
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
    if (type === 'main.approval.decide') {
      return { snapshot, result: { status: payload.approved ? 'approved' : 'rejected', approvalId: payload.approvalId } };
    }
    return { snapshot, result: {} };
  });
}

function setup(snapshot = mainSnapshot()) {
  const runAction = actionFor(snapshot);
  const onOpenSession = vi.fn().mockResolvedValue(true);
  render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={onOpenSession} />);
  return { snapshot, runAction, onOpenSession };
}

function railNav() {
  return screen.getByRole('navigation', { name: '创作工作台' });
}

function railButton(name: string | RegExp) {
  return within(railNav()).getByRole('button', { name });
}

describe('CreatePage composer-centric workspace', () => {
  it('keeps composer first and switches pending, tasks and records through the right rail', () => {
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
    expect(screen.getByLabelText('创作想法')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '待确认' })).toBeNull();
    expect(screen.getByText('有 2 项等待你确认。')).toBeTruthy();
    expect(screen.queryByText('待定的任务书')).toBeNull();
    expect(railButton('新创作').getAttribute('aria-current')).toBe('page');
    expect(railButton('待确认 2')).toBeTruthy();
    expect(railButton('任务 3')).toBeTruthy();
    expect(railButton('创作记录 2')).toBeTruthy();
    expect(screen.getByText('1 项待确认 · 2 项进行中')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '查看待确认' }));
    expect(screen.getByRole('heading', { name: '待确认' })).toBeTruthy();
    expect(screen.getByText('开始创作《上下文工程》')).toBeTruthy();
    expect(screen.getByText('待确认任务书')).toBeTruthy();
    expect(screen.getByText('待定的任务书')).toBeTruthy();
    expect(railButton('待确认 2').getAttribute('aria-current')).toBe('page');

    fireEvent.click(railButton('任务 3'));
    expect(screen.getByRole('heading', { name: '任务' })).toBeTruthy();
    expect(screen.getByText('进行中的任务')).toBeTruthy();
    expect(screen.getByText('已完成的任务')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '打开「进行中的任务」的工作会话' }));
    expect(onOpenSession).toHaveBeenCalledWith('worker-run');

    fireEvent.click(railButton('创作记录 2'));
    expect(screen.getByRole('heading', { name: '创作记录' })).toBeTruthy();
    expect(screen.getByText('待定的任务书')).toBeTruthy();
    expect(screen.getByText('已启动的创作')).toBeTruthy();
    expect(screen.getByTitle('1 个附件：资料.txt')).toBeTruthy();
    expect(railButton('创作记录 2').getAttribute('aria-current')).toBe('page');

    fireEvent.click(railButton('新创作'));
    expect(screen.getByLabelText('创作想法')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '创作记录' })).toBeNull();
    expect(railButton('新创作').getAttribute('aria-current')).toBe('page');
  });

  it('shows quiet empty states for every secondary view when there is no work', () => {
    const snapshot = mainSnapshot({ mainBot: null, jobs: [], approvals: [], creations: [] });
    setup(snapshot);

    expect((screen.getByRole('button', { name: '模型' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '开始对话' }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByText('还没有会话；开始对话，让主 Bot 帮你调度。')).toBeTruthy();
    expect(screen.getByText('跟随 DSH 默认模型')).toBeTruthy();
    expect(screen.getByText('0 项待确认 · 0 项进行中')).toBeTruthy();

    fireEvent.click(railButton('待确认'));
    expect(screen.getByText('没有等待你确认的卡片')).toBeTruthy();
    fireEvent.click(railButton('任务'));
    expect(screen.getByText('还没有任务')).toBeTruthy();
    fireEvent.click(railButton('创作记录'));
    expect(screen.getByText('还没有创作记录。')).toBeTruthy();
  });

  it('starts or continues a main Bot conversation and opens the model modal from the rail', async () => {
    const empty = mainSnapshot({ mainBot: null });
    const first = setup(empty);
    let finishStart: (value: any) => void = () => {};
    first.runAction.mockImplementationOnce(() => new Promise(resolve => { finishStart = resolve; })) as any;
    fireEvent.click(screen.getByRole('button', { name: '开始对话' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '正在进入…' })).toBeTruthy());
    expect(first.runAction).toHaveBeenCalledWith('main.start');
    finishStart({ snapshot: empty, result: { sessionId: 'main-new' } });
    await waitFor(() => expect(first.onOpenSession).toHaveBeenCalledWith('main-new'));
    await waitFor(() => expect(screen.getByRole('button', { name: '开始对话' })).toBeTruthy());

    cleanup();
    const snapshot = mainSnapshot();
    snapshot.mainBot!.model = { ...TEST_REASONING_MODEL };
    setup(snapshot);
    expect(screen.getByText('测试模型 · test · High')).toBeTruthy();
    const modelButton = screen.getByRole('button', { name: '模型' }) as HTMLButtonElement;
    expect(modelButton.disabled).toBe(false);
    expect(screen.getByRole('button', { name: '继续对话' })).toBeTruthy();
    fireEvent.click(modelButton);
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByText('主 Bot 模型')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('resolves main Bot approvals in the pending view and reports rejection, stale cards and failed replies', async () => {
    const snapshot = mainSnapshot({ approvals: [approval()] });
    const { runAction } = setup(snapshot);
    fireEvent.click(railButton('待确认 1'));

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

  it('moves from the pending queue into the focused brief review with a return to new composition', () => {
    const snapshot = mainSnapshot();
    addCreation(snapshot, { index: 1, id: 'creation_first', roleName: '大模型研究', brief: uiBrief({ title: '第一份待确认任务书' }) });
    addCreation(snapshot, { index: 2, id: 'creation_second', roleName: '云原生技术', brief: uiBrief({ title: '第二份待确认任务书' }) });
    setup(snapshot);

    fireEvent.click(railButton('待确认 2'));
    expect(screen.getAllByRole('button', { name: '审阅任务书' })).toHaveLength(2);
    fireEvent.click(screen.getAllByRole('button', { name: '审阅任务书' })[0]);
    expect((screen.getByLabelText('任务书标题') as HTMLInputElement).value).toBe('第二份待确认任务书');
    expect(railButton('新创作').getAttribute('aria-current')).toBe('page');

    fireEvent.click(screen.getByRole('button', { name: '第一份待确认任务书' }));
    expect((screen.getByLabelText('任务书标题') as HTMLInputElement).value).toBe('第一份待确认任务书');
    fireEvent.click(screen.getByRole('button', { name: '返回新创作' }));
    expect(screen.getByLabelText('创作想法')).toBeTruthy();
  });

  it('falls back to the idea and omits channel separators when a pending brief is blank', () => {
    const snapshot = mainSnapshot();
    addCreation(snapshot, {
      id: 'creation_blank', idea: '只有灵感还空着', brief: uiBrief({ title: '   ', content: '正文' }),
      channelIds: [], channelNames: [],
    });
    setup(snapshot);
    fireEvent.click(railButton('待确认 1'));
    expect(screen.getByText('只有灵感还空着')).toBeTruthy();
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
    expect(screen.getByLabelText('创作想法')).toBeTruthy();
    expect(screen.getByRole('button', { name: '待确认 2' })).toBeTruthy();
    expect(screen.getByText('有 2 项等待你确认。')).toBeTruthy();
    view.unmount();

    render(<ui.App __api={api} __view="main" />);
    expect(await screen.findByRole('heading', { name: '创作' })).toBeTruthy();
    expect(within(screen.getByRole('navigation', { name: '工作区' })).getByRole('button', { name: '创作 2' }).getAttribute('aria-current')).toBe('page');
  });
});
