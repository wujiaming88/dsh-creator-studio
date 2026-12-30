import type { StudioData } from '../shared/types';
import { PRODUCT_NAME } from '../shared/constants';
import { defaultApi } from './api';
import { createCore, isSkillDraftChanged } from './core';
import { createCreatePages } from './pages-create';
import { createStudioPages } from './pages-studio';
import { STUDIO_CSS } from './styles';
import type { ViewKey } from './types';
import { createRemoteConfigPage } from './remote/config-page';
import { RemoteControlStore } from './remote/control-store';
import { createRemoteCreatePage } from './remote/create-page';
import { RemoteSessionStore, readCachedRemoteSnapshot } from './remote/session-store';
import { REMOTE_STUDIO_CSS } from './remote/styles';
import { defaultRemoteApi, type RemoteApi } from './remote/api';
import { createWorkLocationPicker } from './work-location';

const WORK_LOCATION_KEY = 'creator-studio.work-location';
const SIDEBAR_COLLAPSED_KEY = 'creator-studio.sidebar.collapsed';
function storedWorkLocation(): 'local' | 'remote' {
  try {
    return typeof window !== 'undefined' && window.localStorage?.getItem(WORK_LOCATION_KEY) === 'remote' ? 'remote' : 'local';
  } catch {
    return 'local';
  }
}
function storedSidebarCollapsed(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage?.getItem(SIDEBAR_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
}
function persistSidebarCollapsed(collapsed: boolean) {
  try { window.localStorage?.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? '1' : '0'); } catch { /* Preference is best-effort. */ }
}

const NAV_ITEMS: Array<{ key: ViewKey; label: string; icon: string }> = [
  { key: 'create', label: '创作', icon: 'sparkle' },
  { key: 'roles', label: 'Bot', icon: 'role' },
  { key: 'skills', label: 'Skill', icon: 'skill' },
  { key: 'remote', label: '远端', icon: 'server' },
];

/**
 * Wait until the DSH Client sessions list knows a session created by the Host.
 * `uiWorkspace.openSession` retains synchronously from that list and throws for
 * an unknown id, so the `api-session/added` push or a list refresh must land first.
 */
export async function waitForNativeSession(
  sessions: any,
  sessionId: string,
  options: { attempts?: number; intervalMs?: number; refreshTimeoutMs?: number } = {},
): Promise<boolean> {
  const attempts = options.attempts ?? 30;
  const intervalMs = options.intervalMs ?? 100;
  const refreshTimeoutMs = options.refreshTimeoutMs ?? 400;
  const has = () => Boolean(sessions?.list?.getSnapshot?.()?.byId?.[sessionId]);
  if (has()) return true;
  const pull = async () => {
    try {
      if (typeof sessions?.refresh === 'function') {
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([
            Promise.resolve(sessions.refresh()),
            new Promise<void>(resolve => { timer = setTimeout(resolve, refreshTimeoutMs); }),
          ]);
        } finally {
          clearTimeout(timer);
        }
      }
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

export function assertStudioSnapshot(value: unknown): StudioData {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('工作区返回的数据为空，请重新加载。');
  }
  const data = value as Record<string, unknown>;
  const arrays = ['roles', 'skills', 'creations', 'conversations', 'pendingAttachments'];
  if (arrays.some(key => !Array.isArray(data[key]))) {
    throw new Error('工作区数据格式不完整，请重新加载；如果仍失败，请重载页面或更新雕龙阁。');
  }
  if (!('activeConversationId' in data)
    || (data.activeConversationId !== null && typeof data.activeConversationId !== 'string')) {
    throw new Error('工作区数据格式不完整，请重新加载；如果仍失败，请重载页面或更新雕龙阁。');
  }
  return data as unknown as StudioData;
}

export function createClientPlugin(React: any) {
  const { useState, useEffect, useRef, useSyncExternalStore } = React;
  const core = createCore(React);
  const studio = createStudioPages(React, core);
  const create = createCreatePages(React, core);
  const { Icon, Button, Spinner, Toast, Tooltip } = core;
  const { RemoteConfigPage } = createRemoteConfigPage(React, core);
  const { RemoteCreatePage } = createRemoteCreatePage(React, core, create.CreateWorkspace);
  const { WorkLocationPicker } = createWorkLocationPicker(React, core);
  let openSessionImpl: ((sessionId: string) => Promise<void>) | null = null;
  let retainSessionImpl: ((sessionId: string) => any) | null = null;
  let clientCtx: any = null;
  const chatAccess = {
    retainSession(sessionId: string) {
      if (!retainSessionImpl) {
        throw new Error('当前环境暂时无法读取 Bot 对话，请在 DSH 中打开该会话。');
      }
      return retainSessionImpl(sessionId);
    },
  };

  function StudioIcon({ size = 20 }: any) {
    return (
      <span style={{ display: 'grid', placeItems: 'center', width: size, height: size, color: 'inherit' }}>
        <Icon name="sparkle" size={Math.max(15, Number(size) - 3)} />
      </span>
    );
  }

  function AppInner(props: any = {}) {
    const api = props.__api || defaultApi;
    const [snapshot, setSnapshot] = useState(null as StudioData | null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [busy, setBusy] = useState(false);
    const pendingCountRef = useRef(0);
    const taskChainRef = useRef(Promise.resolve());
    const alive = useRef(true);
    const loadSeq = useRef(0);
    const openingSession = useRef(false);
    const toastSeq = useRef(0);
    const [toast, setToast] = useState(null as any);
    const remoteApi = (props.__remoteApi || defaultRemoteApi) as RemoteApi;
    const remoteControlRef = useRef(null as RemoteControlStore | null);
    if (!remoteControlRef.current) remoteControlRef.current = new RemoteControlStore(remoteApi);
    const remoteControl = remoteControlRef.current;
    useSyncExternalStore(remoteControl.subscribe, remoteControl.version, remoteControl.version);
    const remoteView = remoteControl.view;
    const remoteHosts = remoteControl.hosts;
    const prepareStatus = remoteControl.prepareConnect.status;
    const prepareError = remoteControl.prepareConnect.error;
    const previousPrepareStatusRef = useRef('idle');
    const explicitInitialLocation = props.__initialLocation === 'remote' || props.__initialLocation === 'local';
    const [location, setLocation] = useState((explicitInitialLocation ? props.__initialLocation : storedWorkLocation()) as 'local' | 'remote');
    const autoRestoreRemoteRef = useRef(!explicitInitialLocation && location === 'remote');
    function setWorkLocation(next: 'local' | 'remote') {
      setLocation(next);
      try { window.localStorage?.setItem(WORK_LOCATION_KEY, next); } catch { /* Preference is best-effort. */ }
    }
    const [locationBusy, setLocationBusy] = useState(false);
    const [remoteRefreshToken, setRemoteRefreshToken] = useState(0);
    const remoteStoresRef = useRef(new Map<string, RemoteSessionStore>());
    const localDraftsRef = useRef(new Map<string, string>());
    const [, setLocalDraftRevision] = useState(0);
    const localDraftKeyRef = useRef('new');
    const requestedView = props.__initialView || (props.__view === 'main' ? 'create' : props.__view) || (props.__initialFeature === 'remote' ? 'remote' : 'create');
    const initialView = NAV_ITEMS.some(item => item.key === requestedView) ? requestedView as ViewKey : 'create';
    const [view, setView] = useState(initialView);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(storedSidebarCollapsed);
    const scrollRef = useRef(null);

    function toggleSidebar() {
      const next = !sidebarCollapsed;
      setSidebarCollapsed(next);
      persistSidebarCollapsed(next);
    }

    function notify(message: string, kind = 'success') {
      toastSeq.current += 1;
      setToast({ id: toastSeq.current, message, kind });
    }

    async function loadInitial() {
      const sequence = loadSeq.current + 1;
      loadSeq.current = sequence;
      setLoading(true);
      setLoadError('');
      try {
        const data = assertStudioSnapshot(await api.snapshot());
        if (!alive.current || sequence !== loadSeq.current) return;
        setSnapshot(data);
        setLoading(false);
      } catch (error) {
        if (!alive.current || sequence !== loadSeq.current) return;
        setLoadError(error instanceof Error && error.message ? error.message : '无法读取本地工作区。');
        setLoading(false);
      }
    }

    useEffect(() => {
      alive.current = true;
      void loadInitial();
      return () => { alive.current = false; };
    }, []);

    useEffect(() => {
      let alive = true;
      (async () => {
        try { await remoteControl.init(); } catch { return; }
        if (!alive || !autoRestoreRemoteRef.current) return;
        const restored = remoteControl.view;
        if (!restored.host) { setWorkLocation('local'); return; }
        if (restored.phase === 'auth-required' || restored.phase === 'incompatible') return;
        try { await remoteControl.autoConnect(true); } catch (error) {
          if (alive) notify(remoteControl.view.message || (error instanceof Error && error.message ? error.message : '连接远端失败。'), 'error');
        }
      })();
      return () => { alive = false; };
    }, [remoteControl]);

    useEffect(() => () => { remoteControl.dispose(); }, [remoteControl]);

    useEffect(() => {
      const previous = previousPrepareStatusRef.current;
      previousPrepareStatusRef.current = prepareStatus;
      if (previous !== 'running') return;
      if (prepareStatus === 'done') notify('远端环境已准备并连接。', 'success');
      else if (prepareStatus === 'error') notify(prepareError || '远端环境准备失败，请重试。', 'error');
    }, [prepareStatus, prepareError]);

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

    async function enqueueTask<T>(task: () => Promise<T>): Promise<T> {
      pendingCountRef.current += 1;
      if (alive.current) setBusy(true);
      const run = taskChainRef.current.then(task, task);
      taskChainRef.current = run.then(() => undefined, () => undefined);
      try {
        return await run;
      } finally {
        pendingCountRef.current = Math.max(0, pendingCountRef.current - 1);
        if (alive.current) setBusy(pendingCountRef.current > 0);
      }
    }

    async function refresh() {
      try {
        const data = await enqueueTask(async () => assertStudioSnapshot(await api.snapshot()));
        if (!alive.current) return;
        setSnapshot(data);
        notify('已刷新本地工作区。', 'info');
      } catch (error) {
        if (alive.current) notify(error instanceof Error && error.message ? error.message : '刷新失败，请稍后重试。', 'error');
      }
    }

    async function runAction(type: string, payload: Record<string, unknown> = {}, successMessage?: string) {
      try {
        const response = await enqueueTask(async () => {
          const raw = await api.action(type, payload);
          if (!raw || typeof raw !== 'object' || !('snapshot' in raw)) {
            throw new Error('本地工作台返回了无法识别的结果，请刷新工作区后重试。');
          }
          return { ...(raw as any), snapshot: assertStudioSnapshot((raw as any).snapshot) } as any;
        });
        if (!alive.current) return response;
        setSnapshot(response.snapshot);
        if (successMessage) notify(successMessage, 'success');
        return response;
      } catch (error) {
        if (alive.current) notify(error instanceof Error && error.message ? error.message : '操作失败，请稍后重试。', 'error');
        return null;
      }
    }

    async function refreshSnapshot() {
      try {
        const data = await enqueueTask(async () => assertStudioSnapshot(await api.snapshot()));
        if (alive.current) setSnapshot(data);
      } catch {
        // The retained conversation remains readable; the next user action or
        // page load will surface any snapshot error with normal feedback.
      }
    }

    async function openSession(sessionId: string) {
      const opener = props.__openSession || openSessionImpl;
      if (!opener) {
        notify('当前环境无法打开 DSH 会话，请稍后重试。', 'error');
        return false;
      }
      if (openingSession.current) {
        notify('正在打开 DSH 会话，请稍候。', 'info');
        return false;
      }
      openingSession.current = true;
      notify('正在打开 DSH 会话…', 'info');
      try {
        await opener(sessionId);
        return true;
      } catch (error) {
        notify(error instanceof Error ? error.message : '打开 DSH 会话失败，请稍后重试。', 'error');
        return false;
      } finally {
        openingSession.current = false;
      }
    }

    function navigate(next: ViewKey) {
      setView(next);
    }

    function getRemoteSessionStore(hostId: string): RemoteSessionStore {
      let store = remoteStoresRef.current.get(hostId);
      if (!store) {
        store = props.__remoteStore && remoteStoresRef.current.size === 0
          ? props.__remoteStore as RemoteSessionStore
          : new RemoteSessionStore(remoteApi, hostId);
        // Re-entering the plugin remounts the shell. The Host status already
        // carries the last confirmed runtime snapshot; seed the new store with
        // it so the workspace paints immediately while a fresh snapshot loads
        // in the background.
        if (!store.snapshot && remoteView.host?.id === hostId) {
          const expectedDeployment = remoteView.capabilities?.deploymentId ?? remoteView.host?.deploymentId;
          const cached = readCachedRemoteSnapshot(hostId, expectedDeployment);
          const seed = remoteView.runtime && (!expectedDeployment || remoteView.runtime.deploymentId === expectedDeployment) ? remoteView.runtime : cached;
          if (seed) store.replace(seed);
        }
        remoteStoresRef.current.set(hostId, store);
      }
      return store;
    }

    function resetRemoteSessionStore(hostId: string): RemoteSessionStore {
      const store = new RemoteSessionStore(remoteApi, hostId);
      remoteStoresRef.current.set(hostId, store);
      return store;
    }

    async function chooseRemoteHost(hostId: string) {
      if (locationBusy) return;
      const summary = remoteHosts?.hosts.find(item => item.host.id === hostId);
      if (!summary) {
        notify('找不到该远端主机，请刷新后重试。', 'error');
        return;
      }
      setLocationBusy(true);
      try {
        if (remoteView.host?.id !== hostId) {
          await remoteControl.activateHost(hostId);
          notify('已切换到 ' + summary.host.name + '。旧主机的任务会继续运行，切回后会自动连接并继续查看。', 'info');
        }
        setWorkLocation('remote');
        try {
          await remoteControl.autoConnect(true);
        } catch (error) {
          notify(remoteControl.view.message || (error instanceof Error && error.message ? error.message : '连接远端失败。'), 'error');
        }
      } catch (error) {
        notify(error instanceof Error && error.message ? error.message : '切换远端主机失败。', 'error');
      } finally {
        setLocationBusy(false);
      }
    }

    async function refreshTopbar() {
      if (view === 'remote' || (view === 'create' && location === 'remote')) {
        try {
          await remoteControl.refresh();
          setRemoteRefreshToken(value => value + 1);
          notify(view === 'remote' ? '已刷新远端主机状态。' : '已刷新远端状态。', 'info');
        } catch (error) {
          notify(error instanceof Error && error.message ? error.message : '刷新远端失败。', 'error');
        }
        return;
      }
      await refresh();
    }

    const locationPicker = (
      <div className="cs-contextGroup cs-workLocationGroup">
        <span className="cs-contextLabel">工作位置</span>
        <WorkLocationPicker
          location={location}
          hosts={remoteHosts}
          view={remoteView}
          busy={locationBusy || prepareStatus === 'running'}
          onSelectLocal={() => setWorkLocation('local')}
          onSelectRemote={(hostId: string) => { void chooseRemoteHost(hostId); }}
          onManage={() => navigate('remote')}
        />
      </div>
    );

    function localUnavailable(title: string, withLocation = false) {
      const message = loading
        ? '正在打开本地工作区'
        : '没能打开工作区';
      const detail = loading ? '' : (loadError || '请稍后重试。');
      return (
        <div className={withLocation ? 'cs-page cs-createPage' : 'cs-page'}>
          {withLocation ? (
            <header className="cs-createTop">
              <div className="cs-createHeading">
                <div className="cs-createTitleRow">
                  <span className="cs-createEyebrow">创作</span>
                  <h1 className="cs-createTitle">本地工作区</h1>
                </div>
                <div className="cs-createContext" aria-label="当前工作位置">{locationPicker}</div>
              </div>
            </header>
          ) : null}
          <div className={withLocation ? 'cs-createStage' : undefined}>
            <div className="cs-loadingScreen" role={loading ? 'status' : 'alert'} aria-live="polite">
              {loading ? <Spinner size={22} /> : <div className="cs-emptyIcon"><Icon name="alert" size={21} /></div>}
              <div className="cs-loadingTitle">{title}</div>
              <div className="cs-loadingText">{message}</div>
              {detail ? <div className="cs-loadingText">{detail}</div> : null}
              {!loading ? <Button variant="primary" icon="refresh" iconSize={15} onClick={() => { void loadInitial(); }}>重新加载</Button> : null}
            </div>
          </div>
        </div>
      );
    }

    const pendingBriefs = snapshot
      ? snapshot.creations.filter(item => Boolean(item.brief) && !item.executedAt).length
      : 0;
    const pendingSkills = snapshot ? snapshot.skills.filter(isSkillDraftChanged).length : 0;
    const navBadges: Record<string, { count: number; unit: string }> = {
      create: { count: pendingBriefs, unit: '待确认' },
      skills: { count: pendingSkills, unit: '待发布' },
    };
    const localDraftKey = snapshot?.activeConversationId || 'new';
    localDraftKeyRef.current = localDraftKey;
    const localDraftController = {
      text: localDraftsRef.current.get(localDraftKey) || '',
      setText: (value: string) => {
        localDraftsRef.current.set(localDraftKeyRef.current, value);
        setLocalDraftRevision(previous => previous + 1);
      },
    };
    let page: any = null;
    if (view === 'remote') {
      page = (
        <RemoteConfigPage
          store={remoteControl}
          active
          refreshToken={remoteRefreshToken}
          onUseForCreation={() => {
            setWorkLocation('remote');
            navigate('create');
            void remoteControl.autoConnect(true).catch((error) => {
              notify(remoteControl.view.message || (error instanceof Error && error.message ? error.message : '连接远端失败。'), 'error');
            });
          }}
        />
      );
    } else if (view === 'create' && location === 'remote') {
      const activeHostId = remoteView.host?.id;
      page = (
        <RemoteCreatePage
          key={activeHostId || 'no-remote-host'}
          api={remoteApi}
          view={remoteView}
          store={activeHostId ? getRemoteSessionStore(activeHostId) : null}
          onResetStore={() => (activeHostId ? resetRemoteSessionStore(activeHostId) : new RemoteSessionStore(remoteApi))}
          locationPicker={locationPicker}
          onManage={() => navigate('remote')}
          onConnect={async () => {
            if (remoteControl.prepareConnect.status === 'running') {
              notify('远端环境正在准备，请稍候；完成后会自动连接。', 'info');
              return;
            }
            await remoteControl.autoConnect(true);
          }}
          notify={notify}
          refreshToken={remoteRefreshToken}
          active
        />
      );
    } else if (snapshot) {
      if (view === 'create') {
        page = (
          <create.CreatePage
            snapshot={snapshot}
            runAction={runAction}
            onOpenSession={openSession}
            chatAccess={chatAccess}
            dshClient={clientCtx}
            busy={busy}
            refreshSnapshot={refreshSnapshot}
            locationPicker={locationPicker}
            draftController={localDraftController}
            uploadAttachment={api.uploadAttachment ? (file: Blob, meta: { name: string; mediaType: string }) => api.uploadAttachment!(file, meta) : undefined}
          />
        );
      } else if (view === 'roles') {
        page = <studio.RolesPage snapshot={snapshot} runAction={runAction} busy={busy} />;
      } else if (view === 'skills') {
        page = (
          <studio.SkillsPage
            snapshot={snapshot}
            runAction={runAction}
            onOpenSession={openSession}
            busy={busy}
          />
        );
      } else {
        page = (
          <create.CreatePage
            snapshot={snapshot}
            runAction={runAction}
            onOpenSession={openSession}
            chatAccess={chatAccess}
            dshClient={clientCtx}
            busy={busy}
            refreshSnapshot={refreshSnapshot}
            locationPicker={locationPicker}
            draftController={localDraftController}
            uploadAttachment={api.uploadAttachment ? (file: Blob, meta: { name: string; mediaType: string }) => api.uploadAttachment!(file, meta) : undefined}
          />
        );
      }
    }
    if (!page) {
      if (view === 'create') page = localUnavailable('本地工作区', true);
      else if (view === 'roles') page = localUnavailable('Bot');
      else if (view === 'skills') page = localUnavailable('Skill');
    }

    const errorText = (error: unknown) => error instanceof Error && error.message ? error.message : '页面渲染时发生未知错误。';

    return (
      <div className={`cs-shell cs-shell--${view}`}>
        <style>{STUDIO_CSS + REMOTE_STUDIO_CSS}</style>
        <>
            <aside className={`cs-sidebar${sidebarCollapsed ? ' cs-sidebar--collapsed' : ''}`} aria-label={`${PRODUCT_NAME} 导航`}>
              <div className="cs-sidebarHead">
                <button type="button" className="cs-brand" onClick={() => navigate('create')} aria-label="返回创作入口">
                  <span className="cs-brandMark"><Icon name="sparkle" size={20} /></span>
                  <span className="cs-brandText">
                    <span className="cs-brandTitle">{PRODUCT_NAME}</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="cs-sidebarToggle"
                  onClick={toggleSidebar}
                  aria-label={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
                  title={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
                  aria-expanded={!sidebarCollapsed}
                >
                  <Icon name={sidebarCollapsed ? 'sidebarExpand' : 'sidebarCollapse'} size={17} />
                  {sidebarCollapsed ? null : <span className="cs-sidebarToggleLabel">收起</span>}
                </button>
              </div>
              <nav className="cs-nav" aria-label="工作区">
                {NAV_ITEMS.map(item => {
                  const active = view === item.key;
                  const badge = navBadges[item.key];
                  const badgeCount = badge?.count ?? 0;
                  const label = badge && badgeCount ? `${item.label} ${badgeCount}` : item.label;
                  const hint = badge && badgeCount ? `${item.label} · ${badgeCount} 项${badge.unit}` : item.label;
                  const navButton = (
                    <button
                      type="button"
                      key={item.key}
                      className={`cs-navItem${active ? ' cs-navItem--active' : ''}`}
                      onClick={() => navigate(item.key)}
                      aria-current={active ? 'page' : undefined}
                      aria-label={label}
                    >
                      <span className="cs-navIcon"><Icon name={item.icon} size={18} /></span>
                      <span className="cs-navLabel">{item.label}</span>
                      {badge && badgeCount ? (
                        <span className="cs-navBadge" title={`${badgeCount} 项${badge.unit}`}>{badgeCount}</span>
                      ) : null}
                    </button>
                  );
                  return sidebarCollapsed ? (
                    <Tooltip key={item.key} content={hint} side="right" align="center" delayDuration={250}>
                      {navButton}
                    </Tooltip>
                  ) : navButton;
                })}
              </nav>
            </aside>

            <div className="cs-main">
              <header className="cs-topbar">
                <div className="cs-topMeta">
                  {busy ? <span className="cs-metaText" role="status" aria-live="polite">处理中…</span> : null}
                  <button
                    type="button"
                    className="cs-refreshBtn"
                    onClick={() => { void refreshTopbar(); }}
                    aria-label={view === 'remote' || (view === 'create' && location === 'remote') ? '刷新远端状态' : '刷新工作区'}
                    title={view === 'remote' || (view === 'create' && location === 'remote') ? '刷新远端状态' : '刷新工作区'}
                    disabled={busy}
                  >
                    <Icon name="refresh" size={16} />
                  </button>
                </div>
              </header>
              <div className="cs-scroll" ref={scrollRef}>
                <core.ErrorBoundary
                  resetKey={view + ':' + (view === 'create' ? location : '')}
                  fallback={(error: unknown, reset: () => void) => (
                    <div className="cs-loadError" role="alert" style={{ margin: '72px auto', padding: '0 24px' }}>
                      <div className="cs-emptyIcon" style={{ margin: '0 auto 13px' }}><Icon name="alert" size={21} /></div>
                      <div className="cs-loadingTitle">当前页面暂时无法显示</div>
                      <div className="cs-loadingText" style={{ marginTop: 7 }}>{errorText(error)}</div>
                      <div className="cs-loadingText" style={{ marginTop: 7 }}>可以切换到其他页面继续操作，或重试当前页面。</div>
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 16 }}>
                        <Button icon="refresh" iconSize={15} onClick={reset}>重试当前页面</Button>
                        <Button variant="primary" icon="refresh" iconSize={15} onClick={props.__reload}>重新加载页面</Button>
                      </div>
                    </div>
                  )}
                >
                  {page}
                </core.ErrorBoundary>
              </div>
            </div>
          </>
        {toast ? <Toast tone={toast.kind}>{toast.message}</Toast> : null}
      </div>
    );
  }

  function LocalApp(props: any = {}) {
    const reloadPage = () => {
      if (typeof props.__reload === 'function') {
        props.__reload();
        return;
      }
      if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
        window.location.reload();
      }
    };
    return (
      <core.ErrorBoundary
        fallback={(error: unknown, reset: () => void) => (
          <div className="cs-shell">
            <style>{STUDIO_CSS}</style>
            <div className="cs-loadingScreen" role="alert">
              <div className="cs-loadError">
                <div className="cs-emptyIcon" style={{ margin: '0 auto 13px' }}><Icon name="alert" size={21} /></div>
                <div className="cs-loadingTitle">雕龙阁页面暂时无法显示</div>
                <div className="cs-loadingText" style={{ marginTop: 7 }}>{error instanceof Error && error.message ? error.message : '页面渲染时发生未知错误。'}</div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 16 }}>
                  <Button icon="refresh" iconSize={15} onClick={reset}>重试显示</Button>
                  <Button variant="primary" icon="refresh" iconSize={15} onClick={reloadPage}>重新加载页面</Button>
                </div>
              </div>
            </div>
          </div>
        )}
      >
        <AppInner {...props} __reload={reloadPage} />
      </core.ErrorBoundary>
    );
  }

  function App(props: any = {}) {
    return <LocalApp {...props} />;
  }

  function apply(ctx: any) {
    clientCtx = ctx;
    openSessionImpl = async (sessionId: string) => {
      const ready = await waitForNativeSession(ctx.sessions, sessionId);
      if (!ready) {
        throw new Error('会话已创建，但还没有出现在 DSH 会话列表中。请稍候从「创作记录」重试打开。');
      }
      ctx.uiWorkspace.openSession(sessionId);
    };
    if (typeof ctx.sessions?.retain === 'function') {
      retainSessionImpl = async (sessionId: string) => {
        const ready = await waitForNativeSession(ctx.sessions, sessionId);
        if (!ready) {
          throw new Error('Bot 会话还没有出现在 DSH 会话列表中。请稍后重试；发送新消息仍会进入同一条对话。');
        }
        return ctx.sessions.retain(sessionId, {
          source: 'gateway',
          facets: { conversation: true },
        });
      };
    }
    ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: 'creator-studio' }, App));
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist',
      id: 'creator-studio',
      order: 12,
      label: PRODUCT_NAME,
    }, StudioIcon));
  }

  return {
    inject: ['slots', 'uiWorkspace', 'sessions', 'uiSession'],
    apply,
    App,
    Icon,
    __components: {
      ...create,
      ...studio,
      ...core,
    },
  };
}
