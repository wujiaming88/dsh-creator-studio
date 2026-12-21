import type { ChannelPack, CreationAttachment, CreationDraft, CreationRecord, MainApproval, MainJob, RoleProfile } from '../shared/types';
import { MAX_ATTACHMENT_BYTES, MAX_CREATION_ATTACHMENTS, MEMOS_VIEWER_URL } from '../shared/constants';
import { relativeTime } from './format';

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

  function CreatePage({ snapshot, runAction, onOpenSession, busy = false }: any) {
    const roles = snapshot.roles as RoleProfile[];
    const channels = snapshot.channels as ChannelPack[];
    const creations = snapshot.creations as CreationRecord[];
    const savedDraft = (snapshot.creationDraft ?? null) as CreationDraft | null;
    const draftAttachments = (savedDraft?.attachments ?? []) as CreationAttachment[];
    const initialRole = savedDraft?.roleId && roles.some(item => item.id === savedDraft.roleId)
      ? savedDraft.roleId
      : roles[0]?.id ?? '';
    const [roleId, setRoleId] = useState(initialRole);
    const [channelIds, setChannelIds] = useState((savedDraft?.channelIds ?? []).filter(id => channels.some(channel => channel.id === id)) as string[]);
    const [idea, setIdea] = useState(savedDraft?.idea ?? '');
    const [working, setWorking] = useState(false);
    const [savingDraft, setSavingDraft] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [attachmentError, setAttachmentError] = useState('');
    const [selectedBriefId, setSelectedBriefId] = useState(null as string | null);
    const [recordFilter, setRecordFilter] = useState('current' as RecordFilter);
    const [deleteTarget, setDeleteTarget] = useState(null as CreationRecord | null);
    const [workspaceView, setWorkspaceView] = useState('compose' as 'compose' | 'approvals' | 'tasks' | 'records');
    const [starting, setStarting] = useState(false);
    const [modelOpen, setModelOpen] = useState(false);
    const [decidingId, setDecidingId] = useState('');
    const [decisionNote, setDecisionNote] = useState('');
    const fileInputRef = useRef(null);
    const workspaceTopRef = useRef(null);
    const mainBot = snapshot.mainBot;
    const jobs = (snapshot.jobs ?? []) as MainJob[];
    const approvals = (snapshot.approvals ?? []) as MainApproval[];
    const pendingApprovals = approvals.filter(approval => approval.status === 'pending');
    const role = roles.find(item => item.id === roleId) ?? roles[0] ?? null;
    const selectedChannelIds = channelIds.filter(id => channels.some(channel => channel.id === id));
    const activeCreations = creations.filter(item => !item.archivedAt);
    const pending = activeCreations.filter(item => Boolean(item.brief) && !item.executionSessionId);
    const selectedPending = pending.find(item => item.id === selectedBriefId) ?? pending[0] ?? null;
    const waiting = activeCreations.find(item => !item.brief && !item.executionSessionId) ?? null;
    const pendingTotal = pendingApprovals.length + pending.length;
    const activeJobs = jobs.filter(job => job.status === 'running' || job.status === 'waiting' || job.status === 'awaiting_confirmation').length;
    const [createView, setCreateView] = useState('compose' as 'review' | 'compose');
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
    const composerLocked = busy || working || uploading || savingDraft;
    const canStart = Boolean(role && idea.trim() && selectedChannelIds.length && !composerLocked);
    const canSaveDraft = Boolean(idea.trim() || draftAttachments.length) && !composerLocked;
    const attachDisabled = composerLocked || draftAttachments.length >= MAX_CREATION_ATTACHMENTS;

    function toggleChannel(id: string) {
      setChannelIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    }

    function showWorkspace(next: 'compose' | 'approvals' | 'tasks' | 'records') {
      setWorkspaceView(next);
      if (next === 'compose') setCreateView('compose');
    }

    async function startMain() {
      if (starting || busy) return;
      setStarting(true);
      try {
        const response = await runAction('main.start');
        const sessionId = response?.result?.sessionId ?? response?.snapshot?.mainBot?.sessionId;
        if (typeof sessionId === 'string') await onOpenSession(sessionId);
      } finally {
        setStarting(false);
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

    async function start(event?: any) {
      event?.preventDefault?.();
      if (!canStart || !role) return;
      setWorking(true);
      try {
        const response = await runAction('creation.start', {
          idea: idea.trim(),
          roleId: role.id,
          channelIds: selectedChannelIds,
          attachmentIds: draftAttachments.map(attachment => attachment.id),
        });
        const sessionId = response?.result?.sessionId;
        if (typeof sessionId === 'string') {
          setIdea('');
          await onOpenSession(sessionId);
        }
      } finally {
        setWorking(false);
      }
    }

    async function saveDraft() {
      if (!canSaveDraft) return;
      setSavingDraft(true);
      try {
        await runAction('creation.draft.save', {
          idea: idea.trim(),
          roleId: role?.id ?? null,
          channelIds: selectedChannelIds,
        }, '草稿已保存。');
      } finally {
        setSavingDraft(false);
      }
    }

    async function clearDraft() {
      if (composerLocked) return;
      const response = await runAction('creation.draft.clear');
      if (!response) return;
      setIdea('');
      setChannelIds([]);
      setRoleId(roles[0]?.id ?? '');
      setAttachmentError('');
    }

    async function uploadFiles(selected: File[]) {
      if (!selected.length || composerLocked) return;
      setAttachmentError('');
      setUploading(true);
      let count = draftAttachments.length;
      let uploaded = 0;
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
          uploaded += 1;
          count += 1;
        } catch (error) {
          setAttachmentError(error instanceof Error ? error.message : '读取附件失败，请重试。');
          break;
        }
      }
      if (uploaded > 0) {
        await runAction('creation.draft.save', {
          idea: idea.trim(),
          roleId: role?.id ?? null,
          channelIds: selectedChannelIds,
        });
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
      const response = await runAction('creation.reuse', { creationId: creation.id }, '已载入到创作草稿。');
      if (!response) return;
      const draft = response.snapshot?.creationDraft as CreationDraft | null | undefined;
      if (draft) {
        setIdea(draft.idea ?? '');
        setRoleId(draft.roleId && roles.some(item => item.id === draft.roleId) ? draft.roleId : roles[0]?.id ?? '');
        setChannelIds((draft.channelIds ?? []).filter(id => channels.some(channel => channel.id === id)));
        setWorkspaceView('compose');
        setCreateView('compose');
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
      setWorkspaceView('compose');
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
      key: 'compose' | 'approvals' | 'tasks' | 'records';
      label: string;
      icon: string;
      count?: number;
      unit?: string;
    }> = [
      { key: 'compose', label: '新创作', icon: 'plus' },
      { key: 'approvals', label: '待确认', icon: 'check', count: pendingTotal, unit: '待确认' },
      { key: 'tasks', label: '任务', icon: 'flow', count: jobs.length, unit: '任务' },
      { key: 'records', label: '创作记录', icon: 'folder', count: creations.length, unit: '创作记录' },
    ];
    const heroActions = (
      <>
        <Button icon="settings" onClick={() => setModelOpen(true)} disabled={!mainBot || busy} title={!mainBot ? '先开始主 Bot 对话' : '设置主 Bot 模型'}>模型</Button>
        <Button variant="primary" icon="sparkle" loading={starting} loadingLabel="正在进入…" onClick={() => { void startMain(); }} disabled={busy}>
          {mainBot ? '继续对话' : '开始对话'}
        </Button>
      </>
    );

    return (
      <div className="cs-page cs-createPage">
        <span ref={workspaceTopRef} id="cs-create-workspace-top" aria-hidden="true" />
        <PageHeading title="创作" description="写下想法并确认任务书；需要时让主 Bot 帮你调度。" />
        <div className="cs-createWorkspace">
          <div className="cs-createMain">
            {workspaceView === 'compose' ? (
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
                      <Button variant="quiet" size="sm" icon="arrowLeft" iconSize={14} onClick={() => setCreateView('compose')}>
                        返回新创作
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

                {!showingReview ? (
        <form className="cs-composer" onSubmit={start}>
          {savedDraft ? (
            <div className="cs-composerTop">
              <Badge tone="neutral">草稿</Badge>
              <Button
                variant="quiet"
                size="sm"
                className="cs-quietBtn"
                onClick={() => { void clearDraft(); }}
                disabled={composerLocked}
                aria-label="清空创作草稿"
                title="清空当前草稿"
              >
                清空
              </Button>
            </div>
          ) : null}
          <label className="cs-srOnly" htmlFor="cs-creation-idea">创作想法、背景、诉求与方向</label>
          <TextArea
            id="cs-creation-idea"
            className="cs-composerInput"
            value={idea}
            disabled={composerLocked}
            onChange={(event: any) => setIdea(event.target.value)}
            onKeyDown={(event: any) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                void start();
              }
            }}
            placeholder="写下你的想法、背景、诉求和方向…"
            aria-label="创作想法"
            maxLength={8000}
            rows={6}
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
                <span className="cs-composerLabel"><Icon name="role" size={13} /> Bot</span>
                <Select
                  className="cs-composerSelect"
                  aria-label="选择 Bot"
                  value={role?.id ?? ''}
                  onChange={(event: any) => setRoleId(event.target.value)}
                  disabled={composerLocked || !roles.length}
                >
                  {roles.length ? roles.map(item => <option key={item.id} value={item.id}>{item.name}</option>) : <option value="">还没有 Bot</option>}
                </Select>
              </label>
              <div className="cs-composerField">
                <span className="cs-composerLabel"><Icon name="platform" size={13} /> 平台</span>
                <div className="cs-channelPicker" role="group" aria-label="选择交付平台">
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
                onClick={() => { void saveDraft(); }}
                loading={savingDraft}
                loadingLabel="保存中…"
                disabled={!canSaveDraft}
                title="保存当前想法、选择与附件为草稿"
              >
                保存草稿
              </Button>
              <Button
                type="submit"
                variant="primary"
                icon="play"
                iconAfter="arrowRight"
                className="cs-composerSend"
                loading={working}
                loadingLabel="正在启动…"
                disabled={!canStart}
              >
                生成任务书
              </Button>
            </div>
          </div>
        </form>
                ) : null}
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
                          label={`复用为新创作：${title}`}
                          title="复用为新创作"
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
            <div className="cs-railMain">
              <div className="cs-railMainHead">
                <div className="cs-mainHeroIcon"><Icon name="sparkle" size={18} /></div>
                <div>
                  <div className="cs-railMainTitle">主 Bot 总控</div>
                  <div className="cs-railMainDesc">
                    {mainBot ? '继续对话，推进内容任务与确认。' : '还没有会话；开始对话，让主 Bot 帮你调度。'}
                  </div>
                </div>
              </div>
              <div className="cs-railMeta">
                <span>{modelLabel}</span>
                <span>{pendingApprovals.length} 项待确认 · {activeJobs} 项进行中</span>
              </div>
              <div className="cs-mainButtons cs-railActions">{heroActions}</div>
            </div>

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
