import type { RemoteCommand, RemoteInteraction, RemoteRuntimeSnapshot, RemoteView } from '../../shared/remote';
import type { CreationRecord, StudioData } from '../../shared/types';
import { RemoteApiError, type RemoteApi, type RemoteEvent } from './api';
import { RemoteChatWindow, RemoteSessionStore, remoteOperationMemoryKey } from './session-store';
import { remoteBriefDigest } from './brief-digest';
import { REMOTE_PHASE_LABELS } from '../work-location';
import { createConversationModelPicker, createRuntimeModelPicker } from '../composer-model-picker';

const HEX64 = /^[a-f0-9]{64}$/;
const INITIAL_HISTORY_MESSAGES = 5;
const OLDER_HISTORY_MESSAGES = 15;
const NOOP_SUBSCRIBE = () => () => {};
const newId = () => 'remote-' + crypto.randomUUID();

function pickLatestConversation(conversations: any[]): string | null {
  return [...(conversations || [])]
    .filter(item => !item.archivedAt)
    .sort((a, b) => String(b.lastActiveAt || '').localeCompare(String(a.lastActiveAt || '')))[0]?.id || null;
}

function initialConversationId(store: any, explicit?: string | null): string | null {
  if (explicit) return explicit;
  const data = store?.snapshot?.data;
  if (!data) return null;
  const active = data.activeConversationId;
  if (active && (data.conversations || []).some((item: any) => item.id === active && !item.archivedAt)) return active;
  return pickLatestConversation(data.conversations || []);
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
function isTransportError(error: unknown): boolean {
  return error instanceof RemoteApiError && ['DISCONNECTED', 'NETWORK_ERROR', 'TIMEOUT'].includes(error.code);
}

/**
 * Remote creation is the same CreateWorkspace as local creation, with a remote
 * adapter underneath. It keeps the remote feature's own API, session store,
 * drafts, busy/error boundary and protocol semantics; it never falls back to
 * the local workspace and never reuses a local conversation ID.
 */
export function createRemoteCreatePage(React: any, core: any, CreateWorkspace: any) {
  const { useState, useEffect, useRef, useMemo, useSyncExternalStore } = React;
  const ConversationModelPicker = createConversationModelPicker(React, core);
  const RuntimeModelPicker = createRuntimeModelPicker(React, core);
  const {
    Button, IconButton, Field, TextInput, Select, Modal, ConfirmDialog, Notice, InlineError,
    Spinner, Icon, ErrorBoundary,
  } = core;

  function InteractionDialog({ interaction, api, onDone }: any) {
    const [answers, setAnswers] = useState({} as any);
    const [custom, setCustom] = useState({} as any);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const decision = useRef(newId());
    const submittedOutcome = useRef(undefined as any);
    const [submitted, setSubmitted] = useState(false);
    const questions = Array.isArray(interaction.request.questions) ? interaction.request.questions : [];
    const questionMode = interaction.event === 'user-questions/request';
    async function answer(outcome: any) {
      if (busy) return;
      setBusy(true);
      setError('');
      try {
        if (submittedOutcome.current === undefined) submittedOutcome.current = structuredClone(outcome);
        setSubmitted(true);
        await api.answer(interaction.eventId, submittedOutcome.current, decision.current);
        onDone();
      } catch (failure) {
        setError(messageOf(failure, '回答失败；请核对该请求仍有效。'));
      } finally {
        setBusy(false);
      }
    }
    return (
      <Modal
        title={questionMode ? '远端 Bot 想确认一下' : '远端权限确认'}
        subtitle="仅回答当前远端会话；取消观察不会停止远端任务。"
        busy={busy}
        onClose={onDone}
        footer={questionMode ? (
          <>
            <Button disabled={busy} onClick={() => answer({ answers: questions.map((q: any, i: number) => ({ id: q.id || String(i), selected: [] })) })}>跳过</Button>
            <Button
              variant="primary"
              loading={busy}
              onClick={() => answer({
                answers: questions.map((q: any, i: number) => ({
                  id: q.id || String(i),
                  selected: answers[i] || [],
                  ...(q.intent?.kind === 'approval' ? {} : { custom: custom[i] || '' }),
                })),
              })}
            >提交选择</Button>
          </>
        ) : (
          <>
            <Button disabled={busy} onClick={() => answer('rejected')}>拒绝</Button>
            <Button variant="primary" loading={busy} onClick={() => answer('allowed-once')}>允许本次</Button>
          </>
        )}
      >
        {questionMode ? (
          <div className="cs-askList">
            {questions.map((q: any, i: number) => {
              const selectedValues = answers[i] || [];
              const multi = Boolean(q.multiSelect ?? q.multi_select);
              return (
                <div className="cs-askItem" key={q.id || i}>
                  <div className="cs-askMeta">
                    {q.header ? <span className="cs-askHeader">{q.header}</span> : null}
                    <span className="cs-askMode">{multi ? '可多选' : '单选'}</span>
                  </div>
                  <div className="cs-askQuestion">{q.question}</div>
                  {q.detail ? <div className="cs-askQuestion">{q.detail}</div> : null}
                  {(q.options || []).length ? (
                    <div className="cs-askOptions" role={multi ? 'group' : 'radiogroup'} aria-label={q.question}>
                      {(q.options || []).map((option: any) => {
                        const selected = selectedValues.includes(option.label);
                        return (
                          <Button
                            key={option.label}
                            variant="quiet"
                            role={multi ? 'checkbox' : 'radio'}
                            aria-checked={selected}
                            aria-label={option.label}
                            disabled={busy || submitted}
                            className={'cs-askOption' + (selected ? ' cs-askOption--selected' : '')}
                            onClick={() => setAnswers({
                              ...answers,
                              [i]: multi
                                ? (selected ? selectedValues.filter((value: string) => value !== option.label) : [...selectedValues, option.label])
                                : [option.label],
                            })}
                          >
                            <span className="cs-askCheck" aria-hidden="true">{selected ? <Icon name="check" size={12} /> : null}</span>
                            <span className="cs-askOptionText">
                              <span className="cs-askOptionLabel">{option.label}</span>
                              {option.description ? <span className="cs-askOptionDesc">{option.description}</span> : null}
                            </span>
                          </Button>
                        );
                      })}
                    </div>
                  ) : null}
                  <Field label="其他回答">
                    <TextInput
                      value={custom[i] || ''}
                      disabled={busy || submitted || q.intent?.kind === 'approval'}
                      onChange={(event: any) => setCustom({ ...custom, [i]: event.target.value })}
                    />
                  </Field>
                </div>
              );
            })}
          </div>
        ) : (
          <pre className="cs-approvalPre">{JSON.stringify(interaction.request, null, 2)}</pre>
        )}
        {error ? <InlineError>{error}</InlineError> : null}
      </Modal>
    );
  }

  function RemotePageFrame({ locationPicker, title, eyebrow, onManage, children }: any) {
    return (
      <div className="cs-page cs-createPage">
        <header className="cs-createTop">
          <div className="cs-createHeading">
            <div className="cs-createTitleRow">
              {eyebrow ? <span className="cs-createEyebrow">{eyebrow}</span> : null}
              <h1 className="cs-createTitle">{title}</h1>
            </div>
            <div className="cs-createContext" aria-label="当前工作位置">{locationPicker}</div>
          </div>
          {onManage ? (
            <div className="cs-createTopActions">
              <Button size="sm" variant="quiet" icon="settings" iconSize={15} onClick={onManage}>管理远端…</Button>
            </div>
          ) : null}
        </header>
        <div className="cs-createStage">{children}</div>
      </div>
    );
  }

  /** 首次没有缓存时先渲染工作区骨架，保留页面结构与已知主机信息。 */
  function RemoteWorkspaceSkeleton({ hostName }: any) {
    return (
      <div className="cs-remoteSkeleton" role="status" aria-label="正在读取远端工作区" aria-live="polite">
        <div className="cs-remoteSkeletonStatus">
          <Spinner size={16} />
          <div className="cs-remoteSkeletonStatusCopy">
            <span className="cs-remoteSkeletonTitle">正在读取远端工作区</span>
            <span className="cs-remoteSkeletonSub">{hostName ? `${hostName} · 正在同步任务与对话` : '正在同步任务与对话'}</span>
          </div>
          <span className="cs-remoteSkeletonTag"><Icon name="refresh" size={12} />后台加载</span>
        </div>
        <div className="cs-remoteSkeletonStage" aria-hidden="true">
          <div className="cs-remoteSkeletonContext"><span /><span /><span /><span /></div>
          <div className="cs-remoteSkeletonChat">
            <div className="cs-remoteSkeletonMessage">
              <span className="cs-remoteSkeletonAvatar" />
              <div className="cs-remoteSkeletonMessageCopy"><span className="cs-remoteSkeletonLine cs-remoteSkeletonLine--short" /><span className="cs-remoteSkeletonLine" /><span className="cs-remoteSkeletonLine cs-remoteSkeletonLine--medium" /></div>
            </div>
            <div className="cs-remoteSkeletonMessage cs-remoteSkeletonMessage--user">
              <div className="cs-remoteSkeletonMessageCopy"><span className="cs-remoteSkeletonLine cs-remoteSkeletonLine--medium" /><span className="cs-remoteSkeletonLine cs-remoteSkeletonLine--short" /></div>
            </div>
            <div className="cs-remoteSkeletonMessage">
              <span className="cs-remoteSkeletonAvatar" />
              <div className="cs-remoteSkeletonMessageCopy"><span className="cs-remoteSkeletonLine cs-remoteSkeletonLine--short" /><span className="cs-remoteSkeletonLine" /><span className="cs-remoteSkeletonLine cs-remoteSkeletonLine--medium" /></div>
            </div>
          </div>
          <div className="cs-remoteSkeletonComposer">
            <span className="cs-remoteSkeletonAttach" />
            <span className="cs-remoteSkeletonInput"><span /><span /></span>
            <span className="cs-remoteSkeletonSend" />
          </div>
        </div>
      </div>
    );
  }

  function RemoteCreateInner(props: any) {
    const api: RemoteApi = props.api;
    const view: RemoteView = props.view;
    const active = props.active !== false;
    const notify = typeof props.notify === 'function' ? props.notify : () => {};
    const locationPicker = props.locationPicker;
    const onManage = props.onManage;
    const expectedDeployment = view.capabilities?.deploymentId ?? view.host?.deploymentId;
    const runtimeFallback = view.phase === 'ready' && view.host?.id && view.runtime
      && (!expectedDeployment || view.runtime.deploymentId === expectedDeployment) ? view.runtime : null;
    const [sessionStore, setSessionStore] = useState(props.store || null);
    const [current, setCurrent] = useState(() => initialConversationId({ snapshot: sessionStore?.snapshot || runtimeFallback }, props.__initialCurrent));
    const [loading, setLoading] = useState(() => !sessionStore?.snapshot);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [connection, setConnection] = useState('connected' as 'connected' | 'reconnecting' | 'disconnected');
    const [connectionError, setConnectionError] = useState('');
    const [busy, setBusy] = useState(false);
    const [confirm, setConfirm] = useState(null as any);
    const initialConversation = (sessionStore?.snapshot?.data?.conversations || runtimeFallback?.data?.conversations || []).find((item: any) => item.id === current && !item.archivedAt) || null;
    const initialChatKey = `${current || 'new'}:${initialConversation?.sessionId || ''}`;
    const [chatWindow, setChatWindow] = useState(() => sessionStore ? sessionStore.chatWindow(initialChatKey) : new RemoteChatWindow());
    const [chatRevision, setChatRevision] = useState(0);
    const [followNonce, setFollowNonce] = useState(0);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [interactions, setInteractions] = useState([] as RemoteInteraction[]);
    const [gateBusy, setGateBusy] = useState(false);
    const [queueBusy, setQueueBusy] = useState(null as { id: string; kind: 'steer' | 'remove' } | null);
    const [queueNotice, setQueueNotice] = useState('');
    const aliveRef = useRef(true);
    const loadGeneration = useRef(0);
    const busyRef = useRef(false);
    const queueBusyRef = useRef(false);
    const currentRef = useRef(current);
    const sessionStoreRef = useRef(sessionStore);
    const chatWindowRef = useRef(chatWindow);
    const activeRef = useRef(active);
    const connectionRef = useRef(connection);
    currentRef.current = current;
    connectionRef.current = connection;
    sessionStoreRef.current = sessionStore;
    chatWindowRef.current = chatWindow;
    activeRef.current = active;

    const ready = view.phase === 'ready' && Boolean(view.host) && Boolean(sessionStore);
    const snapshot = sessionStore?.snapshot || runtimeFallback;
    const data = snapshot?.data;
    const runtimeCatalog = data?.runtimeCatalog;
    const conversations = data?.conversations || [];
    const conversation = conversations.find((item: any) => item.id === current && !item.archivedAt) || null;
    const creation = conversation ? data?.creations?.find((item: any) => item.conversationId === conversation.id) || null : null;
    const role = conversation?.botId ? data?.roles?.find((item: any) => item.id === conversation.botId) || null : null;
    const termination = creation ? snapshot?.terminations?.[creation.id] : undefined;
    const draftKey = current || 'new';
    const draft = sessionStore ? sessionStore.draft(draftKey) : { text: '', attachments: [], busy: false, error: '' } as any;
    const writable = ready && !draft.terminated && !termination?.requestedAt && !conversation?.archivedAt;
    const composerDisabled = connection !== 'connected' || !writable || !sessionStore || sessionStore.locked(draftKey) || Boolean(draft.admitted) || Boolean(draft.uploading);
    const specLocked = !writable || !sessionStore || sessionStore.locked(draftKey) || Boolean(draft.admitted) || Boolean(draft.uploading);
    const canTerminate = ready && !termination?.abandonedAt && !conversation?.archivedAt;

    const subscribeStore = sessionStore ? sessionStore.subscribe : NOOP_SUBSCRIBE;
    const readStoreVersion = sessionStore ? sessionStore.version : () => 0;
    useSyncExternalStore(subscribeStore, readStoreVersion, readStoreVersion);

    useEffect(() => {
      aliveRef.current = true;
      return () => {
        aliveRef.current = false;
        loadGeneration.current += 1;
      };
    }, []);

    function fail(message: string) {
      setError(message);
      notify(message, 'error');
    }

    function applySnapshot(fresh: RemoteRuntimeSnapshot) {
      const currentStore = sessionStoreRef.current;
      if (!currentStore) return;
      if (currentStore.snapshot && currentStore.snapshot.deploymentId !== fresh.deploymentId) {
        const nextStore = typeof props.onResetStore === 'function' ? props.onResetStore() : new RemoteSessionStore(api);
        const resolved = nextStore || new RemoteSessionStore(api);
        sessionStoreRef.current = resolved;
        setSessionStore(resolved);
        resolved.replace(fresh);
        return;
      }
      currentStore.replace(fresh);
    }

    function normalizedSnapshot(): StudioData | null {
      if (!data) return null;
      const activeId = current && conversations.some((item: any) => item.id === current && !item.archivedAt) ? current : null;
      const artifacts = { ...(data.artifacts || {}) } as Record<string, any>;
      for (const record of data.creations || []) {
        const term = snapshot?.terminations?.[record.id];
        if (!record.completedAt || term?.requestedAt) delete artifacts[record.id];
      }
      return {
        ...data,
        activeConversationId: activeId,
        pendingAttachments: (data.pendingAttachments || []).filter((item: any) => !item.conversationId || item.conversationId === activeId),
        artifacts,
      };
    }

    async function loadInitial() {
      const generation = ++loadGeneration.current;
      const store = sessionStoreRef.current;
      if (!store || view.phase !== 'ready' || !view.host) {
        setLoading(false);
        return;
      }
      setLoading(!store.snapshot && !runtimeFallback);
      setRefreshing(true);
      setError('');
      try {
        let target = currentRef.current;
        let fresh: RemoteRuntimeSnapshot;
        try {
          fresh = await api.snapshot(target || undefined);
        } catch (failure) {
          if (!target) throw failure;
          target = null;
          fresh = await api.snapshot();
        }
        if (generation !== loadGeneration.current) return;
        if (target && !fresh.data.conversations.some((item: any) => item.id === target && !item.archivedAt)) {
          target = pickLatestConversation(fresh.data.conversations);
          if (target) fresh = await api.snapshot(target);
        } else if (!target) {
          target = pickLatestConversation(fresh.data.conversations);
          if (target) fresh = await api.snapshot(target);
        }
        if (generation !== loadGeneration.current) return;
        applySnapshot(fresh);
        currentRef.current = target;
        setCurrent(target);
        setLoading(false);
      } catch (failure) {
        if (generation !== loadGeneration.current) return;
        if (isTransportError(failure)) return;
        setError(messageOf(failure, '读取远端工作区失败。'));
        setLoading(false);
      } finally {
        if (generation === loadGeneration.current) setRefreshing(false);
      }
    }

    useEffect(() => {
      const store = sessionStoreRef.current;
      if (store && !store.snapshot && runtimeFallback) store.replace(runtimeFallback);
    }, [sessionStore, runtimeFallback]);

    useEffect(() => {
      void loadInitial();
      return () => { loadGeneration.current += 1; };
    }, [api, view.host?.id, view.phase, sessionStore]);

    async function refreshFor(id: string) {
      try {
        const fresh = await api.snapshot(id);
        if (currentRef.current === id || currentRef.current === null) {
          applySnapshot(fresh);
          currentRef.current = id;
          setCurrent(id);
        }
      } catch (failure) {
        setError(messageOf(failure, '读取远端对话失败。'));
      }
    }

    useEffect(() => {
      if (!data) return;
      const activeConversations = data.conversations.filter((item: any) => !item.archivedAt);
      if (!current || !activeConversations.some((item: any) => item.id === current)) {
        const next = pickLatestConversation(activeConversations);
        if (next !== current) {
          currentRef.current = next;
          setCurrent(next);
          if (next && !loading && !refreshing) void refreshFor(next);
        }
      }
    }, [data, current]);

    const sessionId = conversation?.sessionId || '';

    // Keep the rendered conversation while the observation link reconnects or
    // the sidebar switches pages; the store caches one window per conversation
    // session, and only a different session/conversation selects another one.
    useEffect(() => {
      const win = sessionStore ? sessionStore.chatWindow(`${conversation?.id || 'new'}:${sessionId}`) : new RemoteChatWindow();
      chatWindowRef.current = win;
      setChatWindow(win);
      setChatRevision((value: number) => value + 1);
    }, [api, sessionId, conversation?.id, sessionStore]);

    useEffect(() => {
      if (!active || view.phase !== 'ready' || !sessionId) return;
      const win = chatWindowRef.current;
      let valid = true;
      const update = () => { if (valid) setChatRevision((value: number) => value + 1); };
      const stop = api.follow(sessionId, (frame: any) => {
        if (!valid) return;
        win.apply(frame);
        update();
      }, (failure: Error) => {
        if (!valid) return;
        win.error = failure.message;
        win.running = null;
        update();
      }, () => {
        if (!valid || !win.error) return;
        win.error = '';
        update();
      });
      api.sessionState(sessionId).then((state: any) => {
        if (!valid) return;
        win.setSessionState(state);
        update();
      }).catch((failure: Error) => {
        if (!valid || isTransportError(failure)) return;
        win.error = failure.message;
        update();
      });
      return () => { valid = false; stop(); };
    }, [api, sessionId, conversation?.id, view.phase, active, followNonce]);

    useEffect(() => {
      if (!active || view.phase !== 'ready' || !sessionId || !current) return;
      const win = chatWindowRef.current;
      // A cached window already has confirmed history; follow refreshes the tail
      // in the background and older pages load on demand. Never re-read the
      // whole session just because the page was mounted again.
      if (win.historyLoaded) return;
      let valid = true;
      (async () => {
        try {
          // First paint only needs the latest few messages; the follow snapshot
          // and on-demand older pages provide the rest.
          const value = await api.readSession(sessionId, undefined, INITIAL_HISTORY_MESSAGES);
          if (!valid || chatWindowRef.current !== win) return;
          const records = value.records || value.entries || [];
          const before = win.records.length;
          win.merge(records);
          win.historyLoaded = true;
          if (typeof value.hasMore === 'boolean' && before <= records.length) win.hasMore = value.hasMore;
          setChatRevision((n: number) => n + 1);
        } catch {
          // The follow stream and the state poll remain the primary channels.
        }
      })();
      return () => { valid = false; };
    }, [api, sessionId, current, view.phase, active, followNonce]);

    useEffect(() => {
      if (!active || view.phase !== 'ready' || !conversation?.sessionId || !current) return;
      const target = current;
      const sid = conversation.sessionId;
      let valid = true;
      let reading = false;
      const timer = setInterval(async () => {
        if (reading || !valid || connectionRef.current !== 'connected') return;
        reading = true;
        try {
          const [fresh, state] = await Promise.all([
            api.snapshot(target),
            api.sessionState(sid).catch(() => null),
          ]);
          if (!valid || currentRef.current !== target) return;
          applySnapshot(fresh);
          if (state) {
            const win = chatWindowRef.current;
            win.setSessionState(state);
            setChatRevision((value: number) => value + 1);
          }
        } catch (failure) {
          if (valid && !isTransportError(failure)) setError(messageOf(failure, '远端权威状态暂不可读取；保留上次确认的记录。'));
        } finally {
          reading = false;
        }
      }, 2000);
      return () => { valid = false; clearInterval(timer); };
    }, [api, current, conversation?.sessionId, view.phase, active]);

    useEffect(() => {
      if (!active || view.phase !== 'ready') {
        setInteractions([]);
        setConnection('connected');
        setConnectionError('');
        return;
      }
      let valid = true;
      let generation = -1;
      let connected = true;
      const canceled = new Set<string>();
      const stop = api.events((event: RemoteEvent) => {
        if (!valid) return;
        if (event.type === 'reconnecting') {
          connected = false;
          generation = -1;
          canceled.clear();
          setInteractions([]);
          setConnection('reconnecting');
          setConnectionError('');
          return;
        }
        if (!connected && event.type !== 'ready') return;
        if (event.type === 'ready') {
          if (!connected) {
            setConnection('connected');
            setConnectionError('');
          }
          connected = true;
        }
        const eventGeneration = event.type === 'interaction' ? event.interaction.generation : event.generation;
        if (eventGeneration < generation) return;
        if (eventGeneration > generation) {
          generation = eventGeneration;
          canceled.clear();
          setInteractions([]);
        }
        if (event.type === 'cancel') {
          canceled.add(eventGeneration + '/' + event.eventId);
          setInteractions(items => items.filter(item => item.eventId !== event.eventId));
        } else if (event.type === 'interaction') {
          const key = eventGeneration + '/' + event.interaction.eventId;
          if (!canceled.has(key)) {
            setInteractions(items => [...items.filter(item => item.eventId !== event.interaction.eventId), event.interaction]);
          }
        } else {
          setInteractions([]);
          if (event.type === 'disconnected') {
            connected = false;
            setConnection('disconnected');
            setConnectionError(event.message || '远端观察已断开，问题请求已过期；重新连接读取。');
          }
        }
      }, (failure: Error) => {
        if (valid) {
          connected = false;
          generation = -1;
          canceled.clear();
          setInteractions([]);
          setConnection('disconnected');
          setConnectionError(failure.message);
        }
      }, () => {
        if (valid) {
          connected = true;
          setConnection('connected');
          setConnectionError('');
        }
      });
      return () => { valid = false; stop(); };
    }, [api, view.phase, active]);

    async function refreshCurrent() {
      try {
        const fresh = await api.snapshot(currentRef.current || undefined);
        applySnapshot(fresh);
      } catch {
        // The last confirmed snapshot stays readable; the next action or poll
        // surfaces the error with the normal feedback.
      }
    }

    const lastConnectionRef = useRef(connection);
    useEffect(() => {
      const previous = lastConnectionRef.current;
      lastConnectionRef.current = connection;
      if (connection !== 'connected' || previous === 'connected') return;
      if (!sessionStoreRef.current?.snapshot) void loadInitial();
      else void refreshCurrent();
    }, [connection]);

    const refreshToken = props.refreshToken || 0;
    useEffect(() => {
      if (!ready || !refreshToken) return;
      void refreshCurrent();
    }, [refreshToken]);

    async function loadOlder() {
      const win = chatWindowRef.current;
      const id = currentRef.current;
      const sid = conversation?.sessionId;
      if (!sid || !id || loadingOlder) return;
      setLoadingOlder(true);
      try {
        const value = await api.readSession(sid, win.before, OLDER_HISTORY_MESSAGES);
        if (currentRef.current === id && chatWindowRef.current === win) {
          win.prepend(value.records || value.entries || [], Boolean(value.hasMore));
          win.historyLoaded = true;
          setChatRevision((n: number) => n + 1);
        }
      } catch (failure) {
        setError(messageOf(failure, '读取历史失败。'));
      } finally {
        setLoadingOlder(false);
      }
    }

    function makeCommand(action: string, payload: Record<string, unknown>, target: string | null, creationId?: string, extra?: Record<string, unknown>): RemoteCommand {
      const { conversationId: _conversationId, creationId: _creationId, ...rest } = payload || {};
      const key = creationId ? 'creation:' + creationId : target ? 'conversation:' + target : null;
      const revisions = sessionStoreRef.current?.snapshot?.revisions || {};
      const base: any = {
        operationId: newId(),
        action,
        ...(target ? { conversationId: target } : {}),
        ...(creationId ? { creationId } : {}),
        payload: action === 'conversation.create' ? { ...rest, conversationId: target } : rest,
        ...(extra || {}),
      };
      if (base.expectedRevision === undefined && action !== 'conversation.create' && key && revisions[key] !== undefined) {
        base.expectedRevision = revisions[key];
      }
      return base as RemoteCommand;
    }

    async function submitAction(action: string, payload: Record<string, unknown> = {}, target: string | null = currentRef.current, creationId?: string, extra?: Record<string, unknown>) {
      const store = sessionStoreRef.current;
      if (!store) {
        fail('远端工作区尚未读取，请稍后重试。');
        return null;
      }
      if (!target && action !== 'conversation.create') {
        fail('请先选择 Bot 或新建对话。');
        return null;
      }
      const command = makeCommand(action, payload, target, creationId, extra);
      const key = creationId ? 'creation:' + creationId : target ? 'conversation:' + target : null;
      if (action !== 'conversation.create' && key && command.expectedRevision === undefined) {
        try {
          const fresh = await api.snapshot(target || undefined);
          applySnapshot(fresh);
          const revision = sessionStoreRef.current?.snapshot?.revisions?.[key];
          if (revision !== undefined) command.expectedRevision = revision;
        } catch {
          // The explicit error below is more actionable than a stale read.
        }
      }
      if (action !== 'conversation.create' && key && command.expectedRevision === undefined) {
        fail('远端状态尚未同步，请重新读取后再试。');
        return null;
      }
      try {
        const response = await store.submit(command);
        const status = response.receipt.status;
        if (status === 'committed' || status === 'admitted') {
          if (response.receipt.viewUnavailable) setError('远端已接受，但视图暂不可用；请刷新，不要重新执行。');
          if (target && currentRef.current === target) {
            if (response.snapshot) applySnapshot(response.snapshot);
            else {
              try {
                applySnapshot(await api.snapshot(target));
              } catch {
                try { applySnapshot(await api.snapshot()); } catch { /* keep last confirmed */ }
              }
            }
          } else if (currentRef.current) {
            try { applySnapshot(await api.snapshot(currentRef.current)); } catch { /* keep last confirmed */ }
          }
          return response;
        }
        if (status === 'rejected') {
          const message = response.receipt.error?.message
            || (target ? store.draft(store.operationKey(action, target)).error : '')
            || '远端操作被拒绝。';
          fail(message);
          return null;
        }
        setError('操作尚未确认，请查询原操作；不要重发。');
        return null;
      } catch (failure) {
        fail(messageOf(failure, '远端操作结果未知；请查询原操作，不要重发。'));
        return null;
      }
    }

    async function createConversation() {
      const store = sessionStoreRef.current;
      if (!store) return null;
      if (store.pending().some(([, pending]: any) => pending.operation?.action === 'conversation.create')) {
        fail('上次建会话操作尚待核对，请先查询原操作，不能换新 ID 重发。');
        return null;
      }
      const target = newId();
      const command: RemoteCommand = { operationId: newId(), action: 'conversation.create', conversationId: target, payload: { conversationId: target } };
      try {
        const response = await store.submit(command);
        if (response.receipt.status !== 'committed' && response.receipt.status !== 'admitted') {
          const message = response.receipt.error?.message || store.draft(target).error || '新建远端对话未成功。';
          fail(message);
          return null;
        }
        const result = response.receipt.result as any;
        const createdId = result?.id || result?.conversationId || target;
        const previous = store.draft('new');
        if (previous.text) {
          store.draft(createdId).text = previous.text;
          previous.text = '';
          store.emit();
        }
        currentRef.current = createdId;
        setCurrent(createdId);
        let fresh = response.snapshot;
        if (!fresh || fresh.data.activeConversationId !== createdId) fresh = await api.snapshot(createdId);
        applySnapshot(fresh);
        setError('');
        return { ...response, result: result ?? { id: createdId } };
      } catch (failure) {
        fail(messageOf(failure, '新建远端对话结果未知；请查询原操作，不要换新 ID 重发。'));
        return null;
      }
    }

    async function uploadAttachment(file: Blob, meta: { name: string; mediaType: string }) {
      if (!ready) throw new Error('远端尚未连接，请先连接并预检。');
      if (typeof api.uploadAttachment !== 'function') throw new Error('当前远端客户端不支持流式上传。');
      const target = await ensureConversation();
      if (!target) throw new Error('请先选择 Bot 或新建对话。');
      return api.uploadAttachment(file, meta);
    }

    async function ensureConversation(): Promise<string | null> {
      const currentId = currentRef.current;
      const store = sessionStoreRef.current;
      if (currentId && store?.snapshot?.data.conversations.some((item: any) => item.id === currentId && !item.archivedAt)) {
        if (store.snapshot.revisions['conversation:' + currentId] === undefined) {
          try { applySnapshot(await api.snapshot(currentId)); } catch (failure) {
            fail(messageOf(failure, '读取远端对话失败。'));
            return null;
          }
        }
        return currentId;
      }
      const created = await createConversation();
      return created ? currentRef.current : null;
    }

    async function runAction(type: string, payload: Record<string, unknown> = {}, successMessage?: string) {
      if (!ready) {
        fail('远端尚未连接，请先连接并预检。');
        return null;
      }
      try {
        if (type === 'conversation.create') {
          const response = await createConversation();
          if (response && successMessage) notify(successMessage, 'success');
          return response;
        }
        if (type === 'conversation.select') {
          const id = typeof payload.conversationId === 'string' ? payload.conversationId : '';
          if (!id) {
            fail('缺少对话 ID。');
            return null;
          }
          const fresh = await api.snapshot(id);
          applySnapshot(fresh);
          currentRef.current = id;
          setCurrent(id);
          return { result: null, snapshot: fresh };
        }
        if (type === 'model.catalog') {
          const target = currentRef.current;
          if (!target) {
            fail('请先新建对话并选择 Bot。');
            return null;
          }
          const response = await submitAction('model.catalog', {}, target);
          if (!response) return null;
          return { result: response.receipt.result, receipt: response.receipt, snapshot: response.snapshot };
        }
        if (type === 'creation.execute') {
          const creationId = typeof payload.creationId === 'string' ? payload.creationId : '';
          const store = sessionStoreRef.current;
          const record = store?.snapshot?.data.creations.find((item: any) => item.id === creationId);
          if (!record?.brief) {
            fail('找不到可执行的任务书，请刷新后重试。');
            return null;
          }
          const digest = await remoteBriefDigest(record.brief);
          const revision = store?.snapshot?.revisions['creation:' + record.id];
          const response = await submitAction(
            'creation.execute',
            { title: payload.title, content: payload.content },
            record.conversationId,
            record.id,
            { ...(revision !== undefined ? { expectedRevision: revision } : {}), expectedBriefDigest: digest },
          );
          if (response && successMessage) notify(successMessage, 'success');
          return response;
        }
        let target = typeof payload.conversationId === 'string' && payload.conversationId ? payload.conversationId : currentRef.current;
        if ((type === 'conversation.bot.set' || type === 'attachment.add') && !target) {
          target = await ensureConversation();
          if (!target) return null;
        }
        if (type === 'attachment.clear' && !target) {
          return { result: null, snapshot: normalizedSnapshot() };
        }
        if (!target) {
          fail('请先选择 Bot 或新建对话。');
          return null;
        }
        const response = await submitAction(type, payload, target);
        if (response && successMessage) notify(successMessage, 'success');
        return response;
      } catch (failure) {
        fail(messageOf(failure, '远端操作失败。'));
        return null;
      }
    }

    async function perform(fn: () => Promise<boolean>, successMessage?: string) {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(true);
      setError('');
      try {
        const ok = await fn();
        if (ok && successMessage) notify(successMessage, 'success');
        return ok;
      } catch (failure) {
        fail(messageOf(failure, '远端操作失败。'));
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    }

    async function recoverDraft(id: string) {
      const store = sessionStoreRef.current;
      if (!store) return;
      await perform(async () => {
        await store.recover(id);
        await refreshCurrent();
        return true;
      }, '原操作已核对。');
    }

    async function stopCurrentTurn() {
      const target = currentRef.current;
      if (!target) return;
      await perform(async () => Boolean(await submitAction('session.cancel', {}, target)));
    }

    async function abandonCurrent() {
      const target = currentRef.current;
      const store = sessionStoreRef.current;
      if (!target || !store) return false;
      return perform(async () => {
        let creationId = creation?.id as string | undefined;
        let extra: Record<string, unknown> = {};
        if (!creationId) {
          const reservation = store.draft(remoteOperationMemoryKey('creation.abandon', target));
          reservation.busy = true;
          store.emit();
          try {
            const authority = await api.snapshot(target);
            applySnapshot(authority);
            const found = authority.data.creations.find((item: any) => item.conversationId === target);
            if (!found) throw new Error('远端尚未确认本次创作；请先停止当前轮次并重新读取，不会重发原消息。');
            creationId = found.id;
            extra = { expectedRevision: authority.revisions['creation:' + found.id] };
          } finally {
            reservation.busy = false;
            store.emit();
          }
        }
        const response = await submitAction('creation.abandon', { queue: 'discard' }, target, creationId, extra);
        return Boolean(response);
      });
    }

    async function retryChat() {
      try {
        if (typeof props.onConnect === 'function') await props.onConnect();
      } catch (failure) {
        setError(messageOf(failure, '重新连接远端失败。'));
        return;
      }
      const win = chatWindowRef.current;
      if (win.error) {
        win.error = '';
        win.running = null;
        setChatRevision((value: number) => value + 1);
      }
      setFollowNonce((value: number) => value + 1);
      void loadInitial();
    }

    async function updateQueueItem(itemId: string, kind: 'steer' | 'remove') {
      const sid = conversation?.sessionId;
      if (!sid || queueBusyRef.current) return;
      queueBusyRef.current = true;
      const target = currentRef.current;
      const win = chatWindowRef.current;
      setQueueBusy({ id: itemId, kind });
      setQueueNotice('');
      try {
        await api.updateQueue(sid, itemId, { kind });
      } catch (failure) {
        try {
          const state = await api.sessionState(sid);
          if (currentRef.current === target && chatWindowRef.current === win) {
            win.setSessionState(state);
            setChatRevision((value: number) => value + 1);
          }
        } catch { /* The next poll retries authoritative state. */ }
        const code = (failure as any)?.code;
        if (code === 'STEER_UNAVAILABLE') setQueueNotice('当前轮次已结束，无法立即追加；消息仍在待发送队列。');
        else if (code === 'QUEUE_ITEM_NOT_FOUND') setQueueNotice('这条待发送消息已被处理或移除。');
        else setQueueNotice(messageOf(failure, '更新待发送队列失败。'));
        queueBusyRef.current = false;
        setQueueBusy(null);
        return;
      }
      try {
        const state = await api.sessionState(sid);
        if (currentRef.current === target && chatWindowRef.current === win) {
          win.setSessionState(state);
          setChatRevision((value: number) => value + 1);
        }
        if (kind === 'steer') notify('已立即追加到当前轮次。', 'success');
      } catch {
        setQueueNotice('操作已提交，但读取最新队列失败；请稍后重试。');
      } finally {
        queueBusyRef.current = false;
        setQueueBusy(null);
      }
    }

    // DSH moves a steered queue item into next-step inbox until the running
    // step claims it. Keep it visible as a pending user bubble; once the
    // durable user/message with the same id arrives, the pending copy is dropped.
    const durableMessageIds = new Set(chatWindow.messages.map((message: any) => message.id).filter(Boolean));
    const pendingSteering = chatWindow.steering
      .filter((item: any) => !durableMessageIds.has(item.id))
      .map((item: any) => ({
        key: `steering-${item.id}`,
        id: item.id,
        role: 'user',
        text: item.text,
        attachments: item.files,
      }));
    const chat = {
      revision: chatRevision,
      phase: !sessionId ? 'idle' : chatWindow.error ? 'error' : (chatWindow.records.length || chatWindow.historyLoaded ? 'ready' : 'loading'),
      messages: [...chatWindow.messages, ...pendingSteering],
      hasMore: chatWindow.hasMore,
      running: chatWindow.running === true,
      error: chatWindow.error,
      sessionError: chatWindow.sessionError,
      loadingOlder,
      retry: retryChat,
      loadOlder,
    };

    const artifactAvailable = (creationId: string, path: string) => HEX64.test(snapshot?.artifactRevisions?.[creationId]?.[path] || '');
    const artifactHref = (creationId: string, path: string, download?: boolean) => {
      const revision = snapshot?.artifactRevisions?.[creationId]?.[path];
      if (!revision || !HEX64.test(revision)) return null;
      return api.artifactUrl(creationId, path, revision, download);
    };
    const loadArtifactText = async (creationId: string, path: string) => {
      const revision = snapshot?.artifactRevisions?.[creationId]?.[path];
      if (!revision || !HEX64.test(revision)) throw new Error('交付版本不可用，请重新读取。');
      return api.artifactText(api.artifactUrl(creationId, path, revision));
    };
    const stageForCreation = (record: CreationRecord) => {
      const term = snapshot?.terminations?.[record.id];
      if (term?.abandonedAt) return { label: '已放弃', tone: 'danger' };
      if (term?.requestedAt) return { label: '放弃待核对', tone: 'warning' };
      if (record.completedAt) return { label: '已完成', tone: 'success' };
      if (record.executedAt) {
        return {
          label: chatWindow.running === true ? '执行中' : chatWindow.running === false ? '已停止 · 待继续' : '执行状态未知',
          tone: chatWindow.running === true ? 'success' : 'warning',
        };
      }
      if (record.brief) return { label: '待确认', tone: 'warning' };
      return { label: '尚未开始', tone: 'neutral' };
    };

    const presetAgents = data?.executionCatalog?.environments?.find((env: any) => env.id === 'dsh')?.agents || [];
    const currentRuntime = conversation?.runtime ?? 'dsh';
    const runtimeOptions = Array.isArray(runtimeCatalog?.runtimes) ? runtimeCatalog.runtimes : [];
    const currentRuntimeInfo = runtimeOptions.find((item: any) => item.id === currentRuntime);
    const runtimeNode = conversation && runtimeCatalog ? (
      <div className="cs-contextGroup">
        <Icon name="server" size={14} />
        <span className="cs-contextLabel">运行时</span>
        <Select
          className="cs-remotePresetSelect cs-remoteRuntimeSelect"
          aria-label="远端会话执行运行时"
          value={currentRuntime}
          title={conversation.sessionId ? '对话已开始，运行时已锁定；如需更换运行时，请新建对话。' : '选择本次会话的执行运行时；开始对话后锁定。'}
          disabled={!writable || Boolean(conversation.sessionId) || Boolean(sessionStore?.locked(draftKey))}
          onChange={(event: any) => { void runAction('conversation.runtime.set', { conversationId: conversation.id, runtime: event.target.value }); }}
        >
          {runtimeOptions.map((item: any) => (
            <option key={item.id} value={item.id} disabled={item.available === false && item.id !== currentRuntime}>
              {item.name}{item.available === false ? ' · 未准备' : ''}
            </option>
          ))}
        </Select>
      </div>
    ) : null;
    const modelPickerNode = conversation && role ? (
      currentRuntime === 'dsh' ? (
        <ConversationModelPicker conversation={conversation} role={role} runAction={runAction} busy={specLocked || Boolean(conversation.sessionId)} />
      ) : (
        <RuntimeModelPicker conversation={conversation} runtimeInfo={currentRuntimeInfo} runAction={runAction} busy={specLocked || Boolean(conversation.sessionId)} />
      )
    ) : null;
    const presetNode = conversation && currentRuntime === 'dsh' ? (
      <div className="cs-contextGroup">
        <Icon name="settings" size={14} />
        <span className="cs-contextLabel">Preset</span>
        <Select
          className="cs-remotePresetSelect"
          aria-label="远端会话 preset"
          value={conversation.agentPreset || ''}
          disabled={!writable || Boolean(conversation.sessionId) || Boolean(sessionStore?.locked(draftKey)) || !role}
          onChange={(event: any) => { void runAction('conversation.preset.set', { agentPreset: event.target.value || null }); }}
        >
          <option value="">Bot 默认 preset</option>
          {presetAgents.map((agent: any) => (
            <option key={agent.id} value={agent.id} disabled={Boolean(agent.broken)}>
              {agent.name}{agent.broken ? ' · 不可用' : ''}
            </option>
          ))}
        </Select>
      </div>
    ) : null;

    const draftController = useMemo(() => ({
      text: draft.text || '',
      setText: (value: string) => {
        const store = sessionStoreRef.current;
        if (store) store.edit(currentRef.current || 'new', value);
      },
    }), [draft.text, draftKey, sessionStore]);

    const normalized = normalizedSnapshot();
    const cachedReconnect = Boolean(normalized) && Boolean(view.host) && (view.phase === 'connecting' || view.phase === 'disconnected');
    const titleStatus = refreshing && normalized && !cachedReconnect ? (
      <Notice tone="neutral" prominence="quiet" icon="refresh" className="cs-remoteRefreshStatus">
        <span title="正在后台刷新远端工作区… 当前显示上次确认的内容。">正在后台刷新…</span>
      </Notice>
    ) : null;
    const composerNoticeList: any[] = [];
    if (cachedReconnect && view.phase === 'connecting') {
      composerNoticeList.push(
        <Notice key="view-message" tone="info" icon="refresh">
          {(view.message || '正在自动重新连接远端…') + ' 已显示上次确认的内容。'}
        </Notice>,
      );
    } else if (cachedReconnect && view.phase === 'disconnected') {
      composerNoticeList.push(
        <Notice
          key="view-message"
          tone="info"
          icon="refresh"
          action={typeof props.onConnect === 'function'
            ? <Button size="sm" icon="refresh" loading={gateBusy} onClick={() => { void connectFromGate(); }}>重新连接</Button>
            : undefined}
        >
          {view.message || '远端连接已断开；已显示上次确认的内容，可重新连接。'}
        </Notice>,
      );
    } else if (view.message) {
      composerNoticeList.push(<Notice key="view-message" tone="info" icon="info">{view.message}</Notice>);
    }
    if (connection === 'reconnecting') composerNoticeList.push(<Notice key="connection" tone="info" icon="refresh">远端观察暂时中断，正在自动重新连接…</Notice>);
    else if (connection === 'disconnected') composerNoticeList.push(<Notice key="connection" tone="warning" icon="alert" action={<Button size="sm" icon="refresh" onClick={() => { void retryChat(); }}>重新连接</Button>}>{connectionError || '远端观察已断开。'}</Notice>);
    if (error) composerNoticeList.push(<InlineError key="page-error">{error}</InlineError>);
    if (draft.error) composerNoticeList.push(<InlineError key="draft-error">{draft.error}</InlineError>);
    if (draft.terminated) {
      composerNoticeList.push(
        <Notice key="terminated" tone="warning" icon="alert">
          输入已终止；是否曾被 Native 接受仍未知。请以远端放弃或删除终态为准，不代表创作完成。
        </Notice>,
      );
    }
    if (draft.operation) {
      composerNoticeList.push(
        <Notice
          key="pending-current"
          tone="warning"
          icon="clock"
          action={<Button size="sm" disabled={draft.busy} onClick={() => { void recoverDraft(draftKey); }}>查询原操作</Button>}
        >
          原操作 {draft.operation.operationId}：{draft.receipt?.status || 'submitted'}。正文和目标锁定，核对前不能重发。
        </Notice>,
      );
    }
    if (sessionStore) {
      for (const [id, pendingDraft] of sessionStore.pending()) {
        if (id === draftKey || !pendingDraft.operation) continue;
        composerNoticeList.push(
          <Notice
            key={id}
            tone="warning"
            icon="clock"
            action={<Button size="sm" disabled={pendingDraft.busy} onClick={() => { void recoverDraft(id); }}>查询原操作：{id}</Button>}
          >
            独立对话的原操作 {pendingDraft.operation.operationId} 尚待核对；不能用新 ID 重发。
          </Notice>,
        );
      }
    }
    if (conversation && termination?.requestedAt && !termination.abandonedAt) {
      composerNoticeList.push(<Notice key="termination" tone="info" icon="clock">放弃请求已提交，等待远端确认终态。</Notice>);
    }
    // DSH-native composer state: Stop is meaningful only while the remote turn
    // is running (or a chat submission is still awaiting reconciliation). The
    // queue dock appears only when the authoritative session state has queued input.
    const running = chatWindow.running === true;
    const pendingChat = draft.operation?.action === 'conversation.chat';
    const showStop = running || pendingChat;
    const showAbandon = !creation && Boolean(conversation?.sessionId || pendingChat);
    const queueCount = chatWindow.queueCount;
    const showQueueClear = queueCount > 0 || pendingChat;
    const stopDisabled = connection !== 'connected' || !canTerminate || !sessionStore || sessionStore.locked(remoteOperationMemoryKey('session.cancel', draftKey));
    const queueDisabled = connection !== 'connected' || !canTerminate || !sessionStore || sessionStore.locked(remoteOperationMemoryKey('session.queue.clear', draftKey));
    const queueBusyNow = queueBusy !== null;
    const queueActionDisabled = connection !== 'connected' || !canTerminate || !sessionStore || !conversation?.sessionId || queueBusyNow || sessionStore.locked(remoteOperationMemoryKey('session.queue.clear', draftKey));
    const queueItems = chatWindow.queue;
    const queueDock = showQueueClear ? (
      <section className="cs-remoteQueueDock" aria-label="待发送队列">
        <div className="cs-remoteQueueHead">
          <span className="cs-remoteQueueTitle">
            <Icon name="queue" size={14} />
            <span>待发送队列</span>
            <span className="cs-remoteQueueCount">{queueCount > 0 ? `${queueCount} 条` : '等待确认'}</span>
          </span>
          <IconButton
            icon="trash"
            iconSize={14}
            label={queueCount > 0 ? `清空待发送队列（${queueCount} 条）` : '清空待发送队列'}
            title={queueCount > 0 ? `${queueCount} 条待发送；点击清空` : '清空待发送队列'}
            disabled={queueDisabled || queueBusyNow}
            onClick={() => setConfirm({
              type: 'queue',
              target: current,
              title: '清空远端待发送队列？',
              message: '仅移除尚未处理的输入，不停止当前轮次或第三方后台任务。',
            })}
          />
        </div>
        {queueItems.length ? (
          <ol className="cs-remoteQueueList">
            {queueItems.map((item: any, index: number) => (
              <li key={item.id} className="cs-remoteQueueItem">
                <span className="cs-remoteQueueIndex" aria-hidden="true">{index + 1}</span>
                <div className="cs-remoteQueueBody">
                  <div className="cs-remoteQueueText" title={item.text || undefined}>{item.text || '待发送消息（内容尚未同步）'}</div>
                  {item.attachments.length ? (
                    <div className="cs-remoteQueueAttachments">
                      {item.attachments.map((label: string, attachmentIndex: number) => (
                        <span key={`${item.id}-attachment-${attachmentIndex}`} className="cs-remoteQueueAttachment">{label}</span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="cs-remoteQueueItemActions">
                  <IconButton
                    icon="arrowRight"
                    iconSize={15}
                    label={`立即追加第 ${index + 1} 条待发送消息`}
                    title={running ? '立即追加到当前轮次' : '当前轮次已结束，无法立即追加'}
                    disabled={queueActionDisabled || !running}
                    loading={queueBusy?.id === item.id && queueBusy?.kind === 'steer'}
                    onClick={() => { void updateQueueItem(item.id, 'steer'); }}
                  />
                  <IconButton
                    icon="close"
                    iconSize={14}
                    label={`移除第 ${index + 1} 条待发送消息`}
                    title="移除这条待发送消息"
                    disabled={queueActionDisabled}
                    loading={queueBusy?.id === item.id && queueBusy?.kind === 'remove'}
                    onClick={() => { void updateQueueItem(item.id, 'remove'); }}
                  />
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <div className="cs-remoteQueueEmpty">
            {queueCount > 0 ? '队列内容尚未同步；请稍候或重新读取。' : '待发送消息尚在核对；可清空尚未处理的输入。'}
          </div>
        )}
        {queueCount > queueItems.length ? <div className="cs-remoteQueueMore">还有 {queueCount - queueItems.length} 条未显示…</div> : null}
        {queueNotice ? <div className="cs-remoteQueueNotice" role="status">{queueNotice}</div> : null}
      </section>
    ) : null;
    const composerActions = showAbandon ? (
      <div className="cs-remoteComposerActions">
        <IconButton
          icon="trash"
          iconSize={16}
          label="放弃本次创作"
          title="放弃本次创作"
          tone="danger"
          className="cs-composerAbandon"
          disabled={connection !== 'connected' || !canTerminate || !sessionStore || sessionStore.locked(remoteOperationMemoryKey('creation.abandon', draftKey))}
          onClick={() => setConfirm({
            type: 'abandon',
            target: current,
            title: '放弃本次远端创作？',
            message: '先读取远端确认的创作目标，再停止并处置队列。原消息结果未知会保留，不会重发或删除原操作。',
          })}
        />
      </div>
    ) : null;
    const composerNotices = (queueDock || composerNoticeList.length) ? (
      <div className="cs-composerNotices">
        {queueDock}
        {composerNoticeList}
      </div>
    ) : null;
    useEffect(() => {
      if (!showQueueClear) setQueueNotice('');
    }, [showQueueClear]);

    const taskExtras = creation && (
      (termination?.requestedAt && !termination.abandonedAt)
      || termination?.externalWorkUnknown
      || (!creation.completedAt && !termination?.requestedAt)
    ) ? (
      <div className="cs-remoteTaskExtras">
        {termination?.requestedAt && !termination.abandonedAt ? (
          <Notice tone="info" icon="clock">放弃请求已提交，等待远端确认终态；不会伪造成完成。</Notice>
        ) : null}
        {termination?.externalWorkUnknown ? (
          <Notice tone="warning" icon="alert">第三方后台任务状态未知，可能仍在运行；停止创作不撤销外部动作。</Notice>
        ) : null}
        {!creation.completedAt && !termination?.requestedAt ? (
          <Button
            variant="danger"
            disabled={connection !== 'connected' || !canTerminate || !sessionStore || sessionStore.locked(remoteOperationMemoryKey('creation.abandon', draftKey))}
            onClick={() => setConfirm({
              type: 'abandon',
              target: current,
              title: '放弃本次远端创作？',
              message: '停止当前轮次并处置待发送队列；仅在远端确证结算后才显示已放弃并允许归档。第三方异步动作可能继续，取消不保证费用停止。',
            })}
          >放弃本次创作</Button>
        ) : null}
      </div>
    ) : null;

    const pendingInteraction = active && conversation
      ? interactions.find(item => item.agentId === conversation.sessionId && (item.event === 'user-questions/request' || item.event === 'approval/request'))
      : undefined;

    async function connectFromGate() {
      if (gateBusy || typeof props.onConnect !== 'function') return;
      setGateBusy(true);
      setError('');
      try {
        await props.onConnect();
      } catch (failure) {
        setError(messageOf(failure, '连接远端失败。'));
      } finally {
        setGateBusy(false);
      }
    }

    if (!ready && !cachedReconnect) {
      const hostName = view.host?.name || '';
      const phaseLabel = view.host ? (REMOTE_PHASE_LABELS[view.phase] || '远端尚未连接') : '还没有配置远端主机';
      const connecting = view.phase === 'connecting';
      const needsConfig = view.phase === 'auth-required' || view.phase === 'incompatible' || view.phase === 'needs-update';
      let fallbackText = '在「远端」页面从本机 SSH 配置选择，或手动添加主机。';
      if (view.host) {
        if (connecting) fallbackText = '正在自动连接远端；无需手动操作…';
        else if (view.phase === 'needs-update') fallbackText = '远端运行时需要更新，请在远端配置中完成更新并连接。';
        else if (view.phase === 'auth-required') fallbackText = '远端需要重新授权，请在远端配置中更新访问令牌。';
        else if (view.phase === 'incompatible') fallbackText = '远端运行时版本不兼容，请更新并连接。';
        else if (view.phase === 'disconnected') fallbackText = '远端观察已断开；网络恢复后会自动继续，也可手动重试。';
        else if (view.phase === 'error') fallbackText = '连接远端失败，请检查网络或远端配置。';
        else fallbackText = '连接后即可复用创作界面；连接只做预检，不会自动安装或启动服务。';
      }
      return (
        <RemotePageFrame locationPicker={locationPicker} title="创作" eyebrow="远端" onManage={onManage}>
          <div className="cs-loadingScreen" role="status">
            {connecting ? <Spinner size={22} /> : <div className="cs-emptyIcon"><Icon name={view.host ? 'server' : 'settings'} size={21} /></div>}
            <div className="cs-loadingTitle">{view.host ? hostName + ' · ' + phaseLabel : phaseLabel}</div>
            <div className="cs-loadingText">{view.message || fallbackText}</div>
            {error ? <InlineError>{error}</InlineError> : null}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 4 }}>
              {view.host && needsConfig ? (
                <Button variant="primary" icon="settings" iconSize={15} onClick={onManage}>前往远端配置</Button>
              ) : (
                <>
                  {view.host && !connecting ? (
                    <Button variant="primary" icon="refresh" iconSize={15} loading={gateBusy} onClick={() => { void connectFromGate(); }}>连接并预检</Button>
                  ) : null}
                  <Button icon="settings" iconSize={15} onClick={onManage}>前往远端配置</Button>
                </>
              )}
            </div>
          </div>
        </RemotePageFrame>
      );
    }

    if (!normalized) {
      if (loading) {
        return (
          <RemotePageFrame locationPicker={locationPicker} title="创作" eyebrow="远端" onManage={onManage}>
            <RemoteWorkspaceSkeleton hostName={view.host?.name || ''} />
          </RemotePageFrame>
        );
      }
      return (
        <RemotePageFrame locationPicker={locationPicker} title="创作" eyebrow="远端" onManage={onManage}>
          <div className="cs-loadingScreen" role="alert">
            <div className="cs-emptyIcon"><Icon name="alert" size={21} /></div>
            <div className="cs-loadingTitle">没能读取远端工作区</div>
            <div className="cs-loadingText">{error || '请稍后重试。'}</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 4 }}>
              <Button variant="primary" icon="refresh" iconSize={15} onClick={() => { void loadInitial(); }}>重新读取</Button>
              <Button icon="settings" iconSize={15} onClick={onManage}>前往远端配置</Button>
            </div>
          </div>
        </RemotePageFrame>
      );
    }

    return (
      <>
        <CreateWorkspace
          snapshot={normalized}
          runAction={runAction}
          chat={chat}
          busy={busy}
          refreshSnapshot={refreshCurrent}
          locationPicker={locationPicker}
          uploadAttachment={typeof api.uploadAttachment === 'function' ? uploadAttachment : undefined}
          runtimeContext={runtimeNode}
          modelPicker={modelPickerNode}
          extraContext={presetNode}
          titleStatus={titleStatus}
          composerNotices={composerNotices}
          extraComposerActions={composerActions}
          onStop={showStop ? () => { void stopCurrentTurn(); } : null}
          stopVisible={showStop}
          stopDisabled={stopDisabled}
          taskExtras={taskExtras}
          draftController={draftController}
          composerDisabled={composerDisabled}
          specLocked={specLocked}
          artifactHref={artifactHref}
          artifactAvailable={artifactAvailable}
          loadArtifactText={loadArtifactText}
          stageForCreation={stageForCreation}
          archiveBlocked={(targetConversation: any) => {
            const record = data?.creations?.find((item: any) => item.conversationId === targetConversation.id);
            const term = record ? snapshot?.terminations?.[record.id] : undefined;
            if (term?.abandonedAt) return false;
            const activeWork = Boolean(record && (record.brief || record.executedAt) && !record.completedAt);
            const running = targetConversation.id === current && chatWindow.running === true;
            return activeWork || running;
          }}
        />
        {active && confirm ? (
          <ConfirmDialog
            title={confirm.title}
            message={confirm.message}
            confirmLabel="确认"
            busy={busy}
            onCancel={() => { if (!busy) setConfirm(null); }}
            onConfirm={async () => {
              let ok = false;
              if (confirm.type === 'queue') {
                ok = await perform(async () => {
                  const cleared = Boolean(await submitAction('session.queue.clear', {}, confirm.target || currentRef.current));
                  if (cleared) {
                    const win = chatWindowRef.current;
                    if (win) {
                      win.clearQueue();
                      setChatRevision((value: number) => value + 1);
                    }
                  }
                  return cleared;
                });
              } else if (confirm.type === 'abandon') {
                ok = await abandonCurrent();
              }
              if (ok) setConfirm(null);
            }}
          />
        ) : null}
        {active && pendingInteraction ? (
          <InteractionDialog
            key={pendingInteraction.generation + '/' + pendingInteraction.eventId}
            interaction={pendingInteraction}
            api={api}
            onDone={() => setInteractions(items => items.filter(item => item.eventId !== pendingInteraction.eventId))}
          />
        ) : null}
      </>
    );
  }

  function RemoteCreatePage(props: any) {
    return (
      <ErrorBoundary
        resetKey={props.view?.host?.id || props.api}
        fallback={(failure: unknown, reset: () => void) => (
          <RemotePageFrame locationPicker={props.locationPicker} title="创作" eyebrow="远端" onManage={props.onManage}>
            <div className="cs-loadingScreen" role="alert">
              <div className="cs-emptyIcon"><Icon name="alert" size={21} /></div>
              <div className="cs-loadingTitle">远端创作界面暂时无法显示</div>
              <div className="cs-loadingText">{messageOf(failure, '页面渲染时发生未知错误。')}</div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 4 }}>
                <Button icon="refresh" iconSize={15} onClick={reset}>重试当前页面</Button>
                <Button icon="settings" iconSize={15} onClick={props.onManage}>前往远端配置</Button>
              </div>
            </div>
          </RemotePageFrame>
        )}
      >
        <RemoteCreateInner {...props} />
      </ErrorBoundary>
    );
  }

  return { RemoteCreatePage };
}
