import { afterEach, describe, expect, it } from 'vitest';
import { makeStudioFixture, type StudioFixture } from './support';
import { StudioEngine } from '../src/host/studio';
import { configureTestModel } from './deterministic-model';

const fixtures: StudioFixture[] = [];
afterEach(async () => { await Promise.all(fixtures.splice(0).map(item => item.cleanup())); });
async function fixture(): Promise<StudioFixture> { const item = await makeStudioFixture(); fixtures.push(item); return item; }
const catalog = {
  defaultRuntimeId: 'dsh' as const,
  runtimes: [
    { id: 'dsh' as const, name: 'DSH', available: true, prepared: true },
    { id: 'codex' as const, name: 'Codex', available: true, prepared: true, models: [{ id: 'm1', name: 'Model 1' }, { id: 'm2', name: 'Model 2' }], efforts: [{ id: 'low' }, { id: 'high' }], modes: [{ id: 'workspace-write' }], defaultModelId: 'm1', defaultEffort: 'low', defaultMode: 'workspace-write' },
    { id: 'claude-code' as const, name: 'Claude Code', available: false, prepared: false, message: '尚未准备 Claude Code 运行时；请在远端配置页准备。' },
  ],
};
async function act(engine: StudioEngine, type: string, payload: Record<string, unknown> = {}) { return (await engine.dispatch({ type, payload })).result; }

describe('session-level execution runtime selection', () => {
  it('sets Codex defaults/options on a draft, falls back to first option, and clears runtime config when returning to DSH', async () => {
    const f = await fixture(); const engine = new StudioEngine({ rootDir: f.dir, llm: { catalog: async () => ({ available: true, providers: [], default: { provider: 'p', model: 'm' }, failures: [] }) } as any, agentSessions: f.sessions, attachments: f.attachments, runtimeCatalog: async () => catalog, runtime: { allowPresetSelection: true }, now: () => Date.parse('2026-03-03T08:00:00.000Z') });
    try {
      const created = await act(engine, 'conversation.create') as any; const id = created.conversationId;
      expect((await engine.snapshot()).runtimeCatalog?.runtimes.map(item => item.id)).toEqual(['dsh', 'codex', 'claude-code']);
      await expect(act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'nope' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      await expect(act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'claude-code' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
      await expect(act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'codex', model: 'nope' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      await expect(act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'codex', reasoningEffort: 'nope' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      const chosen = await act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'codex' }) as any;
      expect(chosen).toMatchObject({ runtime: 'codex', runtimeConfig: { model: 'm1', reasoningEffort: 'low', mode: 'workspace-write' } });
      const tuned = await act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'codex', model: 'm2', reasoningEffort: 'high' }) as any;
      expect(tuned.runtimeConfig).toMatchObject({ model: 'm2', reasoningEffort: 'high', mode: 'workspace-write' });
      await expect(act(engine, 'conversation.model.set', { conversationId: id, model: null })).rejects.toMatchObject({ code: 'INVALID_STATE' });
      await expect(act(engine, 'conversation.preset.set', { conversationId: id, agentPreset: 'standard' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
      const back = await act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'dsh' }) as any;
      expect(back).toEqual({ conversationId: id, runtime: 'dsh', runtimeConfig: null });
      expect((await engine.snapshot()).conversations.find(item => item.id === id)?.runtimeConfig).toBeUndefined();
      await act(engine, 'conversation.bot.set', { conversationId: id, botId: 'role-llm-research' });
      const saved = await act(engine, 'conversation.model.set', { conversationId: id, model: null }) as any;
      expect(saved.modelOverride).toEqual({ mode: 'default' });
      const again = await act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'codex' }) as any;
      expect(again.runtimeConfig).toMatchObject({ model: 'm1', reasoningEffort: 'low' });
    } finally { engine.close(); }
  });

  it('locks the runtime after the conversation starts and rejects archived conversations', async () => {
    const f = await fixture(); const engine = new StudioEngine({ rootDir: f.dir, llm: { catalog: async () => ({ available: true, providers: [], default: { provider: 'p', model: 'm' }, failures: [] }) } as any, agentSessions: f.sessions, attachments: f.attachments, runtimeCatalog: async () => catalog, runtime: { allowPresetSelection: true }, now: () => Date.parse('2026-03-03T08:00:00.000Z') });
    try {
      const created = await act(engine, 'conversation.create') as any; const id = created.conversationId;
      const bot = await act(engine, 'conversation.bot.set', { conversationId: id, botId: 'role-llm-research' }) as any; expect(bot.botId).toBe('role-llm-research');
      await act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'codex' });
      await configureTestModel(engine, 'role-llm-research');
      await act(engine, 'conversation.chat', { conversationId: id, text: 'hello' });
      await expect(act(engine, 'conversation.runtime.set', { conversationId: id, runtime: 'codex' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
      const archived = await act(engine, 'conversation.create') as any; const aid = archived.conversationId;
      await act(engine, 'conversation.archive', { conversationId: aid });
      await expect(act(engine, 'conversation.runtime.set', { conversationId: aid, runtime: 'codex' })).rejects.toMatchObject({ code: 'INVALID_STATE' });
    } finally { engine.close(); }
  });

  it('requires a runtime catalog provider for ACP selection and reports unknown runtime ids', async () => {
    const f = await fixture(); const noProvider = new StudioEngine({ rootDir: f.dir, llm: { catalog: async () => ({ available: true, providers: [], default: { provider: 'p', model: 'm' }, failures: [] }) } as any, agentSessions: f.sessions, attachments: f.attachments, now: () => Date.parse('2026-03-03T08:00:00.000Z') });
    try {
      const created = await act(noProvider, 'conversation.create') as any; const id = created.conversationId;
      await expect(act(noProvider, 'conversation.runtime.set', { conversationId: id, runtime: 'codex' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
      expect((await noProvider.snapshot()).runtimeCatalog).toBeUndefined();
    } finally { noProvider.close(); }
    const partial = new StudioEngine({ rootDir: f.dir, llm: { catalog: async () => ({ available: true, providers: [], default: { provider: 'p', model: 'm' }, failures: [] }) } as any, agentSessions: f.sessions, attachments: f.attachments, runtimeCatalog: async () => ({ defaultRuntimeId: 'dsh', runtimes: [{ id: 'dsh', name: 'DSH', available: true, prepared: true }] }), now: () => Date.parse('2026-03-03T08:00:00.000Z') });
    try {
      const created = await act(partial, 'conversation.create') as any; const id = created.conversationId;
      await expect(act(partial, 'conversation.runtime.set', { conversationId: id, runtime: 'codex' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    } finally { partial.close(); }
  });
});