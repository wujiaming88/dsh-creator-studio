import type { StudioData } from '../shared/types';
import { PRODUCT_NAME, PRODUCT_NAME_EN } from '../shared/constants';
import { defaultApi } from './api';
import { createCore, isSkillDraftChanged } from './core';
import { createContentPages } from './pages-content';
import { createStudioPages } from './pages-studio';
import { STUDIO_CSS } from './styles';
import type { ViewKey } from './types';

const NAV_ITEMS: Array<{ key: ViewKey; label: string; icon: string }> = [
  { key: 'overview', label: '总览', icon: 'home' },
  { key: 'content', label: '内容', icon: 'file' },
  { key: 'assets', label: '素材库', icon: 'image' },
  { key: 'flows', label: '创作流', icon: 'flow' },
  { key: 'roles', label: '岗位', icon: 'role' },
  { key: 'skills', label: 'Skill', icon: 'skill' },
  { key: 'capabilities', label: '模型与渠道', icon: 'capability' },
];

export function createClientPlugin(React: any) {
  const { useState, useEffect, useRef } = React;
  const core = createCore(React);
  const content = createContentPages(React, core);
  const studio = createStudioPages(React, core);
  const { Icon } = core;

  function StudioIcon({ size = 20 }: any) {
    return (
      <span style={{ display: 'grid', placeItems: 'center', width: size, height: size, color: 'inherit' }}>
        <Icon name="sparkle" size={Math.max(15, Number(size) - 3)} />
      </span>
    );
  }

  function App(props: any = {}) {
    const api = props.__api || defaultApi;
    const [snapshot, setSnapshot] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [busy, setBusy] = useState(false);
    const busyRef = useRef(false);
    const alive = useRef(true);
    const toastSeq = useRef(0);
    const [toast, setToast] = useState(null);
    const [view, setView] = useState(props.__view || 'overview');
    const [projectId, setProjectId] = useState(null);
    const [newProjectOpen, setNewProjectOpen] = useState(false);
    const scrollRef = useRef(null);

    function notify(message: string, kind = 'success') {
      toastSeq.current += 1;
      setToast({ id: toastSeq.current, message, kind });
    }

    async function loadInitial() {
      setLoading(true);
      setLoadError('');
      try {
        const data = await api.snapshot();
        if (!alive.current) return;
        setSnapshot(data);
        setLoading(false);
      } catch (error) {
        if (!alive.current) return;
        setLoadError(error instanceof Error ? error.message : '无法读取本地工作区。');
        setLoading(false);
      }
    }

    useEffect(() => {
      alive.current = true;
      void loadInitial();
      return () => { alive.current = false; };
    }, []);

    useEffect(() => {
      if (!toast) return;
      const timer = setTimeout(() => {
        setToast((current: any) => (current && current.id === toast.id ? null : current));
      }, 3600);
      return () => clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
    }, [view, projectId]);

    async function refresh() {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      try {
        const data = await api.snapshot();
        if (!alive.current) return;
        setSnapshot(data);
        notify('已刷新本地工作区。', 'info');
      } catch (error) {
        if (alive.current) notify(error instanceof Error ? error.message : '刷新失败，请稍后重试。', 'error');
      } finally {
        busyRef.current = false;
        if (alive.current) setBusy(false);
      }
    }

    async function runAction(type: string, payload: Record<string, unknown> = {}, successMessage?: string) {
      if (busyRef.current) return null;
      busyRef.current = true;
      setBusy(true);
      try {
        const response = await api.action(type, payload);
        if (!alive.current) return response;
        setSnapshot(response.snapshot);
        if (successMessage) notify(successMessage, 'success');
        return response;
      } catch (error) {
        if (alive.current) notify(error instanceof Error ? error.message : '操作失败，请稍后重试。', 'error');
        return null;
      } finally {
        busyRef.current = false;
        if (alive.current) setBusy(false);
      }
    }

    function navigate(next: ViewKey) {
      setView(next);
      if (next === 'content') setProjectId(null);
    }

    function openProject(id: string) {
      setProjectId(id);
      setView('content');
    }

    const project = snapshot?.projects.find(item => item.id === projectId) ?? null;
    const pendingContent = snapshot
      ? snapshot.projects.filter(item => item.status === 'in_review' || item.status === 'needs_changes').length
      : 0;
    const pendingSkills = snapshot ? snapshot.skills.filter(isSkillDraftChanged).length : 0;
    const navBadges: Record<string, { count: number; unit: string }> = {
      content: { count: pendingContent, unit: '待处理' },
      skills: { count: pendingSkills, unit: '待发布' },
    };
    const currentNav = NAV_ITEMS.find(item => item.key === view) ?? NAV_ITEMS[0];

    let page: any = null;
    if (snapshot) {
      if (view === 'overview') {
        page = (
          <content.OverviewPage
            snapshot={snapshot}
            onOpenProject={openProject}
            onNavigate={navigate}
            onNewProject={() => setNewProjectOpen(true)}
            exportPackageUrl={api.exportPackageUrl ? (exportId: string) => api.exportPackageUrl!(exportId) : undefined}
          />
        );
      } else if (view === 'content') {
        page = project ? (
          <content.ProjectDetailPage
            key={project.id}
            snapshot={snapshot}
            project={project}
            onBack={() => { setView('content'); setProjectId(null); }}
            runAction={runAction}
            exportUrl={(exportId: string, fileKey?: string) => api.exportUrl(exportId, fileKey)}
            exportMediaUrl={api.exportMediaUrl ? (exportId: string, key: string) => api.exportMediaUrl!(exportId, key) : undefined}
            exportPackageUrl={api.exportPackageUrl ? (exportId: string) => api.exportPackageUrl!(exportId) : undefined}
            mediaUrl={api.mediaUrl ? (mediaId: string) => api.mediaUrl!(mediaId) : undefined}
            onOpenAssets={() => navigate('assets')}
          />
        ) : (
          <content.ContentListPage
            snapshot={snapshot}
            onOpenProject={openProject}
            onNewProject={() => setNewProjectOpen(true)}
          />
        );
      } else if (view === 'assets') {
        page = (
          <studio.AssetsPage
            snapshot={snapshot}
            runAction={runAction}
            api={api}
            onOpenProject={openProject}
          />
        );
      } else if (view === 'flows') {
        page = (
          <studio.FlowsPage
            snapshot={snapshot}
            onOpenProject={openProject}
            onNewProject={() => setNewProjectOpen(true)}
            runAction={runAction}
          />
        );
      } else if (view === 'roles') {
        page = <studio.RolesPage snapshot={snapshot} runAction={runAction} />;
      } else if (view === 'skills') {
        page = <studio.SkillsPage snapshot={snapshot} runAction={runAction} api={api} />;
      } else if (view === 'capabilities') {
        page = <studio.CapabilitiesPage snapshot={snapshot} runAction={runAction} />;
      }
    }

    const toastIcon = toast?.kind === 'error' ? 'alert' : toast?.kind === 'success' ? 'check' : 'info';

    return (
      <div className="cs-shell">
        <style>{STUDIO_CSS}</style>
        {snapshot ? (
          <>
            <aside className="cs-sidebar" aria-label={`${PRODUCT_NAME} 导航`}>
              <button type="button" className="cs-brand" onClick={() => navigate('overview')} aria-label="返回工作台总览">
                <span className="cs-brandMark"><Icon name="sparkle" size={20} /></span>
                <span className="cs-brandText">
                  <span className="cs-brandTitle">{PRODUCT_NAME}</span>
                  <span className="cs-brandSub">{PRODUCT_NAME_EN}</span>
                </span>
              </button>
              <button type="button" className="cs-newBtn" onClick={() => setNewProjectOpen(true)}>
                <Icon name="plus" size={16} /> 新建选题
              </button>
              <nav className="cs-nav" aria-label="工作区">
                {NAV_ITEMS.map(item => {
                  const active = view === item.key;
                  const badge = navBadges[item.key];
                  const badgeCount = badge?.count ?? 0;
                  return (
                    <button
                      type="button"
                      key={item.key}
                      className={`cs-navItem${active ? ' cs-navItem--active' : ''}`}
                      onClick={() => navigate(item.key)}
                      aria-current={active ? 'page' : undefined}
                      aria-label={badge && badgeCount ? `${item.label} ${badgeCount}` : undefined}
                    >
                      <span className="cs-navIcon"><Icon name={item.icon} size={18} /></span>
                      <span className="cs-navLabel">{item.label}</span>
                      {badge && badgeCount ? (
                        <span className="cs-navBadge" title={`${badgeCount} 项${badge.unit}`}>
                          <span className="cs-navBadgeUnit" aria-hidden="true">{badge.unit}</span>
                          {badgeCount}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
              <div className="cs-sidebarFoot">
                <div className="cs-localCard">
                  <span className="cs-localDot" />
                  <div className="cs-localText">
                    <span className="cs-localTitle">本地已保存</span>
                    <span className="cs-localSub">仅本机</span>
                  </div>
                </div>
              </div>
            </aside>

            <div className="cs-main">
              <header className="cs-topbar">
                <div className="cs-crumb">
                  <span>{PRODUCT_NAME}</span>
                  <span className="cs-crumbSep">/</span>
                  <span className="cs-crumbCurrent">{currentNav?.label ?? '总览'}</span>
                  {busy ? <span className="cs-metaText">· 处理中…</span> : null}
                </div>
                <div className="cs-topMeta">
                  <span className="cs-enginePill"><span className="cs-pulseDot" /> DSH 模型</span>
                  <button type="button" className="cs-refreshBtn" onClick={refresh} aria-label="刷新工作区" title="刷新工作区" disabled={busy}>
                    <Icon name="refresh" size={16} />
                  </button>
                </div>
              </header>
              <div className="cs-scroll" ref={scrollRef}>{page}</div>
            </div>

            {newProjectOpen ? (
              <content.NewProjectModal
                snapshot={snapshot}
                onClose={() => setNewProjectOpen(false)}
                onCreated={(id: string) => { setNewProjectOpen(false); openProject(id); }}
                runAction={runAction}
              />
            ) : null}
          </>
        ) : (
          <div className="cs-loadingScreen" role="status" aria-live="polite">
            {loading ? (
              <>
                <span className="cs-spinner" />
                <div className="cs-loadingTitle">正在打开本地工作区</div>
                <div className="cs-loadingText">读取选题、岗位与 Skill…</div>
              </>
            ) : (
              <div className="cs-loadError">
                <div className="cs-emptyIcon" style={{ margin: '0 auto 13px' }}><Icon name="alert" size={21} /></div>
                <div className="cs-loadingTitle">没能打开工作区</div>
                <div className="cs-loadingText" style={{ marginTop: 7 }}>{loadError || '请稍后重试。'}</div>
                <button type="button" className="cs-btn cs-btn--primary" style={{ marginTop: 16 }} onClick={loadInitial}>
                  <Icon name="refresh" size={15} /> 重新加载
                </button>
              </div>
            )}
          </div>
        )}
        {toast ? (
          <div className={`cs-toast cs-toast--${toast.kind}`} role="status" aria-live="polite">
            <span className="cs-toastIcon"><Icon name={toastIcon} size={12} /></span>
            <span>{toast.message}</span>
          </div>
        ) : null}
      </div>
    );
  }

  function apply(ctx: any) {
    ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'creator-studio' }, App));
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist',
      id: 'creator-studio',
      order: 12,
      label: PRODUCT_NAME,
    }, StudioIcon));
  }

  return {
    inject: ['slots'],
    apply,
    App,
    Icon,
    __components: {
      ...content,
      ...studio,
      ...core,
    },
  };
}
