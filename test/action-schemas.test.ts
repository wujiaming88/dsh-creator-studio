import { afterEach, describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { actionPayloadSchemas } from '../src/shared/action-schemas';
import { StudioEngine } from '../src/host/studio';
import { makeStudioFixture, type StudioFixture } from './support';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

async function dispatch(engine: StudioEngine, type: string, payload: unknown) {
  return engine.dispatch({ type, payload: payload as Record<string, unknown> });
}

describe('Zod action payload boundary', () => {
  it('has a schema for every StudioEngine action and only removes memory actions', async () => {
    const source = await readFile(new URL('../src/host/studio.ts', import.meta.url), 'utf8');
    const cases = [...source.matchAll(/^      case '([^']+)':$/gm)].map(match => match[1]);
    expect(cases.length).toBeGreaterThanOrEqual(20);
    expect(new Set(Object.keys(actionPayloadSchemas))).toEqual(new Set(cases));
    expect(Object.keys(actionPayloadSchemas).some(type => type.startsWith('memory.'))).toBe(false);
    expect(actionPayloadSchemas).not.toHaveProperty('channel.save');
    expect(actionPayloadSchemas).not.toHaveProperty('channel.delete');
  });

  it('rejects wrong field types with VALIDATION_ERROR before mutating state', async () => {
    const f = await fixture();
    const before = await f.engine.snapshot();
    await expect(dispatch(f.engine, 'role.save', { roleId: 42 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringContaining('操作参数格式不正确') });
    await expect(dispatch(f.engine, 'role.save', { roleId: 'role-ai-product', model: { provider: 'p', model: 'm', label: 'M', reasoningEffort: 9 } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(dispatch(f.engine, 'role.save', { roleId: 'role-ai-product', skillIds: 'not-an-array' })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(dispatch(f.engine, 'conversation.chat', { text: 42 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(dispatch(f.engine, 'conversation.model.set', { conversationId: 'missing', model: { provider: 42 } })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(dispatch(f.engine, 'attachment.add', { data: 42 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    const after = await f.engine.snapshot();
    expect(after.roles).toEqual(before.roles);
    expect(after.creations).toEqual(before.creations);
  });

  it('accepts null model and nullable/optional fields while preserving loose payload fields', async () => {
    const f = await fixture();
    const saved = await dispatch(f.engine, 'role.save', {
      roleId: 'role-ai-product',
      description: '只更新描述。',
      extraFutureField: { kept: true },
    });
    expect(saved.result).toMatchObject({ roleId: 'role-ai-product' });
    const cleared = await dispatch(f.engine, 'role.save', { roleId: 'role-ai-product', model: null });
    expect(cleared.snapshot.roles.find(role => role.id === 'role-ai-product')?.model).toBeNull();
    await dispatch(f.engine, 'conversation.create', {});
    const chosen = await dispatch(f.engine, 'conversation.bot.set', { botId: 'role-llm-research' });
    expect(chosen.snapshot.conversations[0]).toMatchObject({ botId: 'role-llm-research', sessionId: '' });
  });

  it('retains domain validation messages after the shape layer accepts a payload', async () => {
    const f = await fixture();
    await expect(dispatch(f.engine, 'role.save', { roleId: 'no-such-role', name: '不存在' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(dispatch(f.engine, 'role.delete', { roleId: 'no-such-role' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(dispatch(f.engine, 'skill.publish', { skillId: 'no-such-skill' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(dispatch(f.engine, 'memory.save', { kind: 'fact', scope: 'global', text: '不应写入' })).rejects.toMatchObject({ code: 'UNKNOWN_ACTION' });
  });
});
