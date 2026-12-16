import type { Project, ProjectStatus } from '../shared/types';
import type { RunAction } from './types';
import {
  errorCount,
  issueBadge,
  previewText,
  relativeTime,
  statusOf,
  warningCount,
  stageIndex,
} from './format';

const ACTIVITY_ICON: Record<string, string> = {
  project: 'file',
  review: 'shield',
  approval: 'check',
  export: 'download',
  skill: 'skill',
  role: 'role',
};

const ACTIVITY_TONE: Record<string, string> = {
  project: 'var(--cs-brand)',
  review: 'var(--cs-warn)',
  approval: 'var(--cs-success)',
  export: 'var(--cs-success)',
  skill: 'var(--cs-brand)',
  role: 'var(--cs-brand)',
};

export function createContentPages(React: any, core: any) {
  const { useState, useEffect } = React;
  const {
    Icon,
    StatusBadge,
    Badge,
    ChannelChip,
    ScoreRing,
    ProjectMiniRow,
    ProjectRowBig,
    PageHeading,
    Modal,
    channelFor,
  } = core;

  const STATUS_FILTERS: Array<{ value: 'all' | ProjectStatus; label: string }> = [
    { value: 'all', label: '全部' },
    { value: 'in_review', label: '待确认' },
    { value: 'needs_changes', label: '待修改' },
    { value: 'approved', label: '已确认' },
    { value: 'exported', label: '已导出' },
    { value: 'idea', label: '待生成' },
  ];

  function OverviewPage({ snapshot, onOpenProject, onNavigate, onNewProject }: any) {
    const projects = snapshot.projects as Project[];
    const sorted = [...projects].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    const waiting = projects.filter(project => project.status === 'in_review');
    const needs = projects.filter(project => project.status === 'needs_changes');
    const approved = projects.filter(project => project.status === 'approved');
    const exported = projects.filter(project => project.status === 'exported');
    const pendingSkills = snapshot.skills.filter(core.isSkillDraftChanged).length;
    const pendingTotal = waiting.length + needs.length;
    const channelIds = new Set<string>();
    for (const project of projects) for (const id of project.channelIds) channelIds.add(id);

    const metrics = [
      {
        label: '待处理内容',
        value: pendingTotal,
        sub: `${waiting.length} 篇待确认 · ${needs.length} 篇待修改`,
        icon: 'clock',
        tone: pendingTotal ? 'var(--cs-warn)' : 'var(--cs-success)',
      },
      {
        label: '已确认',
        value: approved.length + exported.length,
        sub: `${exported.length} 个导出包已生成`,
        icon: 'shield',
        tone: 'var(--cs-success)',
      },
      {
        label: '全部选题',
        value: projects.length,
        sub: `覆盖 ${channelIds.size} 个渠道`,
        icon: 'file',
        tone: 'var(--cs-brand)',
      },
      {
        label: 'Skill 待发布',
        value: pendingSkills,
        sub: pendingSkills ? '草稿改动待发布到 stable' : '草稿与 stable 一致',
        icon: 'skill',
        tone: pendingSkills ? 'var(--cs-warn)' : 'var(--cs-success)',
      },
    ];

    const tasks: any[] = [];
    if (waiting.length) {
      tasks.push({
        id: 'waiting',
        icon: 'shield',
        tone: 'var(--cs-warn)',
        title: `${waiting.length} 篇内容等待你确认`,
        sub: '自动校验已通过，确认之后才能导出。',
        onClick: () => onOpenProject(waiting[0].id),
      });
    }
    if (needs.length) {
      tasks.push({
        id: 'needs',
        icon: 'alert',
        tone: 'var(--cs-error)',
        title: `${needs.length} 篇内容需要修改`,
        sub: '先解决硬问题，重新审稿后再确认。',
        onClick: () => onOpenProject(needs[0].id),
      });
    }
    if (pendingSkills) {
      tasks.push({
        id: 'skills',
        icon: 'skill',
        tone: 'var(--cs-brand)',
        title: `${pendingSkills} 个 Skill 草稿待发布`,
        sub: '草稿改动不会影响 stable，发布前可以本地预览。',
        onClick: () => onNavigate('skills'),
      });
    }
    if (approved.length) {
      tasks.push({
        id: 'approved',
        icon: 'download',
        tone: 'var(--cs-success)',
        title: `${approved.length} 篇已确认可导出`,
        sub: '导出包会记录确认人、版本与内容哈希。',
        onClick: () => onOpenProject(approved[0].id),
      });
    }

    const heroProject = waiting[0] ?? needs[0];

    return (
      <div className="cs-page">
        <section className="cs-hero" aria-label="工作台总览">
          <div className="cs-heroGlow cs-heroGlow--one" />
          <div className="cs-heroGlow cs-heroGlow--two" />
          <div className="cs-heroMain">
            <span className="cs-heroKicker"><Icon name="sparkle" size={13} /> 本地优先 · 内容闭环</span>
            <h1 className="cs-heroTitle">把一个好选题，<br />走完整个流程。</h1>
            <p className="cs-heroText">
              从项目简报、母稿到渠道稿，再到自动审稿、人工确认与导出包，每一步都在同一个工作台里留下痕迹。
              当前初稿由 Studio 本地引擎生成，可随时改写。
            </p>
            <div className="cs-heroActions">
              <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
                <Icon name="plus" size={16} /> 新建选题
              </button>
              {heroProject ? (
                <button type="button" className="cs-btn" onClick={() => onOpenProject(heroProject.id)}>
                  {heroProject.status === 'needs_changes' ? '先去修改' : '继续待确认内容'} <Icon name="arrowRight" size={15} />
                </button>
              ) : (
                <button type="button" className="cs-btn" onClick={() => onNavigate('content')}>
                  浏览内容库 <Icon name="arrowRight" size={15} />
                </button>
              )}
            </div>
            <div className="cs-heroTeam">
              <div className="cs-avatarStack">
                {snapshot.roles.slice(0, 4).map((role: any) => <core.RoleAvatar key={role.id} role={role} />)}
              </div>
              <span>{snapshot.roles.length} 个岗位 · {snapshot.skills.length} 个 Skill 已配置（仅作配置，不参与初稿生成）</span>
            </div>
          </div>
          <aside className="cs-heroPanel" aria-label="等待处理概览">
            <div className="cs-heroPanelLabel">等待你</div>
            <div className="cs-heroPanelValue">{pendingTotal}</div>
            <div className="cs-heroPanelText">
              {waiting.length
                ? `${waiting.length} 篇待确认${needs.length ? `，${needs.length} 篇待修改` : ''}。`
                : needs.length
                  ? `${needs.length} 篇内容正在等待修改。`
                  : '当前没有待处理内容，可以从一个新选题开始。'}
            </div>
            <div className="cs-heroPanelBtns">
              <button type="button" className="cs-btn cs-btn--subtle cs-btn--sm cs-heroPanelBtn" onClick={() => onNavigate('flows')}>
                查看创作流 <Icon name="arrowRight" size={14} />
              </button>
            </div>
          </aside>
        </section>

        <section className="cs-metrics" aria-label="关键数据">
          {metrics.map(metric => (
            <div className="cs-metric" key={metric.label}>
              <span className="cs-metricIcon" style={{ '--cs-tone': metric.tone } as any}>
                <Icon name={metric.icon} size={18} />
              </span>
              <div className="cs-metricBody">
                <div className="cs-metricLabel">{metric.label}</div>
                <div className="cs-metricValue">{metric.value}</div>
                <div className="cs-metricSub">{metric.sub}</div>
              </div>
            </div>
          ))}
        </section>

        <div className="cs-dashboardGrid">
          <div className="cs-stack">
            <section className="cs-card" aria-label="内容流水线">
              <div className="cs-cardHeader">
                <div className="cs-cardTitleGroup">
                  <div className="cs-cardTitle">内容流水线</div>
                  <div className="cs-cardSub">从简报一路走到导出包，接着上次停下的地方继续。</div>
                </div>
                <button type="button" className="cs-linkBtn" onClick={() => onNavigate('content')}>
                  查看全部 <Icon name="arrowRight" size={13} />
                </button>
              </div>
              {sorted.length ? (
                <div className="cs-pipelineList">
                  {sorted.slice(0, 4).map((project: Project) => (
                    <ProjectMiniRow key={project.id} project={project} channels={snapshot.channels} onOpen={onOpenProject} />
                  ))}
                </div>
              ) : (
                <div className="cs-empty">
                  <span className="cs-emptyIcon"><Icon name="pen" size={21} /></span>
                  <div className="cs-emptyTitle">这里还没有内容</div>
                  <div className="cs-emptyText">从一个具体的选题简报开始，工作台会帮你生成母稿、渠道稿，再走完审稿与确认。</div>
                  <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
                    <Icon name="plus" size={15} /> 新建第一篇内容
                  </button>
                </div>
              )}
            </section>

            <section className="cs-card" aria-label="最近动态">
              <div className="cs-cardHeader">
                <div className="cs-cardTitleGroup">
                  <div className="cs-cardTitle">最近动态</div>
                  <div className="cs-cardSub">审稿、确认与导出的每一步都有记录。</div>
                </div>
              </div>
              {snapshot.activities.length ? (
                <div className="cs-activityList">
                  {snapshot.activities.slice(0, 6).map((activity: any) => {
                    const tone = ACTIVITY_TONE[activity.kind] ?? 'var(--cs-brand)';
                    const content = (
                      <>
                        <span className="cs-activityDot" style={{ '--cs-tone': tone } as any}>
                          <Icon name={ACTIVITY_ICON[activity.kind] ?? 'file'} size={14} />
                        </span>
                        <span className="cs-activityBody">
                          <span className="cs-activityText">{activity.text}</span>
                          <span className="cs-activityTime">{relativeTime(activity.at)}</span>
                        </span>
                      </>
                    );
                    return activity.projectId && snapshot.projects.some((project: Project) => project.id === activity.projectId) ? (
                      <button
                        type="button"
                        className="cs-activity"
                        key={activity.id}
                        onClick={() => onOpenProject(activity.projectId)}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className="cs-activity" key={activity.id}>{content}</div>
                    );
                  })}
                </div>
              ) : (
                <div className="cs-empty">
                  <span className="cs-emptyIcon"><Icon name="clock" size={21} /></span>
                  <div className="cs-emptyTitle">还没有动态</div>
                  <div className="cs-emptyText">生成第一篇初稿后，这里会出现审稿与确认记录。</div>
                </div>
              )}
            </section>
          </div>

          <div className="cs-stack">
            <section className="cs-card" aria-label="需要你处理">
              <div className="cs-cardHeader">
                <div className="cs-cardTitleGroup">
                  <div className="cs-cardTitle">需要你处理</div>
                  <div className="cs-cardSub">按下一步的先后排好，不需要找入口。</div>
                </div>
              </div>
              {tasks.length ? (
                <div className="cs-taskList">
                  {tasks.map(task => (
                    <button type="button" className="cs-task" key={task.id} onClick={task.onClick}>
                      <span className="cs-taskIcon" style={{ '--cs-tone': task.tone } as any}>
                        <Icon name={task.icon} size={17} />
                      </span>
                      <span className="cs-taskBody">
                        <span className="cs-taskTitle">{task.title}</span>
                        <span className="cs-taskSub">{task.sub}</span>
                      </span>
                      <span className="cs-taskArrow"><Icon name="chevronRight" size={15} /></span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="cs-empty">
                  <span className="cs-emptyIcon"><Icon name="check" size={21} /></span>
                  <div className="cs-emptyTitle">当前没有待处理事项</div>
                  <div className="cs-emptyText">可以继续编辑已有内容，或开启一个新选题。</div>
                  <button type="button" className="cs-btn" onClick={onNewProject}>
                    <Icon name="plus" size={15} /> 新建选题
                  </button>
                </div>
              )}
            </section>

            <section className="cs-card cs-card--tinted" aria-label="工作区说明">
              <div className="cs-cardHeader">
                <div className="cs-cardTitleGroup">
                  <div className="cs-cardTitle">怎么走完这个闭环？</div>
                  <div className="cs-cardSub">四个动作，缺一不可。</div>
                </div>
              </div>
              <div className="cs-taskList">
                {[
                  ['01', '先写清楚简报', '标题、对象和一个可验证的角度。'],
                  ['02', '生成本地初稿', '母稿与渠道稿可以逐字改写。'],
                  ['03', '过自动审稿', '硬问题会拦住确认，建议只提醒。'],
                  ['04', '人工确认再导出', '确认绑定当前版本，修改会失效。'],
                ].map(([num, title, sub]) => (
                  <div className="cs-task" key={num} style={{ cursor: 'default' }}>
                    <span className="cs-flowStageNum">{num}</span>
                    <span className="cs-taskBody">
                      <span className="cs-taskTitle">{title}</span>
                      <span className="cs-taskSub">{sub}</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  function ContentListPage({ snapshot, onOpenProject, onNewProject }: any) {
    const projects = snapshot.projects as Project[];
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const normalized = query.trim().toLowerCase();
    const counts: Record<string, number> = { all: projects.length };
    for (const option of STATUS_FILTERS) {
      if (option.value !== 'all') counts[option.value] = projects.filter(project => project.status === option.value).length;
    }
    const visible = projects
      .filter(project => (filter === 'all' || project.status === filter)
        && (!normalized || `${project.title}\n${project.brief}\n${project.angle}`.toLowerCase().includes(normalized)))
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

    return (
      <div className="cs-page">
        <PageHeading
          eyebrow="内容资产"
          title="内容库"
          subtitle="每个选题都有状态、渠道与可继续编辑的版本。确认前先看审稿结果，确认后才可导出。"
          actions={(
            <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
              <Icon name="plus" size={16} /> 新建选题
            </button>
          )}
        />
        <div className="cs-filterBar">
          <div className="cs-searchBox">
            <span className="cs-searchIcon"><Icon name="search" size={15} /></span>
            <input
              className="cs-searchInput"
              type="search"
              value={query}
              onChange={(event: any) => setQuery(event.target.value)}
              placeholder="搜索标题、简报或角度…"
              aria-label="搜索内容"
            />
          </div>
          <div className="cs-filterPills" role="group" aria-label="按状态筛选">
            {STATUS_FILTERS.map(option => (
              <button
                type="button"
                key={option.value}
                className={`cs-filterPill${filter === option.value ? ' cs-filterPill--active' : ''}`}
                onClick={() => setFilter(option.value)}
                aria-pressed={filter === option.value}
              >
                {option.label} <span className="cs-filterCount">{counts[option.value] ?? 0}</span>
              </button>
            ))}
          </div>
        </div>

        {visible.length ? (
          <section className="cs-projectList" aria-label="内容列表">
            {visible.map((project: Project) => (
              <ProjectRowBig key={project.id} project={project} channels={snapshot.channels} onOpen={onOpenProject} />
            ))}
          </section>
        ) : projects.length ? (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="search" size={21} /></span>
            <div className="cs-emptyTitle">没有找到匹配的内容</div>
            <div className="cs-emptyText">换一个关键词，或者清空筛选条件。</div>
            <button
              type="button"
              className="cs-btn"
              onClick={() => { setFilter('all'); setQuery(''); }}
            >
              清除筛选
            </button>
          </div>
        ) : (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="file" size={21} /></span>
            <div className="cs-emptyTitle">内容库还是空的</div>
            <div className="cs-emptyText">新建一个选题，用 Studio 本地引擎生成第一版母稿与渠道稿。</div>
            <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
              <Icon name="plus" size={15} /> 新建第一篇内容
            </button>
          </div>
        )}
      </div>
    );
  }

  function NewProjectModal({ snapshot, onClose, onCreated, runAction }: any) {
    const channels = snapshot.channels as any[];
    const defaultChannels = channels.some(channel => channel.id === 'xiaohongshu')
      ? ['xiaohongshu']
      : channels[0] ? [channels[0].id] : [];
    const [title, setTitle] = useState('');
    const [brief, setBrief] = useState('');
    const [angle, setAngle] = useState('');
    const [selected, setSelected] = useState(defaultChannels);
    const [working, setWorking] = useState(false);

    function toggleChannel(id: string) {
      setSelected(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
    }

    async function submit() {
      if (working) return;
      if (!title.trim()) return;
      if (!selected.length) return;
      setWorking(true);
      const created: any = await runAction('project.create', {
        title,
        brief,
        angle,
        channelIds: selected,
      });
      if (!created) {
        setWorking(false);
        return;
      }
      const projectId = created.result?.projectId;
      if (!projectId) {
        setWorking(false);
        return;
      }
      await runAction('project.generate', { projectId }, '初稿已生成，等待你确认。');
      onCreated(projectId);
    }

    return (
      <Modal
        title="新建选题"
        subtitle="先把简报写清楚。工作台会用本地模板生成一版母稿与渠道初稿，不调用模型；之后每一步都可以编辑。"
        onClose={onClose}
        onSubmit={submit}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose} disabled={working}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={working || !title.trim() || !selected.length}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="sparkle" size={15} />}
              {working ? '正在生成初稿…' : '创建并生成初稿'}
            </button>
          </>
        )}
      >
        <label className="cs-field">
          <span className="cs-fieldLabel">标题</span>
          <input
            className="cs-input"
            value={title}
            maxLength={120}
            onChange={(event: any) => setTitle(event.target.value)}
            placeholder="例如：为什么内容团队开始给 Skill 发版本"
            aria-label="选题标题"
          />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">内容简报</span>
          <textarea
            className="cs-textarea"
            value={brief}
            onChange={(event: any) => setBrief(event.target.value)}
            placeholder="写下：想回答什么问题？给谁看？有哪些原始观察或依据？"
            aria-label="内容简报"
            style={{ minHeight: 120 }}
          />
          <span className="cs-fieldHint">简报会成为母稿的起点。没有真实证据时，请在审稿建议里保留提醒。</span>
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">核心角度（可选）</span>
          <input
            className="cs-input"
            value={angle}
            onChange={(event: any) => setAngle(event.target.value)}
            placeholder="用一句话说出你的判断"
            aria-label="核心角度"
          />
        </label>
        <div className="cs-field">
          <span className="cs-fieldLabel">发布渠道</span>
          <div className="cs-choiceRow">
            {channels.map((channel: any) => {
              const active = selected.includes(channel.id);
              return (
                <label
                  key={channel.id}
                  className={`cs-choice${active ? ' cs-choice--active' : ''}`}
                  style={{ '--cs-tone': channel.color } as any}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleChannel(channel.id)}
                    aria-label={`选择${channel.name}`}
                  />
                  <span>
                    <span className="cs-choiceLabel">{channel.name}</span>
                    <span className="cs-choiceDesc">{channel.format}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <span className="cs-fieldHint">每个渠道会按自己的标题、正文和话题规则生成并审稿。</span>
        </div>
      </Modal>
    );
  }

  function MasterEditModal({ project, onClose, runAction }: any) {
    const [title, setTitle] = useState(project.title);
    const [brief, setBrief] = useState(project.brief);
    const [thesis, setThesis] = useState(project.master.thesis);
    const [body, setBody] = useState(project.master.body);

    async function submit() {
      const response = await runAction('project.updateMaster', {
        projectId: project.id,
        title,
        brief,
        thesis,
        body,
      }, '母稿已更新，需要重新审稿并人工确认。');
      if (response) onClose();
    }

    return (
      <Modal
        title="编辑母稿"
        subtitle="母稿是所有渠道稿的来源。保存后旧确认与旧导出绑定会失效。"
        onClose={onClose}
        onSubmit={submit}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary">保存母稿</button>
          </>
        )}
      >
        <label className="cs-field">
          <span className="cs-fieldLabel">标题</span>
          <input className="cs-input" value={title} maxLength={120} onChange={(event: any) => setTitle(event.target.value)} aria-label="母稿标题" />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">内容简报</span>
          <textarea className="cs-textarea" value={brief} onChange={(event: any) => setBrief(event.target.value)} aria-label="母稿简报" style={{ minHeight: 86 }} />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">核心判断</span>
          <textarea className="cs-textarea" value={thesis} onChange={(event: any) => setThesis(event.target.value)} aria-label="母稿核心判断" style={{ minHeight: 70 }} />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">母稿正文</span>
          <textarea className="cs-textarea" value={body} onChange={(event: any) => setBody(event.target.value)} aria-label="母稿正文" style={{ minHeight: 230 }} />
        </label>
      </Modal>
    );
  }

  function VariantEditModal({ project, variant, channel, onClose, runAction }: any) {
    const [title, setTitle] = useState(variant.title);
    const [body, setBody] = useState(variant.body);
    const [hashtags, setHashtags] = useState((variant.hashtags as string[]).join(' '));

    async function submit() {
      const response = await runAction('project.updateVariant', {
        projectId: project.id,
        variantId: variant.id,
        title,
        body,
        hashtags: hashtags.split(/[\s,，]+/).filter(Boolean),
      }, '渠道稿已更新，需要重新审稿并人工确认。');
      if (response) onClose();
    }

    return (
      <Modal
        title={`编辑「${channel.name}」渠道稿`}
        subtitle="只改当前渠道，不会改动母稿与其他渠道。保存后旧确认会失效。"
        onClose={onClose}
        onSubmit={submit}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose}>取消</button>
            <button type="submit" className="cs-btn cs-btn--primary">保存渠道稿</button>
          </>
        )}
      >
        <div className="cs-modalSummary">
          <div className="cs-modalSummaryTitle">{channel.name} · {channel.format}</div>
          <div className="cs-modalSummaryMeta">
            标题 ≤ {channel.maxTitle} 字 · 正文 {channel.minBody}–{channel.maxBody} 字 · 话题至少 {channel.minHashtags} 个
          </div>
        </div>
        <label className="cs-field">
          <span className="cs-fieldLabel">标题</span>
          <input className="cs-input" value={title} onChange={(event: any) => setTitle(event.target.value)} aria-label="渠道稿标题" />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">正文</span>
          <textarea className="cs-textarea" value={body} onChange={(event: any) => setBody(event.target.value)} aria-label="渠道稿正文" style={{ minHeight: 260 }} />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">话题标签</span>
          <input className="cs-input" value={hashtags} onChange={(event: any) => setHashtags(event.target.value)} placeholder="用空格或逗号分隔" aria-label="渠道稿话题标签" />
          <span className="cs-fieldHint">保存时会自动补齐 # 前缀。</span>
        </label>
      </Modal>
    );
  }

  function ApproveModal({ project, onClose, runAction }: any) {
    const [note, setNote] = useState('');
    async function submit() {
      const response = await runAction('project.approve', { projectId: project.id, note }, '已确认当前版本，可以导出。');
      if (response) onClose();
    }
    return (
      <Modal
        title="确认当前版本"
        subtitle="确认会绑定此刻的标题、母稿与所有渠道稿；之后任何编辑都会让这次确认失效。"
        onClose={onClose}
        onSubmit={submit}
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose}>再检查一下</button>
            <button type="submit" className="cs-btn cs-btn--primary"><Icon name="shield" size={15} /> 确认通过并锁定版本</button>
          </>
        )}
      >
        <div className="cs-modalSummary">
          <div className="cs-modalSummaryTitle">{project.title}</div>
          <div className="cs-modalSummaryMeta">
            {project.variants.length} 篇渠道稿 · 自动审稿{issueBadge(project.review)} · 确认人：本地创作者
          </div>
        </div>
        <label className="cs-field">
          <span className="cs-fieldLabel">确认备注（可选）</span>
          <textarea
            className="cs-textarea"
            value={note}
            onChange={(event: any) => setNote(event.target.value)}
            placeholder="记录为什么可以通过，方便之后回看。"
            aria-label="确认备注"
            style={{ minHeight: 82 }}
          />
        </label>
        <p className="cs-modalText">请确认你已看过所有渠道稿和审稿提醒。硬问题不会允许确认，但提醒仍需要你自己判断。</p>
      </Modal>
    );
  }

  function ProjectDetailPage({ snapshot, project, onBack, runAction, exportUrl }: any) {
    const initialChannel = project.channelIds[0] ?? snapshot.channels[0]?.id ?? null;
    const [activeChannelId, setActiveChannelId] = useState(initialChannel);
    const [modal, setModal] = useState(null);

    useEffect(() => {
      if (activeChannelId && project.channelIds.includes(activeChannelId)) return;
      setActiveChannelId(project.channelIds[0] ?? snapshot.channels[0]?.id ?? null);
    }, [project.channelIds, activeChannelId, snapshot.channels]);

    const activeChannel = activeChannelId ? snapshot.channels.find((channel: any) => channel.id === activeChannelId) ?? null : null;
    const variant = activeChannel ? project.variants.find((item: any) => item.channelId === activeChannel.id) ?? null : null;
    const review = project.review;
    const errors = errorCount(review);
    const warnings = warningCount(review);
    const exportRecord = project.exportId
      ? snapshot.exports.find((item: any) => item.id === project.exportId) ?? null
      : null;
    const stageLabels = ['选题简报', '生成初稿', '自动审稿', '人工确认', '导出包'];
    const currentStage = stageIndex(project.status);

    async function startGeneration() {
      await runAction('project.generate', { projectId: project.id }, '初稿已生成，可以开始审阅。');
    }
    async function rerunReview() {
      await runAction('project.review', { projectId: project.id }, '审稿结果已更新。');
    }
    async function requestChanges() {
      await runAction('project.requestChanges', { projectId: project.id }, '已退回修改，原确认不会生效。');
    }
    async function exportBundle() {
      await runAction('project.export', { projectId: project.id }, '内容包已生成，可以下载。');
    }

    function headerAction() {
      if (project.status === 'idea') {
        return <button type="button" className="cs-btn cs-btn--primary" onClick={startGeneration}><Icon name="play" size={15} /> 开始生成初稿</button>;
      }
      if (project.status === 'needs_changes') {
        return <button type="button" className="cs-btn" onClick={rerunReview}><Icon name="refresh" size={15} /> 重新审稿</button>;
      }
      return null;
    }

    return (
      <>
        <div className="cs-page">
          <div className="cs-detailHead">
            <div className="cs-detailHeadMain">
              <button type="button" className="cs-backBtn" onClick={onBack} aria-label="返回内容库">
                <Icon name="arrowLeft" size={17} />
              </button>
              <div className="cs-detailTitleWrap">
                <h1 className="cs-detailTitle">{project.title}</h1>
                <div className="cs-detailMeta">
                  <StatusBadge status={project.status} />
                  {project.isSample ? <span className="cs-chip cs-chip--sm">示例内容</span> : null}
                  {project.channelIds.map((id: string) => {
                    const channel = channelFor(snapshot.channels, id);
                    return <ChannelChip key={id} channel={channel} small />;
                  })}
                  <span className="cs-metaText">更新于 {relativeTime(project.updatedAt)}</span>
                </div>
              </div>
            </div>
            <div className="cs-detailActions">{headerAction()}</div>
          </div>

          <div className="cs-stages" aria-label="内容进度">
            {stageLabels.map((label, index) => {
              const state = index < currentStage ? 'done' : index === currentStage
                ? project.status === 'needs_changes' ? 'error' : 'active'
                : 'waiting';
              return (
                <div className={`cs-stage cs-stage--${state}`} key={label}>
                  <div className="cs-stageInner">
                    <span className="cs-stageDot">{state === 'done' ? <Icon name="check" size={12} /> : index + 1}</span>
                    <span className="cs-stageLabel">{label}</span>
                  </div>
                  {index < stageLabels.length - 1 ? (
                    <span className={`cs-stageLine${index < currentStage - 1 ? ' cs-stageLine--done' : ''}`} />
                  ) : null}
                </div>
              );
            })}
          </div>

          {project.status === 'idea' ? (
            <section className="cs-card">
              <div className="cs-eyebrow">选题简报</div>
              <h2 className="cs-viewTitle" style={{ fontSize: 24 }}>{project.title}</h2>
              <p className="cs-viewSub" style={{ marginTop: 9 }}>{project.brief || '还没有填写简报，仍然可以直接生成一版初稿。'}</p>
              <div className="cs-masterThesis" style={{ marginTop: 18 }}>
                <span className="cs-quoteBar" />
                <span className="cs-masterThesisText">{project.angle || '还没有填写核心角度。可以在编辑母稿时补充判断。'}</span>
              </div>
              <div className="cs-callout">
                <span className="cs-calloutIcon"><Icon name="sparkle" size={16} /></span>
                <div>
                  <div className="cs-calloutTitle">下一步：生成本地初稿</div>
                  <div className="cs-calloutText">工作台会为已选渠道生成母稿和渠道稿，然后自动运行确定性审稿。初稿不会调用外部模型，也不会产生费用。</div>
                </div>
              </div>
              <div className="cs-confirmActions">
                <button type="button" className="cs-btn cs-btn--primary" onClick={startGeneration}>
                  <Icon name="play" size={15} /> 开始生成初稿
                </button>
              </div>
            </section>
          ) : (
            <div className="cs-detailGrid">
              <div className="cs-mainColumn">
                <section className="cs-card" aria-label="母稿">
                  <div className="cs-cardHeader">
                    <div className="cs-cardTitleGroup">
                      <div className="cs-cardTitle">母稿</div>
                      <div className="cs-cardSub">核心判断与完整正文 · {project.master.sources.length} 张来源卡</div>
                    </div>
                    <button type="button" className="cs-btn cs-btn--sm" onClick={() => setModal('master')}>
                      <Icon name="edit" size={14} /> 编辑母稿
                    </button>
                  </div>
                  <div className="cs-masterThesis">
                    <span className="cs-quoteBar" />
                    <span className="cs-masterThesisText">{project.master.thesis || '还没有核心判断。'}</span>
                  </div>
                  <div className="cs-masterBody">{project.master.body || '还没有母稿正文。'}</div>
                  <div className="cs-sourceList">
                    <div className="cs-sourceTitle">来源卡</div>
                    {project.master.sources.length ? project.master.sources.map((source: any) => (
                      <div className="cs-sourceCard" key={source.id}>
                        <span className="cs-sourceIcon"><Icon name="search" size={13} /></span>
                        <div>
                          <div className="cs-sourceName">{source.title}</div>
                          <div className="cs-sourceNote">{source.note}</div>
                          {source.url ? (
                            <a className="cs-sourceNote cs-sourceUrl" href={source.url} target="_blank" rel="noreferrer noopener">
                              {source.url}
                            </a>
                          ) : null}
                        </div>
                      </div>
                    )) : <div className="cs-smallNote">还没有来源卡。可以在母稿简报里补充参考链接。</div>}
                  </div>
                </section>

                <section className="cs-card" aria-label="渠道稿">
                  <div className="cs-channelTabs" role="tablist" aria-label="选择渠道稿">
                    {project.variants.map((item: any) => {
                      const channel = channelFor(snapshot.channels, item.channelId);
                      const active = item.channelId === activeChannelId;
                      return (
                        <button
                          type="button"
                          key={item.channelId}
                          role="tab"
                          aria-selected={active}
                          className={`cs-channelTab${active ? ' cs-channelTab--active' : ''}`}
                          style={{ '--cs-tone': channel.color } as any}
                          onClick={() => setActiveChannelId(item.channelId)}
                        >
                          <span className="cs-channelDot" /> {channel.name}
                        </button>
                      );
                    })}
                  </div>
                  {variant && activeChannel ? (
                    <>
                      <div className="cs-variantHead">
                        <h2 className="cs-variantTitle">{variant.title || '还没有标题'}</h2>
                        <button type="button" className="cs-btn cs-btn--sm" onClick={() => setModal('variant')}>
                          <Icon name="edit" size={14} /> 编辑渠道稿
                        </button>
                      </div>
                      <div className="cs-variantBody">{variant.body || '还没有正文。'}</div>
                      {variant.hashtags.length ? (
                        <div className="cs-hashtags">
                          {variant.hashtags.map((hashtag: string) => <span className="cs-hashtag" key={hashtag}>{hashtag}</span>)}
                        </div>
                      ) : <div className="cs-smallNote">这个渠道不需要话题标签。</div>}
                      <div className="cs-smallNote">
                        {activeChannel.platform} · {activeChannel.format} · 标题 {Array.from(variant.title).length}/{activeChannel.maxTitle} 字 · 正文 {Array.from(variant.body).length} 字
                      </div>
                    </>
                  ) : (
                    <div className="cs-empty">
                      <span className="cs-emptyIcon"><Icon name="file" size={21} /></span>
                      <div className="cs-emptyTitle">这个渠道还没有渠道稿</div>
                      <div className="cs-emptyText">返回母稿后重新生成，或为当前渠道补一篇内容。</div>
                    </div>
                  )}
                </section>
              </div>

              <aside className="cs-sideColumn">
                <section className="cs-card" aria-label="审稿结果">
                  <div className="cs-cardHeader">
                    <div className="cs-cardTitleGroup">
                      <div className="cs-cardTitle">审稿结果</div>
                      <div className="cs-cardSub">本地规则校验 · 不代表模型质量判断</div>
                    </div>
                  </div>
                  {review ? (
                    <>
                      <div className="cs-reviewTop">
                        <ScoreRing score={review.score} />
                        <div>
                          <div className="cs-reviewSummary">
                            {errors ? `${errors} 个硬问题待解决` : warnings ? '硬问题已清零' : '全部检查通过'}
                          </div>
                          <div className="cs-reviewSub">{issueBadge(review)} · {relativeTime(review.reviewedAt)}</div>
                        </div>
                      </div>
                      {review.issues.length ? (
                        <div className="cs-issueList">
                          {review.issues.map((issue: any) => (
                            <div className={`cs-issue cs-issue--${issue.level}`} key={issue.id}>
                              <div className="cs-issueHead">
                                <span>{issue.channelId ? channelFor(snapshot.channels, issue.channelId).name : '母稿'}</span>
                                <span>{issue.level === 'error' ? '硬问题' : '建议'}</span>
                              </div>
                              <div className="cs-issueMsg">{issue.message}</div>
                              <div className="cs-issueSuggestion">{issue.suggestion}</div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="cs-emptyIssues">
                          <span className="cs-issueCheck"><Icon name="check" size={13} /></span>
                          <div>
                            <div style={{ fontSize: 12, fontWeight: 650 }}>没有硬问题，也没有额外提醒。</div>
                            <div className="cs-smallNote" style={{ marginTop: 2 }}>可以进入人工确认；建议仍由你最后判断。</div>
                          </div>
                        </div>
                      )}
                      {project.status !== 'approved' && project.status !== 'exported' ? (
                        <div className="cs-confirmActions">
                          <button type="button" className="cs-btn cs-btn--sm" onClick={rerunReview}>
                            <Icon name="refresh" size={14} /> 重新审稿
                          </button>
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="cs-empty">
                      <span className="cs-emptyIcon"><Icon name="shield" size={21} /></span>
                      <div className="cs-emptyTitle">还没有审稿结果</div>
                      <div className="cs-emptyText">生成初稿后会自动运行确定性检查。</div>
                    </div>
                  )}
                </section>

                <section className="cs-card" aria-label="确认与导出">
                  <div className="cs-cardHeader">
                    <div className="cs-cardTitleGroup">
                      <div className="cs-cardTitle">确认与导出</div>
                      <div className="cs-cardSub">确认只绑定当前版本；内容一改，旧确认失效。</div>
                    </div>
                  </div>

                  {project.status === 'in_review' ? (
                    <>
                      <div className="cs-confirmLabel">下一步</div>
                      <div className="cs-confirmTitle">等待你确认</div>
                      <div className="cs-confirmText">自动审稿已把硬问题清零。请看完母稿与所有渠道稿，再确认这个版本。</div>
                      <div className="cs-confirmActions">
                        <button type="button" className="cs-btn cs-btn--primary" onClick={() => setModal('approve')}>
                          <Icon name="shield" size={15} /> 确认通过
                        </button>
                        <button type="button" className="cs-btn cs-btn--subtle" onClick={requestChanges}>退回修改</button>
                      </div>
                    </>
                  ) : null}

                  {project.status === 'needs_changes' ? (
                    <>
                      <div className="cs-confirmLabel">下一步</div>
                      <div className="cs-confirmTitle">先处理审稿问题</div>
                      <div className="cs-confirmText">
                        {errors
                          ? `当前还有 ${errors} 个硬问题。编辑母稿或渠道稿后，工作台会自动重新审稿。`
                          : '这篇内容已被退回修改。调整完成后重新审稿，再进入人工确认。'}
                      </div>
                      {project.review && !errors ? (
                        <div className="cs-confirmActions">
                          <button type="button" className="cs-btn cs-btn--sm" onClick={rerunReview}>重新审稿</button>
                        </div>
                      ) : null}
                    </>
                  ) : null}

                  {(project.status === 'approved' || project.status === 'exported') && project.approval ? (
                    <div className="cs-approvalBox">
                      <div className="cs-approvalBy"><Icon name="shield" size={14} /> 已由 {project.approval.by} 确认</div>
                      <div className="cs-approvalNote">
                        {relativeTime(project.approval.at)} · 确认已绑定当前版本{project.approval.note ? ` · “${project.approval.note}”` : ''}
                      </div>
                    </div>
                  ) : null}

                  {project.status === 'approved' ? (
                    <>
                      <div className="cs-confirmText">导出包会记录确认人、时间、内容哈希与渠道规则。确认后仍可查看或下载。</div>
                      <div className="cs-confirmActions">
                        <button type="button" className="cs-btn cs-btn--primary" onClick={exportBundle}>
                          <Icon name="download" size={15} /> 导出 JSON 内容包
                        </button>
                      </div>
                    </>
                  ) : null}

                  {project.status === 'exported' ? (
                    exportRecord ? (
                      <div className="cs-exportBox">
                        <div className="cs-exportName">内容包 v{exportRecord.version} · {exportRecord.fileName}</div>
                        <div className="cs-exportMeta">
                          {relativeTime(exportRecord.createdAt)} · {exportRecord.bytes} 字节 · sha256 {exportRecord.hash.slice(0, 12)}…
                        </div>
                        <div className="cs-confirmActions">
                          <a className="cs-btn cs-btn--primary" href={exportUrl(exportRecord.id)} download>
                            <Icon name="download" size={15} /> 下载 JSON 内容包
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="cs-confirmText">导出记录缺失，请重新确认后再导出。</div>
                    )
                  ) : null}
                </section>
              </aside>
            </div>
          )}
        </div>

        {modal === 'master' ? (
          <MasterEditModal project={project} onClose={() => setModal(null)} runAction={runAction} />
        ) : null}
        {modal === 'variant' && variant && activeChannel ? (
          <VariantEditModal project={project} variant={variant} channel={activeChannel} onClose={() => setModal(null)} runAction={runAction} />
        ) : null}
        {modal === 'approve' ? (
          <ApproveModal project={project} onClose={() => setModal(null)} runAction={runAction} />
        ) : null}
      </>
    );
  }

  return {
    OverviewPage,
    ContentListPage,
    ProjectDetailPage,
    NewProjectModal,
    MasterEditModal,
    VariantEditModal,
    ApproveModal,
    STATUS_FILTERS,
  };
}

export type { RunAction };
