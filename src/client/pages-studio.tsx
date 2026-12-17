import type {
  ChannelPack,
  ExecutionCatalog,
  ExecutionEnvironment,
  MediaCapability,
  MediaGeneration,
  ModelProfile,
  RoleProfile,
  Run,
  Skill,
  Workflow,
  WorkflowStep,
} from '../shared/types';
import { MODEL_CAPABILITY_LABEL, RUN_STATUS, diffSummary, relativeTime } from './format';
import { DSH_ENVIRONMENT_ID, STUDIO_API_PREFIX } from '../shared/constants';

const MEDIA_WORD: Record<MediaCapability, string> = { image: '图像', video: '视频', audio: '音频', '3d': '3D' };
const MEDIA_SPEC_LINE: Record<MediaCapability, string> = {
  image: '2K · PNG · 无水印 · 自动入库',
  video: '720p · 16:9 · 5 秒 · 自动入库',
  audio: 'WAV · 可填音色、语气与朗读要求',
  '3d': 'medium · OBJ / ZIP · 需公网图片 URL',
};

export function createStudioPages(React: any, core: any) {
  const { useState, useEffect } = React;
  const {
    Icon,
    Badge,
    RoleAvatar,
    ChannelChip,
    SegmentedControl,
    Switch,
    PageHeading,
    Modal,
    channelFor,
    stableContentOf,
    isSkillDraftChanged,
  } = core;

  function roleName(roles: RoleProfile[], id: string | undefined): string {
    return roles.find(role => role.id === id)?.name ?? '未绑定岗位';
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

  function executionLabel(role: RoleProfile, snapshot: any): { environmentName: string; agentName: string; available: boolean; environment?: ExecutionEnvironment } {
    const environment = executionEnvironments(snapshot).find(item => item.id === role.execution.environmentId);
    const agent = role.execution.agentId
      ? environment?.agents.find(item => item.id === role.execution.agentId)
      : environment?.agents.find(item => item.id === environment.defaultAgentId);
    return {
      environmentName: environment?.name ?? role.execution.environmentId,
      agentName: role.execution.agentId
        ? agent?.name ?? role.execution.agentId
        : agent ? `默认 · ${agent.name}` : '环境默认 Agent',
      available: environment?.available ?? false,
      environment,
    };
  }

  function roleFlowLabel(roles: RoleProfile[], roleId: string | undefined, snapshot: any): string {
    const role = roles.find(item => item.id === roleId);
    return role ? `${role.name} · ${executionLabel(role, snapshot).environmentName}` : '未绑定岗位';
  }

  function FlowsPage({ snapshot, onOpenProject, onNewProject, runAction }: any) {
    const workflows = (snapshot.workflows ?? []) as Workflow[];
    const [selectedId, setSelectedId] = useState(workflows[0]?.id ?? '');
    const current = workflows.find(workflow => workflow.id === selectedId) ?? workflows[0];
    const [draft, setDraft] = useState(current ? JSON.parse(JSON.stringify(current)) : null);
    const [stepKind, setStepKind] = useState(workflows[0]?.steps[0]?.kind ?? 'research');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
      if (!current) return;
      setDraft(JSON.parse(JSON.stringify(current)));
      setSaving(false);
      if (!current.steps.some(step => step.kind === stepKind)) setStepKind(current.steps[0]?.kind ?? 'research');
    }, [current?.id, current?.revision]);

    const runs = [...(snapshot.runs as Run[])].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    const roles = snapshot.roles as RoleProfile[];
    const activeStep = draft?.steps.find((step: WorkflowStep) => step.kind === stepKind) ?? draft?.steps[0];
    const activeIndex = activeStep ? draft.steps.findIndex((step: WorkflowStep) => step.kind === activeStep.kind) : -1;
    const activeRole = activeStep?.roleId ? roles.find(role => role.id === activeStep.roleId) : undefined;
    const activeExecution = activeRole ? executionLabel(activeRole, snapshot) : undefined;
    const activeSkills = activeRole
      ? activeRole.skillIds.map(id => (snapshot.skills as Skill[]).find(skill => skill.id === id)).filter(Boolean)
      : [];
    const dirty = Boolean(draft && current && JSON.stringify(draft) !== JSON.stringify(current));

    function editStep(kind: string, patch: Partial<WorkflowStep>) {
      setDraft((previous: any) => previous
        ? { ...previous, steps: previous.steps.map((step: WorkflowStep) => step.kind === kind ? { ...step, ...patch } : step) }
        : previous);
    }

    async function saveWorkflow() {
      if (!draft || !dirty || saving || !runAction) return;
      setSaving(true);
      const response = await runAction('workflow.save', {
        workflowId: draft.id,
        name: draft.name,
        description: draft.description,
        steps: draft.steps,
      }, '创作流已保存。');
      if (!response) setSaving(false);
    }

    async function createWorkflow() {
      if (!runAction || saving || !current) return;
      setSaving(true);
      const response: any = await runAction('workflow.create', { fromWorkflowId: current.id }, '已复制为新的创作流。');
      if (response?.result?.workflowId) setSelectedId(response.result.workflowId);
      if (!response) setSaving(false);
    }

    async function deleteWorkflow() {
      if (!runAction || saving || !current || workflows.length <= 1) return;
      setSaving(true);
      const response: any = await runAction('workflow.delete', { workflowId: current.id }, '创作流已删除。');
      if (response) {
        const next = (response.snapshot.workflows ?? [])[0] as Workflow | undefined;
        setSelectedId(next?.id ?? '');
      }
      if (!response) setSaving(false);
    }

    if (!draft || !current) {
      return (
        <div className="cs-page">
          <PageHeading title="创作流" />
          <div className="cs-empty">
            <div className="cs-emptyTitle">还没有创作流</div>
            <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
              <Icon name="plus" size={15} /> 新建选题
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="cs-page cs-flowPage">
        <PageHeading
          title="创作流"
          actions={(
            <>
              <button type="button" className="cs-btn" onClick={onNewProject}>
                <Icon name="plus" size={15} /> 新建选题
              </button>
              <button type="button" className="cs-btn cs-btn--primary" onClick={saveWorkflow} disabled={!dirty || saving || !runAction}>
                {saving ? '保存中…' : dirty ? '保存流程' : '已保存'}
              </button>
            </>
          )}
        />

        <section className="cs-flowWorkbench" aria-label="编辑创作流">
          <div className="cs-flowBar">
            <label className="cs-flowPicker">
              <span>流程</span>
              <select
                className="cs-select cs-flowSelect"
                value={current.id}
                onChange={(event: any) => setSelectedId(event.target.value)}
                aria-label="选择创作流"
              >
                {workflows.map(workflow => (
                  <option key={workflow.id} value={workflow.id}>{workflow.name}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="cs-iconBtn"
              onClick={createWorkflow}
              disabled={!runAction || saving}
              aria-label="复制为新创作流"
              title="复制为新创作流"
            >
              <Icon name="copy" size={15} />
            </button>
            <button
              type="button"
              className="cs-iconBtn"
              onClick={deleteWorkflow}
              disabled={!runAction || saving || workflows.length <= 1}
              aria-label="删除当前创作流"
              title={workflows.length <= 1 ? '至少保留一条创作流' : '删除当前创作流'}
            >
              <Icon name="trash" size={15} />
            </button>
            <span className="cs-flowVersion">v{draft.revision}{dirty ? ' · 未保存' : ''}</span>
          </div>

          <div className="cs-flowGrid">
            <div className="cs-flowStepsColumn">
              <label className="cs-field cs-flowNameField">
                <span className="cs-fieldLabel">名称</span>
                <input
                  className="cs-input cs-input--flowName"
                  value={draft.name}
                  maxLength={60}
                  aria-label="流程名称"
                  onChange={(event: any) => setDraft((previous: any) => ({ ...previous, name: event.target.value }))}
                />
              </label>
              <div className="cs-flowSteps" role="group" aria-label="流程步骤">
                {draft.steps.map((step: WorkflowStep, index: number) => (
                  <button
                    type="button"
                    key={step.kind}
                    className={`cs-flowStep${step.kind === activeStep?.kind ? ' cs-flowStep--active' : ''}`}
                    onClick={() => setStepKind(step.kind)}
                    aria-pressed={step.kind === activeStep?.kind}
                  >
                    <span className="cs-flowStepNum">{String(index + 1).padStart(2, '0')}</span>
                    <span className="cs-flowStepBody">
                      <span className="cs-flowStepTitle">{step.title}</span>
                      <span className="cs-flowStepRole">
                        {step.kind === 'confirm' || step.kind === 'export'
                          ? (step.kind === 'confirm' ? '人工闸门' : '系统导出')
                          : step.roleId ? roleFlowLabel(roles, step.roleId, snapshot) : '未绑定岗位'}
                      </span>
                    </span>
                    <Icon name="chevronRight" size={14} />
                  </button>
                ))}
              </div>
            </div>

            {activeStep ? (
              <aside className="cs-flowInspector" aria-label="步骤设置">
                <div className="cs-flowInspectorHead">
                  <div>
                    <div className="cs-flowStepIndex">STEP {String(activeIndex + 1).padStart(2, '0')}</div>
                    <h2 className="cs-flowInspectorTitle">{activeStep.title}</h2>
                  </div>
                </div>
                <label className="cs-field">
                  <span className="cs-fieldLabel">标题</span>
                  <input
                    className="cs-input"
                    value={activeStep.title}
                    maxLength={44}
                    aria-label="步骤标题"
                    onChange={(event: any) => editStep(activeStep.kind, { title: event.target.value })}
                  />
                </label>
                {activeStep.kind !== 'confirm' && activeStep.kind !== 'export' ? (
                  <label className="cs-field">
                    <span className="cs-fieldLabel">岗位</span>
                    <select
                      className="cs-select"
                      value={activeStep.roleId ?? ''}
                      aria-label="步骤岗位"
                      onChange={(event: any) => editStep(activeStep.kind, { roleId: event.target.value || undefined })}
                    >
                      <option value="">不绑定岗位</option>
                      {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
                    </select>
                  </label>
                ) : null}
                {activeRole && activeExecution ? (
                  <div className="cs-flowExecution" aria-label="节点执行绑定">
                    <span className="cs-fieldLabel">执行绑定（继承自岗位「{activeRole.name}」）</span>
                    <div className="cs-chipRow">
                      <span className="cs-chip"><Icon name="capability" size={12} /> {activeExecution.environmentName}</span>
                      <span className="cs-chip"><Icon name="sparkle" size={12} /> {activeExecution.agentName}</span>
                    </div>
                    <span className="cs-fieldHint">工作流始终在 DSH 中运行；DSH 按岗位绑定的执行环境与 Agent 调度。</span>
                  </div>
                ) : null}
                <label className="cs-field">
                  <span className="cs-fieldLabel">指令</span>
                  <textarea
                    className="cs-textarea cs-flowInstruction"
                    value={activeStep.instruction}
                    aria-label="步骤指令"
                    onChange={(event: any) => editStep(activeStep.kind, { instruction: event.target.value })}
                  />
                </label>
                <div className="cs-flowScope">
                  {activeStep.kind === 'confirm' || activeStep.kind === 'export' ? (
                    <span className="cs-chip cs-chip--sm">
                      <Icon name="lock" size={12} /> {activeStep.kind === 'confirm' ? '人工确认闸门' : '系统导出闸门'}
                    </span>
                  ) : (
                    <>
                      <span className="cs-chip cs-chip--sm"><Icon name="capability" size={12} /> 本步骤指令</span>
                      {activeRole ? <span className="cs-chip cs-chip--sm"><Icon name="role" size={12} /> {activeRole.name}</span> : <span className="cs-chip cs-chip--sm">未绑定岗位</span>}
                      {activeSkills.map((skill: any) => (
                        <span className="cs-chip cs-chip--sm" key={skill.id}><Icon name={skill.icon} size={12} /> {skill.name}</span>
                      ))}
                    </>
                  )}
                </div>
              </aside>
            ) : null}
          </div>
        </section>

        <div className="cs-listHead cs-runsHead">
          <h2>最近运行</h2>
          <span className="cs-countMeta">{runs.length} 条</span>
        </div>
        {runs.length ? (
          <div className="cs-runsList">
            {runs.map((run: Run) => {
              const meta = RUN_STATUS[run.status] ?? { label: run.status, tone: 'neutral', hint: '' };
              const project = snapshot.projects.find((item: any) => item.id === run.projectId);
              const focus = run.steps.find((step: any) => step.status === 'active' || step.status === 'error')
                ?? run.steps[run.steps.length - 1];
              return (
                <article className="cs-runCard" key={run.id}>
                  <div className="cs-runHead">
                    <div className="cs-runTitleWrap">
                      <div className="cs-runTitle">{run.title}</div>
                      <div className="cs-runMeta">
                        <span>{relativeTime(run.updatedAt)}</span>
                        {project ? <><span>·</span><span>{project.channelIds.length} 个渠道</span></> : null}
                        {run.workflowName ? <><span>·</span><span>{run.workflowName}</span></> : null}
                        {run.modelLabel ? <><span>·</span><span>{run.modelLabel}</span></> : null}
                      </div>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <div className="cs-runSteps">
                    {run.steps.map((step: any) => (
                      <span className={`cs-runStep cs-runStep--${step.status}`} key={step.id} title={step.detail}>
                        <span className="cs-runStepDot" /> {step.label}
                      </span>
                    ))}
                  </div>
                  {focus ? <div className="cs-runDetail">{focus.label}：{focus.detail}</div> : null}
                  {project ? (
                    <div className="cs-runFoot">
                      <span />
                      <button type="button" className="cs-linkBtn" onClick={() => onOpenProject(run.projectId)}>
                        打开内容 <Icon name="arrowRight" size={13} />
                      </button>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="cs-empty">
            <div className="cs-emptyTitle">还没有运行记录</div>
            <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
              <Icon name="plus" size={15} /> 新建选题
            </button>
          </div>
        )}
      </div>
    );
  }

  function RolesPage({ snapshot, runAction }: any) {
    const [editing, setEditing] = useState(undefined);
    const roles = snapshot.roles as RoleProfile[];
    const workflowUsage: Record<string, number> = {};
    for (const workflow of (snapshot.workflows ?? []) as Workflow[]) {
      for (const step of workflow.steps ?? []) {
        if (step.roleId) workflowUsage[step.roleId] = (workflowUsage[step.roleId] ?? 0) + 1;
      }
    }

    return (
      <div className="cs-page">
        <PageHeading
          title="岗位"
          actions={(
            <button type="button" className="cs-btn cs-btn--primary" onClick={() => setEditing(null)}>
              <Icon name="plus" size={16} /> 新建岗位
            </button>
          )}
        />
        {roles.length ? (
          <div className="cs-roleGrid">
            {roles.map(role => {
              const execution = executionLabel(role, snapshot);
              return (
              <article className="cs-roleCard" key={role.id}>
                <div className="cs-roleHead">
                  <RoleAvatar role={role} size="role" />
                  <div className="cs-roleTitle">
                    <div className="cs-roleName">{role.name}</div>
                    <div className="cs-roleBrief" title={role.instructions}>
                      {role.instructions.split('\n')[0] || '还没有职责与定位'}
                    </div>
                  </div>
                </div>
                <div className="cs-roleMeta cs-roleExecution">
                  <span className="cs-chip cs-chip--sm"><Icon name="capability" size={12} /> {execution.environmentName}</span>
                  <span className="cs-chip cs-chip--sm"><Icon name="sparkle" size={12} /> {execution.agentName}</span>
                </div>
                <div className="cs-roleMeta">
                  {role.skillIds.slice(0, 3).map(skillId => {
                    const skill = snapshot.skills.find((item: any) => item.id === skillId);
                    return skill ? (
                      <span className="cs-chip cs-chip--sm" key={skillId}>
                        <Icon name={skill.icon} size={12} /> {skill.name}
                      </span>
                    ) : null;
                  })}
                  {role.skillIds.length > 3 ? <span className="cs-chip cs-chip--sm">+{role.skillIds.length - 3}</span> : null}
                  {!role.skillIds.length ? <span className="cs-chip cs-chip--sm">未绑定 Skill</span> : null}
                </div>
                <div className="cs-roleFooter">
                  <span className="cs-roleRevision">v{role.revision} · {workflowUsage[role.id] ?? 0} 步流程 · {relativeTime(role.updatedAt)}</span>
                  <button type="button" className="cs-btn cs-btn--sm" onClick={() => setEditing(role)}>
                    <Icon name="edit" size={13} /> 编辑
                  </button>
                </div>
              </article>
              );
            })}
          </div>
        ) : (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="role" size={22} /></span>
            <div className="cs-emptyTitle">还没有岗位</div>
            <button type="button" className="cs-btn cs-btn--primary" onClick={() => setEditing(null)}>
              <Icon name="plus" size={15} /> 新建岗位
            </button>
          </div>
        )}

        {editing !== undefined ? (
          <RoleEditorModal
            key={editing?.id ?? 'new-role'}
            role={editing}
            skills={snapshot.skills}
            executionCatalog={snapshot.executionCatalog}
            onClose={() => setEditing(undefined)}
            runAction={runAction}
          />
        ) : null}
      </div>
    );
  }

  function RoleEditorModal({ role, skills, executionCatalog, onClose, runAction }: any) {
    const [name, setName] = useState(role?.name ?? '');
    const [instructions, setInstructions] = useState(role?.instructions ?? '');
    const [selectedSkills, setSelectedSkills] = useState(role?.skillIds ?? []);
    const [environmentId, setEnvironmentId] = useState(role?.execution?.environmentId ?? DSH_ENVIRONMENT_ID);
    const [agentId, setAgentId] = useState(role?.execution?.agentId ?? '');
    const [working, setWorking] = useState(false);
    const environments = (executionCatalog as ExecutionCatalog | undefined)?.environments?.length
      ? (executionCatalog as ExecutionCatalog).environments
      : [{
        id: DSH_ENVIRONMENT_ID,
        name: 'DSH',
        kind: 'dsh' as const,
        available: false,
        agents: [],
        defaultAgentId: null,
        message: '未连接 DSH Agent 目录。',
      }];
    const environment = environments.find(item => item.id === environmentId) ?? environments[0];
    const agents = environment?.agents ?? [];
    const defaultAgent = agents.find(item => item.id === environment?.defaultAgentId);

    function toggleSkill(id: string) {
      setSelectedSkills(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
    }

    async function submit() {
      if (working || !name.trim() || !instructions.trim()) return;
      setWorking(true);
      const payload: Record<string, unknown> = {
        name,
        instructions,
        skillIds: selectedSkills,
        execution: { environmentId, agentId: agentId || null },
      };
      if (role) payload.id = role.id;
      const response = await runAction('role.save', payload, role ? '岗位已更新为新 revision。' : '岗位已创建。');
      if (response) onClose();
      else setWorking(false);
    }

    return (
      <Modal
        title={role ? `编辑岗位 · ${role.name}` : '新建岗位'}
        subtitle="保存生成新 revision"
        onClose={onClose}
        onSubmit={submit}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose} disabled={working}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={working || !name.trim() || !instructions.trim()}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="check" size={15} />}
              {working ? '正在保存…' : '保存岗位'}
            </button>
          </>
        )}
      >
        <label className="cs-field">
          <span className="cs-fieldLabel">岗位名称</span>
          <input className="cs-input" value={name} onChange={(event: any) => setName(event.target.value)} placeholder="例如：主编" aria-label="岗位名称" />
        </label>
        <div className="cs-formGrid">
          <label className="cs-field">
            <span className="cs-fieldLabel">执行环境</span>
            <select
              className="cs-select"
              value={environmentId}
              aria-label="岗位执行环境"
              onChange={(event: any) => { setEnvironmentId(event.target.value); setAgentId(''); }}
            >
              {environments.map(item => (
                <option key={item.id} value={item.id}>{item.name}{item.available ? '' : ' · 未连接'}</option>
              ))}
            </select>
          </label>
          <label className="cs-field">
            <span className="cs-fieldLabel">Agent</span>
            <select
              className="cs-select"
              value={agentId}
              aria-label="岗位 Agent"
              onChange={(event: any) => setAgentId(event.target.value)}
            >
              <option value="">{defaultAgent ? `默认 Agent · ${defaultAgent.name}` : '环境默认 Agent'}</option>
              {agents.map(item => (
                <option key={item.id} value={item.id} disabled={Boolean(item.broken)}>
                  {item.name}{item.broken ? ' · 不可用' : ''}
                </option>
              ))}
              {agentId && !agents.some(item => item.id === agentId) ? <option value={agentId}>{agentId}（当前配置）</option> : null}
            </select>
          </label>
        </div>
        {environment?.message || !environment?.available ? (
          <div className="cs-flowScope">{environment?.message ?? '当前执行环境目录不可用。'}</div>
        ) : null}
        <label className="cs-field">
          <span className="cs-fieldLabel">职责与定位</span>
          <textarea className="cs-textarea" value={instructions} onChange={(event: any) => setInstructions(event.target.value)} placeholder="这个岗位是谁、负责什么、怎样判断做得好。" aria-label="岗位职责与定位" style={{ minHeight: 118 }} />
          <span className="cs-fieldHint">作为 Agent 指令注入该岗位的 DSH Agent Session；工具和权限由所选 Agent preset 决定。</span>
        </label>
        <div className="cs-field">
          <span className="cs-fieldLabel">绑定 Skill</span>
          <div className="cs-choiceRow">
            {skills.map((skill: Skill) => {
              const active = selectedSkills.includes(skill.id);
              return (
                <label
                  key={skill.id}
                  className={`cs-choice${active ? ' cs-choice--active' : ''}`}
                  style={{ '--cs-tone': skill.color } as any}
                >
                  <input type="checkbox" checked={active} onChange={() => toggleSkill(skill.id)} />
                  <span>
                    <span className="cs-choiceLabel">{skill.name}</span>
                    <span className="cs-choiceDesc">{skill.category} · stable v{skill.stableVersion}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      </Modal>
    );
  }

  function SkillsPage({ snapshot, runAction, api }: any) {
    const skills = snapshot.skills as Skill[];
    const mediaRecords = (snapshot.media ?? []) as MediaGeneration[];
    const initial = skills[0] ?? null;
    const [selectedId, setSelectedId] = useState(initial?.id ?? null);
    const [text, setText] = useState(initial?.draft ?? '');
    const [debugOpen, setDebugOpen] = useState(false);
    const [metaSkill, setMetaSkill] = useState(undefined as any);
    const [mediaOpen, setMediaOpen] = useState(false);
    const [kindFilter, setKindFilter] = useState('all');
    const listed = skills.filter(skill => kindFilter === 'all' || (kindFilter === 'media' ? Boolean(skill.media) : !skill.media));
    const counts = {
      all: skills.length,
      text: skills.filter(skill => !skill.media).length,
      media: skills.filter(skill => Boolean(skill.media)).length,
    };
    const selected = listed.find(skill => skill.id === selectedId) ?? listed[0] ?? null;

    useEffect(() => {
      if (selected && selected.id !== selectedId) {
        setSelectedId(selected.id);
        setText(selected.draft);
        setDebugOpen(false);
        setMediaOpen(false);
      }
    }, [selected?.id]);

    if (!skills.length) {
      return (
        <div className="cs-page">
          <PageHeading
            title="Skill"
            actions={(
              <button type="button" className="cs-btn cs-btn--primary" onClick={() => setMetaSkill(null)}>
                <Icon name="plus" size={16} /> 新建 Skill
              </button>
            )}
          />
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="skill" size={22} /></span>
            <div className="cs-emptyTitle">还没有 Skill</div>
          </div>
          {metaSkill !== undefined ? (
            <SkillMetaModal
              key={metaSkill?.id ?? 'new-skill'}
              skill={metaSkill}
              onClose={() => setMetaSkill(undefined)}
              runAction={runAction}
              onCreated={(skillId: string) => { setSelectedId(skillId); setKindFilter('all'); }}
            />
          ) : null}
        </div>
      );
    }

    const filterBar = (
      <div className="cs-assetToolbar">
        <SegmentedControl
          label="Skill 类型"
          value={kindFilter}
          onChange={setKindFilter}
          options={[
            { value: 'all', label: '全部', count: counts.all },
            { value: 'text', label: '文本', count: counts.text },
            { value: 'media', label: '媒体', count: counts.media },
          ]}
        />
        <span className="cs-assetCount">{listed.length} 个 Skill</span>
      </div>
    );

    if (!selected) {
      return (
        <div className="cs-page">
          <PageHeading title="Skill" />
          {filterBar}
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="skill" size={22} /></span>
            <div className="cs-emptyTitle">没有匹配的 Skill</div>
            <button type="button" className="cs-btn" onClick={() => setKindFilter('all')}>清除筛选</button>
          </div>
        </div>
      );
    }

    const stable = stableContentOf(selected);
    const draftChanged = isSkillDraftChanged(selected);
    const unsaved = text.trim() !== selected.draft.trim();
    const diff = diffSummary(stable, text);
    const canPublish = !unsaved && selected.draft.trim() !== stable.trim();
    const deleteBlockedByRole = (snapshot.roles as RoleProfile[]).find(role => role.skillIds.includes(selected.id));
    const deleteBlocked = Boolean(selected.media || deleteBlockedByRole);
    const deleteTitle = selected.media
      ? '初始媒体 Skill 不能删除'
      : deleteBlockedByRole ? `仍被岗位「${deleteBlockedByRole.name}」使用` : '删除这个 Skill';
    const canCompare = selected.versions.length > 1 || draftChanged;
    const sampleDefault = snapshot.projects.find((project: any) => project.brief?.trim())?.brief?.slice(0, 180)
      ?? '请用三个要点说明：为什么要给 Skill 发版本？';

    function selectSkill(skill: Skill) {
      setSelectedId(skill.id);
      setText(skill.draft);
      setDebugOpen(false);
      setMediaOpen(false);
    }

    async function saveDraft() {
      const response = await runAction('skill.saveDraft', { skillId: selected!.id, content: text }, '草稿已保存，stable 不受影响。');
      if (response) setText(text.trim());
    }

    async function publish() {
      const response = await runAction('skill.publish', { skillId: selected!.id, note: '从工作台发布' }, '已发布为新的 stable 版本。');
      if (response) setDebugOpen(false);
    }

    async function rollback() {
      const response = await runAction('skill.rollback', { skillId: selected!.id }, '已回滚到上一稳定版本。');
      const updated = response?.snapshot.skills.find((skill: Skill) => skill.id === selected!.id);
      if (updated) setText(updated.draft);
    }

    async function deleteSkill() {
      if (deleteBlocked) return;
      const response: any = await runAction('skill.delete', { skillId: selected!.id }, 'Skill 已删除。');
      if (!response) return;
      const next = (response.snapshot.skills as Skill[]).find(skill => (kindFilter === 'media') === Boolean(skill.media) && skill.id !== selected!.id)
        ?? (response.snapshot.skills as Skill[])[0];
      if (next) {
        setSelectedId(next.id);
        setText(next.draft);
      }
      setDebugOpen(false);
    }

    return (
      <div className="cs-page">
        <PageHeading
          title="Skill"
          actions={(
            <button type="button" className="cs-btn cs-btn--primary" onClick={() => setMetaSkill(null)}>
              <Icon name="plus" size={16} /> 新建 Skill
            </button>
          )}
        />
        {filterBar}
        <div className="cs-skillLayout">
          <aside className="cs-skillList" aria-label="Skill 列表">
            {listed.map(skill => (
              <button
                type="button"
                key={skill.id}
                className={`cs-skillItem${selected.id === skill.id ? ' cs-skillItem--active' : ''}`}
                onClick={() => selectSkill(skill)}
                aria-pressed={selected.id === skill.id}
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
                  <span className="cs-skillMeta">{skill.category} · stable v{skill.stableVersion}</span>
                </span>
              </button>
            ))}
          </aside>

          <section className="cs-card" aria-label="Skill 编辑区">
            <div className="cs-editorHeader">
              <div>
                <div className="cs-editorTitle">{selected.name}</div>
                <div className="cs-editorDesc">{selected.description}</div>
                <div className="cs-editorMeta">
                  <span className="cs-chip cs-chip--sm">{selected.category}</span>
                  <Badge tone="success">stable v{selected.stableVersion}</Badge>
                  <Badge tone={draftChanged ? 'warning' : 'neutral'}>{draftChanged ? '草稿与 stable 不同' : '草稿与 stable 一致'}</Badge>
                  {selected.media ? <Badge tone="info">初始媒体 · {MEDIA_WORD[selected.media.capability]}</Badge> : null}
                  {unsaved ? <Badge tone="warning">有未保存改动</Badge> : null}
                </div>
              </div>
              <div className="cs-editorActions">
                {selected.media ? (
                  <button type="button" className="cs-btn cs-btn--sm cs-btn--primary" onClick={() => setMediaOpen(true)}>
                    <Icon name="sparkle" size={13} /> 生成媒体
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cs-btn cs-btn--sm"
                    onClick={() => setDebugOpen(true)}
                    disabled={unsaved || !canCompare}
                    title={unsaved ? '先保存草稿，再用已保存版本做 A/B 调试' : !canCompare ? '先保存一份与 stable 不同的草稿，或发布第二个版本' : '用真实 DSH Agent Session 做 A/B 调试'}
                  >
                    <Icon name="play" size={13} /> A/B 调试
                  </button>
                )}
                <button
                  type="button"
                  className="cs-btn cs-btn--sm"
                  onClick={rollback}
                  disabled={selected.stableHistory.length <= 1}
                  title={selected.stableHistory.length <= 1 ? '还没有可回滚的上一稳定版本' : '回滚到上一稳定版本'}
                >
                  <Icon name="refresh" size={13} /> 回滚上一版
                </button>
                <button
                  type="button"
                  className="cs-btn cs-btn--sm"
                  onClick={saveDraft}
                  disabled={!unsaved}
                  title={unsaved ? '保存草稿，不影响 stable' : '没有未保存的草稿改动'}
                >
                  <Icon name="edit" size={13} /> 保存草稿
                </button>
                <button
                  type="button"
                  className={`cs-btn cs-btn--sm${selected.media ? '' : ' cs-btn--primary'}`}
                  onClick={publish}
                  disabled={!canPublish}
                  title={!canPublish ? (unsaved ? '先保存草稿，再发布 stable' : '草稿与 stable 一致，无需发布') : '发布为新的 stable 版本'}
                >
                  <Icon name="shield" size={13} /> 发布 stable
                </button>
                <button
                  type="button"
                  className="cs-iconButton"
                  onClick={() => setMetaSkill(selected)}
                  aria-label="编辑 Skill 名称与说明"
                  title="编辑名称与说明"
                >
                  <Icon name="edit" size={14} />
                </button>
                <button
                  type="button"
                  className="cs-iconButton"
                  onClick={deleteSkill}
                  disabled={deleteBlocked}
                  aria-label="删除 Skill"
                  title={deleteTitle}
                >
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </div>

            <textarea
              className="cs-textarea cs-textarea--code"
              value={text}
              onChange={(event: any) => setText(event.target.value)}
              aria-label="Skill 草稿内容"
              spellCheck={false}
              style={{ marginTop: 16 }}
            />
            <div className="cs-skillFooter">
              {selected.media ? (
                <span className="cs-fieldHint">
                  <span className="cs-chip cs-chip--sm">{MEDIA_WORD[selected.media.capability]}模型档案</span> 文本作为使用说明
                </span>
              ) : (
                <span className="cs-fieldHint">DSH 读取 stable · A/B 调试使用真实 DSH Agent Session</span>
              )}
              <span className="cs-diffStat">
                <span className="cs-diffAdd">+{diff.added}</span>
                <span className="cs-diffRemove">−{diff.removed}</span>
                <span>相对 stable</span>
                {unsaved ? <span>· 未保存</span> : null}
              </span>
            </div>

            <div className="cs-versionList">
              {[...selected.versions].reverse().map(version => (
                <div className={`cs-versionItem${version.version === selected.stableVersion ? ' cs-versionItem--current' : ''}`} key={version.version}>
                  <span className="cs-versionNum">v{version.version}</span>
                  <div className="cs-versionBody">
                    <div className="cs-versionNote">{version.note || '发布版本'}</div>
                    <div className="cs-versionTime">{relativeTime(version.createdAt)}</div>
                  </div>
                  {version.version === selected.stableVersion ? <Badge tone="success">当前 stable</Badge> : null}
                </div>
              ))}
            </div>
          </section>
        </div>

        {debugOpen ? (
          <SkillCompareModal
            key={selected.id}
            skill={selected}
            sampleDefault={sampleDefault}
            onClose={() => setDebugOpen(false)}
            runAction={runAction}
          />
        ) : null}
        {metaSkill !== undefined ? (
          <SkillMetaModal
            key={metaSkill?.id ?? 'new-skill'}
            skill={metaSkill}
            onClose={() => setMetaSkill(undefined)}
            runAction={runAction}
            onCreated={(skillId: string, content?: string) => {
              setSelectedId(skillId);
              setKindFilter('all');
              if (content !== undefined) setText(content);
            }}
          />
        ) : null}
        {mediaOpen && selected.media ? (
          <MediaRunModal
            key={selected.id}
            skill={selected}
            models={snapshot.models ?? []}
            media={mediaRecords}
            api={api}
            onClose={() => setMediaOpen(false)}
            runAction={runAction}
          />
        ) : null}
      </div>
    );
  }

  function mediaFileUrl(api: any, mediaId: string): string {
    return api?.mediaUrl ? api.mediaUrl(mediaId) : `${STUDIO_API_PREFIX}/media/${encodeURIComponent(mediaId)}`;
  }

  function mediaShortBytes(value: number | undefined): string {
    if (!value) return '';
    if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
    return `${Math.max(1, Math.ceil(value / 1024))} KB`;
  }

  function MediaArtifact({ record, api }: { record: MediaGeneration; api?: any }) {
    const url = mediaFileUrl(api, record.id);
    const meta = [
      record.width && record.height ? `${record.width} × ${record.height}` : '',
      record.durationMs ? `${(record.durationMs / 1000).toFixed(1)} 秒` : '',
      record.format ? record.format.toUpperCase() : '',
      mediaShortBytes(record.bytes),
    ].filter(Boolean).join(' · ');
    return (
      <div className="cs-mediaArtifact">
        {record.capability === 'image' ? (
          <img className="cs-mediaPreview" src={url} alt={record.prompt || '生成的图像'} />
        ) : null}
        {record.capability === 'video' ? (
          <video className="cs-mediaPreview" src={url} controls playsInline preload="metadata" aria-label="生成的视频" />
        ) : null}
        {record.capability === 'audio' ? (
          <audio className="cs-mediaAudio" src={url} controls preload="metadata" aria-label="生成的音频" />
        ) : null}
        {record.capability === '3d' ? (
          <div className="cs-media3d">
            <span className="cs-media3dIcon"><Icon name="cube" size={22} /></span>
            <div>
              <div className="cs-media3dName">3D 文件包 · {record.format?.toUpperCase() ?? 'ZIP'}</div>
              <div className="cs-mediaMeta">含 OBJ、MTL 与贴图，解压后用 3D 软件打开</div>
            </div>
          </div>
        ) : null}
        {meta ? <div className="cs-mediaMeta">{meta}</div> : null}
        <a
          className="cs-mediaDownload"
          href={url}
          download={record.fileName ?? true}
          target={record.capability === '3d' ? undefined : '_blank'}
          rel="noreferrer"
        >
          <Icon name="download" size={13} /> {record.capability === '3d' ? '下载 3D 压缩包' : '下载原文件'}
        </a>
      </div>
    );
  }

  function MediaRunModal({ skill, models, media, api, onClose, runAction }: any) {
    const spec = skill.media;
    const capability = spec.capability as MediaCapability;
    const word = MEDIA_WORD[capability];
    const promptLabel = capability === 'audio' ? '口播文本' : '提示词';
    const records = (media as MediaGeneration[]).filter(item => item.skillId === skill.id);
    const [prompt, setPrompt] = useState(spec.defaultPrompt ?? '');
    const [imageUrl, setImageUrl] = useState('');
    const [currentId, setCurrentId] = useState(records[0]?.id ?? null);
    const [working, setWorking] = useState(false);
    const model = (models as ModelProfile[]).find(item => item.capability === capability && Boolean(item.model?.trim()));
    const current = records.find(item => item.id === currentId) ?? null;
    const canSubmit = Boolean(model) && !working && current?.status !== 'pending'
      && (capability === '3d' ? imageUrl.trim().length > 0 : prompt.trim().length > 0);
    const generateLabel = capability === '3d' ? '生成 3D' : `生成${word}`;

    useEffect(() => {
      if (!current || current.status !== 'pending') return;
      let stopped = false;
      let timer: any;
      const tick = async () => {
        if (stopped) return;
        await runAction('media.refresh', { mediaId: current.id });
        if (!stopped) timer = setTimeout(tick, 5000);
      };
      timer = setTimeout(tick, 4000);
      return () => {
        stopped = true;
        clearTimeout(timer);
      };
    }, [current?.id, current?.status]);

    async function generate() {
      if (!canSubmit) return;
      setWorking(true);
      const payload: Record<string, unknown> = { skillId: skill.id };
      if (capability === '3d') payload.imageUrl = imageUrl.trim();
      else payload.prompt = prompt.trim();
      const response = await runAction('media.generate', payload);
      setWorking(false);
      const mediaId = response?.result?.mediaId;
      if (typeof mediaId === 'string') setCurrentId(mediaId);
    }

    async function refreshNow() {
      if (!current || working) return;
      setWorking(true);
      await runAction('media.refresh', { mediaId: current.id });
      setWorking(false);
    }

    return (
      <Modal
        title={skill.name}
        onClose={onClose}
        onSubmit={generate}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose}>关闭</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={!canSubmit}>
              {working ? '处理中…' : current?.status === 'pending' ? '生成中…' : generateLabel}
            </button>
          </>
        )}
      >
        <div className="cs-mediaModelLine">
          <span className="cs-skillIcon" style={{ '--cs-tone': skill.color } as any}>
            <Icon name={skill.icon} size={16} />
          </span>
          <span className="cs-mediaModelName">{model ? `${model.name} · ${model.provider}` : `尚未配置${word}模型`}</span>
          {spec.docsUrl ? (
            <a className="cs-mediaDocs" href={spec.docsUrl} target="_blank" rel="noreferrer">官方文档</a>
          ) : null}
        </div>
        {!model ? (
          <div className="cs-formError">请先在「模型与渠道」为{word}模型档案填写模型 ID、端点和凭据引用。</div>
        ) : null}
        {capability === '3d' ? (
          <label className="cs-field">
            <span className="cs-fieldLabel">参考图 URL</span>
            <input
              className="cs-input"
              value={imageUrl}
              onChange={(event: any) => setImageUrl(event.target.value)}
              aria-label="参考图 URL"
              placeholder="https://..."
            />
          </label>
        ) : (
          <label className="cs-field">
            <span className="cs-fieldLabel">{promptLabel}</span>
            <textarea
              className="cs-textarea cs-mediaPrompt"
              value={prompt}
              onChange={(event: any) => setPrompt(event.target.value)}
              aria-label={promptLabel}
              spellCheck={false}
            />
          </label>
        )}
        <div className="cs-flowScope">{MEDIA_SPEC_LINE[capability]}</div>

        {current ? (
          <div className="cs-mediaResult">
            <div className="cs-mediaResultHead">
              <span className="cs-mediaResultTitle">
                {current.status === 'succeeded' ? '生成完成' : current.status === 'pending' ? '正在生成…' : '生成失败'}
              </span>
              <span className="cs-mediaResultModel">{current.modelLabel}</span>
            </div>
            {current.status === 'pending' ? (
              <div className="cs-mediaPending">
                <span className="cs-spinner" style={{ width: 14, height: 14 }} />
                <span className="cs-mediaPendingText">
                  任务已提交{current.taskId ? `（${current.taskId}）` : ''}，页面会自动刷新状态。
                </span>
                <button type="button" className="cs-btn cs-btn--sm" onClick={refreshNow} disabled={working}>
                  刷新状态
                </button>
              </div>
            ) : null}
            {current.status === 'failed' ? (
              <div className="cs-formError">{current.error || '生成失败，请稍后重试。'}</div>
            ) : null}
            {current.status === 'succeeded' ? <MediaArtifact record={current} api={api} /> : null}
          </div>
        ) : (
          <div className="cs-mediaEmpty">还没有生成记录。填写上面的内容，生成结果会出现在这里。</div>
        )}

        {records.length > 1 ? (
          <div className="cs-mediaHistory" aria-label="最近生成">
            <div className="cs-mediaHistoryTitle">最近生成</div>
            {records.slice(0, 6).map(item => (
              <button
                type="button"
                key={item.id}
                className={`cs-mediaHistoryRow${item.id === currentId ? ' cs-mediaHistoryRow--active' : ''}`}
                onClick={() => setCurrentId(item.id)}
                aria-pressed={item.id === currentId}
              >
                <span className={`cs-mediaStatus cs-mediaStatus--${item.status}`}>
                  {item.status === 'succeeded' ? '已完成' : item.status === 'pending' ? '生成中' : '失败'}
                </span>
                <span className="cs-mediaHistoryPrompt">{item.prompt}</span>
                <span className="cs-mediaHistoryTime">{relativeTime(item.updatedAt)}</span>
              </button>
            ))}
          </div>
        ) : null}
      </Modal>
    );
  }

  function MediaGenerateModal({ skills, models, onClose, onPick }: any) {
    return (
      <Modal
        title="生成素材"
        onClose={onClose}
        footer={<button type="button" className="cs-btn" onClick={onClose}>取消</button>}
      >
        <div className="cs-generatorList">
          {(skills as Skill[]).map(skill => {
            const capability = skill.media!.capability;
            const model = (models as ModelProfile[]).find(item => item.capability === capability && Boolean(item.model?.trim()));
            return (
              <button
                type="button"
                className="cs-generatorOption"
                key={skill.id}
                onClick={() => onPick(skill.id)}
                aria-label={`生成${MEDIA_WORD[capability]}素材 · ${skill.name}`}
              >
                <span className="cs-generatorIcon"><Icon name={skill.icon} size={17} /></span>
                <span className="cs-generatorBody">
                  <span className="cs-generatorTitle">{MEDIA_WORD[capability]}</span>
                  <span className="cs-generatorName">{skill.name}</span>
                </span>
                <span className="cs-generatorState">{model ? model.name : '未配置模型'}</span>
              </button>
            );
          })}
        </div>
      </Modal>
    );
  }

  function AssetBindModal({ record, snapshot, runAction, onClose }: any) {
    const projects = (snapshot.projects as any[]).filter(project => project.status !== 'idea' && project.channelIds.length);
    const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
    const project = projects.find((item: any) => item.id === projectId) ?? null;
    const [channelId, setChannelId] = useState(project?.channelIds[0] ?? '');
    const [busy, setBusy] = useState(false);
    useEffect(() => {
      if (project && !project.channelIds.includes(channelId)) setChannelId(project.channelIds[0] ?? '');
    }, [projectId]);
    const attached = Boolean(project?.attachments?.some((item: any) => item.mediaId === record.id && item.channelId === channelId));
    const needsReconfirm = project && (project.status === 'approved' || project.status === 'exported') && !attached;

    async function submit() {
      if (!project || !channelId || attached || busy) return;
      setBusy(true);
      const response = await runAction(
        'project.attachMedia',
        { projectId: project.id, channelId, mediaId: record.id },
        needsReconfirm ? '素材已挂载，请重新确认后导出。' : '素材已挂载到渠道。',
      );
      setBusy(false);
      if (response) onClose();
    }

    return (
      <Modal
        title="用于项目"
        onClose={onClose}
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose} disabled={busy}>取消</button>
            <button type="button" className="cs-btn cs-btn--primary" onClick={submit} disabled={!project || !channelId || attached || busy}>
              {busy ? '挂载中…' : attached ? '已在此渠道' : '挂到发布包'}
            </button>
          </>
        )}
      >
        {projects.length ? (
          <>
            <label className="cs-field">
              <span className="cs-fieldLabel">项目</span>
              <select className="cs-select" value={projectId} onChange={(event: any) => setProjectId(event.target.value)} aria-label="挂载项目">
                {projects.map((item: any) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>
            <label className="cs-field">
              <span className="cs-fieldLabel">渠道</span>
              <select className="cs-select" value={channelId} onChange={(event: any) => setChannelId(event.target.value)} aria-label="挂载渠道">
                {(project?.channelIds ?? []).map((id: string) => {
                  const channel = channelFor(snapshot.channels, id);
                  return <option key={id} value={id}>{channel.name}</option>;
                })}
              </select>
            </label>
            {needsReconfirm ? <div className="cs-formNote">保存后需重新确认当前版本</div> : null}
          </>
        ) : (
          <div className="cs-empty">
            <div className="cs-emptyTitle">还没有可挂载的内容</div>
            <div className="cs-emptyText">先生成一篇内容。</div>
          </div>
        )}
      </Modal>
    );
  }

  function AssetsPage({ snapshot, runAction, api, onOpenProject }: any) {
    const allMedia = (snapshot.media ?? []) as MediaGeneration[];
    const assets = allMedia.filter(item => item.status === 'succeeded' && Boolean(item.fileName));
    const skills = (snapshot.skills as Skill[]).filter(skill => Boolean(skill.media));
    const [capability, setCapability] = useState('all');
    const [usedOnly, setUsedOnly] = useState(false);
    const [chooserOpen, setChooserOpen] = useState(false);
    const [runSkillId, setRunSkillId] = useState(null);
    const [binding, setBinding] = useState(null);
    const usages: Record<string, Array<{ project: any; channel: any }>> = {};
    const projectList = (snapshot.projects ?? []) as any[];
    for (const project of projectList) {
      for (const attachment of project.attachments ?? []) {
        (usages[attachment.mediaId] ??= []).push({ project, channel: channelFor(snapshot.channels, attachment.channelId) });
      }
    }
    const counts: Record<string, number> = { all: assets.length, image: 0, video: 0, audio: 0, '3d': 0 };
    for (const asset of assets) counts[asset.capability] = (counts[asset.capability] ?? 0) + 1;
    const visible = assets
      .filter(asset => (capability === 'all' || asset.capability === capability)
        && (!usedOnly || Boolean(usages[asset.id]?.length)))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    const runSkill = skills.find(skill => skill.id === runSkillId) ?? null;

    return (
      <div className="cs-page cs-assetsPage">
        <PageHeading
          title="素材库"
          actions={(
            <button type="button" className="cs-btn cs-btn--primary" onClick={() => setChooserOpen(true)}>
              <Icon name="sparkle" size={15} /> 生成素材
            </button>
          )}
        />
        <div className="cs-assetToolbar">
          <SegmentedControl
            label="按素材类型筛选"
            value={capability}
            onChange={setCapability}
            options={[
              { value: 'all', label: '全部', count: counts.all },
              { value: 'image', label: '图像', count: counts.image },
              { value: 'video', label: '视频', count: counts.video },
              { value: 'audio', label: '音频', count: counts.audio },
              { value: '3d', label: '3D', count: counts['3d'] },
            ]}
          />
          <Switch checked={usedOnly} onChange={setUsedOnly} label="只看已使用" />
          <span className="cs-assetCount">{visible.length} 个素材</span>
        </div>

        {visible.length ? (
          <div className="cs-assetGrid" aria-label="素材列表">
            {visible.map(asset => {
              const url = mediaFileUrl(api, asset.id);
              const linked = usages[asset.id] ?? [];
              const meta = [
                asset.width && asset.height ? `${asset.width} × ${asset.height}` : '',
                asset.durationMs ? `${(asset.durationMs / 1000).toFixed(1)} 秒` : '',
                asset.format ? asset.format.toUpperCase() : '',
                mediaShortBytes(asset.bytes),
              ].filter(Boolean).join(' · ');
              return (
                <article className="cs-assetCard" key={asset.id}>
                  <div className="cs-assetStage">
                    <span className="cs-assetKind"><Icon name={asset.capability === 'image' ? 'image' : asset.capability === 'video' ? 'video' : asset.capability === 'audio' ? 'audio' : 'cube'} size={13} /> {MEDIA_WORD[asset.capability]}</span>
                    {asset.capability === 'image' ? (
                      <img className="cs-assetImage" src={url} alt={asset.prompt || '生成素材'} loading="lazy" />
                    ) : null}
                    {asset.capability === 'video' ? (
                      <video className="cs-assetVideo" src={url} controls preload="metadata" aria-label="素材视频" />
                    ) : null}
                    {asset.capability === 'audio' ? (
                      <div className="cs-assetAudioWrap">
                        <span className="cs-assetAudioMark"><Icon name="audio" size={28} /></span>
                        <audio className="cs-assetAudio" src={url} controls preload="metadata" aria-label="素材音频" />
                      </div>
                    ) : null}
                    {asset.capability === '3d' ? (
                      <div className="cs-asset3d"><Icon name="cube" size={40} /><span>3D 模型 · OBJ / ZIP</span></div>
                    ) : null}
                  </div>
                  <div className="cs-assetBody">
                    <div className="cs-assetMeta">
                      <span>{asset.modelLabel}</span>
                      <span>{relativeTime(asset.createdAt)}</span>
                    </div>
                    <div className="cs-assetPrompt" title={asset.prompt}>{asset.prompt}</div>
                    {meta ? <div className="cs-assetMeta">{meta}</div> : null}
                    <div className="cs-assetUsage">
                      {linked.length ? linked.map(({ project, channel }) => (
                        <button
                          type="button"
                          key={`${project.id}-${channel.id}`}
                          className="cs-assetUse"
                          onClick={() => onOpenProject(project.id)}
                          aria-label={`打开《${project.title}》 · ${channel.name}`}
                        >
                          <span className="cs-assetUseDot" style={{ '--cs-tone': channel.color } as any} />
                          {channel.name} · {project.title}
                        </button>
                      )) : <span className="cs-assetUnused">未挂载到项目</span>}
                    </div>
                    <div className="cs-assetActions">
                      <button type="button" className="cs-btn cs-btn--sm" onClick={() => setBinding(asset)}>
                        <Icon name="plus" size={13} /> 用于项目
                      </button>
                      <a className="cs-btn cs-btn--sm" href={url} download={asset.fileName ?? true}>
                        <Icon name="download" size={13} /> 下载
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="image" size={22} /></span>
            <div className="cs-emptyTitle">{assets.length ? '没有匹配的素材' : '还没有素材'}</div>
            {assets.length ? (
              <button type="button" className="cs-btn" onClick={() => { setCapability('all'); setUsedOnly(false); }}>清除筛选</button>
            ) : (
              <button type="button" className="cs-btn cs-btn--primary" onClick={() => setChooserOpen(true)}>
                <Icon name="sparkle" size={15} /> 生成第一份素材
              </button>
            )}
          </div>
        )}

        {chooserOpen ? (
          <MediaGenerateModal
            skills={skills}
            models={snapshot.models ?? []}
            onClose={() => setChooserOpen(false)}
            onPick={(skillId: string) => { setChooserOpen(false); setRunSkillId(skillId); }}
          />
        ) : null}
        {runSkill ? (
          <MediaRunModal
            key={runSkill.id}
            skill={runSkill}
            models={snapshot.models ?? []}
            media={allMedia}
            api={api}
            onClose={() => setRunSkillId(null)}
            runAction={runAction}
          />
        ) : null}
        {binding ? (
          <AssetBindModal
            key={binding.id}
            record={binding}
            snapshot={snapshot}
            runAction={runAction}
            onClose={() => setBinding(null)}
          />
        ) : null}
      </div>
    );
  }

  function SkillMetaModal({ skill, onClose, runAction, onCreated }: any) {
    const [name, setName] = useState(skill?.name ?? '');
    const [category, setCategory] = useState(skill?.category ?? '自定义');
    const [description, setDescription] = useState(skill?.description ?? '');
    const [content, setContent] = useState('');
    const [working, setWorking] = useState(false);
    const editing = Boolean(skill);

    async function submit() {
      if (working || !name.trim() || (!editing && !content.trim())) return;
      setWorking(true);
      const payload: Record<string, unknown> = { name, category, description };
      if (editing) payload.skillId = skill.id;
      else payload.content = content;
      const response: any = await runAction(editing ? 'skill.update' : 'skill.create', payload, editing ? 'Skill 名称与说明已更新。' : 'Skill 已创建。');
      if (response) {
        if (!editing) onCreated?.(response.result.skillId, content);
        onClose();
      } else {
        setWorking(false);
      }
    }

    return (
      <Modal
        title={editing ? `编辑 Skill · ${skill.name}` : '新建 Skill'}
        onClose={onClose}
        onSubmit={submit}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose} disabled={working}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={working || !name.trim() || (!editing && !content.trim())}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="check" size={15} />}
              {working ? '正在保存…' : editing ? '保存修改' : '创建 Skill'}
            </button>
          </>
        )}
      >
        <div className="cs-formGrid">
          <label className="cs-field">
            <span className="cs-fieldLabel">名称</span>
            <input className="cs-input" value={name} onChange={(event: any) => setName(event.target.value)} aria-label="Skill 名称" placeholder="例如：观点提炼" />
          </label>
          <label className="cs-field">
            <span className="cs-fieldLabel">分类</span>
            <input className="cs-input" value={category} onChange={(event: any) => setCategory(event.target.value)} aria-label="Skill 分类" placeholder="例如：编辑方法" />
          </label>
        </div>
        <label className="cs-field">
          <span className="cs-fieldLabel">说明</span>
          <input className="cs-input" value={description} onChange={(event: any) => setDescription(event.target.value)} aria-label="Skill 说明" placeholder="一句话说明什么时候使用它" />
        </label>
        {!editing ? (
          <label className="cs-field">
            <span className="cs-fieldLabel">初始内容</span>
            <textarea className="cs-textarea cs-textarea--code" value={content} onChange={(event: any) => setContent(event.target.value)} aria-label="Skill 初始内容" placeholder="写下给 Agent 的工作方法、步骤或判断标准。" spellCheck={false} style={{ minHeight: 180 }} />
          </label>
        ) : null}
      </Modal>
    );
  }

  function SkillCompareModal({ skill, sampleDefault, onClose, runAction }: any) {
    const versions = [...skill.versions].sort((a: any, b: any) => b.version - a.version);
    const draftDiffers = skill.draft.trim() !== stableContentOf(skill).trim();
    const fallbackB = draftDiffers ? 'draft' : (versions.find((version: any) => version.version !== skill.stableVersion)?.version ?? 'draft');
    const [testInput, setTestInput] = useState(sampleDefault || '');
    const [versionA, setVersionA] = useState(String(skill.stableVersion));
    const [versionB, setVersionB] = useState(String(fallbackB));
    const [judge, setJudge] = useState(true);
    const [criteria, setCriteria] = useState('');
    const [result, setResult] = useState(null as any);
    const [working, setWorking] = useState(false);
    const sameCandidate = versionA === versionB;
    const optionLabel = (version: any) => `v${version.version}${version.version === skill.stableVersion ? ' · stable' : ''}`;

    async function runCompare() {
      if (working || !testInput.trim() || sameCandidate) return;
      setWorking(true);
      const payload: Record<string, unknown> = {
        skillId: skill.id,
        input: testInput,
        a: versionA === 'draft' ? 'draft' : Number(versionA),
        b: versionB === 'draft' ? 'draft' : Number(versionB),
        judge,
      };
      if (judge && criteria.trim()) payload.criteria = criteria.trim();
      const response = await runAction('skill.compare', payload);
      if (response) setResult(response.result);
      setWorking(false);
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
          <div className="cs-compareFoot" title={candidate.sessionId}>
            <Icon name="flow" size={12} /> DSH Session · {String(candidate.sessionId ?? '').replace(/^creator-studio-/, '').slice(0, 8)}
          </div>
        </article>
      );
    }

    return (
      <Modal
        title={`A/B 调试 · ${skill.name}`}
        subtitle="真实 DSH Agent Session"
        onClose={onClose}
        onSubmit={runCompare}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose} disabled={working}>关闭</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={working || !testInput.trim() || sameCandidate}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="play" size={14} />}
              {working ? (judge ? '正在运行 A/B 与评审…' : '正在运行 A/B…') : result ? '重新对比' : '开始对比'}
            </button>
          </>
        )}
      >
        <div className="cs-formGrid">
          <label className="cs-field">
            <span className="cs-fieldLabel">A 版本</span>
            <select className="cs-select" value={versionA} aria-label="A 版本" onChange={(event: any) => { setVersionA(event.target.value); setResult(null); }}>
              {versions.map((version: any) => <option key={version.version} value={String(version.version)}>{optionLabel(version)}</option>)}
              <option value="draft">草稿（已保存）</option>
            </select>
          </label>
          <label className="cs-field">
            <span className="cs-fieldLabel">B 版本</span>
            <select className="cs-select" value={versionB} aria-label="B 版本" onChange={(event: any) => { setVersionB(event.target.value); setResult(null); }}>
              {versions.map((version: any) => <option key={version.version} value={String(version.version)}>{optionLabel(version)}</option>)}
              <option value="draft">草稿（已保存）</option>
            </select>
          </label>
        </div>
        <label className="cs-field">
          <span className="cs-fieldLabel">测试任务</span>
          <textarea
            className="cs-textarea"
            value={testInput}
            onChange={(event: any) => setTestInput(event.target.value)}
            aria-label="A/B 测试任务"
            placeholder="描述一个具体任务，让两版 Skill 各自完成。"
            style={{ minHeight: 96 }}
          />
        </label>
        <div className="cs-compareControls">
          <Switch checked={judge} onChange={(next: boolean) => { setJudge(next); setResult(null); }} label="DSH 评审" />
          {judge ? (
            <input
              className="cs-input cs-compareCriteria"
              value={criteria}
              onChange={(event: any) => setCriteria(event.target.value)}
              aria-label="评审标准"
              placeholder="评审标准（可选）：目标达成、清晰度、可执行性…"
            />
          ) : null}
        </div>
        {sameCandidate ? <div className="cs-compareHint">A 与 B 选择了同一个版本，请更换其中一个。</div> : null}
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
      </Modal>
    );
  }

  function TextModelModal({ current, onClose, runAction }: any) {
    const [catalog, setCatalog] = useState(null);
    const [loading, setLoading] = useState(true);
    const [provider, setProvider] = useState('');
    const [model, setModel] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
      let alive = true;
      (async () => {
        const response = runAction ? await runAction('model.catalog') : null;
        if (!alive) return;
        const data = response?.result && response.result.available
          ? response.result
          : { available: false, providers: [], default: null, failures: [] };
        setCatalog(data);
        const groups = data.providers ?? [];
        const preferred = groups.find((group: any) => group.id === current?.provider)
          ?? groups.find((group: any) => group.id === data.default?.provider)
          ?? groups[0];
        const firstModel = preferred?.models?.find((item: any) => item.id === current?.model)
          ?? preferred?.models?.find((item: any) => item.id === data.default?.model)
          ?? preferred?.models?.[0];
        setProvider(preferred?.id ?? '');
        setModel(firstModel?.id ?? '');
        setLoading(false);
      })();
      return () => { alive = false; };
    }, []);

    const groups = catalog?.providers ?? [];
    const activeGroup = groups.find((group: any) => group.id === provider) ?? groups[0];
    const models = activeGroup?.models ?? [];

    async function submit() {
      if (!runAction || !provider || !model || saving) return;
      setSaving(true);
      const modelName = models.find((item: any) => item.id === model)?.name ?? model;
      const response = await runAction('model.text.save', { provider, model, label: modelName }, 'DSH 模型已启用。');
      if (response) {
        onClose();
      } else {
        setSaving(false);
      }
    }

    const noCatalog = !loading && (!catalog?.available || !groups.length);

    return (
      <Modal
        title="DSH 文本模型"
        onClose={onClose}
        onSubmit={submit}
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={loading || saving || noCatalog || !provider || !model}>
              {saving ? '启用中…' : '保存并启用'}
            </button>
          </>
        )}
      >
        {loading ? (
          <div className="cs-inlineLoading"><span className="cs-spinner" /> 读取模型目录…</div>
        ) : noCatalog ? (
          <div className="cs-empty cs-empty--inline">
            <div className="cs-emptyTitle">{catalog?.available ? '还没有可用模型' : 'DSH 模型服务不可用'}</div>
            <div className="cs-emptyText">{catalog?.available ? '请先在 DSH 的「设置 → 模型」中启用一个模型。' : '当前无法访问 DSH 模型目录，请检查宿主模型设置。'}</div>
            {catalog?.failures?.length ? <div className="cs-smallNote">{catalog.failures[0].name}：{catalog.failures[0].message}</div> : null}
          </div>
        ) : (
          <>
            <label className="cs-field">
              <span className="cs-fieldLabel">模型服务</span>
              <select
                className="cs-select"
                value={provider}
                aria-label="模型服务"
                onChange={(event: any) => {
                  const next = event.target.value;
                  const group = groups.find((item: any) => item.id === next);
                  setProvider(next);
                  setModel(group?.models?.[0]?.id ?? '');
                }}
              >
                {groups.map((group: any) => <option key={group.id} value={group.id}>{group.name}</option>)}
              </select>
            </label>
            <label className="cs-field">
              <span className="cs-fieldLabel">模型</span>
              <select className="cs-select" value={model} aria-label="文本模型" onChange={(event: any) => setModel(event.target.value)}>
                {models.map((item: any) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
        <div className="cs-flowScope">凭据由 DSH 提供，雕龙阁不保存密钥。</div>
          </>
        )}
      </Modal>
    );
  }

  function MediaModelModal({ model, onClose, runAction }: any) {
    const [name, setName] = useState(model?.name ?? '');
    const [provider, setProvider] = useState(model?.provider ?? '');
    const [modelId, setModelId] = useState(model?.model ?? '');
    const [endpoint, setEndpoint] = useState(model?.endpoint ?? '');
    const [credentialRef, setCredentialRef] = useState(model?.credentialRef ?? '');
    const [capability, setCapability] = useState(model?.capability ?? 'image');
    const [saving, setSaving] = useState(false);

    async function submit() {
      if (!runAction || !name.trim() || !provider.trim() || saving) return;
      setSaving(true);
      const response = await runAction('model.save', {
        ...(model?.id ? { id: model.id } : {}),
        name,
        provider,
        model: modelId,
        endpoint,
        credentialRef,
        capability,
      }, '模型档案已保存。');
      if (response) onClose();
      else setSaving(false);
    }

    return (
      <Modal
        title={model ? '编辑模型档案' : '新建模型档案'}
        onClose={onClose}
        onSubmit={submit}
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={!name.trim() || !provider.trim() || saving}>
              {saving ? '保存中…' : '保存'}
            </button>
          </>
        )}
      >
        <div className="cs-formGrid">
          <label className="cs-field">
            <span className="cs-fieldLabel">名称</span>
            <input className="cs-input" value={name} aria-label="模型名称" onChange={(event: any) => setName(event.target.value)} placeholder="例如：封面图模型" />
          </label>
          <label className="cs-field">
            <span className="cs-fieldLabel">类型</span>
            <select className="cs-select" value={capability} aria-label="模型类型" onChange={(event: any) => setCapability(event.target.value)}>
              <option value="image">图片</option>
              <option value="video">视频</option>
              <option value="audio">语音</option>
              <option value="3d">3D</option>
            </select>
          </label>
        </div>
        <div className="cs-formGrid">
          <label className="cs-field">
            <span className="cs-fieldLabel">服务</span>
            <input className="cs-input" value={provider} aria-label="模型服务" onChange={(event: any) => setProvider(event.target.value)} placeholder="例如：OpenAI 兼容" />
          </label>
          <label className="cs-field">
            <span className="cs-fieldLabel">模型 ID</span>
            <input className="cs-input" value={modelId} aria-label="模型标识" onChange={(event: any) => setModelId(event.target.value)} placeholder="gpt-image-1" />
          </label>
        </div>
        <label className="cs-field">
          <span className="cs-fieldLabel">端点（可选）</span>
          <input className="cs-input" value={endpoint} aria-label="模型端点" onChange={(event: any) => setEndpoint(event.target.value)} placeholder="https://api.example.com/v1" />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">凭据引用（DSH 凭据名）</span>
          <input className="cs-input" value={credentialRef} aria-label="凭据引用" onChange={(event: any) => setCredentialRef(event.target.value)} placeholder="ARK_API_KEY" />
        </label>
        <div className="cs-flowScope">只保存 DSH 凭据名，不保存密钥。</div>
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
      const response = await runAction('channel.save', payload, editing ? '渠道规则上下文已更新。' : '渠道已创建。');
      if (response) onClose();
      else setWorking(false);
    }

    return (
      <Modal
        title={editing ? `编辑渠道 · ${channel.name}` : '新建渠道'}
        onClose={onClose}
        onSubmit={submit}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose} disabled={working}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={working || !name.trim() || !platform.trim() || !format.trim() || !context.trim()}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="check" size={15} />}
              {working ? '正在保存…' : editing ? '保存渠道' : '创建渠道'}
            </button>
          </>
        )}
      >
        <div className="cs-formGrid">
          <label className="cs-field">
            <span className="cs-fieldLabel">渠道名称</span>
            <input className="cs-input" value={name} onChange={(event: any) => setName(event.target.value)} aria-label="渠道名称" placeholder="例如：小红书图文" />
          </label>
          <label className="cs-field">
            <span className="cs-fieldLabel">平台</span>
            <input className="cs-input" value={platform} onChange={(event: any) => setPlatform(event.target.value)} aria-label="渠道平台" placeholder="例如：小红书" />
          </label>
        </div>
        <label className="cs-field">
          <span className="cs-fieldLabel">产物形态</span>
          <input className="cs-input" value={format} onChange={(event: any) => setFormat(event.target.value)} aria-label="产物形态" placeholder="例如：图文笔记、短帖串、视频脚本" />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">规则上下文</span>
          <textarea
            className="cs-textarea cs-channelContextInput"
            value={context}
            onChange={(event: any) => setContext(event.target.value)}
            aria-label="渠道规则上下文"
            placeholder="用自然语言描述这个渠道的读者、表达习惯、结构与注意事项。这段文字会进入改写岗位的 Agent 上下文。"
            style={{ minHeight: 190 }}
          />
          <span className="cs-fieldHint">纯自然语言进入 Agent 上下文，不做数字校验。</span>
        </label>
      </Modal>
    );
  }

  function CapabilitiesPage({ snapshot, runAction }: any) {
    const models = (snapshot.models ?? []) as ModelProfile[];
    const channels = (snapshot.channels ?? []) as ChannelPack[];
    const settings = snapshot.settings ?? { textModel: null };
    const mediaModels = models.filter(model => model.capability !== 'text');
    const environments = executionEnvironments(snapshot);
    const [textOpen, setTextOpen] = useState(false);
    const [editingModel, setEditingModel] = useState(undefined);
    const [editingChannel, setEditingChannel] = useState(undefined);

    const modelIcon = (capability: string) => capability === 'image' ? 'image' : capability === 'video' ? 'video' : capability === 'audio' ? 'audio' : capability === '3d' ? 'cube' : 'sparkle';
    const statusMeta = (status: string) => status === 'ready'
      ? { label: '本地可用', tone: 'neutral' }
      : status === 'preview' ? { label: '已配置', tone: 'warning' } : { label: '未配置', tone: 'neutral' };

    return (
      <div className="cs-page cs-modelsPage">
        <PageHeading title="模型与渠道" />

        <section aria-label="工作流执行环境">
          <div className="cs-sectionLabel">工作流执行环境</div>
          <div className="cs-engineGrid cs-engineGrid--single">
            <article className="cs-executionCard">
              <div className="cs-executionHead">
                <span className="cs-engineMark"><Icon name="capability" size={17} /></span>
                <div className="cs-executionIdentity">
                  <div className="cs-executionName">DSH</div>
                  <div className="cs-executionMeta">工作流始终在当前 DSH 中运行；DSH 按岗位的执行环境与 Agent 配置驱动执行。</div>
                </div>
                <Badge tone="neutral">当前执行宿主</Badge>
              </div>
              {environments.map(environment => (
                <div className="cs-executionTarget" key={environment.id} aria-label={`${environment.name} 目标执行环境`}>
                  <div className="cs-executionTargetHead">
                    <span className="cs-fieldLabel">岗位可绑定的目标环境</span>
                    <span className="cs-executionTargetName">{environment.name}</span>
                    <Badge tone={environment.available ? 'neutral' : 'warning'}>{environment.available ? '已连接' : '未连接'}</Badge>
                  </div>
                  {environment.available ? (
                    environment.agents.length ? (
                      <div className="cs-executionAgents">
                        {environment.agents.map(agent => (
                          <span className="cs-chip cs-chip--sm" key={agent.id}>
                            <Icon name="sparkle" size={12} />
                            {agent.name}
                            {agent.isDefault ? ' · 默认' : ''}
                            {agent.broken ? ' · 不可用' : ''}
                          </span>
                        ))}
                      </div>
                    ) : <div className="cs-flowScope">{environment.message ?? '当前环境没有可用的 Agent Preset。'}</div>
                  ) : <div className="cs-flowScope">{environment.message ?? '未连接该执行环境。'}</div>}
                </div>
              ))}
              <div className="cs-flowScope">Agent 列表来自 DSH Agent Presets。本地 / 远端 Claude Code、Codex 等执行环境将在后续通过适配器接入。</div>
            </article>
          </div>
        </section>

        <section aria-label="DSH 文本模型">
          <div className="cs-sectionLabel">文本模型</div>
          <div className="cs-engineGrid cs-engineGrid--single">
            <article className="cs-engineCard cs-engineCard--active">
              <div className="cs-engineHead">
                <span className="cs-engineMark"><Icon name="capability" size={17} /></span>
                <span className="cs-engineName">DSH 模型</span>
                {settings.textModel ? <span className="cs-engineCurrent">当前</span> : null}
              </div>
              <div className="cs-engineMeta">{settings.textModel ? `${settings.textModel.label} · ${settings.textModel.provider}` : '尚未选择模型'}</div>
              <div className="cs-engineActions">
                <button type="button" className="cs-btn cs-btn--sm" onClick={() => setTextOpen(true)} disabled={!runAction}>
                  {settings.textModel ? '更换模型' : '选择模型'}
                </button>
              </div>
            </article>
          </div>
        </section>

        <section className="cs-capSection" aria-label="媒体模型档案">
          <div className="cs-listHead">
            <h2>模型档案</h2>
            <button type="button" className="cs-linkBtn" onClick={() => setEditingModel(null)} disabled={!runAction}>
              <Icon name="plus" size={14} /> 新建模型
            </button>
          </div>
          {mediaModels.length ? (
            <div className="cs-mediaGrid">
              {mediaModels.map(model => {
                const meta = statusMeta(model.status);
                return (
                  <article className="cs-mediaCard" key={model.id}>
                    <div className="cs-mediaTop">
                      <span className="cs-mediaIcon"><Icon name={modelIcon(model.capability)} size={17} /></span>
                      <span className="cs-mediaType">{MODEL_CAPABILITY_LABEL[model.capability] ?? model.capability}</span>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <div className="cs-mediaName">{model.name}</div>
                    <dl className="cs-mediaFacts">
                      <div><dt>服务</dt><dd>{model.provider}</dd></div>
                      {model.model ? <div><dt>模型</dt><dd>{model.model}</dd></div> : null}
                    </dl>
                    <div className="cs-mediaFoot">
                      <span>r{model.revision ?? 1}</span>
                      <button type="button" className="cs-btn cs-btn--sm" onClick={() => setEditingModel(model)} disabled={!runAction}>编辑</button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="cs-overEmpty">还没有媒体模型档案。</div>
          )}
        </section>

        <section className="cs-capSection" aria-label="渠道规则">
          <div className="cs-listHead">
            <h2>渠道规则</h2>
            <div className="cs-channelHeadActions">
              <span className="cs-countMeta">{channels.length} 个渠道</span>
              <button
                type="button"
                className="cs-iconButton"
                onClick={() => setEditingChannel(null)}
                disabled={!runAction}
                aria-label="新建渠道"
                title="新建渠道"
              >
                <Icon name="plus" size={15} />
              </button>
            </div>
          </div>
          <div className="cs-channelGrid">
            {channels.map(channel => {
              const used = (snapshot.projects as any[]).filter(project => project.channelIds.includes(channel.id)).length;
              const canDelete = used === 0 && Boolean(runAction);
              return (
                <article className="cs-channelCard" key={channel.id} style={{ '--cs-tone': channel.color } as any}>
                  <div className="cs-channelTop cs-channelTop--compact">
                    <span className="cs-channelRuleDot" />
                    <h3 className="cs-channelName">{channel.name}</h3>
                    <span className="cs-channelFormat">{channel.platform} · {channel.format}</span>
                    <div className="cs-channelActions">
                      <button
                        type="button"
                        className="cs-iconButton"
                        onClick={() => setEditingChannel(channel)}
                        disabled={!runAction}
                        aria-label={`编辑渠道 ${channel.name}`}
                        title="编辑渠道"
                      >
                        <Icon name="edit" size={14} />
                      </button>
                      <button
                        type="button"
                        className="cs-iconButton"
                        onClick={async () => { await runAction('channel.delete', { channelId: channel.id }, '渠道已删除。'); }}
                        disabled={!canDelete}
                        aria-label={`删除渠道 ${channel.name}`}
                        title={used ? `仍被 ${used} 个内容项目使用` : '删除渠道'}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </div>
                  <p className="cs-channelContext">{channel.context}</p>
                  <div className="cs-channelFoot">
                    <span>r{channel.revision}{channel.updatedAt ? ` · ${relativeTime(channel.updatedAt)}` : ''}</span>
                    {used ? <span className="cs-chip cs-chip--sm">{used} 个内容使用</span> : null}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {textOpen ? (
          <TextModelModal current={settings.textModel} onClose={() => setTextOpen(false)} runAction={runAction} />
        ) : null}
        {editingModel !== undefined ? (
          <MediaModelModal key={editingModel?.id ?? 'new-model'} model={editingModel} onClose={() => setEditingModel(undefined)} runAction={runAction} />
        ) : null}
        {editingChannel !== undefined ? (
          <ChannelEditorModal key={editingChannel?.id ?? 'new-channel'} channel={editingChannel} onClose={() => setEditingChannel(undefined)} runAction={runAction} />
        ) : null}
      </div>
    );
  }

  return {
    FlowsPage,
    RolesPage,
    SkillsPage,
    CapabilitiesPage,
    RoleEditorModal,
    SkillCompareModal,
    SkillMetaModal,
    ChannelEditorModal,
    AssetsPage,
    MediaArtifact,
    MediaRunModal,
  };
}
