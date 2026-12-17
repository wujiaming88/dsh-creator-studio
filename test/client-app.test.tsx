// @vitest-environment jsdom
import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { makeStudioFixture, type StudioFixture } from './support';

const ui = createClientPlugin(React);
const App = ui.App;

let fx: StudioFixture;
beforeAll(async () => { fx = await makeStudioFixture(); });
afterAll(async () => { await fx.cleanup(); });
afterEach(cleanup);

function actualApi() {
  return {
    snapshot: () => fx.engine.snapshot(),
    action: (type: string, payload: Record<string, unknown> = {}) => fx.engine.dispatch({ type, payload }),
    exportUrl: (exportId: string, fileKey?: string) => `/creator-studio/api/export/${encodeURIComponent(exportId)}${fileKey ? `/files/${encodeURIComponent(fileKey)}` : ''}`,
    exportMediaUrl: (exportId: string, mediaKey: string) => `/creator-studio/api/export/${encodeURIComponent(exportId)}/media/${encodeURIComponent(mediaKey)}`,
    exportPackageUrl: (exportId: string) => `/creator-studio/api/export/${encodeURIComponent(exportId)}/package.zip`,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

describe('App shell and integration', () => {
  it('shows a loading state and then the overview', async () => {
    let resolveSnapshot: (value: unknown) => void = () => {};
    const api = {
      snapshot: () => new Promise(resolve => { resolveSnapshot = resolve; }),
      action: vi.fn(),
      exportUrl: (id: string) => `/exports/${id}`,
    };
    render(<App __api={api} />);
    expect(screen.getByText('正在打开本地工作区')).toBeTruthy();
    await act(async () => { resolveSnapshot(fx.rich); });
    expect(await screen.findByRole('heading', { level: 1, name: '总览' })).toBeTruthy();
    expect(screen.getAllByText('雕龙阁').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Creator Studio')).toBeTruthy();
    expect(screen.getByRole('complementary', { name: '雕龙阁 导航' })).toBeTruthy();
  });

  it('shows load and refresh errors, retries and recovers', async () => {
    const snapshot = vi.fn()
      .mockRejectedValueOnce(new Error('第一次读取失败'))
      .mockResolvedValueOnce(fx.rich)
      .mockRejectedValueOnce(new Error('刷新也失败了'))
      .mockResolvedValueOnce(fx.rich);
    const api = { snapshot, action: vi.fn(), exportUrl: (id: string) => `/exports/${id}` };
    render(<App __api={api} />);
    expect(await screen.findByText('没能打开工作区')).toBeTruthy();
    expect(screen.getByText('第一次读取失败')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /重新加载/ }));
    expect(await screen.findByRole('heading', { level: 1, name: '总览' })).toBeTruthy();

    const refresh = screen.getByRole('button', { name: '刷新工作区' });
    fireEvent.click(refresh);
    expect(await screen.findByText('刷新也失败了')).toBeTruthy();
    fireEvent.click(refresh);
    expect(await screen.findByText('已刷新本地工作区。')).toBeTruthy();
    expect(snapshot).toHaveBeenCalledTimes(4);
  });

  it('navigates every screen, opens content and refreshes the workspace', async () => {
    render(<App __api={actualApi()} />);
    expect(await screen.findByRole('heading', { level: 1, name: '总览' })).toBeTruthy();

    for (const [label, heading] of [['岗位', '岗位'], ['Skill', 'Skill'], ['模型与渠道', '模型与渠道'], ['创作流', '创作流'], ['内容', '内容库']]) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${label}(\\s\\d+)?$`) }));
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy();
    }

    const project = fx.rich.projects.find(item => item.id === 'project-skill-loop')!;
    fireEvent.click(screen.getByRole('button', { name: `打开《${project.title}》` }));
    expect(await screen.findByRole('heading', { level: 1, name: project.title })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '返回内容库' }));
    expect(await screen.findByRole('heading', { level: 1, name: '内容库' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '返回工作台总览' }));
    expect(await screen.findByRole('heading', { level: 1, name: '总览' })).toBeTruthy();

    fireEvent.click(screen.getAllByRole('button', { name: '新建选题' })[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: '关闭' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '刷新工作区' }));
    expect(await screen.findByText('已刷新本地工作区。')).toBeTruthy();
  });

  it('resets workspace scroll when navigating to another screen or project', async () => {
    render(<App __api={actualApi()} />);
    await screen.findByRole('heading', { level: 1, name: '总览' });
    const scroller = document.querySelector('.cs-scroll') as HTMLElement;
    expect(scroller).toBeTruthy();

    scroller.scrollTop = 420;
    fireEvent.click(screen.getByRole('button', { name: /^内容(\s\d+)?$/ }));
    expect(await screen.findByRole('heading', { level: 1, name: '内容库' })).toBeTruthy();
    expect(scroller.scrollTop).toBe(0);

    const project = fx.rich.projects.find(item => item.id === 'project-skill-loop')!;
    scroller.scrollTop = 280;
    fireEvent.click(screen.getByRole('button', { name: `打开《${project.title}》` }));
    expect(await screen.findByRole('heading', { level: 1, name: project.title })).toBeTruthy();
    expect(scroller.scrollTop).toBe(0);

    scroller.scrollTop = 320;
    fireEvent.click(screen.getByRole('button', { name: '返回内容库' }));
    expect(await screen.findByRole('heading', { level: 1, name: '内容库' })).toBeTruthy();
    expect(scroller.scrollTop).toBe(0);
  });

  it('runs the full create → generate → confirm → export loop from the page', async () => {
    render(<App __api={actualApi()} />);
    await screen.findByRole('heading', { level: 1, name: '总览' });

    fireEvent.click(screen.getAllByRole('button', { name: /新建选题$/ })[0]);
    fireEvent.change(screen.getByLabelText('选题标题'), { target: { value: 'App 端到端测试' } });
    fireEvent.change(screen.getByLabelText('内容简报'), { target: { value: '从一次真实操作出发，验证内容闭环。' } });
    fireEvent.change(screen.getByLabelText('核心角度'), { target: { value: '能走完闭环比多写一句更重要。' } });
    fireEvent.click(screen.getByLabelText('选择X thread'));
    fireEvent.click(screen.getByRole('button', { name: '创建并生成' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'App 端到端测试' })).toBeTruthy();
    const confirmButtons = await screen.findAllByRole('button', { name: /^确认通过$/ });
    fireEvent.click(confirmButtons[0]);
    fireEvent.change(screen.getByLabelText('确认备注'), { target: { value: '端到端验证通过' } });
    fireEvent.click(screen.getByRole('button', { name: /确认通过并锁定版本/ }));

    expect(await screen.findByRole('button', { name: '导出发布包' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '导出发布包' }));
    const download = await screen.findByRole('link', { name: '下载小红书图文发布稿 TXT' });
    expect(download.getAttribute('href')).toMatch(/^\/creator-studio\/api\/export\/export_[^/]+\/files\/xiaohongshu$/);
    expect(screen.getByRole('link', { name: '下载X thread发布稿 TXT' })).toBeTruthy();
    expect(screen.getByRole('link', { name: '下载发布清单 TXT' })).toBeTruthy();
    expect(screen.getByRole('link', { name: '下载完整发布包 ZIP' }).getAttribute('href')).toMatch(/^\/creator-studio\/api\/export\/export_[^/]+\/package\.zip$/);
    expect(screen.getByRole('link', { name: '下载 JSON 校验包', hidden: true })).toBeTruthy();
    expect((await screen.findAllByText(/已导出/)).length).toBeGreaterThan(0);
    const snapshot = await fx.engine.snapshot();
    const created = snapshot.projects.find(project => project.title === 'App 端到端测试');
    expect(created?.status).toBe('exported');
    const record = snapshot.exports.find(item => item.projectId === created?.id)!;
    expect(record.publishFiles?.map(file => file.key)).toEqual(['manifest', 'xiaohongshu', 'x']);
    const text = await fx.engine.readExportFile(record.id, 'x');
    expect(text.text).toContain('【标题】');
    expect(text.text).toContain('【正文（含话题标签）】');
  });

  it('surfaces an action error as a toast and keeps the edit modal open', async () => {
    const api = {
      snapshot: async () => fx.rich,
      action: async () => { throw new Error('后端拒绝了这次操作。'); },
      exportUrl: (id: string) => `/exports/${id}`,
    };
    render(<App __api={api} __view="content" />);
    const project = fx.rich.projects.find(item => item.id === 'project-skill-loop')!;
    fireEvent.click(await screen.findByRole('button', { name: `打开《${project.title}》` }));
    fireEvent.click(await screen.findByRole('button', { name: /编辑母稿/ }));
    fireEvent.click(screen.getByRole('button', { name: '保存母稿' }));
    expect(await screen.findByText('后端拒绝了这次操作。')).toBeTruthy();
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('uses the default same-origin API when no adapter is injected', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(fx.rich), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }));
    vi.stubGlobal('fetch', fetchMock);
    try {
      render(<App />);
      expect(await screen.findByRole('heading', { level: 1, name: '总览' })).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledWith('/creator-studio/api/snapshot', undefined);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('ignores late initial loads after unmount and uses fallback error copy', async () => {
    const pendingSuccess = deferred<unknown>();
    const successApi = { snapshot: () => pendingSuccess.promise, action: vi.fn(), exportUrl: (id: string) => `/exports/${id}` };
    const first = render(<App __api={successApi} />);
    expect(screen.getByText('正在打开本地工作区')).toBeTruthy();
    first.unmount();
    await act(async () => { pendingSuccess.resolve(fx.rich); await Promise.resolve(); });

    const pendingFailure = deferred<unknown>();
    const failureApi = { snapshot: () => pendingFailure.promise, action: vi.fn(), exportUrl: (id: string) => `/exports/${id}` };
    const second = render(<App __api={failureApi} />);
    second.unmount();
    await act(async () => { pendingFailure.reject(new Error('忽略这次失败')); await Promise.resolve(); });

    const nonError = { snapshot: vi.fn().mockRejectedValue('原始字符串错误'), action: vi.fn(), exportUrl: (id: string) => `/exports/${id}` };
    const third = render(<App __api={nonError} />);
    expect(await screen.findByText('无法读取本地工作区。')).toBeTruthy();
    third.unmount();

    const emptyError = { snapshot: vi.fn().mockRejectedValue(new Error('')), action: vi.fn(), exportUrl: (id: string) => `/exports/${id}` };
    render(<App __api={emptyError} />);
    expect(await screen.findByText('没能打开工作区')).toBeTruthy();
    expect(screen.getByText('请稍后重试。')).toBeTruthy();
  });

  it('falls back to the overview crumb and blank page for an unknown initial view', async () => {
    const { container } = render(<App __api={actualApi()} __view={'bogus-view' as any} />);
    await waitFor(() => expect(container.querySelector('.cs-crumbCurrent')?.textContent).toBe('总览'));
    expect(container.querySelector('.cs-scroll')?.textContent).toBe('');
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('uses fallback messages for non-Error refresh and action failures', async () => {
    const api = {
      snapshot: vi.fn()
        .mockResolvedValueOnce(fx.rich)
        .mockRejectedValueOnce('刷新字符串错误'),
      action: vi.fn().mockRejectedValue('操作字符串错误'),
      exportUrl: (id: string) => `/exports/${id}`,
    };
    render(<App __api={api} />);
    await screen.findByRole('heading', { level: 1, name: '总览' });
    fireEvent.click(screen.getByRole('button', { name: '刷新工作区' }));
    expect(await screen.findByText('刷新失败，请稍后重试。')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^内容(\s\d+)?$/ }));
    const project = fx.rich.projects.find(item => item.id === 'project-skill-loop')!;
    fireEvent.click(await screen.findByRole('button', { name: `打开《${project.title}》` }));
    fireEvent.click(await screen.findByRole('button', { name: /编辑母稿/ }));
    fireEvent.click(screen.getByRole('button', { name: '保存母稿' }));
    expect(await screen.findByText('操作失败，请稍后重试。')).toBeTruthy();
  });

  it('auto-dismisses a toast after 3.6 seconds', async () => {
    vi.useFakeTimers();
    try {
      const api = { snapshot: vi.fn().mockResolvedValue(fx.rich), action: vi.fn(), exportUrl: (id: string) => `/exports/${id}` };
      render(<App __api={api} />);
      await act(async () => { await Promise.resolve(); await Promise.resolve(); });
      expect(screen.getByRole('heading', { level: 1, name: '总览' })).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: '刷新工作区' }));
      await act(async () => { await Promise.resolve(); await Promise.resolve(); });
      expect(screen.getByText('已刷新本地工作区。')).toBeTruthy();
      act(() => { vi.advanceTimersByTime(3600); });
      expect(screen.queryByText('已刷新本地工作区。')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
