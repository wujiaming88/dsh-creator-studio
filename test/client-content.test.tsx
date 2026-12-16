// @vitest-environment jsdom
import React from 'react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { makeStudioFixture, type StudioFixture } from './support';

const ui = createClientPlugin(React);
const C = ui.__components;

let fx: StudioFixture;
beforeAll(async () => { fx = await makeStudioFixture(); });
afterAll(async () => { await fx.cleanup(); });
afterEach(cleanup);

function response(result: unknown = null) {
  return { snapshot: fx.rich, result };
}

function quietSnapshot() {
  const data = structuredClone(fx.rich);
  data.projects.forEach(project => { project.status = 'exported'; });
  data.skills.forEach(skill => { skill.draft = skill.versions.find(version => version.version === skill.stableVersion)?.content ?? skill.draft; });
  return data;
}

describe('OverviewPage', () => {
  it('shows the focus panel, pipeline, next tasks and activity and routes interactions', () => {
    const onOpenProject = vi.fn();
    const onNavigate = vi.fn();
    const onNewProject = vi.fn();
    const { container } = render(
      <C.OverviewPage
        snapshot={fx.rich}
        onOpenProject={onOpenProject}
        onNavigate={onNavigate}
        onNewProject={onNewProject}
      />,
    );
    const waiting = fx.rich.projects.filter(project => project.status === 'in_review');
    const needs = fx.rich.projects.filter(project => project.status === 'needs_changes');
    const approved = fx.rich.projects.filter(project => project.status === 'approved');
    expect(screen.getByRole('heading', { level: 1, name: '总览' })).toBeTruthy();
    expect(screen.getByText('最近内容')).toBeTruthy();
    expect(screen.getByText('最近动态')).toBeTruthy();
    expect(screen.getByText(`确认 ${waiting.length} 篇内容`)).toBeTruthy();
    expect(screen.getByText(`修改 ${needs.length} 篇内容`)).toBeTruthy();
    expect(screen.getByText(/发布 \d+ 个 Skill/)).toBeTruthy();
    expect(screen.getByText(`全部选题`)).toBeTruthy();
    if (approved.length) expect(screen.getByText(`导出 ${approved.length} 个发布文件`)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /新建选题$/ }));
    expect(onNewProject).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /打开审阅/ }));
    expect(onOpenProject).toHaveBeenCalledWith(waiting[0].id);
    fireEvent.click(screen.getByRole('button', { name: /全部内容/ }));
    expect(onNavigate).toHaveBeenCalledWith('content');
    fireEvent.click(screen.getByRole('button', { name: /发布 \d+ 个 Skill/ }));
    expect(onNavigate).toHaveBeenCalledWith('skills');
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`修改 ${needs.length} 篇内容`) }));
    expect(onOpenProject).toHaveBeenCalledWith(needs[0].id);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`确认 ${waiting.length} 篇内容`) }));
    expect(onOpenProject).toHaveBeenCalledWith(waiting[0].id);
    if (approved.length) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`导出 ${approved.length} 个发布文件`) }));
      expect(onOpenProject).toHaveBeenCalledWith(approved[0].id);
    }

    const activityButton = container.querySelector('button.cs-activity--v2');
    expect(activityButton).toBeTruthy();
    fireEvent.click(activityButton!);
    expect(onOpenProject).toHaveBeenCalled();
  });

  it('shows the quiet and empty states and uses fallback hero routes', () => {
    const onOpenProject = vi.fn();
    const onNavigate = vi.fn();
    const onNewProject = vi.fn();
    const quiet = quietSnapshot();
    const { rerender } = render(
      <C.OverviewPage snapshot={quiet} onOpenProject={onOpenProject} onNavigate={onNavigate} onNewProject={onNewProject} />,
    );
    expect(screen.getByText('没有待确认的内容')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /全部内容/ }));
    expect(onNavigate).toHaveBeenCalledWith('content');
    fireEvent.click(screen.getAllByRole('button', { name: /新建选题$/ })[0]);
    expect(onNewProject).toHaveBeenCalledTimes(1);

    const empty = structuredClone(quiet);
    empty.projects = [];
    empty.activities = [];
    rerender(<C.OverviewPage snapshot={empty} onOpenProject={onOpenProject} onNavigate={onNavigate} onNewProject={onNewProject} />);
    expect(screen.getByText('还没有内容')).toBeTruthy();
    expect(screen.getByText('暂无动态')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /新建选题$/ })[0]);
    expect(onNewProject).toHaveBeenCalledTimes(2);
  });
});

describe('ContentListPage', () => {
  it('filters by search and status and opens a project', () => {
    const onOpenProject = vi.fn();
    const onNewProject = vi.fn();
    render(<C.ContentListPage snapshot={fx.rich} onOpenProject={onOpenProject} onNewProject={onNewProject} />);
    expect(screen.getByRole('heading', { name: '内容库' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^打开《/ }).length).toBe(5);

    fireEvent.change(screen.getByLabelText('搜索内容'), { target: { value: 'Skill' } });
    expect(screen.queryByRole('button', { name: '打开《需要修复的选题》' })).toBeNull();
    expect(screen.getByRole('button', { name: '打开《为什么内容团队开始给 Skill 发版本》' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('搜索内容'), { target: { value: '' } });
    for (const label of ['全部', '待确认', '待修改', '已确认', '已导出', '待生成']) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${label} \\d+$`) }));
    }
    fireEvent.click(screen.getByRole('button', { name: /^待修改 \d+$/ }));
    expect(screen.getAllByRole('button', { name: /^打开《/ }).length).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: '打开《需要修复的选题》' }));
    expect(onOpenProject).toHaveBeenCalledWith(fx.needsProjectId);

    fireEvent.change(screen.getByLabelText('搜索内容'), { target: { value: '完全匹配不到的关键词' } });
    expect(screen.getByText('没有找到匹配的内容')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '清除筛选' }));
    expect(screen.getAllByRole('button', { name: /^打开《/ }).length).toBe(5);
    expect((screen.getByLabelText('搜索内容') as HTMLInputElement).value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: /新建选题$/ }));
    expect(onNewProject).toHaveBeenCalledTimes(1);
  });

  it('shows the first-project empty state', () => {
    const onNewProject = vi.fn();
    render(<C.ContentListPage snapshot={{ ...fx.rich, projects: [] }} onOpenProject={vi.fn()} onNewProject={onNewProject} />);
    expect(screen.getByText('内容库还是空的')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /新建第一篇内容/ }));
    expect(onNewProject).toHaveBeenCalledTimes(1);
  });
});

describe('content writing modals', () => {
  it('creates a new project with selected channels and reports missing results safely', async () => {
    const onClose = vi.fn();
    const onCreated = vi.fn();
    const runAction = vi.fn(async (type: string, _payload?: Record<string, unknown>) => type === 'project.create'
      ? { snapshot: fx.rich, result: { projectId: 'prj_new' } }
      : { snapshot: fx.rich, result: {} });
    render(<C.NewProjectModal snapshot={fx.rich} onClose={onClose} onCreated={onCreated} runAction={runAction} />);
    const submit = screen.getByRole('button', { name: '创建并生成' });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('选题标题'), { target: { value: '新标题' } });
    fireEvent.change(screen.getByLabelText('内容简报'), { target: { value: '新简报' } });
    fireEvent.change(screen.getByLabelText('核心角度'), { target: { value: '新角度' } });
    fireEvent.change(screen.getByLabelText('创作流'), { target: { value: 'flow-depth' } });
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByLabelText('选择X thread'));
    fireEvent.click(screen.getByLabelText('选择X thread'));
    fireEvent.click(screen.getByLabelText('选择小红书图文'));
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('选择小红书图文'));
    fireEvent.click(screen.getByLabelText('选择X thread'));
    expect((screen.getByLabelText('选择小红书图文') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(submit);
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('prj_new'));
    expect(runAction).toHaveBeenNthCalledWith(1, 'project.create', {
      title: '新标题', brief: '新简报', angle: '新角度', channelIds: ['xiaohongshu', 'x'], workflowId: 'flow-depth',
    });
    expect(runAction.mock.calls[1][0]).toBe('project.generate');
    expect(runAction.mock.calls[1][1]).toEqual({ projectId: 'prj_new' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the new project modal open after failure and handles a missing project id', async () => {
    const onCreated = vi.fn();
    const runAction = vi.fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ snapshot: fx.rich, result: {} })
      .mockResolvedValueOnce({ snapshot: fx.rich, result: { projectId: 'prj_ok' } })
      .mockResolvedValueOnce(null);
    render(<C.NewProjectModal snapshot={fx.rich} onClose={vi.fn()} onCreated={onCreated} runAction={runAction} />);
    fireEvent.change(screen.getByLabelText('选题标题'), { target: { value: '重试的标题' } });
    const submit = screen.getByRole('button', { name: '创建并生成' });
    fireEvent.click(submit);
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((submit as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(submit);
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(2));
    await waitFor(() => expect((submit as HTMLButtonElement).disabled).toBe(false));
    expect(onCreated).not.toHaveBeenCalled();
    fireEvent.click(submit);
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(4));
    expect(onCreated).not.toHaveBeenCalled();
    expect(screen.getByText('选题已保存')).toBeTruthy();
    expect(screen.getByText(/初稿尚未生成/)).toBeTruthy();
    expect(screen.getByRole('button', { name: '打开选题' })).toBeTruthy();
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: '打开选题' }));
    expect(onCreated).toHaveBeenCalledWith('prj_ok');
    expect(runAction).toHaveBeenCalledTimes(4);
  });

  it('edits master content and closes only after success', async () => {
    const project = fx.rich.projects.find(item => item.id === 'project-skill-loop')!;
    const onClose = vi.fn();
    const runAction = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(response());
    render(<C.MasterEditModal project={project} onClose={onClose} runAction={runAction} />);
    fireEvent.change(screen.getByLabelText('母稿标题'), { target: { value: '编辑后的标题' } });
    fireEvent.change(screen.getByLabelText('母稿简报'), { target: { value: '编辑后的简报' } });
    fireEvent.change(screen.getByLabelText('母稿核心判断'), { target: { value: '编辑后的判断' } });
    fireEvent.change(screen.getByLabelText('母稿正文'), { target: { value: '编辑后的正文' } });
    fireEvent.click(screen.getByRole('button', { name: '保存母稿' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    expect(runAction.mock.calls[0][1]).toMatchObject({
      projectId: project.id, title: '编辑后的标题', brief: '编辑后的简报', thesis: '编辑后的判断', body: '编辑后的正文',
    });
    fireEvent.click(screen.getByRole('button', { name: '保存母稿' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('edits a channel variant and normalizes hashtags', async () => {
    const project = fx.rich.projects.find(item => item.id === 'project-skill-loop')!;
    const variant = project.variants[0];
    const channel = fx.rich.channels.find(item => item.id === variant.channelId)!;
    const onClose = vi.fn();
    const runAction = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(response());
    render(<C.VariantEditModal project={project} variant={variant} channel={channel} onClose={onClose} runAction={runAction} />);
    fireEvent.change(screen.getByLabelText('渠道稿标题'), { target: { value: '新的渠道标题' } });
    fireEvent.change(screen.getByLabelText('渠道稿正文'), { target: { value: '新的渠道正文' } });
    fireEvent.change(screen.getByLabelText('渠道稿话题标签'), { target: { value: '#一个, 两个 三个' } });
    fireEvent.click(screen.getByRole('button', { name: '保存渠道稿' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '保存渠道稿' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(runAction).toHaveBeenCalledWith('project.updateVariant', expect.objectContaining({
      projectId: project.id,
      variantId: variant.id,
      title: '新的渠道标题',
      body: '新的渠道正文',
      hashtags: ['#一个', '两个', '三个'],
    }), expect.any(String));
  });

  it('confirms a version with a note', async () => {
    const project = fx.rich.projects.find(item => item.id === 'project-skill-loop')!;
    const onClose = vi.fn();
    const runAction = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(response());
    render(<C.ApproveModal project={project} onClose={onClose} runAction={runAction} />);
    fireEvent.change(screen.getByLabelText('确认备注'), { target: { value: '确认备注内容' } });
    fireEvent.click(screen.getByRole('button', { name: /确认通过并锁定版本/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /确认通过并锁定版本/ }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(runAction).toHaveBeenCalledWith('project.approve', { projectId: project.id, note: '确认备注内容' }, expect.any(String));
  });
});

describe('ProjectDetailPage', () => {
  it('renders an idea project, starts generation and goes back', () => {
    const project = fx.rich.projects.find(item => item.status === 'idea')!;
    const onBack = vi.fn();
    const runAction = vi.fn().mockResolvedValue(response());
    render(<C.ProjectDetailPage snapshot={fx.rich} project={project} onBack={onBack} runAction={runAction} exportUrl={id => `/exports/${id}`} />);
    expect(screen.getByRole('heading', { level: 1, name: project.title })).toBeTruthy();
    const starts = screen.getAllByRole('button', { name: /生成初稿/ });
    expect(starts.length).toBe(2);
    fireEvent.click(starts[0]);
    expect(runAction).toHaveBeenCalledWith('project.generate', { projectId: project.id }, expect.any(String));
    fireEvent.click(screen.getByRole('button', { name: '返回内容库' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('shows an in-review project with channel switching, review and every action entry point', () => {
    const project = fx.rich.projects.find(item => item.id === 'project-skill-loop')!;
    const runAction = vi.fn().mockResolvedValue(response());
    const onBack = vi.fn();
    render(<C.ProjectDetailPage snapshot={fx.rich} project={project} onBack={onBack} runAction={runAction} exportUrl={id => `/exports/${id}`} />);
    expect(screen.getAllByText(project.title).length).toBeGreaterThan(0);
    expect(screen.getByText(project.master.thesis)).toBeTruthy();
    expect(screen.getByText('全部检查通过')).toBeTruthy();

    const xVariant = project.variants.find(item => item.channelId === 'x')!;
    fireEvent.click(screen.getByRole('tab', { name: /X thread/ }));
    expect(screen.getAllByRole('heading', { level: 2 }).some(element => element.textContent === xVariant.title)).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /编辑母稿/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^编辑$/ }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: /^确认通过$/ })[0]);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '再检查一下' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /重新审稿/ }));
    expect(runAction).toHaveBeenLastCalledWith('project.review', { projectId: project.id }, expect.any(String));
    fireEvent.click(screen.getByRole('button', { name: '退回修改' }));
    expect(runAction).toHaveBeenLastCalledWith('project.requestChanges', { projectId: project.id }, expect.any(String));
  });

  it('shows needs-changes issues and a review path without offering approval', () => {
    const project = fx.rich.projects.find(item => item.id === fx.needsProjectId)!;
    const runAction = vi.fn().mockResolvedValue(response());
    render(<C.ProjectDetailPage snapshot={fx.rich} project={project} onBack={vi.fn()} runAction={runAction} exportUrl={id => `/exports/${id}`} />);
    expect(screen.getAllByText('待修改').length).toBeGreaterThan(0);
    expect(screen.getByText(/标题超过 20 字/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^确认通过$/ })).toBeNull();
    expect(screen.getByText(/还有 1 个硬问题/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /重新审稿/ })[0]);
    expect(runAction).toHaveBeenCalledWith('project.review', { projectId: project.id }, expect.any(String));
  });

  it('shows stale variants, locates them and regenerates only the active channel', () => {
    const project = structuredClone(fx.rich.projects.find(item => item.id === 'project-skill-loop')!);
    expect(project.variants.length).toBeGreaterThan(1);
    project.status = 'needs_changes';
    project.variants = project.variants.map((variant, index) => ({ ...variant, stale: index === 1 }));
    const staleVariant = project.variants[1];
    const runAction = vi.fn().mockResolvedValue(response());
    render(<C.ProjectDetailPage snapshot={fx.rich} project={project} onBack={vi.fn()} runAction={runAction} exportUrl={id => `/exports/${id}`} />);
    expect(screen.getByText('渠道稿需要更新')).toBeTruthy();
    expect(screen.getByText('1 篇渠道稿基于旧母稿，重新生成后再审稿。')).toBeTruthy();
    expect(screen.getAllByText('需更新')).toHaveLength(1);
    expect(screen.getAllByRole('tab')[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: '定位过期渠道' }));
    expect(screen.getAllByRole('tab')[1].getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /重新生成/ }));
    expect(runAction).toHaveBeenCalledWith(
      'project.regenerateVariant',
      { projectId: project.id, channelId: staleVariant.channelId },
      expect.any(String),
    );
  });

  it('shows approved and exported states, exports and downloads with an URL', () => {
    const approved = fx.rich.projects.find(item => item.status === 'approved')!;
    const runAction = vi.fn().mockResolvedValue(response());
    const { unmount } = render(<C.ProjectDetailPage snapshot={fx.rich} project={approved} onBack={vi.fn()} runAction={runAction} exportUrl={id => `/exports/${id}`} />);
    expect(screen.getAllByText('已确认').length).toBeGreaterThan(0);
    expect(screen.getByText(/已由 本地创作者 确认/)).toBeTruthy();
    expect(screen.getByText(/按渠道生成可直接复制的 TXT 发布稿与发布清单/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /导出发布文件/ })[0]);
    expect(runAction).toHaveBeenCalledWith('project.export', { projectId: approved.id }, expect.any(String));
    unmount();

    const exported = fx.rich.projects.find(item => item.id === fx.exportedProjectId)!;
    const record = fx.rich.exports.find(item => item.id === exported.exportId)!;
    const exportUrl = (id: string, fileKey?: string) => fileKey ? `/exports/${id}/files/${fileKey}` : `/exports/${id}`;
    render(<C.ProjectDetailPage snapshot={fx.rich} project={exported} onBack={vi.fn()} runAction={vi.fn()} exportUrl={exportUrl} />);
    const channels = record.publishFiles!.filter(file => file.kind === 'channel');
    expect(channels.length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: `下载${channels[0].label}发布稿 TXT` }).getAttribute('href')).toBe(`/exports/${record.id}/files/${channels[0].key}`);
    expect(screen.getByRole('link', { name: '下载发布清单 TXT' }).getAttribute('href')).toBe(`/exports/${record.id}/files/manifest`);
    expect(screen.getByRole('link', { name: '下载 JSON 校验包', hidden: true }).getAttribute('href')).toBe(`/exports/${record.id}`);
    expect(screen.getByText(new RegExp(record.fileName))).toBeTruthy();
    expect(screen.queryByRole('link', { name: /下载.*内容包/ })).toBeNull();
  });

  it('keeps legacy JSON exports downloadable and explains why they have no publish files', () => {
    const exported = fx.rich.projects.find(item => item.id === fx.exportedProjectId)!;
    const record = fx.rich.exports.find(item => item.id === exported.exportId)!;
    const legacy = { ...record };
    delete legacy.publishFiles;
    const snapshot = { ...fx.rich, exports: fx.rich.exports.map(item => item.id === record.id ? legacy : item) };
    render(<C.ProjectDetailPage snapshot={snapshot} project={exported} onBack={vi.fn()} runAction={vi.fn()} exportUrl={id => `/exports/${id}`} />);
    expect(screen.getByText(/旧版 JSON 导出/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: /发布稿 TXT/ })).toBeNull();
    expect(screen.getByRole('link', { name: '下载 JSON 校验包' }).getAttribute('href')).toBe(`/exports/${record.id}`);
  });

  it('handles a missing variant, bilibili empty hashtags, source URLs and missing export records', () => {
    const base = fx.rich.projects.find(item => item.id === 'project-book-series')!;
    const project = structuredClone(base);
    project.master.sources.push({ id: 'source-url', title: '参考链接', note: '链接说明', url: 'https://example.com/ref' });
    project.variants = project.variants.filter(item => item.channelId === 'xiaohongshu');
    const { rerender } = render(<C.ProjectDetailPage snapshot={fx.rich} project={project} onBack={vi.fn()} runAction={vi.fn().mockResolvedValue(response())} exportUrl={id => `/exports/${id}`} />);
    expect(screen.getByRole('link', { name: 'https://example.com/ref' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /小红书图文/ }));
    expect(screen.getByText(project.variants[0].hashtags[0])).toBeTruthy();

    const noVariant = structuredClone(project);
    noVariant.variants = [];
    noVariant.status = 'in_review';
    noVariant.channelIds = [];
    rerender(<C.ProjectDetailPage snapshot={fx.rich} project={noVariant} onBack={vi.fn()} runAction={vi.fn()} exportUrl={id => `/exports/${id}`} />);
    expect(screen.getByText('这个渠道还没有渠道稿')).toBeTruthy();
    expect(screen.queryByRole('tab')).toBeNull();

    const biliProject = structuredClone(base);
    biliProject.variants = biliProject.variants.filter(item => item.channelId === 'bilibili');
    rerender(<C.ProjectDetailPage snapshot={fx.rich} project={biliProject} onBack={vi.fn()} runAction={vi.fn()} exportUrl={id => `/exports/${id}`} />);
    fireEvent.click(screen.getByRole('tab', { name: /B 站视频策划/ }));
    expect(screen.getByText('这个渠道不需要话题标签。')).toBeTruthy();

    const missingExport = structuredClone(fx.rich.projects.find(item => item.id === fx.exportedProjectId)!);
    delete missingExport.exportId;
    rerender(<C.ProjectDetailPage snapshot={fx.rich} project={missingExport} onBack={vi.fn()} runAction={vi.fn()} exportUrl={id => `/exports/${id}`} />);
    expect(screen.getByText('导出记录缺失，请重新确认后再导出。')).toBeTruthy();
  });
});

describe('content edge states', () => {
  it('shows a needs-changes hero and both queue descriptions', () => {
    const onOpenProject = vi.fn();
    const noWaiting = structuredClone(fx.rich);
    noWaiting.projects.forEach(project => { if (project.status === 'in_review') project.status = 'exported'; });
    const first = render(
      <C.OverviewPage snapshot={noWaiting} onOpenProject={onOpenProject} onNavigate={vi.fn()} onNewProject={vi.fn()} />,
    );
    expect(screen.getByText('需要修改')).toBeTruthy();
    expect(screen.getByText('修改 1 篇内容')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /继续修改/ }));
    expect(onOpenProject).toHaveBeenCalledWith(fx.needsProjectId);
    first.unmount();

    const noNeeds = structuredClone(fx.rich);
    noNeeds.projects.forEach(project => { if (project.status === 'needs_changes') project.status = 'exported'; });
    render(<C.OverviewPage snapshot={noNeeds} onOpenProject={vi.fn()} onNavigate={vi.fn()} onNewProject={vi.fn()} />);
    expect(screen.getByText('等你确认')).toBeTruthy();
    expect(screen.getByText('确认 1 篇内容')).toBeTruthy();
  });

  it('renders an unknown activity kind with its fallback icon and tone', () => {
    const snapshot = structuredClone(fx.rich);
    snapshot.activities.unshift({
      id: 'act_unknown', kind: 'mystery' as any, text: '这是一条未知类型的动态。', at: '2026-02-02T08:00:00.000Z',
    });
    render(<C.OverviewPage snapshot={snapshot} onOpenProject={vi.fn()} onNavigate={vi.fn()} onNewProject={vi.fn()} />);
    expect(screen.getByText('这是一条未知类型的动态。')).toBeTruthy();
  });

  it('uses non-default channels, handles no channels and ignores guarded submits', async () => {
    const custom = {
      ...fx.rich,
      channels: [{ ...fx.rich.channels[0], id: 'custom-channel', name: '测试渠道' }],
    };
    const runAction = vi.fn(async (type: string, _payload?: Record<string, unknown>) => type === 'project.create'
      ? { snapshot: custom, result: { projectId: 'prj_custom' } }
      : { snapshot: custom, result: {} });
    const onCreated = vi.fn();
    const first = render(<C.NewProjectModal snapshot={custom} onClose={vi.fn()} onCreated={onCreated} runAction={runAction} />);
    fireEvent.change(screen.getByLabelText('选题标题'), { target: { value: '自定义渠道标题' } });
    expect((screen.getAllByRole('checkbox')[0] as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '创建并生成' }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('prj_custom'));
    expect(runAction.mock.calls[0][1]).toMatchObject({ channelIds: ['custom-channel'], workflowId: 'flow-multichannel' });
    first.unmount();

    const noChannels = { ...fx.rich, channels: [] };
    const noChannelRun = vi.fn();
    const second = render(<C.NewProjectModal snapshot={noChannels} onClose={vi.fn()} onCreated={vi.fn()} runAction={noChannelRun} />);
    const form = second.container.querySelector('form')!;
    fireEvent.submit(form);
    fireEvent.change(screen.getByLabelText('选题标题'), { target: { value: '没有可用渠道' } });
    expect((screen.getByRole('button', { name: '创建并生成' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.submit(form);
    expect(noChannelRun).not.toHaveBeenCalled();
    second.unmount();

    let resolveCreate: (value: unknown) => void = () => {};
    const pendingCreate = new Promise(resolve => { resolveCreate = resolve; });
    const guardedRun = vi.fn()
      .mockImplementationOnce(() => pendingCreate)
      .mockResolvedValueOnce({ snapshot: fx.rich, result: {} });
    const third = render(
      <C.NewProjectModal snapshot={fx.rich} onClose={vi.fn()} onCreated={vi.fn()} runAction={guardedRun} />,
    );
    fireEvent.change(screen.getByLabelText('选题标题'), { target: { value: '正在创建时的重复提交' } });
    const guardedForm = third.container.querySelector('form')!;
    fireEvent.submit(guardedForm);
    await waitFor(() => expect(guardedRun).toHaveBeenCalledTimes(1));
    fireEvent.submit(guardedForm);
    expect(guardedRun).toHaveBeenCalledTimes(1);
    await act(async () => { resolveCreate({ snapshot: fx.rich, result: { projectId: 'prj_guarded' } }); });
    await waitFor(() => expect(guardedRun).toHaveBeenCalledTimes(2));
  });

  it('shows fallback copy for missing content, soft reviews and an empty approval note', () => {
    const baseProject = structuredClone(fx.rich.projects.find(project => project.id === 'project-skill-loop')!);
    const bare = structuredClone(baseProject);
    bare.master = { ...bare.master, thesis: '', body: '', sources: [] };
    bare.variants = [{ ...bare.variants[0], title: '', body: '', hashtags: [] }];
    bare.review = null;
    bare.status = 'in_review';
    const view = render(
      <C.ProjectDetailPage snapshot={fx.rich} project={bare} onBack={vi.fn()} runAction={vi.fn().mockResolvedValue(response())} exportUrl={id => `/exports/${id}`} />,
    );
    expect(screen.getByText('还没有核心判断。')).toBeTruthy();
    expect(screen.getByText('还没有母稿正文。')).toBeTruthy();
    expect(screen.getByText('还没有标题')).toBeTruthy();
    expect(screen.getByText('还没有正文。')).toBeTruthy();
    expect(screen.getByText('还没有审稿结果')).toBeTruthy();

    const bareIdea = structuredClone(bare);
    bareIdea.status = 'idea';
    bareIdea.brief = '';
    bareIdea.angle = '';
    bareIdea.variants = [];
    bareIdea.review = null;
    view.rerender(
      <C.ProjectDetailPage snapshot={fx.rich} project={bareIdea} onBack={vi.fn()} runAction={vi.fn()} exportUrl={id => `/exports/${id}`} />,
    );
    expect(screen.getByText('还没有填写简报，仍然可以直接生成一版初稿。')).toBeTruthy();
    expect(screen.getByText('还没有填写核心角度。可以在编辑母稿时补充判断。')).toBeTruthy();

    const soft = structuredClone(fx.rich.projects.find(project => project.id === fx.needsProjectId)!);
    soft.status = 'needs_changes';
    soft.approval = null;
    soft.review = {
      issues: [{ id: 'warning_soft', level: 'warning', code: 'soft', message: '只有一条提醒', suggestion: '按需处理', channelId: undefined }],
      reviewedAt: '2026-02-02T08:00:00.000Z',
      summary: '',
      score: 95,
    };
    view.rerender(
      <C.ProjectDetailPage snapshot={fx.rich} project={soft} onBack={vi.fn()} runAction={vi.fn()} exportUrl={id => `/exports/${id}`} />,
    );
    expect(screen.getByText('硬问题已清零')).toBeTruthy();
    expect(screen.getByText('建议')).toBeTruthy();
    expect(screen.getAllByText('母稿').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('修改完成后重新审稿。')).toBeTruthy();

    const approved = structuredClone(fx.rich.projects.find(project => project.status === 'approved')!);
    approved.approval = { ...approved.approval!, note: '' };
    view.rerender(
      <C.ProjectDetailPage snapshot={fx.rich} project={approved} onBack={vi.fn()} runAction={vi.fn()} exportUrl={id => `/exports/${id}`} />,
    );
    expect(screen.getByText(/确认已绑定当前版本$/)).toBeTruthy();

    const orphan = structuredClone(fx.rich.projects.find(project => project.id === fx.exportedProjectId)!);
    orphan.exportId = 'missing-export';
    view.rerender(
      <C.ProjectDetailPage snapshot={fx.rich} project={orphan} onBack={vi.fn()} runAction={vi.fn()} exportUrl={id => `/exports/${id}`} />,
    );
    expect(screen.getByText('导出记录缺失，请重新确认后再导出。')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /下载导出包/ })).toBeNull();
  });

  it('renders an empty channel state when the snapshot has no channels', () => {
    const project = structuredClone(fx.rich.projects.find(item => item.id === 'project-skill-loop')!);
    project.channelIds = [];
    project.variants = [];
    project.status = 'in_review';
    render(
      <C.ProjectDetailPage snapshot={{ ...fx.rich, channels: [] }} project={project} onBack={vi.fn()} runAction={vi.fn()} exportUrl={id => `/exports/${id}`} />,
    );
    expect(screen.getByText('这个渠道还没有渠道稿')).toBeTruthy();
  });
});
