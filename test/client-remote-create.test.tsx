// @vitest-environment jsdom
import React from 'react';
import { webcrypto, createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createCore } from '../src/client/core';
import { createCreatePages } from '../src/client/pages-create';
import { createRemoteCreatePage } from '../src/client/remote/create-page';
import { RemoteSessionStore, remoteOperationMemoryKey } from '../src/client/remote/session-store';
import { remoteBriefDigest } from '../src/client/remote/brief-digest';
import { RemoteApiError, type RemoteApi } from '../src/client/remote/api';
import type { RemoteRuntimeSnapshot } from '../src/shared/remote';
import { addCreation, setUiConversation, uiBrief, uiConversation, uiSnapshot } from './client-support';

const core = createCore(React);
const { CreateWorkspace } = createCreatePages(React, core);
const { RemoteCreatePage } = createRemoteCreatePage(React, core, CreateWorkspace);

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); vi.unstubAllGlobals(); });

function fixture() {
  const data = uiSnapshot();
  setUiConversation(data, { id: 'same-id', sessionId: '' });
  const snapshot: RemoteRuntimeSnapshot = {
    data,
    revisions: { 'conversation:same-id': 1 },
    terminations: {},
    deployments: {},
    deploymentId: 'remote-deployment',
  };
  const view: any = {
    host: { id: 'h', name: '合成远端', mode: 'managed', sshAlias: 'test-host' },
    phase: 'ready',
    runtime: snapshot,
  };
  let event: any;
  let follow: any;
  const stop = vi.fn();
  const api: RemoteApi = {
    status: vi.fn(async () => view),
    hosts: vi.fn(async () => ({ activeId: 'h', hosts: [{ host: view.host, active: true }] })),
    sshConfig: vi.fn(async () => ({ hosts: [] })),
    activateHost: vi.fn(async () => view),
    removeHost: vi.fn(async () => view),
    saveHost: vi.fn(async () => view),
    connect: vi.fn(async () => view),
    disconnect: vi.fn(async () => ({ ...view, phase: 'disconnected' })),
    prepare: vi.fn(async () => ({})),
    start: vi.fn(async () => ({})),
    upgrade: vi.fn(async () => ({})),
    deploy: vi.fn(async () => ({})),
    deploySources: vi.fn(async () => [{ id: 'source-id', name: '合成模板', revision: 2 }]),
    snapshot: vi.fn(async () => structuredClone(snapshot)),
    action: vi.fn(async (command: any) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'committed' as const },
      snapshot: structuredClone(snapshot),
    })),
    operation: vi.fn(async (id: string) => ({ operationId: id, action: 'conversation.chat', status: 'committed' as const })),
    sessionState: vi.fn(async () => ({ running: false })),
    readSession: vi.fn(async () => ({ records: [], hasMore: false })),
    updateQueue: vi.fn(async () => ({ accepted: true as const })),
    follow: vi.fn((_id: string, frame: any) => { follow = frame; return stop; }),
    events: vi.fn((receive: any) => { event = receive; return stop; }),
    answer: vi.fn(async () => ({})),
    uploadAttachment: vi.fn(async () => ({ uploadId: 'upload-' + 'a'.repeat(36), bytes: 3 })),
    artifactUrl: vi.fn((id: string, path: string, revision?: string, download?: boolean) => '/creator-studio/api/remote/artifact?' + new URLSearchParams({ creationId: id, path, revision: revision || '', download: download ? '1' : '0' })),
    artifactText: vi.fn(async () => '# 远端交付'),
    modelSources: vi.fn(async () => []),
    modelConfig: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    syncModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    setDefaultModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
  };
  const store = new RemoteSessionStore(api);
  const notify = vi.fn();
  const onManage = vi.fn();
  const onConnect = vi.fn(async () => view);
  return { api, snapshot, view, store, stop, notify, onManage, onConnect, emit: (value: any) => act(() => event(value)), frame: (value: any) => act(() => follow(value)) };
}

function pageProps(f: ReturnType<typeof fixture>, overrides: Record<string, any> = {}) {
  return {
    api: f.api,
    view: f.view,
    store: f.store,
    onResetStore: () => new RemoteSessionStore(f.api),
    locationPicker: <span>工作位置</span>,
    onManage: f.onManage,
    onConnect: f.onConnect,
    notify: f.notify,
    active: true,
    ...overrides,
  };
}

async function page(f = fixture(), overrides: Record<string, any> = {}) {
  vi.stubGlobal('crypto', webcrypto);
  const props = pageProps(f, overrides);
  const rendered = render(<RemoteCreatePage {...props} />);
  await screen.findByLabelText('给 Bot 发消息');
  await act(async () => {});
  return { ...f, rendered, props };
}

describe('remote creation reuses the shared workspace', () => {
  it('uses shared composer and sends explicit CAS without clearing unknown text', async () => {
    const f = await page();
    expect(screen.getByLabelText('给 Bot 发消息')).toBeTruthy();
    expect(screen.getByRole('button', { name: '对话列表' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '远端消息' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalled());
    expect((f.api.action as any).mock.calls[0][0]).toMatchObject({
      action: 'conversation.chat',
      conversationId: 'same-id',
      expectedRevision: 1,
      payload: { text: '远端消息', botId: 'role-llm-research' },
    });
    await waitFor(() => expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe(''));
  });

  it('streams remote attachment bytes before submitting attachment.add with uploadId', async () => {
    const f = await page();
    const file = new File(['abc'], '远端资料.txt', { type: 'text/plain' });
    fireEvent.change(screen.getByLabelText('上传图片或文件'), { target: { files: [file] } });
    await waitFor(() => expect(f.api.uploadAttachment).toHaveBeenCalledWith(file, { name: '远端资料.txt', mediaType: 'text/plain' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalled());
    const command = (f.api.action as any).mock.calls.at(-1)[0];
    expect(command).toMatchObject({
      action: 'attachment.add',
      conversationId: 'same-id',
      payload: { name: '远端资料.txt', mediaType: 'text/plain', uploadId: 'upload-' + 'a'.repeat(36) },
    });
    expect(command.payload).not.toHaveProperty('data');
  });

  it('keeps per-conversation remote drafts through the shared conversation drawer', async () => {
    const f = fixture();
    f.snapshot.data.conversations.push(uiConversation({ id: 'other', title: '其他对话', sessionId: '' }));
    await page(f);
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '第一段草稿' } });
    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    fireEvent.click(await screen.findByRole('button', { name: /^其他对话/ }));
    await waitFor(() => expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe(''));
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '第二段草稿' } });
    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    fireEvent.click(await screen.findByRole('button', { name: /^之前的创作对话/ }));
    await waitFor(() => expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe('第一段草稿'));
  });

  it('keeps remote drafts isolated from another feature store with the same conversation ID', async () => {
    const f = fixture();
    const other = new RemoteSessionStore(f.api);
    await page(f);
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '远端草稿' } });
    expect(f.store.draft('same-id').text).toBe('远端草稿');
    expect(other.draft('same-id').text).toBe('');
    other.edit('same-id', '本地草稿');
    expect(f.store.draft('same-id').text).toBe('远端草稿');
    expect(other.draft('same-id').text).toBe('本地草稿');
  });

  it('locks unknown input and exposes the original operation recovery', async () => {
    const f = fixture();
    (f.api.action as any).mockRejectedValueOnce(new Error('迟到结果未知'));
    await page(f);
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '保留正文' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await screen.findByRole('button', { name: '查询原操作' });
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe('保留正文');
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(true);
    expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '查询原操作' }));
    await waitFor(() => expect(f.api.operation).toHaveBeenCalledTimes(1));
    expect(f.api.action).toHaveBeenCalledTimes(1);
  });

  it('keeps chat and target locked while stop and queue clearing use independent termination slots', async () => {
    const f = fixture();
    (f.api.action as any).mockRejectedValueOnce(new Error('首发结果未知'));
    await page(f);
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '不要重发' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await screen.findByRole('button', { name: '查询原操作' });
    const original = structuredClone(f.store.draft('same-id').operation);
    expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /^本次会话模型：/ }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '停止当前轮次' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({ action: 'session.cancel', conversationId: 'same-id' })));
    fireEvent.click(screen.getByRole('button', { name: '清空待发送队列' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: '清空远端待发送队列？' })).getByRole('button', { name: '确认' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({ action: 'session.queue.clear', conversationId: 'same-id' })));
    expect(f.store.draft('same-id').operation).toEqual(original);
    expect(f.store.draft('same-id').text).toBe('不要重发');
    expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(true);
    const calls = (f.api.action as any).mock.calls.map((call: any) => call[0]);
    expect(calls.filter((command: any) => command.action === 'conversation.chat')).toHaveLength(1);
    expect(new Set(calls.map((command: any) => command.operationId)).size).toBe(3);
  });

  it('does not fabricate a creation or resubmit chat when the abandonment target remains unconfirmed', async () => {
    const f = fixture();
    (f.api.action as any).mockRejectedValueOnce(new Error('首发结果未知'));
    await page(f);
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '原正文' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await screen.findByRole('button', { name: '查询原操作' });
    fireEvent.click(screen.getByRole('button', { name: '放弃本次创作' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: '放弃本次远端创作？' })).getByRole('button', { name: '确认' }));
    await screen.findAllByText(/远端尚未确认本次创作/);
    expect(f.api.action).toHaveBeenCalledTimes(1);
    expect(f.store.draft('same-id').text).toBe('原正文');
    expect(f.store.locked('same-id')).toBe(true);
    expect(f.store.draft(remoteOperationMemoryKey('creation.abandon', 'same-id')).busy).toBe(false);
  });

  it('creates a real explicit remote conversation through the shared new-conversation control', async () => {
    const f = fixture();
    (f.api.action as any).mockImplementation(async (command: any) => {
      if (command.action === 'conversation.create') {
        f.snapshot.data.conversations.push(uiConversation({ id: command.conversationId, title: '新建远端', sessionId: '' }));
        f.snapshot.data.activeConversationId = command.conversationId;
        return { receipt: { operationId: command.operationId, action: command.action, status: 'committed', result: { id: command.conversationId } }, snapshot: structuredClone(f.snapshot) };
      }
      return { receipt: { operationId: command.operationId, action: command.action, status: 'committed' }, snapshot: structuredClone(f.snapshot) };
    });
    await page(f);
    fireEvent.click(screen.getByRole('button', { name: '新对话' }));
    await screen.findByRole('heading', { name: '新建远端' });
    const command = (f.api.action as any).mock.calls[0][0];
    expect(command.action).toBe('conversation.create');
    expect(command.conversationId).toBe(command.payload.conversationId);
  });

  it('does not switch to a new conversation ID when the create receipt is unknown', async () => {
    const f = fixture();
    (f.api.action as any).mockRejectedValueOnce(new Error('建会话回执未知'));
    await page(f);
    fireEvent.click(screen.getByRole('button', { name: '新对话' }));
    const query = await screen.findByRole('button', { name: /查询原操作：/ });
    expect(screen.getByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
    const firstCommand = (f.api.action as any).mock.calls[0][0];
    expect(firstCommand.action).toBe('conversation.create');
    expect(firstCommand.conversationId).toBe(firstCommand.payload.conversationId);
    fireEvent.click(await screen.findByRole('button', { name: '新对话' }));
    await screen.findByText(/上次建会话操作尚待核对/);
    expect(f.api.action).toHaveBeenCalledTimes(1);
    fireEvent.click(query);
    await waitFor(() => expect(f.api.operation).toHaveBeenCalledWith(firstCommand.operationId));
    expect(f.api.action).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
  });

  it('renames, archives, restores and confirms business-only deletion through the shared drawer', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    (f.api.action as any).mockImplementation(async (command: any) => {
      if (command.action === 'conversation.rename') f.snapshot.data.conversations[0].title = command.payload.title;
      if (command.action === 'conversation.archive') f.snapshot.data.conversations[0].archivedAt = 'now';
      if (command.action === 'conversation.restore') delete f.snapshot.data.conversations[0].archivedAt;
      if (command.action === 'conversation.delete') {
        f.snapshot.data.conversations = [];
        f.snapshot.data.creations = [];
      }
      return { receipt: { operationId: command.operationId, action: command.action, status: 'committed' }, snapshot: structuredClone(f.snapshot) };
    });
    await page(f);
    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    const drawer = await screen.findByRole('dialog', { name: '对话' });
    fireEvent.click(within(drawer).getByRole('button', { name: /^重命名对话：/ }));
    fireEvent.change(within(drawer).getByLabelText('对话标题'), { target: { value: '新名称' } });
    fireEvent.click(within(drawer).getByRole('button', { name: '保存' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.rename', conversationId: 'same-id', expectedRevision: 1, payload: { title: '新名称' },
    })));
    await waitFor(() => expect(within(drawer).getByText('新名称')).toBeTruthy());

    fireEvent.click(within(drawer).getByRole('button', { name: /^归档对话：/ }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.archive', conversationId: 'same-id', expectedRevision: 1, payload: {},
    })));
    fireEvent.click(within(drawer).getByRole('button', { name: /^已归档/ }));
    fireEvent.click(await within(drawer).findByRole('button', { name: /^恢复对话：/ }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.restore', conversationId: 'same-id', payload: {},
    })));

    fireEvent.click(within(drawer).getByRole('button', { name: /^进行中/ }));
    fireEvent.click(await within(drawer).findByRole('button', { name: /^归档对话：/ }));
    await waitFor(() => expect((f.api.action as any).mock.calls.filter((call: any) => call[0].action === 'conversation.archive')).toHaveLength(2));
    fireEvent.click(within(drawer).getByRole('button', { name: /^已归档/ }));
    fireEvent.click(await within(drawer).findByRole('button', { name: /^删除对话：/ }));
    let confirm = await screen.findByRole('dialog', { name: '删除这段对话？' });
    expect(within(confirm).getByText(/DSH 原生会话和附件不会被删除/)).toBeTruthy();
    (f.api.action as any).mockImplementationOnce(async (command: any) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'rejected', error: { code: 'INVALID_STATE', message: '删除被拒绝' } },
      snapshot: structuredClone(f.snapshot),
    }));
    fireEvent.click(within(confirm).getByRole('button', { name: '删除对话' }));
    await screen.findAllByText(/删除被拒绝/);
    expect(screen.getByRole('dialog', { name: '删除这段对话？' })).toBeTruthy();
    fireEvent.click(within(confirm).getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog', { name: '删除这段对话？' })).toBeNull();
    await waitFor(() => expect((within(drawer).getByRole('button', { name: /^删除对话：/ }) as HTMLButtonElement).disabled).toBe(false));

    fireEvent.click(within(drawer).getByRole('button', { name: /^删除对话：/ }));
    confirm = await screen.findByRole('dialog', { name: '删除这段对话？' });
    fireEvent.click(within(confirm).getByRole('button', { name: '删除对话' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.delete', conversationId: 'same-id', expectedRevision: 1, payload: {},
    })));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '删除这段对话？' })).toBeNull());
    expect(f.snapshot.data.conversations).toEqual([]);
  });

  it('loads the remote model catalog and saves model selection with conversation CAS', async () => {
    const f = fixture();
    (f.api.action as any).mockImplementation(async (command: any) => {
      if (command.action === 'model.catalog') {
        return {
          receipt: {
            operationId: command.operationId,
            action: command.action,
            status: 'committed',
            result: {
              available: true,
              providers: [{
                id: 'remote-provider',
                name: '远端模型服务',
                models: [{ id: 'm', name: '远端专属模型', reasoning: { efforts: [{ id: 'high', name: '高推理' }] } }],
              }],
            },
          },
          snapshot: structuredClone(f.snapshot),
        };
      }
      if (command.action === 'conversation.model.set') {
        const model = command.payload.model;
        if (model) f.snapshot.data.conversations[0].modelOverride = { mode: 'custom', model };
      }
      return { receipt: { operationId: command.operationId, action: command.action, status: 'committed' }, snapshot: structuredClone(f.snapshot) };
    });
    await page(f);
    fireEvent.click(screen.getByRole('button', { name: /^本次会话模型：/ }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /^模型/ }));
    fireEvent.click(await screen.findByRole('menuitemradio', { name: '远端专属模型' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.model.set',
      conversationId: 'same-id',
      expectedRevision: 1,
      payload: { model: { provider: 'remote-provider', model: 'm', label: '远端专属模型' } },
    })));
    expect((f.api.action as any).mock.calls.some((call: any) =>
      call[0].action === 'model.catalog' && call[0].conversationId === 'same-id' && call[0].expectedRevision === 1,
    )).toBe(true);
    await waitFor(() => expect(screen.getByRole('button', { name: /^本次会话模型：远端专属模型/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /^本次会话模型：远端专属模型/ }));
    fireEvent.click(await screen.findByRole('button', { name: '使用 Bot 默认' }));
    await waitFor(() => expect((f.api.action as any).mock.calls.some((call: any) =>
      call[0].action === 'conversation.model.set' && Object.keys(call[0].payload).length === 0,
    )).toBe(true));
  });

  it('saves the remote preset with conversation CAS', async () => {
    const f = fixture();
    (f.api.action as any).mockImplementation(async (command: any) => {
      if (command.action === 'conversation.preset.set') {
        f.snapshot.data.conversations[0].agentPreset = command.payload.agentPreset ?? null;
      }
      return { receipt: { operationId: command.operationId, action: command.action, status: 'committed' }, snapshot: structuredClone(f.snapshot) };
    });
    await page(f);
    const select = screen.getByLabelText('远端会话 preset') as HTMLSelectElement;
    expect(select.value).toBe('');
    fireEvent.change(select, { target: { value: 'researcher' } });
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.preset.set',
      conversationId: 'same-id',
      expectedRevision: 1,
      payload: { agentPreset: 'researcher' },
    })));
    await waitFor(() => expect((screen.getByLabelText('远端会话 preset') as HTMLSelectElement).value).toBe('researcher'));
    fireEvent.change(screen.getByLabelText('远端会话 preset'), { target: { value: '' } });
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.preset.set',
      payload: { agentPreset: null },
    })));
  });

  it('selects the session runtime and edits ACP model and reasoning effort through conversation.runtime.set', async () => {
    const f = fixture();
    f.snapshot.data.runtimeCatalog = {
      defaultRuntimeId: 'dsh',
      runtimes: [
        { id: 'dsh', name: 'DSH', available: true, prepared: true },
        { id: 'codex', name: 'Codex', available: true, prepared: true, models: [{ id: 'm1', name: 'GPT-5' }, { id: 'm2', name: 'GPT-5 Mini' }], efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], modes: [{ id: 'workspace-write' }], defaultModelId: 'm1', defaultEffort: 'low', defaultMode: 'workspace-write' },
        { id: 'claude-code', name: 'Claude Code', available: false, prepared: false, message: '尚未准备 Claude Code 运行时。' },
      ],
    };
    (f.api.action as any).mockImplementation(async (command: any) => {
      if (command.action === 'conversation.runtime.set') {
        const conversation = f.snapshot.data.conversations[0];
        conversation.runtime = command.payload.runtime;
        if (command.payload.runtime === 'dsh') delete conversation.runtimeConfig;
        else conversation.runtimeConfig = { ...(conversation.runtimeConfig || {}), ...(command.payload.model ? { model: command.payload.model } : {}), ...(command.payload.reasoningEffort ? { reasoningEffort: command.payload.reasoningEffort } : {}), ...(command.payload.mode ? { mode: command.payload.mode } : {}) };
      }
      return { receipt: { operationId: command.operationId, action: command.action, status: 'committed' }, snapshot: structuredClone(f.snapshot) };
    });
    await page(f);
    const select = screen.getByLabelText('远端会话执行运行时') as HTMLSelectElement;
    expect(select.value).toBe('dsh');
    const unavailable = within(select).getByRole('option', { name: 'Claude Code · 未准备' }) as HTMLOptionElement;
    expect(unavailable.disabled).toBe(true);
    expect(screen.getByLabelText('远端会话 preset')).toBeTruthy();
    fireEvent.change(select, { target: { value: 'codex' } });
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.runtime.set', conversationId: 'same-id', expectedRevision: 1, payload: { runtime: 'codex' },
    })));
    await waitFor(() => expect((screen.getByLabelText('远端会话执行运行时') as HTMLSelectElement).value).toBe('codex'));
    expect(screen.queryByLabelText('远端会话 preset')).toBeNull();
    expect(await screen.findByRole('button', { name: /^本次会话模型：GPT-5 · Low/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^本次会话模型：GPT-5 · Low/ }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /^模型/ }));
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'GPT-5 Mini' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.runtime.set', payload: { runtime: 'codex', model: 'm2', reasoningEffort: 'low', mode: 'workspace-write' },
    })));
    await waitFor(() => expect(screen.getByRole('button', { name: /^本次会话模型：GPT-5 Mini · Low/ })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: /^本次会话模型：GPT-5 Mini · Low/ }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /^推理等级/ }));
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'High' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'conversation.runtime.set', payload: expect.objectContaining({ runtime: 'codex', model: 'm2', reasoningEffort: 'high', mode: 'workspace-write' }),
    })));
  });
  it('shows an unavailable ACP runtime without inventing models and locks runtime controls after start', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].runtime = 'claude-code';
    f.snapshot.data.conversations[0].runtimeConfig = { model: 'opus', reasoningEffort: 'high', mode: 'acceptEdits' };
    f.snapshot.data.runtimeCatalog = {
      defaultRuntimeId: 'dsh',
      runtimes: [
        { id: 'dsh', name: 'DSH', available: true, prepared: true },
        { id: 'claude-code', name: 'Claude Code', available: false, prepared: false, message: '尚未准备 Claude Code 运行时。' },
      ],
    };
    await page(f);
    expect((screen.getByLabelText('远端会话执行运行时') as HTMLSelectElement).value).toBe('claude-code');
    const unavailable = screen.getByRole('button', { name: '运行时不可用' }) as HTMLButtonElement;
    expect(unavailable.disabled).toBe(true);
    expect(unavailable.title).toBe('尚未准备 Claude Code 运行时。');
    cleanup();
    const locked = fixture();
    locked.snapshot.data.conversations[0].sessionId = 'started-session';
    locked.snapshot.data.conversations[0].runtime = 'codex';
    locked.snapshot.data.conversations[0].runtimeConfig = { model: 'm1', reasoningEffort: 'low', mode: 'workspace-write' };
    locked.snapshot.data.runtimeCatalog = {
      defaultRuntimeId: 'dsh',
      runtimes: [
        { id: 'dsh', name: 'DSH', available: true, prepared: true },
        { id: 'codex', name: 'Codex', available: true, prepared: true, models: [{ id: 'm1', name: 'GPT-5' }], efforts: [{ id: 'low', name: 'Low' }], modes: [{ id: 'workspace-write' }], defaultModelId: 'm1', defaultEffort: 'low', defaultMode: 'workspace-write' },
      ],
    };
    await page(locked);
    expect((screen.getByLabelText('远端会话执行运行时') as HTMLSelectElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /^本次会话模型：GPT-5 · Low/ }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('shows brief review and sends exact brief digest and creation revision', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    const creation = addCreation(f.snapshot.data, { brief: uiBrief() });
    f.snapshot.revisions['creation:' + creation.id] = 7;
    const digest = await remoteBriefDigest(uiBrief());
    await page(f);
    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    fireEvent.click(await screen.findByRole('button', { name: '审阅并开始' }));
    const dialog = await screen.findByRole('dialog', { name: '审阅任务书' });
    fireEvent.click(within(dialog).getByRole('button', { name: '开始创作' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalled());
    expect((f.api.action as any).mock.calls[0][0]).toMatchObject({
      action: 'creation.execute',
      conversationId: 'same-id',
      creationId: creation.id,
      expectedRevision: 7,
      expectedBriefDigest: digest,
    });
  });

  it('confirms stop, queue clearing and abandonment separately without claiming completion', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    const creation = addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    f.snapshot.revisions['creation:' + creation.id] = 7;
    (f.api.action as any).mockImplementation(async (command: any) => {
      if (command.action === 'creation.abandon') {
        f.snapshot.terminations[creation.id] = { epoch: 2, requestedAt: 'now', abandonedAt: 'now' };
      }
      return { receipt: { operationId: command.operationId, action: command.action, status: 'committed' }, snapshot: structuredClone(f.snapshot) };
    });
    (f.api.sessionState as any).mockResolvedValue({ running: true, queue: [{ id: 'queued-1' }] });
    await page(f);
    fireEvent.click(screen.getByRole('button', { name: '停止当前轮次' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'session.cancel', conversationId: 'same-id', expectedRevision: 1, payload: {},
    })));
    const afterStop = (f.api.action as any).mock.calls.length;

    fireEvent.click(screen.getByRole('button', { name: '清空待发送队列（1 条）' }));
    const queueDialog = await screen.findByRole('dialog', { name: '清空远端待发送队列？' });
    expect(within(queueDialog).getByText('仅移除尚未处理的输入，不停止当前轮次或第三方后台任务。')).toBeTruthy();
    fireEvent.click(within(queueDialog).getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog', { name: '清空远端待发送队列？' })).toBeNull();
    expect((f.api.action as any).mock.calls.length).toBe(afterStop);
    fireEvent.click(screen.getByRole('button', { name: '清空待发送队列（1 条）' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: '清空远端待发送队列？' })).getByRole('button', { name: '确认' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'session.queue.clear', conversationId: 'same-id', payload: {},
    })));

    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    const taskDialog = await screen.findByRole('dialog', { name: '任务与交付' });
    const abandonButton = within(taskDialog).getByRole('button', { name: '放弃本次创作' });
    expect(abandonButton.closest('.cs-drawerFoot')).toBeTruthy();
    expect(abandonButton.closest('.cs-drawerBody')).toBeNull();
    fireEvent.click(abandonButton);
    const abandonDialog = await screen.findByRole('dialog', { name: '放弃本次远端创作？' });
    expect(within(abandonDialog).getByText(/仅在远端确证结算后才显示已放弃并允许归档/)).toBeTruthy();
    fireEvent.click(within(abandonDialog).getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog', { name: '放弃本次远端创作？' })).toBeNull();
    expect((f.api.action as any).mock.calls.some((call: any) => call[0].action === 'creation.abandon')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: '放弃本次创作' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: '放弃本次远端创作？' })).getByRole('button', { name: '确认' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'creation.abandon',
      conversationId: 'same-id',
      creationId: creation.id,
      expectedRevision: 7,
      payload: { queue: 'discard' },
    })));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '放弃本次远端创作？' })).toBeNull());
    expect(screen.queryByText('已完成')).toBeNull();
    expect((await screen.findAllByText('已放弃')).length).toBeGreaterThan(0);
  });

  it('hides stop and queue actions while the remote session is idle', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    (f.api.sessionState as any).mockResolvedValue({ running: false, queue: [] });
    await page(f);
    await waitFor(() => expect(f.api.sessionState).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: '停止当前轮次' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^清空待发送队列/ })).toBeNull();
    expect(screen.getByRole('button', { name: '发送' })).toBeTruthy();
  });

  it('turns the primary composer action into Stop while running with an empty draft', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    (f.api.sessionState as any).mockResolvedValue({ running: true, queue: [] });
    await page(f);
    const stop = await screen.findByRole('button', { name: '停止当前轮次' });
    expect(stop.className).toContain('cs-composerStop--primary');
    expect(screen.queryByRole('button', { name: '发送' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^清空待发送队列/ })).toBeNull();
    fireEvent.click(stop);
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'session.cancel', conversationId: 'same-id', expectedRevision: 1, payload: {},
    })));
  });

  it('keeps a compact Stop icon beside Send while running with a draft', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    (f.api.sessionState as any).mockResolvedValue({ running: true, queue: [] });
    await page(f);
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '继续补充' } });
    const stop = await screen.findByRole('button', { name: '停止当前轮次' });
    expect(stop.className).toContain('cs-composerStop');
    expect(stop.className).not.toContain('cs-composerStop--primary');
    expect(screen.getByRole('button', { name: '发送' })).toBeTruthy();
    fireEvent.click(stop);
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({ action: 'session.cancel' })));
  });

  it('shows queued message content in a dock and clears it after confirmation', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    (f.api.sessionState as any).mockResolvedValue({ running: false, queue: [
      { id: 'queued-1', placement: 'queued', content: [{ type: 'text', text: '第一条待发送消息' }] },
      { id: 'queued-2', placement: 'queued', content: [{ type: 'text', text: '第二条待发送消息' }] },
    ] });
    await page(f);
    const dock = await screen.findByRole('region', { name: '待发送队列' });
    expect(within(dock).getByText('2 条')).toBeTruthy();
    expect(within(dock).getByText('第一条待发送消息')).toBeTruthy();
    expect(within(dock).getByText('第二条待发送消息')).toBeTruthy();
    expect((within(dock).getByRole('button', { name: '立即追加第 1 条待发送消息' }) as HTMLButtonElement).disabled).toBe(true);
    const clear = within(dock).getByRole('button', { name: '清空待发送队列（2 条）' });
    expect(clear.textContent).toBe('');
    expect(clear.getAttribute('title')).toBe('2 条待发送；点击清空');
    expect(clear.querySelector('svg')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '停止当前轮次' })).toBeNull();
    fireEvent.click(clear);
    const dialog = await screen.findByRole('dialog', { name: '清空远端待发送队列？' });
    fireEvent.click(within(dialog).getByRole('button', { name: '确认' }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({
      action: 'session.queue.clear', conversationId: 'same-id', payload: {},
    })));
    await waitFor(() => expect(screen.queryByRole('region', { name: '待发送队列' })).toBeNull());
  });

  it('shows queued message text and attachments, and steers or removes one item', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    let queue = [
      { id: 'queued-1', placement: 'queued', content: [{ type: 'text', text: '把这段补充进当前轮次' }, { type: 'image', attachment: { name: '参考图.png' } }] },
      { id: 'queued-2', placement: 'queued', content: [{ type: 'text', text: '第二条待发送消息' }] },
    ];
    (f.api.sessionState as any).mockImplementation(async () => ({ running: true, queue }));
    (f.api.updateQueue as any).mockImplementation(async (_sid: string, itemId: string) => {
      queue = queue.filter(item => item.id !== itemId);
      return { accepted: true };
    });
    await page(f);
    const dock = await screen.findByRole('region', { name: '待发送队列' });
    expect(within(dock).getByText('把这段补充进当前轮次')).toBeTruthy();
    expect(within(dock).getByText('图片 · 参考图.png')).toBeTruthy();
    const steer = within(dock).getByRole('button', { name: '立即追加第 1 条待发送消息' });
    expect(steer.textContent).toBe('');
    expect(steer.getAttribute('title')).toBe('立即追加到当前轮次');
    const remove = within(dock).getByRole('button', { name: '移除第 1 条待发送消息' });
    expect(remove.textContent).toBe('');
    expect(remove.getAttribute('title')).toBe('移除这条待发送消息');
    fireEvent.click(steer);
    await waitFor(() => expect(f.api.updateQueue).toHaveBeenCalledWith('s', 'queued-1', { kind: 'steer' }));
    await waitFor(() => expect(screen.queryByText('把这段补充进当前轮次')).toBeNull());
    expect(f.notify).toHaveBeenCalledWith('已立即追加到当前轮次。', 'success');
    fireEvent.click(screen.getByRole('button', { name: '移除第 1 条待发送消息' }));
    await waitFor(() => expect(f.api.updateQueue).toHaveBeenCalledWith('s', 'queued-2', { kind: 'remove' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: '待发送队列' })).toBeNull());
  });

  it('keeps a steered message visible in chat until its durable event arrives', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    let queue = [{ id: 'queued-1', placement: 'queued', content: [{ type: 'text', text: '立即追加的内容' }] }];
    (f.api.sessionState as any).mockImplementation(async () => ({ running: true, queue }));
    (f.api.updateQueue as any).mockImplementation(async () => {
      queue = [{ id: 'queued-1', placement: 'steering', content: [{ type: 'text', text: '立即追加的内容' }] }];
      return { accepted: true };
    });
    await page(f);
    const dock = await screen.findByRole('region', { name: '待发送队列' });
    fireEvent.click(within(dock).getByRole('button', { name: '立即追加第 1 条待发送消息' }));
    expect(await screen.findByText('立即追加的内容')).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('region', { name: '待发送队列' })).toBeNull());
    f.frame({ type: 'snapshot', records: [{ type: 'event', event: { type: 'user/message', seq: 1, data: { id: 'queued-1', source: { kind: 'user' }, content: [{ type: 'text', text: '立即追加的内容' }] } } }], running: true, queue: [] });
    await waitFor(() => expect(screen.getAllByText('立即追加的内容')).toHaveLength(1));
  });

  it('keeps a queued item and explains when the turn no longer accepts steering', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    (f.api.sessionState as any).mockResolvedValue({ running: true, queue: [{ id: 'queued-1', placement: 'queued', content: [{ type: 'text', text: '仍在队列' }] }] });
    (f.api.updateQueue as any).mockRejectedValue(Object.assign(new Error('当前轮次已结束'), { code: 'STEER_UNAVAILABLE' }));
    await page(f);
    fireEvent.click(await screen.findByRole('button', { name: '立即追加第 1 条待发送消息' }));
    expect(await screen.findByText('当前轮次已结束，无法立即追加；消息仍在待发送队列。')).toBeTruthy();
    expect(screen.getByText('仍在队列')).toBeTruthy();
  });

  it('tracks running and queue state from follow frames and hides the entries when the turn ends', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    (f.api.sessionState as any).mockResolvedValue({ running: false, queue: [] });
    await page(f);
    expect(screen.queryByRole('button', { name: '停止当前轮次' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^清空待发送队列/ })).toBeNull();
    f.frame({ type: 'snapshot', records: [], running: true, queue: [{ id: 'queued-1' }] });
    expect(await screen.findByRole('button', { name: '停止当前轮次' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '清空待发送队列（1 条）' })).toBeTruthy();
    f.frame({ type: 'state', running: true, queue: [{ id: 'queued-1' }, { id: 'queued-2' }] });
    expect(await screen.findByRole('button', { name: '清空待发送队列（2 条）' })).toBeTruthy();
    f.frame({ type: 'snapshot', records: [], running: false, queue: [] });
    await waitFor(() => expect(screen.queryByRole('button', { name: '停止当前轮次' })).toBeNull());
    expect(screen.queryByRole('button', { name: /^清空待发送队列/ })).toBeNull();
    expect(screen.getByRole('button', { name: '发送' })).toBeTruthy();
  });

  it('recovers an unknown abandonment by querying the original operation and reading terminal authority', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    const creation = addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    f.snapshot.revisions['creation:' + creation.id] = 7;
    await page(f);
    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    fireEvent.click(await screen.findByRole('button', { name: '放弃本次创作' }));
    (f.api.action as any).mockRejectedValueOnce(new Error('放弃回执未知'));
    fireEvent.click(within(await screen.findByRole('dialog', { name: '放弃本次远端创作？' })).getByRole('button', { name: '确认' }));
    await screen.findAllByText(/放弃回执未知/);
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    const query = await screen.findByRole('button', { name: /查询原操作：@termination/ });
    (f.api.operation as any).mockImplementation(async (operationId: string) => {
      f.snapshot.terminations[creation.id] = { epoch: 2, requestedAt: 'now', abandonedAt: 'now' };
      return { operationId, action: 'creation.abandon', status: 'committed' as const };
    });
    fireEvent.click(query);
    await waitFor(() => expect(f.api.operation).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((f.api.action as any).mock.calls.filter((call: any) => call[0].action === 'creation.abandon')).toHaveLength(1));
    expect((await screen.findAllByText('已放弃')).length).toBeGreaterThan(0);
    expect(f.api.action).toHaveBeenCalledTimes(1);
  });

  it('previews and downloads remote artifacts with a validated revision', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    const creation = addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now', completedAt: 'now' });
    const digest = createHash('sha256').update('synthetic').digest('hex');
    f.snapshot.data.artifacts = { [creation.id]: [{ path: 'outputs/a.md', name: 'a.md', kind: 'markdown', mediaType: 'text/markdown', bytes: 10, source: 'declared' }] };
    f.snapshot.artifactRevisions = { [creation.id]: { 'outputs/a.md': digest } };
    await page(f);
    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    const completedTaskDialog = await screen.findByRole('dialog', { name: '任务与交付' });
    expect(completedTaskDialog.querySelector('.cs-drawerFoot')).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: /^交付文件/ }));
    fireEvent.click(await screen.findByRole('button', { name: '预览 a.md' }));
    expect(await screen.findByText('远端交付')).toBeTruthy();
    const link = screen.getByRole('link', { name: '下载文件' });
    expect(link.getAttribute('href')).toContain('/api/remote/artifact?');
    expect(link.getAttribute('href')).toContain('revision=' + digest);
    expect(f.api.artifactUrl).toHaveBeenCalledWith(creation.id, 'outputs/a.md', digest, false);
    expect(f.api.artifactUrl).toHaveBeenCalledWith(creation.id, 'outputs/a.md', digest, true);
  });

  it('disables artifacts with malformed or missing file-digest revisions', async () => {
    const f = fixture();
    const creation = addCreation(f.snapshot.data, { executedAt: 'now', completedAt: 'now' });
    f.snapshot.artifactRevisions = { [creation.id]: { 'a.txt': '42' } };
    f.snapshot.data.artifacts = { [creation.id]: [{ path: 'a.txt', name: 'a.txt', kind: 'text', mediaType: 'text/plain', bytes: 1, source: 'declared' }] };
    const urls = vi.spyOn(f.api, 'artifactUrl');
    await page(f);
    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    fireEvent.click(await screen.findByRole('button', { name: /^交付文件/ }));
    expect((await screen.findByRole('button', { name: '预览 a.txt' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '下载 a.txt' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('部分交付文件暂不可用，无法预览或下载。')).toBeTruthy();
    expect(urls).not.toHaveBeenCalled();
    expect(f.api.artifactText).not.toHaveBeenCalled();
  });

  it('retains a byte-change conflict until an explicit refresh obtains the new digest', async () => {
    const f = fixture();
    const creation = addCreation(f.snapshot.data, { executedAt: 'now', completedAt: 'now' });
    const path = 'outputs/result.txt';
    const previous = 'b'.repeat(64);
    const current = 'c'.repeat(64);
    f.snapshot.artifactRevisions = { [creation.id]: { [path]: previous } };
    f.snapshot.data.artifacts = { [creation.id]: [{ path, name: 'result.txt', kind: 'text', mediaType: 'text/plain', bytes: 10, source: 'declared' }] };
    (f.api.artifactText as any)
      .mockRejectedValueOnce(new RemoteApiError('交付文件字节已变化，请重新读取。', 'REVISION_CONFLICT', 409))
      .mockResolvedValue('刷新后的交付正文');
    const p = await page(f);
    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    fireEvent.click(await screen.findByRole('button', { name: /^交付文件/ }));
    fireEvent.click(await screen.findByRole('button', { name: '预览 result.txt' }));
    await screen.findByText('交付文件字节已变化，请重新读取。');
    expect(f.api.artifactText).toHaveBeenCalledTimes(1);
    const preview = screen.getByRole('dialog', { name: 'result.txt' });
    expect(new URL(within(preview).getByRole('link', { name: '下载文件' }).getAttribute('href')!, 'http://localhost').searchParams.get('revision')).toBe(previous);
    fireEvent.click(within(preview).getAllByRole('button', { name: '关闭' })[1]);
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    f.snapshot.artifactRevisions = { [creation.id]: { [path]: current } };
    f.snapshot.data.artifacts[creation.id][0].bytes = 20;
    p.rendered.rerender(<RemoteCreatePage {...p.props} refreshToken={1} />);
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    fireEvent.click(await screen.findByRole('button', { name: /^交付文件/ }));
    fireEvent.click(await screen.findByRole('button', { name: '预览 result.txt' }));
    expect(await screen.findByText('刷新后的交付正文')).toBeTruthy();
    expect(f.api.artifactText).toHaveBeenLastCalledWith(expect.stringContaining('revision=' + current));
    expect(f.api.action).not.toHaveBeenCalled();
  });

  it('keeps remote questions scoped and answers with stable decision ID', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    await page(f);
    const interaction = { eventId: 'e', agentId: 's', event: 'user-questions/request', generation: 2, request: { questions: [{ id: 'q', question: '选择风格', options: [{ label: '安静' }] }] } };
    f.emit({ type: 'interaction', interaction: { ...interaction, agentId: 'other' } });
    expect(screen.queryByRole('dialog')).toBeNull();
    f.emit({ type: 'interaction', interaction });
    expect(await screen.findByRole('dialog', { name: '远端 Bot 想确认一下' })).toBeTruthy();
    fireEvent.click(await screen.findByRole('radio', { name: '安静' }));
    fireEvent.click(screen.getByRole('button', { name: '提交选择' }));
    await waitFor(() => expect(f.api.answer).toHaveBeenCalledWith('e', { answers: [{ id: 'q', selected: ['安静'], custom: '' }] }, expect.any(String)));
  });

  it('keeps approval retry on the same decision ID and supports multi-select, custom answer, skip and approval intent', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    (f.api.answer as any).mockRejectedValueOnce(new Error('尚未结算'));
    await page(f);
    f.emit({ type: 'interaction', interaction: { eventId: 'approval', agentId: 's', event: 'approval/request', generation: 1, request: { tool: '测试工具' } } });
    fireEvent.click(await screen.findByRole('button', { name: '允许本次' }));
    await screen.findByText('尚未结算');
    fireEvent.click(screen.getByRole('button', { name: '允许本次' }));
    await waitFor(() => expect(f.api.answer).toHaveBeenCalledTimes(2));
    const calls = (f.api.answer as any).mock.calls;
    expect(calls[0][0]).toBe('approval');
    expect(calls[0][1]).toBe('allowed-once');
    expect(calls[0][2]).toBe(calls[1][2]);

    f.emit({ type: 'interaction', interaction: { eventId: 'multi', agentId: 's', event: 'user-questions/request', generation: 2, request: { questions: [{ id: 'q', question: '多选', multiSelect: true, options: [{ label: 'A', description: '说明' }, { label: 'B' }] }] } } });
    const multi = await screen.findByRole('dialog', { name: '远端 Bot 想确认一下' });
    fireEvent.click(within(multi).getByRole('checkbox', { name: 'A' }));
    fireEvent.click(within(multi).getByRole('checkbox', { name: 'B' }));
    fireEvent.click(within(multi).getByRole('checkbox', { name: 'A' }));
    fireEvent.change(within(multi).getByLabelText('其他回答'), { target: { value: '补充' } });
    fireEvent.click(within(multi).getByRole('button', { name: '提交选择' }));
    await waitFor(() => expect(f.api.answer).toHaveBeenCalledWith('multi', { answers: [{ id: 'q', selected: ['B'], custom: '补充' }] }, expect.any(String)));

    f.emit({ type: 'interaction', interaction: { eventId: 'permit', agentId: 's', event: 'user-questions/request', generation: 3, request: { questions: [{ id: 'permit', question: '确认测试范围', detail: '仅访问自有测试目录。', intent: { kind: 'approval', approve: '允许', reject: '拒绝' }, options: [{ label: '允许' }, { label: '拒绝' }] }] } } });
    const approval = await screen.findByRole('dialog', { name: '远端 Bot 想确认一下' });
    expect(within(approval).getByText('仅访问自有测试目录。')).toBeTruthy();
    expect((within(approval).getByLabelText('其他回答') as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(within(approval).getByRole('radio', { name: '允许' }));
    fireEvent.click(within(approval).getByRole('button', { name: '提交选择' }));
    await waitFor(() => expect(f.api.answer).toHaveBeenCalledWith('permit', { answers: [{ id: 'permit', selected: ['允许'] }] }, expect.any(String)));

    f.emit({ type: 'interaction', interaction: { eventId: 'batch', agentId: 's', event: 'user-questions/request', generation: 4, request: { questions: [{ id: 'one', question: '第一问' }, { id: 'two', question: '第二问' }] } } });
    fireEvent.click(await screen.findByRole('button', { name: '跳过' }));
    await waitFor(() => expect(f.api.answer).toHaveBeenCalledWith('batch', { answers: [{ id: 'one', selected: [] }, { id: 'two', selected: [] }] }, expect.any(String)));
  });

  it('ignores unknown waterfall events and discards canceled or old generation interactions', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    await page(f);
    for (const event of ['permission', 'unknown/request', 'ask_user_question', 'some-question/request']) {
      f.emit({ type: 'interaction', interaction: { eventId: event, agentId: 's', event, generation: 1, request: { questions: [{ id: 'q', question: '未知问题' }], toolName: 'unknown' } } });
      expect(screen.queryByRole('dialog')).toBeNull();
    }
    expect(f.api.answer).not.toHaveBeenCalled();
    const interaction = { eventId: 'e', agentId: 's', event: 'user-questions/request', generation: 2, request: { questions: [{ id: 'q', question: '选择风格', options: [{ label: '安静' }] }] } };
    f.emit({ type: 'interaction', interaction });
    expect(await screen.findByRole('dialog', { name: '远端 Bot 想确认一下' })).toBeTruthy();
    f.emit({ type: 'cancel', eventId: 'e', generation: 2 });
    expect(screen.queryByRole('dialog')).toBeNull();
    f.emit({ type: 'interaction', interaction });
    expect(screen.queryByRole('dialog')).toBeNull();
    f.emit({ type: 'ready', generation: 3 });
    f.emit({ type: 'interaction', interaction });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('turns follow errors into a retryable chat error and clears it on an authoritative snapshot', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    await page(f);
    await waitFor(() => expect(f.api.follow).toHaveBeenCalled());
    const fail = (f.api.follow as any).mock.calls[0][2];
    act(() => fail(new Error('流失败')));
    expect(await screen.findByText('流失败')).toBeTruthy();
    const recover = (f.api.follow as any).mock.calls[0][3];
    act(() => recover());
    await waitFor(() => expect(screen.queryByText('流失败')).toBeNull());
    act(() => fail(new Error('流失败')));
    expect(await screen.findByText('流失败')).toBeTruthy();
    f.frame({ type: 'snapshot', records: [], running: false });
    await waitFor(() => expect(screen.queryByText('流失败')).toBeNull());
  });

  it('reconnects through onConnect when retrying a chat observation error', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    await page(f);
    await waitFor(() => expect(f.api.follow).toHaveBeenCalled());
    const fail = (f.api.follow as any).mock.calls[0][2];
    act(() => fail(new Error('实时观察已断开，远端任务不因此停止；重新连接后读取新快照。')));
    const retry = await screen.findByRole('button', { name: '重新读取' });
    await act(async () => { retry.click(); });
    await waitFor(() => expect(f.onConnect).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((f.api.follow as any).mock.calls.length).toBeGreaterThan(1));
    await waitFor(() => expect(screen.queryByText(/实时观察已断开/)).toBeNull());
  });
  it('loads remote history through readSession and projects a failed turn', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    (f.api.readSession as any).mockResolvedValueOnce({
      records: [
        { type: 'event', event: { type: 'user/message', seq: 1, data: { source: { kind: 'user' }, content: [{ type: 'text', text: '远端用户消息' }] } } },
        { type: 'event', event: { type: 'turn/end', seq: 2, data: { reason: { kind: 'error', error: { code: 'NO_ADAPTER', message: 'no adapter registered for provider "ark"' } } } } },
      ],
      hasMore: false,
    });
    await page(f);
    expect(await screen.findByText('远端用户消息')).toBeTruthy();
    expect(await screen.findByText(/远端 DSH 没有配置模型服务「ark」/)).toBeTruthy();
  });

  it('shows an empty-session notice instead of a blank page', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    await page(f);
    expect(await screen.findByText('这段对话还没有可显示的消息；如果刚刚发送，请稍候或重新读取。')).toBeTruthy();
    expect(screen.getByRole('button', { name: '重新读取' })).toBeTruthy();
  });

  it('stops follow observation and ignores late frames when hidden', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    const p = await page(f);
    await waitFor(() => expect(f.api.follow).toHaveBeenCalled());
    const [, frame] = (f.api.follow as any).mock.calls[0];
    act(() => frame({ type: 'snapshot', records: [{ type: 'event', event: { type: 'assistant/message', seq: 1, data: { message: { content: [{ type: 'text', text: '远端真实投影' }] } } } }] }));
    expect(await screen.findByText('远端真实投影')).toBeTruthy();
    p.rendered.rerender(<RemoteCreatePage {...p.props} active={false} />);
    expect(f.stop).toHaveBeenCalled();
    act(() => frame({ type: 'snapshot', records: [{ type: 'event', event: { type: 'assistant/message', seq: 2, data: { message: { content: [{ type: 'text', text: '隐藏后的迟到消息' }] } } } }] }));
    // Cached messages stay readable while hidden; the stopped observer must not apply late frames.
    expect(screen.getByText('远端真实投影')).toBeTruthy();
    expect(screen.queryByText('隐藏后的迟到消息')).toBeNull();
    expect(f.api.action).not.toHaveBeenCalled();
  });

  it('preserves the last confirmed snapshot when polling fails and clears the interval on unmount', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    vi.stubGlobal('crypto', webcrypto);
    vi.useFakeTimers();
    const mounted = render(<RemoteCreatePage {...pageProps(f)} />);
    await act(async () => {});
    expect(screen.getByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
    (f.api.snapshot as any).mockRejectedValue(new Error('权威读取暂失败'));
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(screen.getByText('权威读取暂失败')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '之前的创作对话' })).toBeTruthy();
    const count = (f.api.snapshot as any).mock.calls.length;
    mounted.unmount();
    await act(async () => { await vi.advanceTimersByTimeAsync(6000); });
    expect(f.api.snapshot).toHaveBeenCalledTimes(count);
  });

  it('locks the composer after a terminated delivery receipt and allows archive and restore from the shared drawer', async () => {
    const f = fixture();
    await page(f);
    (f.api.action as any).mockRejectedValueOnce(new Error('unknown'));
    fireEvent.change(screen.getByLabelText('给 Bot 发消息'), { target: { value: '保留核对正文' } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    const query = await screen.findByRole('button', { name: '查询原操作' });
    (f.api.operation as any).mockImplementation(async (operationId: string) => ({
      operationId,
      action: 'conversation.chat',
      status: 'committed' as const,
      result: { deliveryTerminated: true, inputAcceptanceUnknown: true, terminationReason: 'abandoned' },
    }));
    fireEvent.click(query);
    expect((await screen.findAllByText(/输入已终止；是否曾被 Native 接受仍未知/)).length).toBeGreaterThan(0);
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).value).toBe('保留核对正文');
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText('选择 Bot') as HTMLSelectElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /^本次会话模型：/ }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    const drawer = await screen.findByRole('dialog', { name: '对话' });
    const archive = within(drawer).getByRole('button', { name: /^归档对话：/ }) as HTMLButtonElement;
    expect(archive.disabled).toBe(false);
    (f.api.action as any).mockImplementation(async (command: any) => {
      if (command.action === 'conversation.archive') f.snapshot.data.conversations[0].archivedAt = 'now';
      if (command.action === 'conversation.restore') delete f.snapshot.data.conversations[0].archivedAt;
      return { receipt: { operationId: command.operationId, action: command.action, status: 'committed' }, snapshot: structuredClone(f.snapshot) };
    });
    fireEvent.click(archive);
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({ action: 'conversation.archive', conversationId: 'same-id' })));
    fireEvent.click(within(drawer).getByRole('button', { name: /^已归档/ }));
    fireEvent.click(await within(drawer).findByRole('button', { name: /^恢复对话：/ }));
    await waitFor(() => expect(f.api.action).toHaveBeenCalledWith(expect.objectContaining({ action: 'conversation.restore', conversationId: 'same-id' })));
    expect(f.store.draft('same-id').text).toBe('保留核对正文');
    expect(f.store.draft('same-id').terminated).toBe(true);
  });

  it('shows authoritative abandoned state and allows archiving the abandoned conversation', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    const creation = addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    f.snapshot.terminations[creation.id] = { epoch: 2, requestedAt: 'now', abandonedAt: 'now', externalWorkUnknown: true };
    await page(f);
    f.frame({ type: 'snapshot', running: true, records: [] });
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    const taskDialog = await screen.findByRole('dialog', { name: '任务与交付' });
    expect(within(taskDialog).getByText('已放弃')).toBeTruthy();
    expect(within(taskDialog).getByText(/第三方后台任务状态未知/)).toBeTruthy();
    expect(within(taskDialog).queryByRole('button', { name: '放弃本次创作' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    const drawer = await screen.findByRole('dialog', { name: '对话' });
    const archive = within(drawer).getByRole('button', { name: /^归档对话：/ }) as HTMLButtonElement;
    expect(archive.disabled).toBe(false);
  });

  it('keeps archive blocked while abandonment is only requested and not yet authoritative', async () => {
    const f = fixture();
    f.snapshot.data.conversations[0].sessionId = 's';
    const creation = addCreation(f.snapshot.data, { brief: uiBrief(), executedAt: 'now' });
    f.snapshot.terminations[creation.id] = { epoch: 2, requestedAt: 'now' };
    await page(f);
    expect((screen.getByLabelText('给 Bot 发消息') as HTMLTextAreaElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /任务与交付/ }));
    const taskDialog = await screen.findByRole('dialog', { name: '任务与交付' });
    expect(within(taskDialog).getByText('放弃待核对')).toBeTruthy();
    expect(within(taskDialog).getByText('放弃请求已提交，等待远端确认终态；不会伪造成完成。')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    fireEvent.click(screen.getByRole('button', { name: '对话列表' }));
    const drawer = await screen.findByRole('dialog', { name: '对话' });
    expect((within(drawer).getByRole('button', { name: /^归档对话：/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});
