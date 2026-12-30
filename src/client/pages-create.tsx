import type { CreationArtifact, CreationAttachment, CreationRecord, Conversation, RoleProfile } from '../shared/types';
import { MAX_ATTACHMENT_BYTES, MAX_CREATION_ATTACHMENTS, MEMOS_VIEWER_URL } from '../shared/constants';
import { relativeTime } from './format';
import { chatMessages } from './chat-messages';
import { artifactUrl } from './artifacts';
import { createConversationModelPicker } from './composer-model-picker';

const NOOP_SUBSCRIBE = () => () => {};
const EMPTY_PENDING_INTERACTIONS = new Map();
const NO_PENDING_CARD = () => null;

function stageOf(creation: CreationRecord): { label: string; tone: string } {
  if (creation.completedAt) return { label: '已完成', tone: 'success' };
  if (creation.executedAt) return { label: '执行中', tone: 'success' };
  return { label: '待确认', tone: 'warning' };
}

const EMPTY_CHAT = {
  phase: 'idle',
  messages: [] as any[],
  hasMore: false,
  running: false,
  error: '',
  sessionError: '',
  loadingOlder: false,
  retry: () => {},
  loadOlder: () => {},
};

function artifactIsAvailable(artifactAvailable: any, creationId: string, path: string): boolean {
  if (typeof artifactAvailable === 'function') return Boolean(artifactAvailable(creationId, path));
  return true;
}

function resolveArtifactHref(artifactHref: any, creationId: string, path: string, download = false): string | null {
  if (typeof artifactHref === 'function') {
    const href = artifactHref(creationId, path, download);
    return typeof href === 'string' && href ? href : null;
  }
  return artifactUrl(creationId, path, download);
}

function artifactLinks(artifactHref: any, artifactAvailable: any, creationId: string, path: string) {
  const available = artifactIsAvailable(artifactAvailable, creationId, path);
  const previewHref = available ? resolveArtifactHref(artifactHref, creationId, path, false) : null;
  const downloadHref = available ? resolveArtifactHref(artifactHref, creationId, path, true) : null;
  return {
    available,
    previewHref,
    downloadHref,
    canPreview: available && previewHref !== null,
    canDownload: available && downloadHref !== null,
  };
}

function excerpt(text: string, max = 48): string {
  const oneLine = text.replace(/\s+/g, ' ').trim();
  return oneLine.length > max ? `${oneLine.slice(0, max)}…` : oneLine;
}

/** Keep raw first-message URLs from becoming the page's visual title. */
function conversationDisplayTitle(title: string): string {
  const oneLine = title.replace(/\s+/g, ' ').trim();
  if (!oneLine) return '新对话';
  if (/^https?:\/\//i.test(oneLine)) {
    try {
      return `链接 · ${new URL(oneLine).hostname.replace(/^www\./i, '')}`;
    } catch {
      return '链接对话';
    }
  }
  return oneLine;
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

export function createCreatePages(React: any, core: any) {
  const { useState, useEffect, useRef, useId, useSyncExternalStore } = React;
  const {
    Icon, Spinner, Badge, RoleAvatar, Markdown, Drawer, Modal,
    Button, ButtonLink, IconButton, Card, Field, TextInput, TextArea, FileInput,
    Select, SegmentedControl, InlineError, ConfirmDialog, EmptyState, Notice, InfoTip,
  } = core;
  const ConversationModelPicker = createConversationModelPicker(React, core);

  /** Read the retained DSH Bot conversation window and its lifecycle snapshot. */
  function useConversation(chatAccess: any, sessionId: string | null | undefined) {
    const retain = chatAccess && typeof chatAccess.retainSession === 'function' ? chatAccess.retainSession : null;
    const [attempt, setAttempt] = useState(0);
    const bindingRef = useRef(null);
    const [state, setState] = useState(() => ({
      phase: sessionId ? 'loading' : 'idle',
      messages: [] as ReturnType<typeof chatMessages>,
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
          messages: chatMessages(window.entries),
          hasMore: Boolean(window.hasMore),
          running: Boolean(session.running),
          error: '',
          sessionError: typeof session.lastAgentError === 'string' ? session.lastAgentError : '',
          loadingOlder: Boolean(session.loadingOlder),
        });
      };
      Promise.resolve().then(() => retain.call(chatAccess, sessionId)).then((opened: any) => {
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
          error: error instanceof Error && error.message ? error.message : '读取 Bot 对话失败。',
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

  function usePendingQuestion(dshClient: any, sessionId: any) {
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
   * Render a DSH ask_user_question request inside the Studio slot. The native
   * user-questions plugin owns request delivery and the pending-card registry;
   * we only present the pending card and answer it through PendingQuestion.
   */
  function BotQuestionDialog({ pending, botName }: any) {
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
        setError(`${botName ?? 'Bot'} 的提问正在连接，请稍后再试。`);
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
        title={`${botName ?? 'Bot'} 想确认一下`}
        subtitle={questions.length > 1 ? '选好后交给 Bot 继续。' : '点选后交给 Bot 继续。'}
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
        {!connected ? <Notice tone="info" icon="info">Bot 的提问正在连接，请稍候…</Notice> : null}
        {error ? <InlineError>{error}</InlineError> : null}
      </Modal>
    );
  }

  function ArtifactImagePreview({ creationId, artifact, src }: any) {
    const [attempt, setAttempt] = useState(0);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
      setAttempt(0);
      setLoaded(false);
      setError('');
    }, [creationId, artifact.path, src]);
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
            src={src}
            alt={artifact.name}
            onLoad={() => setLoaded(true)}
            onError={() => { setLoaded(false); setError('图片预览加载失败，请下载后查看。'); }}
          />
        ) : null}
      </div>
    );
  }

  function ArtifactTextPreview({ creationId, artifact, href, loadArtifactText }: any) {
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState({ loading: true, error: '', text: '' });
    const loaderRef = useRef(loadArtifactText);
    loaderRef.current = loadArtifactText;
    useEffect(() => {
      let active = true;
      let controller: AbortController | null = null;
      let timer: ReturnType<typeof setTimeout> | undefined;
      setState({ loading: true, error: '', text: '' });
      (async () => {
        try {
          let text: string;
          const loader = loaderRef.current;
          if (typeof loader === 'function') {
            const loaded = await loader(creationId, artifact.path);
            text = loaded == null ? '' : String(loaded);
          } else {
            controller = new AbortController();
            timer = setTimeout(() => controller?.abort(), 15000);
            const response = await fetch(href, {
              method: 'GET',
              signal: controller.signal,
              headers: { Accept: 'text/plain' },
            });
            text = await response.text();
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
          }
          if (active) setState({ loading: false, error: '', text });
        } catch (failure: any) {
          if (!active) return;
          setState({
            loading: false,
            error: failure?.name === 'AbortError' ? '读取预览超时，请重试。' : (failure?.message || '读取文件预览失败，请重试。'),
            text: '',
          });
        } finally {
          if (timer) clearTimeout(timer);
        }
      })();
      return () => {
        active = false;
        if (timer) clearTimeout(timer);
        controller?.abort();
      };
    }, [creationId, artifact.path, href, attempt]);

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

  function ArtifactPreviewModal({ creation, artifact, onClose, artifactHref, artifactAvailable, loadArtifactText }: any) {
    const isImage = artifact.kind === 'image';
    const link = artifactLinks(artifactHref, artifactAvailable, creation.id, artifact.path);
    return (
      <Modal
        title={artifact.name}
        subtitle={`${creation.brief?.title || creation.roleName} · ${artifact.path} · ${sizeLabel(artifact.bytes)}`}
        wide
        onClose={onClose}
        footer={(
          <>
            {link.canDownload ? (
              <ButtonLink
                className="cs-artifactPreviewDownload"
                icon="download"
                href={link.downloadHref!}
                download={artifact.name}
              >
                下载文件
              </ButtonLink>
            ) : (
              <Button
                className="cs-artifactPreviewDownload"
                icon="download"
                disabled
                title="交付文件暂不可用"
              >
                下载文件
              </Button>
            )}
            <Button variant="primary" onClick={onClose}>关闭</Button>
          </>
        )}
      >
        <div className="cs-artifactPreview" aria-label={`${artifact.name} 预览`}>
          {!link.available || (!link.canPreview && !link.canDownload) ? (
            <Notice tone="warning" icon="alert">这份交付文件暂不可用，无法预览或下载。</Notice>
          ) : !link.canPreview ? (
            <Notice tone="warning" icon="alert">这份交付文件暂不支持预览，请下载后查看。</Notice>
          ) : isImage ? (
            <ArtifactImagePreview creationId={creation.id} artifact={artifact} src={link.previewHref!} />
          ) : (
            <ArtifactTextPreview creationId={creation.id} artifact={artifact} href={link.previewHref!} loadArtifactText={loadArtifactText} />
          )}
        </div>
      </Modal>
    );
  }

  /** Editable task-brief confirmation, shown in the same conversation instead of a separate page. */
  function BriefReview({ creation, runAction, busy = false, onClose }: any) {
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
      setExecuting(true);
      try {
        const response = await runAction('creation.execute', { creationId: creation.id, title, content });
        if (response) onClose?.();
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
          <InfoTip label="开始创作说明">只有点击「开始创作」才会在当前对话开始执行；想改内容也可以先关掉，直接继续和 Bot 说。</InfoTip>
          <div className="cs-briefActions">
            <Button variant="quiet" onClick={onClose} disabled={executing}>取消</Button>
            <Button
              variant="primary"
              icon="play"
              iconSize={14}
              loading={executing}
              loadingLabel="正在开始…"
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

  function TaskBriefPreviewModal({ creation, onClose, onReview }: any) {
    const brief = creation.brief;
    const pending = !creation.executedAt;
    return (
      <Modal
        title={brief.title || '任务书'}
        subtitle={`任务书 · ${creation.roleName}`}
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

  function ConversationTaskCard({ creation, artifacts, onPreviewBrief, onReviewBrief, onPreviewArtifact, showTitle = true, stageForCreation, artifactHref, artifactAvailable }: any) {
    const [deliverablesOpen, setDeliverablesOpen] = useState(false);
    const title = creation.brief?.title?.trim() || excerpt(creation.idea, 48) || '未命名任务';
    const stage = (typeof stageForCreation === 'function' ? stageForCreation : stageOf)(creation);
    const artifactList = (artifacts ?? []) as CreationArtifact[];
    const linksByPath = new Map<string, ReturnType<typeof artifactLinks>>();
    for (const artifact of artifactList) {
      linksByPath.set(artifact.path, artifactLinks(artifactHref, artifactAvailable, creation.id, artifact.path));
    }
    const images = artifactList.filter(artifact => artifact.kind === 'image');
    const files = artifactList.filter(artifact => artifact.kind !== 'image');
    const listed = artifacts !== undefined;
    const discovered = listed && artifacts.some((artifact: CreationArtifact) => artifact.source === 'discovered');
    const anyUnavailable = artifactList.some(artifact => {
      const link = linksByPath.get(artifact.path)!;
      if (!link.available || !link.canDownload) return true;
      return artifact.kind !== 'other' && !link.canPreview;
    });
    return (
      <Card as="article" className={`cs-taskCard${deliverablesOpen ? ' cs-taskCard--deliverablesOpen' : ''}`} aria-label={`任务：${title}`}>
        <div className="cs-taskTop">
          <div className="cs-taskHeading">
            <span className="cs-taskPanelTitle">当前任务</span>
            <div className="cs-taskControls">
              <Badge tone={stage.tone}>{stage.label}</Badge>
              <div className="cs-taskActions">
                {creation.brief ? (
                  <Button
                    size="sm"
                    variant="quiet"
                    icon="book"
                    iconSize={15}
                    onClick={() => onPreviewBrief(creation.id)}
                    aria-label={`预览任务书：${title}`}
                    title="预览任务书"
                  >
                    任务书
                  </Button>
                ) : null}
                {creation.brief && !creation.executedAt ? (
                  <Button variant="primary" size="sm" icon="check" iconSize={14} onClick={() => onReviewBrief(creation.id)}>
                    审阅并开始
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
          {showTitle ? <div className="cs-taskTitle" title={title}>{title}</div> : null}
        </div>
        {listed ? (
          artifacts.length ? (
            <div className="cs-deliverables">
              <button
                type="button"
                className="cs-deliverablesToggle"
                aria-expanded={deliverablesOpen}
                onClick={() => setDeliverablesOpen(open => !open)}
              >
                <span className="cs-deliverablesSummary">
                  <span className="cs-deliverablesTitle">交付文件</span>
                  <span className="cs-deliverablesCount">{artifacts.length}</span>
                </span>
                <span className={`cs-deliverablesChevron${deliverablesOpen ? ' cs-deliverablesChevron--open' : ''}`} aria-hidden="true">
                  <Icon name="chevronDown" size={14} />
                </span>
              </button>
              {deliverablesOpen ? (
                <div className="cs-deliverablesBody">
                  {images.length ? (
                    <div className="cs-artifactImages" aria-label="图片交付文件">
                      {images.map((artifact: CreationArtifact) => {
                        const link = linksByPath.get(artifact.path)!;
                        return (
                          <figure className="cs-artifactImage" key={artifact.path}>
                            <button
                              type="button"
                              className="cs-artifactThumb"
                              onClick={() => { if (link.canPreview) onPreviewArtifact(creation.id, artifact.path); }}
                              aria-label={`预览图片 ${artifact.name}`}
                              title={link.canPreview ? artifact.path : '交付文件暂不可用'}
                              disabled={!link.canPreview}
                            >
                              {link.canPreview
                                ? <img src={link.previewHref!} alt="" loading="lazy" />
                                : <Icon name="image" size={20} />}
                            </button>
                            <figcaption className="cs-artifactImageMeta">
                              <span className="cs-artifactImageName" title={artifact.path}>{artifact.name}</span>
                              {link.canDownload ? (
                                <a
                                  className="cs-linkBtn cs-artifactDownload"
                                  href={link.downloadHref!}
                                  download={artifact.name}
                                  aria-label={`下载图片 ${artifact.name}`}
                                  title={`下载图片 ${artifact.name}`}
                                >
                                  <Icon name="download" size={15} />
                                </a>
                              ) : (
                                <IconButton
                                  icon="download"
                                  iconSize={15}
                                  label={`下载图片 ${artifact.name}`}
                                  title="交付文件暂不可用"
                                  className="cs-artifactAction"
                                  disabled
                                />
                              )}
                            </figcaption>
                          </figure>
                        );
                      })}
                    </div>
                  ) : null}
                  {files.length ? (
                    <ul className="cs-artifactFiles" aria-label="文档交付文件">
                      {files.map((artifact: CreationArtifact) => {
                        const link = linksByPath.get(artifact.path)!;
                        return (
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
                                  onClick={() => { if (link.canPreview) onPreviewArtifact(creation.id, artifact.path); }}
                                  label={`预览 ${artifact.name}`}
                                  title={link.canPreview ? undefined : '交付文件暂不可用'}
                                  className="cs-artifactAction"
                                  disabled={!link.canPreview}
                                />
                              ) : null}
                              {link.canDownload ? (
                                <a
                                  className="cs-linkBtn cs-artifactDownload"
                                  href={link.downloadHref!}
                                  download={artifact.name}
                                  aria-label={`下载 ${artifact.name}`}
                                  title={`下载 ${artifact.name}`}
                                >
                                  <Icon name="download" size={15} />
                                </a>
                              ) : (
                                <IconButton
                                  icon="download"
                                  iconSize={15}
                                  label={`下载 ${artifact.name}`}
                                  title="交付文件暂不可用"
                                  className="cs-artifactAction"
                                  disabled
                                />
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                  {discovered ? (
                    <div
                      className="cs-artifactSource"
                      role="img"
                      aria-label="从对话目录整理的交付文件"
                      title="从对话目录整理的交付文件"
                    >
                      <Icon name="info" size={13} />
                    </div>
                  ) : null}
                  {anyUnavailable ? (
                    <div className="cs-artifactEmpty" role="status">部分交付文件暂不可用，无法预览或下载。</div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : creation.completedAt ? (
            <div className="cs-artifactEmpty">这次任务没有登记可预览或下载的交付文件。</div>
          ) : null
        ) : creation.completedAt ? (
          <div className="cs-artifactEmpty">交付文件清单暂时不可用；可在 DSH 中打开原始会话查看。</div>
        ) : null}
      </Card>
    );
  }

  function ConversationTaskPanel({ tasks, artifacts, onPreviewBrief, onReviewBrief, onPreviewArtifact, showTitle = true, stageForCreation, artifactHref, artifactAvailable }: any) {
    if (!tasks.length) return null;
    return (
      <section className="cs-taskPanel" aria-label="当前任务与交付">
        <div className="cs-taskList">
          {tasks.map((creation: CreationRecord) => (
            <ConversationTaskCard
              key={creation.id}
              creation={creation}
              artifacts={artifacts?.[creation.id]}
              onPreviewBrief={onPreviewBrief}
              onReviewBrief={onReviewBrief}
              onPreviewArtifact={onPreviewArtifact}
              showTitle={showTitle}
              stageForCreation={stageForCreation}
              artifactHref={artifactHref}
              artifactAvailable={artifactAvailable}
            />
          ))}
        </div>
      </section>
    );
  }

  function CreateWorkspace({ snapshot, runAction, chat = EMPTY_CHAT, busy = false, refreshSnapshot, onOpenSession, artifactHref, artifactAvailable, loadArtifactText, draftController, composerDisabled = false, specLocked = false, pendingQuestion = null, locationPicker = null, runtimeContext = null, modelPicker = null, extraContext = null, titleStatus = null, composerNotices = null, extraComposerActions = null, taskExtras = null, onStop = null, stopVisible = false, stopDisabled = false, stageForCreation, archiveBlocked, uploadAttachment = null }: any) {
    const roles = snapshot.roles as RoleProfile[];
    const skills = (snapshot.skills ?? []) as any[];
    const creations = snapshot.creations as CreationRecord[];
    const conversations = (snapshot.conversations ?? []) as Conversation[];
    const draftAttachments = (snapshot.pendingAttachments ?? []) as CreationAttachment[];
    const artifactIndex = (snapshot.artifacts ?? {}) as Record<string, CreationArtifact[]>;
    const activeConversation = conversations.find(item => item.id === snapshot.activeConversationId && !item.archivedAt) ?? null;
    const activeConversationId = activeConversation?.id ?? null;
    const activeCreation = activeConversation
      ? creations.find(item => item.conversationId === activeConversation.id) ?? null
      : null;
    const activeRole = activeConversation?.botId
      ? roles.find(role => role.id === activeConversation.botId) ?? null
      : null;
    const activeSkills = activeRole
      ? activeRole.skillIds
        .map(skillId => skills.find(skill => skill.id === skillId))
        .filter(Boolean)
      : [];
    const activeBriefTitle = activeCreation?.brief?.title?.trim() || '';
    const pageTitle = activeConversation
      ? (activeConversation.titleEdited
        ? activeConversation.title.trim() || activeBriefTitle || '新对话'
        : activeBriefTitle || conversationDisplayTitle(activeConversation.title))
      : '创作';
    const activeConversations = conversations.filter(item => !item.archivedAt);
    const archivedConversations = conversations.filter(item => Boolean(item.archivedAt));
    const resolveStage = typeof stageForCreation === 'function' ? stageForCreation : stageOf;
    const controlledDraft = Boolean(draftController && typeof draftController === 'object' && typeof draftController.setText === 'function');
    const [internalIdea, setInternalIdea] = useState('');
    const idea = controlledDraft ? (typeof draftController.text === 'string' ? draftController.text : '') : internalIdea;
    function setIdea(value: string) {
      if (controlledDraft) {
        draftController.setText(value);
        return;
      }
      setInternalIdea(value);
    }
    const [working, setWorking] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [attachmentError, setAttachmentError] = useState('');
    const [botError, setBotError] = useState('');
    const [briefReviewId, setBriefReviewId] = useState(null as string | null);
    const [briefPreviewId, setBriefPreviewId] = useState(null as string | null);
    const [artifactPreview, setArtifactPreview] = useState(null as null | { creationId: string; path: string });
    const [conversationDrawer, setConversationDrawer] = useState(false);
    const [taskDrawerOpen, setTaskDrawerOpen] = useState(false);
    const [conversationFilter, setConversationFilter] = useState('active' as 'active' | 'archived');
    const [renamingConversationId, setRenamingConversationId] = useState('');
    const [renameValue, setRenameValue] = useState('');
    const [deleteConversationTarget, setDeleteConversationTarget] = useState(null as Conversation | null);
    const [conversationBusyId, setConversationBusyId] = useState('');
    const fileInputRef = useRef(null);
    const chatLogRef = useRef(null);
    const botSelectRef = useRef(null);

    const listedConversations = conversationFilter === 'archived' ? archivedConversations : activeConversations;
    const taskList = activeCreation && (activeCreation.brief || activeCreation.executedAt) ? [activeCreation] : [];
    const tasks = taskList;
    const taskEntry = tasks[0] ?? null;
    const taskEntryStage = taskEntry ? resolveStage(taskEntry) : null;
    const taskEntryArtifactCount = taskEntry ? (artifactIndex[taskEntry.id] ?? []).length : 0;
    const taskKey = taskList.map(item => `${item.id}:${item.updatedAt}:${item.completedAt ?? ''}:${(artifactIndex[item.id] ?? []).length}`).join('|');
    const briefPreviewCreation = briefPreviewId ? creations.find(item => item.id === briefPreviewId) ?? null : null;
    const briefReviewCreation = briefReviewId ? creations.find(item => item.id === briefReviewId) ?? null : null;
    const artifactPreviewCreation = artifactPreview
      ? creations.find(item => item.id === artifactPreview.creationId) ?? null
      : null;
    const artifactPreviewItem = artifactPreview && artifactPreviewCreation
      ? (artifactIndex[artifactPreview.creationId] ?? []).find(item => item.path === artifactPreview.path) ?? null
      : null;
    const chatIsEmpty = !chat.messages.length
      && (chat.phase === 'idle' || chat.phase === 'ready' || chat.phase === 'unavailable')
      && !chat.running && !chat.sessionError;
    const showChatLog = chat.messages.length > 0 || chat.hasMore || chat.running
      || Boolean(chat.sessionError)
      || chat.phase === 'loading' || chat.phase === 'error' || chat.phase === 'unavailable'
      || (chatIsEmpty && Boolean(activeConversation?.sessionId));
    const showStartHero = chatIsEmpty && !activeConversation?.sessionId;
    const emptySessionNotice = chatIsEmpty && Boolean(activeConversation?.sessionId);
    const startHeroId = useId();

    useEffect(() => {
      const element = chatLogRef.current;
      if (element) element.scrollTop = element.scrollHeight;
    }, [chat.messages.length, chat.phase, chat.running, taskKey]);

    const previousConversationIdRef = useRef(activeConversationId);
    useEffect(() => {
      if (previousConversationIdRef.current === activeConversationId) return;
      previousConversationIdRef.current = activeConversationId;
      if (!controlledDraft) setIdea('');
      setAttachmentError('');
      setBotError('');
      setBriefReviewId(null);
      setBriefPreviewId(null);
      setArtifactPreview(null);
      setTaskDrawerOpen(false);
    }, [activeConversationId, controlledDraft]);
    useEffect(() => {
      if (!taskEntry) setTaskDrawerOpen(false);
    }, [taskEntry?.id]);

    const refreshSnapshotRef = useRef(refreshSnapshot);
    refreshSnapshotRef.current = refreshSnapshot;
    useEffect(() => {
      if (typeof refreshSnapshotRef.current !== 'function' || !activeConversation?.sessionId) return;
      if (chat.phase !== 'ready' || chat.running) return;
      const timer = setTimeout(() => { void refreshSnapshotRef.current(); }, 350);
      return () => clearTimeout(timer);
    }, [chat.phase, chat.messages.length, chat.running, activeConversation?.sessionId]);

    const baseLocked = busy || working || uploading;
    const composerLocked = baseLocked || Boolean(composerDisabled);
    const canSend = Boolean(idea.trim()) && !composerLocked;
    const hasComposerDraft = Boolean(idea.trim() || draftAttachments.length || botError);
    const canStop = typeof onStop === 'function' && Boolean(stopVisible);
    // DSH-native composer pattern: when running with an empty draft, the primary
    // action becomes Stop; with a draft, Stop stays as a compact secondary icon.
    const primaryStop = canStop && !hasComposerDraft && !working;
    const secondaryStop = canStop && !primaryStop;
    const attachDisabled = composerLocked || draftAttachments.length >= MAX_CREATION_ATTACHMENTS;
    const conversationLocked = Boolean(activeConversation?.sessionId) || Boolean(specLocked);

    function conversationActiveWork(conversation: Conversation): boolean {
      if (typeof archiveBlocked === 'function') return Boolean(archiveBlocked(conversation));
      const creation = creations.find(item => item.conversationId === conversation.id);
      return Boolean(creation && (creation.brief || creation.executedAt) && !creation.completedAt);
    }

    function openConversationPanel() {
      setConversationFilter('active');
      setRenamingConversationId('');
      setRenameValue('');
      setConversationDrawer(true);
    }

    function closeConversationPanel() {
      setConversationDrawer(false);
      setRenamingConversationId('');
      setRenameValue('');
    }

    async function createConversation() {
      if (baseLocked || conversationBusyId) return;
      setConversationBusyId('new');
      try {
        const response = await runAction('conversation.create', {});
        if (!response) return;
        if (!controlledDraft) setIdea('');
        setAttachmentError('');
        setBotError('');
        closeConversationPanel();
      } finally {
        setConversationBusyId('');
      }
    }

    async function selectConversation(conversation: Conversation) {
      if (baseLocked || conversationBusyId) return;
      if (conversation.id === activeConversationId) {
        closeConversationPanel();
        return;
      }
      setConversationBusyId(conversation.id);
      try {
        const response = await runAction('conversation.select', { conversationId: conversation.id });
        if (!response) return;
        closeConversationPanel();
      } finally {
        setConversationBusyId('');
      }
    }

    function beginRenameConversation(conversation: Conversation) {
      setRenamingConversationId(conversation.id);
      setRenameValue(conversation.title);
    }

    async function saveConversationName(conversation: Conversation, event?: any) {
      event?.preventDefault?.();
      const title = renameValue.trim();
      if (!title || conversationBusyId) return;
      setConversationBusyId(conversation.id);
      try {
        const response = await runAction('conversation.rename', { conversationId: conversation.id, title }, '对话已重命名。');
        if (response) {
          setRenamingConversationId('');
          setRenameValue('');
        }
      } finally {
        setConversationBusyId('');
      }
    }

    async function archiveConversation(conversation: Conversation) {
      if (conversationBusyId) return;
      setConversationBusyId(conversation.id);
      try {
        await runAction('conversation.archive', { conversationId: conversation.id }, '对话已归档。');
      } finally {
        setConversationBusyId('');
      }
    }

    async function restoreConversation(conversation: Conversation) {
      if (conversationBusyId) return;
      setConversationBusyId(conversation.id);
      try {
        await runAction('conversation.restore', { conversationId: conversation.id }, '对话已恢复。');
      } finally {
        setConversationBusyId('');
      }
    }

    async function deleteConversation() {
      const target = deleteConversationTarget;
      if (!target || conversationBusyId) return;
      setConversationBusyId(target.id);
      try {
        const response = await runAction('conversation.delete', { conversationId: target.id }, '对话已删除。');
        if (response) setDeleteConversationTarget(null);
      } finally {
        setConversationBusyId('');
      }
    }

    async function chooseBot(value: string) {
      if (baseLocked || conversationLocked) return;
      setBotError('');
      const response = await runAction('conversation.bot.set', { botId: value || null });
      if (!response) return;
    }

    async function sendMessage(event?: any) {
      event?.preventDefault?.();
      if (!idea.trim() || composerLocked) return;
      if (!activeRole) {
        setBotError('请先选择 Bot 再发送消息。');
        try { (botSelectRef.current as any)?.focus?.(); } catch { /* focus is a convenience */ }
        return;
      }
      setWorking(true);
      setBotError('');
      try {
        const response = await runAction('conversation.chat', {
          text: idea.trim(),
          attachmentIds: draftAttachments.map(attachment => attachment.id),
          botId: activeConversation?.botId ?? activeRole.id,
        });
        if (!response) return;
        setIdea('');
        setAttachmentError('');
      } finally {
        setWorking(false);
      }
    }

    async function clearComposer() {
      if (composerLocked) return;
      const response = await runAction('attachment.clear', {});
      if (!response) return;
      setIdea('');
      setAttachmentError('');
      setBotError('');
    }

    async function uploadFiles(selected: File[]) {
      if (!selected.length || composerLocked) return;
      setAttachmentError('');
      setUploading(true);
      let count = draftAttachments.length;
      try {
        for (const [index, file] of selected.entries()) {
          if (count >= MAX_CREATION_ATTACHMENTS) {
            setAttachmentError(`每次对话最多添加 ${MAX_CREATION_ATTACHMENTS} 个附件。`);
            break;
          }
          if (file.size > MAX_ATTACHMENT_BYTES) {
            setAttachmentError(`附件「${uploadFileName(file, index)}」超过单个 ${sizeLabel(MAX_ATTACHMENT_BYTES)} 上限。`);
            continue;
          }
          const name = uploadFileName(file, index);
          const mediaType = file.type || 'application/octet-stream';
          let uploadId: string | undefined;
          if (typeof uploadAttachment === 'function') {
            const uploaded = await uploadAttachment(file, { name, mediaType });
            if (!uploaded || typeof uploaded.uploadId !== 'string') throw new Error('附件上传失败，请重试。');
            uploadId = uploaded.uploadId;
          }
          const response = await runAction('attachment.add', {
            name,
            mediaType,
            ...(uploadId ? { uploadId } : { data: await fileToBase64(file) }),
          });
          if (!response) break;
          count += 1;
        }
      } catch (error) {
        setAttachmentError(error instanceof Error && error.message ? error.message : '附件添加失败，请重试。');
      } finally {
        setUploading(false);
      }
    }

    async function removeAttachment(attachment: CreationAttachment) {
      if (composerLocked) return;
      await runAction('attachment.remove', { attachmentId: attachment.id });
    }

    function handleComposerPaste(event: any) {
      if (composerLocked) return;
      const files = clipboardFiles(event?.clipboardData);
      if (!files.length) return;
      event.preventDefault();
      void uploadFiles(files);
    }

    function openBriefReview(id: string) {
      setBriefPreviewId(null);
      setBriefReviewId(id);
    }

    const activeName = activeRole?.name ?? 'Bot';
    const showBotHint = !activeRole && Boolean(idea.trim() || botError);
    const botSelectTitle = conversationLocked
      ? '对话已开始，Bot 已锁定；如需更换 Bot，请新建对话'
      : '每次新对话都要先选择 Bot';

    return (
      <div className="cs-page cs-createPage">
        <header className="cs-createTop">
          <div className="cs-createHeading">
            <div className="cs-createTitleRow">
              {activeConversation ? <span className="cs-createEyebrow">创作</span> : null}
              <h1 className="cs-createTitle" title={activeConversation ? `当前对话：${pageTitle}` : undefined}>
                {pageTitle}
              </h1>
              {titleStatus ?? null}
            </div>
            <div className="cs-createContext" aria-label="当前 Bot 上下文">
              {locationPicker ?? null}
              <label className="cs-botPicker" title={botSelectTitle}>
                <Icon name="role" size={14} />
                <span className="cs-botPickerLabel">Bot</span>
                <Select
                  className={`cs-botSelect${activeRole ? '' : ' cs-botSelect--missing'}`}
                  aria-label="选择 Bot"
                  value={activeConversation?.botId ?? ''}
                  onChange={(event: any) => { void chooseBot(event.target.value); }}
                  disabled={baseLocked || conversationLocked}
                  title={botSelectTitle}
                >
                  <option value="">选择 Bot</option>
                  {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
                </Select>
              </label>
              {runtimeContext ?? null}
              {activeConversation && activeRole ? (
                <>
                  <div className="cs-contextGroup">
                    <Icon name="sparkle" size={14} />
                    <span className="cs-contextLabel">模型</span>
                    {modelPicker ?? (
                      <ConversationModelPicker
                        conversation={activeConversation}
                        role={activeRole}
                        runAction={runAction}
                        busy={baseLocked || Boolean(specLocked)}
                      />
                    )}
                  </div>
                  <div className="cs-contextGroup cs-contextSkills" aria-label="Bot 绑定的 Skill">
                    <Icon name="capability" size={14} />
                    <span className="cs-contextLabel">Skill</span>
                    <details className="cs-contextSkillDetails">
                      <summary className="cs-contextSkillSummary" aria-label={`查看已绑定 Skill：${activeSkills.length} 个`}>
                        <span className="cs-contextSkillCount">
                          {activeSkills.length ? `${activeSkills.length} 个` : '未绑定'}
                        </span>
                        <span className="cs-contextSkillChevron" aria-hidden="true"><Icon name="chevronDown" size={12} /></span>
                      </summary>
                      <div className="cs-contextSkillPanel">
                        {activeSkills.length ? (
                          <ul className="cs-contextSkillList" aria-label="已绑定的 Skill 列表">
                            {activeSkills.map((skill: any) => (
                              <li className="cs-contextSkillItem" key={skill.id}>
                                <span className="cs-composerSkill" title={skill.description}>{skill.name}</span>
                                {skill.description ? <span className="cs-contextSkillDesc">{skill.description}</span> : null}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="cs-composerSkillEmpty">未绑定 Skill</span>
                        )}
                      </div>
                    </details>
                  </div>
                </>
              ) : null}
              {extraContext ?? null}
            </div>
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
              disabled={baseLocked || Boolean(conversationBusyId)}
              title="在干净的上下文中开始新的对话"
            >
              新对话
            </Button>
            {taskEntry && taskEntryStage ? (
              <Button
                size="sm"
                variant="quiet"
                icon="book"
                iconSize={15}
                onClick={() => setTaskDrawerOpen(true)}
                aria-label={`任务与交付，${taskEntryStage.label}${taskEntryArtifactCount ? `，${taskEntryArtifactCount} 个交付文件` : ''}`}
                aria-haspopup="dialog"
                aria-expanded={taskDrawerOpen}
                title="查看当前任务、任务书与交付文件"
              >
                任务
                <span className={`cs-taskEntryMeta cs-taskEntryMeta--${taskEntryStage.tone}`}>{taskEntryStage.label}</span>
                {taskEntryArtifactCount ? <span className="cs-deliverablesCount">{taskEntryArtifactCount}</span> : null}
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="quiet"
              icon="folder"
              iconSize={15}
              onClick={openConversationPanel}
              aria-label="对话列表"
              title="切换、重命名、归档或恢复对话"
            >
              对话
            </Button>
            {activeConversation?.sessionId && typeof onOpenSession === 'function' ? (
              <IconButton
                icon="external"
                iconSize={15}
                onClick={() => { void onOpenSession(activeConversation.sessionId); }}
                disabled={busy}
                label="在 DSH 中打开"
                title="在 DSH 中打开当前 Bot 会话（DSH 原生视图）"
              />
            ) : null}
          </div>
        </header>

        <div className="cs-createStage">
          <section className={`cs-mainChat${chatIsEmpty ? ' cs-mainChat--empty' : ''}${showStartHero ? ' cs-mainChat--start' : ''}`} aria-label="Bot 对话">
            {showChatLog ? (
              <div
                ref={chatLogRef}
                className={`cs-mainChatLog${chat.messages.length ? '' : ' cs-mainChatLog--status'}`}
                role="log"
                aria-live="polite"
                aria-label="Bot 消息"
              >
                <div className="cs-chatStream">
                  {chat.phase === 'loading' ? (
                    <div className="cs-mainChatState" role="status"><Spinner size={16} /> 正在读取对话…</div>
                  ) : null}
                  {chat.phase === 'unavailable' ? (
                    <Notice tone="info" icon="info">暂时无法读取对话；发送仍会进入同一个 Bot 会话。</Notice>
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
                  {emptySessionNotice ? (
                    <Notice
                      tone="info"
                      icon="info"
                      action={<Button size="sm" icon="refresh" onClick={chat.retry}>重新读取</Button>}
                    >
                      这段对话还没有可显示的消息；如果刚刚发送，请稍候或重新读取。
                    </Notice>
                  ) : null}
                  {chat.phase === 'ready' && chat.hasMore ? (
                    <div className="cs-mainChatOlder">
                      <Button variant="quiet" size="sm" loading={chat.loadingOlder} loadingLabel="加载中…" onClick={chat.loadOlder}>
                        加载更早消息
                      </Button>
                    </div>
                  ) : null}
                  {chat.messages.map((message: any) => {
                    return (
                      <article
                        key={message.key}
                        className={`cs-chatMsg cs-chatMsg--${message.role}`}
                        aria-label={message.role === 'user' ? '你的消息' : `${activeName} 的回复`}
                      >
                        {message.role === 'assistant' ? (
                          <div className="cs-chatMeta">
                            <span className="cs-chatAvatar" aria-hidden="true"><Icon name="sparkle" size={13} /></span>
                            <span className="cs-chatAuthor">{activeName}</span>
                          </div>
                        ) : null}
                        <div className="cs-chatBubble">
                          <Markdown text={message.text} className="cs-chatText" />
                          {message.attachments.length ? (
                            <div className="cs-chatFiles" aria-label="消息中的附件">
                              {message.attachments.map((attachment: any, index: number) => (
                                attachment.kind === 'image' && attachment.src ? (
                                  <a
                                    className="cs-chatImage"
                                    key={`${message.key}-${index}`}
                                    href={attachment.src}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={attachment.name}
                                    aria-label={`查看图片 ${attachment.name}`}
                                  >
                                    <img src={attachment.src} alt={attachment.name} loading="lazy" referrerPolicy="no-referrer" />
                                  </a>
                                ) : (
                                  <span className="cs-briefFile" key={`${message.key}-${index}`}>
                                    <Icon name={attachment.kind === 'image' ? 'image' : 'file'} size={13} />
                                    <span>{attachment.name}</span>
                                  </span>
                                )
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                  {chat.running ? (
                    <div className="cs-mainChatState" role="status" aria-live="polite"><Spinner size={14} /> 正在处理…</div>
                  ) : null}
                  {chat.sessionError ? <Notice tone="warning" icon="alert">{chat.sessionError}</Notice> : null}
                </div>
              </div>
            ) : null}

            {showStartHero ? (
              <section className="cs-startHero" aria-labelledby={startHeroId}>
                {activeRole ? (
                  <div className="cs-startHeroTop">
                    <span className="cs-startHeroAvatar" aria-hidden="true"><RoleAvatar role={activeRole} size="role" /></span>
                    <div className="cs-startHeroCopy">
                      <div className="cs-startHeroHead">
                        <h2 id={startHeroId} className="cs-startHeroTitle">和 {activeRole.name} 一起创作</h2>
                        {!conversationLocked ? (
                          <Button
                            size="sm"
                            variant="quiet"
                            icon="refresh"
                            iconSize={13}
                            onClick={() => { void chooseBot(''); }}
                            disabled={baseLocked || Boolean(conversationBusyId)}
                            title="重新选择 Bot"
                          >
                            更换 Bot
                          </Button>
                        ) : null}
                      </div>
                      <p className="cs-startHeroText">{activeRole.description?.trim() || '描述你想创作的内容，Bot 会先和你确认任务书。'}</p>
                      <p className="cs-startHeroNote">
                        <Icon name="book" size={13} />
                        <span>Bot 会先和你确认任务书，再开始执行。</span>
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <span className="cs-startHeroEyebrow">开始创作</span>
                    <h2 id={startHeroId} className="cs-startHeroTitle">选择一位 Bot，开始这次创作</h2>
                    <p className="cs-startHeroText">每位 Bot 有自己的设定、模型和 Skill；选择后即可描述想法，对话开始后 Bot 会锁定。</p>
                    {roles.length ? (
                      <ul className="cs-startBotGrid" aria-label="可用 Bot">
                        {roles.map((role: RoleProfile, index: number) => {
                          const descriptionId = `${startHeroId}-bot-${index}`;
                          return (
                            <li key={role.id}>
                              <button
                                type="button"
                                className="cs-startBotCard"
                                onClick={() => { void chooseBot(role.id); }}
                                disabled={baseLocked || conversationLocked || Boolean(conversationBusyId)}
                                aria-label={`选择 ${role.name}`}
                                aria-describedby={descriptionId}
                              >
                                <span aria-hidden="true"><RoleAvatar role={role} size="role" /></span>
                                <span className="cs-startBotCopy">
                                  <span className="cs-startBotName">{role.name}</span>
                                  <span id={descriptionId} className="cs-startBotDesc">{role.description?.trim() || '还没有填写简介'}</span>
                                </span>
                                <span className="cs-startBotChevron" aria-hidden="true"><Icon name="chevronRight" size={15} /></span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <EmptyState
                        inline
                        icon="role"
                        title="还没有可用的 Bot"
                        description="请先到 Bot 页面创建一个 Bot，再回来开始创作。"
                      />
                    )}
                  </>
                )}
              </section>
            ) : null}

            <form
              className={`cs-composer cs-chatComposer${chatIsEmpty ? ' cs-chatComposer--start' : ''}`}
              onSubmit={sendMessage}
              onPaste={handleComposerPaste}
              aria-label="给 Bot 的消息输入"
            >
              <label className="cs-srOnly" htmlFor="cs-creation-idea">给 Bot 的消息</label>
              {composerNotices ?? null}
              <TextArea
                id="cs-creation-idea"
                className="cs-composerInput"
                value={idea}
                disabled={composerLocked}
                onChange={(event: any) => { setIdea(event.target.value); if (botError) setBotError(''); }}
                onKeyDown={(event: any) => {
                  if (event.key !== 'Enter' || event.shiftKey) return;
                  if (event.isComposing || event.nativeEvent?.isComposing || event.keyCode === 229 || event.nativeEvent?.keyCode === 229) return;
                  event.preventDefault();
                  void sendMessage();
                }}
                placeholder={activeRole ? `给 ${activeRole.name} 发消息…` : '选择 Bot 后，描述你想创作的内容…'}
                aria-label="给 Bot 发消息"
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

              {showBotHint ? (
                <div className="cs-botPrompt">
                  {botError ? <InlineError>{botError}</InlineError> : <span role="status">请先选择 Bot，再开始对话。</span>}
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
                  {extraComposerActions ?? null}
                  {idea.trim() || draftAttachments.length || botError ? (
                    <Button
                      variant="quiet"
                      className="cs-draftSave cs-iconAction"
                      icon="eraser"
                      iconSize={16}
                      onClick={() => { void clearComposer(); }}
                      disabled={composerLocked}
                      aria-label="清空输入"
                      title="清空消息和附件"
                    />
                  ) : null}
                  {secondaryStop ? (
                    <IconButton
                      icon="stop"
                      iconSize={16}
                      label="停止当前轮次"
                      title="停止当前轮次"
                      className="cs-composerStop"
                      disabled={Boolean(stopDisabled)}
                      onClick={onStop}
                    />
                  ) : null}
                  {primaryStop ? (
                    <IconButton
                      icon="stop"
                      iconSize={18}
                      label="停止当前轮次"
                      title="停止当前轮次"
                      className="cs-composerStop cs-composerStop--primary"
                      disabled={Boolean(stopDisabled)}
                      onClick={onStop}
                    />
                  ) : (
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
                  )}
                </div>
              </div>
            </form>
          </section>
        </div>

        {taskDrawerOpen && taskEntry ? (
          <Drawer title="任务与交付" onClose={() => setTaskDrawerOpen(false)}
            footer={taskExtras ? <div className="cs-taskDrawerFoot">{taskExtras}</div> : undefined}
          >
            <ConversationTaskPanel
              tasks={tasks}
              artifacts={artifactIndex}
              onPreviewBrief={setBriefPreviewId}
              onReviewBrief={openBriefReview}
              onPreviewArtifact={(creationId: string, artifactPath: string) => setArtifactPreview({ creationId, path: artifactPath })}
              stageForCreation={resolveStage}
              artifactHref={artifactHref}
              artifactAvailable={artifactAvailable}
            />
          </Drawer>
        ) : null}

        {conversationDrawer ? (
          <Drawer
            title="对话"
            onClose={closeConversationPanel}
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
            <div className="cs-conversationPanelHead">
              <SegmentedControl
                ariaLabel="对话状态"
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
                disabled={baseLocked || Boolean(conversationBusyId)}
              >
                新对话
              </Button>
            </div>
            <div className="cs-conversationHint"><InfoTip label="对话规则说明">一段对话固定一个 Bot；新对话需要重新选择 Bot。每段对话的消息、任务和附件各自保留。</InfoTip></div>
            {listedConversations.length ? (
              <ul className="cs-conversationList" aria-label={conversationFilter === 'archived' ? '已归档的对话' : '进行中的对话'}>
                {listedConversations.map(conversation => {
                  const isCurrent = conversation.id === activeConversationId;
                  const activeWork = conversationActiveWork(conversation);
                  const botName = conversation.botId ? roles.find(role => role.id === conversation.botId)?.name ?? '已删除的 Bot' : '尚未选择 Bot';
                  const busyConversation = Boolean(conversationBusyId);
                  const archiveDisabled = typeof archiveBlocked === 'function'
                    ? Boolean(archiveBlocked(conversation))
                    : activeWork || (isCurrent && Boolean(chat.running));
                  const archiveTitle = archiveDisabled
                    ? activeWork
                      ? '这段对话还有待确认的任务书或进行中的创作，处理后再归档。'
                      : '当前对话仍在回复，请稍后归档。'
                    : '归档后可在「已归档」中恢复。';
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
                              {botName}
                              {' · '}{isCurrent ? '当前对话' : conversation.sessionId ? '已开始' : '尚未发送'}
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
                                  title="删除这段已归档的对话及其任务记录"
                                  onClick={() => setDeleteConversationTarget(conversation)}
                                  disabled={busyConversation}
                                />
                              </>
                            ) : (
                              <IconButton
                                icon="archive"
                                iconSize={14}
                                label={`归档对话：${conversation.title}`}
                                title={archiveTitle}
                                onClick={() => { void archiveConversation(conversation); }}
                                disabled={busyConversation || archiveDisabled}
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
                title={conversationFilter === 'archived' ? '没有已归档的对话' : '还没有对话'}
                description={conversationFilter === 'archived'
                  ? '归档的对话会出现在这里，可恢复或删除。'
                  : '点「新对话」，在输入框选择 Bot 并发起第一条消息。'}
              />
            )}
          </Drawer>
        ) : null}

        {deleteConversationTarget ? (
          <ConfirmDialog
            title="删除这段对话？"
            message={`将删除「${deleteConversationTarget.title}」的雕龙阁对话记录及其任务记录；DSH 原生会话和附件不会被删除。`}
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
            onReview={() => openBriefReview(briefPreviewCreation.id)}
          />
        ) : null}

        {briefReviewCreation?.brief ? (
          <Modal
            title="审阅任务书"
            subtitle={`${briefReviewCreation.roleName} · 确认后会在当前对话开始执行`}
            wide
            onClose={() => setBriefReviewId(null)}
            busy={busy}
          >
            <BriefReview
              creation={briefReviewCreation}
              runAction={runAction}
              busy={busy}
              onClose={() => setBriefReviewId(null)}
            />
          </Modal>
        ) : null}

        {artifactPreviewCreation && artifactPreviewItem ? (
          <ArtifactPreviewModal
            creation={artifactPreviewCreation}
            artifact={artifactPreviewItem}
            onClose={() => setArtifactPreview(null)}
            artifactHref={artifactHref}
            artifactAvailable={artifactAvailable}
            loadArtifactText={loadArtifactText}
          />
        ) : null}

        {pendingQuestion ? <BotQuestionDialog key={pendingQuestion.key} pending={pendingQuestion} botName={activeName} /> : null}
      </div>
    );
  }

  function CreatePage({ snapshot, runAction, onOpenSession, chatAccess, dshClient, busy = false, refreshSnapshot, locationPicker, draftController, uploadAttachment }: any) {
    const conversations = (snapshot.conversations ?? []) as Conversation[];
    const activeConversation = conversations.find(item => item.id === snapshot.activeConversationId && !item.archivedAt) ?? null;
    const chat = useConversation(chatAccess, activeConversation?.sessionId ?? '');
    const pendingQuestion = usePendingQuestion(dshClient, activeConversation?.sessionId ?? '');
    return (
      <CreateWorkspace
        snapshot={snapshot}
        runAction={runAction}
        chat={chat}
        busy={busy}
        refreshSnapshot={refreshSnapshot}
        onOpenSession={onOpenSession}
        pendingQuestion={pendingQuestion}
        locationPicker={locationPicker}
        draftController={draftController}
        uploadAttachment={uploadAttachment}
      />
    );
  }

  return { CreatePage, CreateWorkspace };
}

/** Reusable CreateWorkspace factory for adapters that only need the shared UI. */
export function createCreateWorkspace(React: any, core: any) {
  return createCreatePages(React, core).CreateWorkspace;
}
