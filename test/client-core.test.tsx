// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createSeedData } from '../src/host/seed';
import { createClientPlugin } from '../src/client/factory';
import { ICON_PATHS } from '../src/client/icons';
import { isSkillDraftChanged, roleInitial, roleTone, skillFilesKey, skillMdText, stableFilesOf } from '../src/client/core';

const ui = createClientPlugin(React);
const C = ui.__components;

afterEach(cleanup);

function seed() {
  let seq = 0;
  return createSeedData('2026-01-02T03:04:05.000Z', prefix => `${prefix}_${++seq}`);
}

describe('core UI components and helpers', () => {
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

  it('derives stable Skill content, draft state, role tones and initials', () => {
    const data = seed();
    const skill = data.skills.find(candidate => candidate.slug === 'xhs-publish-guard')!;
    const stableFiles = stableFilesOf(skill);
    expect(skillMdText(stableFiles)).toContain('发布前自检');
    expect(stableFiles.map(file => file.path)).toEqual([
      'SKILL.md', 'references/banned-entities.md', 'references/review-checklist.md', 'references/rewrite-examples.md',
    ]);
    expect(skillMdText(stableFilesOf({ ...skill, versions: [], stableVersion: 99 }))).toBe('');
    expect(stableFilesOf({ ...skill, versions: [], stableVersion: 99 })).toEqual([]);
    expect(skillFilesKey(stableFiles)).toBe(skillFilesKey([...stableFiles].reverse()));
    expect(skillFilesKey([{ path: 'SKILL.md', content: 'a\r\nb' }])).toBe(skillFilesKey([{ path: 'SKILL.md', content: 'a\nb' }]));
    expect(isSkillDraftChanged(skill)).toBe(false);
    const changedDraft = { ...skill, draftFiles: [{ ...skill.draftFiles[0], content: `${skill.draftFiles[0].content}\n- 草稿改动。` }] };
    expect(skillFilesKey(stableFiles)).not.toBe(skillFilesKey(changedDraft.draftFiles));
    expect(isSkillDraftChanged(changedDraft)).toBe(true);
    expect(isSkillDraftChanged(data.skills[1])).toBe(false);
    expect(roleTone({ name: '大模型研究' })).toMatch(/^#/);
    expect(roleTone({ name: '' })).toMatch(/^#/);
    expect(roleTone({ name: '云原生技术' })).toBe(roleTone({ name: '云原生技术' }));
    expect(roleInitial({ name: '  开源工程' })).toBe('开');
    expect(roleInitial({ name: '   ' })).toBe('B');
  });

  it('renders badges, role avatars and tinted chips in their variants', () => {
    const data = seed();
    const role = data.roles[0];
    const { container } = render(
      <div>
        <C.Badge tone="success">完成</C.Badge>
        <C.RoleAvatar role={role} />
        <C.RoleAvatar role={role} size="big" />
        <C.RoleAvatar role={role} size="role" />
        <C.Chip tone="#F25F7A" dot>默认标签</C.Chip>
        <C.Chip small tone="#4F6BED" dot>小标签</C.Chip>
      </div>,
    );
    expect(screen.getByText('完成')).toBeTruthy();
    expect(screen.getAllByLabelText(role.name)).toHaveLength(3);
    expect(container.querySelector('.cs-avatar--big')).toBeTruthy();
    expect(container.querySelector('.cs-avatar--role')).toBeTruthy();
    expect(container.querySelector('.cs-chip--sm')).toBeTruthy();
  });

  it('toggles the switch unless disabled', () => {
    const onChange = vi.fn();
    const { rerender } = render(<C.Switch checked={false} onChange={onChange} label="DSH 评审" disabled />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).not.toHaveBeenCalled();
    rerender(<C.Switch checked={false} onChange={onChange} label="DSH 评审" />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(true);
    rerender(<C.Switch checked onChange={onChange} label="DSH 评审" />);
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('renders a title-only page heading and fields', () => {
    const onNew = vi.fn();
    const { unmount } = render(
      <div>
        <C.PageHeading title="标题" actions={<button type="button" onClick={onNew}>新建</button>} />
        <C.PageHeading title="简单标题" />
        <C.Field label="字段" hint="提示"><input aria-label="字段输入" /></C.Field>
        <C.Field label="无提示字段"><input aria-label="无提示输入" /></C.Field>
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: '新建' }));
    expect(onNew).toHaveBeenCalledTimes(1);
    expect(screen.getByText('提示')).toBeTruthy();
    expect(screen.getByRole('heading', { name: '标题' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: '简单标题' })).toBeTruthy();
    expect(screen.queryByText('测试')).toBeNull();
    expect(screen.queryByText('说明')).toBeNull();
    unmount();
  });

  it('closes a modal from its close button, backdrop and Escape, traps focus and supports form submission', () => {
    const onClose = vi.fn();
    const onSubmit = vi.fn();
    const { container, unmount } = render(
      <C.Modal title="测试弹窗" subtitle="说明" onClose={onClose} onSubmit={onSubmit} footer={<button type="submit">保存</button>}>
        <label>名称<input aria-label="名称输入" /></label>
      </C.Modal>,
    );
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.getAttribute('aria-describedby')).toBeTruthy();
    expect(dialog.contains(document.activeElement)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.mouseDown(container.querySelector('.cs-modalBackdrop')!);
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.mouseDown(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);

    const closeButton = screen.getByRole('button', { name: '关闭' });
    const submitButton = screen.getByRole('button', { name: '保存' });
    const input = screen.getByLabelText('名称输入');
    closeButton.focus();
    fireEvent.keyDown(closeButton, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(submitButton);
    submitButton.focus();
    fireEvent.keyDown(submitButton, { key: 'Tab' });
    expect(document.activeElement).toBe(closeButton);
    input.focus();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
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
    const close = screen.getByRole('button', { name: '关闭' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Tab' });
    // No focusable control inside this plain modal: Tab is prevented.
    expect(document.activeElement).toBe(close);
    expect(screen.queryByRole('button', { name: '保存' })).toBeNull();
  });
});
