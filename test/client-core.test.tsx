// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createSeedData } from '../src/host/seed';
import { createClientPlugin } from '../src/client/factory';
import { ICON_PATHS } from '../src/client/icons';

const ui = createClientPlugin(React);
const C = ui.__components;

afterEach(cleanup);

function seed() {
  let seq = 0;
  return createSeedData('2026-01-02T03:04:05.000Z', prefix => `${prefix}_${++seq}`);
}

describe('core UI components', () => {
  it('renders every icon path and falls back to info for unknown names', () => {
    const { container, rerender } = render(<C.Icon name="home" />);
    expect(container.querySelector('svg')).toBeTruthy();
    for (const name of Object.keys(ICON_PATHS)) {
      rerender(<C.Icon name={name} size={22} />);
      expect(container.querySelector('svg')).toBeTruthy();
    }
    rerender(<C.Icon name="unknown-icon" />);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('renders badges, avatars, channel chips and score rings with tone variants', () => {
    const data = seed();
    const role = data.roles[0];
    const channel = data.channels[0];
    render(
      <div>
        <C.Badge tone="success">完成</C.Badge>
        <C.StatusBadge status="in_review" />
        <C.StatusBadge status="unknown" />
        <C.RoleAvatar role={role} />
        <C.RoleAvatar role={role} size="big" />
        <C.RoleAvatar role={role} size="role" />
        <C.ChannelChip channel={channel} />
        <C.ChannelChip channel={channel} small />
        <C.ScoreRing score={95} />
        <C.ScoreRing score={70} />
        <C.ScoreRing score={30} />
        <C.ScoreRing score={null} />
      </div>,
    );
    expect(screen.getByText('完成')).toBeTruthy();
    expect(screen.getByText('待确认')).toBeTruthy();
    expect(screen.getAllByLabelText(role.name)).toHaveLength(3);
    expect(screen.getByLabelText('审稿评分 95 分')).toBeTruthy();
    expect(screen.getByLabelText('审稿评分 70 分')).toBeTruthy();
    expect(screen.getByLabelText('审稿评分 30 分')).toBeTruthy();
    expect(screen.getByLabelText('审稿评分 0 分')).toBeTruthy();
  });

  it('renders segmented controls and switches with pressed and disabled states', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <C.SegmentedControl
        label="视图"
        value="list"
        onChange={onChange}
        options={[{ value: 'list', label: '列表' }, { value: 'board', label: '看板', icon: 'flow', count: 2 }]}
      />,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false');
    expect(buttons[1].textContent).toContain('2');
    fireEvent.click(buttons[1]);
    expect(onChange).toHaveBeenCalledWith('board');

    rerender(<C.Switch checked={false} onChange={onChange} label="只看已使用" disabled />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenCalledTimes(1);
    rerender(<C.Switch checked onChange={onChange} label="只看已使用" />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('renders headings, fields and both project row variants', () => {
    const data = seed();
    const onOpen = vi.fn();
    const onNew = vi.fn();
    const project = { ...data.projects[0], isSample: undefined, channelIds: ['xiaohongshu', 'x', 'bilibili'] };
    render(
      <div>
        <C.PageHeading eyebrow="测试" title="标题" subtitle="说明" actions={<button type="button" onClick={onNew}>新建</button>} />
        <C.PageHeading title="简单标题" />
        <C.Field label="字段" hint="提示"><input aria-label="字段输入" /></C.Field>
        <C.ProjectMiniRow project={project} channels={data.channels} onOpen={onOpen} />
        <C.ProjectRowBig project={project} channels={data.channels} onOpen={onOpen} />
        <C.ProjectRowBig project={data.projects[2]} channels={[]} onOpen={onOpen} />
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: '新建' }));
    expect(onNew).toHaveBeenCalledTimes(1);
    const openers = screen.getAllByRole('button', { name: `打开《${project.title}》` });
    expect(openers).toHaveLength(2);
    fireEvent.click(openers[0]);
    expect(onOpen).toHaveBeenCalledWith(project.id);
    expect(screen.getByText('+1')).toBeTruthy();
  });

  it('closes a modal from its close button, backdrop and Escape and supports form submission', () => {
    const onClose = vi.fn();
    const onSubmit = vi.fn();
    const { container, unmount } = render(
      <C.Modal
        title="测试弹窗"
        subtitle="说明"
        onClose={onClose}
        onSubmit={onSubmit}
        footer={<button type="submit">保存</button>}
      >
        <label>名称<input aria-label="名称输入" /></label>
      </C.Modal>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.mouseDown(container.querySelector('.cs-modalBackdrop')!);
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.mouseDown(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);

    const closeButton = screen.getByRole('button', { name: '关闭' });
    const submitButton = screen.getByRole('button', { name: '保存' });
    const input = screen.getByLabelText('名称输入');
    closeButton.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(submitButton);
    submitButton.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeButton);
    dialog.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(submitButton);
    input.focus();
    fireEvent.keyDown(document, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(input);
    fireEvent.click(submitButton);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0].defaultPrevented).toBe(true);
    unmount();
  });

  it('supports a plain modal without subtitle, footer or form', () => {
    const onClose = vi.fn();
    render(<C.Modal title="纯提示" onClose={onClose}>只有一句话。</C.Modal>);
    expect(screen.getByText('只有一句话。')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '保存' })).toBeNull();
    fireEvent.keyDown(document, { key: 'Tab' });
  });

  it('falls back for missing channel names, summaries, hints and stable versions', () => {
    const data = seed();
    const emptyChannel = { ...data.channels[0], name: '' };
    const project = {
      ...data.projects[0],
      brief: '',
      master: { ...data.projects[0].master, thesis: '' },
    };
    render(
      <div>
        <C.ChannelChip channel={emptyChannel} />
        <C.ProjectMiniRow project={project} channels={[emptyChannel]} onOpen={() => {}} />
        <C.ProjectRowBig project={project} channels={[emptyChannel]} onOpen={() => {}} />
        <C.Field label="无提示字段"><input aria-label="无提示输入" /></C.Field>
      </div>,
    );
    expect(screen.getAllByText('稿').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('还没有简报。')).toBeTruthy();
    expect(screen.getByText('这个选题还没有简报。')).toBeTruthy();
    expect(screen.queryByText('提示')).toBeNull();
    expect(C.stableContentOf({ ...data.skills[0], versions: [], stableVersion: 99 })).toBe('');
  });
});
