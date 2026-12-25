// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { artifactUrl } from '../src/client/artifacts';
import type { CreationArtifact, MainJob, StudioData } from '../src/shared/types';
import { addCreation, uiBrief, uiSnapshot, UI_NOW, setUiMainConversation } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mainSnapshot(): StudioData {
  const snapshot = uiSnapshot();
  setUiMainConversation(snapshot, {
    sessionId: 'main-session', agentPreset: 'main', model: null,
    createdAt: UI_NOW, updatedAt: UI_NOW,
  });
  snapshot.jobs = [];
  snapshot.approvals = [];
  snapshot.artifacts = {};
  return snapshot;
}

function taskJob(creationId: string, over: Partial<MainJob> = {}): MainJob {
  return {
    id: `job_${creationId}`, kind: 'execution', status: 'completed', title: '任务', mainSessionId: 'main-session',
    creationId, workerSessionId: `exec-${creationId}`, createdAt: UI_NOW, updatedAt: UI_NOW, ...over,
  };
}

function artifact(over: Partial<CreationArtifact> & Pick<CreationArtifact, 'path'>): CreationArtifact {
  const name = over.path.split('/').pop()!;
  return {
    name, kind: 'markdown', mediaType: 'text/markdown', bytes: 1200, source: 'declared', ...over,
  };
}

function chatBinding(initial: { entries?: any[]; running?: boolean } = {}) {
  let eventWindow = { entries: initial.entries ?? [], hasMore: false };
  const eventListeners = new Set<() => void>();
  const sessionListeners = new Set<() => void>();
  let session = { running: Boolean(initial.running), loadingOlder: false, openState: 'ready', lastAgentError: null as string | null };
  const binding = {
    eventSource: {
      getSnapshot: () => eventWindow,
      subscribe: (listener: () => void) => { eventListeners.add(listener); return () => eventListeners.delete(listener); },
    },
    session: {
      getSnapshot: () => session,
      subscribe: (listener: () => void) => { sessionListeners.add(listener); return () => sessionListeners.delete(listener); },
      loadOlder: vi.fn().mockResolvedValue(undefined),
    },
  };
  return {
    binding,
    pushEntry(entry: any) {
      eventWindow = { ...eventWindow, entries: [...eventWindow.entries, entry] };
      for (const listener of [...eventListeners]) listener();
    },
    setSession(patch: Partial<typeof session>) {
      session = { ...session, ...patch };
      for (const listener of [...sessionListeners]) listener();
    },
  };
}

function userEvent(text: string, seq = 1) {
  return {
    type: 'event',
    event: {
      type: 'user/message', seq, time: seq,
      data: { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text }] },
    },
  };
}

function assistantEvent(text: string, seq = 2) {
  return {
    type: 'event',
    event: {
      type: 'assistant/message', seq, time: seq,
      data: { turn: 1, step: 1, message: { role: 'assistant', content: [{ type: 'text', text }] } },
    },
  };
}

function chatAccess(chat: ReturnType<typeof chatBinding>) {
  return { retainSession: vi.fn(() => ({ ready: Promise.resolve(chat.binding), release: vi.fn() })) };
}

function renderPage(snapshot: StudioData, options: { chat?: any; refreshSnapshot?: any } = {}) {
  const runAction = vi.fn(async () => ({ snapshot, result: {} }));
  const refreshSnapshot = options.refreshSnapshot ?? vi.fn(async () => undefined);
  const onOpenSession = vi.fn().mockResolvedValue(true);
  const view = render(
    <C.CreatePage
      snapshot={snapshot}
      runAction={runAction}
      onOpenSession={onOpenSession}
      mainChat={options.chat ?? chatAccess(chatBinding())}
      refreshSnapshot={refreshSnapshot}
    />,
  );
  return { view, runAction, refreshSnapshot, onOpenSession };
}

function textFetch(body: string, init: { ok?: boolean; status?: number } = {}) {
  return vi.fn(async () => ({
    ok: init.ok ?? true,
    status: init.status ?? 200,
    text: async () => body,
  }));
}

describe('artifact URL helper', () => {
  it('encodes creation ids and nested Chinese paths for preview and download', () => {
    expect(artifactUrl('creation 1', 'images/封面 01.png', true))
      .toBe('/creator-studio/api/artifact?creationId=creation%201&path=images%2F%E5%B0%81%E9%9D%A2%2001.png&download=1');
    expect(artifactUrl('creation_1', '笔记.md')).toBe('/creator-studio/api/artifact?creationId=creation_1&path=%E7%AC%94%E8%AE%B0.md');
  });
});

describe('main conversation task and deliverable cards', () => {
  it('renders task briefs and declared deliverables inline with preview and download actions', () => {
    const snapshot = mainSnapshot();
    const brief = uiBrief({ title: 'Pi Agent 架构：小内核、大边界', content: '# 任务书标题\n\n任务书正文' });
    const creation = addCreation(snapshot, {
      id: 'creation_done', brief, executionSessionId: 'exec-1', executedAt: UI_NOW, completedAt: UI_NOW, updatedAt: UI_NOW,
    });
    snapshot.jobs = [taskJob(creation.id)];
    snapshot.artifacts = {
      [creation.id]: [
        artifact({ path: 'images/01-cover.png', kind: 'image', mediaType: 'image/png', bytes: 2048 }),
        artifact({ path: '笔记定稿.md' }),
        artifact({ path: '交付说明.txt', kind: 'text', mediaType: 'text/plain', bytes: 84 }),
        artifact({ path: '附件.zip', kind: 'other', mediaType: 'application/octet-stream', bytes: 999 }),
      ],
    };
    renderPage(snapshot);

    const panel = screen.getByRole('region', { name: '任务与交付' });
    expect(within(panel).queryByText('在本对话中直接查看')).toBeNull();
    const card = within(panel).getByRole('article', { name: '任务：Pi Agent 架构：小内核、大边界' });
    expect(within(card).getByText('已完成')).toBeTruthy();
    const previewBrief = within(card).getByRole('button', { name: '预览任务书：Pi Agent 架构：小内核、大边界' });
    expect(previewBrief.textContent).toBe('');
    expect(previewBrief.getAttribute('title')).toBe('预览任务书');
    expect(within(card).getByText('交付文件')).toBeTruthy();
    expect(within(card).getByText('4')).toBeTruthy();
    expect(within(card).queryByText('从执行会话目录整理的交付文件')).toBeNull();
    const image = card.querySelector('img')!;
    expect(image.getAttribute('src')).toBe(artifactUrl(creation.id, 'images/01-cover.png'));
    expect(within(card).getByRole('button', { name: '预览图片 01-cover.png' })).toBeTruthy();
    const previewNote = within(card).getByRole('button', { name: '预览 笔记定稿.md' });
    expect(previewNote.textContent).toBe('');
    expect(within(card).getByRole('button', { name: '预览 交付说明.txt' })).toBeTruthy();
    expect(within(card).queryByRole('button', { name: '预览 附件.zip' })).toBeNull();
    for (const name of ['01-cover.png', '笔记定稿.md', '交付说明.txt', '附件.zip']) {
      const link = within(card).getByRole('link', { name: new RegExp(`下载.*${name.replace('.', '\\.')}`) });
      expect(link.getAttribute('href')).toContain('download=1');
      expect(link.getAttribute('download')).toBe(name);
      expect(link.textContent).toBe('');
    }
    expect(screen.getByLabelText('主 Bot 对话')).toBeTruthy();
  });

  it('shows a discovered-files note, empty states and a waiting card without inventing deliverables', () => {
    const snapshot = mainSnapshot();
    const discovered = addCreation(snapshot, {
      id: 'creation_discovered', brief: uiBrief({ title: '旧任务' }), executionSessionId: 'exec-old', completedAt: UI_NOW,
    });
    const empty = addCreation(snapshot, {
      id: 'creation_empty', brief: uiBrief({ title: '无产物' }), executionSessionId: 'exec-empty', completedAt: UI_NOW,
    });
    const unavailable = addCreation(snapshot, {
      id: 'creation_unavailable', brief: uiBrief({ title: '未找到清单' }), executionSessionId: 'exec-none', completedAt: UI_NOW,
    });
    snapshot.jobs = [discovered, empty, unavailable].map(creation => taskJob(creation.id));
    snapshot.artifacts = {
      [discovered.id]: [artifact({ path: '笔记定稿.md', source: 'discovered' })],
      [empty.id]: [],
    };
    renderPage(snapshot);

    const discoveredCard = screen.getByRole('article', { name: '任务：旧任务' });
    expect(within(discoveredCard).getByRole('img', { name: '从执行会话目录整理的交付文件' })).toBeTruthy();
    expect(within(discoveredCard).queryByText('从执行会话目录整理的交付文件')).toBeNull();
    expect(within(screen.getByRole('article', { name: '任务：无产物' })).getByText('这次任务没有登记可预览或下载的交付文件。')).toBeTruthy();
    expect(within(screen.getByRole('article', { name: '任务：未找到清单' })).getByText('交付文件清单暂时不可用；可打开原始执行会话查看。')).toBeTruthy();
  });

  it('shows a waiting state for a task without a brief', () => {
    const snapshot = mainSnapshot();
    const waiting = addCreation(snapshot, { id: 'creation_waiting', brief: null, executionSessionId: undefined });
    snapshot.jobs = [taskJob(waiting.id)];
    renderPage(snapshot);
    expect(within(screen.getByRole('article', { name: '任务：想写一篇关于上下文工程的文章，面向工程团队。' })).getByText('任务书生成中')).toBeTruthy();
  });

  it('limits inline cards at first and lets the user reveal every task in place', () => {
    const snapshot = mainSnapshot();
    for (let index = 0; index < 4; index += 1) {
      const creation = addCreation(snapshot, {
        id: `creation_${index}`, brief: uiBrief({ title: `任务 ${index}` }), executionSessionId: `exec-${index}`,
        updatedAt: `2026-12-21T16:0${index}:00.000Z`,
      });
      snapshot.jobs.push(taskJob(creation.id, { title: `任务 ${index}` }));
    }
    renderPage(snapshot);
    const panel = screen.getByRole('region', { name: '任务与交付' });
    expect(within(panel).getAllByRole('article')).toHaveLength(3);
    expect(within(panel).getByText('任务 3')).toBeTruthy();
    fireEvent.click(within(panel).getByRole('button', { name: '全部任务' }));
    expect(within(panel).getAllByRole('article')).toHaveLength(4);
    expect(within(panel).getByText('任务 0')).toBeTruthy();
    fireEvent.click(within(panel).getByRole('button', { name: '收起任务' }));
    expect(within(panel).getAllByRole('article')).toHaveLength(3);
  });
});

describe('task brief preview', () => {
  it('previews the saved brief in the main conversation and can hand off to the confirmation gate', () => {
    const snapshot = mainSnapshot();
    const creation = addCreation(snapshot, {
      id: 'creation_pending', brief: uiBrief({ title: '待确认任务书', content: '# 任务书标题\n\n正文里的关键取舍。' }),
    });
    snapshot.jobs = [taskJob(creation.id, { kind: 'brief', status: 'awaiting_confirmation' })];
    renderPage(snapshot);

    fireEvent.click(screen.getByRole('button', { name: '预览任务书：待确认任务书' }));
    const dialog = screen.getByRole('dialog', { name: '待确认任务书' });
    expect(within(dialog).getByRole('heading', { name: '任务书标题' })).toBeTruthy();
    expect(within(dialog).getByText('任务书 · 大模型研究 · 小红书图文、X thread')).toBeTruthy();
    expect(within(dialog).getByText(/正文里的关键取舍/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '去确认任务书' }));
    expect(screen.queryByRole('dialog', { name: '待确认任务书' })).toBeNull();
    expect(screen.getByRole('button', { name: /返回对话/ })).toBeTruthy();
    expect(screen.getByLabelText('待确认任务书')).toBeTruthy();
  });

  it('shows a completed task brief read-only and closes the modal', () => {
    const snapshot = mainSnapshot();
    const creation = addCreation(snapshot, {
      id: 'creation_done', brief: uiBrief({ title: '已完成任务', content: '# 最终任务书' }), executionSessionId: 'exec-1', completedAt: UI_NOW,
    });
    snapshot.jobs = [taskJob(creation.id)];
    renderPage(snapshot);

    fireEvent.click(screen.getByRole('button', { name: '预览任务书：已完成任务' }));
    const dialog = screen.getByRole('dialog', { name: '已完成任务' });
    expect(within(dialog).queryByRole('button', { name: '去确认任务书' })).toBeNull();
    fireEvent.click(within(dialog).getAllByRole('button', { name: '关闭' }).at(-1)!);
    expect(screen.queryByRole('dialog', { name: '已完成任务' })).toBeNull();
  });
});

describe('artifact preview modal', () => {
  it('fetches and renders Markdown and plain text previews, then exposes a direct download', async () => {
    const snapshot = mainSnapshot();
    const creation = addCreation(snapshot, {
      id: 'creation_preview', brief: uiBrief({ title: '预览任务' }), executionSessionId: 'exec-preview', completedAt: UI_NOW,
    });
    snapshot.jobs = [taskJob(creation.id)];
    snapshot.artifacts = {
      [creation.id]: [
        artifact({ path: '笔记定稿.md' }),
        artifact({ path: '交付说明.txt', kind: 'text', mediaType: 'text/plain' }),
      ],
    };
    const fetchMock = textFetch('# 预览标题\n\n这是正文内容');
    vi.stubGlobal('fetch', fetchMock);
    renderPage(snapshot);

    fireEvent.click(screen.getByRole('button', { name: '预览 笔记定稿.md' }));
    const dialog = screen.getByRole('dialog', { name: '笔记定稿.md' });
    expect(within(dialog).getByText('正在读取内容…')).toBeTruthy();
    expect(await within(dialog).findByRole('heading', { name: '预览标题' })).toBeTruthy();
    expect(within(dialog).getByText('这是正文内容')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      artifactUrl(creation.id, '笔记定稿.md'),
      expect.objectContaining({ method: 'GET', headers: { Accept: 'text/plain' } }),
    );
    const link = within(dialog).getByRole('link', { name: '下载文件' });
    expect(link.getAttribute('href')).toBe(artifactUrl(creation.id, '笔记定稿.md', true));
    // The preview footer needs the normal labeled button footprint, not the 30px icon-only
    // download control used in artifact lists (otherwise its text spills into 关闭).
    expect(link.classList.contains('cs-btn')).toBe(true);
    expect(link.classList.contains('cs-artifactPreviewDownload')).toBe(true);
    expect(link.classList.contains('cs-artifactDownload')).toBe(false);
    expect(within(dialog).getAllByRole('button', { name: '关闭' })).toHaveLength(2);
    fireEvent.click(within(dialog).getAllByRole('button', { name: '关闭' }).at(-1)!);
    expect(screen.queryByRole('dialog', { name: '笔记定稿.md' })).toBeNull();

    fetchMock.mockImplementationOnce(async () => ({ ok: true, status: 200, text: async () => '纯文本内容' }));
    fireEvent.click(screen.getByRole('button', { name: '预览 交付说明.txt' }));
    expect(await screen.findByText('纯文本内容')).toBeTruthy();
  });

  it('shows empty-file and request-error states, and retries after a failed text preview', async () => {
    const snapshot = mainSnapshot();
    const creation = addCreation(snapshot, {
      id: 'creation_text', brief: uiBrief({ title: '文本任务' }), executionSessionId: 'exec-text', completedAt: UI_NOW,
    });
    snapshot.jobs = [taskJob(creation.id)];
    snapshot.artifacts = {
      [creation.id]: [
        artifact({ path: '说明.txt', kind: 'text', mediaType: 'text/plain' }),
        artifact({ path: '空文件.txt', kind: 'text', mediaType: 'text/plain' }),
      ],
    };
    const fetchMock = vi.fn()
      .mockRejectedValueOnce(new Error('连接中断'))
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => '恢复成功' })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => '' });
    vi.stubGlobal('fetch', fetchMock);
    renderPage(snapshot);

    fireEvent.click(screen.getByRole('button', { name: '预览 说明.txt' }));
    expect(await screen.findByText('连接中断')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重试' }));
    expect(await screen.findByText('恢复成功')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    fireEvent.click(within(screen.getByRole('dialog', { name: '说明.txt' })).getAllByRole('button', { name: '关闭' }).at(-1)!);

    fireEvent.click(screen.getByRole('button', { name: '预览 空文件.txt' }));
    expect(await screen.findByText('这个文件内容为空。')).toBeTruthy();
  });

  it('surfaces server error envelopes, opaque gateway errors and aborted previews', async () => {
    const snapshot = mainSnapshot();
    const creation = addCreation(snapshot, {
      id: 'creation_errors', brief: uiBrief({ title: '错误任务' }), executionSessionId: 'exec-errors', completedAt: UI_NOW,
    });
    snapshot.jobs = [taskJob(creation.id)];
    snapshot.artifacts = {
      [creation.id]: ['失效.md', '网关.txt', '未知.txt', '中止.txt'].map(path => artifact({ path, kind: 'text', mediaType: 'text/plain' })),
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 404, text: async () => JSON.stringify({ error: { code: 'NOT_FOUND', message: '找不到这个交付文件。' } }) })
      .mockResolvedValueOnce({ ok: false, status: 502, text: async () => '<html>bad gateway</html>' })
      .mockResolvedValueOnce({ ok: false, status: 500, text: async () => '{}' })
      .mockRejectedValueOnce(Object.assign(new Error('aborted'), { name: 'AbortError' }));
    vi.stubGlobal('fetch', fetchMock);
    renderPage(snapshot);

    const cases: Array<[string, string]> = [
      ['失效.md', '找不到这个交付文件。'],
      ['网关.txt', '读取文件预览失败，请重试。'],
      ['未知.txt', '读取文件预览失败，请重试。'],
      ['中止.txt', '读取预览超时，请重试。'],
    ];
    for (const [name, message] of cases) {
      fireEvent.click(screen.getByRole('button', { name: `预览 ${name}` }));
      const dialog = await screen.findByRole('dialog', { name });
      expect(await within(dialog).findByText(message)).toBeTruthy();
      expect(within(dialog).getByRole('button', { name: '重试' })).toBeTruthy();
      fireEvent.click(within(dialog).getAllByRole('button', { name: '关闭' }).at(-1)!);
    }
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('previews images and offers a retry after an image load failure', () => {
    const snapshot = mainSnapshot();
    const creation = addCreation(snapshot, {
      id: 'creation_image', brief: uiBrief({ title: '图片任务' }), executionSessionId: 'exec-image', completedAt: UI_NOW,
    });
    snapshot.jobs = [taskJob(creation.id)];
    snapshot.artifacts = {
      [creation.id]: [artifact({ path: 'images/封面.png', kind: 'image', mediaType: 'image/png', bytes: 4096 })],
    };
    renderPage(snapshot);

    fireEvent.click(screen.getByRole('button', { name: '预览图片 封面.png' }));
    const dialog = screen.getByRole('dialog', { name: '封面.png' });
    expect(within(dialog).getByText('正在加载图片…')).toBeTruthy();
    const image = within(dialog).getByRole('img', { name: '封面.png' });
    expect(image.getAttribute('src')).toBe(artifactUrl(creation.id, 'images/封面.png'));
    fireEvent.load(image);
    expect(within(dialog).queryByText('正在加载图片…')).toBeNull();
    fireEvent.error(image);
    expect(within(dialog).getByText('图片预览加载失败，请下载后查看。')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '重试' }));
    expect(within(dialog).getByRole('img', { name: '封面.png' })).toBeTruthy();
  });
});

describe('silent snapshot refresh after main conversation updates', () => {
  it('refreshes after the chat settles, when messages arrive, and does not loop on a snapshot rerender', async () => {
    const snapshot = mainSnapshot();
    const chat = chatBinding();
    const refreshSnapshot = vi.fn(async () => undefined);
    const access = chatAccess(chat);
    const { view } = renderPage(snapshot, { chat: access, refreshSnapshot });
    await waitFor(() => expect(refreshSnapshot).toHaveBeenCalledTimes(1));
    view.rerender(
      <C.CreatePage
        snapshot={{ ...snapshot }}
        runAction={vi.fn(async () => ({ snapshot, result: {} }))}
        onOpenSession={vi.fn()}
        mainChat={access}
        refreshSnapshot={refreshSnapshot}
      />,
    );
    await new Promise(resolve => setTimeout(resolve, 450));
    expect(refreshSnapshot).toHaveBeenCalledTimes(1);

    chat.pushEntry(userEvent('请帮我安排一个任务', 3));
    chat.pushEntry(assistantEvent('已经安排好了。', 4));
    await waitFor(() => expect(refreshSnapshot).toHaveBeenCalledTimes(2));
  });

  it('waits while the main Bot is running and refreshes once it stops', async () => {
    const snapshot = mainSnapshot();
    const chat = chatBinding({ running: true });
    const refreshSnapshot = vi.fn(async () => undefined);
    renderPage(snapshot, { chat: chatAccess(chat), refreshSnapshot });
    await new Promise(resolve => setTimeout(resolve, 450));
    expect(refreshSnapshot).not.toHaveBeenCalled();
    chat.setSession({ running: false });
    await waitFor(() => expect(refreshSnapshot).toHaveBeenCalledTimes(1), { timeout: 1500 });
  });
});
