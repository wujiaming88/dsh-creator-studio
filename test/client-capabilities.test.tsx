// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { uiSnapshot } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

function setupPlatforms(snapshot = uiSnapshot(), runAction = vi.fn()) {
  render(<C.PlatformsPage snapshot={snapshot} runAction={runAction} />);
  return { snapshot, runAction };
}

function deferredAction() {
  let resolve!: (value: any) => void;
  const promise = new Promise<any>(r => { resolve = r; });
  return { promise, resolve };
}

describe('PlatformsPage', () => {
  it('moves platform cards to the dedicated platform tab', () => {
    setupPlatforms();
    expect(screen.getByRole('heading', { name: '平台' })).toBeTruthy();
    expect(screen.queryByText('测试模型 · test')).toBeNull();
    expect(screen.getByText('小红书图文')).toBeTruthy();
    expect(screen.getByText(/读者通常在刷信息流时快速判断/)).toBeTruthy();
    expect(screen.queryByText('3 个平台')).toBeNull();
    expect(screen.queryByText(/作为自然语言上下文/)).toBeNull();
    expect(screen.queryByText(/凭据由 DSH 提供/)).toBeNull();
    expect(screen.queryByText(/纯自然语言进入 Agent 上下文/)).toBeNull();
    expect(screen.getByRole('region', { name: '平台列表' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '新建平台' })).toBeTruthy();
  });

  it('edits an existing channel and resets after failures and cancel', async () => {
    const snapshot = uiSnapshot();
    const request = deferredAction();
    const runAction = vi.fn().mockReturnValueOnce(request.promise).mockResolvedValueOnce(null);
    setupPlatforms(snapshot, runAction);
    fireEvent.click(screen.getByRole('button', { name: '编辑平台 小红书图文' }));
    expect(screen.getByText('编辑平台 · 小红书图文')).toBeTruthy();
    expect((screen.getByLabelText('平台名称') as HTMLInputElement).value).toBe('小红书图文');
    fireEvent.change(screen.getByLabelText('平台名称'), { target: { value: '小红书图文长文' } });
    fireEvent.change(screen.getByLabelText('平台规则上下文'), { target: { value: '新的平台自然语言上下文。' } });
    expect(screen.getByRole('button', { name: '保存' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('channel.save', {
      id: 'xiaohongshu', name: '小红书图文长文', platform: '小红书', format: '图文笔记', context: '新的平台自然语言上下文。',
    }, '平台规则上下文已更新。'));
    expect(screen.getByRole('button', { name: '正在保存…' }).hasAttribute('disabled')).toBe(true);
    request.resolve({ snapshot, result: { channelId: 'xiaohongshu' } });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: '编辑平台 小红书图文' }));
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(2));
    await waitFor(() => expect((screen.getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    fireEvent.click(screen.getByRole('button', { name: '编辑平台 X thread' }));
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(runAction).toHaveBeenCalledTimes(2);
  });

  it('creates a channel only after all fields are filled', async () => {
    const snapshot = uiSnapshot();
    const runAction = vi.fn().mockResolvedValueOnce({ snapshot, result: { channelId: 'new-channel' } });
    setupPlatforms(snapshot, runAction);
    fireEvent.click(screen.getByRole('button', { name: '新建平台' }));
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!);
    expect(runAction).not.toHaveBeenCalled();
    const submit = screen.getByRole('button', { name: '创建' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('平台名称'), { target: { value: '公众号长文' } });
    fireEvent.change(screen.getByLabelText('所属平台'), { target: { value: '微信公众号' } });
    fireEvent.change(screen.getByLabelText('产物形态'), { target: { value: '长文' } });
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('平台规则上下文'), { target: { value: '读者会认真读论证。' } });
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('channel.save', { name: '公众号长文', platform: '微信公众号', format: '长文', context: '读者会认真读论证。' }, '平台已创建。'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('deletes channels directly, protects the last channel and disables controls without runAction', async () => {
    const snapshot = uiSnapshot();
    const runAction = vi.fn().mockResolvedValue({ snapshot, result: {} });
    setupPlatforms(snapshot, runAction);
    fireEvent.click(screen.getByRole('button', { name: '删除平台 X thread' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('channel.delete', { channelId: 'x' }, '平台已删除。'));

    cleanup();
    const single = uiSnapshot();
    single.channels = [single.channels[0]];
    single.channels[0].updatedAt = '';
    setupPlatforms(single, vi.fn());
    expect(screen.queryByText('1 个平台')).toBeNull();
    const remove = screen.getByRole('button', { name: '删除平台 小红书图文' }) as HTMLButtonElement;
    expect(remove.disabled).toBe(true);
    expect(remove.getAttribute('title')).toBe('至少保留一个平台');
    expect(screen.queryByText('r1')).toBeNull();

    cleanup();
    render(<C.PlatformsPage snapshot={uiSnapshot()} runAction={undefined} />);
    expect((screen.getByRole('button', { name: '新建平台' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '编辑平台 小红书图文' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '删除平台 小红书图文' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
