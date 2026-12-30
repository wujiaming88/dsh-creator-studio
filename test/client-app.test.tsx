// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { isSkillDraftChanged } from '../src/client/core';
import { addCreation, uiBrief, uiSnapshot, setUiConversation } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

function makeApi(snapshot = uiSnapshot()) {
  return {
    snapshot: vi.fn().mockResolvedValue(snapshot),
    action: vi.fn().mockResolvedValue({ snapshot, result: {} }),
  };
}

function makeRemoteApi() {
  return {
    status: vi.fn(async () => ({ host: null, phase: 'unconfigured' })),
    hosts: vi.fn(async () => ({ activeId: null, hosts: [] })),
    sshConfig: vi.fn(async () => ({ hosts: [] })),
    saveHost: vi.fn(),
    activateHost: vi.fn(),
    removeHost: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    prepare: vi.fn(),
    start: vi.fn(),
    upgrade: vi.fn(),
    deploy: vi.fn(),
    deploySources: vi.fn(async () => []),
    snapshot: vi.fn(),
    action: vi.fn(),
    operation: vi.fn(),
    sessionState: vi.fn(),
    readSession: vi.fn(),
    updateQueue: vi.fn(async () => ({ accepted: true as const })),
    follow: vi.fn(() => () => {}),
    events: vi.fn(() => () => {}),
    answer: vi.fn(),
    artifactUrl: vi.fn(() => ''),
    artifactText: vi.fn(),
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function navButton(name: string | RegExp) {
  return within(screen.getByRole('navigation', { name: '工作区' })).getByRole('button', { name });
}

async function renderReady(api: ReturnType<typeof makeApi>, extraProps: Record<string, unknown> = {}) {
  const view = render(<ui.App __api={api} __remoteApi={makeRemoteApi()} {...extraProps} __view={extraProps.__view ?? 'create'} />);
  await screen.findByLabelText('给 Bot 发消息');
  return view;
}

describe('App shell and navigation', () => {
  it('shows a loading state, loads the snapshot and navigates between the four Studio sections', async () => {
    const snapshot = uiSnapshot();
    const api = makeApi(snapshot);
    const request = deferred<any>();
    api.snapshot.mockReturnValueOnce(request.promise);
    render(<ui.App __api={api} __remoteApi={makeRemoteApi()} __view="create" />);
    expect(screen.getByText('正在打开本地工作区')).toBeTruthy();
    expect(screen.queryByText('读取 Bot、Skill 与会话…')).toBeNull();
    request.resolve(snapshot);
    await screen.findByRole('heading', { name: '创作' });
    expect(screen.getByRole('button', { name: '返回创作入口' })).toBeTruthy();
    expect(screen.queryByText('仅本机')).toBeNull();
    expect(screen.queryByText('本地已保存')).toBeNull();
    expect(screen.queryByText('Creator Studio')).toBeNull();
    expect(screen.queryByText('DSH 模型')).toBeNull();
    expect(screen.queryByText('雕龙阁', { selector: '.cs-crumb' })).toBeNull();
    expect(within(screen.getByRole('navigation', { name: '工作区' })).getAllByRole('button').map(button => button.textContent?.trim())).toEqual(['创作', 'Bot', 'Skill', '远端']);
    expect(navButton('创作').getAttribute('aria-current')).toBe('page');
    expect(navButton('Bot').getAttribute('aria-current')).toBeNull();
    expect(within(screen.getByRole('navigation', { name: '工作区' })).queryByRole('button', { name: '主 Bot' })).toBeNull();
    expect(within(screen.getByRole('navigation', { name: '工作区' })).queryByRole('button', { name: '平台' })).toBeNull();

    fireEvent.click(navButton('Bot'));
    expect(screen.getByRole('heading', { name: 'Bot' })).toBeTruthy();
    expect(navButton('Bot').getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('.cs-crumb')).toBeNull();
    expect(screen.getAllByText('测试模型 · test')).toHaveLength(5);
    expect(within(screen.getByRole('navigation', { name: '工作区' })).queryByRole('button', { name: '配置' })).toBeNull();

    fireEvent.click(navButton(/^Skill/));
    expect(screen.getByRole('heading', { name: 'Skill' })).toBeTruthy();
    const workspaceNav = screen.getByRole('navigation', { name: '工作区' });
    expect(workspaceNav.querySelectorAll('.cs-navItem')).toHaveLength(4);
    expect(within(workspaceNav).queryByRole('button', { name: '平台' })).toBeNull();
    expect(screen.queryByRole('heading', { name: '配置' })).toBeNull();

    fireEvent.click(navButton('远端'));
    expect(screen.getByRole('heading', { name: '远端配置' })).toBeTruthy();
    expect(navButton('远端').getAttribute('aria-current')).toBe('page');
    expect(workspaceNav.querySelectorAll('.cs-navItem')).toHaveLength(4);

    fireEvent.click(screen.getByRole('button', { name: '返回创作入口' }));
    expect(screen.getByRole('heading', { name: '创作' })).toBeTruthy();
    expect(navButton('创作').getAttribute('aria-current')).toBe('page');
  });


  it('collapses the primary navigation to an icon rail and remembers the preference', async () => {
    const snapshot = uiSnapshot();
    const api = makeApi(snapshot);
    const remote = makeRemoteApi();
    const first = render(<ui.App __api={api} __remoteApi={remote} __view="create" />);
    await screen.findByLabelText('给 Bot 发消息');
    const collapse = screen.getByRole('button', { name: '收起侧栏' });
    expect(collapse.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(collapse);
    const sidebar = document.querySelector('.cs-sidebar');
    expect(sidebar?.classList.contains('cs-sidebar--collapsed')).toBe(true);
    const expand = screen.getByRole('button', { name: '展开侧栏' });
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    expect(window.localStorage.getItem('creator-studio.sidebar.collapsed')).toBe('1');
    expect(navButton('远端').getAttribute('aria-label')).toBe('远端');
    expect(navButton('远端').getAttribute('title')).toBeNull();
    fireEvent.focus(navButton('远端'));
    await waitFor(() => {
      const tip = document.querySelector('.cs-tooltip');
      expect(tip?.textContent).toBe('远端');
      expect(tip?.getAttribute('data-side')).toBe('right');
      expect(tip?.closest('.cs-tooltipHost')?.closest('.cs-shell')).toBeTruthy();
    }, { timeout: 1500 });
    fireEvent.click(navButton('远端'));
    expect(screen.getByRole('heading', { name: '远端配置' })).toBeTruthy();
    expect(sidebar?.classList.contains('cs-sidebar--collapsed')).toBe(true);
    first.unmount();
    render(<ui.App __api={api} __remoteApi={remote} __view="create" />);
    await screen.findByLabelText('给 Bot 发消息');
    expect(document.querySelector('.cs-sidebar')?.classList.contains('cs-sidebar--collapsed')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '展开侧栏' }));
    expect(document.querySelector('.cs-sidebar')?.classList.contains('cs-sidebar--collapsed')).toBe(false);
    expect(window.localStorage.getItem('creator-studio.sidebar.collapsed')).toBe('0');
  });

  it('keeps the sidebar usable when preference storage is unavailable', async () => {
    const spy = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('storage blocked'); });
    try {
      render(<ui.App __api={makeApi(uiSnapshot())} __remoteApi={makeRemoteApi()} __view="create" />);
      await screen.findByLabelText('给 Bot 发消息');
      fireEvent.click(screen.getByRole('button', { name: '收起侧栏' }));
      expect(document.querySelector('.cs-sidebar')?.classList.contains('cs-sidebar--collapsed')).toBe(true);
      fireEvent.click(screen.getByRole('button', { name: '展开侧栏' }));
      expect(document.querySelector('.cs-sidebar')?.classList.contains('cs-sidebar--collapsed')).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });
  it('shows pending nav badges and can start on an injected view', async () => {
    const snapshot = uiSnapshot();
    addCreation(snapshot, { brief: uiBrief() });
    const first = snapshot.skills[0];
    first.draftFiles = [{ ...first.draftFiles[0], content: `${first.draftFiles[0].content}\n- 草稿改动。` }];
    const fresh = createClientPlugin(React);
    render(<fresh.App __api={makeApi(snapshot)} __remoteApi={makeRemoteApi()} __view="roles" />);
    expect(await screen.findByRole('heading', { name: 'Bot' })).toBeTruthy();
    expect(navButton('创作 1').getAttribute('aria-label')).toBe('创作 1');
    const dirtyCount = snapshot.skills.filter(isSkillDraftChanged).length;
    expect(dirtyCount).toBeGreaterThan(0);
    // The count is the visible badge; its unit remains available as title/tooltip and accessible name.
    expect(within(navButton('创作 1')).getByText('1')).toBeTruthy();
    expect(within(navButton('创作 1')).getByTitle('1 项待确认')).toBeTruthy();
    expect(within(navButton('创作 1')).queryByText('待确认')).toBeNull();
    expect(within(navButton(`Skill ${dirtyCount}`)).getByText(String(dirtyCount))).toBeTruthy();
    expect(within(navButton(`Skill ${dirtyCount}`)).getByTitle(`${dirtyCount} 项待发布`)).toBeTruthy();
  });

  it('recovers from a failed initial load with retry and handles non-Error failures', async () => {
    const api = makeApi(uiSnapshot());
    api.snapshot.mockRejectedValueOnce('原始字符串错误');
    render(<ui.App __api={api} __remoteApi={makeRemoteApi()} />);
    expect(await screen.findByText('没能打开工作区')).toBeTruthy();
    expect(screen.getByText('无法读取本地工作区。')).toBeTruthy();
    api.snapshot.mockRejectedValueOnce(new Error('读取失败：磁盘不可读'));
    fireEvent.click(screen.getByRole('button', { name: /重新加载/ }));
    expect(await screen.findByText('读取失败：磁盘不可读')).toBeTruthy();
    api.snapshot.mockResolvedValueOnce(uiSnapshot());
    fireEvent.click(screen.getByRole('button', { name: /重新加载/ }));
    await screen.findByRole('heading', { name: '创作' });
    expect(api.snapshot).toHaveBeenCalledTimes(3);
  });

  it('refreshes with busy state and info toast, and reports refresh failures', async () => {
    const snapshot = uiSnapshot();
    const api = makeApi(snapshot);
    await renderReady(api);
    const first = deferred<any>();
    api.snapshot.mockReturnValueOnce(first.promise);
    fireEvent.click(screen.getByRole('button', { name: '刷新工作区' }));
    await waitFor(() => expect(screen.getByText('处理中…')).toBeTruthy());
    expect((screen.getByRole('button', { name: '刷新工作区' }) as HTMLButtonElement).disabled).toBe(true);
    const next = uiSnapshot();
    addCreation(next, { brief: uiBrief() });
    first.resolve(next);
    await waitFor(() => expect(screen.getByText('已刷新本地工作区。')).toBeTruthy());
    await waitFor(() => expect(navButton('创作 1').getAttribute('aria-label')).toBe('创作 1'));
    expect((screen.getByRole('button', { name: '刷新工作区' }) as HTMLButtonElement).disabled).toBe(false);

    api.snapshot.mockRejectedValueOnce(new Error('刷新失败：连接断开'));
    fireEvent.click(screen.getByRole('button', { name: '刷新工作区' }));
    await waitFor(() => expect(screen.getByText('刷新失败：连接断开')).toBeTruthy());
    api.snapshot.mockRejectedValueOnce('不是 Error');
    fireEvent.click(screen.getByRole('button', { name: '刷新工作区' }));
    await waitFor(() => expect(screen.getByText('刷新失败，请稍后重试。')).toBeTruthy());
  });

  it('sends the composer message to the selected Bot and updates the snapshot', async () => {
    const snapshot = uiSnapshot();
    setUiConversation(snapshot, {
      botId: 'role-llm-research', sessionId: 'bot-session-1', agentPreset: 'writer',
      createdAt: '2026-03-03T08:00:00.000Z', updatedAt: '2026-03-03T08:00:00.000Z',
    });
    const next = structuredClone(snapshot);
    addCreation(next, { index: 1, idea: '新的创作想法，用来确认创建流程。' });
    const api = makeApi(snapshot);
    const request = deferred<any>();
    api.action.mockReturnValueOnce(request.promise);
    const opener = vi.fn().mockResolvedValue(undefined);
    await renderReady(api, { __openSession: opener });
    const input = screen.getByLabelText('给 Bot 发消息');
    expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).value).toBe('role-llm-research');
    fireEvent.change(input, { target: { value: '新的创作想法，用来确认创建流程。' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(api.action).toHaveBeenCalledWith('conversation.chat', {
      text: '新的创作想法，用来确认创建流程。',
      attachmentIds: [],
      botId: 'role-llm-research',
    }));
    expect(screen.getByText('处理中…')).toBeTruthy();
    request.resolve({ snapshot: next, result: { sessionId: 'bot-session-1', resumed: false, attachmentCount: 0 } });
    await waitFor(() => expect(screen.queryByText('处理中…')).toBeNull());
    expect(opener).not.toHaveBeenCalled();
  });

  it('saves a Skill through an action, shows a success toast and reports action errors', async () => {
    const snapshot = uiSnapshot();
    const first = snapshot.skills[0];
    first.draftFiles = [{ ...first.draftFiles[0], content: `${first.draftFiles[0].content}\n- 草稿改动。` }];
    const api = makeApi(snapshot);
    await renderReady(api);
    fireEvent.click(navButton(/^Skill/));
    const publish = screen.getByRole('button', { name: /发布 stable/ });
    api.action.mockResolvedValueOnce({ snapshot, result: { version: 2 } });
    fireEvent.click(publish);
    await waitFor(() => expect(api.action).toHaveBeenCalledWith('skill.publish', { skillId: 'skill_3a0a08e6cb26', note: '从雕龙阁发布' }));
    await waitFor(() => expect(screen.getByText('已发布为新的 stable 版本。')).toBeTruthy());
    api.action.mockRejectedValueOnce(new Error('发布失败：网络断开'));
    fireEvent.click(publish);
    await waitFor(() => expect(screen.getByText('发布失败：网络断开')).toBeTruthy());
    api.action.mockRejectedValueOnce('字符串失败');
    fireEvent.click(publish);
    await waitFor(() => expect(screen.getByText('操作失败，请稍后重试。')).toBeTruthy());
  });

  it('reports an unavailable opener and opener failures through error toasts', async () => {
    const snapshot = uiSnapshot();
    const fresh = createClientPlugin(React);
    const api = makeApi(snapshot);
    api.action.mockResolvedValueOnce({ snapshot, result: { sessionId: 'skill-session-1' } });
    render(<fresh.App __api={api} __remoteApi={makeRemoteApi()} __view="skills" />);
    await screen.findByRole('heading', { name: 'Skill' });
    fireEvent.click(screen.getByRole('button', { name: '新建 Skill' }));
    await waitFor(() => expect(screen.getByText('当前环境无法打开 DSH 会话，请稍后重试。')).toBeTruthy());
    cleanup();

    const main = makeApi(snapshot);
    main.action.mockResolvedValueOnce({ snapshot, result: { sessionId: 'skill-session-2' } });
    const opener = vi.fn().mockRejectedValueOnce(new Error('会话列表还没准备好'));
    render(<ui.App __api={main} __remoteApi={makeRemoteApi()} __view="skills" __openSession={opener} />);
    await screen.findByRole('heading', { name: 'Skill' });
    fireEvent.click(screen.getByRole('button', { name: '新建 Skill' }));
    await waitFor(() => expect(screen.getByText('会话列表还没准备好')).toBeTruthy());

    cleanup();
    const third = makeApi(snapshot);
    third.action.mockResolvedValueOnce({ snapshot, result: { sessionId: 'skill-session-3' } });
    const badOpener = vi.fn().mockRejectedValueOnce('字符串错误');
    render(<ui.App __api={third} __remoteApi={makeRemoteApi()} __view="skills" __openSession={badOpener} />);
    await screen.findByRole('heading', { name: 'Skill' });
    fireEvent.click(screen.getByRole('button', { name: '新建 Skill' }));
    await waitFor(() => expect(screen.getByText('打开 DSH 会话失败，请稍后重试。')).toBeTruthy());
  });
});
