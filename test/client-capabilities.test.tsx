// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { uiSnapshot } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

function setup(snapshot = uiSnapshot(), runAction = vi.fn()) {
  render(<C.CapabilitiesPage snapshot={snapshot} runAction={runAction} />);
  return { snapshot, runAction };
}

function deferredAction() {
  let resolve!: (value: any) => void;
  const promise = new Promise<any>(r => { resolve = r; });
  return { promise, resolve };
}

const catalog = {
  available: true,
  default: { provider: 'test', model: 'deterministic' },
  failures: [],
  providers: [
    { id: 'test', name: '测试服务', models: [{ id: 'deterministic', name: '测试模型' }, { id: 'other', name: '另一模型' }] },
    { id: 'ark', name: '方舟', models: [{ id: 'deepseek', name: 'DeepSeek' }] },
  ],
};

describe('CapabilitiesPage', () => {
  it('shows the current text model and channel context cards', () => {
    setup();
    expect(screen.getByRole('heading', { name: '模型与渠道' })).toBeTruthy();
    expect(screen.getByText('测试模型 · test')).toBeTruthy();
    expect(screen.getByRole('button', { name: '更换模型' })).toBeTruthy();
    expect(screen.queryByText('当前')).toBeNull();
    expect(screen.queryByText('3 个渠道')).toBeNull();
    expect(screen.getByText('小红书图文')).toBeTruthy();
    expect(screen.getByText(/读者通常在刷信息流时快速判断/)).toBeTruthy();
    expect(screen.queryByText(/作为自然语言上下文/)).toBeNull();
    expect(screen.queryByText(/凭据由 DSH 提供/)).toBeNull();
    expect(screen.queryByText(/纯自然语言进入 Agent 上下文/)).toBeNull();
    expect(screen.getByRole('region', { name: '渠道' })).toBeTruthy();
  });

  it('opens the model catalog, loads provider/model choices and saves the selected text model', async () => {
    const snapshot = uiSnapshot();
    const request = deferredAction();
    const runAction = vi.fn().mockReturnValueOnce(request.promise);
    setup(snapshot, runAction);
    fireEvent.click(screen.getByRole('button', { name: '更换模型' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('model.catalog'));
    expect(screen.getByText('读取模型目录…')).toBeTruthy();
    expect((screen.getByRole('button', { name: '启用' }) as HTMLButtonElement).disabled).toBe(true);
    request.resolve({ snapshot, result: catalog });
    await waitFor(() => expect(screen.getByText('测试服务')).toBeTruthy());
    expect((screen.getByLabelText('模型服务') as HTMLSelectElement).value).toBe('test');
    expect((screen.getByLabelText('文本模型') as HTMLSelectElement).value).toBe('deterministic');
    fireEvent.change(screen.getByLabelText('模型服务'), { target: { value: 'ark' } });
    expect((screen.getByLabelText('文本模型') as HTMLSelectElement).value).toBe('deepseek');
    runAction.mockResolvedValueOnce({ snapshot, result: { textModel: { provider: 'ark', model: 'deepseek', label: 'DeepSeek' } } });
    fireEvent.click(screen.getByRole('button', { name: '启用' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(runAction).toHaveBeenCalledWith('model.text.save', { provider: 'ark', model: 'deepseek', label: 'DeepSeek' }, 'DSH 模型已启用。');
  });

  it('keeps the model modal open after a failed save and allows cancelling', async () => {
    const snapshot = uiSnapshot();
    const runAction = vi.fn().mockImplementation(async (action: string) => action === 'model.catalog' ? { snapshot, result: catalog } : null);
    setup(snapshot, runAction);
    fireEvent.click(screen.getByRole('button', { name: '更换模型' }));
    await waitFor(() => expect(screen.getByLabelText('模型服务')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '启用' }));
    await waitFor(() => expect(runAction).toHaveBeenLastCalledWith('model.text.save', { provider: 'test', model: 'deterministic', label: '测试模型' }, 'DSH 模型已启用。'));
    await waitFor(() => expect((screen.getByRole('button', { name: '启用' }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows catalog unavailable, empty catalog and no-runAction states with disabled save', async () => {
    const snapshot = uiSnapshot();
    const runAction = vi.fn().mockResolvedValueOnce({
      snapshot, result: { available: false, providers: [], default: null, failures: [{ name: '方舟', message: '未配置凭据' }] },
    });
    setup(snapshot, runAction);
    fireEvent.click(screen.getByRole('button', { name: '更换模型' }));
    await waitFor(() => expect(screen.getByText('DSH 模型服务不可用')).toBeTruthy());
    expect(screen.getByText('方舟：未配置凭据')).toBeTruthy();
    expect((screen.getByRole('button', { name: '启用' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '取消' }));

    cleanup();
    const emptyRun = vi.fn().mockResolvedValue({ snapshot, result: { available: true, providers: [], default: null, failures: [] } });
    setup(uiSnapshot(), emptyRun);
    fireEvent.click(screen.getByRole('button', { name: '更换模型' }));
    await waitFor(() => expect(screen.getByText('还没有可用模型')).toBeTruthy());
    expect(screen.getByText('在 DSH 设置中启用模型。')).toBeTruthy();
    expect((screen.getByRole('button', { name: '启用' }) as HTMLButtonElement).disabled).toBe(true);
    cleanup();

    const onClose = vi.fn();
    render(<C.TextModelModal current={null} onClose={onClose} runAction={undefined} />);
    await waitFor(() => expect(screen.getByText('DSH 模型服务不可用')).toBeTruthy());
    expect((screen.getByRole('button', { name: '启用' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('prefers the catalog default when there is no current model and falls back to the first available model', async () => {
    const snapshot = uiSnapshot();
    const runAction = vi.fn().mockResolvedValue({ snapshot, result: catalog });
    render(<C.TextModelModal current={{ provider: 'missing', model: 'missing', label: '旧模型' }} onClose={vi.fn()} runAction={runAction} />);
    await waitFor(() => expect(screen.getByLabelText('模型服务')).toBeTruthy());
    // Unknown current provider/model fall back to the catalog default.
    expect((screen.getByLabelText('模型服务') as HTMLSelectElement).value).toBe('test');
    expect((screen.getByLabelText('文本模型') as HTMLSelectElement).value).toBe('deterministic');

    cleanup();
    const noDefaultRun = vi.fn().mockResolvedValue({ snapshot, result: { ...catalog, default: null, providers: [{ id: 'only', name: '唯一服务', models: [{ id: 'm1', name: '模型一' }] }] } });
    render(<C.TextModelModal current={null} onClose={vi.fn()} runAction={noDefaultRun} />);
    await waitFor(() => expect(screen.getByLabelText('模型服务')).toBeTruthy());
    expect((screen.getByLabelText('模型服务') as HTMLSelectElement).value).toBe('only');
    expect((screen.getByLabelText('文本模型') as HTMLSelectElement).value).toBe('m1');
  });

  it('edits an existing channel and resets after failures and cancel', async () => {
    const snapshot = uiSnapshot();
    const request = deferredAction();
    const runAction = vi.fn().mockReturnValueOnce(request.promise).mockResolvedValueOnce(null);
    setup(snapshot, runAction);
    fireEvent.click(screen.getByRole('button', { name: '编辑渠道 小红书图文' }));
    expect(screen.getByText('编辑渠道 · 小红书图文')).toBeTruthy();
    expect((screen.getByLabelText('渠道名称') as HTMLInputElement).value).toBe('小红书图文');
    fireEvent.change(screen.getByLabelText('渠道名称'), { target: { value: '小红书图文长文' } });
    fireEvent.change(screen.getByLabelText('渠道规则上下文'), { target: { value: '新的渠道自然语言上下文。' } });
    expect(screen.getByRole('button', { name: '保存' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('channel.save', {
      id: 'xiaohongshu', name: '小红书图文长文', platform: '小红书', format: '图文笔记', context: '新的渠道自然语言上下文。',
    }, '渠道规则上下文已更新。'));
    expect(screen.getByRole('button', { name: '正在保存…' }).hasAttribute('disabled')).toBe(true);
    request.resolve({ snapshot, result: { channelId: 'xiaohongshu' } });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: '编辑渠道 小红书图文' }));
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(2));
    await waitFor(() => expect((screen.getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    fireEvent.click(screen.getByRole('button', { name: '编辑渠道 X thread' }));
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(runAction).toHaveBeenCalledTimes(2);
  });

  it('creates a channel only after all fields are filled', async () => {
    const snapshot = uiSnapshot();
    const runAction = vi.fn().mockResolvedValueOnce({ snapshot, result: { channelId: 'new-channel' } });
    setup(snapshot, runAction);
    fireEvent.click(screen.getByRole('button', { name: '新建渠道' }));
    const submit = screen.getByRole('button', { name: '创建' }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('渠道名称'), { target: { value: '公众号长文' } });
    fireEvent.change(screen.getByLabelText('渠道平台'), { target: { value: '微信公众号' } });
    fireEvent.change(screen.getByLabelText('产物形态'), { target: { value: '长文' } });
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('渠道规则上下文'), { target: { value: '读者会认真读论证。' } });
    expect(submit.disabled).toBe(false);
    fireEvent.click(submit);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('channel.save', { name: '公众号长文', platform: '微信公众号', format: '长文', context: '读者会认真读论证。' }, '渠道已创建。'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('deletes channels directly, protects the last channel and disables controls without runAction', async () => {
    const snapshot = uiSnapshot();
    const runAction = vi.fn().mockResolvedValue({ snapshot, result: {} });
    setup(snapshot, runAction);
    fireEvent.click(screen.getByRole('button', { name: '删除渠道 X thread' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('channel.delete', { channelId: 'x' }, '渠道已删除。'));

    cleanup();
    const single = uiSnapshot();
    single.channels = [single.channels[0]];
    single.channels[0].updatedAt = '';
    setup(single, vi.fn());
    expect(screen.queryByText('1 个渠道')).toBeNull();
    const remove = screen.getByRole('button', { name: '删除渠道 小红书图文' }) as HTMLButtonElement;
    expect(remove.disabled).toBe(true);
    expect(remove.getAttribute('title')).toBe('至少保留一个渠道');
    expect(screen.queryByText('r1')).toBeNull();

    cleanup();
    render(<C.CapabilitiesPage snapshot={uiSnapshot()} runAction={undefined} />);
    expect((screen.getByRole('button', { name: '更换模型' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '新建渠道' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '编辑渠道 小红书图文' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '删除渠道 小红书图文' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
