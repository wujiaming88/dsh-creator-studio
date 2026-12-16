// @vitest-environment jsdom
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { PLUGIN_ID } from '../src/shared/constants';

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
    expect(plugin.inject).toEqual(['slots']);
    plugin.apply(ctx);
    expect(injected).toEqual(['main', 'sidebar.panellist']);
    expect(registrations[0].options).toMatchObject({ name: 'main', key: 'creator-studio' });
    expect(registrations[1].options).toMatchObject({ name: 'sidebar.panellist', id: 'creator-studio', order: 12, label: '自媒体工作台' });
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
    expect(plugin.inject).toEqual(['slots']);
    expect(plugin.App).toBeTypeOf('function');
  });
});
