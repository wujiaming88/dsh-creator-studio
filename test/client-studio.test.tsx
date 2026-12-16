// @vitest-environment jsdom
import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
    expect(screen.getByText('标准内容生产流')).toBeTruthy();
    expect(screen.getAllByText('人工确认').length).toBeGreaterThan(0);
    expect(screen.getByText('调研编辑')).toBeTruthy();
    expect(screen.getByText('最近运行')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /用这个模板新建内容/ }));
    expect(onNewProject).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getAllByRole('button', { name: /新建选题/ })[0]);
    expect(onNewProject).toHaveBeenCalledTimes(2);
    const openButtons = screen.getAllByRole('button', { name: /打开内容/ });
    expect(openButtons.length).toBeGreaterThan(0);
    fireEvent.click(openButtons[0]);
    expect(onOpenProject).toHaveBeenCalledTimes(1);
  });

  it('renders an empty runs state', () => {
    const onNewProject = vi.fn();
    render(<C.FlowsPage snapshot={{ ...fx.rich, runs: [] }} onOpenProject={vi.fn()} onNewProject={onNewProject} />);
    expect(screen.getByText('还没有运行记录')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /新建选题$/ })[0]);
    expect(onNewProject).toHaveBeenCalledTimes(1);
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
    fireEvent.change(screen.getByLabelText('岗位标签'), { target: { value: '测试职责' } });
    fireEvent.change(screen.getByLabelText('岗位说明'), { target: { value: '测试说明' } });
    fireEvent.change(screen.getByLabelText('岗位指令'), { target: { value: '先看简报。' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /来源核查/ }));
    fireEvent.change(screen.getByLabelText('岗位工具'), { target: { value: '母稿编辑\n来源卡,母稿编辑' } });
    fireEvent.click(save);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(runAction.mock.calls[0][0]).toBe('role.save');
    expect(runAction.mock.calls[0][1]).toMatchObject({
      name: '增长编辑',
      tagline: '测试职责',
      description: '测试说明',
      instructions: '先看简报。',
      skillIds: ['skill-source-check'],
      tools: ['母稿编辑', '来源卡', '母稿编辑'],
    });
    expect(runAction.mock.calls[0][1]).not.toHaveProperty('id');

    fireEvent.click(screen.getAllByRole('button', { name: /编辑/ })[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect((screen.getByLabelText('岗位名称') as HTMLInputElement).value).toBe('调研编辑');
    fireEvent.change(screen.getByLabelText('岗位名称'), { target: { value: '调研编辑 2' } });
    fireEvent.click(screen.getByRole('button', { name: /保存岗位/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(2));
    expect(runAction.mock.calls[1][1]).toMatchObject({ id: 'role-researcher', name: '调研编辑 2' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('keeps the role editor open on failure and shows the empty roles state', async () => {
    const runAction = vi.fn().mockResolvedValue(null);
    const onClose = vi.fn();
    const { unmount } = render(
      <C.RoleEditorModal role={null} skills={fx.base.skills} onClose={onClose} runAction={runAction} />,
    );
    fireEvent.change(screen.getByLabelText('岗位名称'), { target: { value: '失败岗位' } });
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
  it('selects, saves, publishes, previews and explains the stable boundary', async () => {
    const runAction = vi.fn(async (type: string) => {
      if (type === 'skill.debug') {
        return {
          snapshot: fx.base,
          result: { trace: [{ step: '载入 Skill', detail: 'stable v1' }], output: '本地预览完成' },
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

    fireEvent.click(screen.getByRole('button', { name: '本地预览' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('离线预览 ≠ 真实模型调试')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /运行本地预览/ }));
    await waitFor(() => expect(screen.getByText('本地预览完成')).toBeTruthy());
    expect(screen.getByText('载入 Skill')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '关闭' })[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('previews the current editor text, including unsaved edits', async () => {
    const runAction = vi.fn(async (type: string) => {
      if (type === 'skill.debug') {
        return { snapshot: fx.base, result: { trace: [{ step: '内容统计', detail: '2 条列表项' }], output: '本地预览完成' } };
      }
      return response(null, fx.base);
    });
    render(<C.SkillsPage snapshot={fx.base} runAction={runAction} />);
    const textarea = screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '尚未保存的草稿标题\n- 检查一\n- 检查二' } });
    fireEvent.click(screen.getByRole('button', { name: '本地预览' }));
    fireEvent.click(screen.getByRole('button', { name: /运行本地预览/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith(
      'skill.debug',
      { skillId: 'skill-source-check', sample: expect.any(String), content: '尚未保存的草稿标题\n- 检查一\n- 检查二' },
    ));
    expect(screen.getByText('本地预览完成')).toBeTruthy();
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

  it('renders the no-skills state and handles a failed preview', async () => {
    const { unmount } = render(<C.SkillsPage snapshot={{ ...fx.base, skills: [] }} runAction={vi.fn()} />);
    expect(screen.getByText('还没有 Skill')).toBeTruthy();
    unmount();

    const runAction = vi.fn().mockResolvedValue(null);
    const onClose = vi.fn();
    render(<C.SkillDebugModal skill={fx.base.skills[0]} sampleDefault="样例输入" onClose={onClose} runAction={runAction} />);
    fireEvent.change(screen.getByLabelText('调试样例输入'), { target: { value: '新的样例' } });
    fireEvent.click(screen.getByRole('button', { name: /运行本地预览/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('skill.debug', { skillId: 'skill-source-check', sample: '新的样例' }));
    expect(screen.getByRole('button', { name: /运行本地预览/ })).toBeTruthy();
    expect(screen.getByText(/点击「运行本地预览」/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '关闭' })[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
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
        tagline: '',
        description: '',
        skillIds: ['ghost-a', 'skill-source-check', 'ghost-c', 'ghost-d', 'extra'],
        tools: ['工具一', '工具二', '工具三'],
      },
      { ...baseRole, id: 'role_bare', tagline: '', description: '', skillIds: [], tools: [] },
    ];
    render(<C.RolesPage snapshot={snapshot} runAction={vi.fn()} />);
    expect(screen.getAllByText('还没有岗位标签')).toHaveLength(2);
    expect(screen.getAllByText('还没有岗位说明。')).toHaveLength(2);
    expect(screen.getByText('+2')).toBeTruthy();
    expect(screen.getByText('+1')).toBeTruthy();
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
    fireEvent.submit(form);
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    fireEvent.submit(form);
    expect(runAction).toHaveBeenCalledTimes(1);
  });

  it('keeps the draft and preview open when save and publish fail', async () => {
    const runAction = vi.fn().mockResolvedValue(null);
    render(<C.SkillsPage snapshot={fx.base} runAction={runAction} />);
    fireEvent.click(screen.getByRole('button', { name: /来源核查/ }));
    const textarea = screen.getByLabelText('Skill 草稿内容') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '  尚未保存的内容  ' } });
    fireEvent.click(screen.getByRole('button', { name: /保存草稿/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(textarea.value).toBe('  尚未保存的内容  ');

    fireEvent.click(screen.getByRole('button', { name: /小红书语感/ }));
    fireEvent.click(screen.getByRole('button', { name: '本地预览' }));
    fireEvent.click(screen.getByRole('button', { name: /发布 stable/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('uses the default debug sample and tolerates a preview result without trace', async () => {
    const noBrief = structuredClone(fx.base);
    noBrief.projects = [];
    noBrief.skills[0].versions[0].note = '';
    const first = render(<C.SkillsPage snapshot={noBrief} runAction={vi.fn().mockResolvedValue(null)} />);
    expect(screen.getByText('发布版本')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '本地预览' }));
    const sample = screen.getByLabelText('调试样例输入') as HTMLTextAreaElement;
    expect(sample.value).toBe('请用三个要点说明：为什么要给 Skill 发版本？');
    first.unmount();

    const runAction = vi.fn().mockResolvedValue({ snapshot: fx.base, result: { output: '没有 trace 的输出' } });
    render(<C.SkillDebugModal skill={fx.base.skills[0]} sampleDefault="" onClose={vi.fn()} runAction={runAction} />);
    expect((screen.getByLabelText('调试样例输入') as HTMLTextAreaElement).value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: /运行本地预览/ }));
    expect(await screen.findByText('没有 trace 的输出')).toBeTruthy();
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
    render(<C.CapabilitiesPage snapshot={preview} />);
    expect(screen.getByRole('heading', { name: '模型与渠道' })).toBeTruthy();
    expect(screen.getByText('Studio 本地引擎')).toBeTruthy();
    expect(screen.getByText('封面图能力槽')).toBeTruthy();
    expect(screen.getByText('语音预览槽')).toBeTruthy();
    expect(screen.getByText('预览')).toBeTruthy();
    expect(screen.getAllByText('未连接').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('渠道规则')).toBeTruthy();
    expect(screen.getAllByText('小红书图文').length).toBeGreaterThan(0);
    expect(screen.getByText('标题不超过 20 字')).toBeTruthy();
    expect(screen.getAllByText(/语音/).length).toBeGreaterThan(0);
    expect(screen.getByText(/测试 · mystery/)).toBeTruthy();
  });
});
