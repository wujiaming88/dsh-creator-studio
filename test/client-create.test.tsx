// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { addCreation, uiBrief, uiSnapshot } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

function setup(snapshot = uiSnapshot()) {
  const runAction = vi.fn();
  const onOpenSession = vi.fn().mockResolvedValue(true);
  const onNavigate = vi.fn();
  const view = render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={onOpenSession} onNavigate={onNavigate} />);
  return { snapshot, runAction, onOpenSession, onNavigate, view };
}

describe('CreatePage composer', () => {
  it('starts a brief session from idea + role + channels and opens the native session', async () => {
    const snapshot = uiSnapshot();
    const { runAction, onOpenSession } = setup(snapshot);
    const submit = screen.getByRole('button', { name: /生成任务书/ });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).value).toBe('role-llm-research');
    expect(screen.getAllByText('大模型研究').length).toBeGreaterThan(0);
    // The composer stays a decision surface: no Bot description, Skill chips, onboarding copy or empty recent list.
    expect(screen.queryByText(/追踪大模型能力、训练与推理、评测与安全/)).toBeNull();
    expect(screen.queryByText('还没有创作会话')).toBeNull();
    expect(screen.queryByRole('heading', { name: '最近会话' })).toBeNull();
    expect(screen.queryByText('先出任务书')).toBeNull();
    expect(screen.getByLabelText('创作想法').getAttribute('placeholder')).toBe('写下你的想法、背景、诉求和方向…');

    fireEvent.change(screen.getByLabelText('创作想法'), { target: { value: '  我想写一篇关于上下文工程的文章，背景是团队上下文越来越长，希望讲清楚取舍。  ' } });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /X thread/ }));
    expect(screen.getByRole('button', { name: /X thread/ }).getAttribute('aria-pressed')).toBe('true');
    expect((submit as HTMLButtonElement).disabled).toBe(false);

    runAction.mockResolvedValue({ snapshot, result: { creationId: 'creation_1', sessionId: 'brief-session-1' } });
    fireEvent.click(submit);
    await waitFor(() => expect(onOpenSession).toHaveBeenCalledWith('brief-session-1'));
    expect(runAction).toHaveBeenCalledWith('creation.start', {
      idea: '我想写一篇关于上下文工程的文章，背景是团队上下文越来越长，希望讲清楚取舍。',
      roleId: 'role-llm-research',
      channelIds: ['x'],
    });
    expect((screen.getByLabelText('创作想法') as HTMLTextAreaElement).value).toBe('');
  });

  it('supports Meta/Ctrl+Enter, switching roles, toggling multiple channels and onNavigate for no model', async () => {
    const snapshot = uiSnapshot();
    const { runAction, onOpenSession } = setup(snapshot);
    fireEvent.change(screen.getByLabelText('选择 Bot'), { target: { value: 'role-cloud-native' } });
    expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).value).toBe('role-cloud-native');
    expect(screen.queryByText(/围绕容器、Kubernetes、平台工程/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /小红书图文/ }));
    fireEvent.click(screen.getByRole('button', { name: /B 站视频策划/ }));
    expect(screen.getByRole('button', { name: /小红书图文/ }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /B 站视频策划/ }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /B 站视频策划/ }));
    expect(screen.getByRole('button', { name: /B 站视频策划/ }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.change(screen.getByLabelText('创作想法'), { target: { value: '写一篇云原生稳定性文章' } });
    runAction.mockResolvedValue({ snapshot, result: { creationId: 'creation_1', sessionId: 'brief-session-1' } });
    fireEvent.keyDown(screen.getByLabelText('创作想法'), { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(runAction.mock.calls[0][1]).toMatchObject({ roleId: 'role-cloud-native', channelIds: ['xiaohongshu'] });
    expect(onOpenSession).toHaveBeenCalledWith('brief-session-1');

    cleanup();
    const noModel = uiSnapshot();
    noModel.settings.textModel = null;
    const noModelView = setup(noModel);
    expect(screen.getAllByText('选择文本模型后才能开始。').length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: '去选择' })[0]);
    expect(noModelView.onNavigate).toHaveBeenCalledWith('capabilities');
    fireEvent.change(screen.getByLabelText('创作想法'), { target: { value: '想法' } });
    fireEvent.click(screen.getByRole('button', { name: /小红书图文/ }));
    expect((screen.getByRole('button', { name: /生成任务书/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('returns to idle without clearing the idea when the start action fails and ignores Ctrl+Enter when incomplete', async () => {
    const snapshot = uiSnapshot();
    const { runAction, onOpenSession } = setup(snapshot);
    // Submitting an incomplete form is a no-op (covers the early return).
    fireEvent.submit(screen.getByLabelText('创作想法').closest('form')!);
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('创作想法'), { target: { value: '保留的想法' } });
    fireEvent.keyDown(screen.getByLabelText('创作想法'), { key: 'Enter' });
    fireEvent.keyDown(screen.getByLabelText('创作想法'), { key: 'Enter', ctrlKey: true });
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /小红书图文/ }));
    runAction.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: /生成任务书/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((screen.getByRole('button', { name: /生成任务书/ }) as HTMLButtonElement).disabled).toBe(false));
    expect((screen.getByLabelText('创作想法') as HTMLTextAreaElement).value).toBe('保留的想法');
    expect(onOpenSession).not.toHaveBeenCalled();
  });

  it('shows a waiting strip for a brief in progress and opens its native session', () => {
    const snapshot = uiSnapshot();
    const creation = addCreation(snapshot, { idea: '这是一段很长很长的想法，用来测试省略号是否出现在正在生成的任务书提示里，再多写一些字。' });
    const { onOpenSession } = setup(snapshot);
    expect(screen.getByText('「大模型研究」正在生成任务书')).toBeTruthy();
    // The waiting strip no longer repeats the idea; it only remains as the recent row's title.
    expect(screen.getAllByText(/这是一段很长很长的想法/)).toHaveLength(1);
    fireEvent.click(screen.getAllByRole('button', { name: '查看会话' })[0]);
    expect(onOpenSession).toHaveBeenCalledWith(creation.briefSessionId);
    expect(screen.getByText('生成中')).toBeTruthy();
  });

  it('lets the user edit and confirm a generated brief, and opens the execution session', async () => {
    const snapshot = uiSnapshot();
    const creation = addCreation(snapshot, { brief: uiBrief() });
    const { runAction, onOpenSession, onNavigate } = setup(snapshot);
    expect(screen.queryByRole('heading', { name: '先确认这次要做什么' })).toBeNull();
    expect(screen.queryByText(/这是任务书会话的产出/)).toBeNull();
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '上下文工程不是塞更多材料');
    expect(screen.getByLabelText('任务书正文')).toHaveProperty('value', expect.stringContaining('团队里的上下文越来越长'));
    expect(screen.getAllByText('大模型研究').length).toBeGreaterThan(0);
    expect(screen.getAllByText('小红书图文').length).toBeGreaterThan(0);
    expect(screen.getByText('原始想法')).toBeTruthy();
    // The waiting strip is absent while the brief is awaiting confirmation.
    expect(screen.queryByText(/正在生成任务书/)).toBeNull();

    fireEvent.change(screen.getByLabelText('任务书标题'), { target: { value: '  我改过的标题  ' } });
    fireEvent.change(screen.getByLabelText('任务书正文'), { target: { value: '我改过的任务书正文' } });
    expect(screen.queryByText(/确认后启动执行会话/)).toBeNull();
    runAction.mockResolvedValue({ snapshot, result: { creationId: creation.id, sessionId: 'exec-session-1' } });
    fireEvent.click(screen.getByRole('button', { name: '开始创作' }));
    await waitFor(() => expect(onOpenSession).toHaveBeenCalledWith('exec-session-1'));
    expect(runAction).toHaveBeenCalledWith('creation.execute', { creationId: creation.id, title: '  我改过的标题  ', content: '我改过的任务书正文' });
    expect(onNavigate).not.toHaveBeenCalled();
    expect((screen.getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /让 Agent 修改/ }));
    expect(onOpenSession).toHaveBeenCalledWith(creation.briefSessionId);
  });

  it('does not confirm an empty brief, requires a model and surfaces a failed execute', async () => {
    const snapshot = uiSnapshot();
    const creation = addCreation(snapshot, { brief: uiBrief() });
    const { runAction, onOpenSession } = setup(snapshot);
    fireEvent.change(screen.getByLabelText('任务书标题'), { target: { value: '   ' } });
    expect((screen.getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByText('标题和任务书正文不能为空。')).toBeNull();
    fireEvent.change(screen.getByLabelText('任务书标题'), { target: { value: '恢复标题' } });
    runAction.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: '开始创作' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(onOpenSession).not.toHaveBeenCalled();
    await waitFor(() => expect((screen.getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(false));
    expect(creation.brief?.title).toBe('上下文工程不是塞更多材料');

    cleanup();
    const noModel = uiSnapshot();
    noModel.settings.textModel = null;
    addCreation(noModel, { brief: uiBrief() });
    const second = setup(noModel);
    expect((screen.getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByText('选择文本模型后才能开始。').length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: '去选择' })[0]);
    expect(second.onNavigate).toHaveBeenCalledWith('capabilities');
  });

  it('switches between multiple pending briefs from tabs and the recent list', () => {
    const snapshot = uiSnapshot();
    const first = addCreation(snapshot, { index: 1, roleName: '大模型研究', brief: uiBrief({ title: '第一份任务书' }) });
    const second = addCreation(snapshot, { index: 2, roleName: '云原生技术', brief: uiBrief({ title: '第二份任务书' }), channelNames: ['小红书图文'] });
    setup(snapshot);
    expect(screen.getAllByRole('button', { name: '第二份任务书' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '第二份任务书');
    fireEvent.click(screen.getByRole('button', { name: '第一份任务书' }));
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '第一份任务书');
    // Recent rows are newest-first: second, first. Clicking review selects that brief above.
    const reviewButtons = screen.getAllByRole('button', { name: '审阅任务书' });
    fireEvent.click(reviewButtons[0]);
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '第二份任务书');
    fireEvent.click(reviewButtons[1]);
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '第一份任务书');
    // Pending rows only expose the next action; the brief card already offers the Agent conversation.
    expect(screen.queryAllByRole('button', { name: '任务书会话' })).toHaveLength(0);
  });

  it('renders recent session rows for every stage and opens the right native session', () => {
    const snapshot = uiSnapshot();
    const executed = addCreation(snapshot, {
      index: 1, id: 'creation_exec', roleName: '大模型研究',
      brief: uiBrief({ title: '已确认任务书' }), executionSessionId: 'exec-session-1', executedAt: '2026-03-03T08:01:00.000Z',
    });
    const pending = addCreation(snapshot, { index: 2, id: 'creation_pending', roleName: '云原生技术', brief: uiBrief({ title: '待确认的任务书' }), channelNames: ['X thread'] });
    const generating = addCreation(snapshot, { index: 3, id: 'creation_waiting', roleName: 'AI 产品与创业', channelNames: ['B 站视频策划'] });
    const { onOpenSession } = setup(snapshot);
    expect(screen.getAllByText('已开始').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('待确认').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('生成中').length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole('button', { name: '打开执行会话' }));
    expect(onOpenSession).toHaveBeenCalledWith(executed.executionSessionId);
    fireEvent.click(screen.getAllByRole('button', { name: '查看会话' })[0]);
    expect(onOpenSession).toHaveBeenCalledWith(generating.briefSessionId);
    expect(screen.getAllByRole('button', { name: '任务书会话' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '任务书会话' }));
    expect(onOpenSession).toHaveBeenCalledWith(executed.briefSessionId);
    expect(screen.queryByText('3 项')).toBeNull();
    // Recent list click on the second pending row's review button just selects it.
    expect(screen.getAllByRole('button', { name: '审阅任务书' })).toHaveLength(1);
    fireEvent.click(screen.getAllByRole('button', { name: '审阅任务书' })[0]);
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', pending.brief?.title);
  });
});
