import type { Project, ProjectStatus } from '../shared/types';
import type { RunAction } from './types';
import {
  errorCount,
  issueBadge,
  relativeTime,
  statusOf,
  warningCount,
  stageIndex,
} from './format';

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
    const focus = waiting[0] ?? needs[0];
    const focusChannel = focus ? core.channelFor(snapshot.channels, focus.channelIds[0]) : null;
    const tasks: any[] = [];
    if (waiting.length) tasks.push({ id: 'waiting', icon: 'shield', title: `确认 ${waiting.length} 篇内容`, sub: '校验已通过', onClick: () => onOpenProject(waiting[0].id) });
    if (needs.length) tasks.push({ id: 'needs', icon: 'alert', title: `修改 ${needs.length} 篇内容`, sub: '有待处理的硬问题', onClick: () => onOpenProject(needs[0].id) });
    if (approved.length) tasks.push({ id: 'approved', icon: 'download', title: `导出 ${approved.length} 个发布文件`, sub: '已确认', onClick: () => onOpenProject(approved[0].id) });
    if (pendingSkills) tasks.push({ id: 'skills', icon: 'skill', title: `发布 ${pendingSkills} 个 Skill`, sub: '草稿已改好', onClick: () => onNavigate('skills') });
    const statItems = [
      ['待处理', pendingTotal],
      ['已确认', approved.length + exported.length],
      ['全部选题', projects.length],
      ['Skill 待发布', pendingSkills],
    ];

    return (
      <div className="cs-page cs-overviewPage">
        <PageHeading title="总览" />

        <section className="cs-commandRow" aria-label="当前工作">
          <div className="cs-focusCard">
            {focus ? (
              <>
                <div className="cs-focusKicker">
                  <span className="cs-liveDot" />
                  {focus.status === 'in_review' ? '等你确认' : '需要修改'}
                </div>
                <button type="button" className="cs-focusTitle" onClick={() => onOpenProject(focus.id)}>
                  {focus.title}
                </button>
                <div className="cs-focusMeta">
                  {focusChannel ? focusChannel.name : '未选渠道'}
                  <span className="cs-dotSep" />
                  {relativeTime(focus.updatedAt)}
                  {focusChannel && focus.channelIds.length > 1 ? <><span className="cs-dotSep" />{focus.channelIds.length} 个渠道</> : null}
                </div>
                <div className="cs-focusActions">
                  <button type="button" className="cs-btn cs-btn--bone" onClick={() => onOpenProject(focus.id)}>
                    {focus.status === 'in_review' ? '打开审阅' : '继续修改'} <Icon name="arrowRight" size={15} />
                  </button>
                  <button type="button" className="cs-btn cs-btn--inkGhost" onClick={onNewProject}>
                    <Icon name="plus" size={15} /> 新建选题
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="cs-focusKicker"><span className="cs-liveDot" /> 当前清空</div>
                <h2 className="cs-focusTitle">没有待确认的内容</h2>
                <div className="cs-focusActions">
                  <button type="button" className="cs-btn cs-btn--bone" onClick={onNewProject}>
                    <Icon name="plus" size={15} /> 新建选题
                  </button>
                </div>
              </>
            )}
            <div className="cs-focusStats">
              {statItems.map(([label, value]) => (
                <div className="cs-focusStat" key={label as string}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </div>

          <aside className="cs-nextPanel" aria-label="接下来">
            <div className="cs-overMicro">接下来</div>
            {tasks.length ? (
              <div className="cs-nextList">
                {tasks.map((task, index) => (
                  <button type="button" className="cs-nextRow" key={task.id} onClick={task.onClick}>
                    <span className="cs-nextNum">{String(index + 1).padStart(2, '0')}</span>
                    <span className="cs-nextBody">
                      <span className="cs-nextTitle">{task.title}</span>
                      <span className="cs-nextSub">{task.sub}</span>
                    </span>
                    <Icon name="chevronRight" size={15} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="cs-nextEmpty">没有待办。可以继续写下一稿。</div>
            )}
          </aside>
        </section>

        <div className="cs-overviewColumns">
          <section className="cs-overviewSection" aria-label="内容流水线">
            <div className="cs-listHead">
              <h2>最近内容</h2>
              <button type="button" className="cs-linkBtn" onClick={() => onNavigate('content')}>
                全部内容 <Icon name="arrowRight" size={13} />
              </button>
            </div>
            {sorted.length ? (
              <div className="cs-pipelineList">
                {sorted.slice(0, 5).map((project: Project) => (
                  <ProjectMiniRow key={project.id} project={project} channels={snapshot.channels} onOpen={onOpenProject} />
                ))}
              </div>
            ) : (
              <div className="cs-empty cs-empty--inline">
                <div className="cs-emptyTitle">还没有内容</div>
                <div className="cs-emptyText">从一个具体的选题开始。</div>
                <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
                  <Icon name="plus" size={15} /> 新建选题
                </button>
              </div>
            )}
          </section>

          <aside className="cs-overviewSide">
            <div className="cs-listHead"><h2>最近动态</h2></div>
            {snapshot.activities.length ? (
              <div className="cs-activityList">
                {snapshot.activities.slice(0, 6).map((activity: any) => {
                  const content = (
                    <>
                      <span className="cs-activityTime">{relativeTime(activity.at)}</span>
                      <span className="cs-activityText">{activity.text}</span>
                    </>
                  );
                  return activity.projectId && snapshot.projects.some((project: Project) => project.id === activity.projectId) ? (
                    <button type="button" className="cs-activity cs-activity--v2" key={activity.id} onClick={() => onOpenProject(activity.projectId)}>
                      {content}
                    </button>
                  ) : (
                    <div className="cs-activity cs-activity--v2" key={activity.id}>{content}</div>
                  );
                })}
              </div>
            ) : (
              <div className="cs-overEmpty">暂无动态</div>
            )}
          </aside>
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
          title="内容库"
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
              placeholder="搜索内容"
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
            <div className="cs-emptyText">换个关键词试试。</div>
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
            <div className="cs-emptyText">新建一个选题，生成第一版内容。</div>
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
    const workflows = (snapshot.workflows ?? []) as any[];
    const defaultChannels = channels.some(channel => channel.id === 'xiaohongshu')
      ? ['xiaohongshu']
      : channels[0] ? [channels[0].id] : [];
    const [title, setTitle] = useState('');
    const [brief, setBrief] = useState('');
    const [angle, setAngle] = useState('');
    const [selected, setSelected] = useState(defaultChannels);
    const [workflowId, setWorkflowId] = useState(workflows[0]?.id ?? '');
    const [working, setWorking] = useState(false);
    const [createdId, setCreatedId] = useState('');

    function toggleChannel(id: string) {
      setSelected(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
    }

    async function submit() {
      if (working) return;
      if (createdId) {
        onCreated(createdId);
        return;
      }
      if (!title.trim()) return;
      if (!selected.length) return;
      setWorking(true);
      const created: any = await runAction('project.create', {
        title,
        brief,
        angle,
        channelIds: selected,
        ...(workflowId ? { workflowId } : {}),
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
      const generated = await runAction('project.generate', { projectId }, snapshot.settings?.generationEngine === 'dsh' ? '已生成，等待你审阅。' : '初稿已生成，等待你审阅。');
      if (!generated) {
        setCreatedId(projectId);
        setWorking(false);
        return;
      }
      onCreated(projectId);
    }

    return (
      <Modal
        title="新建选题"
        onClose={onClose}
        onSubmit={submit}
        wide
        footer={(
          <>
            <button type="button" className="cs-btn" onClick={onClose} disabled={working}>{createdId ? '关闭' : '取消'}</button>
            <button type="submit" className="cs-btn cs-btn--primary" disabled={working || (!createdId && (!title.trim() || !selected.length))}>
              {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name={createdId ? 'arrowRight' : 'sparkle'} size={15} />}
              {working ? '生成中…' : createdId ? '打开选题' : '创建并生成'}
            </button>
          </>
        )}
      >
        {createdId ? (
          <div className="cs-modalNotice" role="status">
            <div className="cs-modalNoticeTitle">选题已保存</div>
            <div className="cs-modalNoticeText">初稿尚未生成。打开选题后，可以检查模型配置并重新生成。</div>
          </div>
        ) : (
          <>
        <label className="cs-field">
          <span className="cs-fieldLabel">标题</span>
          <input
            className="cs-input"
            value={title}
            maxLength={120}
            onChange={(event: any) => setTitle(event.target.value)}
            placeholder="这个选题想讲什么"
            aria-label="选题标题"
          />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">内容简报</span>
          <textarea
            className="cs-textarea"
            value={brief}
            onChange={(event: any) => setBrief(event.target.value)}
            placeholder="你看到了什么？想回答什么问题？"
            aria-label="内容简报"
            style={{ minHeight: 120 }}
          />
        </label>
        <label className="cs-field">
          <span className="cs-fieldLabel">核心角度（可选）</span>
          <input
            className="cs-input"
            value={angle}
            onChange={(event: any) => setAngle(event.target.value)}
            placeholder="一句话说出你的判断"
            aria-label="核心角度"
          />
        </label>
        {workflows.length ? (
          <label className="cs-field">
            <span className="cs-fieldLabel">创作流</span>
            <select
              className="cs-select"
              value={workflowId}
              onChange={(event: any) => setWorkflowId(event.target.value)}
              aria-label="创作流"
            >
              {workflows.map((workflow: any) => (
                <option key={workflow.id} value={workflow.id}>{workflow.name} · v{workflow.revision}</option>
              ))}
            </select>
          </label>
        ) : null}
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
        </div>
          </>
        )}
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
    const staleVariants = project.variants.filter((item: any) => item.stale);
    const exportRecord = project.exportId
      ? snapshot.exports.find((item: any) => item.id === project.exportId) ?? null
      : null;
    const publishFiles = exportRecord?.publishFiles ?? [];
    const channelFiles = publishFiles.filter((file: any) => file.kind === 'channel');
    const manifestFile = publishFiles.find((file: any) => file.kind === 'manifest');
    const stageLabels = ['选题简报', '生成初稿', '自动审稿', '人工确认', '导出发布'];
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
      await runAction('project.export', { projectId: project.id }, '发布文件已生成，可以下载。');
    }
    async function regenerateVariant() {
      if (!activeChannel) return;
      await runAction(
        'project.regenerateVariant',
        { projectId: project.id, channelId: activeChannel.id },
        `已重新生成「${activeChannel.name}」渠道稿。`,
      );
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
                  {project.generation ? (
                    <span className="cs-engineMeta">
                      {project.generation.engine === 'dsh' ? project.generation.modelLabel : '本地模板'}
                      {project.generation.workflowName ? ` · ${project.generation.workflowName}` : ''}
                    </span>
                  ) : null}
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
              <div className="cs-cardTitle">选题简报</div>
              <h2 className="cs-viewTitle" style={{ fontSize: 24, marginTop: 10 }}>{project.title}</h2>
              <p className="cs-briefBody">{project.brief || '还没有填写简报，仍然可以直接生成一版初稿。'}</p>
              <div className="cs-masterThesis" style={{ marginTop: 18 }}>
                <span className="cs-quoteBar" />
                <span className="cs-masterThesisText">{project.angle || '还没有填写核心角度。可以在编辑母稿时补充判断。'}</span>
              </div>
              <div className="cs-confirmActions">
                <button type="button" className="cs-btn cs-btn--primary" onClick={startGeneration}>
                  <Icon name="play" size={15} /> 生成初稿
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
                    )) : <div className="cs-smallNote">还没有来源卡。</div>}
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
                          {item.stale ? <span className="cs-staleTag">需更新</span> : null}
                        </button>
                      );
                    })}
                  </div>
                  {variant && activeChannel ? (
                    <>
                      <div className="cs-variantHead">
                        <h2 className="cs-variantTitle">{variant.title || '还没有标题'}</h2>
                        <div className="cs-variantActions">
                          <button type="button" className="cs-btn cs-btn--sm" onClick={regenerateVariant}>
                            <Icon name="refresh" size={14} /> 重新生成
                          </button>
                          <button type="button" className="cs-btn cs-btn--sm" onClick={() => setModal('variant')}>
                            <Icon name="edit" size={14} /> 编辑
                          </button>
                        </div>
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
                      <div className="cs-cardTitle">规则审稿</div>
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
                            <div style={{ fontSize: 13, fontWeight: 500 }}>没有硬问题，也没有额外提醒。</div>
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
                    </div>
                  </div>

                  {project.status === 'in_review' ? (
                    <>
                      <div className="cs-confirmLabel">下一步</div>
                      <div className="cs-confirmTitle">等待你确认</div>
                      <div className="cs-confirmText">通读母稿与渠道稿，确认当前版本。</div>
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
                      <div className="cs-confirmTitle">{staleVariants.length ? '渠道稿需要更新' : '还有内容待修改'}</div>
                      <div className="cs-confirmText">
                        {staleVariants.length
                          ? `${staleVariants.length} 篇渠道稿基于旧母稿，重新生成后再审稿。`
                          : errors
                            ? `还有 ${errors} 个硬问题。`
                            : '修改完成后重新审稿。'}
                      </div>
                      {staleVariants.length ? (
                        <div className="cs-confirmActions">
                          <button type="button" className="cs-btn cs-btn--sm" onClick={() => setActiveChannelId(staleVariants[0].channelId)}>
                            定位过期渠道
                          </button>
                        </div>
                      ) : null}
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
                      <div className="cs-publishHint">按渠道生成可直接复制的 TXT 发布稿与发布清单；JSON 仅留作版本校验。</div>
                      <div className="cs-confirmActions">
                        <button type="button" className="cs-btn cs-btn--primary" onClick={exportBundle}>
                          <Icon name="download" size={15} /> 导出发布文件
                        </button>
                      </div>
                    </>
                  ) : null}

                  {project.status === 'exported' ? (
                    exportRecord ? (
                      <div className="cs-exportBox">
                        {publishFiles.length ? (
                          <>
                            <div className="cs-exportName">发布文件 v{exportRecord.version} · {channelFiles.length} 个渠道</div>
                            <div className="cs-exportMeta">{relativeTime(exportRecord.createdAt)} · 已确认版本，可直接复制发布</div>
                            <div className="cs-publishList">
                              {channelFiles.map((file: any) => (
                                <a
                                  key={file.key}
                                  className="cs-publishFile"
                                  href={exportUrl(exportRecord.id, file.key)}
                                  download
                                  aria-label={`下载${file.label}发布稿 TXT`}
                                >
                                  <span className="cs-publishFileMain"><Icon name="download" size={14} /> {file.label}</span>
                                  <span className="cs-publishFileMeta">TXT · {file.bytes} 字节</span>
                                </a>
                              ))}
                              {manifestFile ? (
                                <a
                                  className="cs-publishFile cs-publishFile--manifest"
                                  href={exportUrl(exportRecord.id, manifestFile.key)}
                                  download
                                  aria-label="下载发布清单 TXT"
                                >
                                  <span className="cs-publishFileMain"><Icon name="file" size={14} /> {manifestFile.label}</span>
                                  <span className="cs-publishFileMeta">TXT · {manifestFile.bytes} 字节</span>
                                </a>
                              ) : null}
                            </div>
                            <div className="cs-publishHint">打开对应渠道的 .txt，分别复制【标题】和【正文（含话题标签）】。不会自动发布到平台。</div>
                            <details className="cs-audit">
                              <summary>版本校验记录（JSON）</summary>
                              <div className="cs-auditBody">
                                <div>{exportRecord.fileName} · {exportRecord.bytes} 字节 · sha256 {exportRecord.hash.slice(0, 12)}…</div>
                                <a className="cs-auditLink" href={exportUrl(exportRecord.id)} download>下载 JSON 校验包</a>
                              </div>
                            </details>
                          </>
                        ) : (
                          <>
                            <div className="cs-exportName">校验记录 v{exportRecord.version} · {exportRecord.fileName}</div>
                            <div className="cs-exportMeta">
                              {relativeTime(exportRecord.createdAt)} · {exportRecord.bytes} 字节 · sha256 {exportRecord.hash.slice(0, 12)}…
                            </div>
                            <div className="cs-publishHint">这是旧版 JSON 导出，没有可直接复制的发布稿。再次确认后可生成 TXT 发布文件。</div>
                            <div className="cs-confirmActions">
                              <a className="cs-btn cs-btn--primary" href={exportUrl(exportRecord.id)} download>
                                <Icon name="download" size={15} /> 下载 JSON 校验包
                              </a>
                            </div>
                          </>
                        )}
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
