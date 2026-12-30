import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { join, basename } from 'node:path';
import { REMOTE_LOCAL_API, REMOTE_PREPARE_SERVER_STEPS, REMOTE_RUNTIME_VERSION, remoteCommandSchema, remoteHostSchema, remoteFailure } from '../../shared/remote';
import type { RemoteHostConfig, RemoteHostsView, RemoteSshConfigView, RemoteView, RemoteRuntimeSnapshot, RemoteCommand, RemoteReceipt, RemoteInteraction, RemoteEventFrame, RemoteCapabilities, LocalModelSource, RemoteModelConfigView, RemotePrepareProgress, RemotePrepareStepKey } from '../../shared/remote';
import type { StudioData } from '../../shared/types';
import { RemoteDshClient, RemoteClientError, validateRemoteUrl, type RemoteDshClientOptions } from './client';
import { RemoteConfigStore } from './config-store';
import { RemoteServiceManager, type RemotePrepareProgressEvent } from './service-manager';
import type { LoopbackTunnel } from './ssh';
import { discoverSshHosts } from './ssh-config';
const RECONNECT_DELAYS=[500,1000,2000,4000,8000,10000] as const;
const MAX_RECONNECT_ATTEMPTS=8;
const NO_RECONNECT_CODES=new Set(['AUTH_REQUIRED','INCOMPATIBLE','HOST_IDENTITY','INVALID_CONFIG','NOT_PREPARED','CONFIRMATION_REQUIRED']);
export interface RemoteCredentials { resolve(ref:string):Promise<{value:string}|null|undefined>; set(ref:string,value:string):unknown; unset(ref:string):unknown; }
type Client = Pick<RemoteDshClient,'connect'|'snapshot'|'action'|'operation'|'deploy'|'artifact'|'uploadAttachment'|'rpc'|'updateQueue'|'follow'|'events'|'answer'|'close'|'disconnect'|'generation'|'freshCapabilities'|'modelConfig'|'modelSync'|'modelDefault'|'runtimes'|'prepareRuntime'|'studioSessionState'|'studioSessionEvents'|'studioUpdateQueue'|'studioFollow'|'studioAnswer'>;
type Manager = Pick<RemoteServiceManager,'serviceInfo'|'openLoopbackTunnel'|'prepare'|'start'|'upgrade'|'closeLocal'> & Partial<Pick<RemoteServiceManager,'probeActiveWork'>>;
export interface LocalRemoteControllerOptions { stateDir:string; runtimeArchive:string; loadLocalData:()=>Promise<StudioData>; credentials?:RemoteCredentials; loadLocalModels?:()=>Promise<LocalModelSource[]>; readLocalModel?:(providerId:string,options?:{includeCredential?:boolean})=>Promise<{provider:Record<string,unknown>;credential?:{ref:string;value:string}}|null>; createClient?:(options:RemoteDshClientOptions)=>Client; createServiceManager?:(options:ConstructorParameters<typeof RemoteServiceManager>[0])=>Manager; }
interface OperationMeta { hash:string; hostId:string; resource:string; status:string; }
interface Decision { hash:string; status:'submitted'|'settled'|'unknown'; }
function canonical(value:unknown):unknown {
  if(Array.isArray(value))return value.map(canonical);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical((value as Record<string,unknown>)[key])]));
  return value;
}
const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
const fail=(code:string):never=>{throw new RemoteClientError(code);};
const id=(value:unknown):string=>typeof value==='string' && /^[A-Za-z0-9_.:-]{1,160}$/.test(value)?value:fail('VALIDATION_ERROR');
function idlePrepareProgress():RemotePrepareProgress{return {running:false,steps:{verify:{status:'pending'},node:{status:'pending'},upload:{status:'pending'},install:{status:'pending'}}};}
function prepareErrorMessage(error:unknown):string{return error instanceof Error && error.message ? error.message : '准备环境失败，请重试。';}
const modelId=(value:unknown):string=>typeof value==='string' && /^[A-Za-z0-9_.:@/-]{1,160}$/.test(value)?value:fail('VALIDATION_ERROR');
interface NativeQuestion {id:string;question:string;options?:Array<{label:string}>;multiSelect?:boolean;intent?:{kind?:string};}
function nativeQuestions(interaction:RemoteInteraction):NativeQuestion[]|null {
  if(interaction.event!=='user-questions/request')return null;
  const questions=interaction.request.questions;
  if(!Array.isArray(questions)||!questions.length||questions.length>100)return null;
  const ids=new Set<string>();
  for(const q of questions){
    if(!q||typeof q!=='object'||typeof q.id!=='string'||!q.id||typeof q.question!=='string'||!q.question||ids.has(q.id))return null;
    ids.add(q.id);
    if(q.multiSelect!==undefined&&typeof q.multiSelect!=='boolean')return null;
    if(q.options!==undefined&&(!Array.isArray(q.options)||q.options.some((o:unknown)=>!o||typeof o!=='object'||typeof (o as {label?:unknown}).label!=='string'||!(o as {label:string}).label)))return null;
  }
  return questions as NativeQuestion[];
}
function supportedInteraction(interaction:RemoteInteraction):boolean {
  if(interaction.event==='approval/request')return typeof interaction.request.toolName==='string'&&!!interaction.request.toolName;
  return nativeQuestions(interaction)!==null;
}
function validateNativeOutcome(interaction:RemoteInteraction,outcome:unknown):void {
  if(interaction.event==='approval/request'){
    if(typeof outcome!=='string'||!['allowed-once','rejected','cancelled','unavailable'].includes(outcome))fail('VALIDATION_ERROR');
    return;
  }
  const questions=nativeQuestions(interaction);
  if(!questions)fail('VALIDATION_ERROR');
  if(!outcome||typeof outcome!=='object'||Array.isArray(outcome)||Object.keys(outcome).some(k=>k!=='answers'))fail('VALIDATION_ERROR');
  const answers=(outcome as {answers?:unknown}).answers;
  if(!Array.isArray(answers)||answers.length!==questions!.length)fail('VALIDATION_ERROR');
  const seen=new Set<string>();
  for(const a of answers as Array<{id:string;selected:string[];custom?:string}>){
    if(!a||typeof a!=='object'||Object.keys(a).some(k=>!['id','selected','custom'].includes(k))||typeof a.id!=='string'||seen.has(a.id)||!Array.isArray(a.selected)||a.selected.some(s=>typeof s!=='string')||a.custom!==undefined&&typeof a.custom!=='string')fail('VALIDATION_ERROR');
    seen.add(a.id);const q=questions!.find(q=>q.id===a.id);
    if(!q||new Set(a.selected).size!==a.selected.length||a.selected.some(label=>!q.options?.some(o=>o.label===label)))fail('VALIDATION_ERROR');
    if(q!.multiSelect!==true&&(a.selected.length>1||a.selected.length&&a.custom?.trim()))fail('VALIDATION_ERROR');
    if(q!.intent?.kind==='approval'&&a.custom?.trim())fail('VALIDATION_ERROR');
  }
}
/** Local observation only; never initializes or writes the local Studio business database. */
export class LocalRemoteController {
  private readonly store:RemoteConfigStore; private client?:Client; private manager?:Manager; private managerArchiveHash?:string; private tunnel?:LoopbackTunnel;
  private view:RemoteView={host:null,phase:'unconfigured'}; private generation=0; private closed=false; private switching=false; private initializing?:Promise<void>;
  private operations:Record<string,OperationMeta>={}; private identities:Record<string,{deploymentId:string;hostHash?:string}>={}; private deploymentRefs:Record<string,{hostId:string;roleId:string;hash:string}>={}; private writes:Promise<unknown>=Promise.resolve(); private transitions:Promise<unknown>=Promise.resolve();
  private interactions=new Map<string,RemoteInteraction>(); private decisions=new Map<string,Decision>(); private observers=new Set<AbortController>(); private prepareState:RemotePrepareProgress=idlePrepareProgress();
  private autoReconnect=false; private reconnectAttempts=0; private reconnectTimer?:ReturnType<typeof setTimeout>; private reconnectScheduled=false; private muxReconnect?:{url:string;token:string;deploymentId:string;hostHash:string;hostId:string};
  private clientEpoch=0; private reconnectWaiters=new Set<{epoch:number;resolve:()=>void;reject:(error:Error)=>void}>(); private reconnectInProgress=false;
  constructor(private readonly options:LocalRemoteControllerOptions){this.store=new RemoteConfigStore(options.stateDir);}
  private assert(){if(this.closed)fail('CLOSED');}
  private async init(){this.assert();if(!this.initializing)this.initializing=(async()=>{const config=await this.store.load();this.view={host:config.host,phase:config.host?'disconnected':'unconfigured'};try{const text=await readFile(join(this.options.stateDir,'remote-control.json'),'utf8');if(Buffer.byteLength(text)>1024*1024)fail('CORRUPT_CONFIG');const parsed=JSON.parse(text);if(parsed.version!==1||!parsed.operations||typeof parsed.operations!=='object')fail('CORRUPT_CONFIG');for(const [key,v] of Object.entries(parsed.operations)){id(key);const m=v as OperationMeta;if(!m||Object.keys(m).some(k=>!['hash','hostId','resource','status'].includes(k))||!/^[a-f0-9]{64}$/.test(m.hash)||typeof m.hostId!=='string'||typeof m.resource!=='string'||!['submitted','unknown','prepared','admitted','committed','rejected'].includes(m.status))fail('CORRUPT_CONFIG');}for(const [key,v] of Object.entries(parsed.identities??{})){id(key);const identity=v as {deploymentId:string;hostHash?:string};if(!identity||Object.keys(identity).some(k=>!['deploymentId','hostHash'].includes(k))||typeof identity.deploymentId!=='string'||identity.hostHash!==undefined&&(typeof identity.hostHash!=='string'||!identity.hostHash))fail('CORRUPT_CONFIG');}for(const [key,v] of Object.entries(parsed.deploymentRefs??{})){id(key);const ref=v as {hostId:string;roleId:string;hash:string};if(!ref||Object.keys(ref).some(k=>!['hostId','roleId','hash'].includes(k))||typeof ref.hostId!=='string'||typeof ref.roleId!=='string'||!/^[a-f0-9]{64}$/.test(ref.hash))fail('CORRUPT_CONFIG');}this.operations=parsed.operations;this.identities=parsed.identities??{};this.deploymentRefs=parsed.deploymentRefs??{};}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw new RemoteClientError('CORRUPT_CONFIG');}})();await this.initializing;this.assert();}
  private persist(){const text=JSON.stringify({version:1,operations:this.operations,identities:this.identities,deploymentRefs:this.deploymentRefs});if(Buffer.byteLength(text)>1024*1024)return Promise.reject(new RemoteClientError('LIMIT'));const next=this.writes.then(async()=>{await mkdir(this.options.stateDir,{recursive:true,mode:0o700});const file=join(this.options.stateDir,'remote-control.json'),tmp=file+'.'+randomUUID()+'.tmp';await writeFile(tmp,text,{mode:0o600});await rename(tmp,file);});this.writes=next.catch(()=>{});return next;}
  private serial<T>(fn:()=>Promise<T>):Promise<T>{const next=this.transitions.then(fn,fn);this.transitions=next.catch(()=>{});return next;}
  async status():Promise<RemoteView>{await this.init();return structuredClone(this.view);}
  private unsettled(){return Object.values(this.operations).some(o=>!['admitted','committed','rejected'].includes(o.status));}
  private async activeWork():Promise<boolean|null>{try{if(!this.client)return null;const cap=await this.client.freshCapabilities();if(typeof cap.activeWork==='boolean')return cap.activeWork;const host=this.view.host;if(host?.mode==='managed'){const manager=this.manager??await this.getManager(host);if(typeof manager.probeActiveWork==='function')return await manager.probeActiveWork();}return null;}catch{return null;}}
  async saveHost(host:RemoteHostConfig,token?:string):Promise<RemoteView>{
    return this.serial(async()=>{
      await this.init(); this.switching=true;
      try {
        const parsed=remoteHostSchema.safeParse(host);
        if(!parsed.success||Object.keys(host).some(k=>!['id','name','mode','sshAlias','sshHost','sshUser','sshPort','sshIdentityFile','url','root','deploymentId'].includes(k)))fail('INVALID_CONFIG');
        if(parsed.data!.sshAlias?.startsWith('-'))fail('INVALID_CONFIG');
        if(host.url)validateRemoteUrl(host.url);
        const config=await this.store.load(), current=config.host;
        const same=!!current&&digest({...current,deploymentId:undefined})===digest({...parsed.data,deploymentId:undefined});
        if(current&&!same&&(this.unsettled()||(this.client||this.view.runtime)&&await this.activeWork()!==false))fail('INVALID_STATE');
        const safe:RemoteHostConfig={...parsed.data!,...(same&&current?.deploymentId?{deploymentId:current.deploymentId}:{})};
        // Pin immutable identity before changing the credential service.
        if(config.records[safe.id]?.host.deploymentId&&config.records[safe.id].host.deploymentId!==safe.deploymentId)fail('HOST_IDENTITY');
        const ref='CREATOR_STUDIO_REMOTE_'+digest(safe.id).slice(0,32).toUpperCase();
        let credentialRef=config.records[safe.id]?.credentialRef;
        if(token!==undefined){
          if(!this.options.credentials)fail('AUTH_REQUIRED');
          if(typeof token!=='string'||token.length>8192||/[\r\n]/.test(token))fail('INVALID_CONFIG');
          if(token){await this.options.credentials!.set(ref,token);credentialRef=ref;}
          else{await this.options.credentials!.unset(ref);credentialRef=undefined;}
        }
        this.autoReconnect=false;this.reconnectAttempts=0;this.assert(); await this.cleanup(); this.assert();
        const saved=await this.store.saveHost(safe,credentialRef); this.assert();
        this.view={host:saved.host,phase:'disconnected'}; return this.status();
      } finally {this.switching=false;}
    });
  }
  async hosts():Promise<RemoteHostsView>{
    return this.serial(async()=>{
      await this.init();
      const config=await this.store.load(),activeId=config.host?.id??null;
      const hosts=Object.values(config.records).filter(record=>!record.removedAt).map(record=>({host:structuredClone(record.host),active:record.host.id===activeId}));
      return {activeId,hosts};
    });
  }
  listHosts():Promise<RemoteHostsView>{return this.hosts();}
  async sshConfig():Promise<RemoteSshConfigView>{
    await this.init();
    return discoverSshHosts();
  }
  async activateHost(value:string):Promise<RemoteView>{
    return this.serial(async()=>{
      await this.init();
      const target=id(value),config=await this.store.load(),record=Object.hasOwn(config.records,target)?config.records[target]:undefined;
      if(!record||record.removedAt){fail('NOT_FOUND');return this.status();}
      if(this.unsettled())fail('INVALID_STATE');
      this.switching=true;
      try {
        this.autoReconnect=false;this.reconnectAttempts=0;await this.cleanup();
        this.assert();
        const credentialRef=record!.credentialRef??(config.host?.id===target?config.credentialRef:undefined);
        const saved=await this.store.saveHost(structuredClone(record!.host),credentialRef);
        this.assert();
        this.view={host:saved.host,phase:'disconnected'};
        return this.status();
      } finally {this.switching=false;}
    });
  }
  async removeHost(value:string):Promise<RemoteView>{
    return this.serial(async()=>{
      await this.init();
      const target=id(value),config=await this.store.load(),record=Object.hasOwn(config.records,target)?config.records[target]:undefined;
      if(!record||record.removedAt){fail('NOT_FOUND');return this.status();}
      if(this.unsettled())fail('INVALID_STATE');
      const active=config.host?.id===target||this.view.host?.id===target;
      this.switching=true;
      try {
        if(active){
          this.autoReconnect=false;this.reconnectAttempts=0;
          await this.cleanup();
          this.assert();
          try {await this.store.remove(target);}
          catch(error){this.view={...this.view,phase:'disconnected',capabilities:undefined};throw error;}
          this.assert();
          this.view={host:null,phase:'unconfigured'};
        } else {
          await this.store.remove(target);
          this.assert();
        }
        const ref=record!.credentialRef??(config.host?.id===target?config.credentialRef:undefined);
        if(ref&&this.options.credentials){
          try {
            const latest=await this.store.load();
            const used=latest.credentialRef===ref||Object.values(latest.records).some(item=>!item.removedAt&&item.credentialRef===ref);
            if(!used)await this.options.credentials.unset(ref);
          } catch {}
        }
        return this.status();
      } finally {this.switching=false;}
    });
  }
  private async getManager(host:RemoteHostConfig):Promise<Manager>{if(host.mode!=='managed')fail('INVALID_STATE');if(this.manager)return this.manager;const hash=createHash('sha256');for await(const chunk of createReadStream(this.options.runtimeArchive))hash.update(chunk);this.assert();this.managerArchiveHash=hash.digest('hex');return this.manager=(this.options.createServiceManager??(o=>new RemoteServiceManager(o)))({host,runtimeArchive:this.options.runtimeArchive,archiveHash:this.managerArchiveHash});}
  async connect(preserveObservation=false):Promise<RemoteView>{return this.serial(async()=>{await this.init();const config=await this.store.load();const host=config.host;if(!host)fail('INVALID_CONFIG');await this.cleanup(preserveObservation);const epoch=this.generation;const identity=this.identities[host!.id];const expectedDeployment=host!.deploymentId??identity?.deploymentId;this.view={host,phase:'connecting',runtime:this.view.runtime};let client:Client|undefined;let managedToken:string|undefined;try{let url=host!.url!;let token:()=>Promise<string>;if(host!.mode==='managed'){const manager=await this.getManager(host!);const info=await manager.serviceInfo();this.check(epoch);if(!info)fail('NOT_PREPARED');managedToken=info!.token;const tunnel=await manager.openLoopbackTunnel(info!.port);if(this.closed||epoch!==this.generation){await tunnel.close();this.check(epoch);}this.tunnel=tunnel;url=tunnel.url;let firstToken=true;token=async()=>{if(firstToken&&managedToken){firstToken=false;return managedToken;}const fresh=await manager.serviceInfo();if(!fresh)fail('AUTH_REQUIRED');return fresh!.token;};}else{const ref=config.credentialRef;token=async()=>{if(!ref||!this.options.credentials)fail('AUTH_REQUIRED');const hit=await this.options.credentials!.resolve(ref!);if(!hit?.value)fail('AUTH_REQUIRED');return hit!.value;};}client=(this.options.createClient??(o=>new RemoteDshClient(o)))({url,token,expectedDeploymentId:expectedDeployment,expectedHostHash:identity?.hostHash,onInvalidate:(error)=>{if(this.client===client&&this.canAutoReconnect()&&(error as RemoteClientError).code!=='CLOSED')this.scheduleReconnect();}});this.client=client;const cap=await client.connect();this.check(epoch);if(cap.runtimeOnly!==true||cap.protocol!==1||!cap.deploymentId)fail('INCOMPATIBLE');if(cap.deploymentId===(await this.store.load()).stableLocalSourceId)fail('HOST_IDENTITY');this.check(epoch);if(expectedDeployment&&cap.deploymentId!==expectedDeployment||identity?.hostHash&&identity.hostHash!==cap.hostHash)fail('HOST_IDENTITY');this.identities[host!.id]={deploymentId:cap.deploymentId,hostHash:cap.hostHash};await this.persist();this.check(epoch);this.muxReconnect=host!.mode==='managed'&&this.tunnel&&managedToken?{url:this.tunnel.url,token:managedToken,deploymentId:cap.deploymentId,hostHash:cap.hostHash,hostId:host!.id}:undefined;const saved=await this.store.saveHost({...host!,deploymentId:cap.deploymentId},config.credentialRef);this.check(epoch);this.view={host:saved.host,phase:cap.version===REMOTE_RUNTIME_VERSION?'ready':'needs-update',capabilities:cap,runtime:this.view.runtime};await this.snapshot();this.autoReconnect=true;this.reconnectAttempts=0;this.clientEpoch++;this.resolveReconnectWaiters();return this.status();}catch(e){this.muxReconnect=undefined;client?.close();if(this.client===client)this.client=undefined;await this.tunnel?.close();this.tunnel=undefined;if(!this.closed&&epoch===this.generation)this.view={...this.view,phase:(e as RemoteClientError).code==='AUTH_REQUIRED'?'auth-required':(e as RemoteClientError).code==='INCOMPATIBLE'?'incompatible':'error',message:remoteFailure(e).message};throw e;}});}
  private check(epoch:number){this.assert();if(epoch!==this.generation)fail('DISCONNECTED');}
  private canAutoReconnect():boolean{return this.autoReconnect&&!this.closed&&!this.switching;}
  private resolveReconnectWaiters():void{for(const waiter of [...this.reconnectWaiters]){if(waiter.epoch<this.clientEpoch){this.reconnectWaiters.delete(waiter);waiter.resolve();}}}
  private rejectReconnectWaiters(error:Error):void{for(const waiter of [...this.reconnectWaiters]){this.reconnectWaiters.delete(waiter);waiter.reject(error);}}
  private waitForClientAfter(epoch:number,signal?:AbortSignal):Promise<void>{
    if(this.clientEpoch>epoch)return Promise.resolve();
    if(signal?.aborted)return Promise.resolve();
    if(!this.canAutoReconnect())return Promise.reject(new RemoteClientError('DISCONNECTED'));
    return new Promise<void>((resolve,reject)=>{
      const done=()=>{this.reconnectWaiters.delete(waiter);signal?.removeEventListener('abort',onAbort);};
      const onAbort=()=>{done();resolve();};
      const waiter={epoch,resolve:()=>{done();resolve();},reject:(error:Error)=>{done();reject(error);}};
      signal?.addEventListener('abort',onAbort,{once:true});
      this.reconnectWaiters.add(waiter);
      this.scheduleReconnect();
    });
  }
  private scheduleReconnect():void {
    if(!this.autoReconnect||this.closed||this.switching||this.reconnectInProgress||this.reconnectScheduled||this.reconnectTimer)return;
    if(this.reconnectAttempts>=MAX_RECONNECT_ATTEMPTS){this.autoReconnect=false;this.rejectReconnectWaiters(new RemoteClientError('DISCONNECTED'));return;}
    const delay=RECONNECT_DELAYS[Math.min(this.reconnectAttempts,RECONNECT_DELAYS.length-1)];
    this.reconnectScheduled=true;
    this.reconnectTimer=setTimeout(()=>{this.reconnectTimer=undefined;void this.reconnectNow();},delay);
    this.reconnectTimer.unref?.();
  }
  private async reconnectNow():Promise<void> {
    if(this.reconnectInProgress)return;
    this.reconnectInProgress=true;
    try {
      this.reconnectScheduled=false;
      if(!this.autoReconnect||this.closed||this.switching||!this.view.host)return;
      this.reconnectAttempts++;
      try {
        if(await this.reconnectMux()){this.reconnectAttempts=0;return;}
      } catch {
        if(!this.autoReconnect||this.closed||this.switching)return;
      }
      try {await this.connect(true);this.reconnectAttempts=0;}
      catch(error){
        if(!this.autoReconnect||this.closed||this.switching)return;
        const code=(error as RemoteClientError).code;
        if(NO_RECONNECT_CODES.has(code)||this.reconnectAttempts>=MAX_RECONNECT_ATTEMPTS){this.autoReconnect=false;this.rejectReconnectWaiters(error instanceof Error?error:new RemoteClientError('DISCONNECTED'));const phase=code==='AUTH_REQUIRED'?'auth-required':code==='INCOMPATIBLE'?'incompatible':code==='DISCONNECTED'||code==='TIMEOUT'?'disconnected':'error';this.view={...this.view,phase,capabilities:undefined,message:remoteFailure(error as Error).message};return;}
        this.reconnectInProgress=false;
        this.scheduleReconnect();
      }
    } finally {this.reconnectInProgress=false;}
  }
  private async reconnectMux():Promise<boolean> {
    const saved=this.muxReconnect,host=this.view.host;
    if(!saved||!host||saved.hostId!==host.id||!this.tunnel||this.tunnel.url!==saved.url)return false;
    const generation=this.generation;
    this.interactions.clear();
    const previous=this.client;this.client=undefined;previous?.close();
    const client=(this.options.createClient??(o=>new RemoteDshClient(o)))({url:saved.url,token:async()=>saved.token,expectedDeploymentId:saved.deploymentId,expectedHostHash:saved.hostHash,onInvalidate:(error)=>{if(this.client===client&&this.canAutoReconnect()&&(error as RemoteClientError).code!=='CLOSED')this.scheduleReconnect();}});
    this.client=client;
    try {
      const cap=await client.connect();
      if(this.closed||generation!==this.generation){client.close();if(this.client===client)this.client=undefined;return true;}
      if(cap.runtimeOnly!==true||cap.protocol!==1||!cap.deploymentId)fail('INCOMPATIBLE');
      if(cap.deploymentId===(await this.store.load()).stableLocalSourceId)fail('HOST_IDENTITY');
      if(saved.deploymentId!==cap.deploymentId||saved.hostHash!==cap.hostHash)fail('HOST_IDENTITY');
      this.view={host,phase:cap.version===REMOTE_RUNTIME_VERSION?'ready':'needs-update',capabilities:cap,runtime:this.view.runtime};
      await this.snapshot();
      if(this.closed||generation!==this.generation){client.close();if(this.client===client)this.client=undefined;return true;}
      this.autoReconnect=true;
      this.clientEpoch++;
      this.resolveReconnectWaiters();
      return true;
    } catch(error) {
      client.close();
      if(this.client===client)this.client=undefined;
      throw error;
    }
  }
  private require(write=false):Client{this.assert();if(!this.client)fail('DISCONNECTED');if(write&&this.switching)fail('INVALID_STATE');if(write&&this.view.phase!=='ready')fail('INCOMPATIBLE');return this.client!;}
  async disconnect():Promise<RemoteView>{await this.init();this.autoReconnect=false;this.reconnectAttempts=0;await this.cleanup();await this.store.disconnect();this.view={...this.view,phase:this.view.host?'disconnected':'unconfigured',capabilities:undefined,message:'已断开观察；远端任务不会被取消。'};return this.status();}
  private async cleanup(preserveObservation=false){if(this.reconnectTimer){clearTimeout(this.reconnectTimer);this.reconnectTimer=undefined;}this.reconnectScheduled=false;if(!preserveObservation)this.rejectReconnectWaiters(new RemoteClientError('DISCONNECTED'));this.muxReconnect=undefined;++this.generation;if(!preserveObservation){for(const observer of this.observers)observer.abort();this.observers.clear();}this.interactions.clear();this.client?.close();this.client=undefined;const tunnel=this.tunnel;this.tunnel=undefined;const manager=this.manager;this.manager=undefined;await tunnel?.close();await manager?.closeLocal();}
  async close():Promise<void>{if(this.closed)return;this.closed=true;this.autoReconnect=false;this.reconnectAttempts=0;await this.cleanup();this.decisions.clear();await this.writes;}
  private async lifecycle(kind:'prepare'|'start'|'upgrade',confirmed:boolean,ignoreUnknown=false){
    return this.serial(async()=>{
      await this.init();if(confirmed!==true)fail('CONFIRMATION_REQUIRED');
      const host=this.view.host;if(!host)fail('INVALID_CONFIG');
      const epoch=this.generation,manager=await this.getManager(host!);
      if(kind==='prepare'){
        this.prepareState={running:true,startedAt:Date.now(),steps:{verify:{status:'pending'},node:{status:'pending'},upload:{status:'pending'},install:{status:'pending'}}};
        try {
          const prepared=await manager.prepare(true,(event:RemotePrepareProgressEvent)=>{
            this.prepareState={...this.prepareState,steps:{...this.prepareState.steps,[event.step]:{status:event.status,...(event.detail?{detail:event.detail}:{})}}};
          });
          if(prepared?.fresh===true && (this.identities[host!.id] || host!.deploymentId)){
            if(this.unsettled()) this.view.message='远端环境已重建，但仍有未结算的原操作；已保留旧主机身份锁，请先核对原操作。';
            else {
              const identity=this.identities[host!.id];
              delete this.identities[host!.id];
              try {
                await this.persist();
                await this.store.clearDeploymentIdentity(host!.id);
                this.check(epoch);
              } catch(e) {
                if(identity) this.identities[host!.id]=identity;
                await this.persist().catch(()=>{});
                throw e;
              }
            }
          }
          const steps={...this.prepareState.steps};
          for(const key of REMOTE_PREPARE_SERVER_STEPS)if(steps[key].status==='pending'||steps[key].status==='active')steps[key]={status:'done',detail:steps[key].detail??'已完成'};
          this.prepareState={...this.prepareState,running:false,finishedAt:Date.now(),steps};
        } catch(error){
          const steps={...this.prepareState.steps};
          const active=REMOTE_PREPARE_SERVER_STEPS.find(key=>steps[key].status==='active');
          const message=prepareErrorMessage(error);
          if(active)steps[active]={status:'error',detail:message};
          this.prepareState={...this.prepareState,running:false,finishedAt:Date.now(),error:message,steps};
          throw error;
        }
      }
      else if(kind==='start'){
        const service=await manager.start(true);
        this.view.serviceRunning=true;
        const identity=this.identities[host!.id];
        if(identity?.hostHash){
          const expectedDeployment=host!.deploymentId??identity.deploymentId;
          if(service&&expectedDeployment&&service.deploymentId!==expectedDeployment)fail('HOST_IDENTITY');
          const healthy=!!service&&service.version===REMOTE_RUNTIME_VERSION&&service.archiveHash===this.managerArchiveHash&&!!expectedDeployment&&service.deploymentId===expectedDeployment;
          if(healthy){
            this.identities[host!.id]={deploymentId:expectedDeployment!};
            try {await this.persist();this.check(epoch);}
            catch(e){this.identities[host!.id]=identity;throw e;}
          } else this.view.message='远端服务已启动，但目标健康身份尚未核验；原身份锁仍保留，请核验后重连。';
        }
      }
      else {
        const unsettled=this.unsettled();
        const active=unsettled?null:await this.activeWork();
        this.prepareState={running:true,startedAt:Date.now(),steps:{verify:{status:'pending'},node:{status:'pending'},upload:{status:'pending'},install:{status:'pending'}}};
        let result!:Awaited<ReturnType<Manager['upgrade']>>;
        try{
          result=await manager.upgrade(true,active,ignoreUnknown&&!unsettled&&active===null,(event:RemotePrepareProgressEvent)=>{
            this.prepareState={...this.prepareState,steps:{...this.prepareState.steps,[event.step]:{status:event.status,...(event.detail?{detail:event.detail}:{})}}};
          });
        }finally{
          this.prepareState={...this.prepareState,running:false,finishedAt:Date.now()};
        }
        this.check(epoch);this.view.upgradePending=result.deferred;
        const unknown=typeof result.reason==='string'&&(result.reason.includes('未知')||result.reason.includes('无法确认'));
        this.view.message=result.deferred?(unknown?'远端存在状态未知的任务，更新已延期；如确认没有需要保留的运行中任务，可在远端配置页选择忽略未知状态更新。':'远端存在运行中的任务，更新已延期；请等待任务结束后再检查。'):'更新完成，请重新连接。';
        if(!result.deferred){
          const service=result.service,identity=this.identities[host!.id];
          const expectedDeployment=host!.deploymentId??identity?.deploymentId;
          if(service&&expectedDeployment&&service.deploymentId!==expectedDeployment)fail('HOST_IDENTITY');
          const healthy=!!service&&service.version===REMOTE_RUNTIME_VERSION&&service.archiveHash===this.managerArchiveHash&&!!expectedDeployment&&service.deploymentId===expectedDeployment;
          if(healthy){
            // An explicitly confirmed, healthy replacement may change host.js hash.
            // Preserve deployment and all operation/tombstone namespaces; only release the old hash pin.
            this.identities[host!.id]={deploymentId:expectedDeployment!};
            try {await this.persist();this.check(epoch);}
            catch(e){if(identity)this.identities[host!.id]=identity;else delete this.identities[host!.id];throw e;}
          } else this.view.message='更新返回，但目标健康身份尚未核验；原身份锁仍保留，请核验后重连。';
        }
      }
      this.check(epoch);
      if(kind==='upgrade'&&!this.view.upgradePending){this.autoReconnect=false;this.reconnectAttempts=0;await this.cleanup();this.view={...this.view,phase:'disconnected',capabilities:undefined};}
      return this.status();
    });
  }
  prepare(confirmed:boolean){return this.lifecycle('prepare',confirmed);} start(confirmed:boolean){return this.lifecycle('start',confirmed);} upgrade(confirmed:boolean,ignoreUnknown=false){return this.lifecycle('upgrade',confirmed,ignoreUnknown);}
  prepareProgress():RemotePrepareProgress{this.assert();return structuredClone(this.prepareState);}
  async deploySources(){await this.init();try{return (await this.options.loadLocalData()).roles.map(({id,name,revision})=>({id,name,revision}));}catch{throw new RemoteClientError('LOCAL_SOURCE_UNAVAILABLE');}}
  sources(){return this.deploySources();}
  async deploy(roleId:string){await this.init();const client=this.require(true),epoch=this.generation;let data:StudioData;try{data=await this.options.loadLocalData();}catch{throw new RemoteClientError('LOCAL_SOURCE_UNAVAILABLE');}const role=data.roles.find(r=>r.id===id(roleId));if(!role)fail('NOT_FOUND');const skills=role!.skillIds.map(skillId=>{const skill=data.skills.find(s=>s.id===skillId);const stable=skill?.versions.find(v=>v.version===skill.stableVersion);if(!skill||!stable)fail('INVALID_STATE');return {...structuredClone(skill!),draftFiles:structuredClone(stable!.files),versions:[structuredClone(stable!)],stableHistory:[skill!.stableVersion]};});const config=await this.store.load();this.check(epoch);const result=await client.deploy({sourceId:config.stableLocalSourceId,role:structuredClone(role!),skills});this.check(epoch);if(result.snapshot)this.accept(result.snapshot,epoch);if(result.viewUnavailable)this.view.message='部署已提交，快照暂不可用；请重新读取，不要重复部署。';this.deploymentRefs[result.deployment.roleId]={hostId:this.view.host!.id,roleId:result.deployment.roleId,hash:result.deployment.hash};await this.persist().catch(()=>{this.view.message='部署已提交，本地回执存储暂不可用；请重新读取，不要重复部署。';});return result;}
  private accept(snapshot:RemoteRuntimeSnapshot,epoch:number){this.check(epoch);if(snapshot.deploymentId!==this.view.host?.deploymentId)fail('HOST_IDENTITY');this.view.runtime=structuredClone(snapshot);}
  async snapshot(conversationId?:string){await this.init();const epoch=this.generation;const snapshot=await this.require().snapshot(conversationId===undefined?undefined:id(conversationId));this.accept(snapshot,epoch);return structuredClone(snapshot);}
  async modelSources():Promise<LocalModelSource[]>{await this.init();if(!this.options.loadLocalModels)fail('MODEL_SYNC_UNAVAILABLE');return this.options.loadLocalModels!();}
  async modelConfig():Promise<RemoteModelConfigView>{await this.init();const epoch=this.generation;const value=await this.require(true).modelConfig() as RemoteModelConfigView;this.check(epoch);return value;}
  async syncModel(providerIdValue:string,includeCredential=true):Promise<RemoteModelConfigView>{await this.init();const providerId=id(providerIdValue);if(!this.options.readLocalModel)fail('LOCAL_MODEL_SOURCE_UNAVAILABLE');const local=await this.options.readLocalModel!(providerId,{includeCredential});if(!local)throw Object.assign(new Error('本机没有可同步的模型配置。'),{code:'LOCAL_MODEL_SOURCE_UNAVAILABLE'});const epoch=this.generation;const value=await this.require(true).modelSync({providerId,provider:local.provider,...(includeCredential&&local.credential?{credential:local.credential}:{})}) as RemoteModelConfigView;this.check(epoch);return value;}
  async setDefaultModel(providerValue:string,modelValue:string):Promise<RemoteModelConfigView>{await this.init();const provider=id(providerValue),model=modelId(modelValue);const epoch=this.generation;const value=await this.require(true).modelDefault({provider,model}) as RemoteModelConfigView;this.check(epoch);return value;}
  async action(input:RemoteCommand){
    await this.init();
    const parsed=remoteCommandSchema.safeParse(input);if(!parsed.success)fail('VALIDATION_ERROR');
    const command=parsed.data!,client=this.require(true),epoch=this.generation;
    const hash=digest(command),resource=command.conversationId??this.view.runtime?.data.creations.find(c=>c.id===command.creationId)?.conversationId??command.creationId??'global',hostId=this.view.host!.id;
    const old=this.operations[command.operationId];
    if(!old&&Object.keys(this.operations).length>=4096)fail('LIMIT');
    if(old){if(old.hash!==hash||old.hostId!==hostId)fail('OPERATION_CONFLICT');return {receipt:await this.operation(command.operationId)};}
    if(Object.values(this.operations).some(o=>o.hostId===hostId&&o.resource===resource&&!['admitted','committed','rejected'].includes(o.status))){
      // A human may fence or discard an uncertain first input, never resend it.
      if(!['session.cancel','session.queue.clear','creation.abandon','conversation.stop'].includes(command.action))fail('UNKNOWN_RESULT');
      if((!command.conversationId&&!command.creationId)||command.expectedRevision===undefined)fail('VALIDATION_ERROR');
    }
    this.operations[command.operationId]={hash,hostId,resource,status:'submitted'};
    await this.persist(); // No Native write until the immutable recovery target is durable.
    let result;
    try {this.check(epoch);result=await client.action(command);this.check(epoch);}
    catch(e){this.operations[command.operationId].status='unknown';await this.persist();throw e;}
    this.operations[command.operationId].status=result.receipt.status;
    try {await this.persist();}
    catch {this.check(epoch);result.receipt.viewUnavailable=true;this.view.message='远端操作已返回回执，本地恢复记录暂不可用；请查询原操作，不要重发。';}
    this.check(epoch);
    if(result.snapshot){
      try {this.accept(result.snapshot,epoch);}
      catch {result.receipt.viewUnavailable=true;delete result.snapshot;this.view.message='远端操作已返回回执，快照暂不可用；请重新读取。';}
    }
    return result;
  }
  async operation(operationId:string):Promise<RemoteReceipt>{await this.init();id(operationId);const meta=this.operations[operationId];if(meta&&meta.hostId!==this.view.host?.id)fail('HOST_IDENTITY');const epoch=this.generation;const receipt=await this.require().operation(operationId);this.check(epoch);if(meta){meta.status=receipt.status;await this.persist();}return receipt;}
  // Read-only observation validates against the last confirmed runtime snapshot;
  // unknown sessions fall back to a fresh snapshot, while writes always refresh.
  private async owned(sessionId:string,write=false){id(sessionId);let snapshot:RemoteRuntimeSnapshot|undefined=!write&&this.view.runtime?this.view.runtime:undefined;let conversation=snapshot?.data.conversations.find(c=>c.sessionId===sessionId);if(!conversation){snapshot=await this.snapshot();conversation=snapshot.data.conversations.find(c=>c.sessionId===sessionId);}if(!conversation)fail('NOT_FOUND');const creation=snapshot!.data.creations.find(c=>c.conversationId===conversation!.id);const term=creation?snapshot!.terminations[creation.id]:undefined;if(term?.requestedAt||term?.abandonedAt||write&&conversation!.archivedAt)fail('EXPIRED_EVENT');return conversation!;}
  async sessionState(sessionId:string){const conversation=await this.owned(sessionId);const epoch=this.generation;const result=(conversation.runtime ?? 'dsh')!=='dsh' ? await this.require().studioSessionState(sessionId) : await this.require().rpc('session/state',{sessionId});this.check(epoch);return result;}
  async readSession(sessionId:string,beforeSeq?:number,maxMessages?:number){const conversation=await this.owned(sessionId);for(const value of [beforeSeq,maxMessages])if(value!==undefined&&(!Number.isSafeInteger(value)||value<0))fail('VALIDATION_ERROR');if(maxMessages!==undefined&&maxMessages>1000)fail('LIMIT');const epoch=this.generation;const result=(conversation.runtime ?? 'dsh')!=='dsh' ? await this.require().studioSessionEvents(sessionId,beforeSeq,maxMessages) : await this.require().rpc('session/events',{address:{kind:'session',sessionId},...(beforeSeq===undefined?{}:{beforeSeq}),...(maxMessages===undefined?{}:{maxMessages})});this.check(epoch);return result;}
  async updateQueue(sessionId:string,itemId:string,action:{kind:'steer'|'remove'}){await this.init();id(sessionId);id(itemId);if(!action||!['steer','remove'].includes(action.kind))fail('VALIDATION_ERROR');const epoch=this.generation;const conversation=await this.owned(sessionId,true);this.check(epoch);const result=(conversation.runtime ?? 'dsh')!=='dsh' ? await this.require().studioUpdateQueue(sessionId,itemId,action) : await this.require().updateQueue(sessionId,itemId,action);this.check(epoch);return result;}
  async runtimes(){await this.init();const epoch=this.generation;const result=await this.require().runtimes();this.check(epoch);return result;}
  async prepareRuntime(runtime:string){await this.init();if(typeof runtime!=='string'||!runtime)return fail('VALIDATION_ERROR');const epoch=this.generation;const result=await this.require().prepareRuntime(runtime);this.check(epoch);return result;}
  async *follow(sessionId:string,signal?:AbortSignal):AsyncIterable<unknown>{
    const observer=this.observer(signal);
    try {
      if(observer.signal.aborted)return;
      while(!observer.signal.aborted){
        const clientEpoch=this.clientEpoch,epoch=this.generation;
        try {await this.owned(sessionId);}
        catch(error){
          if(observer.signal.aborted)return;
          if(error instanceof RemoteClientError&&['DISCONNECTED','CLOSED'].includes(error.code)&&this.canAutoReconnect()){await this.waitForClientAfter(clientEpoch,observer.signal);continue;}
          throw error;
        }
        try {
          const conversation=await this.owned(sessionId);this.check(epoch);
          const source=(conversation.runtime ?? 'dsh')!=='dsh' ? this.require().studioFollow(sessionId,observer.signal) : this.require().follow(sessionId,observer.signal);
          for await(const frame of source){
            this.check(epoch);await this.owned(sessionId);this.check(epoch);yield frame;
          }
          return;
        } catch(error){
          if(observer.signal.aborted)return;
          if(!(error instanceof RemoteClientError)||!['DISCONNECTED','CLOSED'].includes(error.code))throw error;
        }
        if(observer.signal.aborted)return;
        if(!this.canAutoReconnect())throw new RemoteClientError('DISCONNECTED');
        await this.waitForClientAfter(clientEpoch,observer.signal);
      }
    } finally {observer.abort();this.observers.delete(observer);}
  }
  private observer(signal?:AbortSignal){const controller=new AbortController();this.observers.add(controller);if(signal?.aborted)controller.abort();else signal?.addEventListener('abort',()=>controller.abort(),{once:true,signal:controller.signal});return controller;}
  async *events(signal?:AbortSignal):AsyncIterable<RemoteEventFrame>{
    await this.init();const observer=this.observer(signal);
    try {
      while(!observer.signal.aborted){
        const epoch=this.generation,clientEpoch=this.clientEpoch;
        let client:Client;
        try {client=this.require();}
        catch(error){
          if(observer.signal.aborted)return;
          if(!(error instanceof RemoteClientError)||!['DISCONNECTED','CLOSED'].includes(error.code)||!this.canAutoReconnect())throw error;
          this.scheduleReconnect();
          yield {type:'reconnecting',generation:this.generation,message:'远端观察暂时中断，正在自动重新连接…'};
          try {await this.waitForClientAfter(clientEpoch,observer.signal);}
          catch(failure){
            if(observer.signal.aborted)return;
            if(!this.canAutoReconnect()){const message=failure instanceof Error&&failure.message?failure.message:'观察连接已断开；远端任务状态未知，请重新连接。';this.view={...this.view,phase:'disconnected',capabilities:undefined,message};yield {type:'disconnected',generation:this.generation,message};return;}
            throw failure;
          }
          continue;
        }
        try {
          for await(const frame of client.events(observer.signal)){
            this.check(epoch);
            if(frame.type==='disconnected'){this.interactions.clear();break;}
            if(frame.type==='interaction'){
              if(!supportedInteraction(frame.interaction))continue;
              try{await this.owned(frame.interaction.agentId,true);}catch{continue;}
              if(frame.interaction.bootId!==this.view.capabilities?.bootId)continue;
              this.check(epoch);
              if(this.interactions.size>=1024)fail('LIMIT');
              this.interactions.set(frame.interaction.eventId,structuredClone(frame.interaction));
              yield frame;
            } else if(frame.type==='cancel'){
              if(this.interactions.delete(frame.eventId))yield frame;
            } else yield frame;
          }
        } catch(error){
          if(observer.signal.aborted)return;
          if(!(error instanceof RemoteClientError)||!['DISCONNECTED','CLOSED'].includes(error.code))throw error;
        }
        if(observer.signal.aborted)return;
        if(this.canAutoReconnect()){
          this.scheduleReconnect();
          yield {type:'reconnecting',generation:this.generation,message:'远端观察暂时中断，正在自动重新连接…'};
          try {await this.waitForClientAfter(clientEpoch,observer.signal);}
          catch(failure){
            if(observer.signal.aborted)return;
            if(!this.canAutoReconnect()){const message=failure instanceof Error&&failure.message?failure.message:'观察连接已断开；远端任务状态未知，请重新连接。';this.view={...this.view,phase:'disconnected',capabilities:undefined,message};yield {type:'disconnected',generation:this.generation,message};return;}
            throw failure;
          }
          continue;
        }
        const message='观察连接已断开；远端任务状态未知，请重新连接。';
        this.view={...this.view,phase:'disconnected',capabilities:undefined,message};
        yield {type:'disconnected',generation:this.generation,message};
        return;
      }
    } finally {observer.abort();this.observers.delete(observer);}
  }
  /** Decisions contain hashes only, in memory: restart requires fresh pending events; unknown is never replayed. */
  async answer(eventId:string,outcome:unknown,decisionId:string){await this.init();id(eventId);id(decisionId);const interaction=this.interactions.get(eventId);if(!interaction)fail('EXPIRED_EVENT');validateNativeOutcome(interaction!,outcome);await this.owned(interaction!.agentId,true);const cap=await this.require().freshCapabilities();await this.owned(interaction!.agentId,true);if(cap?.bootId!==interaction!.bootId||interaction!.generation!==this.require().generation)fail('EXPIRED_EVENT');const key=digest([this.view.host?.deploymentId,interaction!.bootId,eventId,digest(interaction!.request)]),hash=digest([decisionId,outcome]),previous=this.decisions.get(key);if(previous){if(previous.hash!==hash)fail('OPERATION_CONFLICT');if(previous.status==='settled')return {settled:true};fail('UNKNOWN_RESULT');}if(this.decisions.size>=1024)fail('LIMIT');this.decisions.set(key,{hash,status:'submitted'});try{const client=this.require(true);const result=interaction!.source==='studio' ? await client.studioAnswer(eventId,outcome,decisionId) : await client.answer(eventId,{kind:'result',value:outcome},decisionId);this.decisions.set(key,{hash,status:'settled'});return result;}catch(e){this.decisions.set(key,{hash,status:'unknown'});throw e;}}
  async uploadAttachment(stream:IncomingMessage){await this.init();const epoch=this.generation;const result=await this.require(true).uploadAttachment(stream);this.check(epoch);return result;}
  async artifact(creationId:string,path:string,revision?:string|number){id(creationId);if(typeof path!=='string'||!path||path.length>500||path.startsWith('/')||path.includes(String.fromCharCode(92))||path.split('/').includes('..')||/[\0\r\n]/.test(path))fail('VALIDATION_ERROR');const snapshot=await this.snapshot(),creation=snapshot.data.creations.find(c=>c.id===creationId),conversation=snapshot.data.conversations.find(c=>c.id===creation?.conversationId);if(!creation||!conversation||conversation.archivedAt||!creation.executedAt||!creation.completedAt||snapshot.terminations[creation.id]?.requestedAt||snapshot.terminations[creation.id]?.abandonedAt)fail('NOT_FOUND');const epoch=this.generation;const result=await this.require().artifact(creationId,path,revision);this.check(epoch);return result;}
}

export interface RemoteControlConnection { admit(req:IncomingMessage):Promise<{peer:{principal:{kind:string}}}|{rejection:unknown}>|{peer:{principal:{kind:string}}}|{rejection:unknown}; }
function json(res:ServerResponse,status:number,value:unknown){const text=JSON.stringify(value);res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(text);}
async function body(req:IncomingMessage):Promise<Record<string,unknown>>{let bytes=0;const chunks:Buffer[]=[];for await(const chunk of req){const b=Buffer.from(chunk);bytes+=b.length;if(bytes>32*1024*1024)fail('PAYLOAD_TOO_LARGE');chunks.push(b);}try{const v=JSON.parse(Buffer.concat(chunks).toString());if(!v||typeof v!=='object'||Array.isArray(v))fail('INVALID_JSON');return v as Record<string,unknown>;}catch{return fail('INVALID_JSON');}}
async function sse(req:IncomingMessage,res:ServerResponse,source:(signal:AbortSignal)=>AsyncIterable<unknown>){
  const abort=new AbortController(); const stop=()=>abort.abort(); let completed=false;
  res.once('close',stop); req.once('aborted',stop);
  // Do not commit 200 until resource admission has produced its first frame.
  res.statusCode=200; res.setHeader('Content-Type','text/event-stream');
  res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff');
  const timer=setInterval(()=>{if(res.headersSent&&!res.destroyed&&res.writableLength<65536)res.write(': keepalive\n\n');},15000); timer.unref();
  let first=true;
  try {
    for await(const frame of source(abort.signal)){
      if(abort.signal.aborted)break;
      const text=(first?'retry: 1000\n\n':'')+'data: '+JSON.stringify(frame)+'\n\n';
      first=false;
      if(Buffer.byteLength(text)>4*1024*1024||res.writableLength>1024*1024)fail('LIMIT');
      if(!res.headersSent)res.flushHeaders();
      if(!res.write(text))await new Promise<void>((resolve,reject)=>{
        const timeout=setTimeout(()=>done(new RemoteClientError('LIMIT')),5000);
        const drain=()=>done(),close=()=>done();
        const done=(error?:Error)=>{clearTimeout(timeout);res.off('drain',drain);res.off('close',close);error?reject(error):resolve();};
        res.once('drain',drain);res.once('close',close);
      });
    }
    completed=true;
  } finally {
    clearInterval(timer);abort.abort();res.off('close',stop);req.off('aborted',stop);
    if(!res.destroyed&&(completed||res.headersSent))res.end();
  }
}
export function createRemoteControlRoute(controller:LocalRemoteController,connection:RemoteControlConnection){return {kind:'prefix' as const,path:REMOTE_LOCAL_API,auth:'required' as const,handler:async(req:IncomingMessage,res:ServerResponse)=>{
  try{const admission=await connection.admit(req);if(!('peer' in admission)||admission.peer.principal.kind!=='owner'){json(res,403,{error:{code:'OWNER_REQUIRED',message:'只有已授权的用户才能访问远端创作。'}});return;}
  const url=new URL(req.url??'/','http://localhost');const path=url.pathname.startsWith(REMOTE_LOCAL_API)?url.pathname.slice(REMOTE_LOCAL_API.length):url.pathname;
  const methods:Record<string,string>={'/status':'GET','/host':'POST','/hosts':'GET','/ssh-config':'GET','/host/activate':'POST','/host/remove':'POST','/connect':'POST','/disconnect':'POST','/prepare':'POST','/prepare/progress':'GET','/start':'POST','/upgrade':'POST','/deploy/sources':'GET','/deploy':'POST','/snapshot':'GET','/action':'POST','/operation':'GET','/session/state':'GET','/session/read':'GET','/session/queue':'POST','/session/follow':'GET','/events':'GET','/answer':'POST','/artifact':'GET','/attachment/upload':'POST','/model-sources':'GET','/model-config':'GET','/model-sync':'POST','/model-default':'POST','/runtimes':'GET','/runtime/prepare':'POST'};
  if(!methods[path]){json(res,404,{error:{code:'NOT_FOUND',message:'找不到远端接口。'}});return;}if(req.method!==methods[path]){res.setHeader('Allow',methods[path]);json(res,405,{error:{code:'METHOD_NOT_ALLOWED',message:'接口不支持当前请求方法。'}});return;}
  if(path==='/attachment/upload'){const upload=await controller.uploadAttachment(req);json(res,200,upload);return;}
  const b=req.method==='POST'?await body(req):{};const q=url.searchParams;let result:unknown;switch(path){
  case '/status':result=await controller.status();break;
  case '/host':result=await controller.saveHost(b.host as RemoteHostConfig,b.token as string|undefined);break;
  case '/hosts':result=await controller.hosts();break;
  case '/ssh-config':result=await controller.sshConfig();break;
  case '/host/activate':result=await controller.activateHost(id(b.id));break;
  case '/host/remove':result=await controller.removeHost(id(b.id));break;
  case '/connect':result=await controller.connect();break;
  case '/disconnect':result=await controller.disconnect();break;
  case '/prepare':result=await controller.prepare(b.confirmed===true);break;
  case '/prepare/progress':result=controller.prepareProgress();break;
  case '/start':result=await controller.start(b.confirmed===true);break;
  case '/upgrade':result=await controller.upgrade(b.confirmed===true,b.ignoreUnknown===true);break;
  case '/deploy/sources':result=await controller.deploySources();break;
  case '/deploy':result=await controller.deploy(id(b.roleId));break;
  case '/snapshot':result=await controller.snapshot(q.get('conversationId')??undefined);break;
  case '/action':result=await controller.action(b as unknown as RemoteCommand);break;
  case '/operation':result=await controller.operation(id(q.get('operationId')));break;
  case '/session/state':result=await controller.sessionState(id(q.get('sessionId')));break;
  case '/model-sources':result=await controller.modelSources();break;
  case '/model-config':result=await controller.modelConfig();break;
  case '/model-sync':if(b.confirmed!==true)fail('CONFIRMATION_REQUIRED');if(b.includeCredential!==undefined&&typeof b.includeCredential!=='boolean')fail('VALIDATION_ERROR');result=await controller.syncModel(id(b.providerId),b.includeCredential!==false);break;
  case '/model-default':if(b.confirmed!==true)fail('CONFIRMATION_REQUIRED');result=await controller.setDefaultModel(id(b.provider),modelId(b.model));break;
  case '/runtimes':result=await controller.runtimes();break;
  case '/runtime/prepare':if(b.confirmed!==true)fail('CONFIRMATION_REQUIRED');result=await controller.prepareRuntime(id(b.runtime));break;
  case '/session/read':result=await controller.readSession(id(q.get('sessionId')),q.has('beforeSeq')?Number(q.get('beforeSeq')):undefined,q.has('maxMessages')?Number(q.get('maxMessages')):undefined);break;
  case '/session/queue':{const action=b.action as {kind?:unknown}|undefined;if(!action||!['steer','remove'].includes(String(action.kind)))fail('VALIDATION_ERROR');result=await controller.updateQueue(id(b.sessionId),id(b.itemId),{kind:action!.kind as 'steer'|'remove'});break;}
  case '/session/follow':await sse(req,res,signal=>controller.follow(id(q.get('sessionId')),signal));return;
  case '/events':await sse(req,res,signal=>controller.events(signal));return;
  case '/answer':result=await controller.answer(id(b.eventId),b.outcome,id(b.decisionId));break;
  case '/artifact':{const remote=await controller.artifact(id(q.get('creationId')),q.get('path')??'',q.get('revision')??undefined);const name=basename(q.get('path')??'artifact');const type=remote.headers.get('Content-Type')??'';const image=['image/png','image/jpeg','image/gif','image/webp'].includes(type);res.statusCode=remote.status||200;res.setHeader('Content-Type',q.get('download')==='1'?'application/octet-stream':image?type:'text/plain; charset=utf-8');res.setHeader('Content-Disposition',(q.get('download')==='1'?'attachment':'inline')+"; filename=artifact; filename*=UTF-8''"+encodeURIComponent(name).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)));res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');const length=remote.headers.get('content-length');if(length)res.setHeader('Content-Length',length);const revision=remote.headers.get('x-creator-studio-revision');if(revision)res.setHeader('X-Creator-Studio-Revision',revision);if(!remote.body){res.end();return;}const node=Readable.fromWeb(remote.body as any);res.on('close',()=>{node.destroy();});node.on('error',()=>{res.destroy();});node.pipe(res);return;}
  }json(res,200,result);
  }catch(e){if(res.headersSent){res.end();return;}const code=(e as RemoteClientError)?.code;const status=code==='PAYLOAD_TOO_LARGE'?413:code==='NOT_FOUND'?404:code==='OWNER_REQUIRED'?403:code==='INVALID_STATE'||code==='UNKNOWN_RESULT'||code==='OPERATION_CONFLICT'?409:400;json(res,status,{error:remoteFailure(e)});}
}};}
