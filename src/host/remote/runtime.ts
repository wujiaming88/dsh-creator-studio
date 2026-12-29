import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { createReadStream, mkdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import type { Readable } from 'node:stream';
import { REMOTE_PROTOCOL_VERSION, REMOTE_RUNTIME_VERSION, remoteCommandSchema, resourceRevisionKey, remoteFailure, type RemoteCapabilities, type RemoteCommand, type RemoteRuntimeResponse, type RemoteRuntimeSnapshot, type RemoteDeploymentPackage, type RemoteDeploymentInfo, type RemoteReceipt } from '../../shared/remote';
import type { StudioData, CreationArtifact, CreationAttachment, ExecutionRuntimeId } from '../../shared/types';
import { StudioEngine, StudioError, briefDigest } from '../studio';
import { AgentSessionError, type AgentSessionBridge, type ConversationLaunchCall } from '../agent-session';
import type { AttachmentBridge } from '../attachments';
import type { LlmBridge } from '../llm';
import { createDshExecutionBridge } from '../execution';
import { createMediaTools } from '../media-tools';
import { stableSkillFiles, syncBotSkills } from '../skill-mount';
import { prepareSkillFolder } from '../skill-folder';
import { buildBotConversationSystemPrompt } from '../session-prompt';
import { classifyArtifact, normalizeArtifactPath, resolveDeclaredArtifacts } from '../artifacts';
import type { StoredUpload } from '../uploads';
import { RemoteRuntimeStore, digest, type RuntimeBinding, type RuntimeOperation, type RuntimeOutbox, type RuntimeFile, type RuntimeDeployment } from './runtime-store';
import { applyRemoteDefaultModel, applyRemoteModelConfig, catalogProvidersOf, describeRemoteModelConfig, remoteModelConfigured } from './model-config';
import { AcpRuntimeManager } from './acp/manager';
import type { RuntimeCatalog, RuntimeInfo } from '../../shared/types';

export interface RemoteRuntimeServices { agents?: any; agentPresets?: any; agentDefaultModel?: any; sessionTitle?: any; attachments?: AttachmentBridge|null; llm?: LlmBridge|null; nativeLlm?:{resolveModelInfo(provider:string,model:string):Promise<{inputModalities?:readonly string[]}>}; sessionController?: any; connection?: any; settings?: any; credentials?: any; }
export interface RemoteRuntimeOptions { rootDir: string; services: RemoteRuntimeServices; onAgent?: (agent:any)=>void; hostHash?: string; dshVersion?: string; runtimeOnly?: boolean; acpManager?: AcpRuntimeManager; }
interface ActionContext { command: RemoteCommand; operation: RuntimeOperation; plans: Map<string,ConversationLaunchCall>; inputs: Array<{sessionId:string;text:string;attachments?:CreationAttachment[]}>; files: RuntimeFile[]; briefChecked?:boolean; }
interface RuntimeStopCut { sessionId:string; creationId:string; epoch:number; beforeCount:number; openTurn:boolean; queueClearReturned:boolean; }
const fail = (message:string,code='INVALID_STATE'): never => { throw new StudioError(message,code); };
const toolId = (payload:Record<string,unknown>): string|undefined => { const m = payload._tool as {operationId?:unknown}|undefined; return typeof m?.operationId === 'string' ? m.operationId : undefined; };
const record = (value:unknown):Record<string,unknown> => value && typeof value==='object' && !Array.isArray(value) ? value as Record<string,unknown> : {};
const supported = new Set(['conversation.create','conversation.select','conversation.bot.set','conversation.model.set','conversation.runtime.set','conversation.preset.set','conversation.chat','conversation.rename','conversation.archive','conversation.restore','conversation.delete','attachment.add','attachment.remove','attachment.clear','creation.execute','creation.abandon','conversation.stop','session.cancel','session.queue.clear','model.catalog']);
const TERMINAL_SYNC_MEDIA_ERRORS = new Set(['VALIDATION_ERROR','MEDIA_CWD_UNAVAILABLE','MEDIA_AUTH_MISSING','MEDIA_MODEL_UNAVAILABLE','MEDIA_UNAVAILABLE','MEDIA_API_ERROR','MEDIA_DOWNLOAD_FAILED','MEDIA_ABORTED']);
/** Synchronous image/audio calls that ended with a terminal error are not ongoing external work. */
function mediaWorkUnknown(value:{status?:string;name?:string;error?:{code?:string}}):boolean {
  if(value.status!=='unknown') return false;
  if(value.name==='creator_studio_image_generate' || value.name==='creator_studio_audio_generate') return !TERMINAL_SYNC_MEDIA_ERRORS.has(value.error?.code ?? '');
  return true;
}

/** Remote owner of business transactions, pinned specs and native admission. No client owns its Agents. */
export class RemoteStudioCoordinator {
  readonly engine: StudioEngine;
  readonly rootDir: string;
  private store?: RemoteRuntimeStore;
  private initializing?: Promise<void>;
  private pending: Promise<unknown> = Promise.resolve();
  private context?: ActionContext;
  private readonly live = new Map<string,any>();
  private readonly staged = new Map<string,RuntimeFile[]>();
  private readonly toolEpochs = new Map<string,number>();
  private fileActionKey?:string;
  readonly bootId = randomUUID();
  private closed = false;
  private readonly acp: AcpRuntimeManager;
  private readonly mediaTools: any[];
  constructor(readonly options: RemoteRuntimeOptions) {
    mkdirSync(options.rootDir,{recursive:true});this.rootDir = realpathSync(options.rootDir);
    const bridge: AgentSessionBridge = {
      run: async () => fail('远端不提供 Skill A/B 作者入口','FORBIDDEN'),
      launchSkillAuthoring: async () => fail('远端不提供 Skill 作者入口','FORBIDDEN'),
      launchConversation: async call => {
        const ctx = this.context; if (!ctx) return fail('会话准备必须属于已持久操作','FORBIDDEN');
        const id = call.sessionId || `creator-studio-${randomUUID()}`;
        const binding = this.db().binding(id);
        const pinned = binding?.spec ?? this.pinnedCall(call);
        const runtime = (binding?.runtime ?? pinned.runtime ?? 'dsh') as ExecutionRuntimeId;
        if (runtime !== 'dsh') {
          const catalog = await this.acp.runtimeCatalog();
          const info = catalog.runtimes.find(item => item.id === runtime);
          if (!info?.available) throw new AgentSessionError(info?.message || `${runtime} 运行时当前不可用，请先在远端配置页准备运行时。`, 'RUNTIME_UNAVAILABLE');
          if (binding && (binding.runtime ?? 'dsh') !== runtime) throw new AgentSessionError('会话运行时与已保存绑定不一致。', 'SPEC_CONFLICT');
          const config = pinned.runtimeConfig ?? call.runtimeConfig;
          if (config?.model && info.models?.length && !info.models.some(item => item.id === config.model)) throw new AgentSessionError(`模型「${config.model}」不在 ${info.name} 当前提供的选项中。`, 'VALIDATION_ERROR');
          if (config?.reasoningEffort && info.efforts?.length && !info.efforts.some(item => item.id === config.reasoningEffort)) throw new AgentSessionError(`推理强度「${config.reasoningEffort}」不在 ${info.name} 当前提供的选项中。`, 'VALIDATION_ERROR');
          if (config?.mode && info.modes?.length && !info.modes.some(item => item.id === config.mode)) throw new AgentSessionError(`权限模式「${config.mode}」不在 ${info.name} 当前提供的选项中。`, 'VALIDATION_ERROR');
          const spec = {...pinned, runtime, ...(config ? {runtimeConfig: config} : {})};
          ctx.plans.set(id, spec);
          if (!call.sessionId) ctx.inputs.push({sessionId:id,text:call.greeting || '你好。',attachments:call.attachments});
          return {sessionId:id,agentPreset:null,resumed:Boolean(call.sessionId)};
        }
        const preset = await this.resolvePreset(pinned.agentPreset);
        const route = this.resolveRoute(pinned);
        const spec = {...pinned,...route,agentPreset:preset};
        await this.ensureImageCapability(call.attachments,spec);
        ctx.plans.set(id,spec);
        if (!call.sessionId) ctx.inputs.push({sessionId:id,text:call.greeting || '你好。',attachments:call.attachments});
        return {sessionId:id,agentPreset:preset,resumed:Boolean(call.sessionId)};
      },
      followup: async (sessionId,text,attachments) => {
        const ctx=this.context; if (!ctx) return false;
        const spec=ctx.plans.get(sessionId) ?? this.db().binding(sessionId)?.spec;
        if (spec?.runtime && spec.runtime !== 'dsh') { ctx.inputs.push({sessionId,text,attachments}); return true; }
        if(attachments?.some(a=>a.kind==='image') && !spec)return fail('图片输入没有固定模型 Spec','MODEL_CAPABILITY_UNAVAILABLE');if(spec)await this.ensureImageCapability(attachments,spec);
        ctx.inputs.push({sessionId,text,attachments}); return true;
      },
    };
    this.engine = new StudioEngine({rootDir:this.rootDir,agentSessions:bridge,attachments:options.services.attachments,llm:options.services.llm,execution:createDshExecutionBridge(options.services.agentPresets),runtimeCatalog:async()=>await this.runtimeCatalog(),runtime:{
      allowPresetSelection:true,allowExplicitConversationIds:true,
      assertAction:(data,type,payload) => this.assertAction(data,type,payload),
      replay:(_data,type,payload)=>{const id=toolId(payload);const old=id ? this.db().get<{hash:string;result:unknown}>('toolReceipt',id):undefined;if(!old)return undefined;if(old.hash!==digest({type,payload})) return fail('同一工具调用身份内容不同','OPERATION_CONFLICT');return {result:old.result};},
      isAbandoned:id => Boolean(this.store?.termination(id).abandonedAt),
      writeBriefFile:async (id,title,content) => { const file=await this.stageFile('brief',id,`# ${title}\n\n${content}\n`); this.stage(file); return file.absolutePath; },
      writeArtifactManifest:async (dir,paths,now) => { const clean=await resolveDeclaredArtifacts(dir,paths); const file=await this.stageFile('manifest',path.basename(dir),JSON.stringify({version:1,recordedAt:now,paths:clean}),clean); this.stage(file); },
      collectArtifacts:dir => this.collectArtifacts(dir),
      artifactFileInfo:(data,id,p) => this.artifactInfo(data,id,p),
      commit:(_sqlite,next,result,type,payload) => this.lifecycleCommit(next,result,type,payload),
    }});
    this.mediaTools = createMediaTools({ runtime: { credentials: options.services.credentials, llm: options.services.llm } });
    this.acp = options.acpManager ?? new AcpRuntimeManager({
      rootDir:this.rootDir,
      attachments:options.services.attachments,
      bootId:()=>this.bootId,
      onBindingUpdate:binding=>{ try { this.db().put('binding',binding.sessionId,binding); } catch { /* binding persistence is best effort here; next delivery retries */ } },
      onInputCut:inputId=>{ const s=this.store; if(!s) return; for(const input of s.outbox().filter(item=>item.inputId===inputId && item.status!=='cut')){ input.status='cut'; s.saveOutbox(input); } },
      onToolCall:(sessionId,name,args,callId)=>this.runMcpTool(sessionId,name,args,callId),
    });
  }
  private async runtimeCatalog():Promise<RuntimeCatalog>{ return this.acp ? await this.acp.runtimeCatalog() : {defaultRuntimeId:'dsh',runtimes:[{id:'dsh',name:'DSH',available:true,prepared:true}]}; }
  async runtimes():Promise<RuntimeCatalog>{ await this.init(); return await this.acp.runtimes(); }
  async prepareRuntime(runtime:string,confirmed:boolean):Promise<RuntimeInfo>{ await this.init(); return await this.acp.prepareRuntime(runtime,confirmed); }
  private db():RemoteRuntimeStore { if (!this.store) return fail('远端尚未初始化'); return this.store; }
  async init():Promise<void> {
    if (this.closed) return fail('远端运行时已关闭');
    if (!this.initializing) this.initializing=(async () => { this.store=new RemoteRuntimeStore(await this.engine.controlDatabase()); })();
    await this.initializing;
  }
  async saveUploadStream(stream:Readable):Promise<StoredUpload>{ await this.init(); return this.engine.saveUploadStream(stream); }
  close():void { if (this.closed) return; this.closed=true; this.acp?.dispose(); this.engine.close(); }
  private async serial<T>(work:()=>Promise<T>):Promise<T> { const run=this.pending.then(work,work); this.pending=run.then(()=>undefined,()=>undefined); return run; }
  async capabilities():Promise<RemoteCapabilities & {businessRevision:number}> {
    await this.init();
    const bindings=Object.values(this.db().list<RuntimeBinding>('binding')).filter(b=>!b.deleted && !this.db().termination(b.creationId).abandonedAt);
    const native=this.options.services.agents;
    let activeWork:boolean|null=false;
    for(const b of bindings){ if(this.db().termination(b.creationId).requestedAt){activeWork=null;break;}const a=this.live.get(b.sessionId)?.agent ?? native?.get?.(b.sessionId); if(!a) continue; if(a.status==='running' || a.inbox?.nextTurn?.length || a.inbox?.nextStep?.length){activeWork=true;break;} }
    if(this.db().outbox().some(x=>{const binding=this.db().binding(x.sessionId);return ['pending','sending','unknown'].includes(x.status) && !(binding?.deleted || (binding && this.db().termination(binding.creationId).abandonedAt));})) activeWork=true;
    const media=Object.values(this.db().list<{status:string;name?:string;error?:{code?:string}}>('mediaReceipt'));if(media.some(m=>m.status==='sending'))activeWork=true;else if(media.some(m=>mediaWorkUnknown(m)))activeWork=null;
    if(this.acp?.hasActiveWork()) activeWork=true;
    return {protocol:REMOTE_PROTOCOL_VERSION,version:REMOTE_RUNTIME_VERSION,deploymentId:this.db().deploymentId,hostHash:this.options.hostHash ?? 'unverified',nodeVersion:process.version,dshVersion:this.options.dshVersion,runtimeOnly:this.options.runtimeOnly ?? false,activeWork,businessRevision:Number(this.db().meta('businessRevision') ?? 0),bootId:this.bootId};
  }
  async snapshot(conversationId?:string):Promise<RemoteRuntimeSnapshot> {
    await this.init(); const data=await this.engine.snapshot(conversationId);
    if(conversationId && !data.conversations.some(c=>c.id===conversationId)) return fail('找不到目标对话','NOT_FOUND');
    data.activeConversationId=conversationId ?? null;
    data.pendingAttachments=data.pendingAttachments.filter(a=>a.conversationId===conversationId);
    const artifactRevisions:Record<string,Record<string,string>>={};
    for(const [creationId,artifacts] of Object.entries(data.artifacts ?? {})){
      const revisions:Record<string,string>={};
      for(const artifact of artifacts){try{revisions[artifact.path]=(await this.artifactInfo(data,creationId,artifact.path)).revision;}catch{/* changed or unavailable files need a refreshed visible index; no authorization is manufactured */}}
      artifactRevisions[creationId]=revisions;
    }
    return {data,artifactRevisions,revisions:this.db().list('revision'),terminations:this.db().list('termination'),deployments:Object.fromEntries(Object.entries(this.db().list<RuntimeDeployment>('deployment')).map(([id,d])=>[id,d.info])),deploymentId:this.db().deploymentId};
  }
  async modelConfig() {
    await this.init();
    return describeRemoteModelConfig({ settings:this.options.services.settings, credentials:this.options.services.credentials, llm:this.options.services.llm });
  }
  async configureModel(raw:unknown) {
    return this.serial(async()=>{
      await this.init();
      return applyRemoteModelConfig({ settings:this.options.services.settings, credentials:this.options.services.credentials, llm:this.options.services.llm }, raw);
    });
  }
  async setDefaultModel(raw:unknown) {
    return this.serial(async()=>{
      await this.init();
      return applyRemoteDefaultModel({ settings:this.options.services.settings, credentials:this.options.services.credentials, llm:this.options.services.llm }, raw);
    });
  }
  async operation(id:string):Promise<RemoteReceipt> {
    await this.init(); const op=this.db().operation(id); if(!op) return fail('找不到操作回执','NOT_FOUND');
    if(['unknown','prepared'].includes(op.receipt.status) && this.settleTerminatedDelivery(op))return structuredClone(op.receipt);
    if(op.receipt.status==='unknown' && ['creation.abandon','session.cancel','conversation.stop'].includes(op.command.action)){await this.reconcileStopCut(op);return structuredClone(op.receipt);}
    if(op.receipt.status==='unknown' || op.receipt.status==='prepared'){
      const inputs=this.db().outbox(id);
      for(const input of inputs){if(input.status!=='unknown' && input.status!=='sending')continue;const b=this.db().binding(input.sessionId);if(!b || b.deleted || b.archived || this.db().termination(b.creationId).requestedAt)continue;const agent=this.live.get(input.sessionId)?.agent ?? this.options.services.agents?.get?.(input.sessionId);if(agent && await this.accepted(agent,input)){input.status='admitted';this.db().saveOutbox(input);}}
      if(inputs.length && inputs.every(i=>i.status==='admitted')){op.receipt.status='admitted';delete op.receipt.error;this.db().saveOperation(op);}
    }
    return structuredClone(op.receipt);
  }
  /** Settle the CS delivery channel after explicit terminal disposition, never infer Native admission. */
  private settleTerminatedDelivery(op:RuntimeOperation):boolean {
    if(op.receipt.result===undefined)return false;
    const s=this.db(),inputs=s.outbox(op.command.operationId),cut=inputs.filter(i=>i.status==='cut');
    if(!cut.length || inputs.some(i=>!['cut','admitted'].includes(i.status)))return false;
    const bindings=cut.map(i=>s.binding(i.sessionId));
    if(bindings.some(b=>!b || !(b.deleted || s.termination(b.creationId).abandonedAt)))return false;
    const domainResult=op.receipt.result,base=domainResult && typeof domainResult==='object' && !Array.isArray(domainResult) ? domainResult : {domainResult};
    op.receipt={...op.receipt,status:'committed',result:{...base,deliveryTerminated:true,inputAcceptanceUnknown:true,terminationReason:bindings.some(b=>b?.deleted)?'deleted':'abandoned'}};
    delete op.receipt.error;s.saveOperation(op);return true;
  }
  private async reconcileStopCut(op:RuntimeOperation):Promise<void> {
    const s=this.db(),cut=s.get<RuntimeStopCut>('stopCut',op.command.operationId);if(!cut)return;
    const binding=s.binding(cut.sessionId),termination=s.termination(cut.creationId);
    if(!binding || binding.deleted || termination.epoch!==cut.epoch)return;
    const agent=this.live.get(cut.sessionId)?.agent ?? this.options.services.agents?.get?.(cut.sessionId);
    if(!agent || agent.status!=='idle' || typeof agent.session?.readEvents!=='function')return;
    try{if(String(agent.session.header?.id ?? agent.id)!==cut.sessionId || realpathSync(agent.session.header.cwd)!==binding.cwd)return;}catch{return;}
    const abandoning=op.command.action==='creation.abandon';
    if(!agent.inbox || (abandoning && (agent.inbox.nextTurn.length || agent.inbox.nextStep.length || !cut.queueClearReturned)))return;
    const events=await agent.session.readEvents(0);if(cut.openTurn && !events.slice(cut.beforeCount).some((e:any)=>e.type==='turn/end'))return;
    if(abandoning && (s.get('terminationOperation',cut.creationId)!==op.command.operationId || s.outbox().some(i=>i.sessionId===cut.sessionId && !['admitted','cut'].includes(i.status))))return;
    s.sqlite.transaction(()=>{if(s.termination(cut.creationId).epoch!==cut.epoch)return;if(abandoning)s.put('termination',cut.creationId,{...s.termination(cut.creationId),abandonedAt:new Date().toISOString(),externalWorkUnknown:true});op.receipt={...op.receipt,status:'committed',result:{stopped:true,abandoned:abandoning,externalWorkUnknown:true}};delete op.receipt.error;s.saveOperation(op);})();
  }
  ownsSession(sessionId:string,cwd?:string):boolean {
    const b=this.store?.binding(sessionId); if(!b || b.deleted || b.archived) return false;
    const acp=b.runtime && b.runtime!=='dsh';
    if(acp ? !b.runtimeReady : !b.nativeReady) return false;
    const termination=this.store?.termination(b.creationId); if(termination?.requestedAt || termination?.abandonedAt) return false;
    if(cwd){try{if(realpathSync(cwd)!==b.cwd)return false;}catch{return false;}}
    return b.cwd===path.join(this.rootDir,'sessions',sessionId);
  }
  assertToolSession(sessionId:string,cwd:string):void { if(!this.ownsSession(sessionId,cwd)) return fail('这个会话没有远端创作写权限','FORBIDDEN'); }
  /** Validate the actual public Agent composition, not merely a matching ID or cwd. */
  async assertToolAgent(agent:any):Promise<void> {
    await this.init();
    const sessionId=String(agent?.session?.header?.id ?? agent?.id ?? ''),cwd=agent?.session?.header?.cwd;
    if(!sessionId || typeof cwd!=='string')return fail('工具缺少公开 Agent 会话身份','FORBIDDEN');
    this.assertToolSession(sessionId,cwd);
    await this.checkNative(this.db().binding(sessionId)!,agent);
    this.assertToolSession(sessionId,cwd);
  }
  /** Paid media calls have a durable intent, not an exactly-once external API claim. */
  async runMediaTool(name:string,args:unknown,exec:any,run:()=>Promise<unknown>):Promise<unknown> {
    await this.init();
    const agent=exec?.agent,sessionId=String(agent?.session?.header?.id ?? agent?.id ?? ''),cwd=agent?.session?.header?.cwd;
    if(!sessionId || typeof cwd!=='string') return fail('媒体工具缺少公开会话身份','FORBIDDEN');
    await this.assertToolAgent(agent);
    if(typeof exec?.callId!=='string' || !exec.callId) return fail('媒体工具缺少稳定调用身份','TOOL_IDENTITY_REQUIRED');
    const s=this.db(),id=JSON.stringify([sessionId,name,exec.callId]),hash=digest(args),binding=s.binding(sessionId)!;
    const previous=s.get<{hash:string;status:string;result?:unknown}>('mediaReceipt',id);
    if(previous){if(previous.hash!==hash)return fail('同一媒体工具调用身份内容不同','OPERATION_CONFLICT');if(previous.status==='committed')return structuredClone(previous.result);return fail('媒体请求结果未知，不能重复发送付费请求','MEDIA_OPERATION_UNKNOWN');}
    const epoch=s.termination(binding.creationId).epoch;
    s.put('mediaReceipt',id,{hash,status:'sending',sessionId,name,callId:exec.callId,epoch,preparedAt:new Date().toISOString()});
    s.setMeta('businessRevision',String(Number(s.meta('businessRevision') ?? 0)+1));
    try{
      const result=await run();
      await this.assertToolAgent(agent);
      if(s.termination(binding.creationId).epoch!==epoch)return fail('迟到媒体结果被放弃请求隔离','FENCED');
      s.put('mediaReceipt',id,{hash,status:'committed',result,sessionId,name,epoch});return result;
    }catch(error){s.put('mediaReceipt',id,{hash,status:'unknown',sessionId,name,epoch,error:remoteFailure(error),externalWorkUnknown:true});throw error;}
  }
  private acpBinding(sessionId:string):RuntimeBinding {
    const b=this.db().binding(sessionId);
    if(!b || b.deleted || b.archived || (b.runtime ?? 'dsh')==='dsh') return fail('找不到这个 ACP 会话','NOT_FOUND');
    const t=this.db().termination(b.creationId); if(t.requestedAt || t.abandonedAt) return fail('会话已被终止或放弃','EXPIRED_EVENT');
    return b;
  }
  async sessionState(sessionId:string):Promise<any>{await this.init();this.acpBinding(sessionId);return await this.acp.sessionState(sessionId);}
  async sessionEvents(sessionId:string,beforeSeq?:number,maxMessages?:number):Promise<any>{await this.init();this.acpBinding(sessionId);return await this.acp.sessionEvents(sessionId,beforeSeq,maxMessages);}
  async *followSession(sessionId:string,signal?:AbortSignal):AsyncIterable<any>{await this.init();this.acpBinding(sessionId);yield* this.acp.sessionFollow(sessionId,signal);}
  async updateQueue(sessionId:string,itemId:string,action:{kind:'steer'|'remove'}):Promise<{accepted:true}>{await this.init();this.acpBinding(sessionId);return await this.acp.updateQueue(sessionId,itemId,action);}
  async *interactionStream(signal?:AbortSignal):AsyncIterable<any>{await this.init();yield* this.acp.interactionStream(signal);}
  async answerInteraction(eventId:string,outcome:unknown,decisionId:string):Promise<{settled:true}>{await this.init();return await this.acp.answerInteraction(eventId,outcome,decisionId);}
  async runMcpTool(sessionId:string,name:string,args:unknown,callId:string):Promise<unknown>{
    await this.init();
    const binding=this.acpBinding(sessionId);
    if(!binding.runtimeReady || !this.acp.hasLiveSession(sessionId)) return fail('ACP 会话当前未运行','INVALID_STATE');
    const payload:Record<string,unknown>={sessionId,_tool:{callId,operationId:JSON.stringify([sessionId,name,callId])}};
    const mediaTool=this.mediaTools.find(tool=>tool.name===name);
    if(name==='creator_studio_brief_save'){const input=record(args);payload.title=input.title;payload.content=input.content;}
    else if(name==='creator_studio_execution_complete'){const input=record(args);if(input.deliverables!==undefined)payload.deliverables=input.deliverables;}
    else if(mediaTool) return await this.runAcpMediaTool(binding,mediaTool,name,args,callId);
    else return fail('不支持的 Studio 工具','FORBIDDEN');
    const response=await this.engine.dispatch({type:name==='creator_studio_brief_save'?'brief.submit':'execution.complete',payload});
    return response.result;
  }
  /** Paid media calls from an ACP session use the same durable receipt/fencing semantics as native tools. */
  private async runAcpMediaTool(binding:RuntimeBinding,definition:any,name:string,args:unknown,callId:string):Promise<unknown>{
    const s=this.db(),sessionId=binding.sessionId,id=JSON.stringify([sessionId,name,callId]),hash=digest(args);
    const previous=s.get<{hash:string;status:string;result?:unknown}>('mediaReceipt',id);
    if(previous){if(previous.hash!==hash)return fail('同一媒体工具调用身份内容不同','OPERATION_CONFLICT');if(previous.status==='committed')return structuredClone(previous.result);return fail('媒体请求结果未知，不能重复发送付费请求','MEDIA_OPERATION_UNKNOWN');}
    const epoch=s.termination(binding.creationId).epoch;
    s.put('mediaReceipt',id,{hash,status:'sending',sessionId,name,callId,epoch,preparedAt:new Date().toISOString()});
    s.setMeta('businessRevision',String(Number(s.meta('businessRevision')??0)+1));
    try{
      const result=await definition.execute(args,{cwd:binding.cwd,callId,agent:{id:sessionId,session:{header:{id:sessionId,cwd:binding.cwd}}}});
      if(s.termination(binding.creationId).epoch!==epoch)return fail('迟到媒体结果被放弃请求隔离','FENCED');
      this.acpBinding(sessionId);
      s.put('mediaReceipt',id,{hash,status:'committed',result,sessionId,name,epoch});return result;
    }catch(error){s.put('mediaReceipt',id,{hash,status:'unknown',sessionId,name,epoch,error:remoteFailure(error),externalWorkUnknown:true});throw error;}
  }
  private pinnedCall(call:ConversationLaunchCall):ConversationLaunchCall {
    const deployment=this.db().get<RuntimeDeployment>('deployment',call.role.id);
    return structuredClone(deployment ? {...call,role:deployment.package.role,skills:deployment.package.skills} : call);
  }
  private async resolvePreset(requested?:string|null):Promise<string> {
    const p=this.options.services.agentPresets; if(typeof p?.resolve!=='function' || typeof p?.mount!=='function') return fail('远端 Agent preset 服务缺失','AGENT_PRESET_UNAVAILABLE');
    const preset=await p.resolve(requested || undefined); if(!preset?.id) return fail('远端 Agent preset 不可用','AGENT_PRESET_UNAVAILABLE'); return String(preset.id);
  }
  private resolveRoute(call:ConversationLaunchCall):{provider:string;model:string;reasoningEffort?:string} {
    const selected=call.provider && call.model ? call : this.options.services.agentDefaultModel?.currentSelection?.();
    if(!selected?.provider || !selected?.model) return fail('请在远端配置 Bot 模型或 DSH 默认模型','MODEL_UNAVAILABLE');
    return {provider:selected.provider,model:selected.model,...(selected.reasoningEffort ? {reasoningEffort:selected.reasoningEffort}: {})};
  }
  private routeForConversation(data:StudioData,conversation:any):{provider:string;model:string}|null {
    if(!conversation) return null;
    const binding=conversation.sessionId ? this.db().binding(conversation.sessionId):undefined;
    if(binding?.spec?.provider && binding.spec.model) return {provider:binding.spec.provider,model:binding.spec.model};
    const override=conversation.modelOverride;
    if(override?.mode==='custom' && override.model?.provider && override.model?.model) return override.model;
    if(override?.mode!=='default'){
      const bot=data.roles.find(r=>r.id===conversation.botId);
      if(bot?.model?.provider && bot?.model?.model) return bot.model;
    }
    const def=this.options.services.agentDefaultModel?.currentSelection?.();
    return def?.provider && def?.model ? {provider:def.provider,model:def.model}:null;
  }
  /** Model availability is part of remote admission: never create a doomed session or lose input. */
  private async assertModelAvailable(route:{provider:string;model:string}|null):Promise<void> {
    if(!route) return;
    const llm=this.options.services.llm;
    if(!llm || typeof llm.catalog!=='function') return;
    let catalog:any;
    try{catalog=await llm.catalog();}catch{return;}
    if(!catalog?.available) return;
    const provider=catalogProvidersOf(catalog).find((item:any)=>item?.id===route.provider);
    const inCatalog=Boolean(provider && (Array.isArray(provider.models) ? provider.models : []).some((model:any)=>model?.id===route.model));
    const routable=!Array.isArray(catalog.routableProviders) || catalog.routableProviders.includes(route.provider);
    const configured=remoteModelConfigured(this.options.services.settings,route.provider,route.model);
    // A default route is not automatically usable: DSH may still point at an unconfigured official provider.
    if((!inCatalog || !routable) && !configured) fail(`远端没有配置模型服务「${route.provider}」，无法使用模型 ${route.model}。请在远端 DSH 配置该模型与凭据，或为本会话选择远端可用的模型。`,'MODEL_PROVIDER_UNAVAILABLE');
  }
  private async ensureImageCapability(attachments:CreationAttachment[]|undefined,spec:ConversationLaunchCall):Promise<void> {
    if(!attachments?.some(a=>a.kind==='image'))return;
    const llm=this.options.services.nativeLlm;if(typeof llm?.resolveModelInfo!=='function')return fail('远端无法验证当前模型的图片输入能力','MODEL_CAPABILITY_UNAVAILABLE');
    const route=this.resolveRoute(spec);let info:{inputModalities?:readonly string[]};
    try{info=await llm.resolveModelInfo(route.provider,route.model);}catch{return fail('远端模型图片能力目录不可用','MODEL_CAPABILITY_UNAVAILABLE');}
    if(!Array.isArray(info?.inputModalities))return fail('当前模型未明确声明图片输入能力','MODEL_CAPABILITY_UNAVAILABLE');
    if(!info.inputModalities.includes('image'))return fail('当前模型不支持图片输入，请选择支持图片的远端模型','MODEL_IMAGE_UNAVAILABLE');
  }
  private assertAction(data:StudioData,type:string,payload:Record<string,unknown>):void {
    if(!this.store) return fail('远端控制表未就绪','FORBIDDEN');
    this.fileActionKey=toolId(payload) ?? this.context?.command.operationId;
    if(payload.sessionId){ const b=this.db().binding(String(payload.sessionId)); if(!b || b.deleted) return fail('会话没有持久创作归属','FORBIDDEN'); }
    const convo=data.conversations.find(c=>c.id===payload.conversationId || c.sessionId===payload.sessionId);
    const creation=data.creations.find(c=>c.id===payload.creationId || c.conversationId===convo?.id);
    if(creation){
      const t=this.db().termination(creation.id);
      if((t.requestedAt || t.abandonedAt) && !['conversation.archive','conversation.delete','conversation.restore'].includes(type)) return fail('创作已被放弃请求隔离','ABANDONED');
      const id=toolId(payload);
      if(id){ const captured=this.toolEpochs.get(id); if(captured===undefined) this.toolEpochs.set(id,t.epoch); else if(captured!==t.epoch) return fail('迟到工具已被隔离','FENCED'); }
    }
    if(['brief.submit','execution.complete','skill.agentSave'].includes(type) && !toolId(payload)) return fail('远端工具缺少稳定调用身份','TOOL_IDENTITY_REQUIRED');
    const ctx=toolId(payload) ? undefined:this.context;
    const key=ctx && resourceRevisionKey(ctx.command);if(key && ctx.command.action!=='conversation.create' && ctx.command.expectedRevision!==this.db().revision(key)) return fail('资源已更新，请刷新','REVISION_CONFLICT');
    if(ctx && creation && ctx.operation.epoch!==this.db().termination(creation.id).epoch) return fail('操作已被隔离','FENCED');
    if(type==='creation.execute' && !ctx?.briefChecked){ if(!creation?.brief) return fail('请先审阅已保存任务书'); const expected=ctx?.command.expectedBriefDigest ?? payload.expectedBriefDigest; if(expected!==briefDigest(creation.brief)) return fail('任务书已更新，请重新审阅','BRIEF_CONFLICT');if(ctx)ctx.briefChecked=true; }
    if(['conversation.chat','attachment.add','attachment.remove','attachment.clear','conversation.bot.set','conversation.model.set'].includes(type) && typeof payload.conversationId!=='string') return fail('远端写动作需要明确对话 ID','VALIDATION_ERROR');
  }
  private lifecycleCommit(next:StudioData,result:unknown,type:string,payload:Record<string,unknown>):void {
    const s=this.db();
    const selected=next.conversations.find(c=>c.id===payload.conversationId || c.sessionId===payload.sessionId);
    const creation=next.creations.find(c=>c.id===payload.creationId || c.conversationId===selected?.id);
    const fileKey=toolId(payload) ?? this.context?.command.operationId;
    const files=fileKey ? this.staged.get(fileKey) ?? []:[];
    for(const file of files) s.put('file',`${file.kind}:${file.key}`,file);
    if(fileKey)this.staged.delete(fileKey);
    if(selected) s.bump(`conversation:${selected.id}`); if(creation) s.bump(`creation:${creation.id}`);
    if(selected?.sessionId && ['conversation.archive','conversation.restore'].includes(type)){const binding=s.binding(selected.sessionId);if(binding)s.put('binding',binding.sessionId,{...binding,archived:Boolean(selected.archivedAt)});}
    s.setMeta('businessRevision',String(Number(s.meta('businessRevision') ?? 0)+1));
    if(type==='conversation.delete'){
      s.put('tombstone',`conversation:${String(payload.conversationId)}`,true);
      for(const b of Object.values(s.list<RuntimeBinding>('binding'))) if(b.conversationId===payload.conversationId){ s.put('binding',b.sessionId,{...b,deleted:true}); s.put('tombstone',`conversation:${b.conversationId}`,true); s.put('tombstone',`creation:${b.creationId}`,true);for(const input of s.outbox().filter(i=>i.sessionId===b.sessionId && i.status!=='admitted')){input.status='cut';s.saveOutbox(input);} }
    }
    const id=toolId(payload); if(id) s.put('toolReceipt',id,{result,type,hash:digest({type,payload})});
  }
  async action(raw:RemoteCommand):Promise<RemoteRuntimeResponse> {
    return this.serial(async()=>{
      await this.init(); const parsed=remoteCommandSchema.safeParse(raw); if(!parsed.success) return fail('远端动作格式不正确','VALIDATION_ERROR'); const command=parsed.data;
      if(!supported.has(command.action)) return fail('远端不支持这个用户动作','FORBIDDEN');
      const hash=digest(command),existing=this.db().operation(command.operationId);
      if(existing){ if(existing.hash!==hash) return fail('同一操作 ID 不能使用不同内容','OPERATION_CONFLICT'); return this.response(existing.receipt,command.conversationId); }
      const data=await this.engine.snapshot();
      const creation=data.creations.find(c=>c.id===command.creationId || c.conversationId===command.conversationId);
      const op:RuntimeOperation={command,hash,epoch:creation ? this.db().termination(creation.id).epoch : 0,receipt:{operationId:command.operationId,action:command.action,status:'prepared'}};
      this.db().saveOperation(op);
      try{
        this.validateCommand(data,command);
        const creation=command.creationId ? data.creations.find(c=>c.id===command.creationId):undefined;
        const conversation=data.conversations.find(c=>c.id===(command.conversationId ?? creation?.conversationId));
        const runtime=(conversation?.runtime ?? 'dsh') as ExecutionRuntimeId;
        if(runtime!=='dsh'){
          const info=(await this.acp.runtimeCatalog()).runtimes.find(item=>item.id===runtime);
          if(!info?.available) throw new AgentSessionError(info?.message || `${runtime} 运行时当前不可用，请先在远端配置页准备运行时。`,'RUNTIME_UNAVAILABLE');
        }else{
          if(command.action==='conversation.chat' || command.action==='creation.execute') await this.assertModelAvailable(this.routeForConversation(data,conversation));
          if(command.action==='conversation.chat' && command.conversationId){
            const binding=conversation?.sessionId ? this.db().binding(conversation.sessionId):undefined;
            if(binding && (binding.runtime ?? 'dsh')==='dsh'){const tray=(await this.engine.snapshot(command.conversationId)).pendingAttachments,ids=command.payload.attachmentIds;await this.ensureImageCapability(Array.isArray(ids)?tray.filter(a=>ids.includes(a.id)):tray,binding.spec);}
          }
        }
      }catch(error){op.receipt={...op.receipt,status:'rejected',error:remoteFailure(error)};this.db().saveOperation(op);return this.response(op.receipt,command.conversationId);}
      if(['creation.abandon','conversation.stop','session.cancel','session.queue.clear'].includes(command.action)){try{return await this.terminate(command,op,data);}catch(error){op.receipt={...op.receipt,status:'rejected',error:remoteFailure(error)};this.db().saveOperation(op);return this.response(op.receipt,command.conversationId);}}
      const ctx:ActionContext={command,operation:op,plans:new Map(),inputs:[],files:[]}; this.context=ctx;
      try{
        const {_tool:_untrustedTool,sessionId:_untrustedSession,...userPayload}=command.payload;
        const payload={...userPayload,...(command.action==='conversation.create' ? {reusePlaceholder:false}:{}),...(command.conversationId ? {conversationId:command.conversationId}:{}),...(command.creationId ? {creationId:command.creationId}:{}),...(command.expectedBriefDigest ? {expectedBriefDigest:command.expectedBriefDigest}:{})};
        const response=await this.engine.dispatch({type:command.action,payload},{commit:(_sqlite,next,result)=>{
          this.validateCommand(next,command,true);
          for(const [id,spec] of ctx.plans){
            const convo=next.conversations.find(c=>c.sessionId===id),c=next.creations.find(c=>c.conversationId===convo?.id);
            if(!convo || !c) return fail('计划会话没有唯一业务归属','CORRUPT_STATE');
            const previous=this.db().binding(id);
            this.db().put('binding',id,previous ?? {sessionId:id,conversationId:convo.id,creationId:c.id,cwd:path.join(this.rootDir,'sessions',id),spec,epoch:op.epoch,nativeReady:false,runtime:spec.runtime ?? 'dsh',...(spec.runtime && spec.runtime!=='dsh' ? {runtimeReady:false} : {})});
          }
          ctx.inputs.forEach((input,ordinal)=>this.db().addOutbox({...input,operationId:command.operationId,ordinal,inputId:`cs-${digest([this.db().deploymentId,this.db().sourceId,command.operationId,ordinal])}`,epoch:op.epoch,status:'pending',source:command.action==='creation.execute' ? 'creator-studio':'user'}));
          op.receipt={...op.receipt,status:ctx.inputs.length ? 'prepared':'committed',result}; this.db().saveOperation(op);
        }});
        this.context=undefined;
        if(ctx.inputs.length) await this.deliverOperation(op);
        if(response.viewUnavailable){op.receipt.viewUnavailable=true;this.db().saveOperation(op);}
        return this.response(op.receipt,command.conversationId);
      }catch(error){
        this.context=undefined;
        const committed=this.db().operation(command.operationId);
        if(committed && committed.receipt.result!==undefined){ op.receipt={...committed.receipt,status:'unknown',error:remoteFailure(error)}; }
        else op.receipt={...op.receipt,status:'rejected',error:remoteFailure(error)};
        this.db().saveOperation(op); return this.response(op.receipt,command.conversationId);
      }finally{this.context=undefined;}
    });
  }
  private validateCommand(data:StudioData,c:RemoteCommand,committing=false):void {
    if(c.payload.conversationId!==undefined && c.payload.conversationId!==c.conversationId)return fail('请求中的对话目标不一致','VALIDATION_ERROR');
    if(c.payload.creationId!==undefined && c.payload.creationId!==c.creationId)return fail('请求中的创作目标不一致','VALIDATION_ERROR');
    if(['creation.execute','creation.abandon'].includes(c.action) && !c.creationId)return fail('动作需要明确创作 ID','VALIDATION_ERROR');
    const key=resourceRevisionKey(c);
    if(key && this.db().get('tombstone',key) && !(committing && c.action==='conversation.delete')) return fail('目标已删除','NOT_FOUND');
    const convo=c.conversationId ? data.conversations.find(x=>x.id===c.conversationId):undefined;
    if(c.conversationId && !convo && !(c.action==='conversation.create' || (committing && c.action==='conversation.delete'))) return fail('找不到目标对话','NOT_FOUND');
    const creation=c.creationId ? data.creations.find(x=>x.id===c.creationId):undefined;
    if(c.creationId && !creation) return fail('找不到目标创作','NOT_FOUND');
    if(creation && c.conversationId && creation.conversationId!==c.conversationId) return fail('创作不属于目标对话','FORBIDDEN');
    if(key && c.action!=='conversation.create' && c.expectedRevision===undefined) return fail('远端写动作需要预期资源版本','VALIDATION_ERROR');
    if(key && !committing && c.action!=='conversation.create' && c.expectedRevision!==this.db().revision(key)) return fail('资源已更新，请刷新','REVISION_CONFLICT');
    if((c.action.startsWith('attachment.') || (c.action.startsWith('conversation.') && c.action!=='conversation.create')) && !c.conversationId) return fail('动作缺少明确对话 ID','VALIDATION_ERROR');
    if(convo?.sessionId){ const b=this.db().binding(convo.sessionId); if(b?.deleted) return fail('会话已退役','FORBIDDEN'); }
    if(!committing && c.action==='conversation.chat' && convo?.sessionId && this.db().outbox().some(i=>i.sessionId===convo.sessionId && ['pending','sending','unknown'].includes(i.status)))return fail('原输入结果未知，请先核对原操作','OPERATION_UNKNOWN');
  }
  private async response(receipt:RemoteReceipt,id?:string):Promise<RemoteRuntimeResponse> {
    try{return {receipt:structuredClone(receipt),snapshot:await this.snapshot(id)};}catch{return {receipt:{...structuredClone(receipt),viewUnavailable:true}};}
  }
  private nativeSkills(presetId:string):boolean {
    const entries=this.options.services.agentPresets?.inspectCompositions?.();
    return Array.isArray(entries) && entries.some((e:any)=>e.id===presetId && ['@deepseek-ai/dsh-skill-filesystem','@deepseek-ai/dsh-tool-skill'].every(n=>e.modules?.some((m:any)=>m.moduleName===n)));
  }
  private async native(binding:RuntimeBinding):Promise<any> {
    if(binding.deleted || binding.archived)return fail('已删除或归档的会话不能激活','FORBIDDEN');
    const s=this.db(),t=s.termination(binding.creationId); if(t.requestedAt || t.abandonedAt || t.epoch!==binding.epoch) return fail('会话激活已被隔离','FENCED');
    let handle=this.live.get(binding.sessionId);
    if(!handle){ const agent=this.options.services.agents?.get?.(binding.sessionId); if(agent) handle={agent}; }
    if(handle){ await this.checkNative(binding,handle.agent);if(!binding.nativeReady)this.db().put('binding',binding.sessionId,{...binding,nativeReady:true});this.live.set(binding.sessionId,handle);this.options.onAgent?.(handle.agent);return handle.agent; }
    const services=this.options.services, spec=binding.spec, preset=String(spec.agentPreset);
    if(typeof services.agents?.create!=='function') return fail('远端 Native Agent 服务缺失','MODEL_UNAVAILABLE');
    await mkdir(binding.cwd,{recursive:true});
    const cwd=await realpath(binding.cwd); if(cwd!==await realpath(path.join(this.rootDir,'sessions',binding.sessionId))) return fail('会话目录不匹配','FORBIDDEN');
    const nativeSkills=this.nativeSkills(preset); await syncBotSkills(cwd,nativeSkills ? spec.skills : []);
    const setup=async(agentCtx:any)=>{ await services.agentPresets.mount(agentCtx,preset); const system=agentCtx.get?.('systemPrompt') ?? agentCtx.systemPrompt; if(typeof system?.section!=='function') return fail('远端系统 Prompt 服务缺失','MODEL_UNAVAILABLE'); system.section({name:'creator-studio:session-context',order:450,text:buildBotConversationSystemPrompt({role:spec.role,skills:spec.skills,nativeSkills})}); };
    if(binding.nativeReady){
      // Cold resume is explicit and never substitutes another identity. A fenced session is never resumed.
      if(typeof services.agents.resume!=='function') return fail('远端无法恢复原会话','SESSION_RESUME_FAILED');
      handle=await services.agents.resume({resumeSessionId:binding.sessionId,setup,agentOptions:this.resolveRoute(spec)});
    }else{
      // Creation contains no greeting/followup: persistence of the binding precedes every input.
      if(s.get('nativeAttempt',binding.sessionId)) return fail('Native 创建已尝试但归属未知，需人工核对','NATIVE_CREATE_UNKNOWN');
      s.put('nativeAttempt',binding.sessionId,{attemptedAt:new Date().toISOString()});
      handle=await services.agents.create({sessionId:binding.sessionId,meta:{cwd,agentPreset:preset},agentOptions:this.resolveRoute(spec),setup});
    }
    const agent=handle?.agent; await this.checkNative(binding,agent);
    s.sqlite.transaction(()=>{ const current=s.binding(binding.sessionId); if(!current || current.deleted || s.termination(current.creationId).epoch!==binding.epoch) return fail('绑定提交已被隔离','FENCED'); s.put('binding',binding.sessionId,{...current,nativeReady:true}); })();
    this.live.set(binding.sessionId,handle); this.options.onAgent?.(agent); return agent;
  }
  private async checkNative(b:RuntimeBinding,a:any):Promise<void> {
    if(!a || String(a.session?.header?.id ?? a.id)!==b.sessionId) return fail('Native 返回了不同会话，需人工核对','SESSION_IDENTITY_CONFLICT');
    if(!a.session?.header?.cwd || await realpath(a.session.header.cwd)!==await realpath(b.cwd)) return fail('Native 会话目录偏离固定 Spec','SPEC_CONFLICT');
    const actual=a.model?.current?.(),expected=this.resolveRoute(b.spec);
    if(actual && (actual.provider!==expected.provider || actual.model!==expected.model || actual.reasoningEffort!==expected.reasoningEffort)) return fail('Native 模型偏离固定 Spec','SPEC_CONFLICT');
    if(a.session.header.agentPreset && a.session.header.agentPreset!==b.spec.agentPreset) return fail('Native preset 偏离固定 Spec','SPEC_CONFLICT');
  }
  private async content(input:RuntimeOutbox):Promise<any[]> {
    const content:any[]=[{type:'text',text:input.text}];
    for(const a of input.attachments ?? []) if(a.kind==='image' && a.image) content.push({type:'image',attachment:a.image,encodedBytes:Math.max(1,a.uploadBytes)}); else if(a.kind==='file' && a.file) content.push({type:'file',attachment:a.file});
    if(content.length>1){if(!this.options.services.attachments) return fail('远端附件服务缺失','ATTACHMENTS_UNAVAILABLE');return this.options.services.attachments.admitPromptContent(content);}return content;
  }
  private async accepted(agent:any,input:RuntimeOutbox):Promise<boolean> {
    const matches=(m:any)=>m?.id===input.inputId || m?.source?.rpcId===input.inputId;
    if([...(agent.inbox?.nextTurn ?? []),...(agent.inbox?.nextStep ?? [])].some(matches)) return true;
    if(typeof agent.session?.readEvents!=='function') return false;
    const events=await agent.session.readEvents(0);
    return events.some((e:any)=>e.type==='user/message' && (matches(e.data) || matches(e.data?.message))) || events.some((e:any)=>e.type==='agent/inbox/spliced' && e.data?.inserted?.some(matches));
  }
  private async deliverOperation(op:RuntimeOperation):Promise<void> {
    if(this.db().outbox(op.command.operationId).some(i=>i.status==='cut')){op.receipt={...op.receipt,status:'unknown',error:{code:'INPUT_CUT',message:'输入已被停止或删除请求隔离，不会重复投递'}};this.db().saveOperation(op);return;}
    for(const input of this.db().outbox(op.command.operationId)){
      if(input.status==='admitted' || input.status==='cut') continue;
      const b=this.db().binding(input.sessionId); if(!b) return fail('投递没有会话绑定','CORRUPT_STATE');
      if(this.db().termination(b.creationId).epoch!==input.epoch) return fail('投递已被隔离','FENCED');
      if(b.runtime && b.runtime!=='dsh'){
        if(input.status==='unknown' || input.status==='sending'){op.receipt.status='unknown';op.receipt.error=op.receipt.error ?? {code:'UNKNOWN_RESULT',message:'原 ACP 输入结果尚未确认，请先核对原操作。'};this.db().saveOperation(op);return;}
        input.status='sending';this.db().saveOutbox(input);
        try{await this.acp.enqueuePrompt(b,input);input.status='admitted';this.db().saveOutbox(input);}
        catch(error){input.status='unknown';this.db().saveOutbox(input);op.receipt={...op.receipt,status:'unknown',error:remoteFailure(error)};this.db().saveOperation(op);return;}
        continue;
      }
      const agent=await this.native(b);
      if(await this.accepted(agent,input)){input.status='admitted';this.db().saveOutbox(input);continue;}
      if(input.status==='unknown' || input.status==='sending'){op.receipt.status='unknown';this.db().saveOperation(op);return;}
      input.status='sending';this.db().saveOutbox(input);
      try{
        const content=await this.content(input);
        if(input.source==='user' && !input.attachments?.length){
          const controller=this.options.services.sessionController; if(typeof controller?.prompt!=='function') return fail('远端缺少持久输入准入服务','NATIVE_ADMISSION_UNAVAILABLE');
          const value=await controller.prompt({requestId:input.inputId,sessionId:input.sessionId,mode:'queue',content},new AbortController().signal);
          if(value?.accepted!==true) return fail('Native 未返回输入接受证据','NATIVE_ADMISSION_UNKNOWN');
        }else{
          agent.followup({id:input.inputId,role:'user',source:{kind:'creator-studio'},content});
          if(!await this.accepted(agent,input)) return fail('Host 输入缺少 Inbox/日志接受证据','NATIVE_ADMISSION_UNKNOWN');
        }
        input.status='admitted';this.db().saveOutbox(input);
      }catch(error){input.status='unknown';this.db().saveOutbox(input);op.receipt={...op.receipt,status:'unknown',error:remoteFailure(error)};this.db().saveOperation(op);return;}
    }
    op.receipt.status='admitted';delete op.receipt.error;this.db().saveOperation(op);
  }
  /** Explicit recovery only: read accepted identities; unknown internal deliveries are not repeated. */
  async recover(operationId:string):Promise<RemoteReceipt> { return this.serial(async()=>{await this.init();const op=this.db().operation(operationId);if(!op) return fail('找不到操作','NOT_FOUND');if(['committed','rejected'].includes(op.receipt.status))return structuredClone(op.receipt);if(['creation.abandon','conversation.stop','session.cancel','session.queue.clear'].includes(op.command.action))return (await this.terminate(op.command,op,await this.engine.snapshot())).receipt;await this.deliverOperation(op);return structuredClone(op.receipt);}); }
  private async terminate(command:RemoteCommand,op:RuntimeOperation,data:StudioData):Promise<RemoteRuntimeResponse> {
    const creation=data.creations.find(c=>c.id===command.creationId || c.conversationId===command.conversationId);
    const convo=data.conversations.find(c=>c.id===(command.conversationId ?? creation?.conversationId));
    if(!convo?.sessionId || !creation) return fail('目标没有可停止的创作');
    const abandoning=command.action==='creation.abandon';
    if(abandoning && creation.completedAt) return fail('已完成创作不能伪改为放弃');
    if(abandoning && command.payload.queue!=='discard' && command.payload.clearQueue!==true){op.receipt={...op.receipt,status:'rejected',error:{code:'VALIDATION_ERROR',message:'放弃必须明确选择丢弃待发送队列'}};this.db().saveOperation(op);return this.response(op.receipt,convo.id);}
    const s=this.db();
    if(abandoning) s.sqlite.transaction(()=>{const t=s.termination(creation.id),owner=s.get<string>('terminationOperation',creation.id);if(t.requestedAt && owner!==command.operationId)return fail('已有不同放弃操作正在结算','OPERATION_CONFLICT');if(!t.requestedAt){s.put('terminationOperation',creation.id,command.operationId);s.put('termination',creation.id,{...t,epoch:t.epoch+1,requestedAt:new Date().toISOString()});s.bump(`creation:${creation.id}`);}for(const input of s.outbox().filter(i=>i.sessionId===convo.sessionId && i.status!=='admitted')){input.status='cut';s.saveOutbox(input);}})();
    const acpBinding=s.binding(convo.sessionId);
    if(acpBinding?.runtime && acpBinding.runtime!=='dsh'){
      try{
        if(command.action==='session.queue.clear'){
          const result=await this.acp.clearQueue(convo.sessionId);
          op.receipt={...op.receipt,status:'committed',result};s.saveOperation(op);
        }else{
          const result=await this.acp.cancel(convo.sessionId,{clearQueue:abandoning});
          if(!result.stopped) throw new AgentSessionError('未确证 ACP 轮次停止，状态未知，请稍后核对。','ACP_STOP_UNKNOWN');
          if(abandoning) s.sqlite.transaction(()=>{const t=s.termination(creation.id);s.put('termination',creation.id,{...t,abandonedAt:new Date().toISOString(),externalWorkUnknown:true});})();
          op.receipt={...op.receipt,status:'committed',result:{stopped:true,abandoned:abandoning,externalWorkUnknown:true}};s.saveOperation(op);
        }
      }catch(error){op.receipt={...op.receipt,status:'unknown',error:remoteFailure(error)};s.saveOperation(op);}
      return this.response(op.receipt,convo.id);
    }
    try{
      const agent=this.live.get(convo.sessionId)?.agent ?? this.options.services.agents?.get?.(convo.sessionId);
      if(!agent || typeof agent.whenIdle!=='function' || typeof agent.session?.readEvents!=='function') return fail('无法确证 Native 停止，状态未知','NATIVE_STOP_UNKNOWN');
      const before=await agent.session.readEvents(0),beforeCount=before.length; const open=before.filter((e:any)=>e.type==='turn/start').length>before.filter((e:any)=>e.type==='turn/end').length;
      if(abandoning || command.action==='session.queue.clear'){ if(typeof agent.inbox?.clear!=='function') return fail('缺少公开队列清理能力','NATIVE_STOP_UNKNOWN');agent.inbox.clear(); }
      if(command.action==='session.queue.clear'){if(agent.inbox.nextTurn.length || agent.inbox.nextStep.length)return fail('队列清理未确证','NATIVE_STOP_UNKNOWN');op.receipt={...op.receipt,status:'committed',result:{queueCleared:true}};s.saveOperation(op);return this.response(op.receipt,convo.id);}
      s.put('stopCut',command.operationId,{sessionId:convo.sessionId,creationId:creation.id,epoch:s.termination(creation.id).epoch,beforeCount,openTurn:open,queueClearReturned:abandoning || (agent.inbox?.nextTurn?.length===0 && agent.inbox?.nextStep?.length===0)} satisfies RuntimeStopCut);
      const controller=this.options.services.sessionController; if(typeof controller?.cancel!=='function') return fail('缺少 Native 停止能力','NATIVE_STOP_UNKNOWN');
      await controller.cancel({sessionId:convo.sessionId});await agent.whenIdle();
      const after=await agent.session.readEvents(0);
      if(agent.status!=='idle' || (abandoning && (agent.inbox.nextTurn.length || agent.inbox.nextStep.length)) || (open && !after.slice(beforeCount).some((e:any)=>e.type==='turn/end'))) return fail('未确证目标轮次和队列结算','NATIVE_STOP_UNKNOWN');
      s.sqlite.transaction(()=>{if(abandoning){const t=s.termination(creation.id);s.put('termination',creation.id,{...t,abandonedAt:new Date().toISOString(),externalWorkUnknown:true});}op.receipt={...op.receipt,status:'committed',result:{stopped:true,abandoned:abandoning,externalWorkUnknown:true}};s.saveOperation(op);})();
    }catch(error){op.receipt={...op.receipt,status:'unknown',error:remoteFailure(error)};s.saveOperation(op);}
    return this.response(op.receipt,convo.id);
  }
  private stage(file:RuntimeFile):void {
    const bindings=Object.values(this.db().list<RuntimeBinding>('binding'));const b=bindings.find(b=>file.kind==='brief' ? b.creationId===file.key : b.sessionId===file.key);
    if(!b) return fail('文件没有持久会话归属','FORBIDDEN');
    if(!this.fileActionKey)return fail('文件缺少稳定操作身份','FORBIDDEN');
    const files=this.staged.get(this.fileActionKey) ?? [];files.push(file);this.staged.set(this.fileActionKey,files);
  }
  private async stageFile(kind:'brief'|'manifest',key:string,text:string,paths?:string[]):Promise<RuntimeFile> {
    const revision=createHash('sha256').update(text).digest('hex');const dir=path.join(this.rootDir,'remote-files',kind,key);
    await mkdir(dir,{recursive:true});const actual=await realpath(dir),root=await realpath(this.rootDir);
    if(!actual.startsWith(root+path.sep)) return fail('远端文件目录越界','FORBIDDEN');
    const absolutePath=path.join(actual,revision+(kind==='brief'?'.md':'.json'));
    try{await writeFile(absolutePath,text,{encoding:'utf8',flag:'wx',mode:0o600});}catch(error){if((error as NodeJS.ErrnoException).code!=='EEXIST') throw error; if(await readFile(absolutePath,'utf8')!==text) return fail('不可变文件摘要冲突','IO_ERROR');}
    return {kind,key,revision,absolutePath,...(paths ? {paths}: {})};
  }
  private async collectArtifacts(dir:string):Promise<CreationArtifact[]|undefined> {
    const file=this.store?.get<RuntimeFile>('file',`manifest:${path.basename(dir)}`); if(!file) return undefined;
    const artifacts:CreationArtifact[]=[];for(const p of file.paths ?? []){try{artifacts.push((await this.resolveFile(dir,p)).artifact);}catch{/* unavailable files are excluded, not manufactured */}}return artifacts;
  }
  private async resolveFile(dir:string,raw:string):Promise<{artifact:CreationArtifact;absolutePath:string}> {
    const p=normalizeArtifactPath(raw),root=await realpath(dir),target=await realpath(path.join(root,p));
    if(!target.startsWith(root+path.sep)) return fail('交付文件越出会话目录','FORBIDDEN');const info=await stat(target);if(!info.isFile()) return fail('交付不是常规文件','NOT_FOUND');
    return {absolutePath:target,artifact:{path:p,name:path.posix.basename(p),...classifyArtifact(p),bytes:info.size,source:'declared'}};
  }
  private async artifactInfo(data:StudioData,id:string,p:string,revision?:string):Promise<{artifact:CreationArtifact;absolutePath:string;revision:string}> {
    const c=data.creations.find(c=>c.id===id),convo=data.conversations.find(x=>x.id===c?.conversationId);
    if(!c || !convo) return fail('交付已不存在','NOT_FOUND'); if(!c.executedAt || !c.completedAt || convo.archivedAt || this.db().termination(id).requestedAt || !this.ownsSession(convo.sessionId)) return fail('交付当前不可读取','FORBIDDEN');
    const file=this.db().get<RuntimeFile>('file',`manifest:${convo.sessionId}`);
    if(!file || !file.paths?.includes(normalizeArtifactPath(p))) return fail('找不到已提交交付','NOT_FOUND');
    const info=await this.resolveFile(path.join(this.rootDir,'sessions',convo.sessionId),p),before=await stat(info.absolutePath);
    const hash=createHash('sha256');for await(const chunk of createReadStream(info.absolutePath))hash.update(chunk);
    const after=await stat(info.absolutePath);if(before.size!==after.size || before.mtimeMs!==after.mtimeMs)return fail('交付文件读取时发生变化，请刷新','REVISION_CONFLICT');
    const current=digest([file.revision,hash.digest('hex'),after.size]);
    if(revision && revision!==current) return fail('交付版本已更新','REVISION_CONFLICT');
    return {...info,revision:current};
  }
  async artifactFileInfo(id:string,p:string,revision?:string):Promise<{artifact:CreationArtifact;absolutePath:string;revision:string}> {await this.init();return this.artifactInfo(await this.engine.snapshot(),id,p,revision);}
  async deploy(pack:RemoteDeploymentPackage):Promise<RemoteDeploymentInfo> {
    return this.serial(async()=>{
      await this.init();if(!pack || typeof pack.sourceId!=='string' || !pack.sourceId.trim() || !pack.role || !Array.isArray(pack.skills)) return fail('部署包格式不正确','VALIDATION_ERROR');
      const bound=pack.role.skillIds.map(id=>{const skill=pack.skills.find(s=>s.id===id);if(!skill) return fail('部署缺少绑定 Skill','VALIDATION_ERROR');const files=stableSkillFiles(skill);if(!files) return fail('部署 Skill 没有 stable 版本','VALIDATION_ERROR');const prepared=prepareSkillFolder(files,skill.slug);if(prepared.slug!==skill.slug) return fail('Skill slug 不匹配','VALIDATION_ERROR');return structuredClone(skill);});
      if(new Set(bound.map(s=>s.slug)).size!==bound.length) return fail('绑定 Skill slug 冲突','VALIDATION_ERROR');
      const canonicalPack={sourceId:pack.sourceId,role:structuredClone(pack.role),skills:bound},hash=digest(canonicalPack);
      const existing=Object.values(this.db().list<RuntimeDeployment>('deployment')).find(d=>d.info.hash===hash);if(existing) return existing.info;
      let info:RemoteDeploymentInfo|undefined;
      const {id:_id,...role}=canonicalPack.role;
      await this.engine.dispatch({type:'role.save',payload:{...role,skillIds:[]}},{commit:(_sqlite,_next,result)=>{
        const roleId=(result as {roleId:string}).roleId;
        info={deploymentId:this.db().deploymentId,roleId,sourceRoleId:pack.role.id,sourceId:pack.sourceId,roleRevision:pack.role.revision,hash,createdAt:new Date().toISOString(),skills:bound.map(s=>({id:s.id,slug:s.slug,name:s.name,version:s.stableVersion,hash:digest(stableSkillFiles(s))}))};
        this.db().put('deployment',roleId,{info,package:canonicalPack});
      }});
      return info!;
    });
  }
}
