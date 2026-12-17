// @vitest-environment jsdom
import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { makeStudioFixture, type StudioFixture } from './support';

const ui = createClientPlugin(React);
const C = ui.__components;

let fx: StudioFixture;
beforeAll(async () => { fx = await makeStudioFixture(); });
afterAll(async () => { await fx.cleanup(); });
afterEach(cleanup);

function response(result: unknown = null, snapshot = fx.rich) {
  return { snapshot, result };
}

describe('FlowsPage', () => {
  it('renders the template and runs and links to content', () => {
    const onOpenProject = vi.fn();
    const onNewProject = vi.fn();
    render(<C.FlowsPage snapshot={fx.rich} onOpenProject={onOpenProject} onNewProject={onNewProject} />);
    expect(screen.getByRole('heading', { name: '创作流' })).toBeTruthy();
    expect((screen.getByLabelText('选择创作流') as HTMLSelectElement).value).toBe('flow-multichannel');
    expect(screen.getAllByText('一篇母稿 · 多渠道').length).toBeGreaterThan(0);
    expect(screen.getAllByText('人工确认').length).toBeGreaterThan(0);
    expect(screen.getAllByText('调研编辑').length).toBeGreaterThan(0);
    expect(screen.getByText('最近运行')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /新建选题/ }));
    expect(onNewProject).toHaveBeenCalledTimes(1);
    const openButtons = screen.getAllByRole('button', { name: /打开内容/ });
    expect(openButtons.length).toBeGreaterThan(0);
    fireEvent.click(openButtons[0]);
    expect(onOpenProject).toHaveBeenCalledTimes(1);
  });

  it('edits workflow names, steps and roles and saves them through workflow.save', async () => {
    const runAction = vi.fn().mockResolvedValue(response({ workflowId: 'flow-depth', revision: 2 }, fx.rich));
    render(<C.FlowsPage snapshot={fx.rich} onOpenProject={vi.fn()} onNewProject={vi.fn()} runAction={runAction} />);
    fireEvent.change(screen.getByLabelText('选择创作流'), { target: { value: 'flow-depth' } });
    await waitFor(() => expect((screen.getByLabelText('步骤标题') as HTMLInputElement).value).toBe('溯源'));
    fireEvent.change(screen.getByLabelText('流程名称'), { target: { value: '深度重写' } });
    fireEvent.change(screen.getByLabelText('步骤标题'), { target: { value: '先找一手依据' } });
    fireEvent.change(screen.getByLabelText('步骤岗位'), { target: { value: 'role-editor' } });
    fireEvent.change(screen.getByLabelText('步骤指令'), { target: { value: '寻找一手资料。' } });
    fireEvent.click(screen.getByRole('button', { name: '保存流程' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(runAction).toHaveBeenCalledWith('workflow.save', expect.objectContaining({
      workflowId: 'flow-depth',
      name: '深度重写',
      steps: expect.any(Array),
    }), '创作流已保存。');
    const payload = runAction.mock.calls[0][1];
    expect(payload.steps[0]).toMatchObject({
      kind: 'research', title: '先找一手依据', roleId: 'role-editor', instruction: '寻找一手资料。',
    });
    expect((screen.getByLabelText('步骤岗位') as HTMLSelectElement).value).toBe('role-editor');
    expect(screen.getByRole('button', { name: '保存中…' })).toBeTruthy();
  });

  it('renders an empty runs state', () => {
    const onNewProject = vi.fn();
    render(<C.FlowsPage snapshot={{ ...fx.rich, runs: [] }} onOpenProject={vi.fn()} onNewProject={onNewProject} />);
    expect(screen.getByText('还没有运行记录')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /新建选题$/ })[0]);
    expect(onNewProject).toHaveBeenCalledTimes(1);
  });

  it('renders the empty workflow state and handles missing role bindings and system gates', () => {
    const onNewProject = vi.fn();
    const { unmount } = render(<C.FlowsPage snapshot={{ ...fx.rich, workflows: [] }} onOpenProject={vi.fn()} onNewProject={onNewProject} />);
    expect(screen.getByText('还没有创作流')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /新建选题/ }));
    expect(onNewProject).toHaveBeenCalledTimes(1);
    unmount();

    const sparse = structuredClone(fx.rich);
    sparse.workflows[0].steps[0].roleId = undefined;
    sparse.workflows[0].steps[0].instruction = '';
    sparse.workflows[0].steps[1].roleId = 'missing-role';
    render(<C.FlowsPage snapshot={sparse} onOpenProject={vi.fn()} onNewProject={vi.fn()} runAction={vi.fn()} />);
    expect(screen.getAllByText('未绑定岗位').length).toBeGreaterThanOrEqual(2);
    expect((screen.getByLabelText('步骤岗位') as HTMLSelectElement).value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: /人工确认/ }));
    expect(screen.getByRole('heading', { name: '人工确认' })).toBeTruthy();
    expect(screen.getByText('人工确认闸门')).toBeTruthy();
    expect(screen.queryByLabelText('步骤岗位')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /导出内容包/ }));
    expect(screen.getByRole('heading', { name: '导出内容包' })).toBeTruthy();
    expect(screen.getByText('系统导出闸门')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '下移步骤' })).toBeNull();
  });

  it('shows the execution binding inherited from the selected role and never binds a workflow step directly', () => {
    const snapshot = structuredClone(fx.rich);
    snapshot.roles.find(role => role.id === 'role-editor')!.execution = { environmentId: 'dsh', agentId: 'researcher' };
    render(<C.FlowsPage snapshot={snapshot} onOpenProject={vi.fn()} onNewProject={vi.fn()} runAction={vi.fn()} />);
    const binding = screen.getByLabelText('节点执行绑定');
    expect(within(binding).getByText('DSH')).toBeTruthy();
    expect(within(binding).getByText('默认 · 写作 Agent')).toBeTruthy();
    expect(within(binding).getByText(/继承自岗位「调研编辑」/)).toBeTruthy();
    expect(screen.queryByLabelText('步骤执行环境')).toBeNull();
    expect(screen.queryByLabelText('步骤 Agent')).toBeNull();
    fireEvent.change(screen.getByLabelText('步骤岗位'), { target: { value: 'role-editor' } });
    expect(within(screen.getByLabelText('节点执行绑定')).getByText(/继承自岗位「主编」/)).toBeTruthy();
    expect(within(screen.getByLabelText('节点执行绑定')).getByText('调研 Agent')).toBeTruthy();
  });

  it('duplicates and deletes workflows from the toolbar controls', async () => {
    const copied = structuredClone(fx.rich.workflows[0]);
    copied.id = 'flow-copied';
    copied.name = '一篇母稿 · 多渠道 · 副本';
    const createdSnapshot = { ...fx.rich, workflows: [...fx.rich.workflows, copied] };
    const runAction = vi.fn()
      .mockResolvedValueOnce(response({ workflowId: copied.id }, createdSnapshot))
      .mockResolvedValueOnce(response({ workflowId: copied.id }, fx.rich));
    const onOpenProject = vi.fn();
    const onNewProject = vi.fn();
    const { rerender } = render(<C.FlowsPage snapshot={fx.rich} onOpenProject={onOpenProject} onNewProject={onNewProject} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '复制为新创作流' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('workflow.create', { fromWorkflowId: 'flow-multichannel' }, '已复制为新的创作流。'));
    rerender(<C.FlowsPage snapshot={createdSnapshot} onOpenProject={onOpenProject} onNewProject={onNewProject} runAction={runAction} />);
    await waitFor(() => expect((screen.getByLabelText('选择创作流') as HTMLSelectElement).value).toBe(copied.id));
    fireEvent.click(screen.getByRole('button', { name: '删除当前创作流' }));
    await waitFor(() => expect(runAction).toHaveBeenLastCalledWith('workflow.delete', { workflowId: copied.id }, '创作流已删除。'));
  });
});

describe('RolesPage', () => {
  it('creates and edits a role through the modal', async () => {
    const runAction = vi.fn().mockResolvedValue(response({ roleId: 'role_test' }, fx.base));
    render(<C.RolesPage snapshot={fx.base} runAction={runAction} />);
    expect(screen.getByRole('heading', { name: '岗位' })).toBeTruthy();
    expect(screen.getAllByText('调研编辑').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /新建岗位/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    const save = screen.getByRole('button', { name: /保存岗位/ });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('岗位名称'), { target: { value: '增长编辑' } });
    fireEvent.change(screen.getByLabelText('岗位职责与定位'), { target: { value: '先看简报，再给出判断。' } });
    expect((screen.getByLabelText('岗位执行环境') as HTMLSelectElement).value).toBe('dsh');
    expect((screen.getByLabelText('岗位 Agent') as HTMLSelectElement).value).toBe('');
    fireEvent.change(screen.getByLabelText('岗位 Agent'), { target: { value: 'researcher' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /来源核查/ }));
    fireEvent.click(save);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(runAction.mock.calls[0][0]).toBe('role.save');
    expect(runAction.mock.calls[0][1]).toMatchObject({
      name: '增长编辑',
      instructions: '先看简报，再给出判断。',
      skillIds: ['skill-source-check'],
      execution: { environmentId: 'dsh', agentId: 'researcher' },
    });
    expect(runAction.mock.calls[0][1]).not.toHaveProperty('tagline');
    expect(runAction.mock.calls[0][1]).not.toHaveProperty('tools');
    expect(runAction.mock.calls[0][1]).not.toHaveProperty('id');

    fireEvent.click(screen.getAllByRole('button', { name: /编辑/ })[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect((screen.getByLabelText('岗位名称') as HTMLInputElement).value).toBe('调研编辑');
    expect((screen.getByLabelText('岗位职责与定位') as HTMLTextAreaElement).value).toContain('可核查');
    expect((screen.getByLabelText('岗位执行环境') as HTMLSelectElement).value).toBe('dsh');
    expect((screen.getByLabelText('岗位 Agent') as HTMLSelectElement).value).toBe('');
    fireEvent.change(screen.getByLabelText('岗位名称'), { target: { value: '调研编辑 2' } });
    fireEvent.click(screen.getByRole('button', { name: /保存岗位/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(2));
    expect(runAction.mock.calls[1][1]).toMatchObject({ id: 'role-researcher', name: '调研编辑 2' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('lists DSH Agent Presets on roles, resets the Agent when the environment changes, and disables broken presets', async () => {
    const runAction = vi.fn().mockResolvedValue(response({ roleId: 'role_new' }, fx.base));
    render(<C.RolesPage snapshot={fx.base} runAction={runAction} />);
    expect(screen.getAllByText('默认 · 写作 Agent').length).toBeGreaterThan(0);
    expect(screen.getAllByText('DSH').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /新建岗位/ }));
    const agent = screen.getByLabelText('岗位 Agent') as HTMLSelectElement;
    expect(Array.from(agent.options).map(option => option.textContent)).toEqual([
      '默认 Agent · 写作 Agent', '写作 Agent', '调研 Agent', '失效 Agent · 不可用',
    ]);
    expect(Array.from(agent.options).find(option => option.value === 'broken')!.disabled).toBe(true);
    fireEvent.change(agent, { target: { value: 'researcher' } });
    expect(agent.value).toBe('researcher');
    fireEvent.change(screen.getByLabelText('岗位执行环境'), { target: { value: 'dsh' } });
    expect(agent.value).toBe('');
    expect(screen.getByText(/作为 Agent 指令注入/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('岗位名称'), { target: { value: '环境重置测试' } });
    fireEvent.change(screen.getByLabelText('岗位职责与定位'), { target: { value: '测试职责。' } });
    fireEvent.click(screen.getByRole('button', { name: /保存岗位/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('role.save', expect.objectContaining({
      name: '环境重置测试', execution: { environmentId: 'dsh', agentId: null },
    }), '岗位已创建。'));
  });

  it('keeps the role editor open on failure and shows the empty roles state', async () => {
    const runAction = vi.fn().mockResolvedValue(null);
    const onClose = vi.fn();
    const { unmount } = render(
      <C.RoleEditorModal role={null} skills={fx.base.skills} onClose={onClose} runAction={runAction} />,
    );
    fireEvent.change(screen.getByLabelText('岗位名称'), { target: { value: '失败岗位' } });
    fireEvent.change(screen.getByLabelText('岗位职责与定位'), { target: { value: '测试职责。' } });
    fireEvent.click(screen.getByRole('button', { name: /保存岗位/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();

    render(<C.RolesPage snapshot={{ ...fx.base, roles: [] }} runAction={vi.fn()} />);
    expect(screen.getByText('还没有岗位')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /新建岗位/ })[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});

describe('SkillsPage', () => {
  it('selects, saves, publishes and opens a real A/B comparison dialog', async () => {
    const runAction = vi.fn(async (type: string) => {
      if (type === 'skill.compare') {
        return {
          snapshot: fx.base,
          result: {
            candidates: {
              a: { label: '稳定版 v1', output: 'A 输出（稳定版）', sessionId: 'creator-studio-aaaa', usage: { totalTokens: 100 } },
              b: { label: '草稿', output: 'B 输出（草稿）', sessionId: 'creator-studio-bbbb', usage: { totalTokens: 90 } },
            },
            judge: { winner: 'A', scores: { A: 8, B: 7 }, summary: '结论', reasonsA: ['更清楚'], reasonsB: ['还行'], sessionId: 'creator-studio-cccc', usage: { totalTokens: 80 } },
          },
        };
      }
      return response(null, fx.base);
    });
    render(<C.SkillsPage snapshot={fx.base} runAction={runAction} />);
    expect(screen.getByRole('heading', { name: 'Skill' })).toBeTruthy();
    const textarea = screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement;
    expect(textarea.value).toContain('来源核查');

    fireEvent.click(screen.getByRole('button', { name: /小红书语感/ }));
    expect((screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement).value).toContain('小红书语感');
    expect(screen.getByText('草稿与 stable 不同')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /保存草稿/ }));
    expect(runAction).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Skill 草稿内容'), { target: { value: '新的草稿\n- 规则一' } });
    expect((screen.getByRole('button', { name: /保存草稿/ }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: /发布 stable/ }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /保存草稿/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'skill.saveDraft', { skillId: 'skill-xhs-voice', content: '新的草稿\n- 规则一' }, expect.any(String),
    ));
    expect((screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement).value).toBe('新的草稿\n- 规则一');

    fireEvent.click(screen.getByRole('button', { name: /来源核查/ }));
    fireEvent.click(screen.getByRole('button', { name: /发布 stable/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'skill.publish', { skillId: 'skill-source-check', note: '从工作台发布' }, expect.any(String),
    ));
    expect((screen.getByRole('button', { name: /回滚上一版/ }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /A\/B 调试/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByLabelText('A/B 测试任务')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '开始对比' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('skill.compare', expect.objectContaining({
      skillId: 'skill-source-check',
      input: expect.any(String),
      judge: true,
    })));
    expect(await screen.findByText('A 输出（稳定版）')).toBeTruthy();
    expect(screen.getByText('B 输出（草稿）')).toBeTruthy();
    expect(screen.getByText('A 更优')).toBeTruthy();
    expect(screen.getByText('A 8 · B 7')).toBeTruthy();
    expect(screen.getByText('更清楚')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '关闭' })[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('requires saving the newest draft before A/B debugging', () => {
    const runAction = vi.fn();
    render(<C.SkillsPage snapshot={fx.base} runAction={runAction} />);
    const textarea = screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '尚未保存的草稿标题\n- 检查一\n- 检查二' } });
    const debug = screen.getByRole('button', { name: /A\/B 调试/ }) as HTMLButtonElement;
    expect(debug.disabled).toBe(true);
    expect(debug.title).toContain('先保存草稿');
    fireEvent.click(debug);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(runAction).not.toHaveBeenCalled();
  });

  it('rolls back when history exists and updates the draft text', async () => {
    const snapshot = structuredClone(fx.skillPublished);
    const rolledBack = structuredClone(snapshot);
    const rolledSkill = rolledBack.skills.find(skill => skill.id === 'skill-xhs-voice')!;
    rolledSkill.draft = '回滚后的草稿';
    const runAction = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(response(null, rolledBack));
    render(<C.SkillsPage snapshot={snapshot} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: /小红书语感/ }));
    const rollback = screen.getByRole('button', { name: /回滚上一版/ });
    expect((rollback as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(rollback);
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect((screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement).value).toContain('小红书语感');
    fireEvent.click(rollback);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'skill.rollback', { skillId: 'skill-xhs-voice' }, expect.any(String),
    ));
    await waitFor(() => expect((screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement).value).toBe('回滚后的草稿'));
  });

  it('renders the no-skills state and handles a failed comparison', async () => {
    const { unmount } = render(<C.SkillsPage snapshot={{ ...fx.base, skills: [] }} runAction={vi.fn()} />);
    expect(screen.getByText('还没有 Skill')).toBeTruthy();
    unmount();

    const runAction = vi.fn().mockResolvedValue(null);
    const onClose = vi.fn();
    render(<C.SkillCompareModal skill={fx.base.skills.find(skill => skill.id === 'skill-xhs-voice')!} sampleDefault="样例输入" onClose={onClose} runAction={runAction} />);
    fireEvent.change(screen.getByLabelText('A/B 测试任务'), { target: { value: '新的样例' } });
    fireEvent.click(screen.getByRole('button', { name: '开始对比' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('skill.compare', expect.objectContaining({
      skillId: 'skill-xhs-voice',
      input: '新的样例',
    })));
    expect(screen.getByRole('button', { name: '开始对比' })).toBeTruthy();
    expect(screen.queryByText(/评审结论/)).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: '关闭' })[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('creates and edits Skill metadata through the shared form', async () => {
    const onCreate = vi.fn().mockResolvedValue(response({ skillId: 'skill-custom' }, fx.base));
    const onClose = vi.fn();
    const first = render(<C.SkillMetaModal skill={null} onClose={onClose} runAction={onCreate} />);
    expect((screen.getByRole('button', { name: '创建 Skill' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Skill 名称'), { target: { value: '观点提炼' } });
    fireEvent.change(screen.getByLabelText('Skill 分类'), { target: { value: '编辑方法' } });
    fireEvent.change(screen.getByLabelText('Skill 说明'), { target: { value: '把复杂观点说清楚。' } });
    fireEvent.change(screen.getByLabelText('Skill 初始内容'), { target: { value: '# 观点提炼\n- 一句话写清判断。' } });
    fireEvent.click(screen.getByRole('button', { name: '创建 Skill' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledWith('skill.create', {
      name: '观点提炼', category: '编辑方法', description: '把复杂观点说清楚。', content: '# 观点提炼\n- 一句话写清判断。',
    }, 'Skill 已创建。'));
    expect(onClose).toHaveBeenCalledTimes(1);
    first.unmount();

    const skill = fx.base.skills[0];
    const onEdit = vi.fn().mockResolvedValue(response({ skillId: skill.id }, fx.base));
    const editClose = vi.fn();
    render(<C.SkillMetaModal skill={skill} onClose={editClose} runAction={onEdit} />);
    expect((screen.getByLabelText('Skill 名称') as HTMLInputElement).value).toBe(skill.name);
    expect(screen.queryByLabelText('Skill 初始内容')).toBeNull();
    fireEvent.change(screen.getByLabelText('Skill 名称'), { target: { value: '新的 Skill 名' } });
    fireEvent.change(screen.getByLabelText('Skill 说明'), { target: { value: '新的说明' } });
    fireEvent.click(screen.getByRole('button', { name: '保存修改' }));
    await waitFor(() => expect(onEdit).toHaveBeenCalledWith('skill.update', {
      skillId: skill.id, name: '新的 Skill 名', category: skill.category, description: '新的说明',
    }, 'Skill 名称与说明已更新。'));
    expect(editClose).toHaveBeenCalledTimes(1);
  });

  it('deletes an unbound custom Skill and protects a bound one', async () => {
    const snapshot = structuredClone(fx.base);
    const base = snapshot.skills.find(skill => !skill.media)!;
    const custom = structuredClone(base);
    custom.id = 'skill-custom';
    custom.name = '可删 Skill';
    custom.draft = '草稿';
    custom.versions = [{ version: 1, content: '草稿', note: '初始版本', createdAt: base.updatedAt }];
    custom.stableVersion = 1;
    custom.stableHistory = [1];
    snapshot.skills = [custom, ...snapshot.skills];
    const after = { ...snapshot, skills: snapshot.skills.slice(1) };
    const runAction = vi.fn().mockResolvedValue(response({ skillId: custom.id }, after));
    render(<C.SkillsPage snapshot={snapshot} runAction={runAction} />);
    expect((screen.getByRole('button', { name: '删除 Skill' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '删除 Skill' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('skill.delete', { skillId: custom.id }, 'Skill 已删除。'));
    await waitFor(() => expect((screen.getByRole('button', { name: '删除 Skill' }) as HTMLButtonElement).disabled).toBe(true));
  });

  it('sends chosen versions and criteria, and hides judge options when DSH review is off', async () => {
    const skill = fx.base.skills.find(item => item.id === 'skill-xhs-voice')!;
    const runAction = vi.fn().mockResolvedValue({ snapshot: fx.base, result: {
      candidates: {
        a: { label: '稳定版 v1', output: 'A', sessionId: 'creator-studio-a' },
        b: { label: '草稿', output: 'B', sessionId: 'creator-studio-b' },
      },
      judge: null,
    } });
    render(<C.SkillCompareModal skill={skill} sampleDefault="测试任务" onClose={vi.fn()} runAction={runAction} />);
    fireEvent.change(screen.getByLabelText('B 版本'), { target: { value: '1' } });
    expect((screen.getByRole('button', { name: '开始对比' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('A 与 B 选择了同一个版本，请更换其中一个。')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('B 版本'), { target: { value: 'draft' } });
    fireEvent.change(screen.getByLabelText('评审标准'), { target: { value: '清晰度与可执行性' } });
    fireEvent.click(screen.getByRole('switch', { name: 'DSH 评审' }));
    expect(screen.queryByLabelText('评审标准')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '开始对比' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('skill.compare', {
      skillId: skill.id, input: '测试任务', a: skill.stableVersion, b: 'draft', judge: false,
    }));
    expect(await screen.findByText('A', { selector: '.cs-compareOutput' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '重新对比' })).toBeTruthy();
  });
});

describe('SkillsPage filters', () => {
  it('switches between text and media Skills and refreshes the editor', async () => {
    const snapshot = structuredClone(fx.rich);
    const firstMedia = snapshot.skills.find(skill => skill.media)!;
    const firstText = snapshot.skills.find(skill => !skill.media)!;
    render(<C.SkillsPage snapshot={snapshot} runAction={vi.fn()} api={{}} />);
    expect((screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement).value).toBe(snapshot.skills[0].draft);

    fireEvent.click(screen.getByRole('button', { name: /^媒体/ }));
    await waitFor(() => expect((screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement).value).toBe(firstMedia.draft));
    expect(screen.queryByRole('button', { name: /来源核查/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^文本/ }));
    await waitFor(() => expect((screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement).value).toBe(firstText.draft));

    fireEvent.click(screen.getByRole('button', { name: /^全部/ }));
    expect(screen.getByRole('button', { name: /来源核查/ })).toBeTruthy();
  });

  it('shows an empty filter state and clears it', async () => {
    const snapshot = structuredClone(fx.rich);
    snapshot.skills = snapshot.skills.filter(skill => !skill.media);
    render(<C.SkillsPage snapshot={snapshot} runAction={vi.fn()} api={{}} />);
    fireEvent.click(screen.getByRole('button', { name: /^媒体/ }));
    expect(screen.getByText('没有匹配的 Skill')).toBeTruthy();
    expect(screen.queryByLabelText('Skill 草稿内容')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '清除筛选' }));
    await waitFor(() => expect(screen.getByLabelText('Skill 草稿内容')).toBeTruthy());
    expect((screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement).value).toBe(snapshot.skills[0].draft);
  });
});

describe('studio page edge states', () => {
  it('renders unknown run metadata, empty steps and unbound role names', () => {
    const snapshot = structuredClone(fx.rich);
    snapshot.roles = [];
    snapshot.runs = [{
      id: 'run_mystery', projectId: 'missing-project', title: '异常运行', status: 'mystery' as any,
      createdAt: '2026-02-02T08:00:00.000Z', updatedAt: '2026-02-02T08:00:00.000Z', steps: [],
    }];
    const { container } = render(<C.FlowsPage snapshot={snapshot} onOpenProject={vi.fn()} onNewProject={vi.fn()} />);
    expect(screen.getByText('异常运行')).toBeTruthy();
    expect(screen.getByText('mystery')).toBeTruthy();
    expect(screen.getAllByText('未绑定岗位').length).toBeGreaterThanOrEqual(4);
    expect(screen.queryByRole('button', { name: /打开内容/ })).toBeNull();
    expect(container.querySelector('.cs-runDetail')).toBeNull();
  });

  it('renders sparse role metadata and skill binding fallbacks', () => {
    const snapshot = structuredClone(fx.rich);
    const baseRole = snapshot.roles[0];
    snapshot.roles = [
      {
        ...baseRole,
        id: 'role_sparse',
        instructions: '',
        skillIds: ['ghost-a', 'skill-source-check', 'ghost-c', 'ghost-d', 'extra'],
      },
      { ...baseRole, id: 'role_bare', instructions: '', skillIds: [] },
    ];
    render(<C.RolesPage snapshot={snapshot} runAction={vi.fn()} />);
    expect(screen.getAllByText('还没有职责与定位')).toHaveLength(2);
    expect(screen.getByText('+2')).toBeTruthy();
    expect(screen.queryByText('+1')).toBeNull();
    expect(screen.getByText('未绑定 Skill')).toBeTruthy();
    expect(screen.getByText('来源核查')).toBeTruthy();
  });

  it('toggles bound skills and guards empty or in-flight role submits', async () => {
    const pending = new Promise<unknown>(() => {});
    const runAction = vi.fn(() => pending);
    const first = render(
      <C.RoleEditorModal role={fx.base.roles[0]} skills={fx.base.skills} onClose={vi.fn()} runAction={runAction} />,
    );
    const sourceCheck = screen.getByRole('checkbox', { name: /来源核查/ }) as HTMLInputElement;
    expect(sourceCheck.checked).toBe(true);
    fireEvent.click(sourceCheck);
    expect(sourceCheck.checked).toBe(false);
    fireEvent.click(sourceCheck);
    expect(sourceCheck.checked).toBe(true);
    first.unmount();

    const second = render(
      <C.RoleEditorModal role={null} skills={fx.base.skills} onClose={vi.fn()} runAction={runAction} />,
    );
    const form = second.container.querySelector('form')!;
    fireEvent.submit(form);
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('岗位名称'), { target: { value: '工作中的岗位' } });
    fireEvent.change(screen.getByLabelText('岗位职责与定位'), { target: { value: '测试职责。' } });
    fireEvent.submit(form);
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    fireEvent.submit(form);
    expect(runAction).toHaveBeenCalledTimes(1);
  });

  it('keeps an unsaved draft when saving fails and closes nothing on a failed publish', async () => {
    const runAction = vi.fn().mockResolvedValue(null);
    render(<C.SkillsPage snapshot={fx.base} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: /来源核查/ }));
    const textarea = screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '  尚未保存的内容  ' } });
    fireEvent.click(screen.getByRole('button', { name: /保存草稿/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(textarea.value).toBe('  尚未保存的内容  ');

    fireEvent.click(screen.getByRole('button', { name: /小红书语感/ }));
    fireEvent.click(screen.getByRole('button', { name: /发布 stable/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('uses the default comparison sample and tolerates a result without judge', async () => {
    const noBrief = structuredClone(fx.base);
    noBrief.projects = [];
    noBrief.skills[0].versions[0].note = '';
    const first = render(<C.SkillsPage snapshot={noBrief} runAction={vi.fn().mockResolvedValue(null)} />);
    expect(screen.getByText('发布版本')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /小红书语感/ }));
    fireEvent.click(screen.getByRole('button', { name: /A\/B 调试/ }));
    const sample = screen.getByLabelText('A/B 测试任务') as HTMLTextAreaElement;
    expect(sample.value).toBe('请用三个要点说明：为什么要给 Skill 发版本？');
    first.unmount();

    const runAction = vi.fn().mockResolvedValue({
      snapshot: fx.base,
      result: {
        candidates: {
          a: { label: '稳定版 v1', output: 'A 输出', sessionId: 'creator-studio-a' },
          b: { label: '草稿', output: 'B 输出', sessionId: 'creator-studio-b' },
        },
        judge: null,
      },
    });
    render(<C.SkillCompareModal skill={fx.base.skills.find(skill => skill.id === 'skill-xhs-voice')!} sampleDefault="" onClose={vi.fn()} runAction={runAction} />);
    expect((screen.getByLabelText('A/B 测试任务') as HTMLTextAreaElement).value).toBe('');
    expect((screen.getByRole('button', { name: '开始对比' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('A/B 测试任务'), { target: { value: '新的任务' } });
    fireEvent.click(screen.getByRole('button', { name: '开始对比' }));
    expect(await screen.findByText('A 输出')).toBeTruthy();
    expect(screen.getByText('B 输出')).toBeTruthy();
    expect(screen.queryByText('评审结论')).toBeNull();
  });
});

describe('CapabilitiesPage', () => {
  it('renders model slots and all channel rules, including preview and unknown capability', () => {
    const preview = structuredClone(fx.base);
    preview.models.push({
      id: 'model-preview',
      name: '语音预览槽',
      provider: '测试',
      capability: 'audio',
      status: 'preview',
      description: '预览说明',
      note: '预览备注',
    });
    preview.models.push({
      ...preview.models[0],
      id: 'model-mystery',
      name: '未知能力槽',
      provider: '测试',
      capability: 'mystery' as any,
      status: 'not_configured',
    });
    preview.models.push({
      id: 'model-draft',
      name: '待配置档案',
      provider: '未连接',
      capability: 'audio',
      status: 'not_configured',
      description: '',
      note: '',
    });
    render(<C.CapabilitiesPage snapshot={preview} runAction={vi.fn()} />);
    expect(screen.getByRole('heading', { name: '模型与渠道' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'DSH 文本模型' })).toBeTruthy();
    expect(screen.getByRole('region', { name: '工作流执行环境' })).toBeTruthy();
    expect(screen.getByText('工作流始终在当前 DSH 中运行；DSH 按岗位的执行环境与 Agent 配置驱动执行。')).toBeTruthy();
    expect(screen.getByText('当前执行宿主')).toBeTruthy();
    expect(screen.getByText('写作 Agent · 默认')).toBeTruthy();
    expect(screen.getByText('调研 Agent')).toBeTruthy();
    expect(screen.getByText('失效 Agent · 不可用')).toBeTruthy();
    expect(screen.getByText('DSH 模型')).toBeTruthy();
    expect(screen.getByText('尚未选择模型')).toBeTruthy();
    expect(screen.queryByText('本地模板')).toBeNull();
    expect(screen.queryByRole('button', { name: '使用本地模板' })).toBeNull();
    expect(screen.queryByRole('button', { name: '使用此模型' })).toBeNull();
    expect(screen.getByText('Seedream 5.5')).toBeTruthy();
    expect(screen.getByText('Seedance 2.5 Flash')).toBeTruthy();
    expect(screen.getByText('Seed Audio 1.5')).toBeTruthy();
    expect(screen.getByText('Seed3D 2.0')).toBeTruthy();
    expect(screen.getByText('语音预览槽')).toBeTruthy();
    expect(screen.getByText('未知能力槽')).toBeTruthy();
    expect(screen.getAllByText('已配置').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('未配置').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('未连接').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('mystery')).toBeTruthy();
    expect(screen.getByText('渠道规则')).toBeTruthy();
    expect(screen.getAllByText('小红书图文').length).toBeGreaterThan(0);
    expect(screen.getByText(/读者通常在刷信息流时快速判断/)).toBeTruthy();
    expect(screen.queryByText('标题不超过 20 字')).toBeNull();
    expect(screen.queryByText('标题 ≤ 20')).toBeNull();
    expect(screen.getByRole('button', { name: '新建渠道' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '编辑渠道 小红书图文' })).toBeTruthy();
    expect(screen.getAllByText(/语音/).length).toBeGreaterThan(0);
  });

  it('reads the DSH catalog, switches provider, and saves a text model', async () => {
    const catalog = {
      available: true,
      providers: [
        { id: 'provider-a', name: 'Provider A', models: [{ id: 'model-a', name: 'Model A' }, { id: 'model-b', name: 'Model B' }] },
        { id: 'provider-b', name: 'Provider B', models: [{ id: 'model-c', name: 'Model C' }] },
      ],
      default: { provider: 'provider-a', model: 'model-b' },
      failures: [],
    };
    const runAction = vi.fn(async (type: string) => {
      if (type === 'model.catalog') return response(catalog, fx.base);
      return response({}, fx.base);
    });
    render(<C.CapabilitiesPage snapshot={fx.base} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '选择模型' }));
    expect(await screen.findByText('DSH 文本模型')).toBeTruthy();
    await waitFor(() => expect((screen.getByLabelText('模型服务') as HTMLSelectElement).value).toBe('provider-a'));
    expect((screen.getByLabelText('文本模型') as HTMLSelectElement).value).toBe('model-b');
    fireEvent.change(screen.getByLabelText('模型服务'), { target: { value: 'provider-b' } });
    expect((screen.getByLabelText('文本模型') as HTMLSelectElement).value).toBe('model-c');
    fireEvent.click(screen.getByRole('button', { name: '保存并启用' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'model.text.save', { provider: 'provider-b', model: 'model-c', label: 'Model C' }, 'DSH 模型已启用。',
    ));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('shows catalog failure, empty providers and a disabled save action', async () => {
    const runAction = vi.fn().mockResolvedValue(response({
      available: true, providers: [], default: null,
      failures: [{ id: 'broken', name: '失效服务', message: '凭据过期' }],
    }, fx.base));
    render(<C.CapabilitiesPage snapshot={fx.base} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '选择模型' }));
    expect(await screen.findByText('还没有可用模型')).toBeTruthy();
    expect(screen.getByText(/失效服务：凭据过期/)).toBeTruthy();
    expect((screen.getByRole('button', { name: '保存并启用' }) as HTMLButtonElement).disabled).toBe(true);
    cleanup();

    const unavailable = vi.fn().mockResolvedValue(response({ available: false, providers: [], default: null, failures: [] }, fx.base));
    render(<C.CapabilitiesPage snapshot={fx.base} runAction={unavailable} />);
    fireEvent.click(screen.getByRole('button', { name: '选择模型' }));
    expect(await screen.findByText('DSH 模型服务不可用')).toBeTruthy();
    cleanup();

    const failed = vi.fn().mockResolvedValue(null);
    render(<C.CapabilitiesPage snapshot={fx.base} runAction={failed} />);
    fireEvent.click(screen.getByRole('button', { name: '选择模型' }));
    expect(await screen.findByText('DSH 模型服务不可用')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows a single DSH model card once a model is configured and never offers a local template', () => {
    const runAction = vi.fn();
    render(<C.CapabilitiesPage snapshot={fx.rich} runAction={runAction} />);
    expect(screen.getByText('测试模型 · test')).toBeTruthy();
    expect(screen.getByRole('button', { name: '更换模型' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'DSH 文本模型' })).toBeTruthy();
    expect(screen.queryByText('本地模板')).toBeNull();
    expect(screen.queryByRole('button', { name: '使用本地模板' })).toBeNull();
    expect(screen.queryByRole('button', { name: '使用此模型' })).toBeNull();
    expect(screen.getAllByRole('button', { name: '更换模型' })).toHaveLength(1);
    expect(runAction).not.toHaveBeenCalled();
  });

  it('shows an unavailable execution environment when the DSH Agent directory is not connected', () => {
    const snapshot = structuredClone(fx.base);
    delete snapshot.executionCatalog;
    render(<C.CapabilitiesPage snapshot={snapshot} runAction={vi.fn()} />);
    expect(screen.getByRole('region', { name: '工作流执行环境' })).toBeTruthy();
    expect(screen.getByText('未连接 DSH Agent 目录。')).toBeTruthy();
    expect(screen.getByText('未连接')).toBeTruthy();
  });

  it('edits an existing media profile and creates another through the modal', async () => {
    const runAction = vi.fn().mockResolvedValue(response({}, fx.base));
    render(<C.CapabilitiesPage snapshot={fx.base} runAction={runAction} />);
    fireEvent.click(screen.getAllByRole('button', { name: '编辑' })[0]);
    expect(screen.getByText('编辑模型档案')).toBeTruthy();
    expect((screen.getByLabelText('模型名称') as HTMLInputElement).value).toBe('Seedream 5.5');
    expect((screen.getByLabelText('模型服务') as HTMLInputElement).value).toBe('ark');
    expect((screen.getByLabelText('凭据引用') as HTMLInputElement).value).toBe('ARK_API_KEY');
    fireEvent.change(screen.getByLabelText('模型名称'), { target: { value: '新封面模型' } });
    fireEvent.change(screen.getByLabelText('模型服务'), { target: { value: '图片服务' } });
    fireEvent.change(screen.getByLabelText('模型标识'), { target: { value: 'img-1' } });
    fireEvent.change(screen.getByLabelText('模型端点'), { target: { value: 'https://img.example' } });
    fireEvent.change(screen.getByLabelText('凭据引用'), { target: { value: 'ALT_KEY' } });
    fireEvent.change(screen.getByLabelText('模型类型'), { target: { value: '3d' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('model.save', expect.objectContaining({
      id: 'model-image-seedream', name: '新封面模型', provider: '图片服务', model: 'img-1',
      endpoint: 'https://img.example', capability: '3d', credentialRef: 'ALT_KEY',
    }), '模型档案已保存。'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: /新建模型/ }));
    expect(screen.getByText('新建模型档案')).toBeTruthy();
    const save = screen.getByRole('button', { name: '保存' }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('模型名称'), { target: { value: '视频新档' } });
    fireEvent.change(screen.getByLabelText('模型服务'), { target: { value: '视频服务' } });
    fireEvent.change(screen.getByLabelText('模型类型'), { target: { value: 'audio' } });
    fireEvent.click(save);
    await waitFor(() => expect(runAction).toHaveBeenLastCalledWith('model.save', expect.objectContaining({
      name: '视频新档', provider: '视频服务', capability: 'audio',
    }), '模型档案已保存。'));
    const payload = runAction.mock.calls[runAction.mock.calls.length - 1][1];
    expect(payload).not.toHaveProperty('id');
  });

  it('keeps the model modal open when saving fails and guards empty submits', async () => {
    const runAction = vi.fn(async (type: string) => {
      if (type === 'model.catalog') {
        return response({ available: true, providers: [{ id: 'p', name: 'P', models: [{ id: 'm', name: 'M' }] }], default: null, failures: [] }, fx.base);
      }
      return null;
    });
    render(<C.CapabilitiesPage snapshot={fx.base} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '选择模型' }));
    await waitFor(() => expect((screen.getByRole('button', { name: '保存并启用' }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: '保存并启用' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('model.text.save', { provider: 'p', model: 'm', label: 'M' }, 'DSH 模型已启用。'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /新建模型/ }));
    const form = screen.getByRole('dialog').querySelector('form')!;
    fireEvent.submit(form);
    expect(runAction).toHaveBeenCalledTimes(2);
    fireEvent.change(screen.getByLabelText('模型名称'), { target: { value: '失败档案' } });
    fireEvent.change(screen.getByLabelText('模型服务'), { target: { value: '服务' } });
    fireEvent.submit(form);
    await waitFor(() => expect(runAction).toHaveBeenLastCalledWith('model.save', expect.objectContaining({ name: '失败档案' }), '模型档案已保存。'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect((screen.getByRole('button', { name: '保存' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('creates and edits channel context and disables deleting a channel in use', async () => {
    const runAction = vi.fn().mockResolvedValue(response({ channelId: 'channel-new' }, fx.base));
    render(<C.CapabilitiesPage snapshot={fx.base} runAction={runAction} />);
    expect((screen.getByRole('button', { name: '删除渠道 小红书图文' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '新建渠道' }));
    expect(within(screen.getByRole('dialog')).getByText('新建渠道')).toBeTruthy();
    expect((screen.getByRole('button', { name: '创建渠道' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('渠道名称'), { target: { value: '公众号长文' } });
    fireEvent.change(screen.getByLabelText('渠道平台'), { target: { value: '微信' } });
    fireEvent.change(screen.getByLabelText('产物形态'), { target: { value: '长图文' } });
    fireEvent.change(screen.getByLabelText('渠道规则上下文'), { target: { value: '读者愿意读完，先给背景再给判断。' } });
    fireEvent.click(screen.getByRole('button', { name: '创建渠道' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('channel.save', {
      name: '公众号长文', platform: '微信', format: '长图文', context: '读者愿意读完，先给背景再给判断。',
    }, '渠道已创建。'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: '编辑渠道 小红书图文' }));
    expect((screen.getByLabelText('渠道规则上下文') as HTMLTextAreaElement).value).toContain('读者通常在刷信息流时快速判断');
    fireEvent.change(screen.getByLabelText('渠道规则上下文'), { target: { value: '更新后的自然语言规则。' } });
    fireEvent.click(screen.getByRole('button', { name: '保存渠道' }));
    await waitFor(() => expect(runAction).toHaveBeenLastCalledWith('channel.save', expect.objectContaining({
      id: 'xiaohongshu', name: '小红书图文', context: '更新后的自然语言规则。',
    }), '渠道规则上下文已更新。'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('deletes an unused channel and keeps the create dialog open on a failed save', async () => {
    const snapshot = structuredClone(fx.base);
    const spare = { ...snapshot.channels[0], id: 'channel-spare', name: '备用渠道', revision: 1 };
    snapshot.channels.push(spare);
    const runAction = vi.fn()
      .mockResolvedValueOnce(response({ channelId: spare.id }, snapshot))
      .mockResolvedValueOnce(null);
    render(<C.CapabilitiesPage snapshot={snapshot} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: '删除渠道 备用渠道' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('channel.delete', { channelId: spare.id }, '渠道已删除。'));
    fireEvent.click(screen.getByRole('button', { name: '新建渠道' }));
    fireEvent.change(screen.getByLabelText('渠道名称'), { target: { value: '失败的渠道' } });
    fireEvent.change(screen.getByLabelText('渠道平台'), { target: { value: '测试' } });
    fireEvent.change(screen.getByLabelText('产物形态'), { target: { value: '短帖' } });
    fireEvent.change(screen.getByLabelText('渠道规则上下文'), { target: { value: '自然语言上下文。' } });
    fireEvent.click(screen.getByRole('button', { name: '创建渠道' }));
    await waitFor(() => expect(runAction).toHaveBeenLastCalledWith('channel.save', expect.any(Object), '渠道已创建。'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect((screen.getByRole('button', { name: '创建渠道' }) as HTMLButtonElement).disabled).toBe(false);
  });
});
