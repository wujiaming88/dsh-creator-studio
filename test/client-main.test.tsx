// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { MainApproval, MainJob, StudioData } from '../src/shared/types';
import { MEMOS_VIEWER_URL } from '../src/shared/constants';
import { UI_NOW, uiSnapshot, setUiMainConversation } from './client-support';
import { TEST_TEXT_MODEL } from './deterministic-model';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

const digest = 'a'.repeat(64);

function approval(over: Partial<MainApproval> = {}): MainApproval {
  return {
    id: 'approval_1', kind: 'execute', status: 'pending', title: '开始创作《上下文工程》',
    detail: 'Bot：大模型研究 · 平台：小红书图文', contentDigest: digest, createdAt: UI_NOW, jobId: 'job_brief', creationId: 'creation_1', mainSessionId: 'main-session', ...over,
  };
}

function job(over: Partial<MainJob> = {}): MainJob {
  return {
    id: 'job_brief', kind: 'brief', status: 'running', title: '上下文工程', mainSessionId: 'main-session',
    workerSessionId: 'worker-brief', createdAt: UI_NOW, updatedAt: UI_NOW, ...over,
  };
}

function mainSnapshot(over: Partial<StudioData> = {}): StudioData {
  const snap = uiSnapshot();
  setUiMainConversation(snap, { sessionId: 'main-session', agentPreset: 'main', model: { ...TEST_TEXT_MODEL } });
  snap.jobs = [];
  snap.approvals = [];
  return { ...snap, ...over };
}

function makeAction(result: any = {}, snapshot = mainSnapshot()) {
  return vi.fn(async (type: string, payload: Record<string, unknown> = {}) => {
    if (type === 'model.catalog') {
      return {
        snapshot,
        result: {
          available: true,
          providers: [{ id: 'test', name: '测试服务', models: [{ id: 'deterministic', name: '测试模型', reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'high' } }] }],
          default: { provider: 'test', model: 'deterministic', reasoningEffort: 'high' },
          failures: [],
        },
      };
    }
    if (type === 'main.start') return { snapshot, result: { sessionId: 'main-session' } };
    if (type === 'main.approval.decide') {
      if (!payload.approved) return { snapshot, result: { status: 'rejected', approvalId: payload.approvalId } };
      if (result?.stale && result.approvalId === payload.approvalId) return { snapshot, result };
      return { snapshot, result: { status: 'approved', approvalId: payload.approvalId } };
    }
    return { snapshot, result };
  });
}

function renderPage(snapshot: StudioData, action = makeAction({}, snapshot), opener = vi.fn(async () => true)) {
  const view = render(<C.MainPage snapshot={snapshot} runAction={action} onOpenSession={opener} />);
  return { view, action, opener };
}

describe('main Bot page basics', () => {
  it('shows the first-run empty states, MemOS long-term memory info and starts a session', async () => {
    const snapshot = mainSnapshot({ mainConversations: [], activeMainConversationId: null });
    const action = makeAction({}, snapshot);
    const opener = vi.fn(async () => true);
    renderPage(snapshot, action, opener);
    expect(screen.getByRole('heading', { name: '主 Bot' })).toBeTruthy();
    expect((screen.getByRole('button', { name: '模型' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('没有等待你确认的卡片')).toBeTruthy();
    expect(screen.getByText('还没有任务')).toBeTruthy();
    expect(screen.queryByText('还没有记忆')).toBeNull();
    const memorySection = screen.getByRole('region', { name: '长期记忆' });
    expect(within(memorySection).getByRole('heading', { name: '长期记忆' })).toBeTruthy();
    expect(within(memorySection).getByText('由 MemOS 官方插件自动管理')).toBeTruthy();
    expect(within(memorySection).getByText(`Viewer：${MEMOS_VIEWER_URL}`)).toBeTruthy();
    const viewerLink = within(memorySection).getByRole('link', { name: /打开 MemOS Viewer/ }) as HTMLAnchorElement;
    expect(viewerLink.getAttribute('href')).toBe(MEMOS_VIEWER_URL);
    expect(viewerLink.getAttribute('target')).toBe('_blank');
    expect(viewerLink.getAttribute('rel')).toBe('noopener noreferrer');
    expect(screen.queryByRole('button', { name: /添加记忆|搜索记忆|确认发布/ })).toBeNull();
    expect(screen.queryByLabelText('搜索记忆')).toBeNull();
    expect('memories' in snapshot).toBe(false);
    expect(screen.getByText('跟随 DSH 默认模型', { selector: '.cs-mainHeroMeta span' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '开始对话' }));
    await waitFor(() => expect(opener).toHaveBeenCalledWith('main-session'));
    expect(action).toHaveBeenCalledWith('main.start');
    expect(action).not.toHaveBeenCalledWith(expect.stringMatching(/memory\./), expect.anything());
  });

  it('renders approvals, jobs and attributed worker links; approve can report a stale card', async () => {
    const snapshot = mainSnapshot({
      approvals: [approval(), approval({ id: 'approval_2', kind: 'publish', title: '发布 Skill《三步写法》', detail: '将草稿发布为稳定版本（当前 stable v1）。', jobId: 'job_skill', skillId: 'skill_1', creationId: undefined })],
      jobs: [
        job({ id: 'job_brief', status: 'awaiting_confirmation', summary: '任务书已保存。' }),
        job({ id: 'job_exec', kind: 'execution', status: 'failed', title: '执行文章', roleName: '大模型研究', error: '模型服务不可用' }),
        job({ id: 'job_compare', kind: 'skill_compare', status: 'completed', title: '对比 Skill', skillName: '三步写法', workerSessionId: undefined, compare: { judge: { winner: 'A', summary: 'A 更清楚' } } }),
        job({ id: 'job_old', kind: 'skill_iteration', status: 'interrupted', title: 'Skill 迭代', skillName: '三步写法', workerSessionId: undefined }),
      ],
    });
    const action = makeAction({ stale: true, status: 'superseded', approvalId: 'approval_1' }, snapshot);
    const opener = vi.fn(async () => true);
    renderPage(snapshot, action, opener);
    expect(screen.getByText('开始创作《上下文工程》')).toBeTruthy();
    expect(screen.getByText('发布 Skill《三步写法》')).toBeTruthy();
    expect(screen.getByText('模型服务不可用')).toBeTruthy();
    expect(screen.getByText(/A 更清楚/, { selector: 'pre' })).toBeTruthy();
    expect(screen.getByText('已中断')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '确认 开始创作《上下文工程》' }));
    await screen.findByText(/旧卡已失效/);
    expect(action).toHaveBeenCalledWith('main.approval.decide', { approvalId: 'approval_1', approved: true });

    fireEvent.click(screen.getByRole('button', { name: '确认 发布 Skill《三步写法》' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('main.approval.decide', { approvalId: 'approval_2', approved: true }));
    expect(await screen.findByText(/已确认，Host 已按确认内容触发下一步/)).toBeTruthy();

    const firstCard = screen.getByText('开始创作《上下文工程》').closest('.cs-mainApproval') as HTMLElement;
    fireEvent.click(within(firstCard).getByRole('button', { name: '拒绝' }));
    await screen.findByText(/已拒绝；任务书或草稿仍然保留/);
    expect(action).toHaveBeenCalledWith('main.approval.decide', { approvalId: 'approval_1', approved: false });

    fireEvent.click(screen.getByRole('button', { name: '打开「上下文工程」的工作会话' }));
    await waitFor(() => expect(opener).toHaveBeenCalledWith('worker-brief'));
  });

  it('renders fallback job labels and timestamps', async () => {
    const snapshot = mainSnapshot({
      mainConversations: [{ ...mainSnapshot().mainConversations[0], model: { ...TEST_TEXT_MODEL, reasoningEffort: 'high', reasoningLabel: 'High' } }],
      jobs: [
        job({ id: 'job_unknown', kind: 'custom' as any, status: 'paused' as any, title: '自定义任务', updatedAt: '', workerSessionId: undefined }),
      ],
      approvals: [approval({ createdAt: '' })],
    });
    renderPage(snapshot, makeAction({}, snapshot));
    expect(screen.getByText(/测试模型 · test · High/)).toBeTruthy();
    expect(screen.getAllByText(/custom/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/paused/)).toBeTruthy();
    expect(screen.getByText('自定义任务', { selector: '.cs-mainItemTitle' })).toBeTruthy();
  });
});

describe('main Bot model settings', () => {
  it('loads the DSH catalog, saves a route and can switch back to following DSH', async () => {
    const snapshot = mainSnapshot();
    const action = makeAction({}, snapshot);
    renderPage(snapshot, action);
    fireEvent.click(screen.getByRole('button', { name: '模型' }));
    await screen.findByRole('option', { name: '测试服务' });
    fireEvent.change(screen.getByLabelText('主 Bot 模型服务'), { target: { value: 'test' } });
    await screen.findByRole('option', { name: '测试模型' });
    fireEvent.change(screen.getByLabelText('主 Bot 推理等级'), { target: { value: 'high' } });
    fireEvent.click(screen.getByRole('button', { name: '保存模型' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('main.model.save', {
      model: { provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'high', reasoningLabel: 'High' },
    }, expect.any(String)));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: '模型' }));
    await screen.findByRole('option', { name: '测试服务' });
    fireEvent.change(screen.getByLabelText('主 Bot 模型服务'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: '保存模型' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('main.model.save', { model: null }, expect.any(String)));
  });

  it('reports an unavailable catalog while still allowing the DSH default', async () => {
    const snapshot = mainSnapshot({ mainConversations: [{ ...mainSnapshot().mainConversations[0], model: null }] });
    const action = makeAction({}, snapshot);
    action.mockImplementationOnce(async () => ({
      snapshot,
      result: { available: false, providers: [], default: null, failures: [{ name: '模型服务', message: '暂时不可用' }] },
    }));
    renderPage(snapshot, action);
    fireEvent.click(screen.getByRole('button', { name: '模型' }));
    expect(await screen.findByText(/无法读取 DSH 模型目录/)).toBeTruthy();
    expect(screen.getByText(/暂时不可用/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '保存模型' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('main.model.save', { model: null }, expect.any(String)));
  });

  it('handles legacy selected models, empty provider groups and a falsy save response', async () => {
    const snapshot = mainSnapshot({ mainConversations: [{ ...mainSnapshot().mainConversations[0], model: { provider: 'test', model: 'legacy', label: '旧模型', reasoningEffort: 'med', reasoningLabel: '中' } }] });
    const action = makeAction({}, snapshot);
    action.mockImplementationOnce(async () => ({
      snapshot,
      result: {
        available: true,
        providers: [
          { id: 'test', name: '测试服务', models: [{ id: 'deterministic', name: '测试模型', reasoning: { efforts: [{ id: 'high', name: 'High' }] } }] },
          { id: 'empty', name: '空服务', models: [] },
        ],
        default: { provider: 'other', model: 'x' },
        failures: [],
      },
    }));
    renderPage(snapshot, action);
    fireEvent.click(screen.getByRole('button', { name: '模型' }));
    await screen.findByRole('option', { name: '旧模型' });
    fireEvent.change(screen.getByLabelText('主 Bot 模型服务'), { target: { value: 'empty' } });
    expect(screen.getByRole('option', { name: '没有可选模型' })).toBeTruthy();
    const dialog = screen.getByRole('dialog');
    fireEvent.submit(dialog.querySelector('form')!);
    expect(action).not.toHaveBeenCalledWith('main.model.save', expect.anything(), expect.anything());
    fireEvent.change(screen.getByLabelText('主 Bot 模型服务'), { target: { value: 'test' } });
    await screen.findByRole('option', { name: '测试模型' });
    fireEvent.change(screen.getByLabelText('主 Bot 推理等级'), { target: { value: 'high' } });
    action.mockResolvedValueOnce(undefined as any);
    fireEvent.click(screen.getByRole('button', { name: '保存模型' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('main.model.save', {
      model: { provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'high', reasoningLabel: 'High' },
    }, expect.any(String)));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
  });

  it('shows notices for empty and malformed catalogs', async () => {
    const snapshot = mainSnapshot();
    const action = makeAction({}, snapshot);
    action.mockImplementationOnce(async () => ({ snapshot, result: { available: true, providers: [], default: null, failures: [] } }));
    renderPage(snapshot, action);
    fireEvent.click(screen.getByRole('button', { name: '模型' }));
    expect(await screen.findByText(/DSH 当前没有可用模型/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '取消' }).at(-1)!);
    action.mockImplementationOnce(async () => ({ snapshot, result: null }));
    fireEvent.click(screen.getByRole('button', { name: '模型' }));
    expect(await screen.findByText(/无法读取 DSH 模型目录/)).toBeTruthy();
  });
});
