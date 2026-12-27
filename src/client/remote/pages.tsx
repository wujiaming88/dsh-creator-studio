import type { RemoteCommand, RemoteInteraction, RemoteView } from '../../shared/remote';
import { defaultRemoteApi, type RemoteApi, type RemoteEvent } from './api';
import { RemoteChatWindow, RemoteSessionStore, remoteOperationMemoryKey } from './session-store';
import { remoteBriefDigest } from './brief-digest';
export { REMOTE_STUDIO_CSS } from './styles';
const phaseLabels: Record<string,string> = {unconfigured:'未配置',disconnected:'已断开',connecting:'连接中',ready:'已就绪','needs-update':'版本待更新','auth-required':'需要重新授权',incompatible:'版本不兼容',error:'连接错误'};
const newId = () => `remote-${crypto.randomUUID()}`;
export function createRemoteStudio(React: any, core: any) {
  const {useState,useEffect,useRef,useSyncExternalStore} = React;
  const {Button,ButtonLink,Field,TextInput,TextArea,Select,Modal,ConfirmDialog,Drawer,Notice,InlineError,Markdown,Card,Badge,FileInput,ErrorBoundary} = core;
  function InteractionDialog({interaction,api,onDone}: any) {
    const [answers,setAnswers] = useState({} as any);
    const [custom,setCustom] = useState({} as any);
    const [busy,setBusy] = useState(false);
    const [error,setError] = useState('');
    const decision = useRef(newId());
    const submittedOutcome = useRef(undefined as any);
    const [submitted,setSubmitted] = useState(false);
    const questions = Array.isArray(interaction.request.questions) ? interaction.request.questions : [];
    const questionMode = interaction.event === 'user-questions/request';
    async function answer(outcome: any) { if (busy) return; setBusy(true); setError(''); try { if(submittedOutcome.current === undefined) submittedOutcome.current = structuredClone(outcome); setSubmitted(true); await api.answer(interaction.eventId,submittedOutcome.current,decision.current); onDone(); } catch (e) { setError(e instanceof Error ? e.message : '回答失败；请核对该请求仍有效。'); } finally {setBusy(false);} }
    return <Modal title={questionMode ? '远端 Bot 想确认一下' : '远端权限确认'} subtitle="仅回答当前远端会话；取消观察不会停止远端任务。" busy={busy} onClose={onDone} footer={questionMode ? <>
      <Button disabled={busy} onClick={() => answer({answers:questions.map((q:any,i:number)=>({id:q.id || String(i),selected:[]}))})}>跳过</Button>
      <Button variant="primary" loading={busy} onClick={() => answer({answers:questions.map((q:any,i:number) => ({id:q.id || String(i),selected:answers[i] || [],...(q.intent?.kind==='approval'?{}:{custom:custom[i] || ''})}))})}>提交选择</Button>
      </> : <>
      <Button disabled={busy} onClick={() => answer('rejected')}>拒绝</Button>
      <Button variant="primary" loading={busy} onClick={() => answer('allowed-once')}>允许本次</Button>
      </>}>{questionMode ? questions.map((q:any,i:number) => <section key={q.id || i} className="cs-remoteQuestion">
      <h3>{q.header || q.question}
      </h3>
      <p>{q.question}
      </p>{q.detail && <p>{q.detail}</p>}{(q.options || []).map((o:any) => { const selected = (answers[i] || []).includes(o.label); return <Button key={o.label} role={(q.multiSelect ?? q.multi_select) ? 'checkbox' : 'radio'} aria-checked={selected} disabled={busy || submitted} onClick={() => setAnswers({...answers,[i]:(q.multiSelect ?? q.multi_select) ? selected ? answers[i].filter((v:string) => v !== o.label) : [...(answers[i] || []),o.label] : [o.label]})}>{o.label}{o.description ? ` · ${o.description}` : ''}
      </Button>; })}<Field label="其他回答">
      <TextInput value={custom[i] || ''} disabled={busy || submitted || q.intent?.kind==='approval'} onChange={(e:any) => setCustom({...custom,[i]:e.target.value})}/>
      </Field>
      </section>) : <pre>{JSON.stringify(interaction.request,null,2)}
      </pre>}{error && <InlineError>{error}
      </InlineError>}
      </Modal>;
  }
  function RemoteStudioInner({__api = defaultRemoteApi, __store, active = true}: {__api?:RemoteApi;__store?:RemoteSessionStore;active?:boolean}) {
    const api = __api;
    const owned = useRef(null as RemoteSessionStore | null); if (!owned.current) owned.current = __store || new RemoteSessionStore(api);
    const store = owned.current;
    useSyncExternalStore(store.subscribe,store.version,store.version);
    const [view,setView] = useState({host:null,phase:'unconfigured'} as RemoteView);
    const [error,setError] = useState('');
    const [busy,setBusy] = useState(false);
    const busyRef = useRef(false);
    const alive = useRef(true);
    const loadGeneration = useRef(0);
    const [current,setCurrent] = useState(null as string | null);
    const currentRef = useRef(current); currentRef.current = current; const observedConversations = useRef(new Set<string>());
    const activeRef = useRef(active); activeRef.current = active;
    const [tab,setTab] = useState('create');
    const [drawer,setDrawer] = useState('');
    const [confirm,setConfirm] = useState(null as any);
    const [review,setReview] = useState(null as any);
    const [preview,setPreview] = useState(null as any);
    const [previewText,setPreviewText] = useState('');
    const [name,setName] = useState('我的远端');
    const [mode,setMode] = useState('managed');
    const [alias,setAlias] = useState('');
    const [url,setUrl] = useState('');
    const [token,setToken] = useState('');
    const [sourceBot,setSourceBot] = useState('');
    const [sources,setSources] = useState(null as Array<{id:string;name:string;revision:number}> | null);
    const [sourceError,setSourceError] = useState('');
    const [deploymentPending,setDeploymentPending] = useState('');
    const [rename,setRename] = useState(null as any);
    const [catalog,setCatalog] = useState(null as any);
    const [interactions,setInteractions] = useState([] as RemoteInteraction[]);
    const eventGeneration = useRef(-1);
    const canceledEvents = useRef(new Set<string>());
    const eventConnected = useRef(true);
    const [chat,setChat] = useState(new RemoteChatWindow());
    const [chatRevision,setChatRevision] = useState(0);
    const fileRef = useRef(null);
    const snapshot = store.snapshot;
    const data = snapshot?.data;
    const conversations = data?.conversations || [];
    const conversation = conversations.find(c => c.id === current && !c.archivedAt);
    const creation = data?.creations.find(c => c.conversationId === current);
    const role = data?.roles.find(r => r.id === conversation?.botId);
    const draft = store.draft(current || 'new');
    const termination = creation ? snapshot?.terminations[creation.id] : undefined;
    const locked = !!conversation?.sessionId || !!draft.admitted || !!draft.uploading || store.locked(current || 'new');
    const writable = view.phase === 'ready' && !draft.terminated && !termination?.requestedAt && !conversation?.archivedAt;
    const canTerminate = view.phase==='ready' && !termination?.abandonedAt && !conversation?.archivedAt;
    const confirmAction = confirm?.type==='abandon'?'creation.abandon':confirm?.type==='queue'?'session.queue.clear':confirm?.type==='delete'?'conversation.delete':null;
    const confirmMemory = confirmAction ? store.operationKey(confirmAction,confirm?.target || current || 'new') : confirm?.target || current || 'new';
    async function refresh() { const generation = ++loadGeneration.current; try { const next = await api.status(); if (!alive.current || generation !== loadGeneration.current) return; setView(next); if (next.host) {setName(next.host.name);setMode(next.host.mode);setAlias(next.host.sshAlias || '');setUrl(next.host.url || '');} if (next.phase === 'ready' || next.phase === 'needs-update') {const target=currentRef.current;const snap = await api.snapshot(target || undefined); if (alive.current && generation === loadGeneration.current && target===currentRef.current) store.replace(snap);} else if (next.runtime) store.replace(next.runtime); } catch(e) { if (alive.current && generation === loadGeneration.current) setError(e instanceof Error ? e.message : '读取远端失败'); } }
    useEffect(() => {alive.current=true; void refresh(); return () => {alive.current=false;loadGeneration.current++;};},[api]);
    useEffect(() => {if(deploymentPending && snapshot?.deployments[deploymentPending])setDeploymentPending('');},[snapshot,deploymentPending]);
    useEffect(() => {for(const c of conversations)observedConversations.current.add(c.id); if (snapshot && (!current || (observedConversations.current.has(current) && !conversations.some(c => c.id===current && !c.archivedAt)))) setCurrent([...conversations].filter(c=>!c.archivedAt).sort((a,b)=>b.lastActiveAt.localeCompare(a.lastActiveAt))[0]?.id || null); },[snapshot]);
    async function control(fn: () => Promise<any>) { if (busyRef.current) return false; busyRef.current=true;setBusy(true);setError(''); try {await fn();if (alive.current) await refresh();return true;} catch(e) {if(alive.current)setError(e instanceof Error ? e.message : '远端操作失败');return false;} finally {busyRef.current=false;if(alive.current)setBusy(false);} }
    function command(action:string,payload:Record<string,unknown> = {},target = current,creationId?:string): RemoteCommand {const key = creationId ? `creation:${creationId}` : `conversation:${target}`;return {operationId:newId(),action,...(target ? {conversationId:target} : {}),...(creationId ? {creationId} : {}),expectedRevision:snapshot?.revisions[key],payload};}
    async function act(action:string,payload:Record<string,unknown> = {},target = current,creationId?:string,extra = {}) {if (!target || store.actionLocked(action,target)) return false;const memoryKey=store.operationKey(action,target);try {if(action==='creation.abandon' && !creationId){const reservation=store.draft(memoryKey);reservation.busy=true;store.emit();try {const authority=await api.snapshot(target);store.replace(authority);creationId=authority.data.creations.find(item=>item.conversationId===target)?.id;if(!creationId)throw new Error('远端尚未确认本次创作；请先停止当前轮次并重新读取，不会重发原消息。');extra={...extra,expectedRevision:authority.revisions[`creation:${creationId}`]};}finally{reservation.busy=false;store.emit();}}const response = await store.submit({...command(action,payload,target,creationId),...extra}); if (!response.snapshot && response.receipt.status !== 'unknown') await refresh(); return ['admitted','committed'].includes(response.receipt.status);} catch(e) {store.draft(memoryKey).error=e instanceof Error?e.message:'操作结果未知';store.emit();if(alive.current && activeRef.current && currentRef.current===target)setError(e instanceof Error ? e.message : '操作结果未知');return false;} }
    async function createConversation() {if(store.pending().some(([,d])=>d.operation?.action==='conversation.create'))return;
    const target = newId();try {const response = await store.submit(command('conversation.create',{conversationId:target},target));if(response.receipt.status === 'committed'){const result=response.receipt.result as any;setCurrent(result?.id || result?.conversationId || target);setDrawer('');if(!response.snapshot)await refresh();}}catch(e){setError(e instanceof Error ? e.message : '新对话结果未知');}}
    useEffect(() => {setDrawer('');setReview(null);setPreview(null);setRename(null);},[current]);
    useEffect(() => {if(view.phase !== 'ready' || !active){setInteractions([]);return;} let valid=true;eventGeneration.current=-1;eventConnected.current=true;
    const stop = api.events((event:RemoteEvent) => {if(!valid || (!eventConnected.current && event.type!=='ready'))return;if(event.type==='ready')eventConnected.current=true;
    const generation=event.type === 'interaction' ? event.interaction.generation : event.generation; if(generation < eventGeneration.current)return;if(generation > eventGeneration.current){eventGeneration.current=generation;canceledEvents.current.clear();setInteractions([]);} if(event.type==='cancel'){canceledEvents.current.add(`${generation}/${event.eventId}`);setInteractions((items:RemoteInteraction[]) => items.filter(i => i.eventId !== event.eventId));}else if(event.type==='interaction' && !canceledEvents.current.has(`${generation}/${event.interaction.eventId}`))setInteractions((items:RemoteInteraction[]) => [...items.filter(i => i.eventId !== event.interaction.eventId),event.interaction]);else {setInteractions([]);if(event.type==='disconnected'){eventConnected.current=false;setError(event.message || '远端观察已断开，问题请求已过期；重新连接读取。');}}},e => {if(valid){eventConnected.current=false;setInteractions([]);setError(e.message);}});return () => {valid=false;stop();};},[api,view.phase,active]);
    useEffect(() => {const window = new RemoteChatWindow();setChat(window);if(!conversation?.sessionId || view.phase !== 'ready' || !active)return;let valid=true;
    const update=() => {if(valid)setChatRevision((n:number)=>n+1);};
    const stop=api.follow(conversation.sessionId,frame => {if(valid){window.apply(frame);update();}},e => {if(valid){window.error=e.message;window.running=null;update();}});api.sessionState(conversation.sessionId).then(state => {if(valid){window.running=typeof state.running==='boolean'?state.running:null;update();}}).catch(e => {if(valid){window.error=e.message;update();}});return () => {valid=false;stop();};},[api,current,conversation?.sessionId,view.phase,active]);
    // Read authority while this feature/session is visible. Never reconnect or write from observation.
    useEffect(() => {
      if (!active || view.phase !== 'ready' || !conversation?.sessionId || !current) return;
      const target=current;let valid=true;let reading=false;
      const timer=setInterval(async()=>{
        if(reading || !valid)return;reading=true;const generation=loadGeneration.current;
        try {const [fresh,state]=await Promise.all([api.snapshot(target),api.sessionState(conversation.sessionId).catch(()=>null)]);if(valid && alive.current && activeRef.current && generation===loadGeneration.current && currentRef.current===target){store.replace(fresh);chat.running=typeof state?.running==='boolean'?state.running:null;setChatRevision((n:number)=>n+1);}}
        catch(e){if(valid && alive.current && activeRef.current && currentRef.current===target)setError(e instanceof Error?e.message:'远端权威状态暂不可读取；保留上次确认的记录。');}
        finally{reading=false;}
      },2000);
      return()=>{valid=false;clearInterval(timer);};
    },[api,current,conversation?.sessionId,view.phase,active,chat]);
    async function older() {if(!conversation?.sessionId)return;
    const id=conversation.id;try {const value=await api.readSession(conversation.sessionId,chat.before);if(alive.current && currentRef.current===id){chat.prepend(value.records || value.entries || [],!!value.hasMore);setChatRevision(chatRevision+1);}}catch(e){if(alive.current && activeRef.current && currentRef.current===id)setError(e instanceof Error?e.message:'读取历史失败');}}
    useEffect(() => {if(!preview || preview.artifact.kind==='image')return;let valid=true;setPreviewText('');api.artifactText(api.artifactUrl(preview.creationId,preview.artifact.path,preview.revision)).then(text=>{if(valid)setPreviewText(text);}).catch(e=>{if(valid)setPreviewText(`预览不可用：${e.message}`);});return()=>{valid=false;};},[preview]);
    async function loadCatalog() {const id=current;try {const response=await api.action(command('model.catalog',{},current));if(alive.current && currentRef.current===id)setCatalog(response.receipt.result);}catch(e){if(alive.current && currentRef.current===id)setError(e instanceof Error?e.message:'远端模型目录不可用');}}
    async function upload(files:FileList | File[]) {const target=current;if(!target || !writable || store.locked(target) || store.draft(target).uploading)return;
    const targetDraft=store.draft(target);targetDraft.uploading=true;store.emit();try {let count=(store.snapshot?.data.pendingAttachments || []).filter(a=>a.conversationId===target).length;for(const file of Array.from(files)){if(count>=8 || file.size>20*1024*1024)throw new Error('每段对话最多 8 个附件，单文件不超过 20 MB。');
    const bytes=await file.arrayBuffer();let binary='';for(const byte of new Uint8Array(bytes))binary+=String.fromCharCode(byte);
    const response=await act('attachment.add',{name:file.name,mediaType:file.type || 'application/octet-stream',data:btoa(binary)},target);if(!response)return;count++;}}catch(e){targetDraft.error=e instanceof Error?e.message:'附件上传失败；原输入已保留。';}finally{targetDraft.uploading=false;store.emit();}}
    const pending = active && conversation ? interactions.find(i => i.agentId===conversation.sessionId && (i.event==='user-questions/request' || i.event==='approval/request')) : undefined;
    const artifacts = creation?.completedAt && !termination?.requestedAt ? data?.artifacts?.[creation.id] || [] : [];
    const stage=termination?.abandonedAt?'已放弃':termination?.requestedAt?'放弃待核对':creation?.completedAt?'已完成':creation?.executedAt?(chat.running===true?'执行中':chat.running===false?'已停止 · 待继续':'执行状态未知'):creation?.brief?'待确认':'尚未开始';
    return <section className="cs-remotePage" aria-label="远端创作">
      <header className="cs-remoteHeader">
      <div>
      <span className="cs-remoteEyebrow">远端创作 · {view.host?.name || '独立运行环境'}
      </span>
      <h1>{conversation?.title || '远端创作'}
      </h1>
      </div>
      <div className="cs-remoteActions">
      <Badge tone={view.phase==='ready'?'success':'warning'}>{phaseLabels[view.phase]}
      </Badge>
      <Button onClick={() => setTab('create')}>创作</Button>
      <Button onClick={() => setTab('bots')}>远端 Bot</Button>
      <Button onClick={() => setTab('config')}>连接配置</Button>
      <Button disabled={busy} onClick={refresh}>重新读取</Button>
      </div>
      </header>{view.message && <Notice>{view.message}
      </Notice>}{error && <InlineError>{error}
      </InlineError>}{store.pending().filter(([id])=>id!==current).map(([id,d])=>
      <Notice key={id}>独立对话的原操作 {d.operation!.operationId} 尚待核对；不能用新 ID 重发。<Button disabled={d.busy} onClick={()=>control(()=>store.recover(id))}>查询原操作：{id}
      </Button>
      </Notice>)}{view.phase!=='ready' && snapshot && <Notice>上次已确认的远端记录；当前状态未知。断开观察不停止远端任务，也不会回退本地。</Notice>}
    {tab==='config' || !view.host ? <Card className="cs-remoteConfig">
      <h2>独立远端配置</h2>
      <p>使用系统 SSH 别名或受信 DSH 地址。连接不会自动安装、启动服务或复制本机模型凭据。</p>
      <Field label="主机名称">
      <TextInput value={name} disabled={busy || locked} onChange={(e:any)=>setName(e.target.value)}/>
      </Field>
      <Field label="接入方式">
      <Select value={mode} disabled={busy || locked} onChange={(e:any)=>setMode(e.target.value)}>
      <option value="managed">SSH 托管环境</option>
      <option value="external">已有受信服务</option>
      </Select>
      </Field>{mode==='managed'?<Field label="SSH 别名" hint="使用系统 ssh config / ssh-agent；请在系统终端处理指纹与票据，不在此输入密码。">
      <TextInput value={alias} disabled={busy || locked} onChange={(e:any)=>setAlias(e.target.value)}/>
      </Field>:<>
      <Field label="受信服务地址">
      <TextInput value={url} disabled={busy || locked} onChange={(e:any)=>setUrl(e.target.value)}/>
      </Field>
      <Field label="访问令牌" hint="仅送至本地 Host 安全保存；已保存令牌不回显。">
      <TextInput aria-label="访问令牌" type="password" autoComplete="new-password" value={token} disabled={busy || locked} onChange={(e:any)=>setToken(e.target.value)}/>
      </Field>
      </>}<div className="cs-remoteActions">
      <Button disabled={busy || locked || !name.trim() || !(mode==='managed'?alias.trim():url.trim())} onClick={() => control(async()=>{await api.saveHost({id:view.host?.id || 'remote-primary',name,mode:mode as any,...(mode==='managed'?{sshAlias:alias}:{url})},token || undefined);setToken('');})}>保存配置</Button>
      <Button variant="primary" loading={busy} disabled={!view.host} onClick={()=>control(()=>api.connect())}>连接并预检</Button>
      <Button disabled={busy || !view.host} onClick={()=>control(()=>api.disconnect())}>断开观察</Button>
      </div>{view.capabilities && <dl>
      <dt>实际环境</dt>
      <dd>Node {view.capabilities.nodeVersion} · DSH {view.capabilities.dshVersion || '未知'} · 运行时 {view.capabilities.version}
      </dd>
      <dt>部署身份</dt>
      <dd>{view.capabilities.deploymentId}
      </dd>
      <dt>版本摘要</dt>
      <dd>{view.capabilities.hostHash}
      </dd>
      </dl>}{mode==='managed' && <div className="cs-remoteActions">
      <Button disabled={busy || !view.host} onClick={()=>setConfirm({type:'prepare',title:'准备独立远端依赖？',message:'只准备专用目录的 Node、DSH 和雕龙阁，不覆盖系统 Node，不启动模型任务。'})}>准备依赖</Button>
      <Button disabled={busy || !view.host} onClick={()=>setConfirm({type:'start',title:'启动远端服务？',message:'启动专用远端服务。断开本地观察后服务仍保持运行。'})}>启动服务</Button>
      <Button disabled={busy || !view.host} onClick={()=>setConfirm({type:'upgrade',title:'更新远端运行时？',message:'运行中任务存在或状态未知时更新会延期；不会中断任务或强制更新。'})}>检查并更新</Button>
      </div>}{view.upgradePending && <Notice>版本待更新：运行中或状态未知，更新已延期。请确认任务结束后再检查。</Notice>}
      </Card>
    : tab==='bots' ? <div className="cs-remoteConfig">
      <h2>远端 Bot 运行副本</h2>
      <p>仅提供运行副本与版本查看；本机模板不会自动同步，已有会话组成保持固定。</p>{(data?.roles || []).map(bot=>
      <Card className="cs-remoteBot" key={bot.id}>
      <h3>{bot.name}
      </h3>
      <p>{bot.description}
      </p>
      <p>模型：{bot.model?.label || '远端 DSH 默认'} · preset：{bot.execution.agentId || '远端默认'}
      </p>{snapshot?.deployments[bot.id] && <p>来源版本 {snapshot.deployments[bot.id].roleRevision} · {snapshot.deployments[bot.id].hash}<br/>{snapshot.deployments[bot.id].skills.map(s=>`${s.name} v${s.version}`).join(' · ')}
      </p>}
      </Card>)}<Field label="从本地显式部署 Bot" hint="仅在点击加载后读取本地模板；来源读取失败不影响远端创作。">
      <Select aria-label="从本地显式部署 Bot" value={sourceBot} onChange={(e:any)=>setSourceBot(e.target.value)} disabled={!sources}>
      <option value="">选择本地模板</option>{(sources || []).map(source=>
      <option key={source.id} value={source.id}>{source.name} · v{source.revision}
      </option>)}
      </Select>
      </Field>
      <Button disabled={busy} onClick={async()=>{setSourceError('');try{setSources(await api.deploySources());}catch(e){setSourceError(e instanceof Error?e.message:'本地模板来源不可用；远端创作不受影响。');}}}>加载本地模板</Button>{sourceError && <InlineError>{sourceError}
      </InlineError>}{deploymentPending && <Notice>已部署，列表读取暂不可用；请重新读取，不要再次部署同一模板。</Notice>}<Button disabled={busy || !!deploymentPending || !sourceBot.trim() || view.phase!=='ready'} onClick={()=>setConfirm({type:'deploy',title:'部署选定模板到远端？',message:'将读取选定本地 Bot 及其绑定 stable Skill 并部署独立副本；冲突由远端拒绝，不自动覆盖。'})}>部署到远端</Button>
      </div>
    : <>
      <div className="cs-remoteActions">
      <Button disabled={view.phase!=='ready' || store.pending().some(([,d])=>d.operation?.action==='conversation.create')} onClick={createConversation}>新对话</Button>
      <Button onClick={()=>setDrawer('conversations')}>对话列表</Button>{creation && <Button onClick={()=>setDrawer('task')}>任务与交付 · {stage} · {artifacts.length}
      </Button>}
      </div>{conversation ? <>
      <div className="cs-remoteContext">
      <Field label="Bot">
      <Select aria-label="选择远端 Bot" value={conversation.botId || ''} disabled={locked || !writable} onChange={(e:any)=>act('conversation.bot.set',{botId:e.target.value})}>
      <option value="">选择 Bot</option>{(data?.roles || []).map(bot=>
      <option value={bot.id} key={bot.id}>{bot.name}
      </option>)}
      </Select>
      </Field>
      <Field label="会话模型">
      <Select aria-label="远端会话模型" disabled={locked || !writable || !role} value={conversation.modelOverride?.mode==='custom'?JSON.stringify(conversation.modelOverride.model):conversation.modelOverride?.mode==='default'?'dsh-default':''} onFocus={loadCatalog} onChange={(e:any)=>act('conversation.model.set',e.target.value===''?{}:{model:e.target.value==='dsh-default'?null:JSON.parse(e.target.value)})}>
      <option value="">Bot 默认：{role?.model?.label || '远端 DSH 默认模型'}
      </option>
      <option value="dsh-default">远端 DSH 默认模型</option>{(catalog?.providers || []).flatMap((p:any)=>(p.models || []).flatMap((m:any)=>{const selection={provider:p.id,model:m.id,label:m.name || m.id};return [<option key={`${p.id}/${m.id}`} value={JSON.stringify(selection)}>{p.name || p.id} · {m.name || m.id}</option>,...(m.reasoning?.efforts || []).map((effort:any)=><option key={`${p.id}/${m.id}/${effort.id}`} value={JSON.stringify({...selection,reasoningEffort:effort.id,reasoningLabel:effort.name || effort.id})}>{p.name || p.id} · {m.name || m.id} · {effort.name || effort.id}</option>)];}))}
      </Select>
      </Field>
      <Field label="会话 preset">
      <Select aria-label="远端会话 preset" disabled={locked || !writable || !role} value={conversation.agentPreset || ""} onChange={(e:any)=>act('conversation.preset.set',{agentPreset:e.target.value || null})}>
      <option value="">Bot 默认 preset</option>{(data?.executionCatalog?.environments.find(env=>env.id==='dsh')?.agents || []).map(agent=>
      <option key={agent.id} value={agent.id} disabled={!!agent.broken}>{agent.name}{agent.broken?' · 不可用':''}
      </option>)}
      </Select>
      </Field>
      <p>preset：{data?.executionCatalog?.environments.find(env=>env.id==='dsh')?.agents.find(agent=>agent.id===(conversation.agentPreset || role?.execution.agentId))?.name || conversation.agentPreset || role?.execution.agentId || '远端默认'}<br/>Skill：{role?.skillIds.map(id=>data?.skills.find(s=>s.id===id)?.name || id).join(' · ') || '未绑定'}
      </p>
      </div>
      <div className="cs-remoteChat" role="log" aria-label="远端消息">{chat.hasMore && <Button onClick={older}>加载更早消息</Button>}{chat.messages.map(message=>
      <article key={message.key} className={`cs-remoteMessage cs-remoteMessage--${message.role}`} aria-label={message.role==='user'?'你的消息':'远端 Bot 回复'}>{message.role==='assistant' && <span className="cs-remoteEyebrow">{role?.name || 'Bot'}
      </span>}<Markdown text={message.text}/>{message.attachments.map((a,i)=>
      <span key={i}>{a.name}
      </span>)}
      </article>)}{chat.running===true && <p>正在处理…</p>}{chat.error && <Notice>{chat.error}
      </Notice>}
      </div>
      <div className="cs-remoteComposer">{draft.error && <InlineError>{draft.error}
      </InlineError>}{draft.operation && <Notice>原操作 {draft.operation.operationId}：{draft.receipt?.status || 'submitted'}。正文和目标锁定，核对前不能重发。<Button disabled={draft.busy} onClick={()=>control(()=>store.recover(conversation.id))}>查询原操作</Button>
      </Notice>}<TextArea rows={3} aria-label="给远端 Bot 发消息" value={draft.text} disabled={!writable || store.locked(conversation.id)} onChange={(e:any)=>store.edit(conversation.id,e.target.value)} onKeyDown={(e:any)=>{if(e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing){e.preventDefault();if(draft.text.trim() && role && writable && !draft.uploading && !store.locked(conversation.id))void act('conversation.chat',{text:draft.text,botId:role.id,attachmentIds:(data?.pendingAttachments || []).filter(a=>a.conversationId===current).map(a=>a.id)});}}}/>{(data?.pendingAttachments || []).filter(a=>a.conversationId===current).map(a=>
      <Button key={a.id} disabled={store.locked(conversation.id)} onClick={()=>act('attachment.remove',{attachmentId:a.id})}>{a.name} · 移除</Button>)}<div className="cs-remoteActions">
      <FileInput type="file" label="远端附件" inputRef={fileRef} multiple onChange={(e:any)=>upload(e.target.files)}/>
      <Button disabled={!writable || store.locked(conversation.id)} onClick={()=>fileRef.current?.click()}>添加附件</Button>
      <Button disabled={store.locked(conversation.id)} onClick={()=>store.edit(conversation.id,'')}>清空输入</Button>
      <Button variant="primary" loading={draft.busy} disabled={!writable || !!draft.uploading || !draft.text.trim() || store.locked(conversation.id)} onClick={()=>{if(!role){setError('请先选择远端 Bot 再发送消息。');return;}void act('conversation.chat',{text:draft.text,botId:role.id,attachmentIds:(data?.pendingAttachments || []).filter(a=>a.conversationId===current).map(a=>a.id)});}}>发送</Button>{(conversation.sessionId || draft.operation?.action==='conversation.chat') && <Button disabled={!canTerminate || store.locked(remoteOperationMemoryKey('session.cancel',conversation.id))} onClick={()=>act('session.cancel',{},current)}>停止当前轮次</Button>}{(conversation.sessionId || draft.operation?.action==='conversation.chat') && <Button disabled={!canTerminate || store.locked(remoteOperationMemoryKey('session.queue.clear',conversation.id))} onClick={()=>setConfirm({type:'queue',target:current,title:'清空远端待发送队列？',message:'仅移除尚未处理的输入，不停止当前轮次或第三方后台任务。'})}>清空待发送队列</Button>}{!creation && draft.operation?.action==='conversation.chat' && <Button variant="danger" disabled={!canTerminate || store.locked(remoteOperationMemoryKey('creation.abandon',conversation.id))} onClick={()=>setConfirm({type:'abandon',target:current,title:'放弃本次远端创作？',message:'先读取远端确认的创作目标，再停止并处置队列。原消息结果未知会保留，不会重发或删除原操作。'})}>放弃本次创作</Button>}
      </div>
      </div>
      </> : <Notice>新建远端对话，选择已部署 Bot 后开始。远端模型与凭据只来自远端。</Notice>}
      </>}
    {active && drawer==='conversations' && <Drawer title="远端对话" onClose={()=>setDrawer('')}>
      <p>草稿与附件按远端对话隔离，切换不迁移到本地。</p>{conversations.map(c=>{const task=data?.creations.find(t=>t.conversationId===c.id);
    const term=task?snapshot?.terminations[task.id]:undefined;
    const protectedWork=!!task && !!(task.brief || task.executedAt) && !task.completedAt && !term?.abandonedAt;return <Card key={c.id} className="cs-remoteConversation">{rename?.id===c.id?<>
      <TextInput aria-label="远端对话标题" value={rename.title} onChange={(e:any)=>setRename({...rename,title:e.target.value})}/>
      <Button disabled={!rename.title.trim() || store.actionLocked('conversation.rename',c.id)} onClick={async()=>{if(await act('conversation.rename',{title:rename.title},c.id))setRename(null);}}>保存名称</Button>
      <Button onClick={()=>setRename(null)}>取消改名</Button>
      </>:<>
      <Button disabled={!!c.archivedAt} onClick={()=>{setCurrent(c.id);
    const generation=++loadGeneration.current;void api.snapshot(c.id).then(s=>{if(alive.current && generation===loadGeneration.current)store.replace(s);}).catch(e=>{if(alive.current && generation===loadGeneration.current)setError(e.message);});}}>{c.title} {c.id===current?'· 当前对话':''}
      </Button>
      <Badge>{c.archivedAt?'已归档':c.sessionId?'已开始':'草稿'}
      </Badge>
      <Button onClick={()=>setRename({id:c.id,title:c.title})}>重命名</Button>{c.archivedAt?<>
      <Button disabled={store.actionLocked('conversation.restore',c.id)} onClick={()=>act('conversation.restore',{},c.id)}>恢复</Button>
      <Button variant="danger" disabled={store.actionLocked('conversation.delete',c.id)} onClick={()=>setConfirm({type:'delete',target:c.id,title:'删除远端对话？',message:'仅删除雕龙阁业务记录。远端 DSH 原生会话、任务书、附件和交付文件不会删除。'})}>删除</Button>
      </>:<Button disabled={protectedWork || store.actionLocked('conversation.archive',c.id) || (c.id===current && chat.running===true && !term?.abandonedAt)} title={protectedWork?'待确认或进行中的创作需先完成或确证放弃':'归档对话'} onClick={()=>act('conversation.archive',{},c.id)}>归档</Button>}
      </>}
      </Card>;})}
      </Drawer>}
    {active && drawer==='task' && creation && <Drawer title="远端任务与交付" onClose={()=>setDrawer('')}>
      <h2>{creation.brief?.title || conversation?.title}
      </h2>
      <Badge>{stage}
      </Badge>{creation.brief && <>
      <Markdown text={creation.brief.content}/>{!creation.executedAt && !termination?.requestedAt && <Button variant="primary" disabled={!writable || store.locked(current!)} onClick={async()=>{try {const digest=await remoteBriefDigest(creation.brief!);setReview({creationId:creation.id,conversationId:current,title:creation.brief!.title,content:creation.brief!.content,digest,revision:snapshot?.revisions[`creation:${creation.id}`]});}catch(e){setError(e instanceof Error?e.message:"无法校验任务书");}}}>审阅并开始</Button>}
      </>}{artifacts.map(a=>
      <Card key={a.path} className="cs-remoteArtifact">
      <span>{a.name} · {a.bytes} 字节</span>
      <Button disabled={!/^[a-f0-9]{64}$/.test(snapshot?.artifactRevisions?.[creation.id]?.[a.path] || '')} onClick={()=>setPreview({creationId:creation.id,artifact:a,revision:snapshot!.artifactRevisions![creation.id][a.path]})}>预览</Button>
      {/^[a-f0-9]{64}$/.test(snapshot?.artifactRevisions?.[creation.id]?.[a.path] || '') ? <ButtonLink href={api.artifactUrl(creation.id,a.path,snapshot!.artifactRevisions![creation.id][a.path],true)}>下载文件</ButtonLink> : <><Button disabled>下载文件</Button><Notice>版本不可用，请重新读取</Notice></>}
      </Card>)}{!creation.completedAt && !termination?.requestedAt && <Button variant="danger" disabled={!canTerminate || store.locked(remoteOperationMemoryKey('creation.abandon',current!))} onClick={()=>setConfirm({type:'abandon',target:current,title:'放弃本次远端创作？',message:'停止当前轮次并处置待发送队列；仅在远端确证结算后才显示已放弃并允许归档。第三方异步动作可能继续，取消不保证费用停止。'})}>放弃本次创作</Button>}{termination?.externalWorkUnknown && <Notice>第三方后台任务状态未知，可能仍在运行；停止创作不撤销外部动作。</Notice>}
      </Drawer>}
    {active && review && <Modal title="审阅远端任务书" subtitle="只有点击开始创作才在原远端会话执行；旧版本确认会被拒绝。" busy={draft.busy} onClose={()=>setReview(null)} wide footer={<>
      <Button disabled={draft.busy} onClick={()=>setReview(null)}>取消</Button>
      <Button variant="primary" loading={draft.busy} disabled={!review.title.trim() || !review.content.trim() || !!draft.operation} onClick={async()=>{if(await act('creation.execute',{title:review.title,content:review.content},review.conversationId,review.creationId,{expectedRevision:review.revision,expectedBriefDigest:review.digest}))setReview(null);}}>开始创作</Button>
      </>}>
      <Field label="任务书标题">
      <TextInput value={review.title} disabled={draft.busy} onChange={(e:any)=>setReview({...review,title:e.target.value})}/>
      </Field>
      <Field label="任务书正文">
      <TextArea rows={12} value={review.content} disabled={draft.busy} onChange={(e:any)=>setReview({...review,content:e.target.value})}/>
      </Field>{draft.error && <InlineError>{draft.error}
      </InlineError>}
      </Modal>}
    {active && preview && <Modal title={preview.artifact.name} onClose={()=>setPreview(null)} wide footer={<>
      <ButtonLink href={api.artifactUrl(preview.creationId,preview.artifact.path,preview.revision,true)}>下载文件</ButtonLink>
      <Button onClick={()=>setPreview(null)}>关闭</Button>
      </>}>{preview.artifact.kind==='image'?<img className="cs-remotePreviewImage" alt={preview.artifact.name} src={api.artifactUrl(preview.creationId,preview.artifact.path,preview.revision)}/>:preview.artifact.kind==='markdown'?<Markdown text={previewText || '正在读取…'}/>:<pre>{previewText || '正在读取…'}
      </pre>}
      </Modal>}
    {active && confirm && <ConfirmDialog title={confirm.title} message={`${confirm.message}${store.draft(confirmMemory).error ? '\n' + store.draft(confirmMemory).error : ''}`} confirmLabel="确认" busy={busy || store.draft(confirmMemory).busy} onCancel={()=>setConfirm(null)} onConfirm={async()=>{let ok=false;if(['prepare','start','upgrade'].includes(confirm.type))ok=await control(()=>api[confirm.type as 'prepare']());else if(confirm.type==='deploy')ok=await control(async()=>{const result=await api.deploy(sourceBot) as any;if(result?.viewUnavailable)setDeploymentPending(result.deployment?.roleId || sourceBot);if(result?.snapshot)store.replace(result.snapshot);});else if(confirm.type==='delete')ok=await act('conversation.delete',{},confirm.target);else if(confirm.type==='queue')ok=await act('session.queue.clear',{},confirm.target || current);else if(confirm.type==='abandon')ok=await act('creation.abandon',{queue:'discard'},confirm.target || current,creation?.id);if(ok)setConfirm(null);}}/>}
    {pending && <InteractionDialog key={`${pending.generation}/${pending.eventId}`} interaction={pending} api={api} onDone={()=>setInteractions((items:RemoteInteraction[])=>items.filter(i=>i.eventId!==pending.eventId))}/>}
      </section>;
  }
  function RemoteStudioPage(props:any) {return <ErrorBoundary resetKey={props.__api} title="远端页面暂不可用">
      <RemoteStudioInner {...props}/>
      </ErrorBoundary>;}
  return {RemoteStudioPage};
}