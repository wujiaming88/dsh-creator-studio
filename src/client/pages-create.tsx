import type { ChannelPack, CreationAttachment, CreationDraft, CreationRecord, MainApproval, MainJob, RoleProfile } from '../shared/types';
import { MAX_ATTACHMENT_BYTES, MAX_CREATION_ATTACHMENTS, MEMOS_VIEWER_URL } from '../shared/constants';
import { relativeTime } from './format';
import { buildMainComposerMessage, mainChatMessages } from './main-chat';

type RecordFilter = 'current' | 'archived' | 'all';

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

export function createCreatePages(React: any, core: any, main: any) {
  const { useState, useEffect, useRef } = React;
  const {
    Icon, Spinner, Badge, Chip, RoleAvatar, ChannelChip, PageHeading,
    Button, IconButton, Card, Field, TextInput, TextArea, Select, FileInput,
    SegmentedControl, InlineError, SectionHeader, ConfirmDialog, EmptyState, Notice,
  } = core;
  const { MainModelModal, MainApprovalList, MainJobList } = main;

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

  function CreatePage({ snapshot, runAction, onOpenSession, mainChat, busy = false }: any) {
    const roles = snapshot.roles as RoleProfile[];
    const channels = snapshot.channels as ChannelPack[];
    const creations = snapshot.creations as CreationRecord[];
    const savedDraft = (snapshot.creationDraft ?? null) as CreationDraft | null;
    const draftAttachments = (savedDraft?.attachments ?? []) as CreationAttachment[];
    const initialRole = savedDraft?.roleId && roles.some(item => item.id === savedDraft.roleId)
      ? savedDraft.roleId
      : '';
    const [roleId, setRoleId] = useState(initialRole);
    const [channelIds, setChannelIds] = useState((savedDraft?.channelIds ?? []).filter(id => channels.some(channel => channel.id === id)) as string[]);
    const [idea, setIdea] = useState(savedDraft?.idea ?? '');
    const [working, setWorking] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [attachmentError, setAttachmentError] = useState('');
    const [selectedBriefId, setSelectedBriefId] = useState(null as string | null);
    const [recordFilter, setRecordFilter] = useState('current' as RecordFilter);
    const [deleteTarget, setDeleteTarget] = useState(null as CreationRecord | null);
    const [workspaceView, setWorkspaceView] = useState('chat' as 'chat' | 'approvals' | 'tasks' | 'records');
    const [modelOpen, setModelOpen] = useState(false);
    const [decidingId, setDecidingId] = useState('');
    const [decisionNote, setDecisionNote] = useState('');
    const fileInputRef = useRef(null);
    const chatLogRef = useRef(null);
    const workspaceTopRef = useRef(null);
    const mainBot = snapshot.mainBot;
    const chat = useMainConversation(mainChat, mainBot?.sessionId);
    useEffect(() => {
      const element = chatLogRef.current;
      if (element) element.scrollTop = element.scrollHeight;
    }, [chat.messages.length, chat.phase, chat.running]);
    // An empty conversation has nothing to show yet: let the composer be the
    // first-screen anchor instead of reserving a large inert log box for it.
    const chatWelcome = !chat.messages.length
      && (chat.phase === 'idle' || chat.phase === 'ready' || chat.phase === 'unavailable');
    const chatIsEmpty = chatWelcome && !chat.running && !chat.sessionError;
    const showChatLog = chat.messages.length > 0 || chat.hasMore || chat.running
      || Boolean(chat.sessionError)
      || chat.phase === 'loading' || chat.phase === 'error' || chat.phase === 'unavailable';
    const jobs = (snapshot.jobs ?? []) as MainJob[];
    const approvals = (snapshot.approvals ?? []) as MainApproval[];
    const pendingApprovals = approvals.filter(approval => approval.status === 'pending');
    const role = roles.find(item => item.id === roleId) ?? null;
    const selectedChannelIds = channelIds.filter(id => channels.some(channel => channel.id === id));
    const activeCreations = creations.filter(item => !item.archivedAt);
    const pending = activeCreations.filter(item => Boolean(item.brief) && !item.executionSessionId);
    const selectedPending = pending.find(item => item.id === selectedBriefId) ?? pending[0] ?? null;
    const waiting = activeCreations.find(item => !item.brief && !item.executionSessionId) ?? null;
    const pendingTotal = pendingApprovals.length + pending.length;
    const [createView, setCreateView] = useState('chat' as 'review' | 'chat');
    const pendingKey = pending.map(item => item.id).join('|');
    const hadNoPending = useRef(pending.length === 0);
    useEffect(() => {
      if (pending.length && hadNoPending.current) setCreateView('review');
      hadNoPending.current = pending.length === 0;
    }, [pendingKey]);
    useEffect(() => {
      const element = workspaceTopRef.current;
      if (element && typeof (element as any).scrollIntoView === 'function') {
        (element as any).scrollIntoView({ block: 'start' });
      }
    }, [workspaceView]);
    const showingReview = createView === 'review' && Boolean(selectedPending);
    const modelLabel = mainBot?.model
      ? `${mainBot.model.label} · ${mainBot.model.provider}${mainBot.model.reasoningLabel ? ` · ${mainBot.model.reasoningLabel}` : ''}`
      : '跟随 DSH 默认模型';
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

    function toggleChannel(id: string) {
      setChannelIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    }

    function showWorkspace(next: 'chat' | 'approvals' | 'tasks' | 'records') {
      setWorkspaceView(next);
      if (next === 'chat') setCreateView('chat');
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
      const chosenChannels = channels.filter(channel => selectedChannelIds.includes(channel.id));
      const text = buildMainComposerMessage(idea, {
        roleName: role?.name,
        channelNames: chosenChannels.map(channel => channel.name),
      });
      setWorking(true);
      try {
        const response = await runAction('main.chat', {
          text,
          attachmentIds: draftAttachments.map(attachment => attachment.id),
        });
        if (!response) return;
        setIdea('');
        setRoleId('');
        setChannelIds([]);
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
      setChannelIds([]);
      setRoleId('');
      setAttachmentError('');
    }

    async function uploadFiles(selected: File[]) {
      if (!selected.length || composerLocked) return;
      setAttachmentError('');
      setUploading(true);
      let count = draftAttachments.length;
      for (const file of selected) {
        if (count >= MAX_CREATION_ATTACHMENTS) {
          setAttachmentError(`每次创作最多添加 ${MAX_CREATION_ATTACHMENTS} 个附件。`);
          break;
        }
        if (file.size > MAX_ATTACHMENT_BYTES) {
          setAttachmentError(`附件「${file.name}」超过单个 ${sizeLabel(MAX_ATTACHMENT_BYTES)} 上限。`);
          break;
        }
        try {
          const data = await fileToBase64(file);
          const response = await runAction('creation.attachment.add', {
            name: file.name,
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
        setRoleId(draft.roleId && roles.some(item => item.id === draft.roleId) ? draft.roleId : '');
        setChannelIds((draft.channelIds ?? []).filter(id => channels.some(channel => channel.id === id)));
        setWorkspaceView('chat');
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
      setWorkspaceView('chat');
      setCreateView('review');
      setTimeout(() => {
        if (typeof document === 'undefined') return;
        const element = document.getElementById('cs-brief-review');
        if (element && typeof (element as any).scrollIntoView === 'function') {
          (element as any).scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 0);
    }

    const railItems: Array<{
      key: 'chat' | 'approvals' | 'tasks' | 'records';
      label: string;
      icon: string;
      count?: number;
      unit?: string;
    }> = [
      { key: 'chat', label: '对话', icon: 'sparkle' },
      { key: 'approvals', label: '待确认', icon: 'check', count: pendingTotal, unit: '待确认' },
      { key: 'tasks', label: '任务', icon: 'flow', count: jobs.length, unit: '任务' },
      { key: 'records', label: '创作记录', icon: 'folder', count: creations.length, unit: '创作记录' },
    ];

    return (
      <div className="cs-page cs-createPage">
        <span ref={workspaceTopRef} id="cs-create-workspace-top" aria-hidden="true" />
        <PageHeading title="创作" description="和主 Bot 说说想法；任务书确认后再开始创作。" />
        <div className="cs-createWorkspace">
          <div className="cs-createMain">
            {workspaceView === 'chat' ? (
              <>
                {pendingTotal > 0 && !showingReview ? (
                  <Notice
                    tone="info"
                    icon="info"
                    action={<Button size="sm" variant="quiet" onClick={() => showWorkspace('approvals')}>查看待确认</Button>}
                  >
                    有 {pendingTotal} 项等待你确认。
                  </Notice>
                ) : null}

                {showingReview ? (
                  <div className="cs-briefArea">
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
                  <section className="cs-mainChat" aria-label="主 Bot 对话">
                    <header className="cs-mainChatHead">
                      <div className="cs-mainChatIdentity">
                        <span className="cs-mainHeroIcon"><Icon name="sparkle" size={18} /></span>
                        <div>
                          <div className="cs-mainChatTitle">主 Bot</div>
                          <div className="cs-mainChatSub">和主 Bot 一起推进你的创作</div>
                        </div>
                      </div>
                      <div className="cs-mainChatHeadActions">
                        <span className="cs-mainChatModel" title="主 Bot 当前使用的模型">{modelLabel}</span>
                        <Button
                          size="sm"
                          variant="quiet"
                          icon="settings"
                          iconSize={14}
                          onClick={() => setModelOpen(true)}
                          disabled={!mainBot || busy}
                          title={!mainBot ? '发送第一条消息后可设置主 Bot 模型' : '设置主 Bot 模型'}
                        >
                          模型
                        </Button>
                        {mainBot ? (
                          <Button
                            size="sm"
                            variant="quiet"
                            icon="arrowRight"
                            iconSize={14}
                            onClick={() => { void onOpenSession(mainBot.sessionId); }}
                            disabled={busy}
                            title="打开这条主 Bot 会话的 DSH 原生视图"
                          >
                            在 DSH 中打开
                          </Button>
                        ) : null}
                      </div>
                    </header>

                    {showChatLog ? (
                      <div
                        ref={chatLogRef}
                        className={`cs-mainChatLog${chat.messages.length ? '' : ' cs-mainChatLog--status'}`}
                        role="log"
                        aria-live="polite"
                        aria-label="主 Bot 消息"
                      >
                        {chat.phase === 'loading' ? (
                          <div className="cs-mainChatState" role="status"><Spinner size={16} /> 正在读取主 Bot 对话…</div>
                        ) : null}
                        {chat.phase === 'unavailable' ? (
                          <Notice tone="info" icon="info">当前环境暂时无法在页面里读取主 Bot 对话；发送仍会进入同一个主 Bot 会话。</Notice>
                        ) : null}
                        {chat.phase === 'error' ? (
                          <Notice
                            tone="warning"
                            icon="alert"
                            action={<Button size="sm" icon="refresh" onClick={chat.retry}>重新读取</Button>}
                          >
                            {chat.error || '读取主 Bot 对话失败。'}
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
                            <div className="cs-chatRole">{message.role === 'user' ? '你' : '主 Bot'}</div>
                            <div className="cs-chatBubble">
                              <div className="cs-chatText">{message.text}</div>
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
                      </div>
                    ) : null}
                    {chatWelcome ? (
                      <div className="cs-mainChatWelcome">
                        <div className="cs-mainChatWelcomeTitle">说说你想创作什么</div>
                        <p>直接告诉主 Bot 就好；Bot 和平台不用先选，主 Bot 会判断或先问你。</p>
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
                      aria-label="主 Bot 消息输入"
                    >
                      {draftAttachments.length ? (
                        <div className="cs-composerTop">
                          <span className="cs-composerNote">附件会随本段对话交给主 Bot，并在下一份任务书中使用。</span>
                        </div>
                      ) : null}
                      <label className="cs-srOnly" htmlFor="cs-creation-idea">给主 Bot 的消息</label>
                      <TextArea
                        id="cs-creation-idea"
                        className="cs-composerInput"
                        value={idea}
                        disabled={composerLocked}
                        onChange={(event: any) => setIdea(event.target.value)}
                        onKeyDown={(event: any) => {
                          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                            event.preventDefault();
                            void sendMainMessage();
                          }
                        }}
                        placeholder="给主 Bot 发消息，聊聊你想创作什么…"
                        aria-label="给主 Bot 发消息"
                        maxLength={8000}
                        rows={chatIsEmpty ? 5 : 3}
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
                          <label className="cs-composerField">
                            <span className="cs-composerLabel"><Icon name="role" size={13} /> 指定 Bot（可选）</span>
                            <Select
                              className="cs-composerSelect"
                              aria-label="指定 Bot（可选）"
                              value={roleId}
                              onChange={(event: any) => setRoleId(event.target.value)}
                              disabled={composerLocked || !roles.length}
                            >
                              <option value="">由主 Bot 选择</option>
                              {roles.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                            </Select>
                          </label>
                          <div className="cs-composerField">
                            <span className="cs-composerLabel"><Icon name="platform" size={13} /> 指定平台（可选）</span>
                            <div className="cs-channelPicker" role="group" aria-label="指定平台（可选）">
                              {channels.map(channel => {
                                const active = selectedChannelIds.includes(channel.id);
                                return (
                                  <button
                                    type="button"
                                    key={channel.id}
                                    className={`cs-channelPick${active ? ' cs-channelPick--active' : ''}`}
                                    style={{ '--cs-tone': channel.color } as any}
                                    aria-pressed={active}
                                    onClick={() => toggleChannel(channel.id)}
                                    disabled={composerLocked}
                                  >
                                    <span className="cs-channelDot" /> {channel.name}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <Button
                            className="cs-attachBtn"
                            icon="paperclip"
                            iconSize={14}
                            loading={uploading}
                            onClick={() => (fileInputRef.current as any)?.click()}
                            disabled={attachDisabled}
                            aria-label="添加附件"
                            title={draftAttachments.length >= MAX_CREATION_ATTACHMENTS
                              ? `最多已添加 ${MAX_CREATION_ATTACHMENTS} 个附件`
                              : `添加图片或文件（单个不超过 ${sizeLabel(MAX_ATTACHMENT_BYTES)}）`}
                          >
                            附件
                          </Button>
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
                          <Button
                            variant="quiet"
                            className="cs-draftSave"
                            onClick={() => { void clearDraft(); }}
                            disabled={composerLocked || (!idea.trim() && !draftAttachments.length && !roleId && !selectedChannelIds.length)}
                            aria-label="清空输入"
                            title="清空消息、已选条件和附件"
                          >
                            清空
                          </Button>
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
              </>
            ) : null}

            {workspaceView === 'approvals' ? (
              <section className="cs-workspaceView" aria-label="待确认">
                <SectionHeader
                  title="待确认"
                  actions={pendingTotal ? <Badge tone="warning">{pendingTotal} 项</Badge> : null}
                />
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
                  <EmptyState inline icon="check" title="没有等待你确认的卡片" description="任务书保存或请求发布后，会出现在这里。" />
                ) : null}
              </section>
            ) : null}

            {workspaceView === 'tasks' ? (
              <section className="cs-workspaceView" aria-label="任务">
                <SectionHeader title="任务" actions={<span className="cs-mainCount">{jobs.length} 项</span>} />
                {jobs.length ? (
                  <MainJobList jobs={jobs} onOpenSession={onOpenSession} />
                ) : (
                  <EmptyState inline icon="flow" title="还没有任务" description="在主 Bot 对话里说出目标，它会选择合适的领域 Bot 开始任务书。" />
                )}
              </section>
            ) : null}

            {workspaceView === 'records' ? (
          <section className="cs-recent cs-workspaceView" aria-label="创作记录">
            <SectionHeader
              title="创作记录"
              className="cs-recordHead"
              actions={(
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
              )}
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
          </section>
            ) : null}
          </div>

          <aside className="cs-createRail" aria-label="创作侧栏">
            <div className="cs-railHeading">创作工作台</div>

            <nav className="cs-railNav" aria-label="创作工作台">
              {railItems.map(item => {
                const active = workspaceView === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`cs-railNavItem${active ? ' cs-railNavItem--active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    aria-label={item.count ? `${item.label} ${item.count}` : item.label}
                    title={item.count !== undefined ? `${item.count} 项${item.unit ?? item.label}` : item.label}
                    onClick={() => showWorkspace(item.key)}
                  >
                    <span className="cs-railNavIcon"><Icon name={item.icon} size={15} /></span>
                    <span>{item.label}</span>
                    {item.count ? <span className="cs-railNavCount">{item.count}</span> : null}
                  </button>
                );
              })}
            </nav>

            <div className="cs-railMemory">
              <div className="cs-railMemoryTitle">长期记忆</div>
              <p>由 MemOS 官方插件自动管理。</p>
              <a className="cs-linkBtn" href={MEMOS_VIEWER_URL} target="_blank" rel="noopener noreferrer">
                打开 MemOS Viewer
                <Icon name="arrowRight" size={13} />
              </a>
            </div>
          </aside>
        </div>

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
        {modelOpen ? <MainModelModal mainBot={mainBot} onClose={() => setModelOpen(false)} runAction={runAction} /> : null}
      </div>
    );
  }

  return { CreatePage, BriefReview };
}
