import type { MainApproval, MainJob, StudioData } from '../shared/types';
import { MEMOS_VIEWER_URL } from '../shared/constants';
import { isSkillDraftChanged } from './core';

const JOB_STATUS: Record<string, string> = {
  running: '进行中',
  waiting: '等待回复',
  awaiting_confirmation: '待确认',
  completed: '已完成',
  failed: '失败',
  interrupted: '已中断',
};

const JOB_KIND: Record<string, string> = {
  brief: '任务书',
  execution: '执行',
  skill_authoring: '新建 Skill',
  skill_iteration: '迭代 Skill',
  skill_compare: 'A/B 对比',
};

function formatTime(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function createMainPages(React: any, core: any) {
  const { useState, useEffect } = React;
  const {
    Icon, Button, Badge, Card, PageHeading, SectionHeader, EmptyState, Notice,
    Field, TextInput, TextArea, Select, Switch, Modal, ConfirmDialog, InlineError, InlineLoading,
  } = core;

  function statusTone(status: string): string {
    if (status === 'completed') return 'success';
    if (status === 'failed' || status === 'interrupted') return 'danger';
    if (status === 'awaiting_confirmation' || status === 'waiting') return 'warning';
    return 'neutral';
  }

  function MainModelModal({ mainBot, onClose, runAction }: any) {
    const initial = mainBot?.model ?? null;
    const [provider, setProvider] = useState(initial?.provider ?? '');
    const [model, setModel] = useState(initial?.model ?? '');
    const [reasoningEffort, setReasoningEffort] = useState(initial?.reasoningEffort ?? '');
    const [reasoningLabel, setReasoningLabel] = useState(initial?.reasoningLabel ?? '');
    const [catalog, setCatalog] = useState(null as any);
    const [loading, setLoading] = useState(true);
    const [working, setWorking] = useState(false);

    useEffect(() => {
      let alive = true;
      (async () => {
        try {
          const response = await runAction('model.catalog');
          if (!alive) return;
          const raw = response?.result;
          setCatalog(raw && typeof raw.available === 'boolean' && Array.isArray(raw.providers)
            ? raw
            : { available: false, providers: [], default: null, failures: [] });
        } catch {
          if (alive) setCatalog({ available: false, providers: [], default: null, failures: [] });
        } finally {
          if (alive) setLoading(false);
        }
      })();
      return () => { alive = false; };
    }, []);

    const groups = catalog?.providers ?? [];
    const activeGroup = provider ? groups.find((item: any) => item.id === provider) : undefined;
    const models = !provider ? [] : (activeGroup?.models?.length
      ? activeGroup.models
      : (initial?.provider === provider ? [{ id: initial.model, name: initial.label }] : []));
    const modelOptions = [...models];
    if (provider && model && !modelOptions.some((item: any) => item.id === model)) {
      modelOptions.push({ id: model, name: initial?.provider === provider && initial?.model === model ? initial.label : model });
    }
    const activeModel = models.find((item: any) => item.id === model);
    const efforts = activeModel?.reasoning?.efforts ?? [];
    const selectedModelName = activeModel?.name ?? (initial?.provider === provider && initial?.model === model ? initial.label : model);
    const selectedEffortName = efforts.find((item: any) => item.id === reasoningEffort)?.name
      ?? (initial?.reasoningEffort === reasoningEffort ? reasoningLabel : reasoningEffort) ?? reasoningEffort;

    function changeProvider(next: string) {
      setProvider(next);
      setReasoningEffort('');
      setReasoningLabel('');
      if (!next) {
        setModel('');
        return;
      }
      const group = groups.find((item: any) => item.id === next);
      const preferred = group?.models?.find((item: any) => next === catalog?.default?.provider && item.id === catalog?.default?.model)
        ?? group?.models?.[0];
      if (preferred) setModel(preferred.id);
      else if (initial?.provider === next) setModel(initial.model);
      else setModel('');
    }

    async function save() {
      if (working || (provider && !model)) return;
      setWorking(true);
      const payload = provider && model ? {
        provider,
        model,
        label: selectedModelName || model,
        ...(reasoningEffort ? { reasoningEffort, reasoningLabel: selectedEffortName || reasoningEffort } : {}),
      } : null;
      try {
        const response = await runAction('main.model.save', { model: payload }, '主 Bot 模型配置已保存，下次主 Bot 轮次生效。');
        if (response) onClose();
      } finally {
        setWorking(false);
      }
    }

    return (
      <Modal
        title="主 Bot 模型"
        subtitle="只影响主 Bot；领域 Bot 与 Skill 工作会话仍使用各自配置。"
        onClose={onClose}
        busy={working}
        onSubmit={save}
        footer={(
          <>
            <Button onClick={onClose} disabled={working}>取消</Button>
            <Button type="submit" variant="primary" icon="check" loading={working} loadingLabel="正在保存…" disabled={working || (Boolean(provider) && !model)}>
              保存模型
            </Button>
          </>
        )}
      >
        <div className="cs-mainForm">
          <Field label="模型服务">
            <Select value={provider} onChange={(event: any) => changeProvider(event.target.value)} aria-label="主 Bot 模型服务" disabled={working}>
              <option value="">跟随 DSH 默认模型</option>
              {groups.map((group: any) => <option key={group.id} value={group.id}>{group.name ?? group.id}</option>)}
              {provider && !groups.some((group: any) => group.id === provider)
                ? <option value={provider}>{provider}（当前配置）</option>
                : null}
            </Select>
          </Field>
          {provider ? (
            <Field label="模型">
              <Select value={model} disabled={working} onChange={(event: any) => { setModel(event.target.value); setReasoningEffort(''); setReasoningLabel(''); }} aria-label="主 Bot 模型">
                {!modelOptions.length ? <option value="">没有可选模型</option> : null}
                {modelOptions.map((item: any) => <option key={item.id} value={item.id}>{item.name ?? item.id}</option>)}
              </Select>
            </Field>
          ) : null}
          {provider && efforts.length ? (
            <Field label="推理等级">
              <Select
                value={reasoningEffort}
                disabled={working}
                onChange={(event: any) => {
                  const value = event.target.value;
                  setReasoningEffort(value);
                  setReasoningLabel(efforts.find((item: any) => item.id === value)?.name ?? value);
                }}
                aria-label="主 Bot 推理等级"
              >
                <option value="">模型默认推理等级</option>
                {efforts.map((item: any) => <option key={item.id} value={item.id}>{item.name ?? item.id}</option>)}
              </Select>
            </Field>
          ) : null}
          {loading ? <InlineLoading label="读取模型目录…" /> : null}
          {!loading && catalog && (!catalog.available || !groups.length) ? (
            <Notice tone="warn">
              {catalog.available ? 'DSH 当前没有可用模型。' : '无法读取 DSH 模型目录。'}
              {catalog.failures?.[0] ? ` ${catalog.failures[0].name}：${catalog.failures[0].message}` : ''}
              可以保存为跟随 DSH 默认模型。
            </Notice>
          ) : null}
          <p className="cs-mainHint">
            {provider ? '保存后从主 Bot 的下一次轮次生效；已有对话保留。' : '主 Bot 跟随 DSH 当前默认模型与默认推理等级。'}
          </p>
        </div>
      </Modal>
    );
  }

  function MainApprovalList({ approvals, decidingId, busy, onDecide }: {
    approvals: MainApproval[];
    decidingId: string;
    busy: boolean;
    onDecide: (approval: MainApproval, approved: boolean) => void;
  }) {
    return (
      <div className="cs-mainCards">
        {approvals.map(approval => {
          const deciding = decidingId === approval.id;
          return (
            <Card key={approval.id} className="cs-mainApproval">
              <div className="cs-mainApprovalHead">
                <div>
                  <div className="cs-mainItemTitle">{approval.title}</div>
                  <div className="cs-mainItemSub">{approval.detail} · {formatTime(approval.createdAt)}</div>
                </div>
                <Badge tone="warning">{approval.kind === 'execute' ? '开始创作' : '发布 Skill'}</Badge>
              </div>
              <div className="cs-mainButtons">
                <Button
                  size="sm"
                  onClick={() => onDecide(approval, false)}
                  disabled={Boolean(decidingId) || busy}
                  loading={deciding}
                  loadingLabel="处理中…"
                >
                  拒绝
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  icon="check"
                  onClick={() => onDecide(approval, true)}
                  disabled={Boolean(decidingId) || busy}
                  loading={deciding}
                  loadingLabel="处理中…"
                  aria-label={`确认 ${approval.title}`}
                >
                  {approval.kind === 'execute' ? '确认执行' : '确认发布'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    );
  }

  function MainJobList({ jobs, onOpenSession }: {
    jobs: MainJob[];
    onOpenSession: (sessionId: string) => Promise<boolean>;
  }) {
    return (
      <div className="cs-mainCards">
        {jobs.map(job => (
          <Card key={job.id} className="cs-mainJob">
            <div className="cs-mainJobHead">
              <div className="cs-mainJobHeading">
                <div className="cs-mainItemTitle">{job.title}</div>
                <div className="cs-mainItemSub">
                  {JOB_KIND[job.kind] ?? job.kind}
                  {job.roleName ? ` · ${job.roleName}` : ''}
                  {job.skillName ? ` · ${job.skillName}` : ''}
                  {` · ${formatTime(job.updatedAt)}`}
                </div>
              </div>
              <Badge tone={statusTone(job.status)}>{JOB_STATUS[job.status] ?? job.status}</Badge>
            </div>
            {job.error ? <div className="cs-mainJobError">{job.error}</div> : null}
            {job.summary && !job.error ? <p className="cs-mainJobSummary">{job.summary}</p> : null}
            {job.compare ? (
              <details className="cs-mainCompare">
                <summary>查看 A/B 对比结果</summary>
                <pre>{JSON.stringify(job.compare, null, 2)}</pre>
              </details>
            ) : null}
            {job.workerSessionId ? (
              <div className="cs-mainButtons">
                <Button
                  size="sm"
                  variant="quiet"
                  icon="arrowRight"
                  onClick={() => { void onOpenSession(job.workerSessionId as string); }}
                  aria-label={`打开「${job.title}」的工作会话`}
                >
                  打开工作会话
                </Button>
              </div>
            ) : null}
          </Card>
        ))}
      </div>
    );
  }

  function MainPage({ snapshot, runAction, onOpenSession, busy = false }: { snapshot: StudioData; runAction: any; onOpenSession: (sessionId: string) => Promise<boolean>; busy?: boolean }) {
    const mainBot = snapshot.mainConversations.find(item => item.id === snapshot.activeMainConversationId) ?? null;
    const jobs: MainJob[] = snapshot.jobs ?? [];
    const approvals: MainApproval[] = snapshot.approvals ?? [];
    const pendingApprovals = approvals.filter(approval => approval.status === 'pending');

    const [starting, setStarting] = useState(false);
    const [modelOpen, setModelOpen] = useState(false);
    const [decidingId, setDecidingId] = useState('');
    const [decisionNote, setDecisionNote] = useState('');
    async function startMain() {
      if (starting || busy) return;
      setStarting(true);
      try {
        const response = await runAction('main.start');
        const sessionId = response?.result?.sessionId
          ?? response?.snapshot?.mainConversations?.find((item: any) => item.id === response?.snapshot?.activeMainConversationId)?.sessionId;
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

    const modelLabel = mainBot?.model
      ? `${mainBot.model.label} · ${mainBot.model.provider}${mainBot.model.reasoningLabel ? ` · ${mainBot.model.reasoningLabel}` : ''}`
      : '跟随 DSH 默认模型';

    return (
      <div className="cs-page cs-mainPage">
        <PageHeading
          title="主 Bot"
          description="总控任务、确认下一步；长期记忆由 MemOS 自动管理。"
          actions={(
            <>
              <Button icon="settings" onClick={() => setModelOpen(true)} disabled={!mainBot || busy} title={!mainBot ? '先开始主 Bot 对话' : '设置主 Bot 模型'}>模型</Button>
              <Button variant="primary" icon="sparkle" loading={starting} loadingLabel="正在进入…" onClick={() => { void startMain(); }} disabled={busy}>
                {mainBot ? '继续对话' : '开始对话'}
              </Button>
            </>
          )}
        />

        <div className="cs-stack">
          <Card className="cs-mainHero">
            <div className="cs-mainHeroMain">
              <div className="cs-mainHeroIcon"><Icon name="sparkle" size={20} /></div>
              <div>
                <div className="cs-mainHeroTitle">主 Bot 是你的总控助手</div>
                <p className="cs-mainHint">
                  {mainBot ? '在原生 DSH 会话里对话。派工与确认由雕龙阁主页面和 Host 管理；长期记忆由 MemOS 官方插件自动召回与沉淀。' : '还没有主 Bot 会话。点击「开始对话」，进入一条持久的 DSH 原生会话。'}
                </p>
              </div>
            </div>
            <div className="cs-mainHeroMeta">
              <span>{modelLabel}</span>
              <span>{pendingApprovals.length} 项待确认</span>
              <span>{jobs.filter(job => job.status === 'running' || job.status === 'waiting' || job.status === 'awaiting_confirmation').length} 项进行中</span>
            </div>
          </Card>

          {decisionNote ? <Notice tone="info">{decisionNote}</Notice> : null}

          <section aria-label="待确认">
            <SectionHeader
              title="待确认"
              actions={pendingApprovals.length ? <Badge tone="warning">{pendingApprovals.length} 项</Badge> : null}
            />
            {pendingApprovals.length ? (
              <MainApprovalList
                approvals={pendingApprovals}
                decidingId={decidingId}
                busy={busy}
                onDecide={(approval, approved) => { void decide(approval, approved); }}
              />
            ) : (
              <EmptyState inline icon="check" title="没有等待你确认的卡片" description="任务书保存或请求发布后，会出现在这里。" />
            )}
          </section>

          <section aria-label="任务">
            <SectionHeader
              title="任务"
              actions={<span className="cs-mainCount">{jobs.length} 项</span>}
            />
            {jobs.length ? (
              <MainJobList jobs={jobs} onOpenSession={onOpenSession} />
            ) : (
              <EmptyState inline icon="flow" title="还没有任务" description="在主 Bot 对话里说出目标，它会选择合适的领域 Bot 开始任务书。" />
            )}
          </section>

          <section aria-label="长期记忆">
            <SectionHeader
              title="长期记忆"
              actions={(
                <a className="cs-linkBtn" href={MEMOS_VIEWER_URL} target="_blank" rel="noopener noreferrer">
                  打开 MemOS Viewer
                  <Icon name="arrowRight" size={13} />
                </a>
              )}
            />
            <Card className="cs-mainMemoryInfo">
              <div className="cs-mainMemoryInfoHead">
                <div className="cs-mainHeroIcon"><Icon name="book" size={18} /></div>
                <div>
                  <div className="cs-mainItemTitle">由 MemOS 官方插件自动管理</div>
                  <p className="cs-mainHint">
                    安装并启用 MemOS 后，DSH 会在相关对话前自动召回长期记忆，并在后台沉淀真实会话。
                    这里不再提供候选审核、置顶、暂停或编辑；需要查看或管理时，请打开本机的 MemOS Viewer。
                  </p>
                </div>
              </div>
              <div className="cs-mainMemoryInfoFoot">
                <span>Viewer：{MEMOS_VIEWER_URL}</span>
                <span>如果无法打开，请确认 DSH 中已启用 MemOS 插件并重启 DSH。</span>
              </div>
            </Card>
          </section>
        </div>

        {modelOpen ? <MainModelModal mainBot={mainBot} onClose={() => setModelOpen(false)} runAction={runAction} /> : null}
      </div>
    );
  }

  return { MainPage, MainModelModal, MainApprovalList, MainJobList };
}
