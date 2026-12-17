import type {
  ChannelPack,
  ExecutionCatalog,
  ExecutionEnvironment,
  RoleProfile,
  Skill,
} from '../shared/types';
import { DSH_ENVIRONMENT_ID } from '../shared/constants';
import { relativeTime } from './format';
import { isSkillDraftChanged, stableFilesOf } from './core';

export function createStudioPages(React: any, core: any) {
  const { useState, useEffect } = React;
  const { Icon, Badge, RoleAvatar, Switch, PageHeading, Modal } = core;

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

  function executionLabel(role: RoleProfile, snapshot: any): { environmentName: string; agentName: string; available: boolean } {
    const environment = executionEnvironments(snapshot).find(item => item.id === role.execution.environmentId);
    const agent = role.execution.agentId
      ? environment?.agents.find(item => item.id === role.execution.agentId)
      : environment?.agents.find(item => item.id === environment?.defaultAgentId);
    return {
      environmentName: environment?.name ?? role.execution.environmentId,
      agentName: role.execution.agentId ? agent?.name ?? role.execution.agentId : agent ? `默认 · ${agent.name}` : '默认 Agent',
      available: environment?.available ?? false,
    };
  }

  function ConfirmDialog({ title, message, confirmLabel = '确认删除', onCancel, onConfirm }: any) {
    return (
      <Modal
        title={title}
        onClose={onCancel}
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onCancel}>取消</button>
            <button type="button" className="cs-btn cs-btn--danger" onClick={onConfirm}>{confirmLabel}</button>
          </>
        )}
      >
        <p className="cs-confirmText">{message}</p>
      </Modal>
    );
  }

  function RolesPage({ snapshot, runAction }: any) {
    const [editing, setEditing] = useState(undefined);
    const roles = snapshot.roles as RoleProfile[];

    return (
      <div className="cs-page">
        <PageHeading
          eyebrow="协作 Bot"
          title="Bot"
          subtitle="一个 Bot = 一个领域的设定 + 它要用的 Skill。每次创作选一个 Bot，让它在一条会话里与你协作到底。"
          actions={(
            <button type="button" className="cs-btn cs-btn--primary" onClick={() => setEditing(null)}>
              <Icon name="plus" size={16} /> 新建 Bot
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
                        {role.description || role.instructions.split('\n')[0] || '还没有领域简介'}
                      </div>
                    </div>
                  </div>
                  <div className="cs-roleMeta cs-roleExecution">
                    <span className="cs-chip cs-chip--sm"><Icon name="sparkle" size={12} /> {execution.agentName}</span>
                    <span className="cs-chip cs-chip--sm"><Icon name="capability" size={12} /> {execution.environmentName}</span>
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
                    <span className="cs-roleRevision">v{role.revision} · {relativeTime(role.updatedAt)}</span>
                    <button type="button" className="cs-btn cs-btn--sm" onClick={() => setEditing(role)}>
                      <Icon name="edit" size={13} /> 编辑设定
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="role" size={22} /></span>
            <div className="cs-emptyTitle">还没有 Bot</div>
            <div className="cs-emptyText">新建一个领域 Bot，给它设定和 Skill，就能和它一起创作。</div>
            <button type="button" className="cs-btn cs-btn--primary" onClick={() => setEditing(null)}>
              <Icon name="plus" size={15} /> 新建 Bot
            </button>
          </div>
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
    const [working, setWorking] = useState(false);
    const environmentId = role?.execution?.environmentId ?? DSH_ENVIRONMENT_ID;
    const environments = executionEnvironments({ executionCatalog });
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
        description,
        instructions,
        skillIds: selectedSkills,
        execution: { environmentId: DSH_ENVIRONMENT_ID, agentId: agentId || null },
      };
      if (role) payload.roleId = role.id;
      const response = await runAction('role.save', payload, role ? 'Bot 设定已更新。' : 'Bot 已创建。');
      if (response) onClose();
      else setWorking(false);
    }

    async function remove() {
      if (working || !role || !canDelete) return;
      setWorking(true);
      const response = await runAction('role.delete', { roleId: role.id }, 'Bot 已删除。');
      if (response) onClose();
      else setWorking(false);
    }

    return (
      <Modal
        title={role ? `编辑 Bot · ${role.name}` : '新建 Bot'}
        subtitle="设定这个 Bot 的领域、关注点与工作方式，以及它要带上哪些 Skill。"
        onClose={onClose}
        onSubmit={submit}
        wide
        footer={(
          <>
            {role ? (
              <button
                type="button"
                className="cs-btn cs-btn--danger"
                style={{ marginRight: 'auto' }}
                onClick={remove}
                disabled={working || !canDelete}
                title={!canDelete ? '至少保留一个 Bot' : '删除这个 Bot'}
              >
                <Icon name="trash" size={14} /> 删除 Bot
              </button>
            ) : null}
            <button type="button" className="cs-btn" onClick={onClose} disabled={working}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={working || !name.trim() || !instructions.trim()}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="check" size={15} />}
              {working ? '正在保存…' : '保存 Bot'}
            </button>
          </>
        )}
      >
        <div className="cs-formGrid">
          <label className="cs-field">
            <span className="cs-fieldLabel">Bot 名称</span>
            <input className="cs-input" value={name} onChange={(event: any) => setName(event.target.value)} placeholder="例如：大模型研究" aria-label="Bot 名称" />
          </label>
          <label className="cs-field">
            <span className="cs-fieldLabel">领域简介</span>
            <input className="cs-input" value={description} onChange={(event: any) => setDescription(event.target.value)} placeholder="一句话说明领域与能交付什么" aria-label="领域简介" />
          </label>
        </div>
        <label className="cs-field">
          <span className="cs-fieldLabel">领域设定</span>
          <textarea
            className="cs-textarea"
            value={instructions}
            onChange={(event: any) => setInstructions(event.target.value)}
            placeholder="这个 Bot 是哪个领域的协作助手？它长期关注什么、如何判断、有什么边界……"
            aria-label="领域设定"
            style={{ minHeight: 170 }}
          />
          <span className="cs-fieldHint">这段设定与绑定的 stable Skill 一起进入任务书会话和执行会话，是 Bot 的长期协作背景。</span>
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">Agent Preset</span>
          <select className="cs-select" value={agentId} aria-label="Bot Agent" onChange={(event: any) => setAgentId(event.target.value)}>
            <option value="">{defaultAgent ? `默认 Agent · ${defaultAgent.name}` : '默认 Agent'}</option>
            {agents.map(item => (
              <option key={item.id} value={item.id} disabled={Boolean(item.broken)}>
                {item.name}{item.broken ? ' · 不可用' : ''}
              </option>
            ))}
            {agentId && !agents.some(item => item.id === agentId) ? <option value={agentId}>{agentId}（当前配置）</option> : null}
          </select>
          <span className="cs-fieldHint">留空跟随 DSH 默认 Agent；这里只改变这个 Bot 启动的会话，不改变其他会话。</span>
        </label>
        {!environment?.available || environment?.message ? (
          <div className="cs-flowScope">{environment?.message ?? '当前 DSH Agent 目录不可用。'}</div>
        ) : null}
        <div className="cs-field">
          <span className="cs-fieldLabel">绑定 Skill</span>
          {skills.length ? (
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
          ) : (
            <div className="cs-flowScope">还没有 Skill。先到 Skill 页让 Agent 通过对话创建一个，再回来绑定。</div>
          )}
          <span className="cs-fieldHint">创作时 Bot 会带上绑定 Skill 的 stable 正文。想改 Skill，请到 Skill 页和 Agent 迭代并发布。</span>
        </div>
      </Modal>
    );
  }

  function SkillsPage({ snapshot, runAction, onOpenSession, onNavigate }: any) {
    const skills = snapshot.skills as Skill[];
    const roles = snapshot.roles as RoleProfile[];
    const modelReady = Boolean(snapshot.settings?.textModel);
    const [selectedId, setSelectedId] = useState(skills[0]?.id ?? null);
    const [compareTarget, setCompareTarget] = useState(null as Skill | null);
    const [deleteTarget, setDeleteTarget] = useState(null as Skill | null);
    const [authoring, setAuthoring] = useState(false);
    const [previewPath, setPreviewPath] = useState('SKILL.md');
    const selected = skills.find(skill => skill.id === selectedId) ?? skills[0] ?? null;

    async function startAuthoring(skill?: Skill) {
      if (authoring || !modelReady) return;
      setAuthoring(true);
      const response = await runAction('skill.authoring.start', skill ? { skillId: skill.id } : {});
      setAuthoring(false);
      const sessionId = response?.result?.sessionId;
      if (typeof sessionId === 'string') await onOpenSession(sessionId);
    }

    async function publish(skill: Skill) {
      const response = await runAction('skill.publish', { skillId: skill.id, note: '从雕龙阁发布' }, '已发布为新的 stable 版本。');
      if (response) setCompareTarget(null);
    }

    async function rollback(skill: Skill) {
      await runAction('skill.rollback', { skillId: skill.id }, '已回滚到上一稳定版本。');
    }

    async function remove(skill: Skill) {
      const response = await runAction('skill.delete', { skillId: skill.id }, 'Skill 已删除。');
      if (response) {
        setDeleteTarget(null);
        setSelectedId(null);
      }
    }

    if (!selected) {
      return (
        <div className="cs-page">
          <PageHeading
            eyebrow="方法库"
            title="Skill"
            subtitle="每个 Skill 是符合 Agent Skills 标准的文件夹：根目录 SKILL.md + 可选的 references、scripts、assets 文本文件。新建与迭代都由 Agent 对话完成，这里只读查看整个文件夹，并负责对比、发布、回滚与删除。"
            actions={(
              <button
                type="button"
                className="cs-btn cs-btn--primary"
                onClick={() => { void startAuthoring(); }}
                disabled={authoring || !modelReady}
                title={!modelReady ? '请先在「模型与渠道」选择 DSH 文本模型' : '通过和 Agent 对话创建一个新 Skill'}
              >
                {authoring ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="plus" size={16} />}
                {authoring ? '正在启动会话…' : '新建 Skill'}
              </button>
            )}
          />
          {!modelReady ? (
            <div className="cs-inlineNotice cs-inlineNotice--warn" role="status">
              <Icon name="alert" size={15} />
              <span>Skill 的新建与迭代需要先在「模型与渠道」选择 DSH 文本模型。</span>
              <button type="button" className="cs-btn cs-btn--sm" onClick={() => onNavigate?.('capabilities')}>去选择模型</button>
            </div>
          ) : null}
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="skill" size={22} /></span>
            <div className="cs-emptyTitle">还没有 Skill</div>
            <div className="cs-emptyText">点「新建 Skill」后会打开一条 DSH 会话；Agent 会按 Agent Skills 标准把完整文件夹（SKILL.md 与可选资源）保存回雕龙阁。</div>
          </div>
        </div>
      );
    }

    const draftChanged = isSkillDraftChanged(selected);
    const bound = roles.find(role => role.skillIds.includes(selected.id));
    const canCompare = selected.versions.length > 1 || draftChanged;
    const sortedVersions = [...selected.versions].sort((a, b) => b.version - a.version);
    const draftFiles = selected.draftFiles ?? [];
    const activePath = draftFiles.some(file => file.path === previewPath) ? previewPath : 'SKILL.md';
    const activeFile = draftFiles.find(file => file.path === activePath);

    return (
      <div className="cs-page">
        <PageHeading
          eyebrow="方法库"
          title="Skill"
          subtitle="每个 Skill 是符合 Agent Skills 标准的文件夹：根目录 SKILL.md + 可选的 references、scripts、assets 文本文件。新建与迭代都由 Agent 对话完成，这里只读查看整个文件夹，并负责对比、发布、回滚与删除。"
          actions={(
            <button
              type="button"
              className="cs-btn cs-btn--primary"
              onClick={() => { void startAuthoring(); }}
              disabled={authoring || !modelReady}
              title={!modelReady ? '请先在「模型与渠道」选择 DSH 文本模型' : '通过和 Agent 对话创建一个新 Skill'}
            >
              {authoring ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="plus" size={16} />}
              {authoring ? '正在启动会话…' : '新建 Skill'}
            </button>
          )}
        />

        {!modelReady ? (
          <div className="cs-inlineNotice cs-inlineNotice--warn" role="status">
            <Icon name="alert" size={15} />
            <span>新建、迭代与 A/B 调试需要先在「模型与渠道」选择 DSH 文本模型。</span>
            <button type="button" className="cs-btn cs-btn--sm" onClick={() => onNavigate?.('capabilities')}>去选择模型</button>
          </div>
        ) : null}

        <div className="cs-skillLayout">
          <aside className="cs-skillList" aria-label="Skill 列表">
            {skills.map(skill => (
              <button
                type="button"
                key={skill.id}
                className={`cs-skillItem${selected.id === skill.id ? ' cs-skillItem--active' : ''}`}
                onClick={() => { setSelectedId(skill.id); setPreviewPath('SKILL.md'); }}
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

          <section className="cs-card" aria-label="Skill 详情">
            <div className="cs-editorHeader">
              <div>
                <div className="cs-editorTitle">{selected.name}</div>
                <div className="cs-skillSummary">{selected.description || '还没有说明'}</div>
                <div className="cs-editorMeta">
                  <span className="cs-chip cs-chip--sm">{selected.category}</span>
                  <span className="cs-chip cs-chip--sm">{selected.slug}/</span>
                  <Badge tone="success">stable v{selected.stableVersion}</Badge>
                  <Badge tone={draftChanged ? 'warning' : 'neutral'}>{draftChanged ? '草稿未发布' : '草稿与 stable 一致'}</Badge>
                  {bound ? <Badge tone="info">被「{bound.name}」绑定</Badge> : null}
                </div>
              </div>
              <div className="cs-editorActions">
                <button
                  type="button"
                  className="cs-btn cs-btn--sm cs-btn--primary"
                  onClick={() => { void startAuthoring(selected); }}
                  disabled={authoring || !modelReady}
                  title={!modelReady ? '请先在「模型与渠道」选择 DSH 文本模型' : '打开一条 DSH 会话，和 Agent 一起迭代这个 Skill'}
                >
                  {authoring ? <span className="cs-spinner" style={{ width: 13, height: 13 }} /> : <Icon name="sparkle" size={13} />}
                  {authoring ? '正在启动会话…' : '和 Agent 迭代'}
                </button>
                <button
                  type="button"
                  className="cs-btn cs-btn--sm"
                  onClick={() => setCompareTarget(selected)}
                  disabled={!canCompare || !modelReady}
                  title={!modelReady ? '请先在「模型与渠道」选择 DSH 文本模型' : !canCompare ? '先让 Agent 迭代出草稿，或发布第二个版本' : '用真实 DSH Agent Session 做 A/B 调试'}
                >
                  <Icon name="play" size={13} /> A/B 调试
                </button>
                <button
                  type="button"
                  className="cs-btn cs-btn--sm"
                  onClick={() => { void publish(selected); }}
                  disabled={!draftChanged}
                  title={!draftChanged ? '草稿与 stable 一致，无需发布' : '将当前草稿发布为新的 stable 版本'}
                >
                  <Icon name="shield" size={13} /> 发布 stable
                </button>
                <button
                  type="button"
                  className="cs-btn cs-btn--sm"
                  onClick={() => { void rollback(selected); }}
                  disabled={selected.stableHistory.length <= 1}
                  title={selected.stableHistory.length <= 1 ? '还没有可回滚的上一稳定版本' : '回滚到上一稳定版本'}
                >
                  <Icon name="refresh" size={13} /> 回滚上一版
                </button>
                <button
                  type="button"
                  className="cs-iconButton"
                  onClick={() => setDeleteTarget(selected)}
                  disabled={Boolean(bound)}
                  aria-label="删除 Skill"
                  title={bound ? `仍被 Bot「${bound.name}」使用，先在 Bot 页解绑` : '删除这个 Skill'}
                >
                  <Icon name="trash" size={14} />
                </button>
              </div>
            </div>

            {draftChanged ? (
              <div className="cs-inlineNotice cs-inlineNotice--info" role="status">
                <Icon name="info" size={15} />
                <span>草稿与 stable 不同。Bot 仍在使用 stable v{selected.stableVersion}；发布后，新草稿才会成为绑定 Bot 使用的方法。</span>
              </div>
            ) : null}

            <div className="cs-skillContentHead">
              <span className="cs-sectionLabel">{draftChanged ? `当前草稿文件夹（待发布）· ${draftFiles.length} 个文件` : `Skill 文件夹 · ${draftFiles.length} 个文件`}</span>
              <span className="cs-fieldHint">只读 · 修改请让 Agent 迭代，由它保存回草稿</span>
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
                  <span className="cs-skillFileKind">{activePath === 'SKILL.md' ? 'YAML frontmatter + Markdown' : '文本文件'}</span>
                </div>
                <pre className="cs-skillReadonly" aria-label={`Skill 文件 ${activePath}`}>{activeFile?.content ?? '（空）'}</pre>
              </div>
            </div>

            <div className="cs-versionList" aria-label="Skill 版本">
              {sortedVersions.map(version => (
                <div className={`cs-versionItem${version.version === selected.stableVersion ? ' cs-versionItem--current' : ''}`} key={version.version}>
                  <span className="cs-versionNum">v{version.version}</span>
                  <div className="cs-versionBody">
                    <div className="cs-versionNote">{version.note || '发布版本'}</div>
                    <div className="cs-versionTime">{relativeTime(version.createdAt)} · {version.files.length} 个文件</div>
                  </div>
                  {version.version === selected.stableVersion ? <Badge tone="success">当前 stable</Badge> : null}
                </div>
              ))}
            </div>
          </section>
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
            message="删除后不能恢复，绑定了它的 Bot 也会失去这项 Skill。"
            onCancel={() => setDeleteTarget(null)}
            onConfirm={() => { void remove(deleteTarget); }}
          />
        ) : null}
      </div>
    );
  }

  function SkillCompareModal({ skill, onClose, runAction }: any) {
    const versions = [...skill.versions].sort((a: any, b: any) => b.version - a.version);
    const draftDiffers = isSkillDraftChanged(skill);
    const fallbackB = draftDiffers ? 'draft' : (versions.find((version: any) => version.version !== skill.stableVersion)?.version ?? 'draft');
    const [testInput, setTestInput] = useState('');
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
        const response = await runAction ? await runAction('model.catalog') : null;
        if (!alive) return;
        const raw = response?.result;
        const data = raw && typeof raw.available === 'boolean' && Array.isArray(raw.providers)
          ? raw
          : { available: false, providers: [], default: null, failures: Array.isArray(raw?.failures) ? raw.failures : [] };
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
      if (response) onClose();
      else setSaving(false);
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
            placeholder="用自然语言描述这个渠道的读者、表达习惯、结构与注意事项。这段文字会进入任务书会话与执行会话的渠道上下文。"
            style={{ minHeight: 190 }}
          />
          <span className="cs-fieldHint">纯自然语言进入 Agent 上下文，不做数字校验。</span>
        </label>
      </Modal>
    );
  }

  function CapabilitiesPage({ snapshot, runAction }: any) {
    const channels = (snapshot.channels ?? []) as ChannelPack[];
    const settings = snapshot.settings ?? { textModel: null };
    const [textOpen, setTextOpen] = useState(false);
    const [editingChannel, setEditingChannel] = useState(undefined as ChannelPack | null | undefined);

    return (
      <div className="cs-page cs-modelsPage">
        <PageHeading
          eyebrow="运行配置"
          title="模型与渠道"
          subtitle="模型决定由谁思考；渠道把平台的读者、结构与表达习惯交给 Agent。"
        />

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
          <div className="cs-flowScope">任务书、执行与 Skill A/B 都使用这个模型。凭据由 DSH 提供，雕龙阁不保存密钥。</div>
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
              const canDelete = channels.length > 1 && Boolean(runAction);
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
                        title={channels.length <= 1 ? '至少保留一个渠道' : '删除渠道'}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </div>
                  <p className="cs-channelContext">{channel.context}</p>
                  <div className="cs-channelFoot">
                    <span>r{channel.revision}{channel.updatedAt ? ` · ${relativeTime(channel.updatedAt)}` : ''}</span>
                    <span className="cs-chip cs-chip--sm">作为自然语言上下文</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {textOpen ? (
          <TextModelModal current={settings.textModel} onClose={() => setTextOpen(false)} runAction={runAction} />
        ) : null}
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
    CapabilitiesPage,
    RoleEditorModal,
    SkillCompareModal,
    TextModelModal,
    ChannelEditorModal,
    ConfirmDialog,
  };
}
