import type { MainApproval, MainJob, MemoryEntry, RoleProfile, Skill, StudioData } from '../shared/types';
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

const KIND_LABEL: Record<string, string> = { preference: '偏好', decision: '决策', fact: '事实' };
const SCOPE_LABEL: Record<string, string> = { global: '全局', bot: 'Bot', skill: 'Skill', project: '项目' };
const FORMED_BY_LABEL: Record<string, string> = { user: '用户添加', main_bot: '主 Bot', host_decision: '已确认决策', import: '导入' };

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
        const response = await runAction('model.catalog');
        if (!alive) return;
        const raw = response?.result;
        setCatalog(raw && typeof raw.available === 'boolean' && Array.isArray(raw.providers)
          ? raw
          : { available: false, providers: [], default: null, failures: [] });
        setLoading(false);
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
      const response = await runAction('main.model.save', { model: payload }, '主 Bot 模型配置已保存，下次主 Bot 轮次生效。');
      setWorking(false);
      if (response) onClose();
    }

    return (
      <Modal
        title="主 Bot 模型"
        subtitle="只影响主 Bot；领域 Bot 与 Skill 工作会话仍使用各自配置。"
        onClose={onClose}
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
            <Select value={provider} onChange={(event: any) => changeProvider(event.target.value)} aria-label="主 Bot 模型服务">
              <option value="">跟随 DSH 默认模型</option>
              {groups.map((group: any) => <option key={group.id} value={group.id}>{group.name ?? group.id}</option>)}
            </Select>
          </Field>
          {provider ? (
            <Field label="模型">
              <Select value={model} onChange={(event: any) => { setModel(event.target.value); setReasoningEffort(''); setReasoningLabel(''); }} aria-label="主 Bot 模型">
                {!modelOptions.length ? <option value="">没有可选模型</option> : null}
                {modelOptions.map((item: any) => <option key={item.id} value={item.id}>{item.name ?? item.id}</option>)}
              </Select>
            </Field>
          ) : null}
          {provider && efforts.length ? (
            <Field label="推理等级">
              <Select
                value={reasoningEffort}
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

  function MemoryEditorModal({ entry, roles, skills, onClose, runAction }: any) {
    const isNew = entry === null;
    const [kind, setKind] = useState(entry?.kind ?? 'preference');
    const [scope, setScope] = useState(entry?.scope ?? 'global');
    const [scopeId, setScopeId] = useState(entry?.scopeId ?? '');
    const [text, setText] = useState(entry?.text ?? '');
    const [pinned, setPinned] = useState(Boolean(entry?.pinned));
    const [enabled, setEnabled] = useState(entry?.enabled !== false);
    const [working, setWorking] = useState(false);

    function changeScope(next: string) {
      setScope(next);
      setScopeId(next === 'bot' ? (roles[0]?.id ?? '') : next === 'skill' ? (skills[0]?.id ?? '') : '');
    }

    async function save() {
      if (working || !text.trim() || (scope !== 'global' && !scopeId.trim())) return;
      setWorking(true);
      const payload: Record<string, unknown> = {
        kind,
        scope,
        ...(scope !== 'global' ? { scopeId: scopeId.trim() } : {}),
        text: text.trim(),
        pinned,
        enabled,
      };
      const response = isNew
        ? await runAction('memory.save', payload, '记忆已保存。')
        : await runAction('memory.update', { ...payload, memoryId: entry.id }, '记忆已更新。');
      setWorking(false);
      if (response) onClose();
    }

    const roleOptions = [...roles];
    const skillOptions = [...skills];

    return (
      <Modal
        title={isNew ? '添加记忆' : '编辑记忆'}
        subtitle={isNew ? '只保存用户确认的事实、偏好或决策；候选仍需确认后才会被主 Bot 使用。' : '修改文字、类型或作用域会生成一条新记忆，旧记录保留为历史。'}
        onClose={onClose}
        onSubmit={save}
        footer={(
          <>
            <Button onClick={onClose} disabled={working}>取消</Button>
            <Button type="submit" variant="primary" icon="check" loading={working} loadingLabel="正在保存…" disabled={working || !text.trim() || (scope !== 'global' && !scopeId.trim())}>
              保存记忆
            </Button>
          </>
        )}
      >
        <div className="cs-mainForm">
          <div className="cs-mainFormRow">
            <Field label="类型">
              <Select value={kind} onChange={(event: any) => setKind(event.target.value)} aria-label="记忆类型">
                <option value="preference">偏好</option>
                <option value="decision">决策</option>
                <option value="fact">事实</option>
              </Select>
            </Field>
            <Field label="作用域">
              <Select value={scope} onChange={(event: any) => changeScope(event.target.value)} aria-label="记忆作用域">
                <option value="global">全局</option>
                <option value="bot">某个 Bot</option>
                <option value="skill">某个 Skill</option>
                <option value="project">某个项目</option>
              </Select>
            </Field>
          </div>
          {scope === 'bot' ? (
            <Field label="Bot">
              <Select value={scopeId} onChange={(event: any) => setScopeId(event.target.value)} aria-label="记忆所属 Bot">
                {!roleOptions.some((role: RoleProfile) => role.id === scopeId) ? <option value={scopeId || ''}>{scopeId ? '已删除的 Bot' : '请选择 Bot'}</option> : null}
                {roleOptions.map((role: RoleProfile) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </Select>
            </Field>
          ) : null}
          {scope === 'skill' ? (
            <Field label="Skill">
              <Select value={scopeId} onChange={(event: any) => setScopeId(event.target.value)} aria-label="记忆所属 Skill">
                {!skillOptions.some((skill: Skill) => skill.id === scopeId) ? <option value={scopeId || ''}>{scopeId ? '已删除的 Skill' : '请选择 Skill'}</option> : null}
                {skillOptions.map((skill: Skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
              </Select>
            </Field>
          ) : null}
          {scope === 'project' ? (
            <Field label="项目名">
              <TextInput value={scopeId} onChange={(event: any) => setScopeId(event.target.value)} placeholder="例如：公众号专栏" aria-label="记忆所属项目" maxLength={120} />
            </Field>
          ) : null}
          <Field label="内容" hint="简洁、自包含的一条事实或偏好；不要保存临时任务进度或密钥。">
            <TextArea value={text} onChange={(event: any) => setText(event.target.value)} rows={4} maxLength={2000} aria-label="记忆内容" />
          </Field>
          <div className="cs-mainSwitches">
            <Switch checked={pinned} onChange={setPinned} label="置顶" />
            <Switch checked={enabled} onChange={setEnabled} label="启用（参与召回）" />
          </div>
          <p className="cs-mainHint">候选记忆只能在「待确认候选」中确认或忽略；这里保存的是用户确认的记忆。</p>
        </div>
      </Modal>
    );
  }

  function MemoryIoModal({ mode, memories, onClose, runAction }: any) {
    const [text, setText] = useState(mode === 'export'
      ? JSON.stringify({ version: 1, entries: memories }, null, 2)
      : '');
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [working, setWorking] = useState(false);

    async function copy() {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        }
      } catch {
        setCopied(false);
      }
    }

    async function importJson() {
      setError('');
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        setError('不是有效的 JSON，请检查粘贴内容。');
        return;
      }
      setWorking(true);
      const response = await runAction('memory.import', { data: parsed, mode: 'merge' }, '记忆已导入。');
      setWorking(false);
      if (response) onClose();
    }

    return (
      <Modal
        title={mode === 'export' ? '导出记忆' : '导入记忆'}
        subtitle={mode === 'export' ? '包含 active、候选与已替代的历史条目；文件不离开本机。' : '只支持 merge：同 id 更新，新 id 追加；全部校验通过才写入，不会删除现有记忆。'}
        onClose={onClose}
        onSubmit={mode === 'import' ? importJson : undefined}
        wide
        footer={mode === 'import' ? (
          <>
            <Button onClick={onClose} disabled={working}>取消</Button>
            <Button type="submit" variant="primary" icon="upload" loading={working} loadingLabel="正在导入…" disabled={working || !text.trim()}>
              导入记忆
            </Button>
          </>
        ) : <Button onClick={onClose}>关闭</Button>}
      >
        <div className="cs-mainForm">
          {mode === 'export' ? (
            <Field label="JSON" hint="可复制下面的 JSON 保存；包含所有状态与历史，用于备份或迁移。">
              <TextArea value={text} readOnly rows={14} aria-label="导出的记忆 JSON" />
            </Field>
          ) : (
            <Field label="记忆 JSON" hint="粘贴由「导出记忆」得到的 JSON；所有条目必须合法。">
              <TextArea value={text} onChange={(event: any) => setText(event.target.value)} rows={14} aria-label="要导入的记忆 JSON" placeholder='{"version":1,"entries":[]}' />
            </Field>
          )}
          {error ? <InlineError>{error}</InlineError> : null}
          {mode === 'export' ? (
            <div className="cs-mainButtons">
              <Button icon="copy" onClick={() => { void copy(); }}>{copied ? '已复制' : '复制 JSON'}</Button>
            </div>
          ) : null}
        </div>
      </Modal>
    );
  }

  function MainPage({ snapshot, runAction, onOpenSession }: { snapshot: StudioData; runAction: any; onOpenSession: (sessionId: string) => Promise<boolean> }) {
    const mainBot = snapshot.mainBot;
    const jobs: MainJob[] = snapshot.jobs ?? [];
    const approvals: MainApproval[] = snapshot.approvals ?? [];
    const memories: MemoryEntry[] = snapshot.memories ?? [];
    const pendingApprovals = approvals.filter(approval => approval.status === 'pending');
    const liveMemories = memories.filter(entry => !entry.supersededBy);
    const activeMemories = liveMemories.filter(entry => entry.status === 'active');
    const candidates = liveMemories.filter(entry => entry.status === 'candidate');
    const supersededCount = memories.filter(entry => entry.supersededBy).length;

    const [starting, setStarting] = useState(false);
    const [modelOpen, setModelOpen] = useState(false);
    const [decidingId, setDecidingId] = useState('');
    const [decisionNote, setDecisionNote] = useState('');
    const [memoryEditor, setMemoryEditor] = useState(undefined as any);
    const [memoryIo, setMemoryIo] = useState('' as '' | 'import' | 'export');
    const [deleteTarget, setDeleteTarget] = useState(null as MemoryEntry | null);
    const [query, setQuery] = useState('');
    const [memoryBusy, setMemoryBusy] = useState('');

    const visibleActive = activeMemories.filter(entry => !query.trim() || entry.text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
    const visibleCandidates = candidates.filter(entry => !query.trim() || entry.text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

    async function startMain() {
      if (starting) return;
      setStarting(true);
      const response = await runAction('main.start');
      setStarting(false);
      const sessionId = response?.result?.sessionId ?? response?.snapshot?.mainBot?.sessionId;
      if (typeof sessionId === 'string') await onOpenSession(sessionId);
    }

    async function decide(approval: MainApproval, approved: boolean) {
      if (decidingId) return;
      setDecidingId(approval.id);
      setDecisionNote('');
      const response = await runAction('main.approval.decide', { approvalId: approval.id, approved });
      setDecidingId('');
      if (!response) return;
      const result: any = response.result;
      if (result?.stale) setDecisionNote('这张卡对应的内容已经变化，旧卡已失效，没有执行。请查看最新任务或草稿后重新确认。');
      else setDecisionNote(approved ? '已确认，Host 已按确认内容触发下一步。' : '已拒绝；任务书或草稿仍然保留，可以继续修改。');
    }

    async function memoryAction(type: string, payload: Record<string, unknown>, successMessage: string, id = '') {
      if (memoryBusy) return;
      setMemoryBusy(id);
      await runAction(type, payload, successMessage);
      setMemoryBusy('');
    }

    async function toggleMemory(entry: MemoryEntry, patch: Record<string, unknown>, message: string) {
      await memoryAction('memory.update', { memoryId: entry.id, ...patch }, message, entry.id);
    }

    async function confirmDelete() {
      if (!deleteTarget) return;
      const candidate = deleteTarget.status === 'candidate';
      const target = deleteTarget;
      setDeleteTarget(null);
      await memoryAction('memory.remove', { memoryId: target.id }, candidate ? '已忽略候选记忆。' : '记忆已删除。', target.id);
    }

    const modelLabel = mainBot?.model
      ? `${mainBot.model.label} · ${mainBot.model.provider}${mainBot.model.reasoningLabel ? ` · ${mainBot.model.reasoningLabel}` : ''}`
      : '跟随 DSH 默认模型';

    return (
      <div className="cs-page cs-mainPage">
        <PageHeading
          title="主 Bot"
          description="总控任务、确认下一步，管理长期记忆。"
          actions={(
            <>
              <Button icon="settings" onClick={() => setModelOpen(true)} disabled={!mainBot}>模型</Button>
              <Button variant="primary" icon="sparkle" loading={starting} loadingLabel="正在进入…" onClick={() => { void startMain(); }}>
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
                  {mainBot ? '在原生 DSH 会话里对话。派工、确认和记忆由雕龙阁主页面与 Host 管理。' : '还没有主 Bot 会话。点击「开始对话」，进入一条持久的 DSH 原生会话。'}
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
              <div className="cs-mainCards">
                {pendingApprovals.map(approval => {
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
                          onClick={() => { void decide(approval, false); }}
                          disabled={Boolean(decidingId)}
                          loading={deciding}
                          loadingLabel="处理中…"
                        >
                          拒绝
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          icon="check"
                          onClick={() => { void decide(approval, true); }}
                          disabled={Boolean(decidingId)}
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
            ) : (
              <EmptyState inline icon="flow" title="还没有任务" description="在主 Bot 对话里说出目标，它会选择合适的领域 Bot 开始任务书。" />
            )}
          </section>

          <section aria-label="记忆">
            <SectionHeader
              title="记忆"
              actions={(
                <div className="cs-mainButtons">
                  <Button size="sm" icon="upload" onClick={() => setMemoryIo('import')}>导入</Button>
                  <Button size="sm" icon="download" onClick={() => setMemoryIo('export')}>导出</Button>
                  <Button size="sm" variant="primary" icon="plus" onClick={() => setMemoryEditor(null)}>添加记忆</Button>
                </div>
              )}
            />
            <div className="cs-mainMemToolbar">
              <TextInput
                value={query}
                onChange={(event: any) => setQuery(event.target.value)}
                placeholder="搜索记忆内容…"
                aria-label="搜索记忆"
                className="cs-mainMemSearch"
              />
              <span className="cs-mainCount">
                {activeMemories.length} 条已确认 · {candidates.length} 条候选{supersededCount ? ` · ${supersededCount} 条历史` : ''}
              </span>
            </div>
            {candidates.length ? (
              <div className="cs-mainMemoryGroup" aria-label="待确认候选">
                <div className="cs-mainMemoryGroupTitle">待确认候选</div>
                {visibleCandidates.length ? visibleCandidates.map(entry => (
                  <Card key={entry.id} className="cs-memoryItem cs-memoryItem--candidate">
                    <div className="cs-memoryHead">
                      <div className="cs-memoryMeta">
                        <Badge tone="warning">候选</Badge>
                        <span>{KIND_LABEL[entry.kind] ?? entry.kind}</span>
                        <span>{SCOPE_LABEL[entry.scope] ?? entry.scope}{entry.scopeId ? ` · ${entry.scopeId}` : ''}</span>
                        <span>{FORMED_BY_LABEL[entry.formedBy] ?? entry.formedBy}</span>
                      </div>
                      <div className="cs-mainButtons">
                        <Button
                          size="sm"
                          variant="primary"
                          icon="check"
                          onClick={() => { void memoryAction('memory.confirm', { memoryId: entry.id }, '候选记忆已确认，将参与召回。', entry.id); }}
                          disabled={Boolean(memoryBusy)}
                          loading={memoryBusy === entry.id}
                          loadingLabel="确认中…"
                        >
                          确认
                        </Button>
                        <Button size="sm" onClick={() => setDeleteTarget(entry)} disabled={Boolean(memoryBusy)}>忽略</Button>
                      </div>
                    </div>
                    <p className="cs-memoryText">{entry.text}</p>
                    <div className="cs-mainItemSub">候选不会参与召回；确认后仍可随时暂停或编辑。</div>
                  </Card>
                )) : <div className="cs-mainHint">没有匹配「{query}」的候选。</div>}
              </div>
            ) : null}
            {visibleActive.length ? (
              <div className="cs-mainMemoryGroup" aria-label="已确认记忆">
                <div className="cs-mainMemoryGroupTitle">已确认记忆</div>
                {visibleActive.map(entry => (
                  <Card key={entry.id} className={`cs-memoryItem${entry.enabled ? '' : ' cs-memoryItem--paused'}`}>
                    <div className="cs-memoryHead">
                      <div className="cs-memoryMeta">
                        {!entry.enabled ? <Badge tone="neutral">已暂停</Badge> : null}
                        {entry.pinned ? <Badge tone="success">置顶</Badge> : null}
                        <span>{KIND_LABEL[entry.kind] ?? entry.kind}</span>
                        <span>{SCOPE_LABEL[entry.scope] ?? entry.scope}{entry.scopeId ? ` · ${entry.scopeId}` : ''}</span>
                        <span>{FORMED_BY_LABEL[entry.formedBy] ?? entry.formedBy}</span>
                      </div>
                      <div className="cs-mainButtons">
                        <Button size="sm" onClick={() => { void toggleMemory(entry, { pinned: !entry.pinned }, entry.pinned ? '已取消置顶。' : '已置顶。'); }} disabled={Boolean(memoryBusy)}>{entry.pinned ? '取消置顶' : '置顶'}</Button>
                        <Button size="sm" onClick={() => { void toggleMemory(entry, { enabled: !entry.enabled }, entry.enabled ? '记忆已暂停，不参与召回。' : '记忆已启用。'); }} disabled={Boolean(memoryBusy)}>{entry.enabled ? '暂停' : '启用'}</Button>
                        <Button size="sm" variant="quiet" icon="edit" onClick={() => setMemoryEditor(entry)} disabled={Boolean(memoryBusy)}>编辑</Button>
                        <Button size="sm" variant="quiet" icon="trash" onClick={() => setDeleteTarget(entry)} disabled={Boolean(memoryBusy)} aria-label={`删除记忆：${entry.text.slice(0, 20)}`}>删除</Button>
                      </div>
                    </div>
                    <p className="cs-memoryText">{entry.text}</p>
                    <div className="cs-mainItemSub">
                      {entry.sourceSessionId ? '来源：主 Bot 会话' : entry.sourceJobId ? '来源：任务' : '来源：本地'}
                      {entry.updatedAt ? ` · 更新于 ${formatTime(entry.updatedAt)}` : ''}
                    </div>
                  </Card>
                ))}
              </div>
            ) : null}
            {!visibleActive.length && !visibleCandidates.length ? (
              <EmptyState inline icon="book" title={query ? '没有匹配的记忆' : '还没有记忆'} description={query ? '换一个关键词试试。' : '你可以在对话里说「记住…」，或在这里手动添加一条长期事实。'} />
            ) : null}
            {visibleActive.length === 0 && visibleCandidates.length > 0 && query ? <div className="cs-mainHint">没有匹配「{query}」的已确认记忆。</div> : null}
          </section>
        </div>

        {modelOpen ? <MainModelModal mainBot={mainBot} onClose={() => setModelOpen(false)} runAction={runAction} /> : null}
        {memoryEditor !== undefined ? (
          <MemoryEditorModal
            key={memoryEditor?.id ?? 'new-memory'}
            entry={memoryEditor}
            roles={snapshot.roles}
            skills={snapshot.skills}
            onClose={() => setMemoryEditor(undefined)}
            runAction={runAction}
          />
        ) : null}
        {memoryIo ? <MemoryIoModal mode={memoryIo} memories={memories} onClose={() => setMemoryIo('')} runAction={runAction} /> : null}
        {deleteTarget ? (
          <ConfirmDialog
            title={deleteTarget.status === 'candidate' ? '忽略候选记忆' : '删除记忆'}
            message={deleteTarget.status === 'candidate'
              ? `忽略并删除这条候选记忆？\n\n${deleteTarget.text}`
              : `删除这条记忆？删除后不会参与召回，且不会出现在导出中。\n\n${deleteTarget.text}`}
            confirmLabel={deleteTarget.status === 'candidate' ? '忽略并删除' : '删除记忆'}
            onCancel={() => setDeleteTarget(null)}
            onConfirm={() => { void confirmDelete(); }}
          />
        ) : null}
      </div>
    );
  }

  return { MainPage };
}
