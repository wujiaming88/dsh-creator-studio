// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import type { StudioData } from '../src/shared/types';
import { UI_NOW, uiSnapshot, setUiMainConversation } from './client-support';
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
    }],
  }],
  default: { provider: 'test', model: 'deterministic', reasoningEffort: 'high' },
  failures: [],
};

function modelSnapshot(model: any = { ...TEST_REASONING_MODEL }): StudioData {
  const snapshot = uiSnapshot();
  setUiMainConversation(snapshot, {
    sessionId: 'main-session', agentPreset: 'main', model,
    createdAt: UI_NOW, updatedAt: UI_NOW,
  });
  snapshot.jobs = [];
  snapshot.approvals = [];
  return snapshot;
}

function chatAccess() {
  const binding = {
    eventSource: {
      getSnapshot: () => ({ entries: [], hasMore: false }),
      subscribe: () => () => {},
    },
    session: {
      getSnapshot: () => ({ running: false, loadingOlder: false, openState: 'ready', lastAgentError: null }),
      subscribe: () => () => {},
      loadOlder: vi.fn().mockResolvedValue(undefined),
    },
  };
  return {
    retainSession: vi.fn(() => ({ ready: Promise.resolve(binding), release: vi.fn() })),
  };
}

function setup(snapshot = modelSnapshot(), catalog: any = CATALOG) {
  const runAction = vi.fn(async (type: string) => {
    if (type === 'model.catalog') return { snapshot, result: catalog };
    return { snapshot, result: {} };
  });
  const view = render(
    <C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} mainChat={chatAccess()} />,
  );
  return { view, snapshot, runAction };
}

function modelTrigger(name: string | RegExp = /^主 Bot 模型：/) {
  return screen.getByRole('button', { name }) as HTMLButtonElement;
}

function openRoot() {
  fireEvent.click(modelTrigger());
  return screen.getByRole('menu', { name: '主 Bot 模型设置' });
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

describe('CreatePage composer · main Bot model picker', () => {
  it('opens from the composer, loads the catalog and saves a chosen model immediately', async () => {
    const { runAction } = setup(modelSnapshot(null));
    expect(modelTrigger('主 Bot 模型：跟随 DSH 默认模型').disabled).toBe(false);

    const menu = await openModelPane();
    expect(within(menu).getByRole('menuitemradio', { name: '跟随 DSH 默认模型' }).getAttribute('aria-checked')).toBe('true');
    expect(await within(menu).findByRole('group', { name: '测试服务' })).toBeTruthy();
    const option = within(menu).getByRole('menuitemradio', { name: '测试模型' });
    expect(option.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(option);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'main.model.save',
      { model: { provider: 'test', model: 'deterministic', label: '测试模型' } },
      '主 Bot 模型配置已保存，下次主 Bot 轮次生效。',
    ));
    await waitFor(() => expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull());

    runAction.mockClear();
    await openModelPane();
    fireEvent.click(within(screen.getByRole('menu', { name: '主 Bot 模型设置' })).getByRole('menuitemradio', { name: '跟随 DSH 默认模型' }));
    expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull();
    expect(runAction.mock.calls.some(call => call[0] === 'main.model.save')).toBe(false);
  });

  it('allows choosing a model on a fresh seed before the first message creates a session', async () => {
    const snapshot = uiSnapshot();
    snapshot.mainConversations = [];
    snapshot.activeMainConversationId = null;
    snapshot.jobs = [];
    snapshot.approvals = [];
    const runAction = vi.fn(async (type: string) => {
      if (type === 'model.catalog') return { snapshot, result: CATALOG };
      return { snapshot, result: { model: { provider: 'test', model: 'deterministic', label: '测试模型' }, applied: false } };
    });
    render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} mainChat={chatAccess()} />);
    const trigger = modelTrigger('主 Bot 模型：跟随 DSH 默认模型');
    expect(trigger.disabled).toBe(false);
    const menu = await openModelPane();
    const option = await within(menu).findByRole('menuitemradio', { name: '测试模型' });
    fireEvent.click(option);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'main.model.save',
      { model: { provider: 'test', model: 'deterministic', label: '测试模型' } },
      '主 Bot 模型配置已保存，下次主 Bot 轮次生效。',
    ));
    await waitFor(() => expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull());
  });

  it('shows the current reasoning route and saves model-default and explicit effort choices', async () => {
    const { runAction } = setup();
    expect(modelTrigger('主 Bot 模型：测试模型 · High')).toBeTruthy();

    let menu = openRoot();
    const effortRow = await within(menu).findByRole('menuitem', { name: /^推理等级/ });
    expect(effortRow.textContent).toContain('High');
    fireEvent.click(effortRow);
    expect(within(menu).getByRole('menuitemradio', { name: 'High' }).getAttribute('aria-checked')).toBe('true');
    expect(within(menu).getByRole('menuitemradio', { name: 'Low' }).getAttribute('aria-checked')).toBe('false');
    expect(within(menu).getByRole('menuitemradio', { name: '模型默认推理等级' }).getAttribute('aria-checked')).toBe('false');

    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'Low' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'main.model.save',
      { model: { provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'low', reasoningLabel: 'Low' } },
      expect.any(String),
    ));
    await waitFor(() => expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull());

    runAction.mockClear();
    menu = await openEffortPane();
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '模型默认推理等级' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'main.model.save',
      { model: { provider: 'test', model: 'deterministic', label: '测试模型' } },
      expect.any(String),
    ));
    await waitFor(() => expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull());

    runAction.mockClear();
    menu = await openEffortPane();
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: 'High' }));
    expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull();
    expect(runAction.mock.calls.some(call => call[0] === 'main.model.save')).toBe(false);

    runAction.mockClear();
    menu = await openModelPane();
    await within(menu).findByRole('menuitemradio', { name: '测试模型' });
    fireEvent.click(within(menu).getByRole('menuitem', { name: '返回模型设置' }));
    expect(within(menu).getByRole('menuitem', { name: /^模型/ })).toBeTruthy();
    fireEvent.click(within(menu).getByRole('menuitem', { name: /^模型/ }));
    await within(menu).findByRole('menuitemradio', { name: '测试模型' });
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '测试模型' }));
    expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull();
    expect(runAction.mock.calls.some(call => call[0] === 'main.model.save')).toBe(false);

    runAction.mockClear();
    menu = await openModelPane();
    await within(menu).findByRole('menuitemradio', { name: '测试模型' });
    fireEvent.click(within(menu).getByRole('menuitemradio', { name: '跟随 DSH 默认模型' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.model.save', { model: null }, expect.any(String)));
    await waitFor(() => expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull());
  });

  it('keeps the menu open and re-enables choices when the model save is rejected', async () => {
    const snapshot = modelSnapshot(null);
    let rejectSave: (value: null) => void = () => {};
    const pendingSave = new Promise<null>(resolve => { rejectSave = resolve; });
    const runAction = vi.fn(async (type: string) => {
      if (type === 'model.catalog') return { snapshot, result: CATALOG };
      if (type === 'main.model.save') return pendingSave;
      return { snapshot, result: {} };
    });
    render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} mainChat={chatAccess()} />);
    const menu = await openModelPane();
    const option = await within(menu).findByRole('menuitemradio', { name: '测试模型' });
    fireEvent.click(option);
    await waitFor(() => expect(modelTrigger('主 Bot 模型：跟随 DSH 默认模型').disabled).toBe(true));
    expect((within(menu).getByRole('menuitemradio', { name: '测试模型' }) as HTMLButtonElement).disabled).toBe(true);
    rejectSave(null);
    await waitFor(() => expect((within(screen.getByRole('menu', { name: '主 Bot 模型设置' })).getByRole('menuitemradio', { name: '测试模型' }) as HTMLButtonElement).disabled).toBe(false));
    expect(modelTrigger('主 Bot 模型：跟随 DSH 默认模型').disabled).toBe(false);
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
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(effortRow);

    fireEvent.click(modelRow);
    expect(await within(menu).findByRole('menuitemradio', { name: '跟随 DSH 默认模型' })).toBeTruthy();
    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(within(menu).getByRole('menuitem', { name: /^模型/ })).toBeTruthy();
    expect(document.activeElement).toBe(trigger);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull();
    expect(document.activeElement).toBe(trigger);

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(trigger);

    const opened = openRoot();
    fireEvent.mouseDown(opened);
    expect(screen.getByRole('menu', { name: '主 Bot 模型设置' })).toBeTruthy();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull();
    openRoot();
    fireEvent.touchStart(document.body);
    expect(screen.queryByRole('menu', { name: '主 Bot 模型设置' })).toBeNull();

    view.rerender(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} mainChat={chatAccess()} busy />);
    expect(modelTrigger('主 Bot 模型：测试模型 · High').disabled).toBe(true);
  });

  it('surfaces catalog failures, retries successfully and reports an empty catalog', async () => {
    const snapshot = modelSnapshot({ ...TEST_TEXT_MODEL });
    let calls = 0;
    const runAction = vi.fn(async (type: string) => {
      if (type !== 'model.catalog') return { snapshot, result: {} };
      calls += 1;
      return calls === 1
        ? { snapshot, result: { available: false, providers: [], default: null, failures: [{ name: '测试服务', message: '凭据不可用' }] } }
        : { snapshot, result: CATALOG };
    });
    const view = render(
      <C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} mainChat={chatAccess()} />,
    );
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
    render(<C.CreatePage snapshot={snapshot} runAction={empty} onOpenSession={vi.fn()} mainChat={chatAccess()} />);
    menu = await openModelPane();
    expect(await within(menu).findByText('DSH 当前没有可用模型。仍可选择跟随 DSH 默认模型。')).toBeTruthy();
  });

  it('surfaces a saved model that fell out of the catalog and handles a rejected catalog request', async () => {
    const legacy = modelSnapshot({ provider: 'legacy', model: 'old-model', label: '旧模型', reasoningEffort: 'max', reasoningLabel: 'Max' });
    let menu = await openModelPaneFor(legacy, CATALOG);
    expect(screen.getByRole('button', { name: '主 Bot 模型：旧模型 · Max' })).toBeTruthy();
    expect(within(menu).getByRole('group', { name: '当前配置' })).toBeTruthy();
    expect(within(menu).getByRole('menuitemradio', { name: '旧模型' }).getAttribute('aria-checked')).toBe('true');
    expect((await within(menu).findByRole('menuitemradio', { name: '测试模型' })).getAttribute('aria-checked')).toBe('false');
    cleanup();

    const snapshot = modelSnapshot({ ...TEST_TEXT_MODEL });
    const rejecting = vi.fn(async (type: string) => {
      if (type === 'model.catalog') throw new Error('目录请求失败');
      return { snapshot, result: {} };
    });
    render(<C.CreatePage snapshot={snapshot} runAction={rejecting} onOpenSession={vi.fn()} mainChat={chatAccess()} />);
    menu = await openModelPane();
    expect(await within(menu).findByText('无法读取 DSH 模型目录。仍可选择跟随 DSH 默认模型。')).toBeTruthy();
  });
});

async function openModelPaneFor(snapshot: StudioData, catalog: any) {
  const runAction = vi.fn(async (type: string) => ({
    snapshot,
    result: type === 'model.catalog' ? catalog : {},
  }));
  render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={vi.fn()} mainChat={chatAccess()} />);
  return openModelPane();
}
