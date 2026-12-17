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

export function createContentPages(React: any, core: any) {
  const { useState, useEffect } = React;
  const {
    Icon,
    StatusBadge,
    Badge,
    ChannelChip,
    SegmentedControl,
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
  const MEDIA_WORD: Record<string, string> = { image: '图像', video: '视频', audio: '音频', '3d': '3D' };

  const BOARD_COLUMNS: Array<{ status: ProjectStatus; label: string }> = [
    { status: 'idea', label: '待生成' },
    { status: 'needs_changes', label: '待修改' },
    { status: 'in_review', label: '待确认' },
    { status: 'approved', label: '已确认' },
    { status: 'exported', label: '已导出' },
  ];

  const ACTIVITY_ICONS: Record<string, string> = {
    project: 'file', review: 'shield', approval: 'check', export: 'download', skill: 'skill',
    role: 'role', workflow: 'flow', model: 'capability', media: 'image',
  };

  function ProjectBoard({ projects, channels, onOpenProject }: any) {
    return (
      <div className="cs-board" aria-label="内容生产看板">
        {BOARD_COLUMNS.map(column => {
          const cards = (projects as Project[])
            .filter(project => project.status === column.status)
            .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
          return (
            <section className={`cs-boardCol cs-boardCol--${column.status}`} key={column.status} aria-label={column.label}>
              <h3 className="cs-boardColHead">
                <span className="cs-boardColLabel">{column.label}</span>
                <span className="cs-boardColCount">{cards.length}</span>
              </h3>
              <div className="cs-boardCards">
                {cards.map(project => {
                  const count = project.variants?.length ?? 0;
                  const attached = project.attachments?.length ?? 0;
                  return (
                    <button
                      type="button"
                      key={project.id}
                      className="cs-boardCard"
                      onClick={() => onOpenProject(project.id)}
                      aria-label={`打开《${project.title}》`}
                    >
                      <span className="cs-boardCardChannels">
                        {project.channelIds.slice(0, 3).map(id => (
                          <ChannelChip key={id} channel={channelFor(channels, id)} small />
                        ))}
                      </span>
                      <span className="cs-boardCardTitle">{project.title}</span>
                      <span className="cs-boardCardFoot">
                        <span className="cs-boardCardStat">{count ? `渠道 ${count}` : '未生成'}</span>
                        {attached ? <span className="cs-boardCardStat"><Icon name="image" size={11} /> {attached}</span> : null}
                        {project.review ? <span className="cs-boardScore" title="规则审稿评分">{project.review.score}</span> : null}
                        <span className="cs-boardArrow"><Icon name="arrowRight" size={13} /></span>
                      </span>
                    </button>
                  );
                })}
                {cards.length ? null : <span className="cs-boardEmpty" aria-hidden="true">—</span>}
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  function OverviewPage({ snapshot, onOpenProject, onNavigate, onNewProject, exportPackageUrl }: any) {
    const projects = snapshot.projects as Project[];
    const pending = projects.filter(project => project.status === 'in_review' || project.status === 'needs_changes');
    const waiting = projects.filter(project => project.status === 'in_review');
    const needs = projects.filter(project => project.status === 'needs_changes');
    const approved = projects.filter(project => project.status === 'approved');
    const exported = projects.filter(project => project.status === 'exported');
    const assets = (snapshot.media ?? []).filter((item: any) => item.status === 'succeeded' && item.fileName);
    const exports = [...(snapshot.exports ?? [])].sort((a: any, b: any) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    const activities = (snapshot.activities ?? []).slice(0, 4);
    const metrics = [
      {
        id: 'pending', label: '待处理', value: pending.length,
        caption: `待确认 ${waiting.length} · 待修改 ${needs.length}`,
        onClick: () => (pending[0] ? onOpenProject(pending[0].id) : onNavigate('content')),
      },
      {
        id: 'approved', label: '待导出', value: approved.length, caption: '已确认',
        onClick: () => (approved[0] ? onOpenProject(approved[0].id) : onNavigate('content')),
      },
      {
        id: 'exported', label: '已导出', value: exported.length, caption: '发布包',
        onClick: () => (exported[0] ? onOpenProject(exported[0].id) : onNavigate('content')),
      },
      { id: 'assets', label: '素材', value: assets.length, caption: '可用', onClick: () => onNavigate('assets') },
    ];

    return (
      <div className="cs-page cs-overviewPage">
        <PageHeading
          title="总览"
          actions={(
            <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
              <Icon name="plus" size={15} /> 新建选题
            </button>
          )}
        />

        <section className="cs-kpiRow" aria-label="生产概览">
          {metrics.map(metric => (
            <button type="button" className="cs-kpi" key={metric.id} onClick={metric.onClick}>
              <span className="cs-kpiTop"><span>{metric.label}</span><Icon name="arrowRight" size={13} /></span>
              <strong className="cs-kpiValue">{metric.value}</strong>
              <span className="cs-kpiCaption">{metric.caption}</span>
            </button>
          ))}
        </section>

        <section className="cs-boardSection" aria-label="生产看板">
          <div className="cs-listHead">
            <h2>生产看板</h2>
            <button type="button" className="cs-linkBtn" onClick={() => onNavigate('content')}>
              内容库 <Icon name="arrowRight" size={13} />
            </button>
          </div>
          {projects.length ? (
            <ProjectBoard projects={projects} channels={snapshot.channels} onOpenProject={onOpenProject} />
          ) : (
            <div className="cs-empty">
              <div className="cs-emptyTitle">还没有内容</div>
              <button type="button" className="cs-btn cs-btn--primary" onClick={onNewProject}>
                <Icon name="plus" size={15} /> 新建选题
              </button>
            </div>
          )}
        </section>

        <div className="cs-overviewFooter">
          <section className="cs-overviewBlock" aria-label="最近导出">
            <div className="cs-listHead">
              <h2>最近导出</h2>
              <span className="cs-countMeta">{exports.length} 个发布包</span>
            </div>
            {exports.length ? (
              <div className="cs-recentExports">
                {exports.slice(0, 3).map((record: any) => {
                  const channelCount = record.publishFiles?.filter((file: any) => file.kind === 'channel').length ?? 0;
                  const mediaCount = record.mediaFiles?.length ?? 0;
                  const archiveUrl = exportPackageUrl && record.publishFiles?.length ? exportPackageUrl(record.id) : null;
                  return (
                    <div className="cs-exportRow" key={record.id}>
                      <button type="button" className="cs-exportRowMain" onClick={() => onOpenProject(record.projectId)} aria-label={`打开《${record.title}》`}>
                        <span className="cs-exportRowTitle">{record.title}</span>
                        <span className="cs-exportRowMeta">
                          v{record.version}{channelCount ? ` · ${channelCount} 个渠道` : ' · 旧版 JSON'}{mediaCount ? ` · ${mediaCount} 个素材` : ''} · {relativeTime(record.createdAt)}
                        </span>
                      </button>
                      {archiveUrl ? (
                        <a className="cs-btn cs-btn--sm" href={archiveUrl} download aria-label={`下载《${record.title}》完整发布包`}>
                          <Icon name="download" size={13} /> ZIP
                        </a>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : <div className="cs-overEmpty">还没有发布包</div>}
          </section>

          <section className="cs-overviewBlock" aria-label="最近动态">
            <div className="cs-listHead"><h2>最近动态</h2></div>
            {activities.length ? (
              <div className="cs-overviewActivityList">
                {activities.map((activity: any) => {
                  const body = (
                    <>
                      <span className="cs-overviewActivityIcon"><Icon name={ACTIVITY_ICONS[activity.kind] ?? 'info'} size={13} /></span>
                      <span className="cs-overviewActivityText" title={activity.text}>{previewText(activity.text, 42)}</span>
                      <span className="cs-overviewActivityTime">{relativeTime(activity.at)}</span>
                    </>
                  );
                  return activity.projectId && projects.some(project => project.id === activity.projectId) ? (
                    <button type="button" className="cs-overviewActivity cs-overviewActivity--link" key={activity.id} onClick={() => onOpenProject(activity.projectId)}>
                      {body}
                    </button>
                  ) : (
                    <div className="cs-overviewActivity" key={activity.id}>{body}</div>
                  );
                })}
              </div>
            ) : <div className="cs-overEmpty">暂无动态</div>}
          </section>
        </div>
      </div>
    );
  }

  function ContentListPage({ snapshot, onOpenProject, onNewProject }: any) {
    const projects = snapshot.projects as Project[];
    const [filter, setFilter] = useState('all');
    const [channelFilter, setChannelFilter] = useState('all');
    const [view, setView] = useState('list');
    const [query, setQuery] = useState('');
    const normalized = query.trim().toLowerCase();
    const counts: Record<string, number> = { all: projects.length };
    for (const option of STATUS_FILTERS) {
      if (option.value !== 'all') counts[option.value] = projects.filter(project => project.status === option.value).length;
    }
    const visible = projects
      .filter(project => (filter === 'all' || project.status === filter)
        && (channelFilter === 'all' || project.channelIds.includes(channelFilter))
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
          <div className="cs-contentControls">
            <select
              className="cs-select cs-channelFilter"
              value={channelFilter}
              onChange={(event: any) => setChannelFilter(event.target.value)}
              aria-label="按渠道筛选"
            >
              <option value="all">全部渠道</option>
              {snapshot.channels.map((channel: any) => (
                <option key={channel.id} value={channel.id}>{channel.name}</option>
              ))}
            </select>
            <SegmentedControl
              label="内容视图"
              value={view}
              onChange={setView}
              options={[
                { value: 'list', label: '列表', icon: 'file' },
                { value: 'board', label: '看板', icon: 'flow' },
              ]}
            />
          </div>
        </div>
        <div className="cs-filterBar cs-filterBar--pills">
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
          view === 'board' ? (
            <ProjectBoard projects={visible} channels={snapshot.channels} onOpenProject={onOpenProject} />
          ) : (
            <section className="cs-projectList" aria-label="内容列表">
              {visible.map((project: Project) => (
                <ProjectRowBig key={project.id} project={project} channels={snapshot.channels} onOpen={onOpenProject} />
              ))}
            </section>
          )
        ) : projects.length ? (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="search" size={21} /></span>
            <div className="cs-emptyTitle">没有找到匹配的内容</div>
            <button
              type="button"
              className="cs-btn"
              onClick={() => { setFilter('all'); setChannelFilter('all'); setQuery(''); }}
            >
              清除筛选
            </button>
          </div>
        ) : (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="file" size={21} /></span>
            <div className="cs-emptyTitle">内容库还是空的</div>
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
        subtitle="保存后所有渠道稿需重新生成并确认"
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
        subtitle="只改当前渠道，保存后需重新确认"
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
        subtitle="确认绑定当前标题、母稿与渠道稿"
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
            placeholder="可选：记录本次确认依据"
            aria-label="确认备注"
            style={{ minHeight: 82 }}
          />
        </label>
      </Modal>
    );
  }

  function AssetPickerModal({ snapshot, channel, boundIds, mediaUrl, onAttach, onClose, onOpenAssets }: any) {
    const assets = ((snapshot.media ?? []) as any[]).filter(item => item.status === 'succeeded' && Boolean(item.fileName));
    const [filter, setFilter] = useState('all');
    const visible = assets
      .filter(item => filter === 'all' || item.capability === filter)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    const counts: Record<string, number> = { all: assets.length, image: 0, video: 0, audio: 0, '3d': 0 };
    for (const asset of assets) counts[asset.capability] = (counts[asset.capability] ?? 0) + 1;

    return (
      <Modal
        title={`为「${channel.name}」添加素材`}
        onClose={onClose}
        wide
        footer={<button type="button" className="cs-btn" onClick={onClose}>完成</button>}
      >
        <div className="cs-pickerTools">
          <SegmentedControl
            label="按素材类型筛选"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: '全部', count: counts.all },
              { value: 'image', label: '图像', count: counts.image },
              { value: 'video', label: '视频', count: counts.video },
              { value: 'audio', label: '音频', count: counts.audio },
              { value: '3d', label: '3D', count: counts['3d'] },
            ]}
          />
        </div>
        {visible.length ? (
          <div className="cs-pickerGrid">
            {visible.map(record => {
              const isBound = boundIds.includes(record.id);
              return (
                <div className="cs-pickerItem" key={record.id}>
                  <div className="cs-pickerPreview">
                    {record.capability === 'image' ? (
                      <img src={mediaUrl(record.id)} alt={record.prompt || '生成素材'} loading="lazy" />
                    ) : (
                      <Icon name={record.capability === 'video' ? 'video' : record.capability === 'audio' ? 'audio' : 'cube'} size={24} />
                    )}
                  </div>
                  <div className="cs-pickerInfo">
                    <div className="cs-pickerPrompt" title={record.prompt}>{previewText(record.prompt, 58)}</div>
                    <div className="cs-pickerMeta">{MEDIA_WORD[record.capability]} · {record.modelLabel} · {relativeTime(record.createdAt)}</div>
                  </div>
                  <button
                    type="button"
                    className={`cs-btn cs-btn--sm${isBound ? '' : ' cs-btn--primary'}`}
                    disabled={isBound}
                    onClick={() => onAttach(record.id)}
                    aria-label={isBound ? `已添加${MEDIA_WORD[record.capability]}素材` : `添加${MEDIA_WORD[record.capability]}素材`}
                  >
                    {isBound ? '已添加' : '添加'}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="cs-empty">
            <span className="cs-emptyIcon"><Icon name="image" size={21} /></span>
            <div className="cs-emptyTitle">{assets.length ? '没有匹配的素材' : '还没有可用素材'}</div>
            {assets.length ? (
              <button type="button" className="cs-btn" onClick={() => setFilter('all')}>清除筛选</button>
            ) : (
              <button type="button" className="cs-btn cs-btn--primary" onClick={() => { onClose(); onOpenAssets?.(); }}>
                <Icon name="sparkle" size={15} /> 去素材库生成
              </button>
            )}
          </div>
        )}
      </Modal>
    );
  }

  function ProjectDetailPage({
    snapshot,
    project,
    onBack,
    runAction,
    exportUrl,
    exportMediaUrl,
    exportPackageUrl,
    mediaUrl,
    onOpenAssets,
  }: any) {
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
    const attachmentList = (project.attachments ?? []).filter((item: any) => item.channelId === activeChannel?.id);
    const channelAssets = attachmentList
      .map((item: any) => ({ attachment: item, record: (snapshot.media ?? []).find((media: any) => media.id === item.mediaId) }))
      .filter((item: any) => item.record && item.record.status === 'succeeded' && item.record.fileName);
    const firstImageId = channelAssets.find((item: any) => item.record.capability === 'image')?.record.id;
    const boundIds = attachmentList.map((item: any) => item.mediaId);
    const exportMediaFiles = exportRecord?.mediaFiles ?? [];
    const packageUrl = exportRecord && exportPackageUrl ? exportPackageUrl(exportRecord.id) : null;
    function assetSrc(mediaId: string) {
      return mediaUrl ? mediaUrl(mediaId) : `/creator-studio/api/media/${encodeURIComponent(mediaId)}`;
    }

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
      await runAction('project.export', { projectId: project.id }, '发布包已生成，可以下载。');
    }
    async function regenerateVariant() {
      if (!activeChannel) return;
      await runAction(
        'project.regenerateVariant',
        { projectId: project.id, channelId: activeChannel.id },
        `已重新生成「${activeChannel.name}」渠道稿。`,
      );
    }
    async function addAsset(mediaId: string) {
      if (!activeChannel) return;
      await runAction(
        'project.attachMedia',
        { projectId: project.id, channelId: activeChannel.id, mediaId },
        '素材已挂到渠道。',
      );
    }
    async function removeAsset(mediaId: string) {
      if (!activeChannel) return;
      await runAction(
        'project.detachMedia',
        { projectId: project.id, channelId: activeChannel.id, mediaId },
        '素材已从渠道移除。',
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
                      <div className="cs-channelAssets" aria-label="渠道素材">
                        <div className="cs-channelAssetsHead">
                          <span className="cs-channelAssetsTitle">
                            渠道素材
                            <span className="cs-attachmentCount">{channelAssets.length}</span>
                          </span>
                          <button type="button" className="cs-btn cs-btn--sm" onClick={() => setModal('assets')}>
                            <Icon name="plus" size={13} /> 添加素材
                          </button>
                        </div>
                        {channelAssets.length ? (
                          <div className="cs-attachmentGrid">
                            {channelAssets.map(({ record }: any) => (
                              <div className="cs-attachment" key={record.id}>
                                <span className="cs-attachmentThumb">
                                  {record.capability === 'image' ? (
                                    <img src={assetSrc(record.id)} alt={record.prompt || '渠道素材'} loading="lazy" />
                                  ) : (
                                    <Icon name={record.capability === 'video' ? 'video' : record.capability === 'audio' ? 'audio' : 'cube'} size={19} />
                                  )}
                                </span>
                                <span className="cs-attachmentBody">
                                  <span className="cs-attachmentName" title={record.prompt}>{record.prompt}</span>
                                  <span className="cs-attachmentMeta">
                                    {record.id === firstImageId ? `首图 · ${MEDIA_WORD[record.capability]}` : MEDIA_WORD[record.capability]}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  className="cs-iconButton cs-attachmentRemove"
                                  onClick={() => removeAsset(record.id)}
                                  aria-label={`移除素材：${record.prompt}`}
                                  title="移除素材"
                                >
                                  <Icon name="close" size={13} />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <button type="button" className="cs-attachmentEmpty" onClick={() => setModal('assets')}>
                            <Icon name="image" size={15} /> 未挂载素材
                          </button>
                        )}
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
                          ? `${staleVariants.length} 篇渠道稿需重新生成`
                          : errors
                            ? `${errors} 个硬问题待处理`
                            : '修改后重新审稿'}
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
                        {relativeTime(project.approval.at)}{project.approval.note ? ` · “${project.approval.note}”` : ''}
                      </div>
                    </div>
                  ) : null}

                  {project.status === 'approved' ? (
                    <div className="cs-confirmActions">
                      <button type="button" className="cs-btn cs-btn--primary" onClick={exportBundle}>
                        <Icon name="download" size={15} /> 导出发布包
                      </button>
                    </div>
                  ) : null}

                  {project.status === 'exported' ? (
                    exportRecord ? (
                      <div className="cs-exportBox">
                        {publishFiles.length ? (
                          <>
                            <div className="cs-exportName">发布包 v{exportRecord.version}</div>
                            <div className="cs-exportMeta">
                              {channelFiles.length} 个渠道 · {exportMediaFiles.length} 个素材 · {relativeTime(exportRecord.createdAt)}
                            </div>
                            {packageUrl ? (
                              <a
                                className="cs-btn cs-btn--primary cs-publishZip"
                                href={packageUrl}
                                download
                                aria-label="下载完整发布包 ZIP"
                              >
                                <Icon name="download" size={15} /> 下载完整发布包
                              </a>
                            ) : null}
                            <div className="cs-publishList">
                              {channelFiles.map((file: any) => (
                                <div className="cs-publishGroup" key={file.key}>
                                  <a
                                    className="cs-publishFile"
                                    href={exportUrl(exportRecord.id, file.key)}
                                    download
                                    aria-label={`下载${file.label}发布稿 TXT`}
                                  >
                                    <span className="cs-publishFileMain"><Icon name="file" size={14} /> {file.label}</span>
                                    <span className="cs-publishFileMeta">TXT · {file.bytes} B</span>
                                  </a>
                                  {exportMediaFiles.filter((media: any) => media.channelId === file.key).map((media: any) => (
                                    <a
                                      key={media.key}
                                      className="cs-publishMediaFile"
                                      href={exportMediaUrl ? exportMediaUrl(exportRecord.id, media.key) : '#'}
                                      download
                                      aria-label={`下载${file.label}${MEDIA_WORD[media.capability]}素材 ${media.fileName}`}
                                    >
                                      <span><Icon name={media.capability === 'image' ? 'image' : media.capability === 'video' ? 'video' : media.capability === 'audio' ? 'audio' : 'cube'} size={13} /> {MEDIA_WORD[media.capability]}</span>
                                      <span className="cs-publishMediaBytes">{media.bytes} B</span>
                                    </a>
                                  ))}
                                </div>
                              ))}
                              {manifestFile ? (
                                <a
                                  className="cs-publishFile cs-publishFile--manifest"
                                  href={exportUrl(exportRecord.id, manifestFile.key)}
                                  download
                                  aria-label="下载发布清单 TXT"
                                >
                                  <span className="cs-publishFileMain"><Icon name="file" size={14} /> {manifestFile.label}</span>
                                  <span className="cs-publishFileMeta">TXT · {manifestFile.bytes} B</span>
                                </a>
                              ) : null}
                            </div>
                            <details className="cs-audit">
                              <summary>版本校验记录（JSON）</summary>
                              <div className="cs-auditBody">
                                <div>{exportRecord.fileName} · {exportRecord.bytes} B · sha256 {exportRecord.hash.slice(0, 12)}…</div>
                                <a className="cs-auditLink" href={exportUrl(exportRecord.id)} download>下载 JSON 校验包</a>
                              </div>
                            </details>
                          </>
                        ) : (
                          <>
                            <div className="cs-exportName">旧版导出 v{exportRecord.version}</div>
                            <div className="cs-exportMeta">
                              JSON 校验记录 · {exportRecord.bytes} B · {relativeTime(exportRecord.createdAt)}
                            </div>
                            <div className="cs-confirmActions">
                              <a className="cs-btn cs-btn--primary" href={exportUrl(exportRecord.id)} download>
                                <Icon name="download" size={15} /> 下载 JSON 校验包
                              </a>
                            </div>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="cs-confirmText">导出记录缺失</div>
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
        {modal === 'assets' && activeChannel ? (
          <AssetPickerModal
            snapshot={snapshot}
            channel={activeChannel}
            boundIds={boundIds}
            mediaUrl={assetSrc}
            onAttach={addAsset}
            onClose={() => setModal(null)}
            onOpenAssets={onOpenAssets}
          />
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
