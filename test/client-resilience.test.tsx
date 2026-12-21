// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { assertStudioSnapshot, createClientPlugin } from '../src/client/factory';
import { createPlugin } from '../src/client/bootstrap';
import { addCreation, UI_NOW, uiBrief, uiSnapshot, setUiMainConversation } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function quietBoundaryErrors() {
  return vi.spyOn(console, 'error').mockImplementation(() => {});
}

describe('client resilience · render boundaries', () => {
  it('rejects every malformed snapshot root and container shape before rendering', () => {
    expect(() => assertStudioSnapshot(null)).toThrow('工作区返回的数据为空，请重新加载。');
    expect(() => assertStudioSnapshot([])).toThrow('工作区返回的数据为空，请重新加载。');
    expect(() => assertStudioSnapshot('bad')).toThrow('工作区返回的数据为空，请重新加载。');
    const base = uiSnapshot();
    for (const key of ['roles', 'skills', 'channels', 'creations', 'mainConversations', 'jobs', 'approvals']) {
      const broken: any = structuredClone(base);
      delete broken[key];
      expect(() => assertStudioSnapshot(broken)).toThrow('工作区数据格式不完整');
    }
    const missingMain = structuredClone(base) as any;
    delete missingMain.mainConversations;
    expect(() => assertStudioSnapshot(missingMain)).toThrow('工作区数据格式不完整');
    const missingActive = structuredClone(base) as any;
    delete missingActive.activeMainConversationId;
    expect(() => assertStudioSnapshot(missingActive)).toThrow('工作区数据格式不完整');
    expect(() => assertStudioSnapshot({ ...structuredClone(base), activeMainConversationId: [] })).toThrow('工作区数据格式不完整');
    const missingDraft = structuredClone(base) as any;
    delete missingDraft.creationDraft;
    expect(() => assertStudioSnapshot(missingDraft)).toThrow('工作区数据格式不完整');
    expect(() => assertStudioSnapshot({ ...structuredClone(base), creationDraft: 'bad' })).toThrow('工作区数据格式不完整');
    expect(assertStudioSnapshot(base)).toBe(base);
    expect(typeof createPlugin(React).App).toBe('function');
  });

  it('keeps the shell alive when one page throws and lets the user switch away or reset', async () => {
    const snapshot = uiSnapshot();
    (snapshot.roles[0] as any).description = '';
    (snapshot.roles[0] as any).instructions = null;
    const api = { snapshot: vi.fn().mockResolvedValue(snapshot), action: vi.fn() };
    const spy = quietBoundaryErrors();
    render(<ui.App __api={api} __view="roles" />);

    expect(await screen.findByText('当前页面暂时无法显示')).toBeTruthy();
    expect(screen.getByRole('button', { name: '重试当前页面' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '重新加载页面' })).toBeTruthy();
    spy.mockRestore();

    const nav = screen.getByRole('navigation', { name: '工作区' });
    fireEvent.click(within(nav).getByRole('button', { name: '创作' }));
    expect(await screen.findByRole('heading', { name: '创作' })).toBeTruthy();
    expect(screen.queryByText('当前页面暂时无法显示')).toBeNull();
  });

  it('shows a usable fallback instead of a blank page when shell-level derivation throws', async () => {
    const snapshot = uiSnapshot();
    (snapshot.skills[0] as any).draftFiles = undefined;
    const api = { snapshot: vi.fn().mockResolvedValue(snapshot), action: vi.fn() };
    const reload = vi.fn();
    const spy = quietBoundaryErrors();
    render(<ui.App __api={api} __reload={reload} />);

    expect(await screen.findByText('雕龙阁页面暂时无法显示')).toBeTruthy();
    expect(screen.getByRole('button', { name: '重试显示' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重新加载页面' }));
    expect(reload).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('turns an incomplete snapshot into a retryable error screen instead of mounting broken pages', async () => {
    const api = {
      snapshot: vi.fn().mockResolvedValueOnce({ roles: [], skills: [] }).mockResolvedValueOnce(uiSnapshot()),
      action: vi.fn(),
    };
    render(<ui.App __api={api} />);

    expect(await screen.findByText('工作区数据格式不完整，请重新加载；如果仍失败，请重载页面或更新雕龙阁。')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /重新加载/ }));
    expect(await screen.findByRole('heading', { name: '创作' })).toBeTruthy();
    expect(api.snapshot).toHaveBeenCalledTimes(2);
  });

  it('ignores a late snapshot or load error after the page has unmounted', async () => {
    const success = deferred<any>();
    const first = { snapshot: vi.fn().mockReturnValue(success.promise), action: vi.fn() };
    const firstRender = render(<ui.App __api={first} />);
    firstRender.unmount();
    success.resolve(uiSnapshot());
    await new Promise(resolve => setTimeout(resolve, 0));

    const failure = deferred<any>();
    const second = { snapshot: vi.fn().mockReturnValue(failure.promise), action: vi.fn() };
    const secondRender = render(<ui.App __api={second} />);
    secondRender.unmount();
    failure.reject(new Error('迟到的加载失败'));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(first.snapshot).toHaveBeenCalledTimes(1);
    expect(second.snapshot).toHaveBeenCalledTimes(1);
  });
});

describe('client resilience · modal and confirm locks', () => {
  it('blocks every close path of a busy Modal', () => {
    const onClose = vi.fn();
    render(
      <div className="cs-shell">
        <C.Modal title="正在保存" busy onClose={onClose}>
          <p>内容</p>
        </C.Modal>
      </div>,
    );
    const dialog = screen.getByRole('dialog', { name: '正在保存' });
    const close = within(dialog).getByRole('button', { name: '关闭' }) as HTMLButtonElement;
    expect(close.disabled).toBe(true);
    fireEvent.click(close);
    fireEvent.keyDown(close, { key: 'Escape' });
    fireEvent.mouseDown(document.querySelector('.cs-modalBackdrop')!);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: '正在保存' })).toBeTruthy();
  });

  it('shows pending/disabled actions in a busy ConfirmDialog', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <div className="cs-shell">
        <C.ConfirmDialog
          title="删除创作记录"
          message="只删除本地记录。"
          confirmLabel="删除记录"
          busy
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      </div>,
    );
    const dialog = screen.getByRole('dialog', { name: '删除创作记录' });
    const confirm = within(dialog).getByRole('button', { name: '处理中…' }) as HTMLButtonElement;
    const cancel = within(dialog).getByRole('button', { name: '取消' }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    expect(confirm.getAttribute('aria-busy')).toBe('true');
    expect(cancel.disabled).toBe(true);
    fireEvent.click(confirm);
    fireEvent.click(cancel);
    fireEvent.keyDown(cancel, { key: 'Escape' });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });
});

describe('client resilience · create races and failures', () => {
  it('locks the one composer while an attachment upload is pending and keeps the message for the main Bot afterwards', async () => {
    const snapshot = uiSnapshot();
    const next = structuredClone(snapshot);
    const pending = deferred<any>();
    const runAction = vi.fn()
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({ snapshot: next, result: {} });
    render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('给主 Bot 发消息'), { target: { value: '上传时的想法' } });
    const file = new File(['hello'], 'note.txt', { type: 'text/plain' });
    fireEvent.change(screen.getByLabelText('上传图片或文件'), { target: { files: [file] } });
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.attachment.add', expect.objectContaining({ name: 'note.txt' })));

    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(true);
    expect(screen.queryByLabelText('指定 Bot（可选）')).toBeNull();
    expect(screen.queryByLabelText('指定平台（可选）')).toBeNull();
    expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(true);

    pending.resolve({ snapshot: next, result: { attachmentId: 'att_1' } });
    await waitFor(() => expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(false));
    expect(runAction).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.chat', expect.objectContaining({
      text: '上传时的想法',
      attachmentIds: [],
    })));
  });

  it('keeps the delete confirmation open when deleting the record fails and closes only after success', async () => {
    const snapshot = uiSnapshot();
    addCreation(snapshot, { archivedAt: UI_NOW, brief: uiBrief({ title: '已归档创作' }), executionSessionId: 'exec-1' });
    const failure = deferred<any>();
    const runAction = vi.fn().mockReturnValueOnce(failure.promise);
    render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /^工作台/ }));
    const workbench = screen.getByRole('dialog', { name: '工作台' });
    fireEvent.click(within(workbench).getByRole('button', { name: /^创作记录/ }));
    fireEvent.click(within(workbench).getByRole('button', { name: /已归档/ }));
    fireEvent.click(within(workbench).getByRole('button', { name: '删除记录：已归档创作' }));
    const dialog = screen.getByRole('dialog', { name: '删除创作记录' });
    fireEvent.click(within(dialog).getByRole('button', { name: '删除记录' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.delete', { creationId: 'creation_1' }, '创作记录已删除。'));

    failure.resolve(null);
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('dialog', { name: '删除创作记录' })).toBeTruthy();
  });

  it('shows the archived empty state without crashing when switching the record filter', () => {
    const snapshot = uiSnapshot();
    addCreation(snapshot, { brief: uiBrief({ title: '当前创作' }), executionSessionId: 'exec-1' });
    render(<C.CreatePage snapshot={snapshot} runAction={vi.fn()} onOpenSession={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /^工作台/ }));
    const workbench = screen.getByRole('dialog', { name: '工作台' });
    fireEvent.click(within(workbench).getByRole('button', { name: /^创作记录/ }));
    fireEvent.click(within(workbench).getByRole('button', { name: /已归档/ }));
    expect(screen.getByText('没有已归档的创作。')).toBeTruthy();
  });
});

describe('client resilience · session opener lifecycle', () => {
  it('ignores a late model catalog reply after the main page unmounts', async () => {
    const catalog = deferred<any>();
    const runAction = vi.fn().mockReturnValue(catalog.promise);
    const snapshot = uiSnapshot();
    setUiMainConversation(snapshot, {
      sessionId: 'main-session', agentPreset: null, model: null, createdAt: UI_NOW, updatedAt: UI_NOW,
    });
    const view = render(<C.MainPage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '模型' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('model.catalog'));
    view.unmount();
    catalog.resolve({ snapshot: uiSnapshot(), result: { available: true, providers: [] } });
    await new Promise(resolve => setTimeout(resolve, 0));
  });

  it('keeps 开始对话 loading until opening the native session settles, preventing duplicate starts', async () => {
    const snapshot = uiSnapshot();
    const start = deferred<any>();
    const opened = deferred<void>();
    const runAction = vi.fn().mockReturnValueOnce(start.promise);
    const onOpenSession = vi.fn().mockReturnValue(opened.promise);
    render(<C.MainPage snapshot={snapshot} runAction={runAction} onOpenSession={onOpenSession} />);

    fireEvent.click(screen.getByRole('button', { name: /开始对话/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.start'));
    expect((screen.getByRole('button', { name: /正在进入/ }) as HTMLButtonElement).disabled).toBe(true);

    start.resolve({ snapshot, result: { sessionId: 'main-session-1' } });
    await waitFor(() => expect(onOpenSession).toHaveBeenCalledWith('main-session-1'));
    const loadingButton = screen.getByRole('button', { name: /正在进入/ }) as HTMLButtonElement;
    expect(loadingButton.disabled).toBe(true);
    fireEvent.click(loadingButton);
    expect(runAction).toHaveBeenCalledTimes(1);

    opened.resolve();
    await waitFor(() => expect((screen.getByRole('button', { name: /开始对话/ }) as HTMLButtonElement).disabled).toBe(false));
  });

});
