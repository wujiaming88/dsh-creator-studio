import { afterEach, describe, expect, it, vi } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createRemoteRuntimeHandler } from '../src/host/remote/server';

const cleanup: Array<() => Promise<void>> = [];
afterEach(async () => { await Promise.all(cleanup.splice(0).map(fn => fn())); });

async function fixture(admit: any = () => ({ peer: { principal: { kind: 'owner' } } })) {
  const calls: any[] = [];
  const coordinator: any = {
    sessionState: vi.fn(async (sessionId: string) => { calls.push(['state', sessionId]); if (sessionId === 'missing') throw Object.assign(new Error('找不到会话'), { code: 'NOT_FOUND' }); return { running: true, queue: [], pendingInput: [] }; }),
    sessionEvents: vi.fn(async (sessionId: string, beforeSeq?: number, maxMessages?: number) => { calls.push(['events', sessionId, beforeSeq, maxMessages]); return { records: [], hasMore: false }; }),
    followSession: async function* (sessionId: string, signal?: AbortSignal) { calls.push(['follow', sessionId]); yield { type: 'snapshot', sessionId, records: [] }; if (!signal?.aborted) await new Promise<void>(resolve => signal?.addEventListener('abort', () => resolve(), { once: true })); },
    interactionStream: async function* (signal?: AbortSignal) { yield { type: 'interaction', interaction: { eventId: 'e1' } }; if (!signal?.aborted) await new Promise<void>(resolve => signal?.addEventListener('abort', () => resolve(), { once: true })); },
    updateQueue: vi.fn(async (sessionId: string, itemId: string, action: any) => { calls.push(['queue', sessionId, itemId, action]); return { accepted: true }; }),
    answerInteraction: vi.fn(async (eventId: string, outcome: any, decisionId: string) => { calls.push(['answer', eventId, outcome, decisionId]); return { settled: true }; }),
    runtimes: vi.fn(async () => ({ defaultRuntimeId: 'dsh', runtimes: [{ id: 'dsh' }] })),
    prepareRuntime: vi.fn(async (runtime: string, confirmed: boolean) => { calls.push(['prepare', runtime, confirmed]); return { id: runtime, available: true, prepared: true }; }),
    capabilities: vi.fn(async () => ({ protocol: 1 })),
    snapshot: vi.fn(async () => ({ data: {} })),
    action: vi.fn(async (command: any) => ({ receipt: { status: 'committed' }, command })),
    deploy: vi.fn(async () => ({})),
    operation: vi.fn(async (id: string) => ({ operationId: id })),
    modelConfig: vi.fn(async () => ({ available: true })),
    configureModel: vi.fn(async () => ({})),
    setDefaultModel: vi.fn(async () => ({})),
  };
  const server = http.createServer(createRemoteRuntimeHandler(coordinator, { admit } as any));
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  cleanup.push(() => new Promise<void>(resolve => { server.closeAllConnections(); server.close(() => resolve()); }));
  const base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/creator-studio/runtime';
  async function request(path: string, init: RequestInit = {}) {
    const response = await fetch(base + path, init);
    const text = await response.text();
    let body: any; try { body = JSON.parse(text); } catch { body = text; }
    return { response, body };
  }
  const post = (path: string, body: unknown) => request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  async function firstSse(path: string) {
    const abort = new AbortController();
    const response = await fetch(base + path, { signal: abort.signal });
    const reader = response.body!.getReader();
    const first = await reader.read();
    abort.abort();
    await reader.cancel().catch(() => {});
    return { response, text: new TextDecoder().decode(first.value) };
  }
  return { coordinator, calls, base, request, post, firstSse };
}

describe('remote runtime ACP routes', () => {
  it('serves runtimes and prepares a runtime only with explicit confirmation', async () => {
    const f = await fixture();
    expect(await f.request('/runtimes')).toMatchObject({ response: { status: 200 }, body: { defaultRuntimeId: 'dsh' } });
    expect(await f.post('/runtime/prepare', { runtime: 'codex' })).toMatchObject({ response: { status: 400 }, body: { error: { code: 'CONFIRMATION_REQUIRED' } } });
    expect(await f.post('/runtime/prepare', { runtime: 'codex', confirmed: true })).toMatchObject({ response: { status: 200 }, body: { id: 'codex', available: true, prepared: true } });
    expect(f.coordinator.prepareRuntime).toHaveBeenCalledWith('codex', true);
    expect(await f.post('/runtime/prepare', { confirmed: true })).toMatchObject({ response: { status: 400 }, body: { error: { code: 'VALIDATION_ERROR' } } });
    expect(await f.post('/runtimes', {})).toMatchObject({ response: { status: 405 } });
    expect(await f.request('/runtime/prepare')).toMatchObject({ response: { status: 405 } });
  });

  it('validates session state, history and queue requests', async () => {
    const f = await fixture();
    expect(await f.request('/session/state')).toMatchObject({ response: { status: 400 }, body: { error: { code: 'INVALID_REQUEST' } } });
    expect(await f.post('/session/state', {})).toMatchObject({ response: { status: 405 } });
    expect(await f.request('/session/state?sessionId=s1')).toMatchObject({ response: { status: 200 }, body: { running: true, queue: [], pendingInput: [] } });
    expect(f.coordinator.sessionState).toHaveBeenCalledWith('s1');
    expect(await f.request('/session/events?sessionId=s1')).toMatchObject({ response: { status: 200 }, body: { records: [], hasMore: false } });
    expect(f.coordinator.sessionEvents).toHaveBeenLastCalledWith('s1', undefined, undefined);
    expect(await f.request('/session/events?sessionId=s1&beforeSeq=5&maxMessages=10')).toMatchObject({ response: { status: 200 } });
    expect(f.coordinator.sessionEvents).toHaveBeenLastCalledWith('s1', 5, 10);
    expect(await f.request('/session/events?sessionId=s1&beforeSeq=-1')).toMatchObject({ response: { status: 400 }, body: { error: { code: 'VALIDATION_ERROR' } } });
    expect(await f.request('/session/events?sessionId=s1&beforeSeq=abc')).toMatchObject({ response: { status: 400 }, body: { error: { code: 'VALIDATION_ERROR' } } });
    expect(await f.request('/session/events?sessionId=s1&maxMessages=1001')).toMatchObject({ response: { status: 413 }, body: { error: { code: 'LIMIT' } } });
    expect(await f.request('/session/events')).toMatchObject({ response: { status: 400 }, body: { error: { code: 'INVALID_REQUEST' } } });
    expect(await f.post('/session/events', {})).toMatchObject({ response: { status: 405 } });
    expect(await f.post('/session/queue', { sessionId: 's1', itemId: 'i1', action: { kind: 'steer' } })).toMatchObject({ response: { status: 200 }, body: { accepted: true } });
    expect(f.coordinator.updateQueue).toHaveBeenCalledWith('s1', 'i1', { kind: 'steer' });
    expect(await f.post('/session/queue', { sessionId: 's1', itemId: 'i1', action: { kind: 'other' } })).toMatchObject({ response: { status: 400 }, body: { error: { code: 'VALIDATION_ERROR' } } });
    expect(await f.post('/session/queue', { sessionId: 's1', action: { kind: 'remove' } })).toMatchObject({ response: { status: 400 }, body: { error: { code: 'VALIDATION_ERROR' } } });
    expect(await f.request('/session/queue')).toMatchObject({ response: { status: 405 } });
  });

  it('answers permission interactions with validation and method guards', async () => {
    const f = await fixture();
    expect(await f.post('/interaction/answer', { eventId: 'e1', outcome: 'allowed-once', decisionId: 'd1' })).toMatchObject({ response: { status: 200 }, body: { settled: true } });
    expect(f.coordinator.answerInteraction).toHaveBeenCalledWith('e1', 'allowed-once', 'd1');
    expect(await f.post('/interaction/answer', { eventId: 'e1', outcome: 'allowed-once' })).toMatchObject({ response: { status: 400 }, body: { error: { code: 'VALIDATION_ERROR' } } });
    expect(await f.post('/interaction/answer', { decisionId: 'd1', outcome: 'rejected' })).toMatchObject({ response: { status: 400 }, body: { error: { code: 'VALIDATION_ERROR' } } });
    expect(await f.request('/interaction/answer')).toMatchObject({ response: { status: 405 } });
    expect(await f.post('/interactions', {})).toMatchObject({ response: { status: 405 } });
  });

  it('streams session follow snapshots as SSE after session admission', async () => {
    const f = await fixture();
    expect(await f.request('/session/follow')).toMatchObject({ response: { status: 400 }, body: { error: { code: 'INVALID_REQUEST' } } });
    expect(await f.request('/session/follow?sessionId=missing')).toMatchObject({ response: { status: 404 }, body: { error: { code: 'NOT_FOUND' } } });
    expect(await f.post('/session/follow?sessionId=s1', {})).toMatchObject({ response: { status: 405 } });
    const { response, text } = await f.firstSse('/session/follow?sessionId=s1');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(text).toContain('retry: 1000');
    expect(text).toContain('data: ');
    expect(text).toContain('"type":"snapshot"');
    expect(f.coordinator.sessionState).toHaveBeenCalledWith('s1');
    expect(f.calls.some(call => call[0] === 'follow' && call[1] === 's1')).toBe(true);
  });

  it('streams interaction events as SSE and enforces owner admission', async () => {
    const f = await fixture();
    const { response, text } = await f.firstSse('/interactions');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(text).toContain('retry: 1000');
    expect(text).toContain('"type":"interaction"');
    const rejected = await fixture(() => ({ rejection: 401 }));
    expect(await rejected.request('/interactions')).toMatchObject({ response: { status: 401 } });
    const forbidden = await fixture(() => ({ peer: { principal: { kind: 'guest' } } }));
    expect(await forbidden.request('/runtimes')).toMatchObject({ response: { status: 403 }, body: { error: { code: 'FORBIDDEN' } } });
    const noAdmission = await fixture(null);
    expect(await noAdmission.request('/runtimes')).toMatchObject({ response: { status: 401 } });
  });
});