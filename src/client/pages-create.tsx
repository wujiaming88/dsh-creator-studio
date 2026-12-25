import type { ChannelPack, CreationArtifact, CreationAttachment, CreationDraft, CreationRecord, MainApproval, MainConversation, MainJob, RoleProfile } from '../shared/types';
import { MAX_ATTACHMENT_BYTES, MAX_CREATION_ATTACHMENTS, MEMOS_VIEWER_URL } from '../shared/constants';
import { relativeTime } from './format';
import { mainChatMessages } from './main-chat';
import { artifactUrl } from './artifacts';

type RecordFilter = 'current' | 'archived' | 'all';
const MAX_INLINE_TASKS = 3;
const NOOP_SUBSCRIBE = () => () => {};
const EMPTY_PENDING_INTERACTIONS = new Map();
const NO_PENDING_CARD = () => null;

function stageOf(creation: CreationRecord): { label: string; tone: string } {
  if (creation.archivedAt) return { label: '已归档', tone: 'neutral' };
  if (creation.completedAt) return { label: '已完成', tone: 'success' };
  if (creation.executionSessionId) return { label: '进行中', tone: 'success' };
  if (creation.brief) return { label: '待确认', tone: 'warning' };
  return { label: '生成中', tone: 'info' };
}

function excerpt(text: string, max = 48): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max)}…` : oneLine;
}

function sizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function attachmentMeta(attachment: CreationAttachment): string {
  if (attachment.kind === 'image' && attachment.image) {
    return `${attachment.image.width}×${attachment.image.height} · ${sizeLabel(attachment.uploadBytes)}`;
  }
  return sizeLabel(attachment.uploadBytes);
}

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

function attachmentIcon(attachment: CreationAttachment): string {
  return attachment.kind === 'image' ? 'image' : 'file';
}

/** Clipboard payloads vary by browser: prefer files and fall back to file items. */
function clipboardFiles(data: any): File[] {
  if (!data) return [];
  const direct = data.files ? Array.from(data.files as ArrayLike<File>).filter(Boolean) as File[] : [];
  if (direct.length) return direct;
  const picked: File[] = [];
  for (const item of Array.from(data.items ?? []) as any[]) {
    if (item?.kind === 'file' && typeof item.getAsFile === 'function') {
      const file = item.getAsFile();
      if (file) picked.push(file);
    }
  }
  return picked;
}

function uploadFileName(file: File, index: number): string {
  const name = (file.name ?? '').trim();
  if (name) return name;
  if ((file.type || '').startsWith('image/')) {
    const subtype = (file.type.split('/')[1] || 'png').split('+')[0].replace(/[^a-z0-9]/gi, '') || 'png';
    return `粘贴图片-${index + 1}.${subtype === 'jpeg' ? 'jpg' : subtype}`;
  }
  return `粘贴附件-${index + 1}`;
}

export function createCreatePages(React: any, core: any, main: any) {
  const { useState, useEffect, useRef, useId, useSyncExternalStore } = React;
  const {
    Icon, Spinner, Badge, Chip, RoleAvatar, ChannelChip, Markdown, Drawer, Modal,
    Button, ButtonLink, IconButton, Card, Field, TextInput, TextArea, FileInput,
    SegmentedControl, InlineError, ConfirmDialog, EmptyState, Notice,
  } = core;
  const { MainApprovalList, MainJobList } = main;

  function BriefReview({ creation, channels, runAction, onOpenSession, busy = false }: any) {
    const brief = creation.brief;
    const [title, setTitle] = useState(brief?.title ?? '');
    const [content, setContent] = useState(brief?.content ?? '');
    const [executing, setExecuting] = useState(false);
    const attachments = (creation.attachments ?? []) as CreationAttachment[];

    useEffect(() => {
      setTitle(brief?.title ?? '');
      setContent(brief?.content ?? '');
      setExecuting(false);
    }, [creation.id, brief?.submittedAt]);

    const canConfirm = Boolean(title.trim() && content.trim() && !executing && !busy);

    async function confirm() {
      if (executing || busy) return;
      setExecuting(true);
      try {
        const response = await runAction('creation.execute', { creationId: creation.id, title, content });
        const sessionId = response?.result?.sessionId;
        if (typeof sessionId === 'string') {
          await onOpenSession(sessionId);
        }
      } finally {
        setExecuting(false);
      }
    }

    return (
      <Card as="section" className="cs-briefReview" id="cs-brief-review" aria-label="待确认任务书">
        <div className="cs-briefTop">
          <div className="cs-briefWho">
            <Badge tone="warning">待确认</Badge>
            <RoleAvatar role={{ name: creation.roleName }} />
            <span className="cs-briefRoleName">{creation.roleName}</span>
            <div className="cs-briefChannels">
              {creation.channelIds.map((id: string, index: number) => {
                const channel = channels.find((item: ChannelPack) => item.id === id);
                return channel
                  ? <ChannelChip key={id} channel={channel} small />
                  : <Chip key={id} small>{creation.channelNames[index] ?? '平台'}</Chip>;
              })}
            </div>
          </div>
        </div>

        <Field>
          <TextInput
            className="cs-briefTitleInput"
            value={title}
            disabled={executing || busy}
            onChange={(event: any) => setTitle(event.target.value)}
            aria-label="任务书标题"
            maxLength={120}
            placeholder="这次创作要解决的核心问题"
          />
        </Field>

        <Field>
          <TextArea
            className="cs-briefEditor"
            value={content}
            disabled={executing || busy}
            onChange={(event: any) => setContent(event.target.value)}
            aria-label="任务书正文"
            placeholder="任务书正文"
          />
        </Field>

        <details className="cs-briefIdea">
          <summary>原始想法</summary>
          <p>{creation.idea}</p>
        </details>

        {attachments.length ? (
          <div className="cs-briefFiles" aria-label="本次附件">
            {attachments.map((attachment: CreationAttachment) => (
              <span className="cs-briefFile" key={attachment.id} title={`${attachment.name} · ${attachmentMeta(attachment)}`}>
                <Icon name={attachmentIcon(attachment)} size={13} />
                <span>{attachment.name}</span>
              </span>
            ))}
          </div>
        ) : null}

        <div className="cs-briefFoot">
          <span className="cs-briefHint">只有点击「开始创作」才会启动执行会话。</span>
          <div className="cs-briefActions">
            <Button
              icon="flow"
              iconSize={14}
              onClick={() => { void onOpenSession(creation.briefSessionId); }}
              disabled={executing || busy}
            >
              让 Agent 修改
            </Button>
            <Button
              variant="primary"
              icon="play"
              iconSize={14}
              loading={executing}
              loadingLabel="正在启动…"
              onClick={() => { void confirm(); }}
              disabled={!canConfirm}
            >
              开始创作
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  /** Read the retained DSH main-Bot session window and its lifecycle snapshot. */
  function useMainConversation(mainChat: any, sessionId: string | null | undefined) {
    const retain = mainChat && typeof mainChat.retainSession === 'function' ? mainChat.retainSession : null;
    const [attempt, setAttempt] = useState(0);
    const bindingRef = useRef(null);
    const [state, setState] = useState(() => ({
      phase: sessionId ? 'loading' : 'idle',
      messages: [] as ReturnType<typeof mainChatMessages>,
      hasMore: false,
      running: false,
      error: '',
      sessionError: '',
      loadingOlder: false,
    }));

    useEffect(() => {
      bindingRef.current = null;
      if (!sessionId) {
        setState({ phase: 'idle', messages: [], hasMore: false, running: false, error: '', sessionError: '', loadingOlder: false });
        return;
      }
      if (!retain) {
        setState({ phase: 'unavailable', messages: [], hasMore: false, running: false, error: '', sessionError: '', loadingOlder: false });
        return;
      }
      let active = true;
      let reference: any = null;
      let offEvents: (() => void) | undefined;
      let offSession: (() => void) | undefined;
      setState({ phase: 'loading', messages: [], hasMore: false, running: false, error: '', sessionError: '', loadingOlder: false });
      const publish = (binding: any) => {
        if (!active) return;
        const window = binding.eventSource.getSnapshot();
        const session = binding.session.getSnapshot();
        setState({
          phase: 'ready',
          messages: mainChatMessages(window.entries),
          hasMore: Boolean(window.hasMore),
          running: Boolean(session.running),
          error: '',
          sessionError: typeof session.lastAgentError === 'string' ? session.lastAgentError : '',
          loadingOlder: Boolean(session.loadingOlder),
        });
      };
      Promise.resolve().then(() => retain.call(mainChat, sessionId)).then((opened: any) => {
        if (!active) {
          try { opened?.release?.(); } catch { /* late release is best-effort */ }
          return undefined;
        }
        reference = opened;
        return Promise.resolve(opened?.ready);
      }).then((binding: any) => {
        if (!active || !binding) return;
        if (!binding.eventSource || !binding.session) throw new Error('DSH 会话返回了无法识别的对话数据。');
        bindingRef.current = binding;
        if (typeof binding.eventSource.subscribe === 'function') {
          offEvents = binding.eventSource.subscribe(() => publish(binding));
        }
        if (typeof binding.session.subscribe === 'function') {
          offSession = binding.session.subscribe(() => publish(binding));
        }
        publish(binding);
      }).catch((error: any) => {
        if (!active) return;
        setState({
          phase: 'error', messages: [], hasMore: false, running: false,
          error: error instanceof Error && error.message ? error.message : '读取主 Bot 对话失败。',
          sessionError: '', loadingOlder: false,
        });
      });
      return () => {
        active = false;
        offEvents?.();
        offSession?.();
        bindingRef.current = null;
        try {
          reference?.release?.();
        } catch {
          // Releasing the retained window is best-effort during unmount/switch.
        }
      };
    }, [sessionId, retain, attempt]);

    return {
      ...state,
      retry: () => setAttempt(current => current + 1),
      loadOlder: () => {
        const session = bindingRef.current?.session;
        if (typeof session?.loadOlder !== 'function') return;
        try {
          Promise.resolve(session.loadOlder()).catch(() => {});
        } catch {
          // The session snapshot surfaces a history error on its next update.
        }
      },
    };
  }

  /**
   * Main Bot model slot inside the one composer, modelled after DSH's own
   * composer model control: a quiet current-model trigger, a root menu with
   * the current route and reasoning effort, and drill-down panes for providers,
   * models and efforts. Every choice is saved immediately through main.model.save.
   */
  function MainModelPicker({ mainBot, runAction, busy = false }: any) {
    const [open, setOpen] = useState(false);
    const [pane, setPane] = useState('root' as 'root' | 'model' | 'effort');
    const [catalog, setCatalog] = useState(null as any);
    const [loading, setLoading] = useState(false);
    const [reload, setReload] = useState(0);
    const [saving, setSaving] = useState(false);
    const rootRef = useRef(null);
    const triggerRef = useRef(null);
    const menuId = useId();
    const current = mainBot?.model ?? null;
    const groups: any[] = Array.isArray(catalog?.providers) ? catalog.providers : [];
    const activeGroup = current ? groups.find((group: any) => group?.id === current.provider) : undefined;
    const activeModels = !current ? [] : (activeGroup?.models?.length
      ? activeGroup.models
      : [{ id: current.model, name: current.label || current.model }]);
    const activeModel = current ? activeModels.find((item: any) => item?.id === current.model) : undefined;
    const efforts: any[] = Array.isArray(activeModel?.reasoning?.efforts) ? activeModel.reasoning.efforts : [];
    const baseLabel = current ? (current.label || current.model) : '跟随 DSH 默认模型';
    const effortLabel = current ? (current.reasoningLabel || current.reasoningEffort || '') : '';
    const displayLabel = effortLabel ? `${baseLabel} · ${effortLabel}` : baseLabel;
    const locked = Boolean(busy) || saving;
    const modelGroups: any[] = groups
      .filter((group: any) => group?.id)
      .map((group: any) => ({
        id: group.id,
        name: group.name ?? group.id,
        models: (Array.isArray(group.models) && group.models.length
          ? group.models
          : (current?.provider === group.id ? [{ id: current.model, name: current.label || current.model }] : []))
          .filter((item: any) => item?.id),
      }))
      .filter((group: any) => group.models.length > 0);
    const currentInCatalog = Boolean(current && modelGroups.some((group: any) =>
      group.id === current.provider && group.models.some((item: any) => item.id === current.model)));
    if (current && !currentInCatalog) {
      modelGroups.push({
        id: current.provider,
        name: '当前配置',
        models: [{ id: current.model, name: current.label || current.model }],
      });
    }
    const hasCatalogModels = groups.some((group: any) => Array.isArray(group?.models) && group.models.length > 0);

    useEffect(() => {
      if (!open) return;
      let alive = true;
      setLoading(true);
      (async () => {
        let next: any;
        try {
          const response = await runAction('model.catalog');
          const raw = response?.result;
          next = raw && typeof raw.available === 'boolean' && Array.isArray(raw.providers)
            ? raw
            : { available: false, providers: [], default: null, failures: [] };
        } catch {
          next = { available: false, providers: [], default: null, failures: [] };
        }
        if (!alive) return;
        setCatalog(next);
        setLoading(false);
      })();
      return () => { alive = false; };
    }, [open, reload]);

    useEffect(() => {
      if (!open) return;
      function handleOutside(event: any) {
        if (rootRef.current && !rootRef.current.contains(event.target)) {
          setOpen(false);
          setPane('root');
        }
      }
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      return () => {
        document.removeEventListener('mousedown', handleOutside);
        document.removeEventListener('touchstart', handleOutside);
      };
    }, [open]);

    function closeMenu(returnFocus = false) {
      setOpen(false);
      setPane('root');
      if (returnFocus && triggerRef.current) (triggerRef.current as any).focus();
    }

    async function saveModel(model: any) {
      if (saving) return;
      setSaving(true);
      try {
        const response = await runAction('main.model.save', { model }, '主 Bot 模型配置已保存，下次主 Bot 轮次生效。');
        if (response) closeMenu();
      } finally {
        setSaving(false);
      }
    }

    function chooseModel(group: any, item: any) {
      if (saving) return;
      if (current?.provider === group.id && current?.model === item.id) {
        closeMenu();
        return;
      }
      void saveModel({ provider: group.id, model: item.id, label: item.name || item.id });
    }

    function chooseDefault() {
      if (saving) return;
      if (!current) closeMenu();
      else void saveModel(null);
    }

    function chooseEffort(effort: string) {
      if (saving || !current) return;
      if ((current.reasoningEffort ?? '') === effort) {
        closeMenu();
        return;
      }
      const level = efforts.find((item: any) => item.id === effort);
      void saveModel({
        provider: current.provider,
        model: current.model,
        label: current.label || current.model,
        ...(effort ? { reasoningEffort: effort, reasoningLabel: level?.name || effort } : {}),
      });
    }

    function onKeyDown(event: any) {
      if (!open) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (pane === 'root') closeMenu(true);
        else {
          setPane('root');
          if (triggerRef.current) (triggerRef.current as any).focus();
        }
        return;
      }
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const items = (Array.from(rootRef.current?.querySelectorAll('[role="menuitem"], [role="menuitemradio"]') ?? []) as HTMLElement[])
        .filter(item => !(item as HTMLButtonElement).disabled);
      if (!items.length) return;
      event.preventDefault();
      const at = items.indexOf(document.activeElement as HTMLElement);
      const next = at < 0
        ? (event.key === 'ArrowDown' ? 0 : items.length - 1)
        : (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    }

    const groupList = modelGroups.map((group: any, groupIndex: number) => (
      <div key={`${group.id}:${groupIndex}`} className="cs-modelGroup" role="group" aria-label={group.name}>
        <div className="cs-modelGroupLabel">{group.name}</div>
        {group.models.map((item: any) => {
          const selected = current?.provider === group.id && current?.model === item.id;
          return (
            <button
              type="button"
              key={item.id}
              className={`cs-modelOption${selected ? ' cs-modelOption--active' : ''}`}
              role="menuitemradio"
              aria-checked={selected}
              onClick={() => chooseModel(group, item)}
              disabled={locked}
            >
              <span className="cs-modelOptionCheck" aria-hidden="true">{selected ? <Icon name="check" size={13} /> : null}</span>
              <span className="cs-modelOptionName">{item.name ?? item.id}</span>
            </button>
          );
        })}
      </div>
    ));

    return (
      <div ref={rootRef} className="cs-modelPicker" onKeyDown={onKeyDown}>
        <button
          type="button"
          ref={triggerRef}
          className="cs-modelTrigger"
          aria-label={`主 Bot 模型：${displayLabel}`}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-busy={saving}
          title={displayLabel}
          disabled={locked}
          onClick={() => {
            if (open) closeMenu();
            else {
              setPane('root');
              setOpen(true);
            }
          }}
        >
          <span className="cs-modelTriggerIcon">{saving ? <Spinner size={13} /> : <Icon name="sparkle" size={14} />}</span>
          <span className="cs-modelTriggerName">{baseLabel}</span>
          {effortLabel ? <span className="cs-modelTriggerEffort">{effortLabel}</span> : null}
          <span className={`cs-modelChevron${open ? ' cs-modelChevron--open' : ''}`}><Icon name="chevronDown" size={12} /></span>
        </button>
        {open ? (
          <div className="cs-modelMenu" id={menuId} role="menu" aria-label="主 Bot 模型设置">
            {pane === 'root' ? (
              <>
                <button type="button" role="menuitem" className="cs-modelMenuRow" onClick={() => setPane('model')} disabled={locked}>
                  <span className="cs-modelMenuLabel">模型</span>
                  <span className="cs-modelMenuValue">{baseLabel}</span>
                  <span className="cs-modelChevronRight"><Icon name="chevronRight" size={13} /></span>
                </button>
                {efforts.length ? (
                  <button type="button" role="menuitem" className="cs-modelMenuRow" onClick={() => setPane('effort')} disabled={locked}>
                    <span className="cs-modelMenuLabel">推理等级</span>
                    <span className="cs-modelMenuValue">{effortLabel || '模型默认'}</span>
                    <span className="cs-modelChevronRight"><Icon name="chevronRight" size={13} /></span>
                  </button>
                ) : null}
              </>
            ) : (
              <>
                <div className="cs-modelMenuHead">
                  <button
                    type="button"
                    role="menuitem"
                    className="cs-modelMenuBack"
                    aria-label="返回模型设置"
                    onClick={() => setPane('root')}
                  >
                    <Icon name="arrowLeft" size={13} />
                  </button>
                  <span className="cs-modelMenuTitle">{pane === 'model' ? '模型' : '推理等级'}</span>
                </div>
                {pane === 'model' ? (
                  <>
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={!current}
                      className={`cs-modelOption${!current ? ' cs-modelOption--active' : ''}`}
                      onClick={chooseDefault}
                      disabled={locked}
                    >
                      <span className="cs-modelOptionCheck" aria-hidden="true">{!current ? <Icon name="check" size={13} /> : null}</span>
                      <span className="cs-modelOptionName">跟随 DSH 默认模型</span>
                    </button>
                    {groupList}
                    {loading ? <div className="cs-modelMenuHint" role="status"><Spinner size={12} /> 读取模型目录…</div> : null}
                    {!loading && catalog && !catalog.available ? (
                      <div className="cs-modelMenuError" role="status">
                        <span>
                          无法读取 DSH 模型目录。{catalog.failures?.[0] ? ` ${catalog.failures[0].name}：${catalog.failures[0].message}` : ''}仍可选择跟随 DSH 默认模型。
                        </span>
                        <Button size="sm" variant="quiet" onClick={() => setReload(value => value + 1)} disabled={locked}>重试</Button>
                      </div>
                    ) : null}
                    {!loading && catalog?.available && !hasCatalogModels ? (
                      <div className="cs-modelMenuHint" role="status">DSH 当前没有可用模型。仍可选择跟随 DSH 默认模型。</div>
                    ) : null}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      role="menuitemradio"
                      aria-checked={!current?.reasoningEffort}
                      className={`cs-modelOption${!current?.reasoningEffort ? ' cs-modelOption--active' : ''}`}
                      onClick={() => chooseEffort('')}
                      disabled={locked}
                    >
                      <span className="cs-modelOptionCheck" aria-hidden="true">{!current?.reasoningEffort ? <Icon name="check" size={13} /> : null}</span>
                      <span className="cs-modelOptionName">模型默认推理等级</span>
                    </button>
                    {efforts.map((level: any) => {
                      const selected = current?.reasoningEffort === level.id;
                      return (
                        <button
                          type="button"
                          key={level.id}
                          className={`cs-modelOption${selected ? ' cs-modelOption--active' : ''}`}
                          role="menuitemradio"
                          aria-checked={selected}
                          onClick={() => chooseEffort(level.id)}
                          disabled={locked}
                        >
                          <span className="cs-modelOptionCheck" aria-hidden="true">{selected ? <Icon name="check" size={13} /> : null}</span>
                          <span className="cs-modelOptionName">{level.name ?? level.id}</span>
                        </button>
                      );
                    })}
                  </>
                )}
              </>
            )}
          </div>
        ) : null}
      </div>
    );
  }

  function useMainPendingQuestion(dshClient: any, sessionId: any) {
    const store = sessionId && dshClient?.uiSession?.pendingInteractions;
    const subscribe = store?.subscribe
      ? (listener: any) => store.subscribe(listener)
      : NOOP_SUBSCRIBE;
    const getSnapshot = () => {
      if (!store?.getSnapshot) return EMPTY_PENDING_INTERACTIONS;
      return store.getSnapshot() ?? EMPTY_PENDING_INTERACTIONS;
    };
    const bySession = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    const pending = bySession && typeof bySession.get === 'function' ? bySession.get(sessionId) : null;
    return pending && pending.kind === 'question' ? pending : null;
  }

  /**
   * Render a DSH ask_user_question request inside the Studio main slot. The
   * native user-questions plugin owns request delivery and the pending-card
   * registry; we only present the pending card and answer it through the same
   * documented PendingQuestion API.
   */
  function MainQuestionDialog({ pending }: any) {
    const questions = (pending.questions ?? []) as any[];
    const idPrefix = useId();
    const [answers, setAnswers] = useState({} as Record<string, { selected: string[]; custom: string }>);
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState('');
    const subscribe = pending.subscribe ?? NOOP_SUBSCRIBE;
    const readCard = pending.snapshot ? () => pending.snapshot() : NO_PENDING_CARD;
    const card = useSyncExternalStore(subscribe, readCard, readCard);

    useEffect(() => {
      setAnswers({});
      setBusy(false);
      setSent(false);
      setError('');
    }, [pending.key]);

    function answerFor(id: string) {
      return answers[id] ?? { selected: [] as string[], custom: '' };
    }

    function updateAnswer(id: string, patch: { selected?: string[]; custom?: string }) {
      setAnswers(previous => ({
        ...previous,
        [id]: { ...(previous[id] ?? { selected: [], custom: '' }), ...patch },
      }));
    }

    function chooseOption(question: any, label: string) {
      const current = answerFor(question.id);
      if (question.multiSelect) {
        const selected = current.selected.includes(label)
          ? current.selected.filter((item: string) => item !== label)
          : [...current.selected, label];
        updateAnswer(question.id, { selected });
        return;
      }
      updateAnswer(question.id, { selected: [label], custom: '' });
    }

    function changeCustom(question: any, value: string) {
      if (question.multiSelect) {
        updateAnswer(question.id, { custom: value });
        return;
      }
      // For a single-select question custom overrides the selected choice.
      updateAnswer(question.id, { selected: [], custom: value });
    }

    if (!questions.length || sent || card?.closed) return null;

    const missing = questions.some((question: any) => {
      const answer = answerFor(question.id);
      return !answer.selected.length && !answer.custom.trim();
    });
    const connected = !card || card.channel === 'waterfall' || card.channel === 'rpc';
    const canSubmit = !busy && !missing && connected;

    function answerBatch(skipMissing: boolean) {
      return questions.map((question: any) => {
        const answer = answerFor(question.id);
        const custom = answer.custom.trim();
        const singleSelect = !question.multiSelect;
        const selected = singleSelect && custom ? [] : [...answer.selected];
        const item: any = { id: question.id, selected };
        if (custom) item.custom = custom;
        if (skipMissing && !selected.length && !custom) {
          return { id: question.id, selected: [] };
        }
        return item;
      });
    }

    async function submit(skipMissing: boolean) {
      if (busy) return;
      if (!skipMissing && missing) return;
      if (!connected) {
        setError('主 Bot 的提问正在连接，请稍后再试。');
        return;
      }
      setBusy(true);
      setError('');
      try {
        await pending.answer({ answers: answerBatch(skipMissing) });
        setSent(true);
      } catch (failure) {
        setError(failure instanceof Error && failure.message ? failure.message : '回答没有送达，请重试。');
      } finally {
        setBusy(false);
      }
    }

    return (
      <Modal
        title="主 Bot 想确认一下"
        subtitle={questions.length > 1 ? '选好后交给主 Bot 继续。' : '点选后交给主 Bot 继续。'}
        onClose={() => { void submit(true); }}
        onSubmit={() => { void submit(false); }}
        busy={busy}
        footer={(
          <>
            <Button variant="quiet" onClick={() => { void submit(true); }} disabled={busy}>跳过</Button>
            <Button
              type="submit"
              variant="primary"
              loading={busy}
              loadingLabel="正在提交…"
              disabled={!canSubmit}
            >
              提交选择
            </Button>
          </>
        )}
      >
        <div className="cs-askList">
          {questions.map((question: any, index: number) => {
            const answer = answerFor(question.id);
            const options = (question.options ?? []) as any[];
            const multi = Boolean(question.multiSelect);
            const fieldId = `${idPrefix}-${index}`;
            return (
              <div className="cs-askItem" key={question.id}>
                <div className="cs-askMeta">
                  {question.header ? <span className="cs-askHeader">{question.header}</span> : null}
                  <span className="cs-askMode">{multi ? '可多选' : '单选'}</span>
                </div>
                <div className="cs-askQuestion">{question.question}</div>
                {options.length ? (
                  <div className="cs-askOptions" role={multi ? 'group' : 'radiogroup'} aria-label={question.question}>
                    {options.map((option: any) => {
                      const selected = answer.selected.includes(option.label);
                      return (
                        <button
                          key={option.label}
                          type="button"
                          role={multi ? 'checkbox' : 'radio'}
                          aria-checked={selected}
                          aria-label={option.label}
                          className={`cs-askOption${selected ? ' cs-askOption--selected' : ''}`}
                          onClick={() => chooseOption(question, option.label)}
                          disabled={busy || !connected}
                        >
                          <span className="cs-askCheck" aria-hidden="true">
                            {selected ? <Icon name="check" size={12} /> : null}
                          </span>
                          <span className="cs-askOptionText">
                            <span className="cs-askOptionLabel">{option.label}</span>
                            {option.description ? <span className="cs-askOptionDesc">{option.description}</span> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                <label className="cs-askCustomLabel" htmlFor={fieldId}>
                  {options.length ? '其他回答（可选）' : '你的回答'}
                </label>
                <TextInput
                  id={fieldId}
                  value={answer.custom}
                  onChange={(event: any) => changeCustom(question, event.target.value)}
                  placeholder={options.length ? '没有合适的选项？直接写下来' : '输入你的回答'}
                  disabled={busy || !connected}
                  aria-label={`${question.question} 的其他回答`}
                  autoComplete="off"
                />
              </div>
            );
          })}
        </div>
        {!connected ? <Notice tone="info" icon="info">主 Bot 的提问正在连接，请稍候…</Notice> : null}
        {error ? <InlineError>{error}</InlineError> : null}
      </Modal>
    );
  }

  function ArtifactImagePreview({ creationId, artifact }: any) {
    const [attempt, setAttempt] = useState(0);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
      setAttempt(0);
      setLoaded(false);
      setError('');
    }, [creationId, artifact.path]);
    return (
      <div className="cs-artifactPreviewBody">
        {!loaded && !error ? (
          <div className="cs-artifactPreviewLoading" role="status"><Spinner size={15} /> 正在加载图片…</div>
        ) : null}
        {error ? (
          <Notice
            tone="warning"
            icon="alert"
            action={<Button size="sm" icon="refresh" onClick={() => { setError(''); setLoaded(false); setAttempt(value => value + 1); }}>重试</Button>}
          >
            {error}
          </Notice>
        ) : null}
        {!error ? (
          <img
            key={`${artifact.path}-${attempt}`}
            className="cs-artifactPreviewImage"
            src={artifactUrl(creationId, artifact.path)}
            alt={artifact.name}
            onLoad={() => setLoaded(true)}
            onError={() => { setLoaded(false); setError('图片预览加载失败，请下载后查看。'); }}
          />
        ) : null}
      </div>
    );
  }

  function ArtifactTextPreview({ creationId, artifact }: any) {
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState({ loading: true, error: '', text: '' });
    useEffect(() => {
      let active = true;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      setState({ loading: true, error: '', text: '' });
      fetch(artifactUrl(creationId, artifact.path), {
        method: 'GET',
        signal: controller.signal,
        headers: { Accept: 'text/plain' },
      }).then(async (response: any) => {
        const text = await response.text();
        if (!response.ok) {
          let message = '读取文件预览失败，请重试。';
          try {
            const body = JSON.parse(text);
            if (body?.error?.message) message = body.error.message;
          } catch {
            // Keep the generic message when a proxy returned a non-JSON error.
          }
          throw new Error(message);
        }
        if (active) setState({ loading: false, error: '', text });
      }).catch((failure: any) => {
        if (!active) return;
        setState({
          loading: false,
          error: failure?.name === 'AbortError' ? '读取预览超时，请重试。' : (failure?.message || '读取文件预览失败，请重试。'),
          text: '',
        });
      }).finally(() => clearTimeout(timer));
      return () => {
        active = false;
        clearTimeout(timer);
        controller.abort();
      };
    }, [creationId, artifact.path, attempt]);

    if (state.loading) {
      return <div className="cs-artifactPreviewLoading" role="status"><Spinner size={15} /> 正在读取内容…</div>;
    }
    if (state.error) {
      return (
        <Notice
          tone="warning"
          icon="alert"
          action={<Button size="sm" icon="refresh" onClick={() => setAttempt(value => value + 1)}>重试</Button>}
        >
          {state.error}
        </Notice>
      );
    }
    if (!state.text) return <div className="cs-artifactPreviewEmpty">这个文件内容为空。</div>;
    if (artifact.kind === 'markdown') {
      return <div className="cs-artifactMarkdown"><Markdown text={state.text} /></div>;
    }
    return <pre className="cs-artifactText">{state.text}</pre>;
  }

  function ArtifactPreviewModal({ creation, artifact, onClose }: any) {
    const isImage = artifact.kind === 'image';
    return (
      <Modal
        title={artifact.name}
        subtitle={`${creation.brief?.title || creation.roleName} · ${artifact.path} · ${sizeLabel(artifact.bytes)}`}
        wide
        onClose={onClose}
        footer={(
          <>
            <ButtonLink
              className="cs-artifactPreviewDownload"
              icon="download"
              href={artifactUrl(creation.id, artifact.path, true)}
              download={artifact.name}
            >
              下载文件
            </ButtonLink>
            <Button variant="primary" onClick={onClose}>关闭</Button>
          </>
        )}
      >
        <div className="cs-artifactPreview" aria-label={`${artifact.name} 预览`}>
          {isImage
            ? <ArtifactImagePreview creationId={creation.id} artifact={artifact} />
            : <ArtifactTextPreview creationId={creation.id} artifact={artifact} />}
        </div>
      </Modal>
    );
  }

  function TaskBriefPreviewModal({ creation, onClose, onReview }: any) {
    const brief = creation.brief;
    if (!brief) return null;
    const pending = !creation.executionSessionId;
    const platforms = (creation.channelNames ?? []).join('、') || '未指定平台';
    return (
      <Modal
        title={brief.title || '任务书'}
        subtitle={`任务书 · ${creation.roleName} · ${platforms}`}
        wide
        onClose={onClose}
        footer={(
          <>
            <Button variant="quiet" onClick={onClose}>关闭</Button>
            {pending ? <Button variant="primary" icon="check" onClick={onReview}>去确认任务书</Button> : null}
          </>
        )}
      >
        <div className="cs-briefPreview" aria-label="任务书正文">
          <div className="cs-briefPreviewMeta">
            <span>保存于 {relativeTime(brief.submittedAt)}</span>
            <span>{brief.content.length} 字</span>
          </div>
          <Markdown text={brief.content} />
        </div>
      </Modal>
    );
  }

  function ConversationTaskCard({ creation, artifacts, onPreviewBrief, onPreviewArtifact }: any) {
    const title = creation.brief?.title?.trim() || excerpt(creation.idea, 48) || '未命名任务';
    const stage = stageOf(creation);
    const images = ((artifacts ?? []) as CreationArtifact[]).filter(artifact => artifact.kind === 'image');
    const files = ((artifacts ?? []) as CreationArtifact[]).filter(artifact => artifact.kind !== 'image');
    const platforms = (creation.channelNames ?? []).join('、');
    const listed = artifacts !== undefined;
    const discovered = listed && artifacts.some((artifact: CreationArtifact) => artifact.source === 'discovered');
    return (
      <Card as="article" className="cs-taskCard" aria-label={`任务：${title}`}>
        <div className="cs-taskTop">
          <div className="cs-taskIdentity">
            <RoleAvatar role={{ name: creation.roleName }} />
            <div className="cs-taskTitleBlock">
              <div className="cs-taskTitle">{title}</div>
              <div className="cs-taskMeta">
                <span>{creation.roleName}</span>
                {platforms ? <><span className="cs-taskDot" aria-hidden="true">·</span><span>{platforms}</span></> : null}
                <span className="cs-taskDot" aria-hidden="true">·</span>
                <span>{relativeTime(creation.updatedAt)}</span>
              </div>
            </div>
          </div>
          <Badge tone={stage.tone}>{stage.label}</Badge>
        </div>
        <div className="cs-taskActions">
          {creation.brief ? (
            <IconButton
              icon="book"
              iconSize={15}
              onClick={() => onPreviewBrief(creation.id)}
              label={`预览任务书：${title}`}
              title="预览任务书"
              className="cs-taskPreviewAction"
            />
          ) : <span className="cs-taskWaitingText">任务书生成中</span>}
        </div>
        {listed ? (
          artifacts.length ? (
            <div className="cs-deliverables">
              <div className="cs-deliverablesHead">
                <span className="cs-deliverablesTitle">交付文件</span>
                <span className="cs-deliverablesCount">{artifacts.length}</span>
              </div>
              {images.length ? (
                <div className="cs-artifactImages" aria-label="图片交付文件">
                  {images.map((artifact: CreationArtifact) => (
                    <figure className="cs-artifactImage" key={artifact.path}>
                      <button
                        type="button"
                        className="cs-artifactThumb"
                        onClick={() => onPreviewArtifact(creation.id, artifact.path)}
                        aria-label={`预览图片 ${artifact.name}`}
                        title={artifact.path}
                      >
                        <img src={artifactUrl(creation.id, artifact.path)} alt="" loading="lazy" />
                      </button>
                      <figcaption className="cs-artifactImageMeta">
                        <span className="cs-artifactImageName" title={artifact.path}>{artifact.name}</span>
                        <a
                          className="cs-linkBtn cs-artifactDownload"
                          href={artifactUrl(creation.id, artifact.path, true)}
                          download={artifact.name}
                          aria-label={`下载图片 ${artifact.name}`}
                          title={`下载图片 ${artifact.name}`}
                        >
                          <Icon name="download" size={15} />
                        </a>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ) : null}
              {files.length ? (
                <ul className="cs-artifactFiles" aria-label="文档交付文件">
                  {files.map((artifact: CreationArtifact) => (
                    <li className="cs-artifactFile" key={artifact.path}>
                      <span className="cs-artifactFileIcon" aria-hidden="true">
                        <Icon name={artifact.kind === 'markdown' ? 'book' : 'file'} size={17} />
                      </span>
                      <span className="cs-artifactFileText">
                        <span className="cs-artifactFileName" title={artifact.path}>{artifact.name}</span>
                        <span className="cs-artifactFileMeta">{artifact.path} · {sizeLabel(artifact.bytes)}</span>
                      </span>
                      <span className="cs-artifactFileActions">
                        {artifact.kind !== 'other' ? (
                          <IconButton
                            icon="eye"
                            iconSize={16}
                            onClick={() => onPreviewArtifact(creation.id, artifact.path)}
                            label={`预览 ${artifact.name}`}
                            className="cs-artifactAction"
                          />
                        ) : null}
                        <a
                          className="cs-linkBtn cs-artifactDownload"
                          href={artifactUrl(creation.id, artifact.path, true)}
                          download={artifact.name}
                          aria-label={`下载 ${artifact.name}`}
                          title={`下载 ${artifact.name}`}
                        >
                          <Icon name="download" size={15} />
                        </a>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {discovered ? (
                <div
                  className="cs-artifactSource"
                  role="img"
                  aria-label="从执行会话目录整理的交付文件"
                  title="从执行会话目录整理的交付文件"
                >
                  <Icon name="info" size={13} />
                </div>
              ) : null}
            </div>
          ) : creation.completedAt ? (
            <div className="cs-artifactEmpty">这次任务没有登记可预览或下载的交付文件。</div>
          ) : null
        ) : creation.completedAt ? (
          <div className="cs-artifactEmpty">交付文件清单暂时不可用；可打开原始执行会话查看。</div>
        ) : null}
      </Card>
    );
  }

  function ConversationTaskPanel({ tasks, artifacts, total, showingAll, onPreviewBrief, onPreviewArtifact, onToggleAll }: any) {
    if (!tasks.length) return null;
    return (
      <section className="cs-taskPanel" aria-label="任务与交付">
        <div className="cs-taskPanelHead">
          <div className="cs-taskPanelHeading">
            <span className="cs-taskPanelIcon" aria-hidden="true"><Icon name="flow" size={15} /></span>
            <span className="cs-taskPanelTitle">任务与交付</span>
          </div>
          {total > MAX_INLINE_TASKS ? (
            <Button size="sm" variant="quiet" onClick={onToggleAll} aria-expanded={showingAll}>{showingAll ? '收起任务' : '全部任务'}</Button>
          ) : null}
        </div>
        <div className="cs-taskList">
          {tasks.map((creation: CreationRecord) => (
            <ConversationTaskCard
              key={creation.id}
              creation={creation}
              artifacts={artifacts?.[creation.id]}
              onPreviewBrief={onPreviewBrief}
              onPreviewArtifact={onPreviewArtifact}
            />
          ))}
        </div>
      </section>
    );
  }

  function CreatePage({ snapshot, runAction, onOpenSession, mainChat, dshClient, busy = false, refreshSnapshot }: any) {
    const roles = snapshot.roles as RoleProfile[];
    const channels = snapshot.channels as ChannelPack[];
    const creations = snapshot.creations as CreationRecord[];
    const savedDraft = (snapshot.creationDraft ?? null) as CreationDraft | null;
    const draftAttachments = (savedDraft?.attachments ?? []) as CreationAttachment[];
    const [idea, setIdea] = useState(savedDraft?.idea ?? '');
    const [working, setWorking] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [attachmentError, setAttachmentError] = useState('');
    const [selectedBriefId, setSelectedBriefId] = useState(null as string | null);
    const [recordFilter, setRecordFilter] = useState('current' as RecordFilter);
    const [deleteTarget, setDeleteTarget] = useState(null as CreationRecord | null);
    const [workbench, setWorkbench] = useState(null as null | 'approvals' | 'tasks' | 'records');
    const [decidingId, setDecidingId] = useState('');
    const [decisionNote, setDecisionNote] = useState('');
    const [briefPreviewId, setBriefPreviewId] = useState(null as string | null);
    const [artifactPreview, setArtifactPreview] = useState(null as null | { creationId: string; path: string });
    const [showAllTasks, setShowAllTasks] = useState(false);
    const [conversationDrawer, setConversationDrawer] = useState(false);
    const [conversationFilter, setConversationFilter] = useState('active' as 'active' | 'archived');
    const [renamingConversationId, setRenamingConversationId] = useState('');
    const [renameValue, setRenameValue] = useState('');
    const [deleteConversationTarget, setDeleteConversationTarget] = useState(null as MainConversation | null);
    const [conversationBusyId, setConversationBusyId] = useState('');
    const fileInputRef = useRef(null);
    const chatLogRef = useRef(null);
    const mainConversations = (snapshot.mainConversations ?? []) as MainConversation[];
    const mainBot = mainConversations.find(item => item.id === snapshot.activeMainConversationId && !item.archivedAt) ?? null;
    const activeConversations = mainConversations.filter(item => !item.archivedAt);
    const archivedConversations = mainConversations.filter(item => Boolean(item.archivedAt));
    const listedConversations = conversationFilter === 'archived' ? archivedConversations : activeConversations;
    const activeConversationId = mainBot?.id ?? null;
    const chat = useMainConversation(mainChat, mainBot?.sessionId);
    const pendingQuestion = useMainPendingQuestion(dshClient, mainBot?.sessionId);
    const jobs = (snapshot.jobs ?? []) as MainJob[];
    const approvals = (snapshot.approvals ?? []) as MainApproval[];
    const pendingApprovals = approvals.filter(approval => approval.status === 'pending');
    const activeCreations = creations.filter(item => !item.archivedAt);
    const pending = activeCreations.filter(item => Boolean(item.brief) && !item.executionSessionId);
    const selectedPending = pending.find(item => item.id === selectedBriefId) ?? pending[0] ?? null;
    const waiting = activeCreations.find(item => !item.brief && !item.executionSessionId) ?? null;
    const pendingTotal = pendingApprovals.length + pending.length;
    const artifactIndex = (snapshot.artifacts ?? {}) as Record<string, CreationArtifact[]>;
    const mainSessionId = mainBot?.sessionId ?? '';
    const mainTaskIds = new Set(jobs
      .filter(job => Boolean(job.creationId) && Boolean(mainSessionId) && job.mainSessionId === mainSessionId)
      .map(job => job.creationId as string));
    const conversationTasksAll = activeCreations
      .filter(item => mainTaskIds.has(item.id))
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    const conversationTasks = showAllTasks ? conversationTasksAll : conversationTasksAll.slice(0, MAX_INLINE_TASKS);
    const conversationTaskKey = conversationTasks
      .map(item => `${item.id}:${item.updatedAt}:${item.completedAt ?? ''}:${(artifactIndex[item.id] ?? []).length}`)
      .join('|');
    const briefPreviewCreation = briefPreviewId
      ? creations.find(item => item.id === briefPreviewId) ?? null
      : null;
    const artifactPreviewCreation = artifactPreview
      ? creations.find(item => item.id === artifactPreview.creationId) ?? null
      : null;
    const artifactPreviewItem = artifactPreview && artifactPreviewCreation
      ? (artifactIndex[artifactPreview.creationId] ?? []).find(item => item.path === artifactPreview.path) ?? null
      : null;
    // A conversation with nothing to read yet centres the composer in the
    // stage; once messages or task cards exist the stream takes the available height.
    const chatIsEmpty = !chat.messages.length && !conversationTasks.length
      && (chat.phase === 'idle' || chat.phase === 'ready' || chat.phase === 'unavailable')
      && !chat.running && !chat.sessionError;
    const showChatLog = chat.messages.length > 0 || conversationTasks.length > 0 || chat.hasMore || chat.running
      || Boolean(chat.sessionError)
      || chat.phase === 'loading' || chat.phase === 'error' || chat.phase === 'unavailable';
    useEffect(() => {
      const element = chatLogRef.current;
      if (element) element.scrollTop = element.scrollHeight;
    }, [chat.messages.length, chat.phase, chat.running, conversationTaskKey]);
    const previousConversationIdRef = useRef(activeConversationId);
    useEffect(() => {
      if (previousConversationIdRef.current === activeConversationId) return;
      previousConversationIdRef.current = activeConversationId;
      setIdea('');
      setAttachmentError('');
      setShowAllTasks(false);
      setSelectedBriefId(null);
      setCreateView('chat');
    }, [activeConversationId]);
    const refreshSnapshotRef = useRef(refreshSnapshot);
    refreshSnapshotRef.current = refreshSnapshot;
    useEffect(() => {
      if (typeof refreshSnapshotRef.current !== 'function' || !mainBot?.sessionId) return;
      if (chat.phase !== 'ready' || chat.running) return;
      const timer = setTimeout(() => { void refreshSnapshotRef.current(); }, 350);
      return () => clearTimeout(timer);
    }, [chat.phase, chat.messages.length, chat.running, mainBot?.sessionId]);
    const [createView, setCreateView] = useState('chat' as 'review' | 'chat');
    const pendingKey = pending.map(item => item.id).join('|');
    const hadNoPending = useRef(pending.length === 0);
    useEffect(() => {
      if (pending.length && hadNoPending.current) setCreateView('review');
      hadNoPending.current = pending.length === 0;
    }, [pendingKey]);
    const showingReview = createView === 'review' && Boolean(selectedPending);
    const archivedCount = creations.length - activeCreations.length;
    const currentCount = activeCreations.length;
    const filterCount = recordFilter === 'archived' ? archivedCount : recordFilter === 'all' ? creations.length : currentCount;
    const visibleCreations = creations.filter(item => {
      if (recordFilter === 'all') return true;
      if (recordFilter === 'archived') return Boolean(item.archivedAt);
      return !item.archivedAt;
    });
    const composerLocked = busy || working || uploading;
    const canSend = Boolean(idea.trim()) && !composerLocked;
    const attachDisabled = composerLocked || draftAttachments.length >= MAX_CREATION_ATTACHMENTS;

    function openWorkbench(next?: 'approvals' | 'tasks' | 'records') {
      setConversationDrawer(false);
      setWorkbench(next ?? (pendingTotal ? 'approvals' : jobs.length ? 'tasks' : 'records'));
    }

    function closeWorkbench() {
      setWorkbench(null);
    }

    function openConversationPanel() {
      setWorkbench(null);
      setConversationFilter('active');
      setConversationDrawer(true);
      setRenamingConversationId('');
      setRenameValue('');
    }

    function closeConversationPanel() {
      setConversationDrawer(false);
      setRenamingConversationId('');
      setRenameValue('');
    }

    function conversationJobs(conversation: MainConversation): MainJob[] {
      return conversation.sessionId
        ? jobs.filter(job => job.mainSessionId === conversation.sessionId)
        : [];
    }

    function conversationActiveWork(conversation: MainConversation): boolean {
      if (!conversation.sessionId) return false;
      return conversationJobs(conversation).some(
        job => job.status === 'running',
      ) || pendingApprovals.some(
        approval => approval.mainSessionId === conversation.sessionId,
      );
    }

    function conversationHasHistory(conversation: MainConversation): boolean {
      if (!conversation.sessionId) return false;
      return conversationJobs(conversation).length > 0
        || approvals.some(approval => approval.mainSessionId === conversation.sessionId);
    }

    async function createConversation() {
      if (composerLocked || conversationBusyId) return;
      setConversationBusyId('new');
      try {
        const response = await runAction('main.conversation.create', {}, '已开启新对话。');
        if (!response) return;
        setIdea('');
        setAttachmentError('');
        setShowAllTasks(false);
        setSelectedBriefId(null);
        closeConversationPanel();
      } finally {
        setConversationBusyId('');
      }
    }

    async function selectConversation(conversation: MainConversation) {
      if (composerLocked || conversationBusyId) return;
      if (conversation.id === activeConversationId) {
        closeConversationPanel();
        return;
      }
      setConversationBusyId(conversation.id);
      try {
        const response = await runAction('main.conversation.select', { conversationId: conversation.id });
        if (!response) return;
        closeConversationPanel();
      } finally {
        setConversationBusyId('');
      }
    }

    function beginRenameConversation(conversation: MainConversation) {
      setRenamingConversationId(conversation.id);
      setRenameValue(conversation.title);
    }

    async function saveConversationName(conversation: MainConversation, event?: any) {
      event?.preventDefault?.();
      const nextTitle = renameValue.replace(/\s+/g, ' ').trim();
      if (!nextTitle || conversationBusyId) return;
      setConversationBusyId(conversation.id);
      try {
        const response = await runAction('main.conversation.rename', {
          conversationId: conversation.id,
          title: nextTitle,
        }, '已重命名对话。');
        if (!response) return;
        setRenamingConversationId('');
        setRenameValue('');
      } finally {
        setConversationBusyId('');
      }
    }

    async function archiveConversation(conversation: MainConversation) {
      if (conversationBusyId) return;
      setConversationBusyId(conversation.id);
      try {
        const response = await runAction('main.conversation.archive', {
          conversationId: conversation.id,
        }, '已归档；可在「已归档」里恢复。');
        if (!response) return;
        if (renamingConversationId === conversation.id) setRenamingConversationId('');
      } finally {
        setConversationBusyId('');
      }
    }

    async function restoreConversation(conversation: MainConversation) {
      if (conversationBusyId) return;
      setConversationBusyId(conversation.id);
      try {
        const response = await runAction('main.conversation.restore', {
          conversationId: conversation.id,
        }, '已恢复到进行中的对话。');
        if (!response) return;
        setConversationFilter('active');
      } finally {
        setConversationBusyId('');
      }
    }

    async function deleteConversation() {
      const target = deleteConversationTarget;
      if (!target || conversationBusyId) return;
      setConversationBusyId(target.id);
      try {
        const response = await runAction('main.conversation.delete', {
          conversationId: target.id,
        }, '已删除空对话记录。');
        if (!response) return;
        setDeleteConversationTarget(null);
      } finally {
        setConversationBusyId('');
      }
    }

    async function decide(approval: MainApproval, approved: boolean) {
      if (decidingId || busy) return;
      setDecidingId(approval.id);
      setDecisionNote('');
      try {
        const response = await runAction('main.approval.decide', { approvalId: approval.id, approved });
        if (!response) return;
        const result: any = response.result;
        if (result?.stale) setDecisionNote('这张卡对应的内容已经变化，旧卡已失效，没有执行。请查看最新任务或草稿后重新确认。');
        else setDecisionNote(approved ? '已确认，Host 已按确认内容触发下一步。' : '已拒绝；任务书或草稿仍然保留，可以继续修改。');
      } finally {
        setDecidingId('');
      }
    }

    async function sendMainMessage(event?: any) {
      event?.preventDefault?.();
      if (!canSend) return;
      setWorking(true);
      try {
        const response = await runAction('main.chat', {
          text: idea.trim(),
          attachmentIds: draftAttachments.map(attachment => attachment.id),
        });
        if (!response) return;
        setIdea('');
        setAttachmentError('');
      } finally {
        setWorking(false);
      }
    }

    async function clearDraft() {
      if (composerLocked) return;
      const response = await runAction('creation.draft.clear');
      if (!response) return;
      setIdea('');
      setAttachmentError('');
    }

    async function uploadFiles(selected: File[]) {
      if (!selected.length || composerLocked) return;
      setAttachmentError('');
      setUploading(true);
      let count = draftAttachments.length;
      for (let index = 0; index < selected.length; index++) {
        const file = selected[index];
        const fileName = uploadFileName(file, index);
        if (count >= MAX_CREATION_ATTACHMENTS) {
          setAttachmentError(`每次创作最多添加 ${MAX_CREATION_ATTACHMENTS} 个附件。`);
          break;
        }
        if (file.size > MAX_ATTACHMENT_BYTES) {
          setAttachmentError(`附件「${fileName}」超过单个 ${sizeLabel(MAX_ATTACHMENT_BYTES)} 上限。`);
          break;
        }
        try {
          const data = await fileToBase64(file);
          const response = await runAction('creation.attachment.add', {
            name: fileName,
            mediaType: file.type || 'application/octet-stream',
            data,
          });
          if (!response) {
            setAttachmentError('附件未添加，请查看上方提示后重试。');
            break;
          }
          count += 1;
        } catch (error) {
          setAttachmentError(error instanceof Error ? error.message : '读取附件失败，请重试。');
          break;
        }
      }
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }

    function handleComposerPaste(event: any) {
      const data = event.clipboardData ?? event.nativeEvent?.clipboardData;
      const files = clipboardFiles(data);
      if (!files.length || composerLocked) return;
      event.preventDefault();
      void uploadFiles(files);
    }

    async function removeAttachment(attachment: CreationAttachment) {
      if (composerLocked) return;
      setAttachmentError('');
      await runAction('creation.attachment.remove', { attachmentId: attachment.id });
    }

    async function reuse(creation: CreationRecord) {
      if (busy) return;
      const response = await runAction('creation.reuse', { creationId: creation.id }, '已载入到对话输入框。');
      if (!response) return;
      const draft = response.snapshot?.creationDraft as CreationDraft | null | undefined;
      if (draft) {
        setIdea(draft.idea ?? '');
        setWorkbench(null);
        setCreateView('chat');
        setSelectedBriefId(null);
        setAttachmentError('');
        setTimeout(() => {
          if (typeof document === 'undefined') return;
          const element = document.getElementById('cs-creation-idea');
          if (element && typeof (element as any).focus === 'function') (element as any).focus();
        }, 0);
      }
    }

    async function complete(creation: CreationRecord) {
      if (busy) return;
      await runAction('creation.complete', { creationId: creation.id }, '已标记完成。');
    }

    async function reopen(creation: CreationRecord) {
      if (busy) return;
      await runAction('creation.reopen', { creationId: creation.id }, '已重新打开。');
    }

    async function archive(creation: CreationRecord) {
      if (busy) return;
      await runAction('creation.archive', { creationId: creation.id }, '已归档。');
    }

    async function restore(creation: CreationRecord) {
      if (busy) return;
      await runAction('creation.restore', { creationId: creation.id }, '已恢复。');
    }

    async function deleteRecord(target: CreationRecord) {
      if (busy) return;
      const response = await runAction('creation.delete', { creationId: target.id }, '创作记录已删除。');
      if (response) setDeleteTarget(null);
    }

    function reviewBrief(id: string) {
      setSelectedBriefId(id);
      setWorkbench(null);
      setCreateView('review');
      setTimeout(() => {
        if (typeof document === 'undefined') return;
        const element = document.getElementById('cs-brief-review');
        if (element && typeof (element as any).scrollIntoView === 'function') {
          (element as any).scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 0);
    }

    const workbenchTabs = [
      { value: 'approvals', label: pendingTotal ? `待确认 ${pendingTotal}` : '待确认' },
      { value: 'tasks', label: jobs.length ? `任务 ${jobs.length}` : '任务' },
      { value: 'records', label: creations.length ? `创作记录 ${creations.length}` : '创作记录' },
    ];

    return (
      <div className="cs-page cs-createPage">
        <header className="cs-createTop">
          <div className="cs-createHeading">
            <h1 className="cs-createTitle">创作</h1>
            <span className="cs-createScope">主 Bot</span>
            {mainBot ? (
              <span className="cs-conversationCurrentTitle" title={`当前对话：${mainBot.title}`}>{mainBot.title}</span>
            ) : null}
          </div>
          <div className="cs-createTopActions">
            <Button
              size="sm"
              variant="quiet"
              icon="plus"
              iconSize={15}
              onClick={() => { void createConversation(); }}
              loading={conversationBusyId === 'new'}
              loadingLabel="正在开启…"
              disabled={composerLocked || Boolean(conversationBusyId)}
              title="在干净的上下文中开始新的创作任务"
            >
              新对话
            </Button>
            <Button
              size="sm"
              variant="quiet"
              icon="folder"
              iconSize={15}
              onClick={openConversationPanel}
              aria-label="主 Bot 对话列表"
              title="切换、重命名、归档或恢复主 Bot 对话"
            >
              对话
            </Button>
            <Button
              size="sm"
              variant="quiet"
              icon="panel"
              iconSize={15}
              onClick={() => openWorkbench()}
              aria-label={pendingTotal ? `工作台，${pendingTotal} 项待确认` : '工作台'}
              title="待确认、任务与创作记录"
            >
              工作台{pendingTotal ? <span className="cs-topCount" aria-hidden="true">{pendingTotal}</span> : null}
            </Button>
            {mainBot?.sessionId ? (
              <IconButton
                icon="external"
                iconSize={15}
                onClick={() => { void onOpenSession(mainBot.sessionId); }}
                disabled={busy}
                label="在 DSH 中打开"
                title="在 DSH 中打开主 Bot 会话（DSH 原生视图）"
              />
            ) : null}
          </div>
        </header>

        <div className={`cs-createStage${showingReview ? ' cs-createStage--review' : ''}`}>
          {showingReview ? (
            <div className="cs-briefArea cs-briefArea--full">
              <div className="cs-briefAreaTop">
                <Button variant="quiet" size="sm" icon="arrowLeft" iconSize={14} onClick={() => setCreateView('chat')}>
                  返回对话
                </Button>
                {pending.length > 1 ? (
                  <SegmentedControl
                    ariaLabel="待确认任务书列表"
                    variant="tabs"
                    value={selectedPending?.id ?? ''}
                    onChange={(id: string) => setSelectedBriefId(id)}
                    items={pending.map(item => ({ value: item.id, label: excerpt(item.brief?.title ?? '', 26) }))}
                  />
                ) : null}
              </div>
              <BriefReview
                key={selectedPending!.id}
                creation={selectedPending!}
                channels={channels}
                runAction={runAction}
                onOpenSession={onOpenSession}
                busy={busy}
              />
            </div>
          ) : (
            <section className={`cs-mainChat${chatIsEmpty ? ' cs-mainChat--empty' : ''}`} aria-label="主 Bot 对话">
              {showChatLog ? (
                <div
                  ref={chatLogRef}
                  className={`cs-mainChatLog${(chat.messages.length || conversationTasks.length) ? '' : ' cs-mainChatLog--status'}`}
                  role="log"
                  aria-live="polite"
                  aria-label="主 Bot 消息"
                >
                  <div className="cs-chatStream">
                    {chat.phase === 'loading' ? (
                      <div className="cs-mainChatState" role="status"><Spinner size={16} /> 正在读取对话…</div>
                    ) : null}
                    {chat.phase === 'unavailable' ? (
                      <Notice tone="info" icon="info">暂时无法读取对话；发送仍会进入同一个主 Bot 会话。</Notice>
                    ) : null}
                    {chat.phase === 'error' ? (
                      <Notice
                        tone="warning"
                        icon="alert"
                        action={<Button size="sm" icon="refresh" onClick={chat.retry}>重新读取</Button>}
                      >
                        {chat.error || '读取对话失败。'}
                      </Notice>
                    ) : null}
                    {chat.phase === 'ready' && chat.hasMore ? (
                      <div className="cs-mainChatOlder">
                        <Button variant="quiet" size="sm" loading={chat.loadingOlder} loadingLabel="加载中…" onClick={chat.loadOlder}>
                          加载更早消息
                        </Button>
                      </div>
                    ) : null}
                    {chat.messages.map((message: any) => (
                      <article
                        key={message.key}
                        className={`cs-chatMsg cs-chatMsg--${message.role}`}
                        aria-label={message.role === 'user' ? '你的消息' : '主 Bot 的回复'}
                      >
                        <div className="cs-chatMeta">
                          {message.role === 'assistant' ? (
                            <span className="cs-chatAvatar" aria-hidden="true"><Icon name="sparkle" size={13} /></span>
                          ) : null}
                          <span className="cs-chatAuthor">{message.role === 'assistant' ? '主 Bot' : '你'}</span>
                        </div>
                        <div className="cs-chatBubble">
                          <Markdown text={message.text} className="cs-chatText" />
                          {message.attachments.length ? (
                            <div className="cs-chatFiles" aria-label="消息中的附件">
                              {message.attachments.map((attachment: any, index: number) => (
                                <span className="cs-briefFile" key={`${message.key}-${index}`}>
                                  <Icon name={attachment.kind === 'image' ? 'image' : 'file'} size={13} />
                                  <span>{attachment.name}</span>
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </article>
                    ))}
                    {chat.running ? (
                      <div className="cs-mainChatState" role="status" aria-live="polite"><Spinner size={14} /> 主 Bot 正在处理…</div>
                    ) : null}
                    {chat.sessionError ? <Notice tone="warning" icon="alert">{chat.sessionError}</Notice> : null}
                    <ConversationTaskPanel
                      tasks={conversationTasks}
                      artifacts={artifactIndex}
                      total={conversationTasksAll.length}
                      showingAll={showAllTasks}
                      onPreviewBrief={setBriefPreviewId}
                      onPreviewArtifact={(creationId: string, artifactPath: string) => setArtifactPreview({ creationId, path: artifactPath })}
                      onToggleAll={() => setShowAllTasks(value => !value)}
                    />
                  </div>
                </div>
              ) : null}

              {waiting ? (
                <div className="cs-waitingStrip" role="status">
                  <span className="cs-waitingIcon"><Icon name="flow" size={16} /></span>
                  <div className="cs-waitingText">
                    <div className="cs-waitingTitle">「{waiting.roleName}」正在生成任务书</div>
                  </div>
                  <Button size="sm" onClick={() => { void onOpenSession(waiting.briefSessionId); }} disabled={busy}>
                    查看会话
                  </Button>
                </div>
              ) : null}

              <form
                className={`cs-composer cs-chatComposer${chatIsEmpty ? ' cs-chatComposer--start' : ''}`}
                onSubmit={sendMainMessage}
                onPaste={handleComposerPaste}
                aria-label="主 Bot 消息输入"
              >
                <label className="cs-srOnly" htmlFor="cs-creation-idea">给主 Bot 的消息</label>
                <TextArea
                  id="cs-creation-idea"
                  className="cs-composerInput"
                  value={idea}
                  disabled={composerLocked}
                  onChange={(event: any) => setIdea(event.target.value)}
                  onKeyDown={(event: any) => {
                    if (event.key !== 'Enter' || event.shiftKey) return;
                    if (event.isComposing || event.nativeEvent?.isComposing || event.keyCode === 229 || event.nativeEvent?.keyCode === 229) return;
                    event.preventDefault();
                    void sendMainMessage();
                  }}
                  placeholder="给主 Bot 发消息…"
                  aria-label="给主 Bot 发消息"
                  maxLength={8000}
                  rows={chatIsEmpty ? 5 : 2}
                />

                {draftAttachments.length || uploading || attachmentError ? (
                  <div className="cs-composerAttachments">
                    {draftAttachments.length ? (
                      <div className="cs-attachmentList" aria-label="已添加附件">
                        {draftAttachments.map(attachment => (
                          <span className="cs-attachmentChip" key={attachment.id} title={`${attachment.name} · ${attachmentMeta(attachment)}`}>
                            <span className="cs-attachmentIcon"><Icon name={attachmentIcon(attachment)} size={14} /></span>
                            <span className="cs-attachmentText">
                              <span className="cs-attachmentName">{attachment.name}</span>
                              <span className="cs-attachmentMeta">{attachmentMeta(attachment)}</span>
                            </span>
                            <IconButton
                              icon="close"
                              iconSize={12}
                              label={`移除附件 ${attachment.name}`}
                              title="移除附件"
                              className="cs-attachmentRemove"
                              onClick={() => { void removeAttachment(attachment); }}
                              disabled={composerLocked}
                            />
                          </span>
                        ))}
                      </div>
                    ) : null}
                    {uploading ? <span className="cs-attachmentUploading" role="status"><Spinner size={13} /> 正在添加附件…</span> : null}
                    {attachmentError ? <InlineError>{attachmentError}</InlineError> : null}
                  </div>
                ) : null}

                <div className="cs-composerBar">
                  <div className="cs-composerControls">
                    <Button
                      className="cs-attachBtn cs-iconAction"
                      icon="paperclip"
                      iconSize={16}
                      loading={uploading}
                      onClick={() => (fileInputRef.current as any)?.click()}
                      disabled={attachDisabled}
                      aria-label="添加附件"
                      title={draftAttachments.length >= MAX_CREATION_ATTACHMENTS
                        ? `最多已添加 ${MAX_CREATION_ATTACHMENTS} 个附件`
                        : `添加图片或文件（单个不超过 ${sizeLabel(MAX_ATTACHMENT_BYTES)}）`}
                    />
                    <FileInput
                      inputRef={fileInputRef}
                      type="file"
                      multiple
                      label="上传图片或文件"
                      disabled={composerLocked}
                      onChange={(event: any) => {
                        const files = Array.from(event.target.files ?? []) as File[];
                        void uploadFiles(files);
                      }}
                    />
                  </div>
                  <div className="cs-composerActions">
                    <MainModelPicker mainBot={mainBot} runAction={runAction} busy={busy || working || uploading} />
                    <Button
                      variant="quiet"
                      className="cs-draftSave cs-iconAction"
                      icon="eraser"
                      iconSize={16}
                      onClick={() => { void clearDraft(); }}
                      disabled={composerLocked || (!idea.trim() && !draftAttachments.length)}
                      aria-label="清空输入"
                      title="清空消息和附件"
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      icon="arrowRight"
                      className="cs-composerSend"
                      loading={working}
                      loadingLabel="发送中…"
                      disabled={!canSend}
                    >
                      发送
                    </Button>
                  </div>
                </div>
              </form>
            </section>
          )}
        </div>

        {workbench ? (
          <Drawer
            title="工作台"
            onClose={closeWorkbench}
            footer={(
              <div className="cs-workbenchMemory">
                <span className="cs-workbenchMemoryTitle">长期记忆</span>
                <a className="cs-linkBtn" href={MEMOS_VIEWER_URL} target="_blank" rel="noopener noreferrer">
                  MemOS Viewer
                  <Icon name="arrowRight" size={13} />
                </a>
              </div>
            )}
          >
            <SegmentedControl
              ariaLabel="工作台分区"
              variant="tabs"
              value={workbench}
              onChange={(next: any) => setWorkbench(next)}
              items={workbenchTabs}
            />

            {workbench === 'approvals' ? (
              <div className="cs-workbenchPane" aria-label="待确认">
                {decisionNote ? <Notice tone="info">{decisionNote}</Notice> : null}
                {pendingApprovals.length ? (
                  <MainApprovalList
                    approvals={pendingApprovals}
                    decidingId={decidingId}
                    busy={busy}
                    onDecide={(approval: MainApproval, approved: boolean) => { void decide(approval, approved); }}
                  />
                ) : null}
                {pending.length ? (
                  <div className="cs-briefQueue">
                    <div className="cs-briefQueueHead">
                      <div className="cs-mainItemTitle">待确认任务书</div>
                      <span className="cs-mainCount">{pending.length} 项</span>
                    </div>
                    <div className="cs-mainCards">
                      {pending.map(item => (
                        <Card key={item.id} className="cs-mainApproval">
                          <div className="cs-mainApprovalHead">
                            <div>
                              <div className="cs-mainItemTitle">{item.brief?.title?.trim() || excerpt(item.idea, 48)}</div>
                              <div className="cs-mainItemSub">
                                {item.roleName}{item.channelNames.length ? ` · ${item.channelNames.join(' · ')}` : ''} · {relativeTime(item.createdAt)}
                              </div>
                            </div>
                            <Badge tone="warning">任务书</Badge>
                          </div>
                          <div className="cs-mainButtons">
                            <Button size="sm" variant="primary" onClick={() => reviewBrief(item.id)} disabled={busy}>
                              审阅任务书
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                ) : null}
                {!pendingTotal ? (
                  <EmptyState inline icon="check" title="没有等待你确认的卡片" />
                ) : null}
              </div>
            ) : null}

            {workbench === 'tasks' ? (
              <div className="cs-workbenchPane" aria-label="任务">
                {jobs.length ? (
                  <MainJobList jobs={jobs} onOpenSession={onOpenSession} />
                ) : (
                  <EmptyState inline icon="flow" title="还没有任务" />
                )}
              </div>
            ) : null}

            {workbench === 'records' ? (
              <div className="cs-workbenchPane" aria-label="创作记录">
                <SegmentedControl
                  ariaLabel="筛选创作记录"
                  variant="compact"
                  value={recordFilter}
                  onChange={(next: RecordFilter) => setRecordFilter(next)}
                  items={[
                    { value: 'current', label: '当前', count: currentCount },
                    { value: 'archived', label: '已归档', count: archivedCount },
                    { value: 'all', label: '全部', count: creations.length },
                  ]}
                />
                {visibleCreations.length ? (
                  <Card as="div" className="cs-sessionList">
                    {visibleCreations.map(creation => {
                      const stage = stageOf(creation);
                      const title = creation.brief?.title || excerpt(creation.idea, 30);
                      const archived = Boolean(creation.archivedAt);
                      const attachments = creation.attachments ?? [];
                      return (
                        <article className="cs-sessionRow" key={creation.id}>
                          <RoleAvatar role={{ name: creation.roleName }} />
                          <div className="cs-sessionMain">
                            <div className="cs-sessionTitleRow">
                              <span className="cs-sessionTitle">{title}</span>
                              <Badge tone={stage.tone}>{stage.label}</Badge>
                            </div>
                            <div className="cs-sessionMeta">
                              <span>{creation.roleName}</span>
                              <span>{creation.channelNames.join(' · ')}</span>
                              {attachments.length ? (
                                <span className="cs-sessionAttachmentCount" title={`${attachments.length} 个附件：${attachments.map(item => item.name).join('、')}`}>
                                  <Icon name="paperclip" size={12} />{attachments.length}
                                </span>
                              ) : null}
                              <span>{relativeTime(creation.createdAt)}</span>
                            </div>
                          </div>
                          <div className="cs-sessionActions">
                            {!archived && creation.brief && !creation.executionSessionId ? (
                              <Button variant="primary" size="sm" onClick={() => reviewBrief(creation.id)} disabled={busy}>审阅任务书</Button>
                            ) : null}
                            {creation.executionSessionId ? (
                              <Button
                                variant={archived ? 'quiet' : 'primary'}
                                size="sm"
                                onClick={() => { void onOpenSession(creation.executionSessionId!); }}
                                disabled={busy}
                              >
                                打开执行会话
                              </Button>
                            ) : null}
                            {!archived && !creation.brief ? (
                              <Button variant="quiet" size="sm" onClick={() => { void onOpenSession(creation.briefSessionId); }} disabled={busy}>
                                查看会话
                              </Button>
                            ) : null}
                            {creation.executionSessionId ? (
                              <Button variant="quiet" size="sm" onClick={() => { void onOpenSession(creation.briefSessionId); }} disabled={busy}>
                                任务书会话
                              </Button>
                            ) : null}
                            {archived ? (
                              <Button
                                variant="quiet"
                                size="sm"
                                onClick={() => { void restore(creation); }}
                                aria-label={`恢复：${title}`}
                                title="恢复到当前创作"
                                disabled={busy}
                              >
                                恢复
                              </Button>
                            ) : creation.executionSessionId && (creation.completedAt ? (
                              <IconButton
                                icon="refresh"
                                label={`重新打开：${title}`}
                                title="重新打开"
                                className="cs-sessionIconBtn"
                                onClick={() => { void reopen(creation); }}
                                disabled={busy}
                              />
                            ) : (
                              <IconButton
                                icon="check"
                                label={`标记完成：${title}`}
                                title="标记完成"
                                className="cs-sessionIconBtn"
                                onClick={() => { void complete(creation); }}
                                disabled={busy}
                              />
                            ))}
                            <IconButton
                              icon="copy"
                              label={`复用为对话输入：${title}`}
                              title="复用为对话输入"
                              className="cs-sessionIconBtn"
                              onClick={() => { void reuse(creation); }}
                              disabled={busy}
                            />
                            {archived ? (
                              <IconButton
                                icon="trash"
                                tone="danger"
                                label={`删除记录：${title}`}
                                title="删除记录"
                                className="cs-sessionIconBtn"
                                onClick={() => setDeleteTarget(creation)}
                                disabled={busy}
                              />
                            ) : (
                              <IconButton
                                icon="archive"
                                label={`归档：${title}`}
                                title="归档"
                                className="cs-sessionIconBtn"
                                onClick={() => { void archive(creation); }}
                                disabled={busy}
                              />
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </Card>
                ) : (
                  <div className="cs-recordEmpty">
                    {recordFilter === 'archived'
                      ? '没有已归档的创作。'
                      : filterCount === 0 && archivedCount > 0
                        ? '当前没有创作，已归档的记录仍可恢复。'
                        : '还没有创作记录。'}
                  </div>
                )}
              </div>
            ) : null}
          </Drawer>
        ) : null}

        {conversationDrawer ? (
          <Drawer title="主 Bot 对话" onClose={closeConversationPanel}>
            <div className="cs-conversationPanelHead">
              <SegmentedControl
                ariaLabel="主 Bot 对话状态"
                variant="tabs"
                value={conversationFilter}
                onChange={(next: 'active' | 'archived') => {
                  setConversationFilter(next);
                  setRenamingConversationId('');
                }}
                items={[
                  { value: 'active', label: activeConversations.length ? `进行中 ${activeConversations.length}` : '进行中' },
                  { value: 'archived', label: archivedConversations.length ? `已归档 ${archivedConversations.length}` : '已归档' },
                ]}
              />
              <Button
                size="sm"
                variant="secondary"
                icon="plus"
                iconSize={14}
                onClick={() => { void createConversation(); }}
                loading={conversationBusyId === 'new'}
                disabled={composerLocked || Boolean(conversationBusyId)}
              >
                新对话
              </Button>
            </div>
            <p className="cs-conversationHint">新对话从干净的上下文开始；原对话的消息、任务和附件各自保留，可随时切回。</p>
            {listedConversations.length ? (
              <ul className="cs-conversationList" aria-label={conversationFilter === 'archived' ? '已归档的主 Bot 对话' : '进行中的主 Bot 对话'}>
                {listedConversations.map(conversation => {
                  const isCurrent = conversation.id === activeConversationId;
                  const activeWork = conversationActiveWork(conversation);
                  const hasHistory = conversationHasHistory(conversation);
                  const busyConversation = Boolean(conversationBusyId);
                  const archiveTitle = activeWork
                    ? '这段对话还有进行中的任务或待确认事项，处理后再归档。'
                    : isCurrent && chat.running
                      ? '当前对话仍在回复，请稍后归档。'
                      : '归档后可在「已归档」中恢复。';
                  const deleteTitle = hasHistory ? '这段对话已有任务记录，只能归档，不能删除。' : '删除这条空对话记录';
                  return (
                    <li className={`cs-conversationRow${isCurrent ? ' cs-conversationRow--current' : ''}`} key={conversation.id}>
                      {renamingConversationId === conversation.id ? (
                        <form
                          className="cs-conversationRename"
                          onSubmit={(event: any) => { void saveConversationName(conversation, event); }}
                          aria-label="重命名对话"
                        >
                          <TextInput
                            className="cs-conversationRenameInput"
                            value={renameValue}
                            onChange={(event: any) => setRenameValue(event.target.value)}
                            maxLength={60}
                            aria-label="对话标题"
                            disabled={busyConversation}
                            autoFocus
                          />
                          <Button type="submit" size="sm" variant="primary" loading={conversationBusyId === conversation.id} disabled={busyConversation || !renameValue.trim()}>
                            保存
                          </Button>
                          <Button
                            size="sm"
                            variant="quiet"
                            onClick={() => { setRenamingConversationId(''); setRenameValue(''); }}
                            disabled={busyConversation}
                          >
                            取消
                          </Button>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="cs-conversationOpen"
                            onClick={() => { void selectConversation(conversation); }}
                            disabled={busyConversation}
                            aria-current={isCurrent ? 'true' : undefined}
                            title={isCurrent ? '当前对话' : `切换到「${conversation.title}」`}
                          >
                            <span className="cs-conversationName">{conversation.title}</span>
                            <span className="cs-conversationMeta">
                              {isCurrent ? '当前对话' : conversation.sessionId ? '已开始' : '尚未发送'}
                              {activeWork ? ' · 有待处理任务' : ''}
                              {' · '}{relativeTime(conversation.lastActiveAt)}
                            </span>
                          </button>
                          <div className="cs-conversationRowActions">
                            <IconButton
                              icon="edit"
                              iconSize={14}
                              label={`重命名对话：${conversation.title}`}
                              title="重命名"
                              onClick={() => beginRenameConversation(conversation)}
                              disabled={busyConversation}
                            />
                            {conversationFilter === 'archived' ? (
                              <>
                                <IconButton
                                  icon="refresh"
                                  iconSize={14}
                                  label={`恢复对话：${conversation.title}`}
                                  title="恢复到进行中"
                                  onClick={() => { void restoreConversation(conversation); }}
                                  disabled={busyConversation}
                                />
                                <IconButton
                                  icon="trash"
                                  tone="danger"
                                  iconSize={14}
                                  label={`删除对话：${conversation.title}`}
                                  title={deleteTitle}
                                  onClick={() => setDeleteConversationTarget(conversation)}
                                  disabled={busyConversation || hasHistory}
                                />
                              </>
                            ) : (
                              <IconButton
                                icon="archive"
                                iconSize={14}
                                label={`归档对话：${conversation.title}`}
                                title={archiveTitle}
                                onClick={() => { void archiveConversation(conversation); }}
                                disabled={busyConversation || activeWork || (isCurrent && chat.running)}
                              />
                            )}
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                inline
                icon={conversationFilter === 'archived' ? 'archive' : 'sparkle'}
                title={conversationFilter === 'archived' ? '没有已归档的对话' : '还没有主 Bot 对话'}
                description={conversationFilter === 'archived'
                  ? '归档的对话会出现在这里，可恢复或清理空草稿。'
                  : '点「新对话」，或在输入框发送第一条消息开始。'}
              />
            )}
          </Drawer>
        ) : null}

        {deleteConversationTarget ? (
          <ConfirmDialog
            title="删除这段对话？"
            message={`将删除「${deleteConversationTarget.title}」的雕龙阁对话记录；DSH 原生会话不会被删除。已有任务记录的对话只能归档，不能删除。`}
            confirmLabel="删除对话"
            busy={conversationBusyId === deleteConversationTarget.id}
            onCancel={() => setDeleteConversationTarget(null)}
            onConfirm={() => { void deleteConversation(); }}
          />
        ) : null}

        {briefPreviewCreation?.brief ? (
          <TaskBriefPreviewModal
            creation={briefPreviewCreation}
            onClose={() => setBriefPreviewId(null)}
            onReview={() => {
              setBriefPreviewId(null);
              reviewBrief(briefPreviewCreation.id);
            }}
          />
        ) : null}

        {artifactPreviewCreation && artifactPreviewItem ? (
          <ArtifactPreviewModal
            creation={artifactPreviewCreation}
            artifact={artifactPreviewItem}
            onClose={() => setArtifactPreview(null)}
          />
        ) : null}

        {pendingQuestion ? <MainQuestionDialog key={pendingQuestion.key} pending={pendingQuestion} /> : null}

        {deleteTarget ? (
          <ConfirmDialog
            title="删除创作记录"
            message="只删除雕龙阁里的这条记录，DSH 原会话不会被删除。"
            confirmLabel="删除记录"
            onCancel={() => setDeleteTarget(null)}
            onConfirm={() => { void deleteRecord(deleteTarget); }}
            busy={busy}
          />
        ) : null}
      </div>
    );
  }

  return { CreatePage, BriefReview };
}
