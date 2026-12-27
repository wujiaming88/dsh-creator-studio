// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { strToU8, zipSync } from 'fflate';
import { createClientPlugin } from '../src/client/factory';
import { stableFilesOf } from '../src/client/core';
import { uiSnapshot, UI_NOW } from './client-support';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

/**
 * The production seed no longer ships the old method Skills. These two local
 * fixtures keep the component tests focused on pending drafts, reference files
 * and read-only library states without depending on the current built-in set.
 */
function librarySnapshot() {
  const snapshot = uiSnapshot();
  const base = snapshot.skills[0];
  const sourceDescription = '把材料拆成可追溯的来源卡，区分事实、观点与待核实项；在核查事实、整理来源或判断某条主张能否成立时使用。';
  const sourceStable = [
    '---',
    'name: source-check',
    `description: ${sourceDescription}`,
    '---',
    '',
    '# 来源核查',
    '',
    '## 检查顺序',
    '1. 区分事实、观点和推论。',
    '2. 一条事实对应至少一个来源卡。',
    '3. 找不到来源时，明确写「个人判断」。',
    '',
    '## 来源卡',
    '字段模板见 [references/source-card-template.md](references/source-card-template.md)。',
    '',
  ].join('\n');
  const sourceDraft = sourceStable.replace(
    '3. 找不到来源时，明确写「个人判断」。\n',
    '3. 找不到来源时，明确写「个人判断」。\n4. 链接要保留原始标题。\n',
  );
  const sourceFiles = (body: string) => [
    { path: 'SKILL.md', content: body },
    { path: 'references/source-card-template.md', content: '# 来源卡模板\n\n- 待支持的主张：\n- 作者 / 机构：\n- 原始链接或 DOI：\n' },
  ];
  const sourceCheck = {
    ...base,
    id: 'skill-source-check',
    slug: 'source-check',
    name: '来源核查',
    description: sourceDescription,
    category: '核实',
    draftFiles: sourceFiles(sourceDraft),
    stableVersion: 1,
    stableHistory: [1],
    versions: [{ ...base.versions[0], version: 1, files: sourceFiles(sourceStable), note: '初始版本' }],
  };
  const editorialBody = [
    '---',
    'name: editorial-structure',
    'description: 用一个核心判断搭出可编辑、可验证的母稿结构；在从零起草结构、梳理论证层次时使用。',
    '---',
    '',
    '# 母稿结构',
    '',
    '- 先写一句核心判断。',
    '- 用三个层次展开：场景、方法、验证。',
    '',
  ].join('\n');
  const editorialFiles = [{ path: 'SKILL.md', content: editorialBody }];
  const editorial = {
    ...base,
    id: 'skill-editorial-angle',
    slug: 'editorial-structure',
    name: '母稿结构',
    description: '用一个核心判断搭出可编辑、可验证的母稿结构；在从零起草结构、梳理论证层次时使用。',
    category: '写作',
    draftFiles: editorialFiles,
    stableVersion: 1,
    stableHistory: [1],
    versions: [{ ...base.versions[0], version: 1, files: editorialFiles, note: '初始版本' }],
  };
  snapshot.skills = [sourceCheck, editorial, ...snapshot.skills];
  snapshot.roles[0].skillIds = ['skill-source-check', ...snapshot.roles[0].skillIds];
  return snapshot;
}

function setup(snapshot = librarySnapshot()) {
  const runAction = vi.fn();
  const onOpenSession = vi.fn().mockResolvedValue(true);
  render(<C.SkillsPage snapshot={snapshot} runAction={runAction} onOpenSession={onOpenSession} />);
  return { snapshot, runAction, onOpenSession };
}

function deferredAction() {
  let resolve!: (value: any) => void;
  const promise = new Promise<any>(r => { resolve = r; });
  return { promise, resolve };
}

function compareResult(overrides: any = {}) {
  return {
    skillId: 'skill-source-check', stableVersion: 1, criteria: '优先看来源',
    candidates: {
      a: { label: '稳定版 v1', version: 1, output: 'A 的完整输出', sessionId: 'creator-studio-aaaaaaaa', usage: { inputTokens: 0, outputTokens: 0 } },
      b: { label: '草稿', output: 'B 的完整输出', sessionId: 'creator-studio-bbbbbbbb', usage: { totalTokens: 30 } },
    },
    judge: {
      winner: 'A', scores: { A: 8, B: 7 }, summary: 'A 的步骤更清楚。', reasonsA: ['理由 A'], reasonsB: ['理由 B'],
      usage: { totalTokens: 50 }, sessionId: 'creator-studio-judge',
    },
    ...overrides,
  };
}

describe('SkillsPage read-only library', () => {
  it('lists the current built-ins and not the two retired Skills', () => {
    setup(uiSnapshot());
    expect(screen.getAllByText('小红书发布合规与限流应对').length).toBeGreaterThan(0);
    for (const removed of ['审稿红线', 'B 站视频策划', 'review-redlines', 'bilibili-video-plan']) {
      expect(screen.queryByText(removed)).toBeNull();
      expect(document.body.textContent).not.toContain(removed);
    }
  });

  it('shows Skill details as read-only and switches selected Skill', () => {
    const snapshot = librarySnapshot();
    snapshot.skills[1].description = '';
    setup(snapshot);
    expect(screen.getByRole('heading', { name: 'Skill' })).toBeTruthy();
    expect(screen.getByLabelText('Skill 列表')).toBeTruthy();
    const first = snapshot.skills[0];
    const firstMd = first.draftFiles.find(file => file.path === 'SKILL.md')!.content;
    const fileNav = screen.getByRole('navigation', { name: 'Skill 文件' });
    expect(within(fileNav).getByText('source-check/')).toBeTruthy();
    expect(within(fileNav).getByRole('button', { name: '查看文件 SKILL.md' }).getAttribute('aria-pressed')).toBe('true');
    expect((screen.getByLabelText('Skill 文件 SKILL.md') as HTMLElement).textContent).toBe(firstMd);
    expect(firstMd).toContain('name: source-check');
    expect(screen.getByText('source-check/SKILL.md')).toBeTruthy();
    fireEvent.click(within(fileNav).getByRole('button', { name: '查看文件 references/source-card-template.md' }));
    expect(within(fileNav).getByRole('button', { name: '查看文件 references/source-card-template.md' }).getAttribute('aria-pressed')).toBe('true');
    expect((screen.getByLabelText('Skill 文件 references/source-card-template.md') as HTMLElement).textContent).toContain('# 来源卡模板');
    expect(screen.getByText('source-check/references/source-card-template.md')).toBeTruthy();
    expect(screen.queryByLabelText('Skill 文件 SKILL.md')).toBeNull();
    expect(screen.queryByDisplayValue('来源核查')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('草稿待发布')).toBeTruthy();
    expect(screen.getByText('v1 stable')).toBeTruthy();
    expect(screen.queryByText(/Bot 仍在使用 stable/)).toBeNull();
    expect(screen.queryByText(/草稿与 stable 不同/)).toBeNull();
    expect((screen.getByRole('button', { name: /发布 stable/ }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: /A\/B 调试/ }) as HTMLButtonElement).disabled).toBe(false);
    // Rollback only appears when there is a previous stable version to return to.
    expect(screen.queryByRole('button', { name: /回滚上一版/ })).toBeNull();
    expect(document.querySelector('.cs-versionList')).toBeNull();
    expect(screen.queryByText(/只读 · 修改请让 Agent 迭代/)).toBeNull();
    expect(screen.queryByText(/YAML frontmatter/)).toBeNull();
    expect(document.querySelector('.cs-editorMeta')?.textContent).not.toContain('source-check');
    const remove = screen.getByRole('button', { name: '删除 Skill' }) as HTMLButtonElement;
    expect(remove.disabled).toBe(true);
    expect(remove.getAttribute('title')).toContain('仍被 Bot「大模型研究」使用');

    fireEvent.click(screen.getByRole('button', { name: /母稿结构/ }));
    expect(screen.getByText('v1 stable')).toBeTruthy();
    expect(screen.queryByText('草稿与 stable 一致')).toBeNull();
    expect(screen.queryByText('草稿待发布')).toBeNull();
    expect((screen.getByLabelText('Skill 文件 SKILL.md') as HTMLElement).textContent).toBe(snapshot.skills[1].draftFiles.find(file => file.path === 'SKILL.md')!.content);
    expect(within(screen.getByRole('navigation', { name: 'Skill 文件' })).getByText('editorial-structure/')).toBeTruthy();
    expect(screen.getByText('还没有说明')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /发布 stable/ })).toBeNull();
    expect((screen.getByRole('button', { name: /A\/B 调试/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: /母稿结构/ }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /来源核查/ }).getAttribute('aria-pressed')).toBe('false');
  });

  it('searches and filters the Skill library with counts and an empty-result escape hatch', () => {
    const snapshot = librarySnapshot();
    setup(snapshot);
    const total = snapshot.skills.length;
    const search = screen.getByRole('searchbox', { name: '搜索 Skill' }) as HTMLInputElement;
    const category = screen.getByLabelText('按分类筛选 Skill') as HTMLSelectElement;
    expect(search.value).toBe('');
    expect(category.value).toBe('all');
    expect(screen.getByText(`${total} / ${total}`)).toBeTruthy();
    expect(screen.getByText('Skill 库')).toBeTruthy();

    fireEvent.change(search, { target: { value: '母稿' } });
    expect(search.value).toBe('母稿');
    expect(screen.getByText(`1 / ${total}`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /来源核查/ })).toBeNull();
    const editorial = screen.getByRole('button', { name: /母稿结构/ });
    expect(editorial.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('.cs-editorTitle')?.textContent).toBe('母稿结构');
    fireEvent.click(editorial);

    fireEvent.change(search, { target: { value: 'source-check' } });
    expect(screen.getByRole('button', { name: /来源核查/ })).toBeTruthy();
    expect(document.querySelector('.cs-editorTitle')?.textContent).toBe('来源核查');
    fireEvent.change(search, { target: { value: '可追溯' } });
    expect(screen.getByRole('button', { name: /来源核查/ })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '清空 Skill 搜索' }));
    expect(search.value).toBe('');
    expect(screen.getByText(`${total} / ${total}`)).toBeTruthy();
    expect(document.querySelector('.cs-editorTitle')?.textContent).toBe('母稿结构');

    const categoryName = snapshot.skills.find(skill => skill.name === '来源核查')!.category;
    fireEvent.change(category, { target: { value: categoryName } });
    expect(document.querySelector('.cs-editorTitle')?.textContent).toBe('来源核查');
    expect(screen.queryByRole('button', { name: /母稿结构/ })).toBeNull();

    fireEvent.change(search, { target: { value: 'zzzz-no-skill' } });
    expect(screen.getByText(`0 / ${total}`)).toBeTruthy();
    expect(document.querySelector('.cs-skillListEmpty')?.textContent).toBe('没有匹配的 Skill');
    expect(document.querySelector('.cs-skillEmptyPane')).toBeTruthy();
    expect(screen.getByText('换个关键词，或清除搜索与分类筛选。')).toBeTruthy();
    expect(document.querySelector('.cs-editorTitle')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '清除筛选' }));
    expect(search.value).toBe('');
    expect(category.value).toBe('all');
    expect(screen.getByText(`${total} / ${total}`)).toBeTruthy();
    expect(document.querySelector('.cs-editorTitle')?.textContent).toBe('母稿结构');
  });

  it('drops a category filter after its last Skill disappears', () => {
    const snapshot = librarySnapshot();
    const runAction = vi.fn();
    const onOpenSession = vi.fn().mockResolvedValue(true);
    const { rerender } = render(<C.SkillsPage snapshot={snapshot} runAction={runAction} onOpenSession={onOpenSession} />);
    const category = snapshot.skills.find(skill => skill.name === '来源核查')!.category;
    fireEvent.change(screen.getByLabelText('按分类筛选 Skill'), { target: { value: category } });
    const next = { ...snapshot, skills: snapshot.skills.filter(skill => skill.category !== category) };
    rerender(<C.SkillsPage snapshot={next} runAction={runAction} onOpenSession={onOpenSession} />);
    expect((screen.getByLabelText('按分类筛选 Skill') as HTMLSelectElement).value).toBe('all');
    expect(screen.getByText(`${next.skills.length} / ${next.skills.length}`)).toBeTruthy();
  });

  it('starts a new Skill or an iteration session through the Agent and shows loading state', async () => {
    const snapshot = librarySnapshot();
    const { runAction, onOpenSession } = setup(snapshot);
    const first = deferredAction();
    runAction.mockReturnValueOnce(first.promise);
    fireEvent.click(screen.getByRole('button', { name: '新建 Skill' }));
    expect(runAction).toHaveBeenCalledWith('skill.authoring.start', {});
    const loadingButtons = screen.getAllByRole('button', { name: '正在启动会话…' });
    expect(loadingButtons.length).toBeGreaterThanOrEqual(1);
    expect(loadingButtons.every(button => button.hasAttribute('disabled'))).toBe(true);
    first.resolve({ snapshot, result: { sessionId: 'skill-session-new' } });
    await waitFor(() => expect(onOpenSession).toHaveBeenCalledWith('skill-session-new'));
    await waitFor(() => expect((screen.getByRole('button', { name: '和 Agent 迭代' }) as HTMLButtonElement).disabled).toBe(false));

    runAction.mockResolvedValueOnce({ snapshot, result: { sessionId: 'skill-session-iterate' } });
    fireEvent.click(screen.getByRole('button', { name: '和 Agent 迭代' }));
    await waitFor(() => expect(onOpenSession).toHaveBeenCalledWith('skill-session-iterate'));
    expect(runAction).toHaveBeenCalledWith('skill.authoring.start', { skillId: 'skill-source-check' });
    await waitFor(() => expect((screen.getByRole('button', { name: '和 Agent 迭代' }) as HTMLButtonElement).disabled).toBe(false));

    runAction.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: '和 Agent 迭代' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(3));
    await waitFor(() => expect((screen.getByRole('button', { name: '和 Agent 迭代' }) as HTMLButtonElement).disabled).toBe(false));
    expect(onOpenSession).toHaveBeenCalledTimes(2);
  });

  it('allows authoring and A/B with DSH defaults, labels that rule and handles empty Skills', async () => {
    const snapshot = librarySnapshot();
    for (const role of snapshot.roles) role.model = null;
    const first = setup(snapshot);
    expect(screen.queryByText('选择文本模型后才能新建或迭代。')).toBeNull();
    expect(screen.getByText('只读查看可复用的方法文件夹；Agent 创作与 A/B 使用 DSH 默认模型。')).toBeTruthy();
    expect((screen.getByRole('button', { name: '新建 Skill' }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: '和 Agent 迭代' }) as HTMLButtonElement).disabled).toBe(false);
    expect((screen.getByRole('button', { name: /A\/B 调试/ }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /A\/B 调试/ }));
    expect(screen.getByText('A/B 与 DSH 评审使用 DSH 默认模型与默认推理等级。')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: '关闭' })[0]);
    expect(first.runAction).not.toHaveBeenCalled();

    cleanup();
    const empty = librarySnapshot();
    empty.skills = [];
    const second = setup(empty);
    expect(screen.getByText('还没有 Skill')).toBeTruthy();
    second.runAction.mockResolvedValueOnce({ snapshot: empty, result: { sessionId: 'empty-new-session' } });
    fireEvent.click(screen.getByRole('button', { name: '新建 Skill' }));
    await waitFor(() => expect(second.onOpenSession).toHaveBeenCalledWith('empty-new-session'));
  });

  it('shows the empty Skill page and allows creating a Skill without a global model', async () => {
    const empty = librarySnapshot();
    empty.skills = [];
    const { runAction, onOpenSession } = setup(empty);
    expect(screen.getByText('还没有 Skill')).toBeTruthy();
    const create = screen.getByRole('button', { name: '新建 Skill' }) as HTMLButtonElement;
    expect(create.disabled).toBe(false);
    expect(screen.queryByText('选择文本模型后才能新建或迭代。')).toBeNull();
    runAction.mockResolvedValueOnce({ snapshot: empty, result: { sessionId: 'empty-new-session' } });
    fireEvent.click(create);
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('skill.authoring.start', {}));
    expect(onOpenSession).toHaveBeenCalledWith('empty-new-session');
  });

  it('publishes and rolls back through engine actions', async () => {
    const snapshot = librarySnapshot();
    const skill = snapshot.skills[0];
    const v2Files = stableFilesOf(skill).map(file => file.path === 'SKILL.md'
      ? { ...file, content: `${file.content.trimEnd()}\n\n## 第二版\n\n第二版正文。\n` }
      : { ...file });
    const v2 = { version: 2, files: v2Files, note: '第二版', createdAt: UI_NOW };
    skill.versions.push(v2);
    skill.stableVersion = 2;
    skill.stableHistory = [1, 2];
    skill.draftFiles = v2Files.map(file => file.path === 'SKILL.md' ? { ...file, content: `${file.content.trimEnd()}\n\n草稿补充。\n` } : { ...file });
    const { runAction } = setup(snapshot);
    expect((screen.getByRole('button', { name: /回滚上一版/ }) as HTMLButtonElement).disabled).toBe(false);
    runAction.mockResolvedValueOnce({ snapshot, result: { version: 3 } });
    fireEvent.click(screen.getByRole('button', { name: /发布 stable/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('skill.publish', { skillId: 'skill-source-check', note: '从雕龙阁发布' }, '已发布为新的 stable 版本。'));
    runAction.mockResolvedValueOnce({ snapshot, result: { version: 1 } });
    fireEvent.click(screen.getByRole('button', { name: /回滚上一版/ }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('skill.rollback', { skillId: 'skill-source-check' }, '已回滚到上一稳定版本。'));
  });

  it('confirms deletion of an unbound Skill and handles cancel/failure/success', async () => {
    const snapshot = librarySnapshot();
    for (const role of snapshot.roles) role.skillIds = [];
    const { runAction } = setup(snapshot);
    const remove = screen.getByRole('button', { name: '删除 Skill' }) as HTMLButtonElement;
    expect(remove.disabled).toBe(false);
    fireEvent.click(remove);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('删除 Skill · 来源核查')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.click(remove);
    runAction.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: '确认删除' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledWith('skill.delete', { skillId: 'skill-source-check' }, 'Skill 已删除。'));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
    runAction.mockResolvedValueOnce({ snapshot, result: {} });
    fireEvent.click(screen.getByRole('button', { name: '确认删除' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(runAction).toHaveBeenCalledTimes(2);
  });
});

describe('SkillCompareModal', () => {
  it('runs A/B with a judge, displays both outputs and the verdict, and re-opens after edits', async () => {
    const snapshot = librarySnapshot();
    const { runAction } = setup(snapshot);
    fireEvent.click(screen.getByRole('button', { name: /A\/B 调试/ }));
    expect(screen.getByText('A/B · 来源核查')).toBeTruthy();
    expect(screen.queryByText('真实 DSH Agent Session')).toBeNull();
    expect((screen.getByLabelText('A 版本') as HTMLSelectElement).value).toBe('1');
    expect((screen.getByLabelText('B 版本') as HTMLSelectElement).value).toBe('draft');
    fireEvent.click(screen.getByRole('button', { name: '运行对比' }));
    expect((screen.getByRole('button', { name: '开始对比' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByLabelText('评审标准')).toBeTruthy();
    fireEvent.submit(screen.getByRole('dialog').querySelector('form')!);
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('B 版本'), { target: { value: '1' } });
    expect((screen.getByLabelText('B 版本') as HTMLSelectElement).value).toBe('1');
    expect((screen.getByRole('button', { name: '开始对比' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('B 版本'), { target: { value: 'draft' } });
    fireEvent.change(screen.getByLabelText('A/B 测试任务'), { target: { value: '请核查这段关于推理成本的说法。' } });
    fireEvent.change(screen.getByLabelText('评审标准'), { target: { value: '优先看来源与可执行性' } });
    const pending = deferredAction();
    runAction.mockReturnValueOnce(pending.promise);
    fireEvent.click(screen.getByRole('button', { name: '开始对比' }));
    expect(runAction).toHaveBeenCalledWith('skill.compare', {
      skillId: 'skill-source-check', input: '请核查这段关于推理成本的说法。', a: 1, b: 'draft', judge: true, criteria: '优先看来源与可执行性',
    });
    expect(screen.getByRole('button', { name: /正在运行 A\/B 与评审/ })).toBeTruthy();
    pending.resolve({ snapshot, result: compareResult() });
    await waitFor(() => expect(screen.getByLabelText('A 输出')).toBeTruthy());
    expect(screen.getByLabelText('A 输出').textContent).toBe('A 的完整输出');
    expect(screen.getByLabelText('B 输出').textContent).toBe('B 的完整输出');
    expect(screen.getByText('A 更优')).toBeTruthy();
    expect(screen.getByText('A 8 · B 7')).toBeTruthy();
    expect(screen.getByText('A 的步骤更清楚。')).toBeTruthy();
    expect(screen.getByText('理由 A')).toBeTruthy();
    expect(screen.getByText('理由 B')).toBeTruthy();
    expect(screen.getByText('30 tokens')).toBeTruthy();
    expect(screen.getByText('50 tokens')).toBeTruthy();
    expect(screen.queryByText(/DSH Session/)).toBeNull();
    expect(screen.getByRole('button', { name: '重新对比' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '文件差异' }));
    expect(screen.getByText('1 个文件有变化')).toBeTruthy();
    expect(screen.queryByLabelText('A 输出')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '运行对比' }));
    expect(screen.getByLabelText('A 输出')).toBeTruthy();

    // Changing a version clears the previous result; same candidates are blocked.
    fireEvent.change(screen.getByLabelText('A 版本'), { target: { value: 'draft' } });
    expect(screen.queryByLabelText('A 输出')).toBeNull();
    expect(screen.getByText('A、B 不能相同。')).toBeTruthy();
    expect((screen.getByRole('button', { name: '开始对比' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('A 版本'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('switch', { name: /DSH 评审/ }));
    expect(screen.queryByLabelText('评审标准')).toBeNull();

    runAction.mockResolvedValueOnce({ snapshot, result: compareResult({ judge: null }) });
    fireEvent.click(screen.getByRole('button', { name: '开始对比' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(2));
    expect(runAction.mock.calls[1][1]).toEqual({ skillId: 'skill-source-check', input: '请核查这段关于推理成本的说法。', a: 1, b: 'draft', judge: false });
    await waitFor(() => expect(screen.getByLabelText('A 输出')).toBeTruthy());
    expect(screen.queryByLabelText('DSH 评审结果')).toBeNull();
    expect(screen.getByRole('button', { name: '重新对比' })).toBeTruthy();

    runAction.mockResolvedValueOnce(null);
    fireEvent.click(screen.getByRole('button', { name: '重新对比' }));
    await waitFor(() => expect(runAction).toHaveBeenCalledTimes(3));
    await waitFor(() => expect((screen.getByRole('button', { name: '重新对比' }) as HTMLButtonElement).disabled).toBe(false));
    expect(screen.getByLabelText('A 输出')).toBeTruthy();
  });

  it('renders a tie verdict without optional summary/reasons and falls back when the draft equals stable', async () => {
    const snapshot = librarySnapshot();
    const baseFiles = stableFilesOf(snapshot.skills[0]);
    const v2Files = baseFiles.map(file => file.path === 'SKILL.md' ? { ...file, content: `${file.content.trimEnd()}\n\n第二版补充。\n` } : { ...file });
    snapshot.skills[0].versions.push({ version: 2, files: v2Files, note: '第二版', createdAt: UI_NOW });
    snapshot.skills[0].stableVersion = 2;
    snapshot.skills[0].stableHistory = [1, 2];
    snapshot.skills[0].draftFiles = v2Files;
    const { runAction } = setup(snapshot);
    fireEvent.click(screen.getByRole('button', { name: /A\/B 调试/ }));
    expect((screen.getByLabelText('A 版本') as HTMLSelectElement).value).toBe('2');
    expect((screen.getByLabelText('B 版本') as HTMLSelectElement).value).toBe('1');
    fireEvent.click(screen.getByRole('button', { name: '运行对比' }));
    fireEvent.change(screen.getByLabelText('A/B 测试任务'), { target: { value: '任务' } });
    runAction.mockResolvedValueOnce({
      snapshot,
      result: compareResult({
        stableVersion: 2,
        candidates: {
          a: { label: '稳定版 v2', version: 2, output: 'A', sessionId: 'session-a' },
          b: { label: '历史版本 v1', version: 1, output: 'B', sessionId: 'session-b' },
        },
        judge: { winner: 'tie', scores: { A: 7, B: 7 }, reasonsA: [], reasonsB: [] },
      }),
    });
    fireEvent.click(screen.getByRole('button', { name: '开始对比' }));
    await waitFor(() => expect(screen.getByLabelText('A 输出')).toBeTruthy());
    expect(screen.getByText('持平')).toBeTruthy();
    expect(screen.queryByText('A 的步骤更清楚。')).toBeNull();
    expect(screen.queryByText('理由 A')).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: '关闭' }).at(-1)!);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens on the A → B file diff, updates with versions, and keeps the run form available', () => {
    const snapshot = librarySnapshot();
    const { runAction } = setup(snapshot);
    fireEvent.click(screen.getByRole('button', { name: /A\/B 调试/ }));

    expect(screen.getByRole('button', { name: '文件差异' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: '运行对比' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: '去运行对比' })).toBeTruthy();
    expect(screen.queryByLabelText('A/B 测试任务')).toBeNull();
    expect(screen.getByText('1 个文件有变化')).toBeTruthy();
    expect(screen.getAllByLabelText('新增 1 行，删除 0 行')).toHaveLength(2);

    const files = screen.getByRole('navigation', { name: 'A/B 差异文件列表' });
    expect(within(files).getByRole('button', { name: '查看差异 SKILL.md（修改）' }).getAttribute('aria-pressed')).toBe('true');
    expect(within(files).getByRole('button', { name: '查看差异 references/source-card-template.md（相同）' }).getAttribute('aria-pressed')).toBe('false');
    const changedTable = screen.getByRole('table', { name: 'SKILL.md 文件差异' });
    expect(within(changedTable).getByRole('columnheader', { name: 'A 行' })).toBeTruthy();
    expect(within(changedTable).getByRole('columnheader', { name: 'B 行' })).toBeTruthy();
    expect(within(changedTable).getByText('4. 链接要保留原始标题。').closest('tr')?.className).toContain('cs-skillDiffRow--add');
    expect(changedTable.querySelector('.cs-skillDiffRow--del')).toBeNull();

    fireEvent.click(within(files).getByRole('button', { name: '查看差异 references/source-card-template.md（相同）' }));
    expect(within(files).getByRole('button', { name: '查看差异 references/source-card-template.md（相同）' }).getAttribute('aria-pressed')).toBe('true');
    const unchangedTable = screen.getByRole('table', { name: 'references/source-card-template.md 文件差异' });
    expect(unchangedTable.querySelector('.cs-skillDiffRow--add')).toBeNull();
    expect(screen.getByText('相同', { selector: '.cs-skillDiffBadge' })).toBeTruthy();

    // A and B equal: the diff is empty and the run action stays blocked.
    fireEvent.change(screen.getByLabelText('A 版本'), { target: { value: 'draft' } });
    expect(screen.getByText('文件内容完全相同')).toBeTruthy();
    expect(screen.getByText('A、B 不能相同。')).toBeTruthy();
    expect(screen.getByRole('table', { name: 'SKILL.md 文件差异' })).toBeTruthy();

    // Flipping A/B direction removes the extra line from A's side instead of adding it to B.
    fireEvent.change(screen.getByLabelText('B 版本'), { target: { value: '1' } });
    expect(screen.getByText('1 个文件有变化')).toBeTruthy();
    expect(screen.getAllByLabelText('新增 0 行，删除 1 行')).toHaveLength(2);
    const reversedTable = screen.getByRole('table', { name: 'SKILL.md 文件差异' });
    expect(within(reversedTable).getByText('4. 链接要保留原始标题。').closest('tr')?.className).toContain('cs-skillDiffRow--del');
    expect(screen.queryByText('A、B 不能相同。')).toBeNull();
    expect(screen.getByRole('button', { name: '查看差异 SKILL.md（修改）' }).getAttribute('aria-pressed')).toBe('true');

    // The task input is only on the run tab, but its local state survives tab switches.
    fireEvent.click(screen.getByRole('button', { name: '去运行对比' }));
    expect(screen.getByLabelText('A/B 测试任务')).toBeTruthy();
    expect(screen.queryByRole('table', { name: /文件差异/ })).toBeNull();
    fireEvent.change(screen.getByLabelText('A/B 测试任务'), { target: { value: '验证差异后运行' } });
    fireEvent.click(screen.getByRole('button', { name: '文件差异' }));
    expect(screen.queryByLabelText('A/B 测试任务')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '去运行对比' }));
    expect((screen.getByLabelText('A/B 测试任务') as HTMLTextAreaElement).value).toBe('验证差异后运行');
    expect(screen.getByRole('button', { name: '开始对比' })).toBeTruthy();
    expect(runAction).not.toHaveBeenCalled();
  });

  it('handles empty file snapshots and empty file content in the diff view', () => {
    const empty = librarySnapshot();
    const emptySkill = empty.skills[0];
    emptySkill.draftFiles = [];
    emptySkill.versions = [
      { ...emptySkill.versions[0], version: 1, files: [] },
      { ...emptySkill.versions[0], version: 2, files: [] },
    ];
    emptySkill.stableVersion = 2;
    emptySkill.stableHistory = [1, 2];
    setup(empty);
    fireEvent.click(screen.getByRole('button', { name: /A\/B 调试/ }));
    expect(screen.getByText('没有可比较的文件')).toBeTruthy();
    expect(screen.getByText('两个版本都没有可展示的文件。')).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'A/B 差异文件列表' })).toBeNull();

    cleanup();
    const blank = librarySnapshot();
    const blankSkill = blank.skills[0];
    blankSkill.draftFiles = [{ path: 'SKILL.md', content: '' }];
    blankSkill.versions = [
      { ...blankSkill.versions[0], version: 1, files: [{ path: 'SKILL.md', content: '' }] },
      { ...blankSkill.versions[0], version: 2, files: [{ path: 'SKILL.md', content: '' }] },
    ];
    blankSkill.stableVersion = 2;
    blankSkill.stableHistory = [1, 2];
    setup(blank);
    fireEvent.click(screen.getByRole('button', { name: /A\/B 调试/ }));
    expect(screen.getByText('文件内容完全相同')).toBeTruthy();
    expect(screen.getByRole('button', { name: '查看差异 SKILL.md（相同）' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('这个文件没有可展示的文本行。')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('opens the Skill upload modal from the library header with ZIP and folder choices', () => {
    setup(librarySnapshot());
    fireEvent.click(screen.getByRole('button', { name: '上传 Skill' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('ZIP 或文件夹，根目录包含 SKILL.md；校验通过后直接可用。')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: /选择 ZIP/ })).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: /选择文件夹/ })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('uploads a ZIP, reports inline failures for rejected server results, and shows local ZIP errors', async () => {
    const snapshot = librarySnapshot();
    const skillText = '---\nname: method-zip\ndescription: 从压缩包上传方法。\n---\n\n# 方法\n\n- 一步。\n';
    const runAction = vi.fn().mockResolvedValueOnce({ snapshot, result: { skillId: 'skill-uploaded' } });
    const onClose = vi.fn();
    const onUploaded = vi.fn();
    render(<C.SkillUploadModal onClose={onClose} runAction={runAction} onUploaded={onUploaded} />);
    fireEvent.change(screen.getByLabelText('选择 Skill 文件夹'), { target: { files: [] } });
    expect(runAction).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /选择 ZIP/ }));
    fireEvent.click(screen.getByRole('button', { name: /选择文件夹/ }));
    const zip = new File([zipSync({ 'method-zip/SKILL.md': strToU8(skillText) }) as any], 'method.zip', { type: 'application/zip' });
    fireEvent.change(screen.getByLabelText('选择 Skill ZIP 文件'), { target: { files: [zip] } });
    await waitFor(() => expect(onUploaded).toHaveBeenCalledWith('skill-uploaded'));
    expect(runAction).toHaveBeenCalledWith('skill.upload', {
      files: [{ path: 'method-zip/SKILL.md', content: skillText }],
    }, 'Skill 已上传，校验通过并已可直接使用。');
    expect(onClose).toHaveBeenCalledTimes(1);

    cleanup();
    const rejected = vi.fn().mockResolvedValueOnce(null);
    const rejectedClose = vi.fn();
    const rejectedUpload = vi.fn();
    render(<C.SkillUploadModal onClose={rejectedClose} runAction={rejected} onUploaded={rejectedUpload} />);
    const folderFile = new File([skillText], 'SKILL.md', { type: 'text/markdown' });
    Object.defineProperty(folderFile, 'webkitRelativePath', { value: 'method-folder/SKILL.md' });
    fireEvent.change(screen.getByLabelText('选择 Skill 文件夹'), { target: { files: [folderFile] } });
    await waitFor(() => expect(rejected).toHaveBeenCalledWith('skill.upload', {
      files: [{ path: 'method-folder/SKILL.md', content: skillText }],
    }, 'Skill 已上传，校验通过并已可直接使用。'));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('未通过校验'));
    expect(rejectedClose).not.toHaveBeenCalled();
    expect(rejectedUpload).not.toHaveBeenCalled();
    await waitFor(() => expect((screen.getByRole('button', { name: /选择 ZIP/ }) as HTMLButtonElement).disabled).toBe(false));

    cleanup();
    const local = vi.fn();
    render(<C.SkillUploadModal onClose={vi.fn()} runAction={local} onUploaded={vi.fn()} />);
    const badZip = new File([new Uint8Array([1, 2, 3, 4])], 'bad.zip', { type: 'application/zip' });
    fireEvent.change(screen.getByLabelText('选择 Skill ZIP 文件'), { target: { files: [badZip] } });
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('无法读取这个 ZIP'));
    expect(local).not.toHaveBeenCalled();
  });

  it('opens, cancels and completes uploads from both the empty and populated library states', async () => {
    const empty = librarySnapshot();
    empty.skills = [];
    const emptyView = setup(empty);
    fireEvent.click(screen.getByRole('button', { name: '上传 Skill' }));
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '上传 Skill' }));
    emptyView.runAction.mockResolvedValueOnce({ snapshot: empty, result: { skillId: 'skill-from-empty' } });
    const file = new File(['---\nname: from-empty\ndescription: 空库上传。\n---\n\n# 方法\n'], 'SKILL.md', { type: 'text/markdown' });
    Object.defineProperty(file, 'webkitRelativePath', { value: 'from-empty/SKILL.md' });
    fireEvent.change(screen.getByLabelText('选择 Skill 文件夹'), { target: { files: [file] } });
    await waitFor(() => expect(emptyView.runAction).toHaveBeenCalledWith('skill.upload', expect.objectContaining({ files: expect.any(Array) }), 'Skill 已上传，校验通过并已可直接使用。'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    cleanup();
    const populated = setup(librarySnapshot());
    populated.runAction.mockResolvedValueOnce({ snapshot: populated.snapshot, result: { skillId: populated.snapshot.skills[0].id } });
    fireEvent.click(screen.getByRole('button', { name: '上传 Skill' }));
    fireEvent.click(screen.getAllByRole('button', { name: /选择文件夹/ })[0]);
    const populatedFile = new File(['---\nname: populated\ndescription: 已有库上传。\n---\n\n# 方法\n'], 'SKILL.md', { type: 'text/markdown' });
    Object.defineProperty(populatedFile, 'webkitRelativePath', { value: 'populated/SKILL.md' });
    fireEvent.change(screen.getByLabelText('选择 Skill 文件夹'), { target: { files: [populatedFile] } });
    await waitFor(() => expect(populated.runAction).toHaveBeenCalledWith('skill.upload', expect.anything(), 'Skill 已上传，校验通过并已可直接使用。'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
