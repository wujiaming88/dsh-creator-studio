// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { addCreation, uiBrief, uiSnapshot, UI_NOW } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

function setup(snapshot = uiSnapshot()) {
  const runAction = vi.fn();
  const onOpenSession = vi.fn().mockResolvedValue(true);
  const view = render(<C.CreatePage snapshot={snapshot} runAction={runAction} onOpenSession={onOpenSession} />);
  return { snapshot, runAction, onOpenSession, view };
}

function workbench() {
  return screen.getByRole('dialog', { name: '工作台' });
}

function openWorkbench(tab?: '待确认' | '任务' | '创作记录') {
  fireEvent.click(screen.getByRole('button', { name: /^工作台/ }));
  if (tab) {
    fireEvent.click(within(workbench()).getByRole('button', { name: new RegExp(`^${tab}(?: \\d+)?$`) }));
  }
  return workbench();
}

function openRecords() {
  openWorkbench('创作记录');
}

function openPendingReview() {
  const dialog = openWorkbench('待确认');
  fireEvent.click(within(dialog).getAllByRole('button', { name: '审阅任务书' })[0]);
}

function platformTrigger() {
  return screen.getByRole('button', { name: '指定平台（可选）' }) as HTMLButtonElement;
}

function openPlatforms() {
  fireEvent.click(platformTrigger());
  return screen.getByRole('listbox', { name: '指定平台（可选）' });
}

describe('CreatePage main Bot composer', () => {
  it('separates pending review from the main Bot conversation without losing in-progress input', () => {
    const snapshot = uiSnapshot();
    addCreation(snapshot, { brief: uiBrief({ title: '待确认的版式测试任务书' }) });
    setup(snapshot);

    // The conversation owns the first screen even when a brief is waiting; the
    // workbench stays closed and surfaces pending work via its top-bar count.
    expect(screen.getByLabelText('给主 Bot 发消息')).toBeTruthy();
    expect(screen.queryByLabelText('任务书标题')).toBeNull();
    expect(screen.queryByRole('dialog', { name: '工作台' })).toBeNull();
    expect(screen.getByRole('button', { name: '工作台，1 项待确认' })).toBeTruthy();
    expect(screen.queryByText('有 1 项等待你确认。')).toBeNull();

    fireEvent.change(screen.getByLabelText('给主 Bot 发消息'), { target: { value: '还没写完的新想法' } });
    openPendingReview();
    expect((screen.getByLabelText('任务书标题') as HTMLInputElement).value).toBe('待确认的版式测试任务书');
    expect(screen.queryByLabelText('给主 Bot 发消息')).toBeNull();
    expect(screen.queryByRole('dialog', { name: '工作台' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '返回对话' }));
    expect(screen.getByLabelText('给主 Bot 发消息')).toBeTruthy();
    expect(screen.queryByText('指定 Bot（可选）', { selector: '.cs-composerLabel' })).toBeNull();
    expect(screen.queryByText('指定平台（可选）', { selector: '.cs-composerLabel' })).toBeNull();
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('还没写完的新想法');
  });

  it('sends the idea to the main Bot and treats optional platform choices as message constraints', async () => {
    const snapshot = uiSnapshot();
    const { runAction, onOpenSession } = setup(snapshot);
    const submit = screen.getByRole('button', { name: '发送' });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByLabelText('指定 Bot（可选）') as HTMLSelectElement).value).toBe('');
    expect(screen.getAllByText('大模型研究').length).toBeGreaterThan(0);
    // The composer stays a conversation input: no Bot description, Skill chips, onboarding copy or empty recent list.
    expect(screen.queryByText(/追踪大模型能力、训练与推理、评测与安全/)).toBeNull();
    expect(screen.queryByText('还没有创作会话')).toBeNull();
    expect(screen.queryByRole('heading', { name: '创作记录' })).toBeNull();
    expect(screen.queryByText('先出任务书')).toBeNull();
    expect(screen.getByLabelText('给主 Bot 发消息').getAttribute('placeholder')).toBe('给主 Bot 发消息…');

    fireEvent.change(screen.getByLabelText('给主 Bot 发消息'), { target: { value: '  我想写一篇关于上下文工程的文章，背景是团队上下文越来越长，希望讲清楚取舍。  ' } });
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    openPlatforms();
    fireEvent.click(screen.getByRole('option', { name: 'X thread' }));
    expect(screen.getByRole('option', { name: 'X thread' }).getAttribute('aria-selected')).toBe('true');
    expect(platformTrigger().textContent).toContain('X thread');
    fireEvent.keyDown(screen.getByRole('option', { name: 'X thread' }), { key: 'Escape' });
    expect(screen.queryByRole('listbox', { name: '指定平台（可选）' })).toBeNull();
    expect((submit as HTMLButtonElement).disabled).toBe(false);

    runAction.mockResolvedValue({ snapshot, result: { sessionId: 'main-session-1', resumed: false, attachmentCount: 0 } });
    fireEvent.click(submit);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.chat', {
      text: '【本次指定】平台：X thread\n\n我想写一篇关于上下文工程的文章，背景是团队上下文越来越长，希望讲清楚取舍。',
      attachmentIds: [],
    }));
    expect(onOpenSession).not.toHaveBeenCalled();
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('');
    expect(platformTrigger().textContent).toContain('不限平台');
  });

  it('sends on Enter, keeps Shift+Enter as newline, switches roles and selects multiple platforms from the dropdown', async () => {
    const snapshot = uiSnapshot();
    const { runAction, onOpenSession } = setup(snapshot);
    fireEvent.change(screen.getByLabelText('指定 Bot（可选）'), { target: { value: 'role-cloud-native' } });
    expect((screen.getByLabelText('指定 Bot（可选）') as HTMLSelectElement).value).toBe('role-cloud-native');
    expect(screen.queryByText(/围绕容器、Kubernetes、平台工程/)).toBeNull();
    openPlatforms();
    expect(screen.queryByRole('button', { name: /小红书图文/ })).toBeNull();
    fireEvent.click(screen.getByRole('option', { name: '小红书图文' }));
    fireEvent.click(screen.getByRole('option', { name: 'B 站视频策划' }));
    expect(screen.getByRole('option', { name: '小红书图文' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('option', { name: 'B 站视频策划' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('option', { name: 'B 站视频策划' }));
    expect(screen.getByRole('option', { name: 'B 站视频策划' }).getAttribute('aria-selected')).toBe('false');
    expect(platformTrigger().textContent).toContain('小红书图文');
    fireEvent.keyDown(screen.getByRole('option', { name: '小红书图文' }), { key: 'Escape' });
    fireEvent.change(screen.getByLabelText('给主 Bot 发消息'), { target: { value: '写一篇云原生稳定性文章' } });
    runAction.mockResolvedValue({ snapshot, result: { sessionId: 'main-session-1', resumed: false } });
    fireEvent.keyDown(screen.getByLabelText('给主 Bot 发消息'), { key: 'Enter', shiftKey: true });
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByLabelText('给主 Bot 发消息'), { key: 'Enter' });
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(runAction.mock.calls[0][1]).toEqual({
      text: '【本次指定】Bot：云原生技术；平台：小红书图文\n\n写一篇云原生稳定性文章',
      attachmentIds: [],
    });
    expect(onOpenSession).not.toHaveBeenCalled();
  });

  it('does not block sending to the main Bot or confirming a brief when the Bot follows DSH defaults', async () => {
    const snapshot = uiSnapshot();
    for (const role of snapshot.roles) role.model = null;
    const { runAction, onOpenSession } = setup(snapshot);
    expect(screen.queryByText('选择文本模型后才能开始。')).toBeNull();
    fireEvent.change(screen.getByLabelText('给主 Bot 发消息'), { target: { value: '想法' } });
    openPlatforms();
    fireEvent.click(screen.getByRole('option', { name: '小红书图文' }));
    expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(false);
    runAction.mockResolvedValue({ snapshot, result: { sessionId: 'main-default-1', resumed: false } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.chat', expect.objectContaining({
      text: '【本次指定】平台：小红书图文\n\n想法',
    })));
    expect(onOpenSession).not.toHaveBeenCalled();

    cleanup();
    const review = uiSnapshot();
    review.roles[0].model = null;
    addCreation(review, { brief: uiBrief() });
    const second = setup(review);
    openPendingReview();
    const confirm = screen.getByRole('button', { name: '开始创作' }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(false);
    second.runAction.mockResolvedValue({ snapshot: review, result: { creationId: 'creation_1', sessionId: 'exec-default-1' } });
    fireEvent.click(confirm);
    await waitFor(() => expect(second.runAction).toHaveBeenCalledWith('creation.execute', expect.objectContaining({ creationId: 'creation_1' })));
    expect(second.onOpenSession).toHaveBeenCalledWith('exec-default-1');
  });

  it('keeps the message when main.chat fails and sends on Enter only when complete', async () => {
    const snapshot = uiSnapshot();
    const { runAction, onOpenSession } = setup(snapshot);
    // Submitting an incomplete form is a no-op (covers the early return).
    fireEvent.submit(screen.getByLabelText('给主 Bot 发消息').closest('form')!);
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('给主 Bot 发消息'), { target: { value: '保留的想法' } });
    runAction.mockResolvedValueOnce(null);
    fireEvent.keyDown(screen.getByLabelText('给主 Bot 发消息'), { key: 'Enter' });
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((screen.getByRole('button', { name: '发送' }) as HTMLButtonElement).disabled).toBe(false));
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('保留的想法');
    expect(onOpenSession).not.toHaveBeenCalled();
  });

  it('does not send during IME composition and leaves Shift+Enter to the textarea', async () => {
    const snapshot = uiSnapshot();
    const { runAction } = setup(snapshot);
    const input = screen.getByLabelText('给主 Bot 发消息');
    fireEvent.change(input, { target: { value: '正在输入中文' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
    expect(runAction).not.toHaveBeenCalled();
    runAction.mockResolvedValue({ snapshot, result: { sessionId: 'main-ime-ok', resumed: false } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
  });

  it('uploads files pasted into the composer while leaving plain text paste to the browser', async () => {
    const snapshot = uiSnapshot();
    snapshot.creationDraft = {
      idea: '', roleId: '', channelIds: [], attachments: [], createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const { runAction } = setup(snapshot);
    const input = screen.getByLabelText('给主 Bot 发消息');
    runAction.mockResolvedValueOnce({ snapshot, result: { attachmentId: 'att_paste' } });
    const pasted = new File([new Uint8Array([137, 80, 78, 71])], '剪贴板.png', { type: 'image/png' });
    const filePaste = createEvent.paste(input, { clipboardData: { files: [pasted], items: [] } });
    fireEvent(input, filePaste);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.attachment.add', {
      name: '剪贴板.png', mediaType: 'image/png', data: 'iVBORw==',
    }));
    expect(filePaste.defaultPrevented).toBe(true);
    await waitFor(() => expect((screen.getByLabelText('上传图片或文件') as HTMLInputElement).disabled).toBe(false));

    const textPaste = createEvent.paste(input, { clipboardData: { files: [], items: [{ kind: 'string' }] } });
    fireEvent(input, textPaste);
    expect(textPaste.defaultPrevented).toBe(false);
    expect(runAction).toHaveBeenCalledTimes(1);
  });

  it('falls back to clipboard items and gives unnamed pasted files readable names', async () => {
    const snapshot = uiSnapshot();
    snapshot.creationDraft = {
      idea: '', roleId: '', channelIds: [], attachments: [], createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const { runAction } = setup(snapshot);
    runAction.mockResolvedValue({ snapshot, result: { attachmentId: 'att_item' } });
    const input = screen.getByLabelText('给主 Bot 发消息');
    const image = new File([new Uint8Array([137, 80, 78, 71])], '', { type: 'image/png' });
    const other = new File(['abc'], '', { type: '' });
    const paste = createEvent.paste(input, {
      clipboardData: {
        files: [],
        items: [
          { kind: 'string' },
          { kind: 'file', getAsFile: () => null },
          { kind: 'file', getAsFile: () => image },
          { kind: 'file', getAsFile: () => other },
        ],
      },
    });
    fireEvent(input, paste);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.attachment.add', {
      name: '粘贴图片-1.png', mediaType: 'image/png', data: 'iVBORw==',
    }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.attachment.add', {
      name: '粘贴附件-2', mediaType: 'application/octet-stream', data: 'YWJj',
    }));
    expect(runAction).toHaveBeenCalledTimes(2);
    expect(paste.defaultPrevented).toBe(true);
  });

  it('shows a waiting strip for a brief in progress and opens its native session', () => {
    const snapshot = uiSnapshot();
    const creation = addCreation(snapshot, { idea: '这是一段很长很长的想法，用来测试省略号是否出现在正在生成的任务书提示里，再多写一些字。' });
    const { onOpenSession } = setup(snapshot);
    expect(screen.getByText('「大模型研究」正在生成任务书')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '查看会话' })[0]);
    expect(onOpenSession).toHaveBeenCalledWith(creation.briefSessionId);
    openRecords();
    // The waiting strip no longer repeats the idea; it only remains as the recent row's title.
    expect(screen.getAllByText(/这是一段很长很长的想法/)).toHaveLength(1);
    expect(screen.getByText('生成中')).toBeTruthy();
  });

  it('lets the user edit and confirm a generated brief, and opens the execution session', async () => {
    const snapshot = uiSnapshot();
    const creation = addCreation(snapshot, { brief: uiBrief() });
    const { runAction, onOpenSession } = setup(snapshot);
    openPendingReview();
    expect(screen.queryByRole('heading', { name: '先确认这次要做什么' })).toBeNull();
    expect(screen.queryByText(/这是任务书会话的产出/)).toBeNull();
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '上下文工程不是塞更多材料');
    expect(screen.getByLabelText('任务书正文')).toHaveProperty('value', expect.stringContaining('团队里的上下文越来越长'));
    expect(screen.getAllByText('大模型研究').length).toBeGreaterThan(0);
    expect(screen.getAllByText('小红书图文').length).toBeGreaterThan(0);
    expect(screen.getByText('原始想法')).toBeTruthy();
    // The waiting strip is absent while the brief is awaiting confirmation.
    expect(screen.queryByText(/正在生成任务书/)).toBeNull();

    fireEvent.change(screen.getByLabelText('任务书标题'), { target: { value: '  我改过的标题  ' } });
    fireEvent.change(screen.getByLabelText('任务书正文'), { target: { value: '我改过的任务书正文' } });
    expect(screen.queryByText(/确认后启动执行会话/)).toBeNull();
    runAction.mockResolvedValue({ snapshot, result: { creationId: creation.id, sessionId: 'exec-session-1' } });
    fireEvent.click(screen.getByRole('button', { name: '开始创作' }));
    await waitFor(() => expect(onOpenSession).toHaveBeenCalledWith('exec-session-1'));
    expect(runAction).toHaveBeenCalledWith('creation.execute', { creationId: creation.id, title: '  我改过的标题  ', content: '我改过的任务书正文' });
    expect((screen.getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /让 Agent 修改/ }));
    expect(onOpenSession).toHaveBeenCalledWith(creation.briefSessionId);
  });

  it('does not confirm an empty brief and surfaces a failed execute', async () => {
    const snapshot = uiSnapshot();
    const creation = addCreation(snapshot, { brief: uiBrief() });
    const { runAction, onOpenSession } = setup(snapshot);
    openPendingReview();
    fireEvent.change(screen.getByLabelText('任务书标题'), { target: { value: '   ' } });
    expect((screen.getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByText('标题和任务书正文不能为空。')).toBeNull();
    fireEvent.change(screen.getByLabelText('任务书标题'), { target: { value: '恢复标题' } });
    runAction.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: '开始创作' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(onOpenSession).not.toHaveBeenCalled();
    await waitFor(() => expect((screen.getByRole('button', { name: '开始创作' }) as HTMLButtonElement).disabled).toBe(false));
    expect(creation.brief?.title).toBe('上下文工程不是塞更多材料');
  });

  it('switches between multiple pending briefs from the workbench tabs and the recent list', async () => {
    const snapshot = uiSnapshot();
    const first = addCreation(snapshot, { index: 1, roleName: '大模型研究', brief: uiBrief({ title: '第一份任务书' }) });
    const second = addCreation(snapshot, { index: 2, roleName: '云原生技术', brief: uiBrief({ title: '第二份任务书' }), channelNames: ['小红书图文'] });
    const scrollIntoView = vi.fn();
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView });
    setup(snapshot);
    const dialog = openWorkbench('待确认');
    expect(within(dialog).getAllByRole('button', { name: '审阅任务书' })).toHaveLength(2);
    fireEvent.click(within(dialog).getAllByRole('button', { name: '审阅任务书' })[0]);
    expect(screen.getAllByRole('button', { name: '第二份任务书' }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '第二份任务书');
    fireEvent.click(screen.getByRole('button', { name: '第一份任务书' }));
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '第一份任务书');
    fireEvent.click(screen.getByRole('button', { name: '第二份任务书' }));
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '第二份任务书');

    // Recent rows are newest-first: second, first. Reviewing from the list opens the selected brief.
    openRecords();
    const reviewButtons = within(workbench()).getAllByRole('button', { name: '审阅任务书' });
    fireEvent.click(reviewButtons[1]);
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', '第一份任务书');
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' }));
    // Pending rows only expose the next action; the brief card already offers the Agent conversation.
    expect(screen.queryAllByRole('button', { name: '任务书会话' })).toHaveLength(0);
  });

  it('renders recent session rows for every stage and opens the right native session', () => {
    const snapshot = uiSnapshot();
    const executed = addCreation(snapshot, {
      index: 1, id: 'creation_exec', roleName: '大模型研究',
      brief: uiBrief({ title: '已确认任务书' }), executionSessionId: 'exec-session-1', executedAt: '2026-03-03T08:01:00.000Z',
    });
    const pending = addCreation(snapshot, { index: 2, id: 'creation_pending', roleName: '云原生技术', brief: uiBrief({ title: '待确认的任务书' }), channelNames: ['X thread'] });
    const generating = addCreation(snapshot, { index: 3, id: 'creation_waiting', roleName: 'AI 产品与创业', channelNames: ['B 站视频策划'] });
    const { onOpenSession } = setup(snapshot);
    openRecords();
    expect(screen.getAllByText('进行中').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('待确认').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('生成中').length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole('button', { name: '打开执行会话' }));
    expect(onOpenSession).toHaveBeenCalledWith(executed.executionSessionId);
    fireEvent.click(screen.getAllByRole('button', { name: '查看会话' })[0]);
    expect(onOpenSession).toHaveBeenCalledWith(generating.briefSessionId);
    const viewButtons = screen.getAllByRole('button', { name: '查看会话' });
    fireEvent.click(viewButtons[viewButtons.length - 1]);
    expect(onOpenSession).toHaveBeenCalledTimes(3);
    expect(screen.getAllByRole('button', { name: '任务书会话' })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '任务书会话' }));
    expect(onOpenSession).toHaveBeenCalledWith(executed.briefSessionId);
    expect(screen.queryByText('3 项')).toBeNull();
    // Recent list click on the second pending row's review button just selects it.
    expect(screen.getAllByRole('button', { name: '审阅任务书' })).toHaveLength(1);
    fireEvent.click(screen.getAllByRole('button', { name: '审阅任务书' })[0]);
    expect(screen.getByLabelText('任务书标题')).toHaveProperty('value', pending.brief?.title);
  });

  it('starts with optional selections empty and clears input, selections and draft attachments', async () => {
    const snapshot = uiSnapshot();
    const { runAction } = setup(snapshot);
    const clear = screen.getByRole('button', { name: '清空输入' }) as HTMLButtonElement;
    expect(clear.disabled).toBe(true);
    expect((screen.getByLabelText('指定 Bot（可选）') as HTMLSelectElement).value).toBe('');
    fireEvent.change(screen.getByLabelText('指定 Bot（可选）'), { target: { value: 'role-cloud-native' } });
    fireEvent.change(screen.getByLabelText('给主 Bot 发消息'), { target: { value: '  先输入的消息  ' } });
    openPlatforms();
    fireEvent.click(screen.getByRole('option', { name: 'X thread' }));
    fireEvent.keyDown(screen.getByRole('option', { name: 'X thread' }), { key: 'Escape' });
    expect(clear.disabled).toBe(false);
    runAction.mockResolvedValueOnce({ snapshot, result: { cleared: true } });
    fireEvent.click(clear);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.draft.clear'));
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('');
    expect((screen.getByLabelText('指定 Bot（可选）') as HTMLSelectElement).value).toBe('');
    expect(platformTrigger().textContent).toContain('不限平台');

    cleanup();
    const withDraft = uiSnapshot();
    withDraft.creationDraft = {
      idea: '恢复的草稿想法', roleId: 'role-cloud-native', channelIds: ['x'], attachments: [],
      createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const second = setup(withDraft);
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('恢复的草稿想法');
    expect((screen.getByLabelText('指定 Bot（可选）') as HTMLSelectElement).value).toBe('role-cloud-native');
    expect(platformTrigger().textContent).toContain('X thread');
    second.runAction.mockResolvedValueOnce({ snapshot: withDraft, result: { cleared: true } });
    fireEvent.click(screen.getByRole('button', { name: '清空输入' }));
    await waitFor(() => expect(second.runAction).toHaveBeenCalledWith('creation.draft.clear'));
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('');
    expect((screen.getByLabelText('指定 Bot（可选）') as HTMLSelectElement).value).toBe('');
    expect(platformTrigger().textContent).toContain('不限平台');
  });

  it('keeps the composer when clearing fails', async () => {
    const withDraft = uiSnapshot();
    withDraft.creationDraft = {
      idea: '无法清空的草稿', roleId: 'role-llm-research', channelIds: ['x'], attachments: [],
      createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const { runAction } = setup(withDraft);
    runAction.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: '清空输入' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.draft.clear'));
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('无法清空的草稿');
    expect(platformTrigger().textContent).toContain('X thread');
  });

  it('uploads and removes draft attachments and surfaces report names on the brief review', async () => {
    const snapshot = uiSnapshot();
    snapshot.creationDraft = {
      idea: '参考这些材料', roleId: 'role-llm-research', channelIds: ['x'], attachments: [],
      createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const { runAction } = setup(snapshot);
    const input = screen.getByLabelText('上传图片或文件');
    fireEvent.click(screen.getByRole('button', { name: '添加附件' }));
    const image = new File([new Uint8Array([137, 80, 78, 71])], '图.png', { type: 'image/png' });
    runAction.mockResolvedValue({ snapshot, result: { attachmentId: 'att_1' } });
    fireEvent.change(input, { target: { files: [image] } });
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.attachment.add', {
      name: '图.png', mediaType: 'image/png', data: 'iVBORw==',
    }));
    expect(runAction).toHaveBeenCalledTimes(1);
    await waitFor(() => expect((screen.getByLabelText('上传图片或文件') as HTMLInputElement).disabled).toBe(false));

    cleanup();
    const withAttachments = uiSnapshot();
    const imageAttachment: any = {
      id: 'att_img', kind: 'image' as const, name: '参考图.png', mediaType: 'image/png', uploadBytes: 2048, createdAt: UI_NOW,
      image: { attachmentId: 'sha256:img', mediaType: 'image/png', bytes: 2048, width: 800, height: 600, name: '参考图.png' },
    };
    const fileAttachment = {
      id: 'att_file', kind: 'file' as const, name: '资料.txt', mediaType: 'text/plain', uploadBytes: 42, createdAt: UI_NOW,
      file: { attachmentId: 'sha256:file', name: '资料.txt', bytes: 42 },
    };
    withAttachments.creationDraft = {
      idea: '参考这些材料', roleId: 'role-llm-research', channelIds: ['x'], attachments: [imageAttachment, fileAttachment],
      createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const second = setup(withAttachments);
    expect(screen.getByText('参考图.png')).toBeTruthy();
    expect(screen.getByTitle('参考图.png · 800×600 · 2.0 KB')).toBeTruthy();
    expect(screen.getByText('资料.txt')).toBeTruthy();
    expect(screen.getByTitle('资料.txt · 42 B')).toBeTruthy();
    second.runAction.mockResolvedValueOnce({ snapshot: withAttachments, result: {} });
    fireEvent.click(screen.getByRole('button', { name: '移除附件 参考图.png' }));
    await waitFor(() => expect(second.runAction).toHaveBeenCalledWith('creation.attachment.remove', { attachmentId: 'att_img' }));

    cleanup();
    const briefSnapshot = uiSnapshot();
    addCreation(briefSnapshot, { attachments: [imageAttachment, fileAttachment], brief: uiBrief({ title: '带附件的任务书' }) });
    setup(briefSnapshot);
    openPendingReview();
    const reviewFiles = screen.getByLabelText('本次附件');
    expect(reviewFiles.textContent).toContain('参考图.png');
    expect(reviewFiles.textContent).toContain('资料.txt');
  });

  it('rejects an oversized local attachment before calling the host', async () => {
    const snapshot = uiSnapshot();
    snapshot.creationDraft = {
      idea: '参考这些材料', roleId: 'role-llm-research', channelIds: ['x'], attachments: [],
      createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const { runAction } = setup(snapshot);
    const input = screen.getByLabelText('上传图片或文件');
    fireEvent.change(input, { target: { files: [] } });
    expect(runAction).not.toHaveBeenCalled();
    const huge = new File(['x'], '巨大.bin', { type: 'application/octet-stream' });
    Object.defineProperty(huge, 'size', { value: 20 * 1024 * 1024 + 1 });
    fireEvent.change(input, { target: { files: [huge] } });
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('超过单个 20.0 MB 上限'));
    expect(runAction).not.toHaveBeenCalled();
  });

  it('stops on rejected or unreadable attachments, and enforces the eight-file client limit', async () => {
    const base = uiSnapshot();
    base.creationDraft = {
      idea: '附件错误路径', roleId: 'role-llm-research', channelIds: ['x'], attachments: [],
      createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const rejected = setup(base);
    rejected.runAction.mockResolvedValueOnce(null);
    fireEvent.change(screen.getByLabelText('上传图片或文件'), {
      target: { files: [new File(['abc'], 'a.txt', { type: 'text/plain' })] },
    });
    await waitFor(() => expect(rejected.runAction).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((screen.getByLabelText('上传图片或文件') as HTMLInputElement).disabled).toBe(false));

    cleanup();
    const unreadable = setup(base);
    const badFile = { name: '坏.txt', type: 'text/plain', size: 5, arrayBuffer: async () => { throw new Error('本地读取失败'); } };
    fireEvent.change(screen.getByLabelText('上传图片或文件'), { target: { files: [badFile] } });
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('本地读取失败'));
    expect(unreadable.runAction).not.toHaveBeenCalled();

    cleanup();
    const nearlyFull = uiSnapshot();
    nearlyFull.creationDraft = {
      idea: '附件数量限制', roleId: 'role-llm-research', channelIds: ['x'],
      attachments: Array.from({ length: 7 }, (_, index) => ({
        id: `att_${index}`, kind: 'file' as const, name: `a${index}.txt`, mediaType: 'text/plain', uploadBytes: 3, createdAt: UI_NOW,
        file: { attachmentId: `sha256:${index}`, name: `a${index}.txt`, bytes: 3 },
      })),
      createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const limited = setup(nearlyFull);
    limited.runAction.mockResolvedValue({ snapshot: nearlyFull, result: { attachmentId: 'new' } });
    fireEvent.change(screen.getByLabelText('上传图片或文件'), {
      target: { files: [new File(['a'], 'a.txt', { type: 'text/plain' }), new File(['b'], 'b.txt', { type: 'text/plain' })] },
    });
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('最多添加 8 个附件'));
    expect(limited.runAction).toHaveBeenCalledWith('creation.attachment.add', expect.objectContaining({ name: 'a.txt' }));
    expect(limited.runAction).not.toHaveBeenCalledWith('creation.attachment.add', expect.objectContaining({ name: 'b.txt' }));
    expect(limited.runAction).not.toHaveBeenCalledWith('creation.draft.save', expect.anything());
  });

  it('sends pending composer attachments with the main Bot message and clears the text', async () => {
    const snapshot = uiSnapshot();
    snapshot.creationDraft = {
      idea: '带着附件开始创作', roleId: 'role-llm-research', channelIds: ['x'], attachments: [{
        id: 'att_img', kind: 'image', name: '参考图.png', mediaType: 'image/png', uploadBytes: 2048, createdAt: UI_NOW,
        image: { attachmentId: 'sha256:img', mediaType: 'image/png', bytes: 2048, width: 800, height: 600 },
      }],
      createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const { runAction, onOpenSession } = setup(snapshot);
    runAction.mockResolvedValue({ snapshot, result: { sessionId: 'main-with-files', resumed: false, attachmentCount: 1 } });
    fireEvent.click(screen.getByRole('button', { name: '发送' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('main.chat', {
      text: '【本次指定】Bot：大模型研究；平台：X thread\n\n带着附件开始创作',
      attachmentIds: ['att_img'],
    }));
    expect(onOpenSession).not.toHaveBeenCalled();
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('');
  });

  it('shows lifecycle controls, filters archived records, and confirms deletion', async () => {
    const snapshot = uiSnapshot();
    addCreation(snapshot, {
      index: 1, id: 'creation_exec', brief: uiBrief({ title: '进行中的任务' }), executionSessionId: 'exec-1', executedAt: UI_NOW,
    });
    addCreation(snapshot, {
      index: 2, id: 'creation_done', brief: uiBrief({ title: '已完成任务' }), executionSessionId: 'exec-2', executedAt: UI_NOW, completedAt: UI_NOW,
    });
    addCreation(snapshot, {
      index: 3, id: 'creation_archived', brief: uiBrief({ title: '旧创作' }), executionSessionId: 'exec-3', executedAt: UI_NOW, archivedAt: UI_NOW,
    });
    const { runAction } = setup(snapshot);
    openRecords();
    runAction.mockResolvedValue({ snapshot, result: {} });
    expect(screen.getAllByText('进行中').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('已完成').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('旧创作')).toBeNull();
    expect(screen.queryByRole('button', { name: /标记完成：已完成任务/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '标记完成：进行中的任务' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.complete', { creationId: 'creation_exec' }, '已标记完成。'));
    fireEvent.click(screen.getByRole('button', { name: '归档：进行中的任务' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.archive', { creationId: 'creation_exec' }, '已归档。'));
    fireEvent.click(screen.getByRole('button', { name: '重新打开：已完成任务' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.reopen', { creationId: 'creation_done' }, '已重新打开。'));

    fireEvent.click(screen.getByRole('button', { name: /^已归档/ }));
    expect(screen.getByText('旧创作')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '恢复：旧创作' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.restore', { creationId: 'creation_archived' }, '已恢复。'));
    fireEvent.click(screen.getByRole('button', { name: '删除记录：旧创作' }));
    expect(screen.getByRole('dialog', { name: '删除创作记录' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: '删除创作记录' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '删除记录：旧创作' }));
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog', { name: '删除创作记录' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '删除记录：旧创作' }));
    fireEvent.click(screen.getByRole('button', { name: '删除记录' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.delete', { creationId: 'creation_archived' }, '创作记录已删除。'));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '删除创作记录' })).toBeNull());
  });

  it('reuses a record into the composer as a new draft', async () => {
    const snapshot = uiSnapshot();
    const creation = addCreation(snapshot, { index: 1, id: 'creation_reuse', idea: '复用的旧想法' });
    snapshot.creations.find(item => item.id === creation.id)!.roleName = '大模型研究';
    const reusedSnapshot = uiSnapshot();
    reusedSnapshot.creationDraft = {
      idea: '复用的旧想法', roleId: 'role-cloud-native', channelIds: ['x'], attachments: [],
      createdAt: UI_NOW, updatedAt: UI_NOW,
    };
    const { runAction } = setup(snapshot);
    openRecords();
    runAction.mockImplementation(async (type: string) => type === 'creation.reuse'
      ? { snapshot: reusedSnapshot, result: { creationId: creation.id, draft: reusedSnapshot.creationDraft } }
      : { snapshot, result: {} });
    fireEvent.click(screen.getByRole('button', { name: '复用为对话输入：复用的旧想法' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('creation.reuse', { creationId: 'creation_reuse' }, '已载入到对话输入框。'));
    await waitFor(() => expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('复用的旧想法'));
    expect((screen.getByLabelText('指定 Bot（可选）') as HTMLSelectElement).value).toBe('role-cloud-native');
    expect(platformTrigger().textContent).toContain('X thread');
  });

  it('leaves the composer untouched when reuse fails or returns no draft', async () => {
    const snapshot = uiSnapshot();
    addCreation(snapshot, { index: 1, id: 'creation_reuse', idea: '不能复用的旧想法' });
    const { runAction } = setup(snapshot);
    openRecords();
    runAction.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: '复用为对话输入：不能复用的旧想法' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    fireEvent.click(within(workbench()).getByRole('button', { name: '关闭' }));
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('');
    runAction.mockResolvedValueOnce({ snapshot, result: {} });
    openRecords();
    fireEvent.click(screen.getByRole('button', { name: '复用为对话输入：不能复用的旧想法' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(2));
    fireEvent.click(within(workbench()).getByRole('button', { name: '关闭' }));
    expect((screen.getByLabelText('给主 Bot 发消息') as HTMLTextAreaElement).value).toBe('');
  });
});
