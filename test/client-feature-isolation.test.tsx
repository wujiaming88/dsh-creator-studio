// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { uiSnapshot } from './client-support';
const ui = createClientPlugin(React);
afterEach(cleanup);
function remoteApi(overrides: any = {}) { return { status:vi.fn().mockResolvedValue({host:null,phase:'unconfigured'}), ...overrides }; }
function feature(name: string) { return within(screen.getByRole('navigation',{name:'创作功能'})).getByRole('button',{name}); }
describe('independent creation feature shell', () => {
  it('does not contact the remote feature until chosen and preserves the local draft', async () => {
    const data=uiSnapshot();const local={snapshot:vi.fn().mockResolvedValue(data),action:vi.fn()};const remote=remoteApi();
    render(<ui.App __api={local} __remoteApi={remote}/>);
    const input=await screen.findByRole('textbox',{name:'给 Bot 发消息'});fireEvent.change(input,{target:{value:'本地未发草稿'}});
    expect(remote.status).not.toHaveBeenCalled();fireEvent.click(feature('远端创作'));
    await screen.findByRole('heading',{name:'独立远端配置'});expect(screen.queryByRole('textbox',{name:'给 Bot 发消息'})).toBeNull();
    fireEvent.click(feature('本地创作'));expect((screen.getByRole('textbox',{name:'给 Bot 发消息'}) as HTMLTextAreaElement).value).toBe('本地未发草稿');
    expect(local.snapshot).toHaveBeenCalledTimes(1);expect(local.action).not.toHaveBeenCalled();
  });
  it('keeps navigation usable when local data fails and remote data fails independently', async () => {
    const local={snapshot:vi.fn().mockRejectedValue(new Error('本地库损坏')),action:vi.fn()};const remote=remoteApi({status:vi.fn().mockRejectedValue(new Error('远端暂不可达'))});
    render(<ui.App __api={local} __remoteApi={remote}/>);await screen.findByText('本地库损坏');fireEvent.click(feature('远端创作'));
    await screen.findByText('远端暂不可达');expect(screen.getByText('本地库损坏').closest('[hidden]')).toBeTruthy();fireEvent.click(feature('本地创作'));
    expect(screen.getByText('本地库损坏')).toBeTruthy();expect(remote.status).toHaveBeenCalledTimes(1);expect(local.snapshot).toHaveBeenCalledTimes(1);
  });
  it('can start directly on the remote feature without removing local navigation', async () => {
    const local={snapshot:vi.fn().mockResolvedValue(uiSnapshot()),action:vi.fn()};const remote=remoteApi();
    render(<ui.App __api={local} __remoteApi={remote} __initialFeature="remote"/>);await screen.findByRole('heading',{name:'独立远端配置'});
    expect(feature('远端创作').getAttribute('aria-pressed')).toBe('true');fireEvent.click(feature('本地创作'));
    await screen.findByRole('textbox',{name:'给 Bot 发消息'});expect(feature('本地创作').getAttribute('aria-pressed')).toBe('true');
  });
});
