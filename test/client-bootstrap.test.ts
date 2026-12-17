// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createClientPlugin, waitForNativeSession } from '../src/client/factory';
import { PLUGIN_ID } from '../src/shared/constants';
import { uiSnapshot } from './client-support';

describe('client bundle wiring', () => {
  it('registers the main page and sidebar entry through the slots service', () => {
    const registrations: any[] = [];
    const injected: string[] = [];
    const ctx = {
      slots: {
        inject(name: string, callback: () => unknown) {
          injected.push(name);
          callback();
        },
        register(options: unknown, component: unknown) {
          registrations.push({ options, component });
          return () => {};
        },
      },
    };
    const plugin = createClientPlugin(React);
    expect(plugin.inject).toEqual(['slots', 'uiWorkspace', 'sessions']);
    plugin.apply(ctx);
    expect(injected).toEqual(['main', 'sidebar.panellist']);
    expect(registrations[0].options).toMatchObject({ name: 'main', key: 'creator-studio' });
    expect(registrations[1].options).toMatchObject({ name: 'sidebar.panellist', id: 'creator-studio', order: 12, label: '雕龙阁' });
    expect(registrations[1].component).toBeTypeOf('function');

    const { container } = render(React.createElement(registrations[1].component, { size: 20 }));
    expect(container.querySelector('svg')).toBeTruthy();
    const { container: defaultSize } = render(React.createElement(registrations[1].component, {}));
    expect(defaultSize.querySelector('svg')).toBeTruthy();
  });

  it('registers its lazy factory with the module loader', async () => {
    let loaded: any = null;
    (window as any).__ModuleLoader__ = {
      load(entry: any) { loaded = entry; },
    };
    await import('../src/client/bootstrap');
    expect(loaded?.id).toBe(PLUGIN_ID);
    expect(loaded.factory).toBeTypeOf('function');
    const plugin = loaded.factory((id: string) => id === 'react' ? React : null);
    expect(plugin.inject).toEqual(['slots', 'uiWorkspace', 'sessions']);
    expect(plugin.App).toBeTypeOf('function');
  });

  it('opens a session through the applied plugin after waiting for the sessions list to know it', async () => {
    const byId: Record<string, any> = {};
    const sessions = {
      list: { getSnapshot: () => ({ byId }) },
      refresh: vi.fn(async () => { byId['session-from-test'] = { id: 'session-from-test' }; }),
    };
    const uiWorkspace = { openSession: vi.fn() };
    const ctx = {
      sessions,
      uiWorkspace,
      slots: {
        inject(_name: string, callback: () => unknown) { callback(); },
        register() { return () => {}; },
      },
    };
    const Client = createClientPlugin(React);
    Client.apply(ctx);
    const snapshot = uiSnapshot();
    const api = {
      snapshot: vi.fn().mockResolvedValue(snapshot),
      action: vi.fn().mockResolvedValue({ snapshot, result: { sessionId: 'session-from-test' } }),
    };
    render(React.createElement(Client.App, { __api: api, __view: 'skills' }));
    await screen.findByRole('heading', { name: 'Skill' });
    fireEvent.click(screen.getByRole('button', { name: '新建 Skill' }));
    await waitFor(() => expect(uiWorkspace.openSession).toHaveBeenCalledWith('session-from-test'));
    expect(sessions.refresh).toHaveBeenCalled();
    cleanup();
  });
});

describe('waitForNativeSession', () => {
  it('returns immediately when the session is already listed and does not need refresh', async () => {
    const refresh = vi.fn(async () => undefined);
    const sessions = { list: { getSnapshot: () => ({ byId: { s1: {} } }) }, refresh };
    await expect(waitForNativeSession(sessions, 's1', { attempts: 2, intervalMs: 1 })).resolves.toBe(true);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes first, then polls and refreshes every five attempts until the session appears', async () => {
    const byId: Record<string, any> = {};
    const refresh = vi.fn(async () => {
      if (refresh.mock.calls.length >= 2) byId['late-session'] = {};
    });
    const sessions = { list: { getSnapshot: () => ({ byId }) }, refresh };
    const result = await waitForNativeSession(sessions, 'late-session', { attempts: 8, intervalMs: 1 });
    expect(result).toBe(true);
    // initial pull + attempt index 4 (the fifth attempt).
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('ignores refresh failures and returns false after exhausting attempts', async () => {
    const refresh = vi.fn(async () => { throw new Error('list service unavailable'); });
    const sessions = { list: { getSnapshot: () => ({ byId: {} }) }, refresh };
    await expect(waitForNativeSession(sessions, 'never', { attempts: 2, intervalMs: 1 })).resolves.toBe(false);
    expect(refresh).toHaveBeenCalledTimes(1);

    const noRefresh = { list: { getSnapshot: () => ({}) } };
    await expect(waitForNativeSession(noRefresh as any, 'never', { attempts: 1, intervalMs: 1 })).resolves.toBe(false);
    await expect(waitForNativeSession(undefined as any, 'never', { attempts: 1, intervalMs: 1 })).resolves.toBe(false);
  });

  it('refreshes at initial, fifth and tenth attempt boundaries when the session never arrives', async () => {
    const refresh = vi.fn(async () => undefined);
    const sessions = { list: { getSnapshot: () => ({ byId: {} }) }, refresh };
    const started = Date.now();
    await expect(waitForNativeSession(sessions, 'missing', { attempts: 12, intervalMs: 1 })).resolves.toBe(false);
    expect(refresh).toHaveBeenCalledTimes(3);
    expect(Date.now() - started).toBeLessThan(1000);
  });
});
