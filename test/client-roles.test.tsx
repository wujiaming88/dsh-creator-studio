// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { BUILT_IN_AGENT_PRESET_COPY } from '../src/host/execution';
import { uiSnapshot } from './client-support';
import { TEST_REASONING_MODEL } from './deterministic-model';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

function pendingAction<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(r => { resolve = r; });
  return { promise, resolve };
}

const ROLE_CATALOG = {
  available: true,
  default: { provider: 'test', model: 'deterministic', reasoningEffort: 'high' },
  failures: [],
  providers: [
    {
      id: 'test', name: '测试服务', models: [
        {
          id: 'deterministic', name: '测试模型',
          reasoning: { efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }, { id: 'max', name: 'Max' }], defaultEffort: 'high' },
        },
        {
          id: 'other', name: '另一模型',
          reasoning: { efforts: [{ id: 'low', name: 'Low' }], defaultEffort: 'low' },
        },
      ],
    },
    { id: 'ark', name: '方舟', models: [{ id: 'deepseek', name: 'DeepSeek' }] },
  ],
};

function catalogResponse(snapshot = uiSnapshot()) {
  return { snapshot, result: ROLE_CATALOG };
}

function actionMock(handler?: (action: string, payload?: any, message?: string) => any) {
  return vi.fn(async (action: string, payload?: any, message?: string) => {
    if (action === 'model.catalog') return catalogResponse();
    return handler ? handler(action, payload, message) : null;
  });
}

describe('RolesPage and RoleEditorModal', () => {
  it('renders quiet Bot cards with identity, summary, model summary and an edit control', () => {
    const snapshot = uiSnapshot();
    render(<C.RolesPage snapshot={snapshot} runAction={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Bot' })).toBeTruthy();
    expect(screen.getByText('大模型研究')).toBeTruthy();
    expect(screen.getByText('追踪大模型能力、训练与推理、评测与安全，把论文和发布讲成可读的判断。')).toBeTruthy();
    expect(screen.getByText('围绕容器、Kubernetes、平台工程、可观测性与稳定性，写有工程依据的技术判断。')).toBeTruthy();
    expect(screen.getByText('Agent Harness研究员')).toBeTruthy();
    expect(screen.getAllByText('测试模型 · test')).toHaveLength(5);
    expect(screen.getAllByRole('button', { name: /^编辑 / })).toHaveLength(5);
    // Agent, Skill and revision details live in the editor; the roster does not repeat them as chips.
    expect(screen.queryByText('调研 Agent')).toBeNull();
    expect(screen.queryByText('默认 · 写作 Agent')).toBeNull();
    expect(screen.queryByText('ghost-agent')).toBeNull();
    expect(screen.queryByText('未绑定 Skill')).toBeNull();
    expect(screen.queryByText('+3')).toBeNull();
    expect(screen.queryByText(/v\d+ · /)).toBeNull();
  });

  it('creates a new Bot following DSH default model with name, description, setting, preset and selected Skills', async () => {
    const snapshot = uiSnapshot();
    const request = pendingAction<any>();
    const runAction = actionMock((action) => action === 'role.save' ? request.promise : null);
    render(<C.RolesPage snapshot={snapshot} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '新建 Bot' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('option', { name: '测试服务' })).toBeTruthy());
    expect((screen.getByLabelText('Bot 模型服务') as HTMLSelectElement).value).toBe('');
    expect((screen.getByLabelText('Bot 模型') as HTMLSelectElement).disabled).toBe(true);
    expect((screen.getByLabelText('Bot 推理等级') as HTMLSelectElement).disabled).toBe(true);
    expect(screen.getByText(/这个 Bot 的任务书和执行会话跟随 DSH 默认模型与默认推理等级/)).toBeTruthy();
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!);
    expect(runAction.mock.calls.some(call => call[0] === 'role.save')).toBe(false);
    const save = () => screen.getByRole('button', { name: '保存' });
    expect((save() as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Bot 名称'), { target: { value: '数据工程' } });
    expect((save() as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('领域简介'), { target: { value: '讲清楚数据平台的工程实践。' } });
    fireEvent.change(screen.getByLabelText('领域设定'), { target: { value: '你是数据工程领域的协作 Bot。' } });
    const deepRead = screen.getByRole('checkbox', { name: /链接深读 · 小红书图文/ }) as HTMLInputElement;
    const guard = screen.getByRole('checkbox', { name: /小红书发布合规与限流应对/ }) as HTMLInputElement;
    expect(deepRead.checked).toBe(false);
    fireEvent.click(deepRead);
    fireEvent.click(guard);
    fireEvent.click(deepRead);
    fireEvent.click(deepRead);
    expect(deepRead.checked).toBe(true);
    expect(guard.checked).toBe(true);
    fireEvent.click(save());
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('role.save', {
      name: '数据工程', description: '讲清楚数据平台的工程实践。', instructions: '你是数据工程领域的协作 Bot。',
      skillIds: ['skill_3a0a08e6cb26', 'skill_2cd28bd76430'],
      execution: { environmentId: 'dsh', agentId: null },
      model: null,
    }, 'Bot 已创建。'));
    expect(screen.getByRole('button', { name: /正在保存/ }).hasAttribute('disabled')).toBe(true);
    request.resolve({ snapshot, result: { roleId: 'new-role' } });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('shows DSH Chinese Agent names and the selected preset description in a compact execution form', async () => {
    const snapshot = uiSnapshot();
    snapshot.executionCatalog = {
      defaultEnvironmentId: 'dsh',
      environments: [{
        id: 'dsh', name: 'DSH', kind: 'dsh', available: true, defaultAgentId: 'ptc',
        agents: (['standard', 'chat', 'ptc', 'minimal', 'cordis'] as const).map(id => ({
          id, name: BUILT_IN_AGENT_PRESET_COPY[id].name, description: BUILT_IN_AGENT_PRESET_COPY[id].description, isDefault: id === 'ptc',
        })),
      }],
    };
    const runAction = actionMock((action) => action === 'role.save' ? { snapshot, result: {} } : null);
    render(<C.RolesPage snapshot={snapshot} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '新建 Bot' }));
    await waitFor(() => expect(screen.getByRole('option', { name: '测试服务' })).toBeTruthy());

    const agentSelect = screen.getByLabelText('Bot Agent') as HTMLSelectElement;
    expect(agentSelect.value).toBe('');
    expect(screen.getByRole('option', { name: '默认 Agent · PTC 模式' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '标准模式' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '聊天模式' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '极简模式' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '创造模式' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /^(standard|chat|ptc|minimal|cordis)$/ })).toBeNull();
    expect(screen.getByText(BUILT_IN_AGENT_PRESET_COPY.ptc.description)).toBeTruthy();
    expect(screen.getByText(`已选 0 / ${snapshot.skills.length}`)).toBeTruthy();

    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector('.cs-roleForm')).toBeTruthy();
    expect(dialog.querySelectorAll('.cs-roleFormGrid')).toHaveLength(2);
    expect(dialog.querySelector('.cs-roleInstructions')).toBeTruthy();

    fireEvent.change(agentSelect, { target: { value: 'chat' } });
    expect(screen.getByText(BUILT_IN_AGENT_PRESET_COPY.chat.description)).toBeTruthy();
    expect(screen.queryByText(BUILT_IN_AGENT_PRESET_COPY.ptc.description)).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: /链接深读 · 小红书图文/ }));
    expect(screen.getByText(`已选 1 / ${snapshot.skills.length}`)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Bot 名称'), { target: { value: '聊天助手' } });
    fireEvent.change(screen.getByLabelText('领域设定'), { target: { value: '陪用户聊清楚问题。' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('role.save', expect.objectContaining({
      execution: { environmentId: 'dsh', agentId: 'chat' },
      skillIds: ['skill_2cd28bd76430'],
    }), 'Bot 已创建。'));
  });

  it('edits an existing role, saves its model and reasoning, handles failed saves and lets the user cancel', async () => {
    const snapshot = uiSnapshot();
    snapshot.roles[0].skillIds = ['skill_3a0a08e6cb26'];
    let saves = 0;
    const runAction = actionMock((action) => {
      if (action !== 'role.save') return null;
      saves += 1;
      return saves === 1 ? null : { snapshot, result: {} };
    });
    render(<C.RolesPage snapshot={snapshot} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    const dialog = screen.getByRole('dialog');
    expect((screen.getByLabelText('Bot 名称') as HTMLInputElement).value).toBe('大模型研究');
    expect((screen.getByLabelText('领域简介') as HTMLInputElement).value).toContain('追踪大模型能力');
    expect((screen.getByLabelText('领域设定') as HTMLTextAreaElement).value).toContain('大模型研究');
    await waitFor(() => expect(screen.getByRole('option', { name: '另一模型' })).toBeTruthy());
    expect((screen.getByLabelText('Bot 模型服务') as HTMLSelectElement).value).toBe('test');
    expect((screen.getByLabelText('Bot 模型') as HTMLSelectElement).value).toBe('deterministic');
    expect((screen.getByLabelText('Bot 推理等级') as HTMLSelectElement).value).toBe('');
    expect(screen.getByRole('option', { name: '模型默认 · High' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'High（默认）' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Bot 模型'), { target: { value: 'other' } });
    expect((screen.getByLabelText('Bot 模型') as HTMLSelectElement).value).toBe('other');
    expect((screen.getByLabelText('Bot 推理等级') as HTMLSelectElement).value).toBe('');
    expect(screen.getByRole('option', { name: '模型默认 · Low' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Bot 推理等级'), { target: { value: 'low' } });
    expect((screen.getByLabelText('Bot 推理等级') as HTMLSelectElement).value).toBe('low');
    expect((screen.getByRole('checkbox', { name: /小红书发布合规与限流应对/ }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: /小红书发布合规与限流应对/ }));
    fireEvent.change(screen.getByLabelText('Bot 名称'), { target: { value: '大模型研究组' } });
    fireEvent.change(screen.getByLabelText('领域简介'), { target: { value: '更聚焦模型评测。' } });
    fireEvent.change(screen.getByLabelText('领域设定'), { target: { value: '更新后的领域设定。' } });
    fireEvent.change(screen.getByLabelText('Bot Agent'), { target: { value: 'researcher' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction.mock.calls.some(call => call[0] === 'role.save')).toBe(true));
    const saveCalls = () => runAction.mock.calls.filter(call => call[0] === 'role.save');
    expect(saveCalls()[0][1]).toMatchObject({
      roleId: 'role-llm-research', name: '大模型研究组', description: '更聚焦模型评测。',
      instructions: '更新后的领域设定。', execution: { environmentId: 'dsh', agentId: 'researcher' },
      model: { provider: 'test', model: 'other', label: '另一模型', reasoningEffort: 'low', reasoningLabel: 'Low' },
    });
    expect(saveCalls()[0][1].skillIds).not.toContain('skill_3a0a08e6cb26');
    expect(saveCalls()[0][2]).toBe('Bot 设定已更新。');
    await waitFor(() => expect((screen.getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByRole('dialog')).toBe(dialog);

    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(saveCalls()).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(saveCalls()).toHaveLength(2);
  });

  it('shows the current Bot reasoning and resets effort when the selected model changes', async () => {
    const snapshot = uiSnapshot();
    snapshot.roles[0].model = { ...TEST_REASONING_MODEL };
    const runAction = actionMock((action) => action === 'role.save' ? { snapshot, result: {} } : null);
    render(<C.RolesPage snapshot={snapshot} runAction={runAction} />);
    expect(screen.getByText('测试模型 · test · High')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    await waitFor(() => expect(screen.getByRole('option', { name: '另一模型' })).toBeTruthy());
    expect((screen.getByLabelText('Bot 推理等级') as HTMLSelectElement).value).toBe('high');
    expect(screen.getByRole('option', { name: '模型默认 · High' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Bot 模型'), { target: { value: 'other' } });
    expect((screen.getByLabelText('Bot 推理等级') as HTMLSelectElement).value).toBe('');
    fireEvent.change(screen.getByLabelText('Bot 模型'), { target: { value: 'deterministic' } });
    fireEvent.change(screen.getByLabelText('Bot 推理等级'), { target: { value: 'max' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction.mock.calls.some(call => call[0] === 'role.save')).toBe(true));
    const save = runAction.mock.calls.find(call => call[0] === 'role.save')!;
    expect(save[1].model).toEqual({ provider: 'test', model: 'deterministic', label: '测试模型', reasoningEffort: 'max', reasoningLabel: 'Max' });
  });

  it('preserves an unavailable current model and lets the user clear back to DSH defaults', async () => {
    const snapshot = uiSnapshot();
    snapshot.roles[0].model = { provider: 'old', model: 'legacy', label: '旧模型', reasoningEffort: 'high', reasoningLabel: 'High' };
    let saves = 0;
    let submits = 0;
    const runAction = actionMock((action) => {
      if (action !== 'role.save') return null;
      saves += 1;
      return saves === 1 ? null : { snapshot, result: {} };
    });
    render(<C.RolesPage snapshot={snapshot} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    await waitFor(() => expect(screen.getByRole('option', { name: '方舟' })).toBeTruthy());
    expect((screen.getByLabelText('Bot 模型服务') as HTMLSelectElement).value).toBe('old');
    expect(screen.getByRole('option', { name: 'old（当前配置）' })).toBeTruthy();
    expect((screen.getByLabelText('Bot 模型') as HTMLSelectElement).value).toBe('legacy');
    expect(screen.getByRole('option', { name: '旧模型' })).toBeTruthy();
    expect((screen.getByLabelText('Bot 推理等级') as HTMLSelectElement).value).toBe('high');
    expect(screen.getByRole('option', { name: 'High（当前配置）' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction.mock.calls.some(call => call[0] === 'role.save')).toBe(true));
    expect(runAction.mock.calls.find(call => call[0] === 'role.save')![1].model).toEqual({
      provider: 'old', model: 'legacy', label: '旧模型', reasoningEffort: 'high', reasoningLabel: 'High',
    });
    fireEvent.change(screen.getByLabelText('Bot 模型服务'), { target: { value: '' } });
    expect((screen.getByLabelText('Bot 模型') as HTMLSelectElement).disabled).toBe(true);
    expect((screen.getByLabelText('Bot 推理等级') as HTMLSelectElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction.mock.calls.filter(call => call[0] === 'role.save')).toHaveLength(2));
    expect(runAction.mock.calls.filter(call => call[0] === 'role.save')[1][1].model).toBeNull();
    submits += 1;
    expect(submits).toBe(1);

    cleanup();
    const failedCatalog = actionMock();
    failedCatalog.mockImplementation(async (action: string) => {
      if (action === 'model.catalog') return null;
      if (action === 'role.save') return { snapshot, result: {} };
      return null;
    });
    render(<C.RolesPage snapshot={snapshot} runAction={failedCatalog} />);
    fireEvent.click(screen.getByRole('button', { name: '编辑 大模型研究' }));
    await waitFor(() => expect(screen.getByText(/无法读取 DSH 模型目录/)).toBeTruthy());
    expect((screen.getByLabelText('Bot 模型服务') as HTMLSelectElement).value).toBe('old');
    expect((screen.getByLabelText('Bot 模型') as HTMLSelectElement).value).toBe('legacy');
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(failedCatalog.mock.calls.some(call => call[0] === 'role.save')).toBe(true));
    expect(failedCatalog.mock.calls.find(call => call[0] === 'role.save')![1].model).toMatchObject({ provider: 'old', model: 'legacy' });
  });

  it('deletes a role from its editor, keeps failures open, and protects the last role', async () => {
    const snapshot = uiSnapshot();
    let deletes = 0;
    const runAction = actionMock((action) => {
      if (action !== 'role.delete') return null;
      deletes += 1;
      return deletes === 1 ? null : { snapshot, result: {} };
    });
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

  it('shows empty states for roles or Skills, plus unavailable Agent catalog guidance', async () => {
    const emptyRoles = uiSnapshot();
    emptyRoles.roles = [];
    const runAction = actionMock();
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
    const snapshot = uiSnapshot();
    const guard = snapshot.skills.find(skill => skill.slug === 'xhs-publish-guard')!;
    guard.draftFiles = [{ ...guard.draftFiles[0], content: `${guard.draftFiles[0].content}\n- 草稿改动。` }];
    render(<C.RolesPage snapshot={snapshot} runAction={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '新建 Bot' }));
    const guardCard = screen.getByRole('checkbox', { name: /小红书发布合规与限流应对/ }).closest('label')!;
    expect(guardCard.textContent).toContain('v1 stable');
    expect(guardCard.textContent).toContain('草稿待发布');
    expect(guardCard.textContent).toContain('小红书笔记发布前合规审查与限流应对指南');
    expect(guardCard.textContent).toContain('审稿 · 4 个文件');
    const deepReadCard = screen.getByRole('checkbox', { name: /链接深读 · 小红书图文/ }).closest('label')!;
    expect(deepReadCard.textContent).toContain('写作 · 4 个文件');
    expect(deepReadCard.textContent).toContain('v1 stable');
    expect(deepReadCard.textContent).not.toContain('草稿待发布');
    expect(screen.queryByRole('checkbox', { name: /审稿红线/ })).toBeNull();
    expect(screen.queryByRole('checkbox', { name: /B 站视频策划/ })).toBeNull();
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(1);
  });
});
