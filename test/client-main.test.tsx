// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { MainApproval, MainJob, MemoryEntry, StudioData } from '../src/shared/types';
import { UI_NOW, uiSnapshot } from './client-support';
import { TEST_TEXT_MODEL } from './deterministic-model';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

const digest = 'a'.repeat(64);

function approval(over: Partial<MainApproval> = {}): MainApproval {
  return {
    id: 'approval_1', kind: 'execute', status: 'pending', title: '开始创作《上下文工程》',
    detail: 'Bot：大模型研究 · 平台：小红书图文', contentDigest: digest, createdAt: UI_NOW, jobId: 'job_brief', creationId: 'creation_1', ...over,
  };
}

function job(over: Partial<MainJob> = {}): MainJob {
  return {
    id: 'job_brief', kind: 'brief', status: 'running', title: '上下文工程', mainSessionId: 'main-session',
    workerSessionId: 'worker-brief', createdAt: UI_NOW, updatedAt: UI_NOW, ...over,
  };
}

function memory(over: Partial<MemoryEntry> = {}): MemoryEntry {
  return {
    id: 'memory_1', kind: 'preference', scope: 'global', text: '文章标题要短。', pinned: false, enabled: true,
    status: 'active', formedBy: 'user', createdAt: UI_NOW, updatedAt: UI_NOW, ...over,
  };
}

function mainSnapshot(over: Partial<StudioData> = {}): StudioData {
  const snap = uiSnapshot();
  snap.mainBot = { sessionId: 'main-session', agentPreset: 'main', model: { ...TEST_TEXT_MODEL }, createdAt: UI_NOW, updatedAt: UI_NOW };
  snap.jobs = [];
  snap.approvals = [];
  snap.memories = [];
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
  it('shows the first-run empty states, disables model settings and starts a session', async () => {
    const snapshot = mainSnapshot({ mainBot: null });
    const action = makeAction({}, snapshot);
    const opener = vi.fn(async () => true);
    renderPage(snapshot, action, opener);
    expect(screen.getByRole('heading', { name: '主 Bot' })).toBeTruthy();
    expect((screen.getByRole('button', { name: '模型' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('没有等待你确认的卡片')).toBeTruthy();
    expect(screen.getByText('还没有任务')).toBeTruthy();
    expect(screen.getByText('还没有记忆')).toBeTruthy();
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

  it('renders fallback job labels, timestamps and memory metadata sources', async () => {
    const snapshot = mainSnapshot({
      mainBot: { ...mainSnapshot().mainBot!, model: { ...TEST_TEXT_MODEL, reasoningEffort: 'high', reasoningLabel: 'High' } },
      jobs: [
        job({ id: 'job_unknown', kind: 'custom' as any, status: 'paused' as any, title: '自定义任务', updatedAt: '', workerSessionId: undefined }),
      ],
      approvals: [approval({ createdAt: '' })],
      memories: [
        memory({ id: 'from_session', text: '来自会话的记忆。', sourceSessionId: 's-1', updatedAt: '' }),
        memory({ id: 'from_job', text: '来自任务的记忆。', sourceJobId: 'j-1', scope: 'project', scopeId: 'p', updatedAt: UI_NOW }),
        memory({ id: 'unknown_meta', text: '未知标签记忆。', kind: 'custom' as any, scope: 'custom' as any, formedBy: 'custom' as any }),
        memory({ id: 'candidate_scoped', text: '候选范围记忆。', status: 'candidate', enabled: false, scope: 'project', scopeId: 'p', kind: 'decision', formedBy: 'main_bot' }),
      ],
    });
    renderPage(snapshot, makeAction({}, snapshot));
    expect(screen.getByText(/测试模型 · test · High/)).toBeTruthy();
    expect(screen.getAllByText(/custom/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/paused/)).toBeTruthy();
    expect(screen.getByText('来自会话的记忆。')).toBeTruthy();
    expect(screen.getByText(/来源：主 Bot 会话/)).toBeTruthy();
    expect(screen.getByText(/来源：任务/)).toBeTruthy();
    expect(screen.getByText(/本地/)).toBeTruthy();
    expect(screen.getByText('自定义任务', { selector: '.cs-mainItemTitle' })).toBeTruthy();
  });
});

describe('memory management UI', () => {
  it('adds, edits, pins, pauses, searches and deletes memories and confirms candidates', async () => {
    const snapshot = mainSnapshot({
      memories: [
        memory({ id: 'active_1', text: '文章标题要短。', pinned: true }),
        memory({ id: 'paused_1', text: '文章结构要清楚。', enabled: false }),
        memory({ id: 'candidate_1', text: '用户的读者是工程团队。', status: 'candidate', enabled: false, pinned: false, formedBy: 'main_bot' }),
        memory({ id: 'old_1', text: '已被替代。', status: 'active', supersededBy: 'active_1' }),
      ],
      roles: uiSnapshot().roles,
      skills: uiSnapshot().skills,
    });
    const action = makeAction({}, snapshot);
    renderPage(snapshot, action);
    expect(screen.getByText('文章标题要短。')).toBeTruthy();
    expect(screen.queryByText('已被替代。')).toBeNull();
    expect(screen.getByText(/条已确认/)).toBeTruthy();
    expect(screen.getByText('已暂停')).toBeTruthy();
    expect(screen.getAllByText('待确认候选').length).toBeGreaterThan(0);

    const search = screen.getByLabelText('搜索记忆');
    fireEvent.change(search, { target: { value: '不存在的词' } });
    expect(screen.getAllByText(/没有匹配/).length).toBeGreaterThan(0);
    fireEvent.change(search, { target: { value: '标题' } });
    expect(screen.getByText('文章标题要短。')).toBeTruthy();
    expect(screen.queryByText('文章结构要清楚。')).toBeNull();
    fireEvent.change(search, { target: { value: '' } });

    const activeCard = screen.getByText('文章标题要短。').closest('.cs-memoryItem') as HTMLElement;
    fireEvent.click(within(activeCard).getByRole('button', { name: '取消置顶' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.update', { memoryId: 'active_1', pinned: false }, expect.any(String)));
    fireEvent.click(within(activeCard).getByRole('button', { name: '暂停' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.update', { memoryId: 'active_1', enabled: false }, expect.any(String)));
    fireEvent.click(within(activeCard).getByRole('button', { name: '编辑' }));
    const editDialog = screen.getByRole('dialog');
    fireEvent.change(within(editDialog).getByLabelText('记忆内容'), { target: { value: '文章标题不超过二十字。' } });
    fireEvent.change(within(editDialog).getByLabelText('记忆作用域'), { target: { value: 'project' } });
    fireEvent.change(within(editDialog).getByLabelText('记忆所属项目'), { target: { value: '上下文专栏' } });
    fireEvent.click(within(editDialog).getByRole('button', { name: '保存记忆' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.update', expect.objectContaining({
      memoryId: 'active_1', kind: 'preference', scope: 'project', scopeId: '上下文专栏', text: '文章标题不超过二十字。',
    }), expect.any(String)));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: '添加记忆' }));
    let dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('记忆作用域'), { target: { value: 'bot' } });
    fireEvent.change(within(dialog).getByLabelText('记忆所属 Bot'), { target: { value: 'role-llm-research' } });
    fireEvent.change(within(dialog).getByLabelText('记忆类型'), { target: { value: 'decision' } });
    fireEvent.change(within(dialog).getByLabelText('记忆内容'), { target: { value: '以后都用工程例子。' } });
    fireEvent.click(within(dialog).getByRole('switch', { name: '置顶' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '保存记忆' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.save', expect.objectContaining({
      kind: 'decision', scope: 'bot', scopeId: 'role-llm-research', text: '以后都用工程例子。', pinned: true, enabled: true,
    }), expect.any(String)));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getAllByRole('button', { name: '添加记忆' })[0]);
    dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('记忆作用域'), { target: { value: 'skill' } });
    fireEvent.change(within(dialog).getByLabelText('记忆所属 Skill'), { target: { value: uiSnapshot().skills[0].id } });
    fireEvent.change(within(dialog).getByLabelText('记忆内容'), { target: { value: '这个 Skill 的边界。' } });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存记忆' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.save', expect.objectContaining({ scope: 'skill', scopeId: uiSnapshot().skills[0].id }), expect.any(String)));

    const candidateCard = screen.getByText('用户的读者是工程团队。').closest('.cs-memoryItem') as HTMLElement;
    fireEvent.click(within(candidateCard).getByRole('button', { name: '确认' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.confirm', { memoryId: 'candidate_1' }, expect.any(String)));

    fireEvent.click(within(candidateCard).getByRole('button', { name: '忽略' }));
    let confirm = screen.getByRole('dialog');
    expect(within(confirm).getByText(/忽略候选记忆/)).toBeTruthy();
    fireEvent.click(within(confirm).getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(within(candidateCard).getByRole('button', { name: '忽略' }));
    confirm = screen.getByRole('dialog');
    fireEvent.click(within(confirm).getByRole('button', { name: '忽略并删除' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.remove', { memoryId: 'candidate_1' }, expect.any(String)));

    fireEvent.click(within(activeCard).getByRole('button', { name: /^删除记忆：/ }));
    confirm = screen.getByRole('dialog');
    expect(within(confirm).getByText(/删除这条记忆/)).toBeTruthy();
    fireEvent.click(within(confirm).getByRole('button', { name: '删除记忆' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.remove', { memoryId: 'active_1' }, expect.any(String)));
  });

  it('shows separate empty-search hints and handles deleted scope targets', async () => {
    const snapshot = mainSnapshot({
      memories: [
        memory({ id: 'active_1', text: '文章标题要短。' }),
        memory({ id: 'candidate_1', text: '用户的读者是工程团队。', status: 'candidate', enabled: false, formedBy: 'main_bot' }),
        memory({ id: 'bot_gone', text: '已删除 Bot 的记忆。', scope: 'bot', scopeId: 'gone-bot' }),
        memory({ id: 'skill_gone', text: '已删除 Skill 的记忆。', scope: 'skill', scopeId: 'gone-skill' }),
      ],
    });
    renderPage(snapshot, makeAction({}, snapshot));
    const search = screen.getByLabelText('搜索记忆');
    fireEvent.change(search, { target: { value: '工程团队' } });
    expect(screen.getByText(/没有匹配「工程团队」的已确认记忆/)).toBeTruthy();
    fireEvent.change(search, { target: { value: '文章标题' } });
    expect(screen.getByText(/没有匹配「文章标题」的候选/)).toBeTruthy();
    fireEvent.change(search, { target: { value: '' } });

    fireEvent.click(within(screen.getByText('已删除 Bot 的记忆。').closest('.cs-memoryItem') as HTMLElement).getByRole('button', { name: '编辑' }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('option', { name: '已删除的 Bot' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '取消' }));
    fireEvent.click(within(screen.getByText('已删除 Skill 的记忆。').closest('.cs-memoryItem') as HTMLElement).getByRole('button', { name: '编辑' }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('option', { name: '已删除的 Skill' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '取消' }));
  });

  it('guards empty memory forms and saves a new global memory with switches', async () => {
    const snapshot = mainSnapshot({ roles: [], skills: [] });
    const action = makeAction({}, snapshot);
    renderPage(snapshot, action);
    fireEvent.click(screen.getByRole('button', { name: '添加记忆' }));
    const dialog = screen.getByRole('dialog');
    const form = dialog.querySelector('form')!;
    expect(form).toBeTruthy();
    fireEvent.submit(form);
    expect(action).not.toHaveBeenCalledWith('memory.save', expect.anything(), expect.anything());
    fireEvent.change(within(dialog).getByLabelText('记忆作用域'), { target: { value: 'bot' } });
    expect(within(dialog).getByRole('option', { name: '请选择 Bot' })).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('记忆作用域'), { target: { value: 'skill' } });
    expect(within(dialog).getByRole('option', { name: '请选择 Skill' })).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('记忆作用域'), { target: { value: 'project' } });
    fireEvent.change(within(dialog).getByLabelText('记忆内容'), { target: { value: '新全局记忆。' } });
    fireEvent.submit(form);
    expect(action).not.toHaveBeenCalledWith('memory.save', expect.anything(), expect.anything());
    fireEvent.change(within(dialog).getByLabelText('记忆作用域'), { target: { value: 'global' } });
    fireEvent.click(within(dialog).getByRole('switch', { name: '启用（参与召回）' }));
    fireEvent.click(within(dialog).getByRole('button', { name: '保存记忆' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.save', {
      kind: 'preference', scope: 'global', text: '新全局记忆。', pinned: false, enabled: false,
    }, expect.any(String)));
  });

  it('exports JSON, copies it, imports valid JSON, rejects malformed JSON and enforces validity', async () => {
    const snapshot = mainSnapshot({ memories: [memory({ id: 'active_1' }), memory({ id: 'candidate_1', text: '候选。', status: 'candidate', enabled: false })] });
    const action = makeAction({ imported: 1, updated: 0, total: 2 }, snapshot);
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    renderPage(snapshot, action);

    fireEvent.click(screen.getByRole('button', { name: '导出' }));
    const exportDialog = screen.getByRole('dialog');
    const exported = within(exportDialog).getByLabelText('导出的记忆 JSON') as HTMLTextAreaElement;
    expect(JSON.parse(exported.value)).toMatchObject({ version: 1, entries: [{ id: 'active_1' }, { id: 'candidate_1' }] });
    fireEvent.click(within(exportDialog).getByRole('button', { name: '复制 JSON' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(exported.value));
    await within(exportDialog).findByRole('button', { name: '已复制' });
    writeText.mockRejectedValueOnce(new Error('剪贴板不可用'));
    fireEvent.click(within(exportDialog).getByRole('button', { name: '已复制' }));
    await within(exportDialog).findByRole('button', { name: '复制 JSON' });
    fireEvent.click(within(exportDialog).getAllByRole('button', { name: '关闭' }).at(-1)!);

    fireEvent.click(screen.getByRole('button', { name: '导入' }));
    let importDialog = screen.getByRole('dialog');
    const importText = within(importDialog).getByLabelText('要导入的记忆 JSON');
    fireEvent.change(importText, { target: { value: 'not json' } });
    fireEvent.click(within(importDialog).getByRole('button', { name: '导入记忆' }));
    expect(within(importDialog).getByText(/不是有效的 JSON/)).toBeTruthy();
    expect(action).not.toHaveBeenCalledWith('memory.import', expect.anything());
    fireEvent.change(importText, { target: { value: '{"version":1,"entries":[{"id":"x"}]}' } });
    action.mockResolvedValueOnce(undefined as any);
    fireEvent.click(within(importDialog).getByRole('button', { name: '导入记忆' }));
    await waitFor(() => expect(action).toHaveBeenCalledWith('memory.import', { data: JSON.parse('{"version":1,"entries":[{"id":"x"}]}'), mode: 'merge' }, expect.any(String)));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(within(importDialog).getByRole('button', { name: '导入记忆' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('does nothing when clipboard access is unavailable', async () => {
    const snapshot = mainSnapshot({ memories: [memory()] });
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    renderPage(snapshot, makeAction({}, snapshot));
    fireEvent.click(screen.getByRole('button', { name: '导出' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: '复制 JSON' }));
    expect(within(dialog).getByRole('button', { name: '复制 JSON' })).toBeTruthy();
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
    const snapshot = mainSnapshot({ mainBot: { ...mainSnapshot().mainBot!, model: null } });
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
    const snapshot = mainSnapshot({ mainBot: { ...mainSnapshot().mainBot!, model: { provider: 'test', model: 'legacy', label: '旧模型', reasoningEffort: 'med', reasoningLabel: '中' } } });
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
