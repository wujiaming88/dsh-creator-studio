// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import './client-support';
import { createClientPlugin } from '../src/client/factory';

const ui = createClientPlugin(React);
const C = ui.__components;

afterEach(cleanup);

describe('UI kit · independent feature visibility', () => {
  it.each(['Modal', 'Drawer', 'ConfirmDialog'])('does not trap focus or render %s for an inactive feature', async component => {
    const Part = C[component];
    const props = { title: '独立功能弹窗', message: '确认内容', onClose: vi.fn(), onCancel: vi.fn(), onConfirm: vi.fn() };
    const { rerender } = render(<C.VisibilityScope active={false}><Part {...props}>正文</Part></C.VisibilityScope>);
    expect(screen.queryByRole('dialog')).toBeNull();
    rerender(<C.VisibilityScope active><Part {...props}>正文</Part></C.VisibilityScope>);
    await waitFor(() => expect(screen.getByRole('dialog', { name: '独立功能弹窗' })).toBeTruthy());
    rerender(<C.VisibilityScope active={false}><Part {...props}>正文</Part></C.VisibilityScope>);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('UI kit · Button and IconButton', () => {
  it('maps button variants, sizes, icon slots and loading to the v0.6 control contract', () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <C.Button
        variant="primary"
        size="sm"
        icon="plus"
        iconSize={17}
        iconAfter="arrowRight"
        className="extra"
        type="submit"
        aria-label="提交创作"
        onClick={onClick}
      >
        开始
      </C.Button>,
    );
    const primary = screen.getByRole('button', { name: '提交创作' });
    expect(primary.getAttribute('type')).toBe('submit');
    expect(primary.className).toBe('cs-btn cs-btn--primary cs-btn--sm extra');
    const icons = primary.querySelectorAll('svg');
    expect(icons).toHaveLength(2);
    expect(icons[0].getAttribute('width')).toBe('17');
    fireEvent.click(primary);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<C.Button variant="quiet" loading loadingLabel="正在保存…" icon="check" iconAfter="arrowRight">保存</C.Button>);
    const quiet = screen.getByRole('button', { name: '正在保存…' });
    expect(quiet.className).toBe('cs-btn cs-btn--subtle');
    expect(quiet.getAttribute('aria-busy')).toBe('true');
    expect((quiet as HTMLButtonElement).disabled).toBe(true);
    expect(quiet.querySelectorAll('svg')).toHaveLength(0);
    expect(quiet.querySelector('.cs-spinner')).toBeTruthy();
    fireEvent.click(quiet);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<C.Button variant="danger" icon="trash" loading>删除</C.Button>);
    const danger = screen.getByRole('button', { name: '删除' });
    expect(danger.className).toBe('cs-btn cs-btn--danger');
    expect(danger.querySelector('svg')).toBeNull();
    expect(danger.querySelector('.cs-spinner')).toBeTruthy();

    rerender(<C.Button type="button">普通</C.Button>);
    const plain = screen.getByRole('button', { name: '普通' });
    expect(plain.className).toBe('cs-btn');
    expect(plain.getAttribute('type')).toBe('button');
    expect(plain.querySelector('svg')).toBeNull();
    fireEvent.click(plain);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('requires an accessible label for icon-only buttons and supports danger tone', () => {
    const onClick = vi.fn();
    const { rerender } = render(<C.IconButton icon="edit" label="编辑来源核查" onClick={onClick} />);
    const button = screen.getByRole('button', { name: '编辑来源核查' });
    expect(button.className).toBe('cs-iconButton');
    expect(button.getAttribute('title')).toBe('编辑来源核查');
    expect(button.querySelector('svg')).toBeTruthy();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<C.IconButton icon="trash" label="删除来源核查" title="删除这个 Skill" tone="danger" iconSize={18} className="extra" disabled onClick={onClick} />);
    const danger = screen.getByRole('button', { name: '删除来源核查' });
    expect(danger.className).toBe('cs-iconButton cs-iconButton--danger extra');
    expect(danger.getAttribute('title')).toBe('删除这个 Skill');
    expect(danger.querySelector('svg')?.getAttribute('width')).toBe('18');
    expect((danger as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(danger);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports a loading state on icon-only actions', () => {
    const { rerender } = render(<C.IconButton icon="arrowRight" label="立即追加第 1 条待发送消息" loading />);
    const button = screen.getByRole('button', { name: '立即追加第 1 条待发送消息' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('.cs-spinner')).toBeTruthy();
    expect(button.querySelector('svg')).toBeNull();
    rerender(<C.IconButton icon="arrowRight" label="立即追加第 1 条待发送消息" />);
    expect(button.querySelector('svg')).toBeTruthy();
    expect(button.getAttribute('aria-busy')).toBeNull();
  });

  it('supports a compact count badge on icon-only actions without changing the accessible name', () => {
    const { rerender } = render(<C.IconButton icon="queue" label="清空待发送队列（2 条）" title="2 条待发送；点击清空" badge={2} />);
    const button = screen.getByRole('button', { name: '清空待发送队列（2 条）' });
    expect(button.getAttribute('title')).toBe('2 条待发送；点击清空');
    const badge = button.querySelector('.cs-iconButtonBadge');
    expect(badge?.textContent).toBe('2');
    expect(badge?.getAttribute('aria-hidden')).toBe('true');
    rerender(<C.IconButton icon="queue" label="清空待发送队列" />);
    expect(screen.getByRole('button', { name: '清空待发送队列' }).querySelector('.cs-iconButtonBadge')).toBeNull();
  });
});

describe('UI kit · surfaces and labels', () => {
  it('renders Card semantics and Chip tones / dots', () => {
    const { container } = render(
      <div>
        <C.Card className="custom-card">文章卡</C.Card>
        <C.Card as="section" className="section-card">区块卡</C.Card>
        <C.Chip small dot tone="#aabbcc">带点标签</C.Chip>
        <C.Chip>纯文本标签</C.Chip>
      </div>,
    );
    const article = screen.getByText('文章卡');
    expect(article.tagName).toBe('ARTICLE');
    expect(article.className).toBe('cs-surface custom-card');
    const section = screen.getByText('区块卡');
    expect(section.tagName).toBe('SECTION');
    expect(section.className).toBe('cs-surface section-card');
    const chips = Array.from(container.querySelectorAll('.cs-chip')) as HTMLElement[];
    expect(chips).toHaveLength(2);
    expect(chips[0].className).toBe('cs-chip cs-chip--sm');
    expect(chips[0].style.getPropertyValue('--cs-tone')).toBe('#aabbcc');
    expect(chips[0].querySelector('.cs-chipIcon')).toBeTruthy();
    expect(chips[1].className).toBe('cs-chip');
    expect(chips[1].querySelector('.cs-chipIcon')).toBeNull();
    expect(chips[1].style.getPropertyValue('--cs-tone')).toBe('');
  });

  it('wraps Button feedback, empty states and section headings consistently', () => {
    const { container } = render(
      <div>
        <C.Notice action={<button type="button">去选择</button>}>缺少模型</C.Notice>
        <C.Notice tone="info" icon="check" className="info-note">已就绪</C.Notice>
        <C.Notice tone="success">已保存</C.Notice>
        <C.Notice tone="error" prominence="strong">保存失败</C.Notice>
        <C.Notice tone="neutral" prominence="quiet" icon="refresh">正在后台刷新…</C.Notice>
        <C.Toast tone="success">已更新</C.Toast>
        <C.Toast tone="error">更新失败</C.Toast>
        <C.InlineError>上传失败</C.InlineError>
        <C.InlineLoading label="读取模型目录…" />
        <C.EmptyState icon="skill" title="还没有 Skill" description="上传一个试试">附加说明</C.EmptyState>
        <C.EmptyState inline title="内联空态" />
        <C.SectionHeader title="创作记录" className="extra-head" actions={<span>筛选器</span>} />
      </div>,
    );
    const notices = Array.from(container.querySelectorAll('.cs-inlineNotice')) as HTMLElement[];
    expect(notices[0].className).toBe('cs-inlineNotice cs-inlineNotice--warning');
    expect(notices[0].getAttribute('role')).toBe('status');
    expect(notices[0].getAttribute('aria-live')).toBe('polite');
    expect(notices[0].querySelector('svg')).toBeTruthy();
    expect(notices[1].className).toBe('cs-inlineNotice cs-inlineNotice--info info-note');
    expect(notices[1].querySelector('svg')).toBeTruthy();
    expect(notices[2].className).toBe('cs-inlineNotice cs-inlineNotice--success');
    expect(notices[3].className).toBe('cs-inlineNotice cs-inlineNotice--error cs-inlineNotice--strong');
    expect(notices[3].getAttribute('role')).toBe('alert');
    expect(notices[3].getAttribute('aria-live')).toBe('assertive');
    expect(notices[4].className).toBe('cs-inlineNotice cs-inlineNotice--neutral cs-inlineNotice--quiet');
    expect(notices[4].getAttribute('role')).toBe('status');
    expect(notices[4].getAttribute('aria-live')).toBe('off');
    const toasts = Array.from(container.querySelectorAll('.cs-toast')) as HTMLElement[];
    expect(toasts).toHaveLength(2);
    expect(toasts[0].className).toBe('cs-toast cs-toast--success');
    expect(toasts[0].getAttribute('role')).toBe('status');
    expect(toasts[0].textContent).toContain('已更新');
    expect(toasts[1].className).toBe('cs-toast cs-toast--error');
    expect(toasts[1].getAttribute('role')).toBe('alert');
    expect(toasts[1].getAttribute('aria-live')).toBe('assertive');
    const error = screen.getByText('上传失败');
    expect(error.className).toBe('cs-uploadError');
    expect(error.getAttribute('role')).toBe('alert');
    const loading = container.querySelector('.cs-inlineLoading');
    expect(loading?.getAttribute('role')).toBe('status');
    expect(loading?.textContent).toContain('读取模型目录…');
    const empties = Array.from(container.querySelectorAll('.cs-empty')) as HTMLElement[];
    expect(empties[0].querySelector('.cs-emptyIcon')).toBeTruthy();
    expect(empties[0].querySelector('.cs-emptyTitle')?.textContent).toBe('还没有 Skill');
    expect(empties[0].querySelector('.cs-emptyText')?.textContent).toBe('上传一个试试');
    expect(empties[0].textContent).toContain('附加说明');
    expect(empties[1].className).toBe('cs-empty cs-empty--inline');
    expect(screen.getByRole('heading', { level: 2, name: '创作记录' })).toBeTruthy();
    expect(container.querySelector('.cs-sectionHead.extra-head')?.textContent).toContain('筛选器');
  });
});

describe('UI kit · form controls', () => {
  it('composes Field / FormGrid with TextInput, TextArea and Select', () => {
    const onInput = vi.fn();
    const onArea = vi.fn();
    let selectedValue = '';
    const onSelect = vi.fn((event: any) => { selectedValue = event.target.value; });
    const { container } = render(
      <C.FormGrid className="extra-grid">
        <C.Field label="名称" hint="给用户看的名字">
          <C.TextInput value="来源核查" onChange={onInput} aria-label="名称输入" />
        </C.Field>
        <C.Field label="说明">
          <C.TextArea value="正文" onChange={onArea} aria-label="说明输入" />
        </C.Field>
        <C.Field label="选项">
          <C.Select value="b" onChange={onSelect} aria-label="选择选项">
            <option value="a">A</option>
            <option value="b">B</option>
          </C.Select>
        </C.Field>
        <C.FieldGroup label="Skill">
          <label><input type="checkbox" aria-label="绑定 Skill" /></label>
        </C.FieldGroup>
      </C.FormGrid>,
    );
    expect(container.querySelector('.cs-formGrid.extra-grid')).toBeTruthy();
    const input = screen.getByRole('textbox', { name: '名称输入' });
    expect(input.className).toBe('cs-input');
    fireEvent.change(input, { target: { value: '新的名称' } });
    expect(onInput).toHaveBeenCalledTimes(1);
    const textarea = screen.getByRole('textbox', { name: '说明输入' });
    expect(textarea.className).toBe('cs-textarea');
    fireEvent.change(textarea, { target: { value: '新的正文' } });
    expect(onArea).toHaveBeenCalledTimes(1);
    const select = screen.getByRole('combobox', { name: '选择选项' });
    expect(select.className).toBe('cs-select');
    expect(select.tagName).toBe('SELECT');
    expect(select.querySelectorAll('option')).toHaveLength(2);
    fireEvent.change(select, { target: { value: 'a' } });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(selectedValue).toBe('a');
    expect(screen.getByText('给用户看的名字')).toBeTruthy();
    const groups = Array.from(container.querySelectorAll('.cs-field')) as HTMLElement[];
    expect(groups).toHaveLength(4);
    expect(groups[3].tagName).toBe('DIV');
    expect(groups[3].textContent).toContain('Skill');
    expect(screen.getByRole('checkbox', { name: '绑定 Skill' })).toBeTruthy();
  });

  it('renders a hidden file input with accessible name and forwarded ref', () => {
    const ref = React.createRef<HTMLInputElement>();
    const { container } = render(
      <C.FileInput label="选择 Skill ZIP 文件" inputRef={ref} type="file" accept=".zip" className="extra-file" disabled />,
    );
    const input = container.querySelector('input') as HTMLInputElement;
    expect(ref.current).toBe(input);
    expect(input.className).toBe('cs-fileInput extra-file');
    expect(input.getAttribute('aria-label')).toBe('选择 Skill ZIP 文件');
    expect(input.getAttribute('accept')).toBe('.zip');
    expect(input.disabled).toBe(true);
  });

  it('offers a multi-select listbox with toggle, Escape and outside-click close, and disabled state', () => {
    const onChange = vi.fn();
    function Harness() {
      const [value, setValue] = React.useState<string[]>([]);
      return (
        <C.MultiSelect
          ariaLabel="指定平台（可选）"
          value={value}
          placeholder="不限平台"
          options={[
            { value: 'a', label: '平台 A', color: '#F25F7A' },
            { value: 'b', label: '平台 B' },
          ]}
          onChange={(next: string[]) => { onChange(next); setValue(next); }}
        />
      );
    }
    render(<Harness />);
    const trigger = screen.getByRole('button', { name: '指定平台（可选）' });
    expect(trigger.textContent).toContain('不限平台');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const listbox = screen.getByRole('listbox', { name: '指定平台（可选）' });
    expect(listbox.getAttribute('aria-multiselectable')).toBe('true');
    expect(screen.getAllByRole('option')).toHaveLength(2);
    fireEvent.click(screen.getByRole('option', { name: '平台 A' }));
    expect(onChange).toHaveBeenLastCalledWith(['a']);
    expect(screen.getByRole('option', { name: '平台 A' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('option', { name: '平台 B' }));
    expect(onChange).toHaveBeenLastCalledWith(['a', 'b']);
    expect(trigger.textContent).toContain('平台 A、平台 B');
    fireEvent.click(screen.getByRole('option', { name: '平台 A' }));
    expect(onChange).toHaveBeenLastCalledWith(['b']);
    fireEvent.keyDown(screen.getByRole('option', { name: '平台 B' }), { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: '指定平台（可选）' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
    fireEvent.click(trigger);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox', { name: '指定平台（可选）' })).toBeNull();

    cleanup();
    render(<C.MultiSelect ariaLabel="禁用平台" value={['a']} options={[]} disabled onChange={vi.fn()} />);
    const disabled = screen.getByRole('button', { name: '禁用平台' }) as HTMLButtonElement;
    expect(disabled.disabled).toBe(true);
    fireEvent.click(disabled);
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

describe('UI kit · segmented control and confirm dialog', () => {
  it('renders the three segmented variants with aria-pressed and count badges', () => {
    const onChange = vi.fn();
    const items = [
      { value: 'review', label: '待确认', count: 2 },
      { value: 'compose', label: '新创作' },
    ];
    const { rerender, container } = render(
      <C.SegmentedControl ariaLabel="创作视图" value="review" onChange={onChange} items={items} />,
    );
    expect(screen.getByRole('group', { name: '创作视图' })).toBeTruthy();
    const first = screen.getByRole('button', { name: '待确认2' });
    expect(first.className).toBe('cs-createMode cs-createMode--active');
    expect(first.getAttribute('aria-pressed')).toBe('true');
    expect(first.querySelector('.cs-createModeCount')?.textContent).toBe('2');
    expect(screen.getByRole('button', { name: '新创作' }).getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: '新创作' }));
    expect(onChange).toHaveBeenLastCalledWith('compose');

    rerender(
      <C.SegmentedControl
        ariaLabel="筛选创作记录"
        variant="compact"
        value="archived"
        onChange={onChange}
        items={[
          { value: 'current', label: '当前', count: 0 },
          { value: 'archived', label: '已归档', count: 1 },
        ]}
      />,
    );
    const filter = screen.getByRole('button', { name: /^已归档/ });
    expect(filter.className).toBe('cs-recordFilter cs-recordFilter--active');
    expect(filter.querySelector('.cs-recordCount')?.textContent).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: /^当前/ }));
    expect(onChange).toHaveBeenLastCalledWith('current');

    rerender(
      <C.SegmentedControl
        ariaLabel="待确认任务书列表"
        variant="tabs"
        value="one"
        onChange={onChange}
        items={[{ value: 'one', label: '第一份' }, { value: 'two', label: '第二份' }]}
      />,
    );
    expect(container.querySelector('.cs-briefTabs')).toBeTruthy();
    const tab = screen.getByRole('button', { name: '第一份' });
    expect(tab.className).toBe('cs-briefTab cs-briefTab--active');
    expect(tab.querySelector('span')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '第二份' }));
    expect(onChange).toHaveBeenLastCalledWith('two');
  });

  it('renders the shared ConfirmDialog with cancel and danger actions', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <C.ConfirmDialog
        title="删除创作记录"
        message="只删除雕龙阁里的这条记录。"
        confirmLabel="删除记录"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByRole('dialog', { name: '删除创作记录' })).toBeTruthy();
    expect(screen.getByText('只删除雕龙阁里的这条记录。')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    const confirm = screen.getByRole('button', { name: '删除记录' });
    expect(confirm.className).toBe('cs-btn cs-btn--danger');
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe('UI kit · Radix interaction primitives', () => {
  it('toggles Switch with Radix role and state semantics unless disabled', () => {
    const onChange = vi.fn();
    const { rerender } = render(<C.Switch checked={false} onChange={onChange} label="DSH 评审" disabled />);
    const disabled = screen.getByRole('switch', { name: 'DSH 评审' });
    expect(disabled.getAttribute('aria-checked')).toBe('false');
    fireEvent.click(disabled);
    expect(onChange).not.toHaveBeenCalled();

    rerender(<C.Switch checked={false} onChange={onChange} label="DSH 评审" />);
    const off = screen.getByRole('switch', { name: 'DSH 评审' });
    expect(off.getAttribute('aria-checked')).toBe('false');
    expect(off.className).toBe('cs-switch');
    fireEvent.click(off);
    expect(onChange).toHaveBeenLastCalledWith(true);

    rerender(<C.Switch checked onChange={onChange} label="DSH 评审" />);
    const on = screen.getByRole('switch', { name: 'DSH 评审' });
    expect(on.getAttribute('aria-checked')).toBe('true');
    expect(on.className).toBe('cs-switch cs-switch--on');
    fireEvent.click(on);
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('renders Modal through Radix Dialog with theme scope, ARIA, focus trap, Esc and focus return', async () => {
    const onClose = vi.fn();
    const opener = document.createElement('button');
    opener.textContent = '打开弹窗';
    document.body.appendChild(opener);
    opener.focus();
    const { unmount } = render(
      <div className="cs-shell">
        <C.Modal title="模型设置" subtitle="只影响当前 Bot" onClose={onClose}>
          <label>名称<input aria-label="名称输入" /></label>
        </C.Modal>
      </div>,
    );
    const dialog = screen.getByRole('dialog', { name: '模型设置' });
    expect(dialog.className).toBe('cs-modal');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.getAttribute('aria-describedby')).toBe(screen.getByText('只影响当前 Bot').id);
    expect(dialog.closest('.cs-shell')).toBeTruthy();
    expect(dialog.closest('.cs-modalHost')).toBeTruthy();
    const close = screen.getByRole('button', { name: '关闭' });
    expect(close.className).toBe('cs-iconButton cs-modalClose');
    expect(document.activeElement).toBe(close);
    const input = screen.getByLabelText('名称输入');
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(input);
    fireEvent.keyDown(input, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
    await waitFor(() => expect(document.activeElement).toBe(opener));
    opener.remove();
  });

  it('renders ConfirmDialog through Radix AlertDialog while keeping the dialog role and explicit confirm', () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <C.ConfirmDialog
        title="删除创作记录"
        message="只删除雕龙阁里的这条记录。"
        confirmLabel="删除记录"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );
    const dialog = screen.getByRole('dialog', { name: '删除创作记录' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-describedby')).toBe(screen.getByText('只删除雕龙阁里的这条记录。').id);
    const cancel = screen.getByRole('button', { name: '取消' });
    expect(document.activeElement).toBe(cancel);
    const confirm = screen.getByRole('button', { name: '删除记录' });
    expect(confirm.className).toBe('cs-btn cs-btn--danger');
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.mouseDown(document.querySelector('.cs-modalBackdrop')!);
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(cancel, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(2);
    fireEvent.click(cancel);
    expect(onCancel).toHaveBeenCalledTimes(3);
  });

  it('renders Drawer as a right-side focus-trapped dialog with close, backdrop and Esc handling', async () => {
    const onClose = vi.fn();
    const opener = document.createElement('button');
    opener.textContent = '打开工作台';
    document.body.appendChild(opener);
    opener.focus();
    const { unmount } = render(
      <div className="cs-shell">
        <C.Drawer title="工作台" onClose={onClose} footer={<a href="https://example.com">长期记忆</a>}>
          <button type="button">待确认 2</button>
        </C.Drawer>
      </div>,
    );
    const dialog = screen.getByRole('dialog', { name: '工作台' });
    expect(dialog.className).toBe('cs-drawer');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.closest('.cs-shell')).toBeTruthy();
    const close = screen.getByRole('button', { name: '关闭' });
    await waitFor(() => expect(document.activeElement).toBe(close));
    fireEvent.click(screen.getByRole('button', { name: '待确认 2' }));
    fireEvent.keyDown(screen.getByRole('button', { name: '待确认 2' }), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.mouseDown(document.querySelector('.cs-drawerBackdrop')!);
    expect(onClose).toHaveBeenCalledTimes(2);
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(3);
    expect(screen.getByText('长期记忆')).toBeTruthy();
    unmount();
    await waitFor(() => expect(document.activeElement).toBe(opener));
    opener.remove();
  });
});

describe('UI kit · icon-first controls and explanation', () => {
  it('renders icon badges, chips, stats and an accessible info tip', async () => {
    render(
      <div className="cs-shell">
        <C.Badge tone="success" icon="circleCheck">可用</C.Badge>
        <C.Chip small icon="cpu">模型</C.Chip>
        <C.Stat icon="cloud" label="模型服务" value="3" />
        <C.InfoTip label="查看当前离线说明" side="right" align="start" heading="离线说明">远端当前离线，本地缓存仍可用。</C.InfoTip>
      </div>,
    );
    expect(screen.getByText('可用')).toBeTruthy();
    expect(screen.getByText('模型')).toBeTruthy();
    expect(screen.getByText('模型服务').parentElement?.textContent).toContain('模型服务 3');
    expect(screen.getByLabelText('查看当前离线说明')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('查看当前离线说明'));
    await waitFor(() => expect(screen.getByText('远端当前离线，本地缓存仍可用。')).toBeTruthy());
    expect(screen.getByText('离线说明')).toBeTruthy();
    const tip = screen.getByText('远端当前离线，本地缓存仍可用。').closest('.cs-tooltip');
    expect(tip?.getAttribute('data-align')).toBe('start');
    expect(tip?.getAttribute('data-side')).toBe('right');
    const host = tip?.closest('.cs-tooltipHost');
    expect(host).toBeTruthy();
    expect(host?.closest('.cs-shell')).toBeTruthy();
  });

  it('opens a structured tooltip from its focusable child and honours placement', async () => {
    render(
      <div className="cs-shell">
        <C.Tooltip content="包含正在运行的会话、待处理队列与尚未结算的操作。" heading="运行中任务" side="right" align="start" delayDuration={0}>
          <button type="button">查看状态说明</button>
        </C.Tooltip>
      </div>,
    );
    fireEvent.focus(screen.getByRole('button', { name: '查看状态说明' }));
    await waitFor(() => expect(screen.getByText('包含正在运行的会话、待处理队列与尚未结算的操作。')).toBeTruthy());
    expect(screen.getByText('运行中任务')).toBeTruthy();
    const tip = screen.getByText('包含正在运行的会话、待处理队列与尚未结算的操作。').closest('.cs-tooltip');
    expect(tip?.getAttribute('data-align')).toBe('start');
    expect(tip?.getAttribute('data-side')).toBe('right');
    expect(tip?.closest('.cs-tooltipHost')?.closest('.cs-shell')).toBeTruthy();
  });

  it('re-binds a tooltip host when content appears after mount', async () => {
    const { rerender } = render(<div className="cs-shell"><C.Tooltip content=""><button type="button">查看说明</button></C.Tooltip></div>);
    rerender(<div className="cs-shell"><C.Tooltip content="出现后的说明" delayDuration={0}><button type="button">查看说明</button></C.Tooltip></div>);
    fireEvent.focus(screen.getByRole('button', { name: '查看说明' }));
    await waitFor(() => expect(screen.getByText('出现后的说明')).toBeTruthy());
    expect(screen.getByText('出现后的说明').closest('.cs-tooltipHost')?.closest('.cs-shell')).toBeTruthy();
  });

  it('switches icon tabs with Radix semantics and mounts only the active panel', () => {
    const onChange = vi.fn();
    const props = {
      ariaLabel: '工作区',
      onChange,
      items: [
        { value: 'models', label: '模型', icon: 'cloud' },
        { value: 'runtimes', label: '执行运行时', icon: 'terminal' },
      ],
    };
    const { rerender } = render(
      <C.Tabs {...props} value="models">
        <C.TabPanel value="models">模型内容</C.TabPanel>
        <C.TabPanel value="runtimes">运行时内容</C.TabPanel>
      </C.Tabs>,
    );
    expect(screen.getByRole('tab', { name: '模型' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').textContent).toContain('模型内容');
    expect(screen.queryByText('运行时内容')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: '执行运行时' }));
    expect(onChange).toHaveBeenCalledWith('runtimes');
    rerender(
      <C.Tabs {...props} value="runtimes">
        <C.TabPanel value="models">模型内容</C.TabPanel>
        <C.TabPanel value="runtimes">运行时内容</C.TabPanel>
      </C.Tabs>,
    );
    expect(screen.getByRole('tabpanel').textContent).toContain('运行时内容');
    expect(screen.queryByText('模型内容')).toBeNull();
  });
});
