import type { ChannelPack, CreationAttachment, CreationDraft, CreationRecord, RoleProfile } from '../shared/types';
import { MAX_ATTACHMENT_BYTES, MAX_CREATION_ATTACHMENTS } from '../shared/constants';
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

export function createCreatePages(React: any, core: any) {
  const { useState, useEffect, useRef } = React;
  const { Icon, Badge, RoleAvatar, ChannelChip, PageHeading, Modal } = core;

  function BriefReview({ creation, channels, modelReady, runAction, onOpenSession, onNavigate }: any) {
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

    const canConfirm = Boolean(title.trim() && content.trim() && modelReady && !executing);

    async function confirm() {
      setExecuting(true);
      const response = await runAction('creation.execute', { creationId: creation.id, title, content });
      const sessionId = response?.result?.sessionId;
      if (typeof sessionId === 'string') {
        await onOpenSession(sessionId);
      }
      setExecuting(false);
    }

    return (
      <section className="cs-briefReview" id="cs-brief-review" aria-label="待确认任务书">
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
                  : <span className="cs-chip cs-chip--sm" key={id}>{creation.channelNames[index] ?? '平台'}</span>;
              })}
            </div>
          </div>
        </div>

        {!modelReady ? (
          <div className="cs-inlineNotice cs-inlineNotice--warn" role="status">
            <Icon name="alert" size={15} />
            <span>选择文本模型后才能开始。</span>
            <button type="button" className="cs-btn cs-btn--sm" onClick={() => onNavigate?.('config')}>去选择</button>
          </div>
        ) : null}

        <label className="cs-field">
          <input
            className="cs-input cs-briefTitleInput"
            value={title}
            onChange={(event: any) => setTitle(event.target.value)}
            aria-label="任务书标题"
            maxLength={120}
            placeholder="这次创作要解决的核心问题"
          />
        </label>

        <label className="cs-field">
          <textarea
            className="cs-textarea cs-briefEditor"
            value={content}
            onChange={(event: any) => setContent(event.target.value)}
            aria-label="任务书正文"
            placeholder="任务书正文"
          />
        </label>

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
            <button
              type="button"
              className="cs-btn"
              onClick={() => { void onOpenSession(creation.briefSessionId); }}
              disabled={executing}
            >
              <Icon name="flow" size={14} /> 让 Agent 修改
            </button>
            <button
              type="button"
              className="cs-btn cs-btn--primary"
              onClick={() => { void confirm(); }}
              disabled={!canConfirm}
            >
              {executing ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="play" size={14} />}
              {executing ? '正在启动…' : '开始创作'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  function CreatePage({ snapshot, runAction, onOpenSession, onNavigate }: any) {
    const roles = snapshot.roles as RoleProfile[];
    const channels = snapshot.channels as ChannelPack[];
    const creations = snapshot.creations as CreationRecord[];
    const savedDraft = (snapshot.creationDraft ?? null) as CreationDraft | null;
    const draftAttachments = (savedDraft?.attachments ?? []) as CreationAttachment[];
    const modelReady = Boolean(snapshot.settings?.textModel);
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
    const fileInputRef = useRef(null);
    const role = roles.find(item => item.id === roleId) ?? roles[0] ?? null;
    const selectedChannelIds = channelIds.filter(id => channels.some(channel => channel.id === id));
    const activeCreations = creations.filter(item => !item.archivedAt);
    const pending = activeCreations.filter(item => Boolean(item.brief) && !item.executionSessionId);
    const selectedPending = pending.find(item => item.id === selectedBriefId) ?? pending[0] ?? null;
    const waiting = activeCreations.find(item => !item.brief && !item.executionSessionId) ?? null;
    const [createView, setCreateView] = useState((pending.length ? 'review' : 'compose') as 'review' | 'compose');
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
    const canStart = Boolean(role && idea.trim() && selectedChannelIds.length && modelReady && !working && !uploading && !savingDraft);
    const canSaveDraft = Boolean(idea.trim() || draftAttachments.length) && !working && !uploading && !savingDraft;
    const attachDisabled = uploading || working || draftAttachments.length >= MAX_CREATION_ATTACHMENTS;

    function toggleChannel(id: string) {
      setChannelIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
    }

    async function start(event?: any) {
      event?.preventDefault?.();
      if (!canStart || !role) return;
      setWorking(true);
      const response = await runAction('creation.start', {
        idea: idea.trim(),
        roleId: role.id,
        channelIds: selectedChannelIds,
        attachmentIds: draftAttachments.map(attachment => attachment.id),
      });
      setWorking(false);
      const sessionId = response?.result?.sessionId;
      if (typeof sessionId === 'string') {
        setIdea('');
        await onOpenSession(sessionId);
      }
    }

    async function saveDraft() {
      setSavingDraft(true);
      await runAction('creation.draft.save', {
        idea: idea.trim(),
        roleId: role?.id ?? null,
        channelIds: selectedChannelIds,
      }, '草稿已保存。');
      setSavingDraft(false);
    }

    async function clearDraft() {
      const response = await runAction('creation.draft.clear');
      if (!response) return;
      setIdea('');
      setChannelIds([]);
      setRoleId(roles[0]?.id ?? '');
      setAttachmentError('');
    }

    async function uploadFiles(selected: File[]) {
      if (!selected.length || uploading || working) return;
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
          if (!response) break;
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
      setAttachmentError('');
      await runAction('creation.attachment.remove', { attachmentId: attachment.id });
    }

    async function reuse(creation: CreationRecord) {
      const response = await runAction('creation.reuse', { creationId: creation.id }, '已载入到创作草稿。');
      if (!response) return;
      const draft = response.snapshot?.creationDraft as CreationDraft | null | undefined;
      if (draft) {
        setIdea(draft.idea ?? '');
        setRoleId(draft.roleId && roles.some(item => item.id === draft.roleId) ? draft.roleId : roles[0]?.id ?? '');
        setChannelIds((draft.channelIds ?? []).filter(id => channels.some(channel => channel.id === id)));
        setCreateView('compose');
        setAttachmentError('');
        if (typeof document !== 'undefined') {
          const element = document.getElementById('cs-creation-idea');
          if (element && typeof (element as any).focus === 'function') (element as any).focus();
        }
      }
    }

    async function complete(creation: CreationRecord) {
      await runAction('creation.complete', { creationId: creation.id }, '已标记完成。');
    }

    async function reopen(creation: CreationRecord) {
      await runAction('creation.reopen', { creationId: creation.id }, '已重新打开。');
    }

    async function archive(creation: CreationRecord) {
      await runAction('creation.archive', { creationId: creation.id }, '已归档。');
    }

    async function restore(creation: CreationRecord) {
      await runAction('creation.restore', { creationId: creation.id }, '已恢复。');
    }

    async function deleteRecord(target: CreationRecord) {
      await runAction('creation.delete', { creationId: target.id }, '创作记录已删除。');
      setDeleteTarget(null);
    }

    function reviewBrief(id: string) {
      setSelectedBriefId(id);
      setCreateView('review');
      if (typeof document !== 'undefined') {
        const element = document.getElementById('cs-brief-review');
        if (element && typeof (element as any).scrollIntoView === 'function') {
          (element as any).scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }

    return (
      <div className="cs-page cs-createPage">
        <PageHeading title="创作" description="写下想法，确认任务书后再开始创作。" />

        {pending.length ? (
          <div className="cs-createModes" role="group" aria-label="创作视图">
            <button
              type="button"
              className={`cs-createMode${showingReview ? ' cs-createMode--active' : ''}`}
              aria-pressed={showingReview}
              onClick={() => setCreateView('review')}
            >
              待确认<span className="cs-createModeCount">{pending.length}</span>
            </button>
            <button
              type="button"
              className={`cs-createMode${!showingReview ? ' cs-createMode--active' : ''}`}
              aria-pressed={!showingReview}
              onClick={() => setCreateView('compose')}
            >
              新创作
            </button>
          </div>
        ) : null}

        {showingReview ? (
          <div className="cs-briefArea">
            {pending.length > 1 ? (
              <div className="cs-briefTabs" role="group" aria-label="待确认任务书列表">
                {pending.map(item => (
                  <button
                    type="button"
                    key={item.id}
                    className={`cs-briefTab${selectedPending?.id === item.id ? ' cs-briefTab--active' : ''}`}
                    aria-pressed={selectedPending?.id === item.id}
                    onClick={() => setSelectedBriefId(item.id)}
                  >
                    {excerpt(item.brief?.title ?? '', 26)}
                  </button>
                ))}
              </div>
            ) : null}
            {selectedPending ? (
              <BriefReview
                key={selectedPending.id}
                creation={selectedPending}
                channels={channels}
                modelReady={modelReady}
                runAction={runAction}
                onOpenSession={onOpenSession}
                onNavigate={onNavigate}
              />
            ) : null}
          </div>
        ) : null}

        {waiting ? (
          <div className="cs-waitingStrip" role="status">
            <span className="cs-waitingIcon"><Icon name="flow" size={16} /></span>
            <div className="cs-waitingText">
              <div className="cs-waitingTitle">「{waiting.roleName}」正在生成任务书</div>
            </div>
            <button type="button" className="cs-btn cs-btn--sm" onClick={() => { void onOpenSession(waiting.briefSessionId); }}>
              查看会话
            </button>
          </div>
        ) : null}

        {!showingReview ? (
        <form className="cs-composer" onSubmit={start}>
          {savedDraft ? (
            <div className="cs-composerTop">
              <Badge tone="neutral">草稿</Badge>
              <button
                type="button"
                className="cs-quietBtn"
                onClick={() => { void clearDraft(); }}
                disabled={working || uploading || savingDraft}
                aria-label="清空创作草稿"
                title="清空当前草稿"
              >
                清空
              </button>
            </div>
          ) : null}
          <label className="cs-srOnly" htmlFor="cs-creation-idea">创作想法、背景、诉求与方向</label>
          <textarea
            id="cs-creation-idea"
            className="cs-composerInput"
            value={idea}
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
                      <button
                        type="button"
                        className="cs-attachmentRemove"
                        onClick={() => { void removeAttachment(attachment); }}
                        disabled={uploading || working}
                        aria-label={`移除附件 ${attachment.name}`}
                        title="移除附件"
                      >
                        <Icon name="close" size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
              {uploading ? <span className="cs-attachmentUploading" role="status"><span className="cs-spinner" style={{ width: 13, height: 13 }} /> 正在添加附件…</span> : null}
              {attachmentError ? <div className="cs-uploadError" role="alert">{attachmentError}</div> : null}
            </div>
          ) : null}

          <div className="cs-composerBar">
            <div className="cs-composerControls">
              <label className="cs-composerField">
                <span className="cs-composerLabel"><Icon name="role" size={13} /> Bot</span>
                <select
                  className="cs-composerSelect"
                  aria-label="选择 Bot"
                  value={role?.id ?? ''}
                  onChange={(event: any) => setRoleId(event.target.value)}
                  disabled={!roles.length}
                >
                  {roles.length ? roles.map(item => <option key={item.id} value={item.id}>{item.name}</option>) : <option value="">还没有 Bot</option>}
                </select>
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
                      >
                        <span className="cs-channelDot" /> {channel.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                className="cs-attachBtn"
                onClick={() => (fileInputRef.current as any)?.click()}
                disabled={attachDisabled}
                aria-label="添加附件"
                title={draftAttachments.length >= MAX_CREATION_ATTACHMENTS
                  ? `最多已添加 ${MAX_CREATION_ATTACHMENTS} 个附件`
                  : `添加图片或文件（单个不超过 ${sizeLabel(MAX_ATTACHMENT_BYTES)}）`}
              >
                {uploading ? <span className="cs-spinner" style={{ width: 13, height: 13 }} /> : <Icon name="paperclip" size={14} />}
                <span>附件</span>
              </button>
              <input
                ref={fileInputRef}
                className="cs-fileInput"
                type="file"
                multiple
                aria-label="上传图片或文件"
                disabled={uploading || working}
                onChange={(event: any) => {
                  const files = Array.from(event.target.files ?? []) as File[];
                  void uploadFiles(files);
                }}
              />
            </div>
            <div className="cs-composerActions">
              <button
                type="button"
                className="cs-btn cs-draftSave"
                onClick={() => { void saveDraft(); }}
                disabled={!canSaveDraft}
                title="保存当前想法、选择与附件为草稿"
              >
                {savingDraft ? <span className="cs-spinner" style={{ width: 13, height: 13 }} /> : null}
                {savingDraft ? '保存中…' : '保存草稿'}
              </button>
              <button type="submit" className="cs-btn cs-btn--primary cs-composerSend" disabled={!canStart}>
                {working ? <span className="cs-spinner" style={{ width: 14, height: 14 }} /> : <Icon name="play" size={15} />}
                <span>{working ? '正在启动…' : '生成任务书'}</span>
                {!working ? <Icon name="arrowRight" size={15} /> : null}
              </button>
            </div>
          </div>
        </form>
        ) : null}

        {!modelReady ? (
          <div className="cs-inlineNotice cs-inlineNotice--warn" role="status">
            <Icon name="alert" size={15} />
            <span>选择文本模型后才能开始。</span>
            <button type="button" className="cs-btn cs-btn--sm" onClick={() => onNavigate?.('config')}>去选择</button>
          </div>
        ) : null}

        {creations.length ? (
          <section className="cs-recent" aria-label="创作记录">
            <div className="cs-sectionHead cs-recordHead">
              <h2 className="cs-sectionTitle">创作记录</h2>
              <div className="cs-recordFilters" role="group" aria-label="筛选创作记录">
                {([
                  ['current', '当前', currentCount],
                  ['archived', '已归档', archivedCount],
                  ['all', '全部', creations.length],
                ] as const).map(([key, label, count]) => (
                  <button
                    type="button"
                    key={key}
                    className={`cs-recordFilter${recordFilter === key ? ' cs-recordFilter--active' : ''}`}
                    aria-pressed={recordFilter === key}
                    onClick={() => setRecordFilter(key)}
                  >
                    {label}<span className="cs-recordCount">{count}</span>
                  </button>
                ))}
              </div>
            </div>
            {visibleCreations.length ? (
              <div className="cs-sessionList">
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
                          <button type="button" className="cs-btn cs-btn--sm cs-btn--primary" onClick={() => reviewBrief(creation.id)}>审阅任务书</button>
                        ) : null}
                        {creation.executionSessionId ? (
                          <button
                            type="button"
                            className={`cs-btn cs-btn--sm${archived ? '' : ' cs-btn--primary'}`}
                            onClick={() => { void onOpenSession(creation.executionSessionId!); }}
                          >
                            打开执行会话
                          </button>
                        ) : null}
                        {!archived && !creation.brief ? (
                          <button type="button" className="cs-btn cs-btn--sm" onClick={() => { void onOpenSession(creation.briefSessionId); }}>
                            查看会话
                          </button>
                        ) : null}
                        {creation.executionSessionId ? (
                          <button type="button" className="cs-btn cs-btn--sm" onClick={() => { void onOpenSession(creation.briefSessionId); }}>
                            任务书会话
                          </button>
                        ) : null}
                        {archived ? (
                          <button
                            type="button"
                            className="cs-btn cs-btn--sm"
                            onClick={() => { void restore(creation); }}
                            aria-label={`恢复：${title}`}
                            title="恢复到当前创作"
                          >
                            恢复
                          </button>
                        ) : creation.executionSessionId && (creation.completedAt ? (
                          <button
                            type="button"
                            className="cs-iconBtn cs-sessionIconBtn"
                            onClick={() => { void reopen(creation); }}
                            aria-label={`重新打开：${title}`}
                            title="重新打开"
                          >
                            <Icon name="refresh" size={14} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="cs-iconBtn cs-sessionIconBtn"
                            onClick={() => { void complete(creation); }}
                            aria-label={`标记完成：${title}`}
                            title="标记完成"
                          >
                            <Icon name="check" size={14} />
                          </button>
                        ))}
                        <button
                          type="button"
                          className="cs-iconBtn cs-sessionIconBtn"
                          onClick={() => { void reuse(creation); }}
                          aria-label={`复用为新创作：${title}`}
                          title="复用为新创作"
                        >
                          <Icon name="copy" size={14} />
                        </button>
                        {archived ? (
                          <button
                            type="button"
                            className="cs-iconBtn cs-sessionIconBtn"
                            onClick={() => setDeleteTarget(creation)}
                            aria-label={`删除记录：${title}`}
                            title="删除记录"
                          >
                            <Icon name="trash" size={14} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="cs-iconBtn cs-sessionIconBtn"
                            onClick={() => { void archive(creation); }}
                            aria-label={`归档：${title}`}
                            title="归档"
                          >
                            <Icon name="archive" size={14} />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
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

        {deleteTarget ? (
          <Modal
            title="删除创作记录"
            onClose={() => setDeleteTarget(null)}
            footer={(
              <>
                <button type="button" className="cs-btn" onClick={() => setDeleteTarget(null)}>取消</button>
                <button type="button" className="cs-btn cs-btn--danger" onClick={() => { void deleteRecord(deleteTarget); }}>删除记录</button>
              </>
            )}
          >
            <p className="cs-confirmText">只删除雕龙阁里的这条记录，DSH 原会话不会被删除。</p>
          </Modal>
        ) : null}
      </div>
    );
  }

  return { CreatePage, BriefReview };
}
