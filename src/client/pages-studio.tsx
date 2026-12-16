import type { ChannelPack, ModelProfile, RoleProfile, Run, Skill } from '../shared/types';
import { MODEL_CAPABILITY_LABEL, RUN_STATUS, diffSummary, relativeTime } from './format';

const FLOW_STEPS = [
  { id: 'research', title: '拆解选题', roleId: 'role-researcher', desc: '把简报拆成核心判断与来源卡。' },
  { id: 'master', title: '母稿起草', roleId: 'role-editor', desc: '搭出场景、方法与验证三层结构。' },
  { id: 'adapt', title: '渠道改写', roleId: 'role-writer', desc: '按每个平台的规则重写，不直接截短。' },
  { id: 'review', title: '自动审稿', roleId: 'role-reviewer', desc: '硬问题阻塞，建议只做提醒。' },
  { id: 'confirm', title: '人工确认', human: true, desc: '确认绑定当前版本；修改后确认失效。' },
  { id: 'export', title: '导出内容包', human: true, desc: '带上确认人、版本号与内容哈希。' },
];

export function createStudioPages(React: any, core: any) {
  const { useState } = React;
  const {
    Icon,
    Badge,
    RoleAvatar,
    ChannelChip,
    PageHeading,
    Modal,
    channelFor,
    stableContentOf,
    isSkillDraftChanged,
  } = core;

  function roleName(roles: RoleProfile[], id: string | undefined): string {
    return roles.find(role => role.id === id)?.name ?? '未绑定岗位';
  }

  function FlowsPage({ snapshot, onOpenProject, onNewProject }: any) {
    const runs = [...(snapshot.runs as Run[])].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    return (
      <div className="cs-page">
        <PageHeading
          eyebrow="生产方式"
          title="创作流"
          subtitle="一条标准的内容生产流：拆题、母稿、渠道、审稿，最后由你确认并导出。步骤状态由内容状态派生，不是后台任务调度；岗位与 Skill 配置不参与本地模板生成。"
          actions={(
            <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
              <Icon name="plus" size={16} /> 新建选题
            </button>
          )}
        />

        <section className="cs-flowHero" aria-label="标准内容生产流">
          <div className="cs-flowHeroHead">
            <div>
              <div className="cs-eyebrow">标准模板</div>
              <div className="cs-flowHeroTitle">标准内容生产流</div>
              <div className="cs-flowHeroDesc">适合“一篇母稿 → 多渠道适配”的日常生产。任何一步都可以回到内容详情里直接编辑，再继续往下走。</div>
            </div>
            <button type="button" className="cs-btn" onClick={onNewProject}>
              <Icon name="plus" size={15} /> 用这个模板新建内容
            </button>
          </div>
          <div className="cs-flowStages">
            {FLOW_STEPS.map((step, index) => (
              <div className={`cs-flowStage${step.human ? ' cs-flowStage--human' : ''}`} key={step.id}>
                <span className="cs-flowStageNum">{index + 1}</span>
                <div className="cs-flowStageTitle">{step.title}</div>
                <div className="cs-flowStageRole">
                  {step.human ? '你 · 人工闸门' : roleName(snapshot.roles, step.roleId)}
                </div>
                <div className="cs-flowStageDesc">{step.desc}</div>
              </div>
            ))}
          </div>
        </section>

        <div className="cs-sectionHead" style={{ marginTop: 25 }}>
          <div>
            <div className="cs-sectionTitle">最近运行</div>
            <div className="cs-sectionSub">{runs.length} 条运行记录 · 步骤状态与内容详情保持同步</div>
          </div>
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
                        <span>{run.id}</span>
                        <span>·</span>
                        <span>更新于 {relativeTime(run.updatedAt)}</span>
                        {project ? (
                          <>
                            <span>·</span>
                            <span>{project.channelIds.length} 个渠道</span>
                          </>
                        ) : null}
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
                  <div className="cs-runFoot">
                    <span className="cs-metaText">{meta.hint}</span>
                    {project ? (
                      <button type="button" className="cs-linkBtn" onClick={() => onOpenProject(run.projectId)}>
                        打开内容 <Icon name="arrowRight" size={13} />
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="flow" size={22} /></span>
            <div className="cs-emptyTitle">还没有运行记录</div>
            <div className="cs-emptyText">新生成一篇内容时，会自动创建一条带步骤状态的运行记录。</div>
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

    return (
      <div className="cs-page">
        <PageHeading
          eyebrow="生产角色"
          title="岗位"
          subtitle="岗位定义职责边界、可用的 Skill 与工具。每次修改都会产生新 revision；当前版本只保存配置，本地模板引擎不会读取岗位参与生成。"
          actions={(
            <button type="button" className="cs-btn cs-btn--primary" onClick={() => setEditing(null)}>
              <Icon name="plus" size={16} /> 新建岗位
            </button>
          )}
        />
        {roles.length ? (
          <div className="cs-roleGrid">
            {roles.map(role => (
              <article className="cs-roleCard" key={role.id}>
                <div className="cs-roleHead">
                  <RoleAvatar role={role} size="role" />
                  <div>
                    <div className="cs-roleName">{role.name}</div>
                    <div className="cs-roleTagline">{role.tagline || '还没有岗位标签'}</div>
                  </div>
                </div>
                <div className="cs-roleDesc">{role.description || '还没有岗位说明。'}</div>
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
                <div className="cs-roleMeta">
                  {role.tools.slice(0, 2).map(tool => <span className="cs-chip cs-chip--sm" key={tool}>{tool}</span>)}
                  {role.tools.length > 2 ? <span className="cs-chip cs-chip--sm">+{role.tools.length - 2}</span> : null}
                </div>
                <div className="cs-roleFooter">
                  <span className="cs-roleRevision">v{role.revision} · {relativeTime(role.updatedAt)}</span>
                  <button type="button" className="cs-btn cs-btn--sm" onClick={() => setEditing(role)}>
                    <Icon name="edit" size={13} /> 编辑
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="role" size={22} /></span>
            <div className="cs-emptyTitle">还没有岗位</div>
            <div className="cs-emptyText">给自己配一个主编岗位，先把一条内容生产流跑起来。</div>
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
            onClose={() => setEditing(undefined)}
            runAction={runAction}
          />
        ) : null}
      </div>
    );
  }

  function RoleEditorModal({ role, skills, onClose, runAction }: any) {
    const [name, setName] = useState(role?.name ?? '');
    const [tagline, setTagline] = useState(role?.tagline ?? '');
    const [description, setDescription] = useState(role?.description ?? '');
    const [instructions, setInstructions] = useState(role?.instructions ?? '');
    const [selectedSkills, setSelectedSkills] = useState(role?.skillIds ?? []);
    const [tools, setTools] = useState((role?.tools ?? []).join('\n'));
    const [working, setWorking] = useState(false);

    function toggleSkill(id: string) {
      setSelectedSkills(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
    }

    async function submit() {
      if (working || !name.trim()) return;
      setWorking(true);
      const payload: Record<string, unknown> = {
        name,
        tagline,
        description,
        instructions,
        skillIds: selectedSkills,
        tools: tools.split(/[\n,，]+/).map(item => item.trim()).filter(Boolean),
      };
      if (role) payload.id = role.id;
      const response = await runAction('role.save', payload, role ? '岗位已更新为新 revision。' : '岗位已创建。');
      if (response) onClose();
      else setWorking(false);
    }

    return (
      <Modal
        title={role ? `编辑岗位 · ${role.name}` : '新建岗位'}
        subtitle="写清职责和边界，比堆很多工具更重要。保存时会生成新的岗位 revision。"
        onClose={onClose}
        onSubmit={submit}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose} disabled={working}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={working || !name.trim()}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="check" size={15} />}
              {working ? '正在保存…' : '保存岗位'}
            </button>
          </>
        )}
      >
        <div className="cs-formGrid">
          <label className="cs-field">
            <span className="cs-fieldLabel">岗位名称</span>
            <input className="cs-input" value={name} onChange={(event: any) => setName(event.target.value)} placeholder="例如：主编" aria-label="岗位名称" />
          </label>
          <label className="cs-field">
            <span className="cs-fieldLabel">一句话职责</span>
            <input className="cs-input" value={tagline} onChange={(event: any) => setTagline(event.target.value)} placeholder="定角度、搭骨架、写母稿" aria-label="岗位标签" />
          </label>
        </div>
        <label className="cs-field">
          <span className="cs-fieldLabel">岗位说明</span>
          <textarea className="cs-textarea" value={description} onChange={(event: any) => setDescription(event.target.value)} placeholder="这个岗位负责什么，不负责什么？" aria-label="岗位说明" style={{ minHeight: 76 }} />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">工作指令</span>
          <textarea className="cs-textarea" value={instructions} onChange={(event: any) => setInstructions(event.target.value)} placeholder="每一行一条可执行的边界或规则。" aria-label="岗位指令" style={{ minHeight: 105 }} />
          <span className="cs-fieldHint">指令是岗位 revision 的一部分。正式运行前会编译成受控的角色上下文。</span>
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
        <label className="cs-field">
          <span className="cs-fieldLabel">工具白名单（每行一个）</span>
          <textarea className="cs-textarea" value={tools} onChange={(event: any) => setTools(event.target.value)} placeholder={'母稿编辑\n来源卡\n版本对比'} aria-label="岗位工具" style={{ minHeight: 86 }} />
        </label>
      </Modal>
    );
  }

  function SkillsPage({ snapshot, runAction }: any) {
    const skills = snapshot.skills as Skill[];
    const initial = skills[0] ?? null;
    const [selectedId, setSelectedId] = useState(initial?.id ?? null);
    const [text, setText] = useState(initial?.draft ?? '');
    const [debugOpen, setDebugOpen] = useState(false);

    const selected = skills.find(skill => skill.id === selectedId) ?? skills[0] ?? null;

    if (!selected) {
      return (
        <div className="cs-page">
          <PageHeading eyebrow="可复用能力" title="Skill" subtitle="把可复用的写法、审稿口径和渠道规则沉淀下来。" />
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="skill" size={22} /></span>
            <div className="cs-emptyTitle">还没有 Skill</div>
            <div className="cs-emptyText">Skill 会在后续版本里由插件提供，当前版本没有可编辑的 Skill。</div>
          </div>
        </div>
      );
    }

    const stable = stableContentOf(selected);
    const draftChanged = isSkillDraftChanged(selected);
    const unsaved = text.trim() !== selected.draft.trim();
    const diff = diffSummary(stable, text);
    const canPublish = !unsaved && selected.draft.trim() !== stable.trim();
    const sampleDefault = snapshot.projects.find((project: any) => project.brief?.trim())?.brief?.slice(0, 180)
      ?? '请用三个要点说明：为什么要给 Skill 发版本？';

    function selectSkill(skill: Skill) {
      setSelectedId(skill.id);
      setText(skill.draft);
      setDebugOpen(false);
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

    return (
      <div className="cs-page">
        <PageHeading
          eyebrow="可复用能力"
          title="Skill"
          subtitle="草稿与 stable 分开管理；stable 只在发布时移动。当前本地引擎不读取 Skill 配置；本地预览只统计当前编辑内容的字符与列表项，不调用模型。"
        />
        <div className="cs-skillLayout">
          <aside className="cs-skillList" aria-label="Skill 列表">
            {skills.map(skill => (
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
                  {unsaved ? <Badge tone="warning">有未保存改动</Badge> : null}
                </div>
              </div>
              <div className="cs-editorActions">
                <button type="button" className="cs-btn cs-btn--sm" onClick={() => setDebugOpen(true)}>
                  <Icon name="play" size={13} /> 本地预览
                </button>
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
                  className="cs-btn cs-btn--sm cs-btn--primary"
                  onClick={saveDraft}
                  disabled={!unsaved}
                  title={unsaved ? '保存草稿，不影响 stable' : '没有未保存的草稿改动'}
                >
                  <Icon name="edit" size={13} /> 保存草稿
                </button>
                <button
                  type="button"
                  className="cs-btn cs-btn--sm cs-btn--primary"
                  onClick={publish}
                  disabled={!canPublish}
                  title={!canPublish ? (unsaved ? '先保存草稿，再发布 stable' : '草稿与 stable 一致，无需发布') : '发布为新的 stable 版本'}
                >
                  <Icon name="shield" size={13} /> 发布 stable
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
              <span className="cs-fieldHint">当前本地模板引擎不读取 Skill 配置；发布或回滚只更新这里的配置，不影响初稿生成或审稿。本地预览统计当前编辑内容（含未保存改动），不写入项目。</span>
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
          <SkillDebugModal
            key={selected.id}
            skill={selected}
            sampleDefault={sampleDefault}
            content={text}
            onClose={() => setDebugOpen(false)}
            runAction={runAction}
          />
        ) : null}
      </div>
    );
  }

  function SkillDebugModal({ skill, sampleDefault, content, onClose, runAction }: any) {
    const [sample, setSample] = useState(sampleDefault || '');
    const [result, setResult] = useState(null);
    const [working, setWorking] = useState(false);

    async function run() {
      if (working) return;
      setWorking(true);
      const payload: Record<string, unknown> = { skillId: skill.id, sample };
      if (typeof content === 'string') payload.content = content;
      const response = await runAction('skill.debug', payload);
      if (response) setResult(response.result);
      setWorking(false);
    }

    return (
      <Modal
        title={`本地预览 · ${skill.name}`}
        subtitle="预览只读取 Skill 文本与样例输入，做字符与列表项统计；不判断可读性或内容质量，不调用模型，也不写入项目或生成导出文件。"
        onClose={onClose}
        onSubmit={run}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose}>关闭</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={working}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="play" size={14} />}
              {working ? '正在预览…' : result ? '重新预览' : '运行本地预览'}
            </button>
          </>
        )}
      >
        <div className="cs-callout">
          <span className="cs-calloutIcon"><Icon name="info" size={16} /></span>
          <div>
            <div className="cs-calloutTitle">离线预览 ≠ 真实模型调试</div>
            <div className="cs-calloutText">这里只统计当前编辑内容的字符数与以「-」开头的列表项，不判断可读性或内容质量，也不展示供应商推理。真实 DSH 会话调试尚未接入。</div>
          </div>
        </div>
        <label className="cs-field">
          <span className="cs-fieldLabel">样例输入</span>
          <textarea
            className="cs-textarea"
            value={sample}
            onChange={(event: any) => setSample(event.target.value)}
            aria-label="调试样例输入"
            style={{ minHeight: 110 }}
          />
        </label>
        {result ? (
          <>
            <div className="cs-debugTrace">
              {(result.trace ?? []).map((step: any, index: number) => (
                <div className="cs-debugStep" key={index}>
                  <span className="cs-debugStepNum">{index + 1}</span>
                  <div>
                    <div className="cs-debugStepTitle">{step.step}</div>
                    <div className="cs-debugStepText">{step.detail}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="cs-debugOutput">{result.output}</div>
          </>
        ) : (
          <p className="cs-modalText">点击「运行本地预览」查看统计结果。所有动作只在本机完成，不调用模型。</p>
        )}
      </Modal>
    );
  }

  function CapabilitiesPage({ snapshot }: any) {
    const models = snapshot.models as ModelProfile[];
    const channels = snapshot.channels as ChannelPack[];
    const modelIcon = (capability: string) => capability === 'text' ? 'sparkle' : capability === 'image' ? 'image' : capability === 'video' ? 'video' : 'capability';
    const statusMeta = (status: string) => status === 'ready'
      ? { label: '已就绪', tone: 'success' }
      : status === 'preview' ? { label: '预览', tone: 'warning' } : { label: '未连接', tone: 'neutral' };

    return (
      <div className="cs-page">
        <PageHeading
          eyebrow="运行基础"
          title="模型与渠道"
          subtitle="能力槽位回答「用什么生成」，渠道规则回答「按什么约束生成」。当前版本的初稿由本地引擎完成，图片与视频槽位暂未连接。"
        />
        <div className="cs-callout">
          <span className="cs-calloutIcon"><Icon name="info" size={16} /></span>
          <div>
            <div className="cs-calloutTitle">这一版不会产生外部模型费用</div>
            <div className="cs-calloutText">文字初稿、渠道改写与确定性审稿都使用 Studio 本地引擎。图片和视频能力槽只是预留位置，不会发起任何生成任务。</div>
          </div>
        </div>

        <div className="cs-capSection">
          <div className="cs-sectionHead">
            <div>
              <div className="cs-sectionTitle">生成能力</div>
              <div className="cs-sectionSub">{models.length} 个能力槽位 · 文本可用，其余等待接入</div>
            </div>
          </div>
          <div className="cs-capGrid">
            {models.map(model => {
              const meta = statusMeta(model.status);
              const tone = model.status === 'ready' ? 'var(--cs-brand)' : 'var(--cs-idle)';
              return (
                <article className="cs-modelCard" key={model.id}>
                  <div className="cs-modelHead">
                    <span className="cs-modelIcon" style={{ '--cs-tone': tone } as any}>
                      <Icon name={modelIcon(model.capability)} size={18} />
                    </span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <div className="cs-modelName">{model.name}</div>
                  <div className="cs-modelProvider">{model.provider} · {MODEL_CAPABILITY_LABEL[model.capability] ?? model.capability}</div>
                  <div className="cs-modelDesc">{model.description}</div>
                  <div className="cs-modelNote">{model.note}</div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="cs-capSection">
          <div className="cs-sectionHead">
            <div>
              <div className="cs-sectionTitle">渠道规则</div>
              <div className="cs-sectionSub">{channels.length} 个渠道包 · 自动审稿直接读取这些限制</div>
            </div>
          </div>
          <div className="cs-channelGrid">
            {channels.map(channel => (
              <article className="cs-channelCard" key={channel.id} style={{ '--cs-tone': channel.color } as any}>
                <div className="cs-channelHead">
                  <div>
                    <div className="cs-channelName">{channel.name}</div>
                    <div className="cs-channelFormat">{channel.format} · {channel.tagline}</div>
                  </div>
                  <ChannelChip channel={channel} small />
                </div>
                <div className="cs-channelDesc">{channel.description}</div>
                <ul className="cs-ruleList">
                  {channel.ruleLines.map(line => <li className="cs-ruleItem" key={line}>{line}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return {
    FlowsPage,
    RolesPage,
    SkillsPage,
    CapabilitiesPage,
    RoleEditorModal,
    SkillDebugModal,
    FLOW_STEPS,
  };
}
