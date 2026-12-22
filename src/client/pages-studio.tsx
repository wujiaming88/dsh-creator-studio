import type {
  ChannelPack,
  ExecutionCatalog,
  ExecutionEnvironment,
  RoleProfile,
  Skill,
  SkillFile,
} from '../shared/types';
import { DSH_ENVIRONMENT_ID } from '../shared/constants';
import { isSkillDraftChanged, stableFilesOf } from './core';
import { diffSkillFiles } from './skill-diff';
import { skillFilesFromFolder, skillFilesFromZip } from './skill-upload';

export function createStudioPages(React: any, core: any) {
  const { useState, useEffect, useRef, useMemo } = React;
  const {
    Icon, Badge, RoleAvatar, Switch, PageHeading, Modal,
    Button, IconButton, Card, Field, FieldGroup, FormGrid, TextInput, TextArea, Select, FileInput, SegmentedControl,
    InlineError, InlineLoading, EmptyState, ConfirmDialog,
  } = core;

  const SKILL_DIFF_STATUS: Record<string, { label: string; sign: string }> = {
    added: { label: '新增', sign: '+' },
    removed: { label: '删除', sign: '−' },
    modified: { label: '修改', sign: '~' },
    unchanged: { label: '相同', sign: '=' },
  };

  function skillFileGroups(files: any[]): Array<{ name: string; files: any[] }> {
    const groups = new Map<string, any[]>();
    for (const file of files) {
      const slash = file.path.indexOf('/');
      const group = slash < 0 ? '根目录' : `${file.path.slice(0, slash)}/`;
      groups.set(group, [...(groups.get(group) ?? []), file]);
    }
    return [...groups.entries()].map(([name, grouped]) => ({ name, files: grouped }));
  }

  function executionEnvironments(snapshot: any): ExecutionEnvironment[] {
    const catalog = snapshot?.executionCatalog as ExecutionCatalog | undefined;
    return catalog?.environments?.length ? catalog.environments : [{
      id: DSH_ENVIRONMENT_ID,
      name: 'DSH',
      kind: 'dsh',
      available: false,
      agents: [],
      defaultAgentId: null,
      message: '未连接 DSH Agent 目录。',
    }];
  }

  function RolesPage({ snapshot, runAction, busy = false }: any) {
    const [editing, setEditing] = useState(undefined);
    const roles = snapshot.roles as RoleProfile[];

    return (
      <div className="cs-page cs-rolesPage">
        <PageHeading
          title="Bot"
          description="为不同领域设定协作方式、模型与 Skill。"
          actions={(
            <Button variant="primary" icon="plus" iconSize={16} onClick={() => setEditing(null)} disabled={busy}>新建 Bot</Button>
          )}
        />
        {roles.length ? (
          <div className="cs-roleGrid">
            {roles.map(role => (
              <Card className="cs-roleCard" key={role.id}>
                <div className="cs-roleHead">
                  <RoleAvatar role={role} size="role" />
                  <div className="cs-roleTitle">
                    <div className="cs-roleName">{role.name}</div>
                    <div className="cs-roleBrief" title={role.description || role.instructions}>
                      {role.description || role.instructions.split('\n')[0] || '还没有简介'}
                    </div>
                    <div
                      className="cs-roleModel"
                      title={role.model ? `${role.model.label} · ${role.model.provider}${role.model.reasoningLabel ? ` · ${role.model.reasoningLabel}` : ''}` : '在 DSH 中使用默认模型与默认推理等级'}
                    >
                      {role.model
                        ? `${role.model.label} · ${role.model.provider}${role.model.reasoningLabel ? ` · ${role.model.reasoningLabel}` : ''}`
                        : '跟随 DSH 默认模型'}
                    </div>
                  </div>
                  <IconButton
                    icon="edit"
                    iconSize={15}
                    label={`编辑 ${role.name}`}
                    title="编辑"
                    className="cs-roleEdit"
                    onClick={() => setEditing(role)}
                    disabled={busy}
                  />
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <EmptyState icon="role" title="还没有 Bot" />
        )}

        {editing !== undefined ? (
          <RoleEditorModal
            key={editing?.id ?? 'new-role'}
            role={editing}
            skills={snapshot.skills}
            executionCatalog={snapshot.executionCatalog}
            canDelete={roles.length > 1}
            onClose={() => setEditing(undefined)}
            runAction={runAction}
          />
        ) : null}
      </div>
    );
  }

  function RoleEditorModal({ role, skills, executionCatalog, canDelete, onClose, runAction }: any) {
    const [name, setName] = useState(role?.name ?? '');
    const [description, setDescription] = useState(role?.description ?? '');
    const [instructions, setInstructions] = useState(role?.instructions ?? '');
    const [selectedSkills, setSelectedSkills] = useState((role?.skillIds ?? []) as string[]);
    const [agentId, setAgentId] = useState(role?.execution?.agentId ?? '');
    const initialModel = role?.model ?? null;
    const [provider, setProvider] = useState(initialModel?.provider ?? '');
    const [model, setModel] = useState(initialModel?.model ?? '');
    const [reasoningEffort, setReasoningEffort] = useState(initialModel?.reasoningEffort ?? '');
    const [reasoningLabel, setReasoningLabel] = useState(initialModel?.reasoningLabel ?? '');
    const [catalog, setCatalog] = useState(null as any);
    const [catalogLoading, setCatalogLoading] = useState(true);
    const [working, setWorking] = useState(false);
    const environmentId = role?.execution?.environmentId ?? DSH_ENVIRONMENT_ID;
    const environments = executionEnvironments({ executionCatalog });
    const environment = environments.find(item => item.id === environmentId) ?? environments[0];
    const agents = environment?.agents ?? [];
    const defaultAgent = agents.find(item => item.id === environment?.defaultAgentId);
    const currentAgent = agents.find(item => item.id === agentId) ?? (agentId ? undefined : defaultAgent);
    const currentAgentDescription = currentAgent?.description ?? '';

    useEffect(() => {
      let alive = true;
      (async () => {
        try {
          const response = runAction ? await runAction('model.catalog') : null;
          if (!alive) return;
          const raw = response?.result;
          setCatalog(raw && typeof raw.available === 'boolean' && Array.isArray(raw.providers)
            ? raw
            : { available: false, providers: [], default: null, failures: Array.isArray(raw?.failures) ? raw.failures : [] });
        } catch {
          if (alive) setCatalog({ available: false, providers: [], default: null, failures: [] });
        } finally {
          if (alive) setCatalogLoading(false);
        }
      })();
      return () => { alive = false; };
    }, []);

    const groups = catalog?.providers ?? [];
    const activeGroup = provider ? groups.find((group: any) => group.id === provider) : undefined;
    const models = !provider ? [] : (activeGroup?.models?.length
      ? activeGroup.models
      : (initialModel?.provider === provider ? [{ id: initialModel.model, name: initialModel.label }] : []));
    const modelOptions = [...models];
    if (provider && model && !modelOptions.some((item: any) => item.id === model)) {
      modelOptions.push({
        id: model,
        name: initialModel?.provider === provider && initialModel?.model === model ? initialModel.label : model,
      });
    }
    const activeModel = models.find((item: any) => item.id === model);
    const efforts = activeModel?.reasoning?.efforts ?? [];
    const defaultEffort = activeModel?.reasoning?.defaultEffort;
    const defaultEffortName = efforts.find((item: any) => item.id === defaultEffort)?.name;
    const selectedModelName = activeModel?.name
      ?? (initialModel?.provider === provider && initialModel?.model === model ? initialModel.label : model);
    const selectedEffortName = efforts.find((item: any) => item.id === reasoningEffort)?.name
      ?? reasoningLabel ?? reasoningEffort;
    const noCatalog = !catalogLoading && (!catalog?.available || !groups.length);

    function changeProvider(next: string) {
      setProvider(next);
      setReasoningEffort('');
      setReasoningLabel('');
      if (!next) {
        setModel('');
        return;
      }
      const group = groups.find((item: any) => item.id === next);
      const preferred = group?.models?.find((item: any) => next === catalog?.default?.provider && item.id === catalog?.default?.model)
        ?? group?.models?.[0];
      if (preferred) setModel(preferred.id);
      else if (initialModel?.provider === next) setModel(initialModel.model);
      else setModel('');
    }

    function changeModel(next: string) {
      setModel(next);
      setReasoningEffort('');
      setReasoningLabel('');
    }

    function toggleSkill(id: string) {
      setSelectedSkills(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
    }

    async function submit() {
      if (working || !name.trim() || !instructions.trim() || (provider && !model)) return;
      setWorking(true);
      const selectedModel = provider && model ? {
        provider,
        model,
        label: selectedModelName || model,
        ...(reasoningEffort ? { reasoningEffort, reasoningLabel: selectedEffortName || reasoningEffort } : {}),
      } : null;
      const payload: Record<string, unknown> = {
        name,
        description,
        instructions,
        skillIds: selectedSkills,
        execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: agentId || null },
        model: selectedModel,
      };
      if (role) payload.roleId = role.id;
      const response = await runAction('role.save', payload, role ? 'Bot 设定已更新。' : 'Bot 已创建。');
      if (response) onClose();
      else setWorking(false);
    }

    async function remove() {
      setWorking(true);
      try {
        const response = await runAction('role.delete', { roleId: role.id }, 'Bot 已删除。');
        if (response) onClose();
        else setWorking(false);
      } catch {
        setWorking(false);
      }
    }

    return (
      <Modal
        title={role ? `编辑 Bot · ${role.name}` : '新建 Bot'}
        onClose={onClose}
        busy={working}
        onSubmit={submit}
        wide
        footer={(
          <>
            {role ? (
              <Button
                variant="danger"
                icon="trash"
                iconSize={14}
                style={{ marginRight: 'auto' }}
                onClick={remove}
                disabled={working || !canDelete}
                title={!canDelete ? '至少保留一个 Bot' : '删除这个 Bot'}
              >
                删除 Bot
              </Button>
            ) : null}
            <Button onClick={onClose} disabled={working}>取消</Button>
            <Button
              type="submit"
              variant="primary"
              icon="check"
              loading={working}
              loadingLabel="正在保存…"
              disabled={working || !name.trim() || !instructions.trim() || (Boolean(provider) && !model)}
            >
              保存
            </Button>
          </>
        )}
      >
        <div className="cs-roleForm">
          <FormGrid>
            <Field label="名称">
              <TextInput value={name} disabled={working} onChange={(event: any) => setName(event.target.value)} placeholder="例如：大模型研究" aria-label="Bot 名称" />
            </Field>
            <Field label="简介">
              <TextInput value={description} disabled={working} onChange={(event: any) => setDescription(event.target.value)} placeholder="一句话简介" aria-label="领域简介" />
            </Field>
          </FormGrid>
          <Field label="设定">
            <TextArea
              className="cs-roleInstructions"
              value={instructions}
              disabled={working}
              onChange={(event: any) => setInstructions(event.target.value)}
              placeholder="这个 Bot 的专长、判断方式与边界"
              aria-label="领域设定"
            />
          </Field>
          <FormGrid className="cs-roleFormGrid">
            <Field label="Agent">
              <Select value={agentId} disabled={working} aria-label="Bot Agent" onChange={(event: any) => setAgentId(event.target.value)}>
                <option value="">{defaultAgent ? `默认 Agent · ${defaultAgent.name}` : '默认 Agent'}</option>
                {agents.map(item => (
                  <option key={item.id} value={item.id} disabled={Boolean(item.broken)}>
                    {item.name}{item.broken ? ' · 不可用' : ''}
                  </option>
                ))}
                {agentId && !agents.some(item => item.id === agentId) ? <option value={agentId}>{agentId}（当前配置）</option> : null}
              </Select>
            </Field>
            <Field label="模型服务">
              <Select
                value={provider}
                aria-label="Bot 模型服务"
                onChange={(event: any) => changeProvider(event.target.value)}
                disabled={working}
              >
                <option value="">跟随 DSH 默认模型</option>
                {groups.map((group: any) => <option key={group.id} value={group.id}>{group.name}</option>)}
                {provider && !groups.some((group: any) => group.id === provider)
                  ? <option value={provider}>{provider}（当前配置）</option>
                  : null}
              </Select>
            </Field>
          </FormGrid>
          {currentAgentDescription || !environment?.available || environment?.message ? (
            <div className="cs-roleAgentHint" aria-live="polite">
              {!environment?.available || environment?.message ? (
                <div className="cs-flowScope">{environment?.message ?? '当前 DSH Agent 目录不可用。'}</div>
              ) : null}
              {currentAgentDescription ? <div className="cs-flowScope">{currentAgentDescription}</div> : null}
            </div>
          ) : null}
          <FormGrid className="cs-roleFormGrid">
            <Field label="模型">
              <Select
                value={model}
                aria-label="Bot 模型"
                onChange={(event: any) => changeModel(event.target.value)}
                disabled={working || !provider}
              >
                {!provider ? <option value="">跟随 DSH 默认</option> : null}
                {provider && !modelOptions.length ? <option value="">没有可用模型</option> : null}
                {modelOptions.map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </Select>
            </Field>
            <Field label="推理等级">
              <Select
                value={reasoningEffort}
                aria-label="Bot 推理等级"
                onChange={(event: any) => {
                  const next = event.target.value;
                  setReasoningEffort(next);
                  setReasoningLabel(efforts.find((item: any) => item.id === next)?.name ?? next);
                }}
                disabled={working || !provider || !model || (!efforts.length && !reasoningEffort)}
              >
                <option value="">{defaultEffortName ? `模型默认 · ${defaultEffortName}` : '模型默认'}</option>
                {efforts.map((item: any) => (
                  <option key={item.id} value={item.id}>{item.name}{item.id === defaultEffort ? '（默认）' : ''}</option>
                ))}
                {reasoningEffort && !efforts.some((item: any) => item.id === reasoningEffort)
                  ? <option value={reasoningEffort}>{reasoningLabel || reasoningEffort}（当前配置）</option>
                  : null}
              </Select>
            </Field>
          </FormGrid>
          <div className="cs-roleFormNotes">
            {catalogLoading ? <InlineLoading label="读取模型目录…" /> : null}
            {noCatalog ? (
              <div className="cs-flowScope">
                {catalog?.available ? 'DSH 当前没有可用模型。' : '无法读取 DSH 模型目录。'}
                {catalog?.failures?.[0] ? ` ${catalog.failures[0].name}：${catalog.failures[0].message}` : ''}
                可保存当前配置或跟随 DSH 默认模型。
              </div>
            ) : null}
            {!catalogLoading && provider && model && !efforts.length ? (
              <div className="cs-flowScope">当前模型未提供可选推理等级，使用模型默认等级。</div>
            ) : null}
            <div className="cs-flowScope">
              {provider
                ? '这个 Bot 生成任务书和执行会话时都使用这里的模型与推理等级；修改从下次会话生效。'
                : '这个 Bot 的任务书和执行会话跟随 DSH 默认模型与默认推理等级；可在上面选择自己的模型与推理等级。'}
            </div>
          </div>
          <FieldGroup
            label={(
              <span className="cs-roleSkillLabel">
                <span>Skill</span>
                <span className="cs-roleSkillCount">已选 {selectedSkills.length} / {skills.length}</span>
              </span>
            )}
          >
            {skills.length ? (
              <div className="cs-skillPicker">
                {skills.map((skill: Skill) => {
                  const active = selectedSkills.includes(skill.id);
                  const draftChanged = isSkillDraftChanged(skill);
                  return (
                    <label
                      key={skill.id}
                      className={`cs-skillPick${active ? ' cs-skillPick--active' : ''}`}
                      style={{ '--cs-tone': skill.color } as any}
                    >
                      <input type="checkbox" checked={active} disabled={working} onChange={() => toggleSkill(skill.id)} />
                      <span className="cs-skillPickBody">
                        <span className="cs-skillPickHead">
                          <span className="cs-skillPickName">{skill.name}</span>
                          <span className="cs-skillPickVersion">v{skill.stableVersion} stable</span>
                          {draftChanged ? <span className="cs-skillPickDraft">草稿待发布</span> : null}
                        </span>
                        <span className="cs-skillPickDesc">{skill.description}</span>
                        <span className="cs-skillPickMeta">{skill.category} · {stableFilesOf(skill).length} 个文件</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <div className="cs-flowScope">还没有 Skill</div>
            )}
          </FieldGroup>
        </div>
      </Modal>
    );
  }

  function SkillUploadModal({ onClose, runAction, onUploaded }: any) {
    const zipRef = useRef(null);
    const folderRef = useRef(null);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');

    async function importFiles(selected: File[], kind: 'zip' | 'folder') {
      if (working || !selected.length) return;
      setError('');
      setWorking(true);
      try {
        const files = kind === 'zip' ? await skillFilesFromZip(selected[0]) : await skillFilesFromFolder(selected);
        const response = await runAction('skill.upload', { files }, 'Skill 已上传，校验通过并已可直接使用。');
        if (!response) {
          setError('未通过校验，或操作未完成；请根据上方提示修正后重试。');
          return;
        }
        const skillId = response?.result?.skillId;
        onUploaded(typeof skillId === 'string' ? skillId : undefined);
        onClose();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : '读取 Skill 失败，请重试。');
      } finally {
        setWorking(false);
      }
    }

    return (
      <Modal
        title="上传 Skill"
        onClose={onClose}
        busy={working}
        footer={(
          <Button onClick={onClose} disabled={working}>取消</Button>
        )}
      >
        <p className="cs-uploadHint">ZIP 或文件夹，根目录包含 SKILL.md；校验通过后直接可用。</p>
        {error ? <InlineError>{error}</InlineError> : null}
        <div className="cs-uploadChoices">
          <button
            type="button"
            className="cs-uploadChoice"
            onClick={() => (zipRef.current as any)?.click()}
            disabled={working}
          >
            <span className="cs-uploadChoiceIcon"><Icon name="upload" size={18} /></span>
            <span className="cs-uploadChoiceText">
              <span className="cs-uploadChoiceTitle">选择 ZIP</span>
              <span className="cs-uploadChoiceMeta">.zip</span>
            </span>
          </button>
          <button
            type="button"
            className="cs-uploadChoice"
            onClick={() => (folderRef.current as any)?.click()}
            disabled={working}
          >
            <span className="cs-uploadChoiceIcon"><Icon name="folder" size={18} /></span>
            <span className="cs-uploadChoiceText">
              <span className="cs-uploadChoiceTitle">选择文件夹</span>
              <span className="cs-uploadChoiceMeta">含 SKILL.md 的目录</span>
            </span>
          </button>
        </div>
        {working ? (
          <InlineLoading label="正在校验…" />
        ) : null}
        <FileInput
          inputRef={zipRef}
          type="file"
          accept=".zip,application/zip"
          label="选择 Skill ZIP 文件"
          disabled={working}
          onChange={(event: any) => {
            const files = Array.from(event.target.files ?? []) as File[];
            event.target.value = '';
            void importFiles(files, 'zip');
          }}
        />
        <FileInput
          inputRef={folderRef}
          type="file"
          multiple
          label="选择 Skill 文件夹"
          disabled={working}
          onChange={(event: any) => {
            const files = Array.from(event.target.files ?? []) as File[];
            event.target.value = '';
            void importFiles(files, 'folder');
          }}
          {...({ webkitdirectory: '', directory: '' } as any)}
        />
      </Modal>
    );
  }

  function SkillsPage({ snapshot, runAction, onOpenSession, busy = false }: any) {
    const skills = snapshot.skills as Skill[];
    const roles = snapshot.roles as RoleProfile[];
    const [selectedId, setSelectedId] = useState(skills[0]?.id ?? null);
    const [compareTarget, setCompareTarget] = useState(null as Skill | null);
    const [deleteTarget, setDeleteTarget] = useState(null as Skill | null);
    const [authoring, setAuthoring] = useState(false);
    const [uploadOpen, setUploadOpen] = useState(false);
    const [previewPath, setPreviewPath] = useState('SKILL.md');
    const [skillQuery, setSkillQuery] = useState('');
    const [skillCategory, setSkillCategory] = useState('all');
    const skillCategories = [...new Set(skills.map(skill => skill.category).filter(Boolean))];
    const normalizedSkillQuery = skillQuery.trim().toLowerCase();
    const visibleSkills = skills.filter(skill => {
      if (skillCategory !== 'all' && skill.category !== skillCategory) return false;
      if (!normalizedSkillQuery) return true;
      return [skill.name, skill.description, skill.category, skill.slug]
        .some(value => String(value ?? '').toLowerCase().includes(normalizedSkillQuery));
    });
    const selected = visibleSkills.find(skill => skill.id === selectedId) ?? visibleSkills[0] ?? null;

    useEffect(() => {
      if (skillCategory !== 'all' && !skills.some(skill => skill.category === skillCategory)) setSkillCategory('all');
    }, [skills, skillCategory]);

    async function startAuthoring(skill?: Skill) {
      if (authoring || busy) return;
      setAuthoring(true);
      try {
        const response = await runAction('skill.authoring.start', skill ? { skillId: skill.id } : {});
        const sessionId = response?.result?.sessionId;
        if (typeof sessionId === 'string') await onOpenSession(sessionId);
      } finally {
        setAuthoring(false);
      }
    }

    async function publish(skill: Skill) {
      if (busy) return;
      const response = await runAction('skill.publish', { skillId: skill.id, note: '从雕龙阁发布' }, '已发布为新的 stable 版本。');
      if (response) setCompareTarget(null);
    }

    async function rollback(skill: Skill) {
      if (busy) return;
      await runAction('skill.rollback', { skillId: skill.id }, '已回滚到上一稳定版本。');
    }

    async function remove(skill: Skill) {
      if (busy) return;
      const response = await runAction('skill.delete', { skillId: skill.id }, 'Skill 已删除。');
      if (response) {
        setDeleteTarget(null);
        setSelectedId(null);
      }
    }

    function clearSkillFilters() {
      setSkillQuery('');
      setSkillCategory('all');
    }

    const pageActions = (
      <>
        <Button
          icon="upload"
          iconSize={15}
          onClick={() => setUploadOpen(true)}
          disabled={!runAction || busy}
          title="上传 ZIP 或 Skill 文件夹，校验通过后直接可用"
        >
          上传 Skill
        </Button>
        <Button
          variant="primary"
          icon="plus"
          iconSize={16}
          onClick={() => { void startAuthoring(); }}
          loading={authoring}
          loadingLabel="正在启动会话…"
          disabled={authoring || busy}
          aria-busy={busy || authoring || undefined}
          title="通过和 Agent 对话创建一个新 Skill"
        >
          新建 Skill
        </Button>
      </>
    );

    if (!skills.length) {
      return (
        <div className="cs-page cs-skillPage">
          <PageHeading title="Skill" description="只读查看可复用的方法文件夹；Agent 创作与 A/B 使用 DSH 默认模型。" actions={pageActions} />
          <EmptyState icon="skill" title="还没有 Skill" />
          {uploadOpen ? (
            <SkillUploadModal
              onClose={() => setUploadOpen(false)}
              runAction={runAction}
              onUploaded={(skillId?: string) => { if (skillId) { setSelectedId(skillId); setPreviewPath('SKILL.md'); } }}
            />
          ) : null}
        </div>
      );
    }

    const draftChanged = selected ? isSkillDraftChanged(selected) : false;
    const bound = selected ? roles.find(role => role.skillIds.includes(selected.id)) : undefined;
    const canCompare = selected ? selected.versions.length > 1 || draftChanged : false;
    const draftFiles = selected?.draftFiles ?? [];
    const activePath = draftFiles.some(file => file.path === previewPath) ? previewPath : 'SKILL.md';
    const activeFile = draftFiles.find(file => file.path === activePath);

    return (
      <div className="cs-page cs-skillPage">
        <PageHeading title="Skill" description="只读查看可复用的方法文件夹；Agent 创作与 A/B 使用 DSH 默认模型。" actions={pageActions} />

        <div className="cs-skillLayout">
          <aside className="cs-skillSidebar" aria-label="Skill 库">
            <div className="cs-skillLibraryHead">
              <span className="cs-skillLibraryTitle">Skill 库</span>
              <span className="cs-skillLibraryCount" aria-live="polite">{visibleSkills.length} / {skills.length}</span>
            </div>
            <div className="cs-skillSearchBox">
              <span className="cs-skillSearchIcon" aria-hidden="true"><Icon name="search" size={14} /></span>
              <TextInput
                type="search"
                className="cs-skillSearchInput"
                value={skillQuery}
                onChange={(event: any) => setSkillQuery(event.target.value)}
                placeholder="搜索名称、说明或分类"
                aria-label="搜索 Skill"
              />
              {skillQuery ? (
                <IconButton
                  icon="close"
                  label="清空 Skill 搜索"
                  title="清空搜索"
                  className="cs-skillSearchClear"
                  onClick={() => setSkillQuery('')}
                />
              ) : null}
            </div>
            <Select
              className="cs-skillCategoryFilter"
              value={skillCategory}
              aria-label="按分类筛选 Skill"
              onChange={(event: any) => setSkillCategory(event.target.value)}
              disabled={!skillCategories.length}
            >
              <option value="all">全部分类</option>
              {skillCategories.map(category => <option key={category} value={category}>{category}</option>)}
            </Select>
            <div className="cs-skillList" aria-label="Skill 列表">
              {visibleSkills.length ? visibleSkills.map(skill => (
                <button
                  type="button"
                  key={skill.id}
                  className={`cs-skillItem${selected?.id === skill.id ? ' cs-skillItem--active' : ''}`}
                  onClick={() => { setSelectedId(skill.id); setPreviewPath('SKILL.md'); }}
                  aria-pressed={selected?.id === skill.id}
                >
                  <span className="cs-skillIcon" style={{ '--cs-tone': skill.color } as any}>
                    <Icon name={skill.icon} size={16} />
                  </span>
                  <span className="cs-skillInfo">
                    <span className="cs-skillName">
                      {skill.name}
                      {isSkillDraftChanged(skill) ? (
                        <>
                          <span className="cs-skillDirty" title="有未发布的草稿改动" />
                          <span className="cs-srOnly">有未发布的草稿改动</span>
                        </>
                      ) : null}
                    </span>
                  </span>
                </button>
              )) : (
                <div className="cs-skillListEmpty">没有匹配的 Skill</div>
              )}
            </div>
          </aside>

          {selected ? (
          <Card as="section" className="cs-card" aria-label="Skill 详情">
            <div className="cs-editorHeader">
              <div>
                <div className="cs-editorTitle">{selected.name}</div>
                <div className="cs-skillSummary">{selected.description || '还没有说明'}</div>
                <div className="cs-editorMeta">
                  <Badge tone={draftChanged ? 'neutral' : 'success'}>v{selected.stableVersion} stable</Badge>
                  {draftChanged ? <Badge tone="warning">草稿待发布</Badge> : null}
                </div>
              </div>
              <div className="cs-editorActions">
                <Button
                  variant="primary"
                  size="sm"
                  icon="sparkle"
                  iconSize={13}
                  onClick={() => { void startAuthoring(selected); }}
                  loading={authoring}
                  loadingLabel="正在启动会话…"
                  disabled={authoring || busy}
                  title="打开一条 DSH 会话，和 Agent 一起迭代这个 Skill"
                >
                  和 Agent 迭代
                </Button>
                <Button
                  size="sm"
                  icon="play"
                  iconSize={13}
                  onClick={() => setCompareTarget(selected)}
                  disabled={!canCompare || busy}
                  aria-label="A/B 调试"
                  title={!canCompare ? '先让 Agent 迭代出草稿，或发布第二个版本' : '用真实 DSH Agent Session 做 A/B 调试'}
                >
                  A/B
                </Button>
                {draftChanged ? (
                  <Button
                    size="sm"
                    icon="shield"
                    iconSize={13}
                    onClick={() => { void publish(selected); }}
                    loading={busy}
                    aria-label="发布 stable"
                    title="将当前草稿发布为新的 stable 版本"
                  >
                    发布
                  </Button>
                ) : null}
                {selected.stableHistory.length > 1 ? (
                  <Button
                    size="sm"
                    icon="refresh"
                    iconSize={13}
                    onClick={() => { void rollback(selected); }}
                    loading={busy}
                    aria-label="回滚上一版"
                    title="回滚到上一稳定版本"
                  >
                    回滚
                  </Button>
                ) : null}
                <IconButton
                  icon="trash"
                  label="删除 Skill"
                  tone="danger"
                  onClick={() => setDeleteTarget(selected)}
                  disabled={Boolean(bound) || busy}
                  title={bound ? `仍被 Bot「${bound.name}」使用，先在 Bot 页解绑` : '删除这个 Skill'}
                />
              </div>
            </div>

            <div className="cs-skillContentHead">
              <span className="cs-sectionLabel">{draftChanged ? '草稿' : '文件'}</span>
            </div>
            <div className="cs-skillFolder">
              <nav className="cs-skillTree" aria-label="Skill 文件">
                <div className="cs-skillRoot">
                  <Icon name="folder" size={15} />
                  <span className="cs-skillRootName">{selected.slug}/</span>
                  <span className="cs-skillRootCount">{draftFiles.length} 个文件</span>
                </div>
                {skillFileGroups(draftFiles).map(group => (
                  <div className="cs-skillGroup" key={group.name}>
                    <div className="cs-skillGroupName">
                      <Icon name={group.name === '根目录' ? 'file' : 'folder'} size={13} />
                      <span>{group.name === '根目录' ? '根目录' : group.name}</span>
                    </div>
                    {group.files.map((file: any) => (
                      <button
                        type="button"
                        key={file.path}
                        className={`cs-skillFileButton${file.path === activePath ? ' cs-skillFileButton--active' : ''}`}
                        aria-label={`查看文件 ${file.path}`}
                        aria-pressed={file.path === activePath}
                        title={file.path}
                        onClick={() => setPreviewPath(file.path)}
                      >
                        <Icon name="file" size={13} />
                        <span>{group.name === '根目录' ? file.path : file.path.slice(group.name.length)}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </nav>
              <div className="cs-skillFilePane">
                <div className="cs-skillFilePath">
                  <Icon name="file" size={13} />
                  <span>{selected.slug}/{activePath}</span>
                </div>
                <pre className="cs-skillReadonly" aria-label={`Skill 文件 ${activePath}`}>{activeFile?.content ?? '（空）'}</pre>
              </div>
            </div>

          </Card>
          ) : (
            <Card as="section" className="cs-card cs-skillEmptyPane" aria-label="Skill 详情">
              <EmptyState icon="search" title="没有匹配的 Skill" description="换个关键词，或清除搜索与分类筛选。">
                <Button size="sm" onClick={clearSkillFilters}>清除筛选</Button>
              </EmptyState>
            </Card>
          )}
        </div>

        {compareTarget ? (
          <SkillCompareModal
            key={compareTarget.id}
            skill={compareTarget}
            onClose={() => setCompareTarget(null)}
            runAction={runAction}
          />
        ) : null}
        {deleteTarget ? (
          <ConfirmDialog
            title={`删除 Skill · ${deleteTarget.name}`}
            message="删除后不能恢复。"
            onCancel={() => setDeleteTarget(null)}
            onConfirm={() => { void remove(deleteTarget); }}
            busy={busy}
          />
        ) : null}
        {uploadOpen ? (
          <SkillUploadModal
            onClose={() => setUploadOpen(false)}
            runAction={runAction}
            onUploaded={(skillId?: string) => { if (skillId) { setSelectedId(skillId); setPreviewPath('SKILL.md'); } }}
          />
        ) : null}
      </div>
    );
  }

  function SkillCompareModal({ skill, onClose, runAction }: any) {
    const versions = [...skill.versions].sort((a: any, b: any) => b.version - a.version);
    const draftDiffers = isSkillDraftChanged(skill);
    const fallbackB = draftDiffers ? 'draft' : (versions.find((version: any) => version.version !== skill.stableVersion)?.version ?? 'draft');
    const [view, setView] = useState('files');
    const [diffPath, setDiffPath] = useState(null as string | null);
    const [testInput, setTestInput] = useState('');
    const [versionA, setVersionA] = useState(String(skill.stableVersion));
    const [versionB, setVersionB] = useState(String(fallbackB));
    const [judge, setJudge] = useState(true);
    const [criteria, setCriteria] = useState('');
    const [result, setResult] = useState(null as any);
    const [working, setWorking] = useState(false);
    const sameCandidate = versionA === versionB;
    const optionLabel = (version: any) => `v${version.version}${version.version === skill.stableVersion ? ' stable' : ''}`;
    const filesFor = (value: string): SkillFile[] => {
      if (value === 'draft') return skill.draftFiles;
      return skill.versions.find((version: any) => String(version.version) === value)?.files ?? [];
    };
    const filesDiff = useMemo(
      () => diffSkillFiles(filesFor(versionA), filesFor(versionB)),
      [skill, versionA, versionB],
    );
    const changedFiles = filesDiff.addedFiles + filesDiff.removedFiles + filesDiff.modifiedFiles;
    const activeDiff = filesDiff.files.find((file: any) => file.path === diffPath)
      ?? filesDiff.files.find((file: any) => file.status !== 'unchanged')
      ?? filesDiff.files[0]
      ?? null;

    async function runCompare() {
      if (view !== 'run' || working || !testInput.trim() || sameCandidate) return;
      setWorking(true);
      const payload: Record<string, unknown> = {
        skillId: skill.id,
        input: testInput,
        a: versionA === 'draft' ? 'draft' : Number(versionA),
        b: versionB === 'draft' ? 'draft' : Number(versionB),
        judge,
      };
      if (judge && criteria.trim()) payload.criteria = criteria.trim();
      try {
        const response = await runAction('skill.compare', payload);
        if (response) setResult(response.result);
      } finally {
        setWorking(false);
      }
    }

    function tokenText(usage: any): string {
      if (!usage) return '';
      const total = usage.totalTokens ?? (Number(usage.inputTokens ?? 0) + Number(usage.outputTokens ?? 0));
      return total ? `${total} tokens` : '';
    }

    function CandidateCard({ side, candidate }: any) {
      return (
        <article className="cs-compareCard">
          <header className="cs-compareHead">
            <Badge tone={side === 'A' ? 'info' : 'warning'}>{side}</Badge>
            <strong className="cs-compareLabel">{candidate.label}</strong>
            <span className="cs-compareMeta">{tokenText(candidate.usage)}</span>
          </header>
          <div className="cs-compareOutput" aria-label={`${side} 输出`}>{candidate.output}</div>
        </article>
      );
    }

    return (
      <Modal
        title={`A/B · ${skill.name}`}
        onClose={onClose}
        busy={working}
        onSubmit={runCompare}
        wide
        footer={(
          <>
            <Button onClick={onClose} disabled={working}>关闭</Button>
            {view === 'run' ? (
              <Button
                type="submit"
                variant="primary"
                icon="play"
                iconSize={14}
                loading={working}
                loadingLabel={judge ? '正在运行 A/B 与评审…' : '正在运行 A/B…'}
                disabled={working || !testInput.trim() || sameCandidate}
              >
                {result ? '重新对比' : '开始对比'}
              </Button>
            ) : (
              <Button type="button" variant="primary" icon="play" iconSize={14} onClick={() => setView('run')}>去运行对比</Button>
            )}
          </>
        )}
      >
        <FormGrid>
          <Field label="A">
            <Select value={versionA} disabled={working} aria-label="A 版本" onChange={(event: any) => { setVersionA(event.target.value); setResult(null); setDiffPath(null); }}>
              {versions.map((version: any) => <option key={version.version} value={String(version.version)}>{optionLabel(version)}</option>)}
              <option value="draft">草稿</option>
            </Select>
          </Field>
          <Field label="B">
            <Select value={versionB} disabled={working} aria-label="B 版本" onChange={(event: any) => { setVersionB(event.target.value); setResult(null); setDiffPath(null); }}>
              {versions.map((version: any) => <option key={version.version} value={String(version.version)}>{optionLabel(version)}</option>)}
              <option value="draft">草稿</option>
            </Select>
          </Field>
        </FormGrid>
        <SegmentedControl
          ariaLabel="A/B 视图"
          value={view}
          onChange={(next: string) => setView(next)}
          items={[
            { value: 'files', label: '文件差异' },
            { value: 'run', label: '运行对比' },
          ]}
          variant="tabs"
          className="cs-abViewTabs"
        />
        {sameCandidate ? <div className="cs-compareHint">A、B 不能相同。</div> : null}
        {view === 'files' ? (
          <section className="cs-skillDiff" aria-label="Skill 文件差异">
            <div className="cs-skillDiffHead">
              <div className="cs-skillDiffTitleGroup">
                <span className="cs-skillDiffTitle">文件差异</span>
                <span className="cs-skillDiffDirection" aria-label="从 A 到 B">A → B</span>
              </div>
              <div className="cs-skillDiffSummary" aria-live="polite">
                <span>{!filesDiff.files.length ? '没有可比较的文件' : changedFiles ? `${changedFiles} 个文件有变化` : '文件内容完全相同'}</span>
                {changedFiles ? (
                  <span className="cs-diffStat" aria-label={`新增 ${filesDiff.addedLines} 行，删除 ${filesDiff.removedLines} 行`}>
                    <span className="cs-diffAdd">+{filesDiff.addedLines}</span>
                    <span className="cs-diffRemove">−{filesDiff.removedLines}</span>
                  </span>
                ) : null}
              </div>
            </div>
            {!filesDiff.files.length ? (
              <div className="cs-skillDiffEmpty">两个版本都没有可展示的文件。</div>
            ) : (
              <div className="cs-skillDiffLayout">
                <nav className="cs-skillDiffFiles" aria-label="A/B 差异文件列表">
                  {filesDiff.files.map((file: any) => {
                    const meta = SKILL_DIFF_STATUS[file.status];
                    const active = activeDiff?.path === file.path;
                    return (
                      <button
                        type="button"
                        key={file.path}
                        className={`cs-skillDiffFile${active ? ' cs-skillDiffFile--active' : ''}`}
                        aria-pressed={active}
                        aria-label={`查看差异 ${file.path}（${meta.label}）`}
                        onClick={() => setDiffPath(file.path)}
                      >
                        <span className={`cs-skillDiffGlyph cs-skillDiffGlyph--${file.status}`} aria-hidden="true">{meta.sign}</span>
                        <span className="cs-skillDiffPath">{file.path}</span>
                        <span className="cs-skillDiffState">{meta.label}</span>
                      </button>
                    );
                  })}
                </nav>
                <div className="cs-skillDiffPane">
                  {activeDiff ? (
                    <>
                      <div className="cs-skillDiffFileHead">
                        <code className="cs-skillDiffFilePath">{activeDiff.path}</code>
                        <span className={`cs-skillDiffBadge cs-skillDiffBadge--${activeDiff.status}`}>{SKILL_DIFF_STATUS[activeDiff.status].label}</span>
                        {activeDiff.status !== 'unchanged' ? (
                          <span className="cs-diffStat" aria-label={`新增 ${activeDiff.addedLines} 行，删除 ${activeDiff.removedLines} 行`}>
                            <span className="cs-diffAdd">+{activeDiff.addedLines}</span>
                            <span className="cs-diffRemove">−{activeDiff.removedLines}</span>
                          </span>
                        ) : null}
                      </div>
                      {activeDiff.lines.length ? (
                        <div className="cs-skillDiffScroll" tabIndex={0} role="region" aria-label={`${activeDiff.path} 文件差异内容`}>
                          <table className="cs-skillDiffTable" aria-label={`${activeDiff.path} 文件差异`}>
                            <thead>
                              <tr>
                                <th scope="col" className="cs-skillDiffNoHead">A 行</th>
                                <th scope="col" className="cs-skillDiffNoHead">B 行</th>
                                <th scope="col" className="cs-skillDiffSignHead">变化</th>
                                <th scope="col">内容</th>
                              </tr>
                            </thead>
                            <tbody>
                              {activeDiff.lines.map((line: any, index: number) => {
                                if (line.kind === 'gap' || line.kind === 'note') {
                                  return (
                                    <tr key={index} className={`cs-skillDiffRow cs-skillDiffRow--${line.kind}`}>
                                      <td colSpan={4} className="cs-skillDiffGap">{line.text}</td>
                                    </tr>
                                  );
                                }
                                const mark = line.kind === 'add' ? '+' : line.kind === 'del' ? '−' : '';
                                const sr = line.kind === 'add' ? '新增' : line.kind === 'del' ? '删除' : '未变更';
                                return (
                                  <tr key={index} className={`cs-skillDiffRow cs-skillDiffRow--${line.kind}`}>
                                    <td className="cs-skillDiffNo">{line.oldLine ?? ''}</td>
                                    <td className="cs-skillDiffNo">{line.newLine ?? ''}</td>
                                    <td className="cs-skillDiffSign">
                                      <span aria-hidden="true">{mark}</span>
                                      {mark ? <span className="cs-srOnly">{sr}</span> : null}
                                    </td>
                                    <td className="cs-skillDiffText">{line.text || '\u00a0'}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="cs-skillDiffEmpty">这个文件没有可展示的文本行。</div>
                      )}
                    </>
                  ) : null}
                </div>
              </div>
            )}
          </section>
        ) : (
          <>
            <Field label="任务">
              <TextArea
                value={testInput}
                disabled={working}
                onChange={(event: any) => { setTestInput(event.target.value); setResult(null); }}
                aria-label="A/B 测试任务"
                placeholder="描述一个具体任务"
                style={{ minHeight: 96 }}
              />
            </Field>
            <div className="cs-compareControls">
              <Switch checked={judge} disabled={working} onChange={(next: boolean) => { setJudge(next); setResult(null); }} label="DSH 评审" />
              {judge ? (
                <TextInput
                  className="cs-compareCriteria"
                  value={criteria}
                  disabled={working}
                  onChange={(event: any) => { setCriteria(event.target.value); setResult(null); }}
                  aria-label="评审标准"
                  placeholder="评审标准（可选）"
                />
              ) : null}
            </div>
            {result ? (
              <>
                <div className="cs-compareGrid">
                  <CandidateCard side="A" candidate={result.candidates.a} />
                  <CandidateCard side="B" candidate={result.candidates.b} />
                </div>
                {result.judge ? (
                  <section className="cs-judgePanel" aria-label="DSH 评审结果">
                    <div className="cs-judgeHead">
                      <span className="cs-judgeTitle">评审结论</span>
                      <Badge tone={result.judge.winner === 'tie' ? 'neutral' : 'success'}>
                        {result.judge.winner === 'tie' ? '持平' : `${result.judge.winner} 更优`}
                      </Badge>
                      <span className="cs-judgeScore">A {result.judge.scores.A} · B {result.judge.scores.B}</span>
                      <span className="cs-compareMeta">{tokenText(result.judge.usage)}</span>
                    </div>
                    {result.judge.summary ? <p className="cs-judgeSummary">{result.judge.summary}</p> : null}
                    <div className="cs-judgeReasons">
                      {result.judge.reasonsA?.length ? <div><span className="cs-fieldLabel">A</span><ul>{result.judge.reasonsA.map((reason: string, index: number) => <li key={index}>{reason}</li>)}</ul></div> : null}
                      {result.judge.reasonsB?.length ? <div><span className="cs-fieldLabel">B</span><ul>{result.judge.reasonsB.map((reason: string, index: number) => <li key={index}>{reason}</li>)}</ul></div> : null}
                    </div>
                  </section>
                ) : null}
              </>
            ) : null}
          </>
        )}
        <div className="cs-compareHint">A/B 与 DSH 评审使用 DSH 默认模型与默认推理等级。</div>
      </Modal>
    );
  }

  function ChannelEditorModal({ channel, onClose, runAction }: any) {
    const [name, setName] = useState(channel?.name ?? '');
    const [platform, setPlatform] = useState(channel?.platform ?? '');
    const [format, setFormat] = useState(channel?.format ?? '');
    const [context, setContext] = useState(channel?.context ?? '');
    const [working, setWorking] = useState(false);
    const editing = Boolean(channel);

    async function submit() {
      if (working || !name.trim() || !platform.trim() || !format.trim() || !context.trim()) return;
      setWorking(true);
      const payload: Record<string, unknown> = { name, platform, format, context };
      if (editing) payload.id = channel.id;
      const response = await runAction('channel.save', payload, editing ? '平台规则上下文已更新。' : '平台已创建。');
      if (response) onClose();
      else setWorking(false);
    }

    return (
      <Modal
        title={editing ? `编辑平台 · ${channel.name}` : '新建平台'}
        onClose={onClose}
        busy={working}
        onSubmit={submit}
        wide
        footer={(
          <>
            <Button onClick={onClose} disabled={working}>取消</Button>
            <Button
              type="submit"
              variant="primary"
              icon="check"
              iconSize={15}
              loading={working}
              loadingLabel="正在保存…"
              disabled={working || !name.trim() || !platform.trim() || !format.trim() || !context.trim()}
            >
              {editing ? '保存' : '创建'}
            </Button>
          </>
        )}
      >
        <FormGrid>
          <Field label="名称">
            <TextInput value={name} disabled={working} onChange={(event: any) => setName(event.target.value)} aria-label="平台名称" placeholder="例如：小红书图文" />
          </Field>
          <Field label="所属平台">
            <TextInput value={platform} disabled={working} onChange={(event: any) => setPlatform(event.target.value)} aria-label="所属平台" placeholder="例如：小红书" />
          </Field>
        </FormGrid>
        <Field label="形式">
            <TextInput value={format} disabled={working} onChange={(event: any) => setFormat(event.target.value)} aria-label="产物形态" placeholder="例如：图文笔记、短帖串、视频脚本" />
        </Field>
        <Field label="说明">
          <TextArea
            className="cs-channelContextInput"
            value={context}
            disabled={working}
            onChange={(event: any) => setContext(event.target.value)}
            aria-label="平台规则上下文"
            placeholder="描述读者、表达方式与交付要求"
            style={{ minHeight: 190 }}
          />
        </Field>
      </Modal>
    );
  }

  function PlatformsPage({ snapshot, runAction, busy = false }: any) {
    const channels = (snapshot.channels ?? []) as ChannelPack[];
    const [editingChannel, setEditingChannel] = useState(undefined as ChannelPack | null | undefined);

    return (
      <div className="cs-page cs-platformsPage">
        <PageHeading
          title="平台"
          description="记下每个平台的读者、语气与交付习惯。"
          actions={(
            <Button
              variant="primary"
              icon="plus"
              iconSize={16}
              onClick={() => setEditingChannel(null)}
              disabled={!runAction || busy}
              aria-label="新建平台"
            >
              新建平台
            </Button>
          )}
        />
        <section className="cs-capSection" aria-label="平台列表">
          {channels.length ? (
            <div className="cs-channelGrid">
              {channels.map(channel => {
                const canDelete = channels.length > 1 && Boolean(runAction) && !busy;
                return (
                  <Card className="cs-channelCard" key={channel.id} style={{ '--cs-tone': channel.color } as any}>
                    <div className="cs-channelTop cs-channelTop--compact">
                      <span className="cs-channelRuleDot" />
                      <h3 className="cs-channelName">{channel.name}</h3>
                      <span className="cs-channelFormat">{channel.platform} · {channel.format}</span>
                      <div className="cs-channelActions">
                        <IconButton
                          icon="edit"
                          label={`编辑平台 ${channel.name}`}
                          title="编辑平台"
                          onClick={() => setEditingChannel(channel)}
                          disabled={!runAction || busy}
                        />
                        <IconButton
                          icon="trash"
                          label={`删除平台 ${channel.name}`}
                          title={channels.length <= 1 ? '至少保留一个平台' : '删除平台'}
                          tone="danger"
                          onClick={async () => { await runAction('channel.delete', { channelId: channel.id }, '平台已删除。'); }}
                          disabled={!canDelete}
                        />
                      </div>
                    </div>
                    <p className="cs-channelContext" title={channel.context}>{channel.context}</p>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState title="还没有平台" />
          )}
        </section>
        {editingChannel !== undefined ? (
          <ChannelEditorModal
            key={editingChannel?.id ?? 'new-channel'}
            channel={editingChannel}
            onClose={() => setEditingChannel(undefined)}
            runAction={runAction}
          />
        ) : null}
      </div>
    );
  }

  return {
    RolesPage,
    SkillsPage,
    PlatformsPage,
    RoleEditorModal,
    SkillUploadModal,
    SkillCompareModal,
    ChannelEditorModal,
    ConfirmDialog,
  };
}
