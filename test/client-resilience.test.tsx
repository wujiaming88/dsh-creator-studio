// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { assertStudioSnapshot, createClientPlugin } from '../src/client/factory';
import { uiSnapshot } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

describe('client resilience · snapshot boundary', () => {
  it('rejects malformed snapshot roots and container shapes before rendering', () => {
    expect(() => assertStudioSnapshot(null)).toThrow('工作区返回的数据为空，请重新加载。');
    expect(() => assertStudioSnapshot([])).toThrow('工作区返回的数据为空，请重新加载。');
    expect(() => assertStudioSnapshot('bad')).toThrow('工作区返回的数据为空，请重新加载。');
    const base = uiSnapshot();
    for (const key of ['roles', 'skills', 'creations', 'conversations', 'pendingAttachments']) {
      const broken: any = structuredClone(base);
      delete broken[key];
      expect(() => assertStudioSnapshot(broken)).toThrow('工作区数据格式不完整');
    }
    const missingActive = structuredClone(base) as any;
    delete missingActive.activeConversationId;
    expect(() => assertStudioSnapshot(missingActive)).toThrow('工作区数据格式不完整');
    expect(() => assertStudioSnapshot({ ...structuredClone(base), activeConversationId: [] })).toThrow('工作区数据格式不完整');
    expect(assertStudioSnapshot(base)).toBe(base);
  });

  it('turns an incomplete snapshot into a retryable error screen and recovers', async () => {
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

  it('shows a failed initial load and retries it from the error screen', async () => {
    const api = {
      snapshot: vi.fn().mockRejectedValueOnce(new Error('首次读取失败')).mockResolvedValueOnce(uiSnapshot()),
      action: vi.fn(),
    };
    render(<ui.App __api={api} />);
    expect(await screen.findByText('首次读取失败')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /重新加载/ }));
    expect(await screen.findByRole('heading', { name: '创作' })).toBeTruthy();
    expect(api.snapshot).toHaveBeenCalledTimes(2);
  });

  it('ignores a late snapshot or load error after unmount', async () => {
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

describe('client resilience · busy modal locks', () => {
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

describe('client resilience · shell actions', () => {
  it('refreshes the workspace from the shell button and surfaces refresh failures', async () => {
    const api = { snapshot: vi.fn().mockResolvedValue(uiSnapshot()), action: vi.fn() };
    render(<ui.App __api={api} />);
    expect(await screen.findByRole('heading', { name: '创作' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '刷新工作区' }));
    expect(await screen.findByText('已刷新本地工作区。')).toBeTruthy();
    api.snapshot.mockRejectedValueOnce(new Error('刷新读取失败'));
    fireEvent.click(screen.getByRole('button', { name: '刷新工作区' }));
    expect(await screen.findByText('刷新读取失败')).toBeTruthy();
  });

  it('turns an invalid action response into an error toast instead of updating the snapshot', async () => {
    const api = { snapshot: vi.fn().mockResolvedValue(uiSnapshot()), action: vi.fn().mockResolvedValue({}) };
    render(<ui.App __api={api} />);
    expect(await screen.findByRole('heading', { name: '创作' })).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '新对话' })[0]);
    expect(await screen.findByText('本地工作台返回了无法识别的结果，请刷新工作区后重试。')).toBeTruthy();
    expect(api.action).toHaveBeenCalledWith('conversation.create', {});
  });

  it('shows the shell fallback when shell-level derivation throws and lets the user reload', async () => {
    const snapshot = uiSnapshot();
    (snapshot.skills[0] as any).draftFiles = undefined;
    const api = { snapshot: vi.fn().mockResolvedValue(snapshot), action: vi.fn() };
    const reload = vi.fn();
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ui.App __api={api} __reload={reload} />);
    expect(await screen.findByText('雕龙阁页面暂时无法显示')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '重新加载页面' }));
    expect(reload).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});
