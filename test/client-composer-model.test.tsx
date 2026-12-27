// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { StudioData } from '../src/shared/types';
import { setUiConversation, uiSnapshot } from './client-support';
import { TEST_REASONING_MODEL, TEST_TEXT_MODEL } from './deterministic-model';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

const CATALOG = {
  available: true,
  providers: [{
    id: 'test',
    name: '测试服务',
    models: [{
      id: 'deterministic',
      name: '测试模型',
      reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'high' },
    }, {
      id: 'alternate',
      name: '备选模型',
      reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'low' },
    }],
  }],
  default: { provider: 'test', model: 'deterministic', reasoningEffort: 'high' },
  failures: [],
};

function modelSnapshot(model: any = { ...TEST_REASONING_MODEL }, overrides: Record<string, any> = {}): StudioData {
  const snapshot = uiSnapshot();
  const role = snapshot.roles.find(item => item.id === 'role-llm-research')!;
  role.model = model;
  role.skillIds = ['skill_2cd28bd76430'];
  setUiConversation(snapshot, {
    botId: 'role-llm-research', sessionId: '', agentPreset: null, ...overrides,
  });
  return snapshot;
}

function setup(snapshot = modelSnapshot(), catalog: any = CATALOG) {
  const runAction = vi.fn(async (type: string) => {
    if (type === 'model.catalog') return { snapshot, result: catalog };
    return { snapshot, result: {} };
  });
  const view = render(
    <C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />,
  );
  return { view, snapshot, runAction };
}

function modelTrigger(name: string | RegExp = /^本次会话模型：/) {
  return screen.getByRole('button', { name }) as HTMLButtonElement;
}

function openRoot() {
  fireEvent.click(modelTrigger());
  return screen.getByRole('menu', { name: '本次会话模型设置' });
}

async function openModelPane() {
  const menu = openRoot();
  fireEvent.click(within(menu).getByRole('menuitem', { name: /^模型/ }));
  return menu;
}

async function openEffortPane() {
  const menu = openRoot();
  await within(menu).findByRole('menuitem', { name: /^推理等级/ });
  fireEvent.click(within(menu).getByRole('menuitem', { name: /^推理等级/ }));
  return menu;
}

describe('CreatePage header context · conversation model picker and Skill summary', () => {
  it('shows the selected Bot default model and a bound-Skills summary outside the composer', () => {
    const { view } = setup();
    expect(modelTrigger('本次会话模型：测试模型 · High').disabled).toBe(false);
    expect(screen.getByText('模型')).toBeTruthy();
    expect(screen.getByText('Skill')).toBeTruthy();
    const skills = [...view.container.querySelectorAll('.cs-composerSkill')].map(node => node.textContent);
    expect(skills).toEqual(['链接深读 · 小红书图文']);
    expect(screen.queryByText('未绑定 Skill')).toBeNull();
    const summary = view.container.querySelector('.cs-contextSkillSummary') as HTMLElement;
    expect(summary.getAttribute('aria-label')).toBe('查看已绑定 Skill：1 个');
    const details = summary.closest('details') as HTMLDetailsElement;
    expect(screen.getByLabelText('当前 Bot 上下文').contains(summary)).toBe(true);
    expect(view.container.querySelector('form')?.contains(summary)).toBe(false);
    expect(details.open).toBe(false);
    fireEvent.click(summary);
    expect(details.open).toBe(true);
  });

  it('shows the empty-Skill message and a custom conversation override', () => {
    const snapshot = modelSnapshot();
    snapshot.roles.find(role => role.id === 'role-llm-research')!.skillIds = [];
    setUiConversation(snapshot, {
      botId: 'role-llm-research', sessionId: '', agentPreset: null,
      modelOverride: { mode: 'custom', model: { provider: 'other', model: 'legacy', label: '旧模型', reasoningEffort: 'max', reasoningLabel: 'Max' } },
    });
    setup(snapshot);
    expect(modelTrigger('本次会话模型：旧模型 · Max')).toBeTruthy();
    expect(screen.getByText('未绑定 Skill')).toBeTruthy();
  });

  it('handles a DSH-default Bot, loading state and catalog entries without display names', async () => {
    let resolveCatalog: (value: any) => void = () => {};
    const pendingCatalog = new Promise(resolve => { resolveCatalog = resolve; });
    const snapshot = modelSnapshot(null);
    const runAction = vi.fn(async (type: string) => {
      if (type === 'model.catalog') return pendingCatalog;
      return { snapshot, result: {} };
    });
    render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);
    expect(modelTrigger('本次会话模型：跟随 DSH 默认模型')).toBeTruthy();
    const menu = openRoot();
    expect(within(menu).getByText('Bot 默认：跟随 DSH 默认模型')).toBeTruthy();
    fireEvent.click(within(menu).getByRole('menuitem', { name: /^模型/ }));
    expect(within(menu).getByText(/读取模型目录/)).toBeTruthy();
    resolveCatalog({
      snapshot,
      result: {
        available: true, default: null, failures: [],
        providers: [{ id: 'p', models: [{ id: 'm' }] }],
      },
    });
    const option = await within(menu).findByRole('menuitemradio', { name: 'm' });
    expect(within(menu).getByRole('group', { name: 'p' })).toBeTruthy();
    fireEvent.click(option);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'conversation.model.set',
      { conversationId: 'conversation-1', model: { provider: 'p', model: 'm', label: 'm' } },
      '本次会话模型已更新。',
    ));
  });

  it('falls back to model and effort ids, shows model-default reasoning, and toggles the menu from the trigger', async () => {
    const snapshot = modelSnapshot({ provider: 'local', model: 'mini', label: '', reasoningEffort: 'low' });
    const { runAction } = setup(snapshot);
    expect(modelTrigger('本次会话模型：mini · low')).toBeTruthy();
    let menu = openRoot();
    expect(within(menu).getByText('Bot 默认：mini · low')).toBeTruthy();
    fireEvent.click(modelTrigger());
    expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull();
    cleanup();

    const catalog = {
      available: true,
      providers: [{
        id: 'test', name: '测试服务',
        models: [{ id: 'deterministic', name: '测试模型', reasoning: { efforts: [{ id: 'low' }] } }],
      }],
      default: null, failures: [],
    };
    const second = setup(modelSnapshot(TEST_TEXT_MODEL), catalog);
    menu = openRoot();
    const effortRow = await within(menu).findByRole('menuitem', { name: /^推理等级/ });
    expect(effortRow.textContent).toContain('模型默认');
    fireEvent.click(effortRow);
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'low' }));
    await waitFor(() => expect(second.runAction).toHaveBeenCalledWith(
      'conversation.model.set',
      { conversationId: 'conversation-1', model: { provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'low', reasoningLabel: 'low' } },
      '本次会话模型已更新。',
    ));
    expect(runAction.mock.calls.some(call => call[0] === 'conversation.model.set')).toBe(false);
  });

  it('opens from the composer, loads the catalog and saves a chosen model immediately', async () => {
    const { runAction } = setup(modelSnapshot(TEST_TEXT_MODEL));
    const menu = await openModelPane();
    expect(await within(menu).findByRole('group', { name: '测试服务' })).toBeTruthy();
    const option = await within(menu).findByRole('menuitemradio', { name: '备选模型' });
    expect(option.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(option);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'conversation.model.set',
      { conversationId: 'conversation-1', model: { provider: 'test', model: 'alternate', label: '备选模型' } },
      '本次会话模型已更新。',
    ));
    await waitFor(() => expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull());
  });

  it('saves model default and explicit reasoning efforts, including back navigation and no-op selections', async () => {
    const { runAction } = setup();
    let menu = openRoot();
    const effortRow = await within(menu).findByRole('menuitem', { name: /^推理等级/ });
    expect(effortRow.textContent).toContain('High');
    fireEvent.click(effortRow);
    expect(within(menu).getByRole('menuitemradio', { name: 'High' }).getAttribute('aria-checked')).toBe('true');
    expect(within(menu).getByRole('menuitemradio', { name: 'Low' }).getAttribute('aria-checked')).toBe('false');
    expect(within(menu).getByRole('menuitemradio', { name: '模型默认推理等级' }).getAttribute('aria-checked')).toBe('false');

    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'Low' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'conversation.model.set',
      { conversationId: 'conversation-1', model: { provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'low', reasoningLabel: 'Low' } },
      expect.any(String),
    ));
    await waitFor(() => expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull());

    runAction.mockClear();
    menu = await openEffortPane();
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '模型默认推理等级' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'conversation.model.set',
      { conversationId: 'conversation-1', model: { provider: 'test', model: 'deterministic', label: '测试模型' } },
      expect.any(String),
    ));
    await waitFor(() => expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull());

    runAction.mockClear();
    menu = await openEffortPane();
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'High' }));
    expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull();
    expect(runAction.mock.calls.some(call => call[0] === 'conversation.model.set')).toBe(false);

    runAction.mockClear();
    menu = await openModelPane();
    await within(menu).findByRole('menuitemradio', { name: '测试模型' });
    fireEvent.click(within(menu).getByRole('menuitem', { name: '返回模型设置' }));
    expect(within(menu).getByRole('menuitem', { name: /^模型/ })).toBeTruthy();
    fireEvent.click(within(menu).getByRole('menuitem', { name: /^模型/ }));
    await within(menu).findByRole('menuitemradio', { name: '测试模型' });
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '测试模型' }));
    expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull();
    expect(runAction.mock.calls.some(call => call[0] === 'conversation.model.set')).toBe(false);

    runAction.mockClear();
    menu = await openModelPane();
    await within(menu).findByRole('menuitemradio', { name: '测试模型' });
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '跟随 DSH 默认模型' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'conversation.model.set',
      { conversationId: 'conversation-1', model: null },
      expect.any(String),
    ));
    await waitFor(() => expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull());
  });

  it('shows the Bot default and resets an override to it', async () => {
    const snapshot = modelSnapshot(TEST_REASONING_MODEL, {
      modelOverride: { mode: 'custom', model: { provider: 'other', model: 'legacy', label: '旧模型', reasoningLabel: 'Max' } },
    });
    const { runAction } = setup(snapshot);
    const menu = await openRoot();
    expect(within(menu).getByText('Bot 默认：测试模型 · High')).toBeTruthy();
    fireEvent.click(within(menu).getByRole('button', { name: '使用 Bot 默认' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'conversation.model.set',
      { conversationId: 'conversation-1' },
      '本次会话模型已更新。',
    ));
  });

  it('renders an explicit DSH-default override and falls back for an empty catalog group', async () => {
    const snapshot = modelSnapshot(TEST_REASONING_MODEL, { modelOverride: { mode: 'default' } });
    const { runAction } = setup(snapshot);
    expect(modelTrigger('本次会话模型：跟随 DSH 默认模型')).toBeTruthy();
    let menu = openRoot();
    expect(await within(menu).findByText('Bot 默认：测试模型 · High')).toBeTruthy();
    fireEvent.click(within(menu).getByRole('button', { name: '使用 Bot 默认' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'conversation.model.set', { conversationId: 'conversation-1' }, '本次会话模型已更新。',
    ));
    cleanup();

    const legacySnapshot = modelSnapshot({ provider: 'legacy', model: 'old', label: '旧模型' });
    const legacyRun = vi.fn(async (type: string) => ({
      snapshot: legacySnapshot,
      result: type === 'model.catalog'
        ? { available: true, providers: [{ id: 'legacy', name: '旧服务', models: [] }], default: null, failures: [] }
        : {},
    }));
    render(<C.CreatePage snapshot={legacySnapshot} runAction={legacyRun} onOpenSession={vi.fn()} />);
    menu = await openModelPane();
    expect(within(menu).getByRole('menuitemradio', { name: '旧模型' })).toBeTruthy();
  });

  it('closes the model pane without saving when DSH default is already the current route', async () => {
    const { runAction } = setup(modelSnapshot(null));
    const menu = await openModelPane();
    await within(menu).findByRole('menuitemradio', { name: '测试模型' });
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '跟随 DSH 默认模型' }));
    expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull();
    expect(runAction.mock.calls.some(call => call[0] === 'conversation.model.set')).toBe(false);
  });

  it('keeps the menu open and re-enables choices when the model save is rejected', async () => {
    const snapshot = modelSnapshot(TEST_TEXT_MODEL);
    let rejectSave: (value: null) => void = () => {};
    const pendingSave = new Promise<null>(resolve => { rejectSave = resolve; });
    const runAction = vi.fn(async (type: string) => {
      if (type === 'model.catalog') return { snapshot, result: CATALOG };
      if (type === 'conversation.model.set') return pendingSave;
      return { snapshot, result: {} };
    });
    render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);
    const menu = await openModelPane();
    const option = await within(menu).findByRole('menuitemradio', { name: '备选模型' });
    fireEvent.click(option);
    await waitFor(() => expect(modelTrigger('本次会话模型：测试模型').disabled).toBe(true));
    expect((within(menu).getByRole('menuitemradio', { name: '备选模型' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(menu, { key: 'Escape' });
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    rejectSave(null);
    await waitFor(() => expect((within(menu).getByRole('menuitem', { name: /^模型/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(within(menu).getByRole('menuitem', { name: /^模型/ }));
    await waitFor(() => expect((within(menu).getByRole('menuitemradio', { name: '备选模型' }) as HTMLButtonElement).disabled).toBe(false));
    expect(modelTrigger('本次会话模型：测试模型').disabled).toBe(false);
  });

  it('supports arrow navigation, pane escape, outside dismissal and busy lockout', async () => {
    const { view, snapshot, runAction } = setup();
    const trigger = modelTrigger();
    trigger.focus();
    const menu = openRoot();
    await within(menu).findByRole('menuitem', { name: /^推理等级/ });
    const modelRow = within(menu).getByRole('menuitem', { name: /^模型/ });
    const effortRow = within(menu).getByRole('menuitem', { name: /^推理等级/ });

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(modelRow);
    fireEvent.keyDown(modelRow, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(effortRow);
    fireEvent.keyDown(effortRow, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(modelRow);
    fireEvent.keyDown(modelRow, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(effortRow);

    fireEvent.click(modelRow);
    expect(await within(menu).findByRole('menuitemradio', { name: '跟随 DSH 默认模型' })).toBeTruthy();
    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(within(menu).getByRole('menuitem', { name: /^模型/ })).toBeTruthy();
    expect(document.activeElement).toBe(trigger);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull();
    expect(document.activeElement).toBe(trigger);

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(trigger);

    const opened = openRoot();
    fireEvent.mouseDown(opened);
    expect(screen.getByRole('menu', { name: '本次会话模型设置' })).toBeTruthy();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull();
    openRoot();
    fireEvent.touchStart(document.body);
    expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull();

    view.rerender(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} busy />);
    expect(modelTrigger('本次会话模型：测试模型 · High').disabled).toBe(true);
  });

  it('locks the model once the conversation has started and keeps the lock hint title', () => {
    const { runAction } = setup(modelSnapshot(TEST_REASONING_MODEL, { sessionId: 'started-session', agentPreset: 'writer' }));
    const trigger = modelTrigger('本次会话模型：测试模型 · High');
    expect(trigger.disabled).toBe(true);
    expect(trigger.getAttribute('title')).toContain('对话已开始，模型已锁定');
    fireEvent.click(trigger);
    expect(screen.queryByRole('menu', { name: '本次会话模型设置' })).toBeNull();
    expect(runAction).not.toHaveBeenCalledWith('model.catalog');
  });

  it('surfaces catalog failures, retries successfully and reports an empty catalog', async () => {
    const snapshot = modelSnapshot(TEST_TEXT_MODEL);
    let calls = 0;
    const runAction = vi.fn(async (type: string) => {
      if (type !== 'model.catalog') return { snapshot, result: {} };
      calls += 1;
      return calls === 1
        ? { snapshot, result: { available: false, providers: [], default: null, failures: [{ name: '测试服务', message: '凭据不可用' }] } }
        : { snapshot, result: CATALOG };
    });
    const view = render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);
    let menu = await openModelPane();
    expect(await within(menu).findByText(/无法读取 DSH 模型目录。 测试服务：凭据不可用/)).toBeTruthy();
    fireEvent.click(within(menu).getByRole('button', { name: '重试' }));
    expect(await within(menu).findByRole('menuitemradio', { name: '测试模型' })).toBeTruthy();
    expect(calls).toBe(2);
    view.unmount();

    cleanup();
    const empty = vi.fn(async (type: string) => ({
      snapshot,
      result: type === 'model.catalog' ? { available: true, providers: [], default: null, failures: [] } : {},
    }));
    render(<C.CreatePage snapshot={snapshot} runAction={empty} onOpenSession={vi.fn()} />);
    menu = await openModelPane();
    expect(await within(menu).findByText('DSH 当前没有可用模型。仍可选择跟随 DSH 默认模型。')).toBeTruthy();
  });

  it('reports a malformed catalog reply and an unavailable catalog without failure details', async () => {
    const snapshot = modelSnapshot();
    let call = 0;
    const runAction = vi.fn(async (type: string) => {
      if (type !== 'model.catalog') return { snapshot, result: {} };
      call += 1;
      return call === 1
        ? { snapshot, result: null }
        : { snapshot, result: { available: false, providers: [] } };
    });
    const view = render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);
    let menu = await openModelPane();
    expect(await within(menu).findByText('无法读取 DSH 模型目录。仍可选择跟随 DSH 默认模型。')).toBeTruthy();
    view.unmount();
    cleanup();
    render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);
    menu = await openModelPane();
    expect(await within(menu).findByText('无法读取 DSH 模型目录。仍可选择跟随 DSH 默认模型。')).toBeTruthy();
  });

  it('surfaces a saved model that fell out of the catalog and handles a rejected catalog request', async () => {
    const legacy = modelSnapshot({ provider: 'legacy', model: 'old-model', label: '旧模型', reasoningEffort: 'max', reasoningLabel: 'Max' });
    let menu = await openModelPaneFor(legacy, CATALOG);
    expect(modelTrigger('本次会话模型：旧模型 · Max')).toBeTruthy();
    expect(within(menu).getByRole('group', { name: '当前配置' })).toBeTruthy();
    expect(within(menu).getByRole('menuitemradio', { name: '旧模型' }).getAttribute('aria-checked')).toBe('true');
    expect((await within(menu).findByRole('menuitemradio', { name: '测试模型' })).getAttribute('aria-checked')).toBe('false');
    cleanup();

    const snapshot = modelSnapshot();
    const rejecting = vi.fn(async (type: string) => {
      if (type === 'model.catalog') throw new Error('目录请求失败');
      return { snapshot, result: {} };
    });
    render(<C.CreatePage snapshot={snapshot} runAction={rejecting} onOpenSession={vi.fn()} />);
    menu = await openModelPane();
    expect(await within(menu).findByText('无法读取 DSH 模型目录。仍可选择跟随 DSH 默认模型。')).toBeTruthy();
  });
});

async function openModelPaneFor(snapshot: StudioData, catalog: any) {
  const runAction = vi.fn(async (type: string) => ({
    snapshot,
    result: type === 'model.catalog' ? catalog : {},
  }));
  render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} />);
  return openModelPane();
}
