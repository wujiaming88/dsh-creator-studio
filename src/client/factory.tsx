import type { StudioData } from '../shared/types';
import { PRODUCT_NAME } from '../shared/constants';
import { defaultApi } from './api';
import { createCore, isSkillDraftChanged } from './core';
import { createCreatePages } from './pages-create';
import { createStudioPages } from './pages-studio';
import { createMainPages } from './pages-main';
import { STUDIO_CSS } from './styles';
import type { ViewKey } from './types';

const NAV_ITEMS: Array<{ key: ViewKey; label: string; icon: string }> = [
  { key: 'main', label: '主 Bot', icon: 'home' },
  { key: 'create', label: '创作', icon: 'sparkle' },
  { key: 'roles', label: 'Bot', icon: 'role' },
  { key: 'skills', label: 'Skill', icon: 'skill' },
  { key: 'platforms', label: '平台', icon: 'platform' },
];

/**
 * Wait until the DSH Client sessions list knows a session created by the Host.
 * `uiWorkspace.openSession` retains synchronously from that list and throws for
 * an unknown id, so the `api-session/added` push or a list refresh must land first.
 */
export async function waitForNativeSession(
  sessions: any,
  sessionId: string,
  options: { attempts?: number; intervalMs?: number } = {},
): Promise<boolean> {
  const attempts = options.attempts ?? 30;
  const intervalMs = options.intervalMs ?? 100;
  const has = () => Boolean(sessions?.list?.getSnapshot?.()?.byId?.[sessionId]);
  if (has()) return true;
  const pull = async () => {
    try {
      if (typeof sessions?.refresh === 'function') await sessions.refresh();
    } catch {
      // A failed pull is retried below while the push event may still arrive.
    }
  };
  await pull();
  if (has()) return true;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, intervalMs));
    if (has()) return true;
    if (attempt % 5 === 4) await pull();
  }
  return has();
}

export function createClientPlugin(React: any) {
  const { useState, useEffect, useRef } = React;
  const core = createCore(React);
  const create = createCreatePages(React, core);
  const studio = createStudioPages(React, core);
  const main = createMainPages(React, core);
  const { Icon, Button, Spinner } = core;
  let openSessionImpl: ((sessionId: string) => Promise<void>) | null = null;

  function StudioIcon({ size = 20 }: any) {
    return (
      <span style={{ display: 'grid', placeItems: 'center', width: size, height: size, color: 'inherit' }}>
        <Icon name="sparkle" size={Math.max(15, Number(size) - 3)} />
      </span>
    );
  }

  function App(props: any = {}) {
    const api = props.__api || defaultApi;
    const [snapshot, setSnapshot] = useState(null as StudioData | null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [busy, setBusy] = useState(false);
    const busyRef = useRef(false);
    const alive = useRef(true);
    const toastSeq = useRef(0);
    const [toast, setToast] = useState(null as any);
    const [view, setView] = useState((props.__view || 'main') as ViewKey);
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
    }, [view]);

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

    async function openSession(sessionId: string) {
      const opener = props.__openSession || openSessionImpl;
      if (!opener) {
        notify('当前环境无法打开 DSH 会话，请稍后从「创作记录」重试。', 'error');
        return false;
      }
      try {
        await opener(sessionId);
        return true;
      } catch (error) {
        notify(error instanceof Error ? error.message : '打开 DSH 会话失败，请稍后重试。', 'error');
        return false;
      }
    }

    function navigate(next: ViewKey) {
      setView(next);
    }

    const pendingBriefs = snapshot
      ? snapshot.creations.filter(item => Boolean(item.brief) && !item.executionSessionId).length
      : 0;
    const pendingSkills = snapshot ? snapshot.skills.filter(isSkillDraftChanged).length : 0;
    const navBadges: Record<string, { count: number; unit: string }> = {
      main: { count: snapshot ? (snapshot.approvals ?? []).filter(approval => approval.status === 'pending').length : 0, unit: '待确认' },
      create: { count: pendingBriefs, unit: '待确认' },
      skills: { count: pendingSkills, unit: '待发布' },
    };
    let page: any = null;
    if (snapshot) {
      if (view === 'create') {
        page = (
          <create.CreatePage
            snapshot={snapshot}
            runAction={runAction}
            onOpenSession={openSession}
          />
        );
      } else if (view === 'main') {
        page = <main.MainPage snapshot={snapshot} runAction={runAction} onOpenSession={openSession} />;
      } else if (view === 'roles') {
        page = <studio.RolesPage snapshot={snapshot} runAction={runAction} />;
      } else if (view === 'skills') {
        page = (
          <studio.SkillsPage
            snapshot={snapshot}
            runAction={runAction}
            onOpenSession={openSession}
          />
        );
      } else if (view === 'platforms') {
        page = <studio.PlatformsPage snapshot={snapshot} runAction={runAction} />;
      }
    }

    const toastIcon = toast?.kind === 'error' ? 'alert' : toast?.kind === 'success' ? 'check' : 'info';

    return (
      <div className="cs-shell">
        <style>{STUDIO_CSS}</style>
        {snapshot ? (
          <>
            <aside className="cs-sidebar" aria-label={`${PRODUCT_NAME} 导航`}>
              <button type="button" className="cs-brand" onClick={() => navigate('main')} aria-label="返回主 Bot 入口">
                <span className="cs-brandMark"><Icon name="sparkle" size={20} /></span>
                <span className="cs-brandText">
                  <span className="cs-brandTitle">{PRODUCT_NAME}</span>
                </span>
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
                        <span className="cs-navBadge" title={`${badgeCount} 项${badge.unit}`}>{badgeCount}</span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </aside>

            <div className="cs-main">
              <header className="cs-topbar">
                <div className="cs-topMeta">
                  {busy ? <span className="cs-metaText">处理中…</span> : null}
                  <button type="button" className="cs-refreshBtn" onClick={refresh} aria-label="刷新工作区" title="刷新工作区" disabled={busy}>
                    <Icon name="refresh" size={16} />
                  </button>
                </div>
              </header>
              <div className="cs-scroll" ref={scrollRef}>{page}</div>
            </div>
          </>
        ) : (
          <div className="cs-loadingScreen" role="status" aria-live="polite">
            {loading ? (
              <>
                <Spinner size={22} />
                <div className="cs-loadingTitle">正在打开本地工作区</div>
              </>
            ) : (
              <div className="cs-loadError">
                <div className="cs-emptyIcon" style={{ margin: '0 auto 13px' }}><Icon name="alert" size={21} /></div>
                <div className="cs-loadingTitle">没能打开工作区</div>
                <div className="cs-loadingText" style={{ marginTop: 7 }}>{loadError || '请稍后重试。'}</div>
                <Button variant="primary" icon="refresh" iconSize={15} style={{ marginTop: 16 }} onClick={loadInitial}>
                  重新加载
                </Button>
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
    openSessionImpl = async (sessionId: string) => {
      const ready = await waitForNativeSession(ctx.sessions, sessionId);
      if (!ready) {
        throw new Error('会话已创建，但还没有出现在 DSH 会话列表中。请稍候从「创作记录」重试打开。');
      }
      ctx.uiWorkspace.openSession(sessionId);
    };
    ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'creator-studio' }, App));
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist',
      id: 'creator-studio',
      order: 12,
      label: PRODUCT_NAME,
    }, StudioIcon));
  }

  return {
    inject: ['slots', 'uiWorkspace', 'sessions'],
    apply,
    App,
    Icon,
    __components: {
      ...create,
      ...studio,
      ...main,
      ...core,
    },
  };
}
