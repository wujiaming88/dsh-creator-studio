// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { uiSnapshot } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

function pendingAction<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}

describe('RolesPage and RoleEditorModal', () => {
  it('renders quiet Bot cards with identity, one-line description and an edit control', () => {
    const snapshot = uiSnapshot();
    render(<C.RolesPage snapshot={snapshot} runAction={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Bot' })).toBeTruthy();
    expect(screen.getByText('大模型研究')).toBeTruthy();
    expect(screen.getByText('追踪大模型能力、训练与推理、评测与安全，把论文和发布讲成可读的判断。')).toBeTruthy();
    expect(screen.getByText('围绕容器、Kubernetes、平台工程、可观测性与稳定性，写有工程依据的技术判断。')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^编辑 / })).toHaveLength(4);
    // Agent, Skill and revision details live in the editor; the roster does not repeat them as chips.
    expect(screen.queryByText('调研 Agent')).toBeNull();
    expect(screen.queryByText('默认 · 写作 Agent')).toBeNull();
    expect(screen.queryByText('ghost-agent')).toBeNull();
    expect(screen.queryByText('未绑定 Skill')).toBeNull();
    expect(screen.queryByText('+3')).toBeNull();
    expect(screen.queryByText(/v\d+ · /)).toBeNull();
  });

  it('creates a new role with name, description, setting, preset and selected Skills', async () => {
    const snapshot = uiSnapshot();
    const request = pendingAction<any>();
    const runAction = vi.fn(() => request.promise);
    render(<C.RolesPage snapshot={snapshot} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '新建 Bot' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!);
    expect(runAction).not.toHaveBeenCalled();
    const save = () => screen.getByRole('button', { name: '保存' });
    expect((save() as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Bot 名称'), { target: { value: '数据工程' } });
    expect((save() as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('领域简介'), { target: { value: '讲清楚数据平台的工程实践。' } });
    fireEvent.change(screen.getByLabelText('领域设定'), { target: { value: '你是数据工程领域的协作 Bot。' } });
    const source = screen.getByRole('checkbox', { name: /来源核查/ }) as HTMLInputElement;
    const review = screen.getByRole('checkbox', { name: /审稿红线/ }) as HTMLInputElement;
    expect(source.checked).toBe(false);
    fireEvent.click(source);
    fireEvent.click(review);
    fireEvent.click(source);
    fireEvent.click(source);
    expect(source.checked).toBe(true);
    expect(review.checked).toBe(true);
    fireEvent.click(save());
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(runAction).toHaveBeenCalledWith('role.save', {
      name: '数据工程', description: '讲清楚数据平台的工程实践。', instructions: '你是数据工程领域的协作 Bot。',
      skillIds: ['skill-review-gate', 'skill-source-check'],
      execution: { environmentId: 'dsh', agentId: null },
    }, 'Bot 已创建。');
    expect(screen.getByRole('button', { name: /正在保存/ }).hasAttribute('disabled')).toBe(true);
    request.resolve({ snapshot, result: { roleId: 'new-role' } });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('edits an existing role, handles failed saves and lets the user cancel', async () => {
    const snapshot = uiSnapshot();
    const runAction = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ snapshot, result: {} });
    render(<C.RolesPage snapshot={snapshot} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    const dialog = screen.getByRole('dialog');
    expect((screen.getByLabelText('Bot 名称') as HTMLInputElement).value).toBe('大模型研究');
    expect((screen.getByLabelText('领域简介') as HTMLInputElement).value).toContain('追踪大模型能力');
    expect((screen.getByLabelText('领域设定') as HTMLTextAreaElement).value).toContain('大模型研究');
    expect((screen.getByRole('checkbox', { name: /来源核查/ }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: /来源核查/ }));
    fireEvent.change(screen.getByLabelText('Bot 名称'), { target: { value: '大模型研究组' } });
    fireEvent.change(screen.getByLabelText('领域简介'), { target: { value: '更聚焦模型评测。' } });
    fireEvent.change(screen.getByLabelText('领域设定'), { target: { value: '更新后的领域设定。' } });
    fireEvent.change(screen.getByLabelText('Bot Agent'), { target: { value: 'researcher' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(runAction.mock.calls[0][0]).toBe('role.save');
    expect(runAction.mock.calls[0][1]).toMatchObject({
      roleId: 'role-llm-research', name: '大模型研究组', description: '更聚焦模型评测。',
      instructions: '更新后的领域设定。', execution: { environmentId: 'dsh', agentId: 'researcher' },
    });
    expect(runAction.mock.calls[0][1].skillIds).not.toContain('skill-source-check');
    expect(runAction.mock.calls[0][2]).toBe('Bot 设定已更新。');
    await waitFor(() => expect((screen.getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByRole('dialog')).toBe(dialog);

    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(runAction).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(runAction).toHaveBeenCalledTimes(2);
  });

  it('deletes a role from its editor, keeps failures open, and protects the last role', async () => {
    const snapshot = uiSnapshot();
    const runAction = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ snapshot, result: {} });
    render(<C.RolesPage snapshot={snapshot} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    fireEvent.click(screen.getByRole('button', { name: '删除 Bot' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('role.delete', { roleId: 'role-llm-research' }, 'Bot 已删除。'));
    await waitFor(() => expect((screen.getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '删除 Bot' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    cleanup();
    const single = uiSnapshot();
    single.roles = [single.roles[0]];
    render(<C.RolesPage snapshot={single} runAction={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    const remove = screen.getByRole('button', { name: '删除 Bot' }) as HTMLButtonElement;
    expect(remove.disabled).toBe(true);
    expect(remove.getAttribute('title')).toBe('至少保留一个 Bot');
  });

  it('shows empty states for roles or Skills, plus unavailable Agent catalog guidance', () => {
    const emptyRoles = uiSnapshot();
    emptyRoles.roles = [];
    const runAction = vi.fn();
    render(<C.RolesPage snapshot={emptyRoles} runAction={runAction} />);
    expect(screen.getByText('还没有 Bot')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '新建 Bot' })[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));

    cleanup();
    const noSkills = uiSnapshot();
    noSkills.skills = [];
    noSkills.executionCatalog = { defaultEnvironmentId: 'dsh', environments: [{ id: 'dsh', name: 'DSH', kind: 'dsh', available: false, defaultAgentId: 'writer', message: '目录暂不可用', agents: [{ id: 'writer', name: '写作 Agent', isDefault: true }, { id: 'broken', name: '失效 Agent', broken: '依赖加载失败' }] }] };
    noSkills.roles[0].execution.agentId = 'ghost';
    render(<C.RolesPage snapshot={noSkills} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    expect(screen.getByText('目录暂不可用')).toBeTruthy();
    expect(screen.getByText('还没有 Skill')).toBeTruthy();
    expect((screen.getByLabelText('Bot Agent') as HTMLSelectElement).value).toBe('ghost');
    expect(screen.getByRole('option', { name: 'ghost（当前配置）' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '失效 Agent · 不可用' })).toBeTruthy();
  });

  it('shows Skill descriptions, category, file count, stable version and draft status in the Bot editor', () => {
    render(<C.RolesPage snapshot={uiSnapshot()} runAction={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '新建 Bot' }));
    const sourceCard = screen.getByRole('checkbox', { name: /来源核查/ }).closest('label')!;
    expect(sourceCard.textContent).toContain('v1 stable');
    expect(sourceCard.textContent).toContain('草稿待发布');
    expect(sourceCard.textContent).toContain('把材料拆成可追溯的来源卡');
    expect(sourceCard.textContent).toContain('核实 · 2 个文件');
    const structureCard = screen.getByRole('checkbox', { name: /母稿结构/ }).closest('label')!;
    expect(structureCard.textContent).toContain('用一个核心判断搭出可编辑、可验证的母稿结构');
    expect(structureCard.textContent).toContain('写作 · 1 个文件');
    expect(structureCard.textContent).not.toContain('草稿待发布');
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(1);
  });
});
