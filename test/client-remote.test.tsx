// @vitest-environment jsdom
import { webcrypto, createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { remoteBriefDigest } from '../src/client/remote/brief-digest';
import { createRemoteApi, RemoteApiError, STREAM_GRACE_MS, type RemoteApi } from '../src/client/remote/api';
import { RemoteChatWindow, RemoteSessionStore, remoteOperationMemoryKey } from '../src/client/remote/session-store';
import { setUiConversation, uiSnapshot } from './client-support';
import type { RemoteCommand, RemoteRuntimeSnapshot } from '../src/shared/remote';
import { ATTACHMENT_UPLOAD_TIMEOUT_MS } from '../src/shared/constants';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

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
  const api: RemoteApi = {
    status: vi.fn(async () => ({ host: null, phase: 'unconfigured' as const })),
    saveHost: vi.fn(async () => ({ host: null, phase: 'unconfigured' as const })),
    hosts: vi.fn(async () => ({ activeId: null, hosts: [] })),
    sshConfig: vi.fn(async () => ({ hosts: [] })),
    activateHost: vi.fn(async () => ({ host: null, phase: 'unconfigured' as const })),
    removeHost: vi.fn(async () => ({ host: null, phase: 'unconfigured' as const })),
    connect: vi.fn(async () => ({ host: null, phase: 'unconfigured' as const })),
    disconnect: vi.fn(async () => ({ host: null, phase: 'unconfigured' as const })),
    prepare: vi.fn(async () => ({})),
    start: vi.fn(async () => ({})),
    upgrade: vi.fn(async () => ({})),
    deploy: vi.fn(async () => ({})),
    deploySources: vi.fn(async () => []),
    snapshot: vi.fn(async () => structuredClone(snapshot)),
    action: vi.fn(async (command: RemoteCommand) => ({
      receipt: { operationId: command.operationId, action: command.action, status: 'committed' as const },
    })),
    operation: vi.fn(async (operationId: string) => ({ operationId, action: 'conversation.chat', status: 'committed' as const })),
    sessionState: vi.fn(async () => ({ running: false })),
    readSession: vi.fn(async () => ({ records: [], hasMore: false })),
    updateQueue: vi.fn(async () => ({ accepted: true as const })),
    follow: vi.fn(() => () => {}),
    events: vi.fn(() => () => {}),
    answer: vi.fn(async () => ({})),
    artifactUrl: (id, path, revision, download) => '/creator-studio/api/remote/artifact?' + new URLSearchParams({
      creationId: id,
      path,
      revision: revision || '',
      download: download ? '1' : '0',
    }),
    artifactText: vi.fn(async () => '# 远端交付'),
    modelSources: vi.fn(async () => []),
    modelConfig: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    syncModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
    setDefaultModel: vi.fn(async () => ({ available: true, providers: [], catalog: { available: true, providers: [], default: null, failures: [] }, default: null })),
  };
  return { api, snapshot };
}

const cmd = (id = 'same-id', operationId = 'op'): RemoteCommand => ({
  operationId,
  action: 'conversation.chat',
  conversationId: id,
  payload: { text: '不可丢失的文本', botId: 'role-llm-research' },
});

describe('remote brief digest', () => {
  it('matches Host canonical SHA-256 and refuses missing secure digest support', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const brief = { title: '标题', content: '正文', submittedAt: '2026-03-03T08:00:00.000Z' };
    expect(await remoteBriefDigest(brief)).toBe(
      createHash('sha256').update(JSON.stringify([brief.title, brief.content, brief.submittedAt])).digest('hex'),
    );
    vi.stubGlobal('crypto', {});
    await expect(remoteBriefDigest(brief)).rejects.toThrow('校验');
  });
});

describe('independent remote operation memory', () => {
  it('isolates same IDs across feature stores and keeps per-conversation drafts', () => {
    const f = fixture();
    const a = new RemoteSessionStore(f.api);
    const b = new RemoteSessionStore(f.api);
    a.edit('same-id', 'remote');
    b.edit('same-id', 'local');
    a.edit('other', 'other');
    expect(a.draft('same-id').text).toBe('remote');
    expect(b.draft('same-id').text).toBe('local');
    expect(a.draft('other').text).toBe('other');
  });

  it('locks synchronously on submitted, prevents duplicate new operation and target editing', async () => {
    const f = fixture();
    let resolve: any;
    (f.api.action as any).mockImplementation(() => new Promise(r => { resolve = r; }));
    const store = new RemoteSessionStore(f.api);
    store.edit('same-id', '正文');
    const pending = store.submit(cmd());
    store.edit('same-id', '变更');
    expect(store.draft('same-id').text).toBe('正文');
    await expect(store.submit(cmd('same-id', 'new'))).rejects.toThrow('原操作');
    store.edit('other', '不阻塞');
    expect(store.draft('other').text).toBe('不阻塞');
    resolve({ receipt: { operationId: 'op', action: 'conversation.chat', status: 'admitted' } });
    await pending;
    expect(store.draft('same-id').text).toBe('');
    expect(store.draft('same-id').admitted).toBe(true);
  });

  it('keeps unknown text and queries original operation without retransmitting', async () => {
    const f = fixture();
    (f.api.action as any).mockRejectedValue(new Error('回执丢失'));
    const store = new RemoteSessionStore(f.api);
    store.edit('same-id', '正文');
    await expect(store.submit(cmd())).rejects.toThrow('回执丢失');
    expect(store.locked('same-id')).toBe(true);
    expect(store.draft('same-id').text).toBe('正文');
    expect(store.draft('same-id').receipt?.status).toBe('unknown');
    await store.recover('same-id');
    expect(f.api.operation).toHaveBeenCalledWith('op');
    expect(f.api.action).toHaveBeenCalledTimes(1);
    expect(store.draft('same-id').text).toBe('');
  });

  it('only durable rejected unlocks retry and keeps text', async () => {
    const f = fixture();
    (f.api.action as any).mockResolvedValue({
      receipt: { operationId: 'op', action: 'conversation.chat', status: 'rejected', error: { code: 'CAS_CONFLICT', message: '版本冲突' } },
    });
    const store = new RemoteSessionStore(f.api);
    store.edit('same-id', '正文');
    await store.submit(cmd());
    expect(store.locked('same-id')).toBe(false);
    expect(store.draft('same-id').text).toBe('正文');
    expect(store.draft('same-id').error).toBe('版本冲突');
  });

  it('prepared stays locked, ignores wrong receipt and distinguishes committed view failure', async () => {
    const f = fixture();
    (f.api.action as any).mockResolvedValue({ receipt: { operationId: 'op', action: 'conversation.chat', status: 'prepared' } });
    const store = new RemoteSessionStore(f.api);
    await store.submit(cmd());
    store.settle('same-id', { operationId: 'wrong', action: 'conversation.chat', status: 'committed' });
    expect(store.locked('same-id')).toBe(true);
    store.settle('same-id', { operationId: 'op', action: 'conversation.chat', status: 'committed', viewUnavailable: true });
    expect(store.draft('same-id').error).toContain('已接受');
  });

  it('rejects cross-deployment snapshot instead of migrating drafts', () => {
    const f = fixture();
    const store = new RemoteSessionStore(f.api);
    store.replace(f.snapshot);
    store.edit('same-id', '正文');
    expect(() => store.replace({ ...f.snapshot, deploymentId: 'different' })).toThrow('身份');
    expect(store.draft('same-id').text).toBe('正文');
  });

  it('fences foreign deployment receipt before clearing immutable input', async () => {
    const f = fixture();
    const store = new RemoteSessionStore(f.api);
    store.replace(f.snapshot);
    store.edit('same-id', '不可迁移');
    (f.api.action as any).mockImplementation(async (c: any) => ({
      receipt: { operationId: c.operationId, action: c.action, status: 'committed' },
      snapshot: { ...f.snapshot, deploymentId: 'foreign' },
    }));
    await expect(store.submit(cmd())).rejects.toThrow('身份');
    expect(store.locked('same-id')).toBe(true);
    expect(store.draft('same-id').text).toBe('不可迁移');
  });

  it('does not replace text after failed recovery', async () => {
    const f = fixture();
    (f.api.action as any).mockRejectedValue(new Error('offline'));
    (f.api.operation as any).mockRejectedValue(new Error('offline'));
    const store = new RemoteSessionStore(f.api);
    await expect(store.submit(cmd())).rejects.toThrow();
    await expect(store.recover('same-id')).rejects.toThrow();
    expect(store.draft('same-id').busy).toBe(false);
    expect(store.locked('same-id')).toBe(true);
  });

  it('ignores stale revisions but accepts empty deleted-resource snapshots', async () => {
    const f = fixture();
    const store = new RemoteSessionStore(f.api);
    store.replace(f.snapshot);
    store.replace({ ...f.snapshot, revisions: { 'conversation:same-id': 0 }, data: { ...f.snapshot.data, roles: [] } });
    expect(store.snapshot?.data.roles.length).toBeGreaterThan(0);
    store.replace({ ...f.snapshot, revisions: {}, data: { ...f.snapshot.data, conversations: [] } });
    expect(store.snapshot?.data.conversations).toEqual([]);
    await store.recover('missing');
  });

  it('updates attachment cache after confirmed removal and clears text on confirmed delete', async () => {
    const f = fixture();
    const clean = new RemoteSessionStore(f.api);
    clean.draft('same-id').attachments = ['a'];
    (f.api.action as any).mockImplementation(async (c: any) => ({
      receipt: { operationId: c.operationId, action: c.action, status: 'committed' },
    }));
    await clean.submit({ ...cmd(), action: 'attachment.remove', payload: { attachmentId: 'a' } });
    expect(clean.draft('same-id').attachments).toEqual([]);
    await clean.submit({ ...cmd(), operationId: 'clear', action: 'attachment.clear' });
    clean.edit('same-id', '删除前正文');
    await clean.submit({ ...cmd(), operationId: 'delete', action: 'conversation.delete' });
    expect(clean.draft('same-id').text).toBe('');
  });

  it('keeps unknown store commands without conversation target recoverable', async () => {
    const f = fixture();
    const store = new RemoteSessionStore(f.api);
    (f.api.action as any).mockRejectedValue('unknown');
    await expect(store.submit({ ...cmd(), conversationId: undefined, creationId: 'creation' })).rejects.toBe('unknown');
    expect(store.draft('creation').error).toBe('操作结果未知');
    (f.api.action as any).mockResolvedValue({ receipt: { operationId: 'bare', action: 'read', status: 'rejected' } });
    await store.submit({ operationId: 'bare', action: 'read', payload: {} });
    expect(store.draft('bare').error).toContain('确定拒绝');
  });
});

describe('explicit termination beside unknown original input', () => {
  it('uses independent stable termination slots without replacing original unknown chat or text', async () => {
    const f = fixture();
    const store = new RemoteSessionStore(f.api);
    store.edit('same-id', '保留原正文');
    (f.api.action as any).mockRejectedValueOnce(new Error('首发未知'));
    await expect(store.submit(cmd())).rejects.toThrow('首发未知');
    const original = structuredClone(store.draft('same-id').operation);
    await store.submit({ ...cmd(), operationId: 'stop-op', action: 'session.cancel', payload: {} });
    expect(store.draft('same-id').operation).toEqual(original);
    expect(store.draft('same-id').text).toBe('保留原正文');
    expect(store.locked('same-id')).toBe(true);
    (f.api.action as any).mockRejectedValueOnce(new Error('清队列未知'));
    await expect(store.submit({ ...cmd(), operationId: 'queue-op', action: 'session.queue.clear', payload: {} })).rejects.toThrow('清队列未知');
    const queueKey = remoteOperationMemoryKey('session.queue.clear', 'same-id');
    await expect(store.submit({ ...cmd(), operationId: 'new-queue-op', action: 'session.queue.clear', payload: {} })).rejects.toThrow('原操作');
    expect(store.pending().map(([, draft]) => draft.operation!.operationId)).toEqual(['op', 'queue-op']);
    await store.recover(queueKey);
    expect(f.api.operation).toHaveBeenCalledWith('queue-op');
    expect(store.draft('same-id').operation).toEqual(original);
  });
});

describe('terminated delivery receipts are not admission', () => {
  it('preserves original body and receipt IDs without marking terminated chat admitted', async () => {
    const f = fixture();
    const store = new RemoteSessionStore(f.api);
    store.edit('same-id', '接受与否未知的正文');
    (f.api.action as any).mockRejectedValueOnce(new Error('unknown'));
    await expect(store.submit(cmd())).rejects.toThrow();
    (f.api.operation as any).mockResolvedValue({
      operationId: 'op',
      action: 'conversation.chat',
      status: 'committed',
      result: { deliveryTerminated: true, inputAcceptanceUnknown: true, terminationReason: 'abandoned' },
    });
    await store.recover('same-id');
    expect(store.draft('same-id').text).toBe('接受与否未知的正文');
    expect(store.draft('same-id').receipt?.operationId).toBe('op');
    expect(store.draft('same-id').terminated).toBe(true);
    expect(store.draft('same-id').admitted).not.toBe(true);
    expect(store.locked('same-id')).toBe(true);
    expect(store.draft('same-id').error).toContain('输入已终止');
    await expect(store.submit({ ...cmd(), operationId: 'new' })).rejects.toThrow('原操作');
  });
});

describe('terminated input lifecycle operations', () => {
  it('keeps composer and Spec locked while historical lifecycle gets independent slots and preserves cut receipt', async () => {
    const f = fixture();
    const store = new RemoteSessionStore(f.api);
    const input = store.draft('same-id');
    input.terminated = true;
    input.text = '保留原输入';
    input.receipt = {
      operationId: 'cut-op',
      action: 'conversation.chat',
      status: 'committed',
      result: { deliveryTerminated: true, inputAcceptanceUnknown: true },
    };
    expect(store.locked('same-id')).toBe(true);
    expect(store.pendingLocked('same-id')).toBe(false);
    expect(store.actionLocked('conversation.chat', 'same-id')).toBe(true);
    expect(store.actionLocked('conversation.bot.set', 'same-id')).toBe(true);
    expect(store.actionLocked('conversation.model.set', 'same-id')).toBe(true);
    for (const action of ['conversation.archive', 'conversation.restore', 'conversation.rename', 'conversation.delete']) {
      expect(store.actionLocked(action, 'same-id')).toBe(false);
      await store.submit({ ...cmd(), action, operationId: 'life-' + action, payload: {} });
      expect(input.receipt?.operationId).toBe('cut-op');
      expect(input.text).toBe('保留原输入');
    }
    expect(store.locked('same-id')).toBe(true);
    store.edit('same-id', '不能改写');
    expect(input.text).toBe('保留原输入');
    (f.api.action as any).mockRejectedValueOnce(new Error('归档结果未知'));
    await expect(store.submit({ ...cmd(), action: 'conversation.archive', operationId: 'archive-unknown' })).rejects.toThrow('归档结果未知');
    expect(store.actionLocked('conversation.archive', 'same-id')).toBe(true);
    await expect(store.submit({ ...cmd(), action: 'conversation.archive', operationId: 'blind-retry' })).rejects.toThrow('原操作');
    await store.recover(store.operationKey('conversation.archive', 'same-id'));
    expect(f.api.operation).toHaveBeenCalledWith('archive-unknown');
    expect(input.receipt?.operationId).toBe('cut-op');
  });
});

describe('Native follow projection', () => {
  const user = (seq: number, text: string) => ({
    type: 'event',
    event: { type: 'user/message', seq, data: { source: { kind: 'creator-studio' }, content: [{ type: 'text', text }] } },
  });

  it('uses snapshot.records and merges duplicate seq increments once', () => {
    const chat = new RemoteChatWindow();
    chat.apply({ type: 'snapshot', records: [user(1, 'a')], running: true, hasMore: true });
    chat.apply(user(2, 'b'));
    chat.apply(user(2, 'b'));
    expect(chat.messages.map(m => m.text)).toEqual(['a', 'b']);
    expect(chat.running).toBe(true);
    expect(chat.before).toBe(1);
    chat.apply({ type: 'state', running: false });
    expect(chat.running).toBe(false);
  });

  it('merges a windowed follow snapshot without discarding already loaded older history', () => {
    const chat = new RemoteChatWindow();
    chat.apply({ type: 'snapshot', records: [user(1, 'a'), user(2, 'b'), user(3, 'c')], hasMore: false, cursor: 3 });
    chat.apply({ type: 'snapshot', records: [user(2, 'b'), user(3, 'c'), user(4, 'd')], hasMore: true, cursor: 4 });
    expect(chat.messages.map(m => m.text)).toEqual(['a', 'b', 'c', 'd']);
    expect(chat.hasMore).toBe(false);
    const partial = new RemoteChatWindow();
    partial.apply({ type: 'snapshot', records: [user(3, 'c')], hasMore: true, cursor: 3 });
    partial.apply({ type: 'snapshot', records: [user(2, 'b'), user(3, 'c'), user(4, 'd')], hasMore: true, cursor: 4 });
    expect(partial.messages.map(m => m.text)).toEqual(['b', 'c', 'd']);
    expect(partial.hasMore).toBe(true);
  });

  it('new snapshot replaces old window and pageable history sorts records', () => {
    const chat = new RemoteChatWindow();
    chat.apply({ type: 'snapshot', records: [user(3, 'c')] });
    chat.merge([user(1, 'a'), user(2, 'b')]);
    expect(chat.messages.map(m => m.text)).toEqual(['a', 'b', 'c']);
    chat.apply({ type: 'snapshot', records: [user(5, 'e')] });
    expect(chat.messages.map(m => m.text)).toEqual(['e']);
  });

  it('bounds history and accepts bare page events', () => {
    const chat = new RemoteChatWindow();
    chat.merge(Array.from({ length: 1100 }, (_, i) => user(i, String(i)).event));
    expect(chat.records).toHaveLength(1000);
    expect(chat.before).toBe(100);
  });

  it('retains requested older page beyond bounded recent history without losing pagination', () => {
    const chat = new RemoteChatWindow();
    const event = (seq: number) => ({
      type: 'event',
      event: { type: 'user/message', seq, data: { content: [{ type: 'text', text: String(seq) }] } },
    });
    chat.apply({ type: 'snapshot', records: Array.from({ length: 600 }, (_, i) => event(i + 400)) });
    expect(chat.hasMore).toBe(true);
    chat.merge(Array.from({ length: 1000 }, (_, i) => event(i + 1000)));
    chat.prepend([event(1), event(2)], true);
    expect(chat.before).toBe(1);
    expect(chat.messages.map(m => m.text)).toEqual(['1', '2']);
    expect(chat.hasMore).toBe(true);
    chat.prepend([], false);
    expect(chat.hasMore).toBe(false);
  });

  it('keeps malformed frames bounded', () => {
    const chat = new RemoteChatWindow();
    chat.apply({ type: 'snapshot' });
    chat.apply({
      type: 'snapshot',
      records: [{ seq: 1, type: 'user/message', data: { content: [{ type: 'text', text: '原生记录' }] } }],
      state: { running: false },
    });
    chat.apply({ type: 'event', seq: 2 });
    chat.apply({ type: 'session', running: true });
    chat.apply({ type: 'state', running: null });
    chat.apply({ type: 'unknown' });
    chat.merge([{ type: 'other' }]);
    expect(chat.running).toBe(true);
    expect(chat.messages[0].text).toBe('原生记录');
  });
});

describe('remote HTTP API', () => {
  it('uses own prefix envelopes and operation/read/artifact query contracts', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, json: async () => ({}), text: async () => 'text' })) as any;
    const api = createRemoteApi(fetcher);
    await api.saveHost({ id: 'h', name: '远端', mode: 'managed', sshAlias: 'host' }, 'secret');
    await api.hosts();
    await api.sshConfig();
    await api.activateHost('h');
    await api.removeHost('h');
    await api.prepare();
    await api.prepareProgress!();
    await api.start();
    await api.upgrade();
    await api.deploy('role');
    await api.deploySources();
    await api.snapshot('c');
    await api.action(cmd());
    await api.operation('op');
    await api.readSession('s', 4, 10);
    await api.sessionState('s');
    await api.answer('e', 'allowed-once', 'd');
    await api.disconnect();
    await api.connect();
    await api.status();
    const urls = fetcher.mock.calls.map((call: any) => call[0]);
    expect(urls[0]).toBe('/creator-studio/api/remote/host');
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toMatchObject({ token: 'secret' });
    expect(urls).toContain('/creator-studio/api/remote/hosts');
    expect(urls).toContain('/creator-studio/api/remote/ssh-config');
    const activate = fetcher.mock.calls.find((call: any) => call[0] === '/creator-studio/api/remote/host/activate');
    expect(JSON.parse(activate[1].body)).toEqual({ id: 'h' });
    const remove = fetcher.mock.calls.find((call: any) => call[0] === '/creator-studio/api/remote/host/remove');
    expect(JSON.parse(remove[1].body)).toEqual({ id: 'h' });
    expect(urls).toContain('/creator-studio/api/remote/prepare');
    expect(urls).toContain('/creator-studio/api/remote/prepare/progress');
    expect(urls).toContain('/creator-studio/api/remote/start');
    expect(urls).toContain('/creator-studio/api/remote/upgrade');
    const deploy = fetcher.mock.calls.find((call: any) => call[0] === '/creator-studio/api/remote/deploy');
    expect(JSON.parse(deploy[1].body)).toEqual({ roleId: 'role' });
    expect(urls).toContain('/creator-studio/api/remote/deploy/sources');
    expect(urls.some(url => url.includes('/snapshot?conversationId=c'))).toBe(true);
    expect(urls.some(url => url.includes('/operation?operationId=op'))).toBe(true);
    expect(urls.some(url => url.includes('beforeSeq=4') && url.includes('maxMessages=10'))).toBe(true);
    expect(urls.some(url => url.includes('/session/state?sessionId=s'))).toBe(true);
    const answer = fetcher.mock.calls.find((call: any) => call[0] === '/creator-studio/api/remote/answer');
    expect(JSON.parse(answer[1].body)).toEqual({ eventId: 'e', outcome: 'allowed-once', decisionId: 'd' });
    expect(urls).toContain('/creator-studio/api/remote/disconnect');
    expect(urls).toContain('/creator-studio/api/remote/connect');
    expect(urls).toContain('/creator-studio/api/remote/status');
    const url = api.artifactUrl('c', 'a b.md', 'v2', true);
    expect(url).toContain('revision=v2');
    expect(url).toContain('download=1');
    expect(await api.artifactText(url)).toBe('text');
    expect(() => api.artifactText('https://evil')).toThrow('非远端');
  });

  it('streams remote attachment uploads through the raw helper and reports failures', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ uploadId: 'upload-' + 'a'.repeat(36), bytes: 3 }) })) as any;
    const api = createRemoteApi(fetcher);
    const file = new Blob(['abc'], { type: 'text/plain' });
    expect(await api.uploadAttachment!(file, { name: '资料 1.txt', mediaType: 'text/plain' })).toEqual({ uploadId: 'upload-' + 'a'.repeat(36), bytes: 3 });
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toContain('/creator-studio/api/remote/attachment/upload?');
    expect(url).toContain('name=%E8%B5%84%E6%96%99+1.txt');
    expect(url).toContain('mediaType=text%2Fplain');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(file);
    expect(init.headers).toEqual({ 'Content-Type': 'application/octet-stream' });
    expect(init.signal).toBeInstanceOf(AbortSignal);
    const failing = createRemoteApi(vi.fn(async () => ({ ok: false, status: 413, json: async () => ({ error: { code: 'PAYLOAD_TOO_LARGE', message: '太大' } }) })) as any);
    await expect(failing.uploadAttachment!(file, { name: 'a', mediaType: 'text/plain' })).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE', status: 413, message: '太大' });
    const bareFailure = createRemoteApi(vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })) as any);
    await expect(bareFailure.uploadAttachment!(file, { name: 'a', mediaType: 'text/plain' })).rejects.toMatchObject({ code: 'REMOTE_ERROR', status: 500, message: '上传附件失败，请重试。' });
    const malformed = createRemoteApi(vi.fn(async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad'); } })) as any);
    await expect(malformed.uploadAttachment!(file, { name: 'a', mediaType: 'text/plain' })).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    const offline = createRemoteApi(vi.fn(async () => { throw new Error('offline'); }) as any);
    await expect(offline.uploadAttachment!(file, { name: 'a', mediaType: 'text/plain' })).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('bounds attachment uploads with the long upload timeout', async () => {
    vi.useFakeTimers();
    const api = createRemoteApi(vi.fn(() => new Promise(() => {})) as any);
    const pending = expect(api.uploadAttachment!(new Blob(['x']), { name: 'a', mediaType: 'text/plain' })).rejects.toMatchObject({ code: 'TIMEOUT' });
    await vi.advanceTimersByTimeAsync(ATTACHMENT_UPLOAD_TIMEOUT_MS + 1);
    await pending;
  });

  it('sends explicit ignoreUnknown only for a force upgrade confirmation', async () => {
    const fetcher = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({}) })) as any;
    const api = createRemoteApi(fetcher);
    await api.upgrade();
    await api.upgrade(true);
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual({ confirmed: true });
    expect(JSON.parse(fetcher.mock.calls[1][1].body)).toEqual({ confirmed: true, ignoreUnknown: true });
  });

  it('reports bounded timeout even if injected fetch never settles', async () => {
    vi.useFakeTimers();
    const api = createRemoteApi(vi.fn(() => new Promise(() => {})) as any, null, 50);
    const pending = expect(api.action(cmd())).rejects.toMatchObject({ code: 'TIMEOUT' });
    await vi.advanceTimersByTimeAsync(51);
    await pending;
  });

  it('gives lifecycle setup requests a longer timeout than ordinary actions', async () => {
    vi.useFakeTimers();
    let finish: any;
    const api = createRemoteApi(vi.fn(() => new Promise(resolve => { finish = resolve; })) as any, null, 50);
    let settled = false;
    const pending = api.prepare().then(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(1000);
    expect(settled).toBe(false);
    finish({ ok: true, json: async () => ({}) });
    await pending;
    expect(settled).toBe(true);
  });

  it('reports HTTP failure, stream parsing and observer cancellation without agent stop', async () => {
    const api = createRemoteApi(vi.fn(async () => ({
      ok: false,
      status: 409,
      json: async () => ({ error: { message: '冲突', code: 'CONFLICT' } }),
    })) as any);
    await expect(api.status()).rejects.toMatchObject({ code: 'CONFLICT', status: 409 });
    vi.useFakeTimers();
    const sources: any[] = [];
    class Events {
      onopen: any;
      onmessage: any;
      onerror: any;
      close = vi.fn();
      constructor(public url: string) { sources.push(this); }
    }
    const stream = createRemoteApi(undefined, Events);
    const receive = vi.fn();
    const fail = vi.fn();
    const recover = vi.fn();
    const stop = stream.follow('s', receive, fail, recover);
    const source = sources[0];
    source.onmessage({ data: JSON.stringify({ type: 'snapshot', records: [] }) });
    expect(receive).toHaveBeenCalled();
    source.onmessage({ data: 'bad' });
    expect(fail).toHaveBeenCalledTimes(1);
    source.onerror();
    expect(fail).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(STREAM_GRACE_MS);
    expect(fail).toHaveBeenCalledTimes(2);
    expect(fail.mock.calls[1][0].message).toContain('实时观察已断开');
    source.onopen();
    expect(recover).toHaveBeenCalledTimes(1);
    stop();
    expect(source.close).toHaveBeenCalledTimes(1);
    const transientFail = vi.fn();
    const transientRecover = vi.fn();
    const transient = stream.events(receive, transientFail, transientRecover);
    const next = sources[1];
    next.onerror();
    await vi.advanceTimersByTimeAsync(STREAM_GRACE_MS - 1);
    next.onopen();
    await vi.advanceTimersByTimeAsync(STREAM_GRACE_MS);
    expect(transientFail).not.toHaveBeenCalled();
    expect(transientRecover).not.toHaveBeenCalled();
    transient();
    const unavailable = createRemoteApi(undefined, null);
    unavailable.events(receive, fail)();
    expect(fail).toHaveBeenCalledTimes(3);
    expect(new RemoteApiError('e').code).toBe('REMOTE_ERROR');
  });

  it('HTTP fetch and invalid body failures are bounded network uncertainty', async () => {
    const offline = createRemoteApi(vi.fn(async () => { throw new Error('offline'); }) as any);
    await expect(offline.action(cmd())).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    const malformed = createRemoteApi(vi.fn(async () => ({ ok: true, json: async () => { throw new Error('bad body'); } })) as any);
    await expect(malformed.status()).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({}) })));
    await createRemoteApi().status();
    expect(fetch).toHaveBeenCalled();
  });

  it('default API constructor handles available EventSource and omitted optional query fields', async () => {
    class Events {
      close = vi.fn();
      onmessage: any;
      onerror: any;
      constructor(public url: string) {}
    }
    vi.stubGlobal('EventSource', Events);
    const fetcher = vi.fn(async () => ({ ok: true, json: async () => ({}) })) as any;
    const api = createRemoteApi(fetcher);
    await api.snapshot();
    await api.saveHost({ id: 'h', name: '远端', mode: 'managed', sshAlias: 'host' });
    await api.readSession('s');
    expect(api.artifactUrl('c', 'a')).not.toContain('revision');
    const stop = api.events(() => {}, () => {});
    stop();
    const fail = createRemoteApi(vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })) as any);
    await expect(fail.status()).rejects.toMatchObject({ code: 'REMOTE_ERROR' });
  });
});
