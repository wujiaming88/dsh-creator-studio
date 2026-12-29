import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, mkdir, writeFile, readFile, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { LocalRemoteController, createRemoteControlRoute, type LocalRemoteControllerOptions } from '../src/host/remote/control';
import { RemoteClientError } from '../src/host/remote/client';
import type { RemoteEventFrame, RemoteCommand } from '../src/shared/remote';
const cleanups:Array<()=>Promise<void>>=[];afterEach(async()=>{for(const f of cleanups.splice(0).reverse())await f();});
async function fixture(overrides:Partial<LocalRemoteControllerOptions>={}){
 const dir=await mkdtemp(join(tmpdir(),'cs-control-'));const archive=join(dir,'runtime.tgz');await writeFile(archive,'formal archive');
 const host={id:'host',name:'远端',mode:'external' as const,url:'https://remote.example'};const caps={protocol:1,version:'0.27.6',deploymentId:'remote',hostHash:'hash',nodeVersion:'24',runtimeOnly:true,activeWork:false as boolean|null,bootId:'boot'};
 const data:any={roles:[{id:'bot',name:'Bot',revision:2,skillIds:['skill']}],skills:[{id:'skill',slug:'test',name:'Skill',stableVersion:1,stableHistory:[1],draftFiles:[{path:'SKILL.md',content:'draft'}],versions:[{version:1,files:[{path:'SKILL.md',content:'stable'}]}]}],conversations:[{id:'conversation',sessionId:'session',botId:'bot'}],creations:[{id:'creation',conversationId:'conversation',executedAt:'yes',completedAt:'yes'}],activeConversationId:null,pendingAttachments:[]};
 const snapshot:any={deploymentId:'remote',data,revisions:{},terminations:{},deployments:{}};let clientOptions:any;let managerOptions:any;const secrets=new Map<string,string>();
 const credentials={set:vi.fn((ref:string,value:string)=>secrets.set(ref,value)),unset:vi.fn((ref:string)=>secrets.delete(ref)),resolve:vi.fn(async(ref:string)=>secrets.has(ref)?{value:secrets.get(ref)!}:null)};
 const local=vi.fn(async()=>structuredClone(data));let frames:RemoteEventFrame[]=[];let streamStopped=0;let readyOnReconnect=false;let eventCalls=0;
 const client={generation:1,connect:vi.fn(async()=>{await clientOptions.token();return structuredClone(caps);}),freshCapabilities:vi.fn(async()=>structuredClone(caps)),snapshot:vi.fn(async()=>structuredClone(snapshot)),deploy:vi.fn(async(_package:unknown)=>({deployment:{deploymentId:'remote',roleId:'bot',hash:'a'.repeat(64)},snapshot:structuredClone(snapshot),viewUnavailable:false})),action:vi.fn(async(c:RemoteCommand)=>({receipt:{operationId:c.operationId,action:c.action,status:'committed' as const},snapshot:structuredClone(snapshot)})),operation:vi.fn(async(operationId:string)=>({operationId,action:'conversation.chat',status:'committed' as const})),artifact:vi.fn(async()=>new Response('file',{headers:{'Content-Type':'text/html','set-cookie':'secret'}})),uploadAttachment:vi.fn(async(stream:any)=>{let bytes=0;for await(const chunk of stream)bytes+=chunk.length;return {uploadId:'upload-'+'a'.repeat(36),bytes};}),rpc:vi.fn(async(_endpoint:string,request:unknown)=>request),answer:vi.fn(async()=>({ok:true})),modelConfig:vi.fn(async()=>({available:true,providers:[],catalog:{available:true,providers:[],default:null,failures:[]},default:null})),modelSync:vi.fn(async(request:any)=>({available:true,providers:[{id:request.providerId,displayName:request.providerId,models:[],credentialConfigured:Boolean(request.credential),configured:true}],catalog:{available:true,providers:[],default:null,failures:[]},default:null})),modelDefault:vi.fn(async(request:any)=>({available:true,providers:[],catalog:{available:true,providers:[],default:{provider:request.provider,model:request.model},failures:[]},default:{provider:request.provider,model:request.model},defaultAvailable:true})),updateQueue:vi.fn(async()=>({accepted:true})),close:vi.fn(),disconnect:vi.fn(),follow:async function*(sessionId:string,signal?:AbortSignal){try{yield {type:'snapshot',sessionId};if(!signal?.aborted)await new Promise<void>(resolve=>signal?.addEventListener('abort',()=>resolve(),{once:true}));}finally{streamStopped++;}},events:async function*(signal?:AbortSignal){try{eventCalls++;if(readyOnReconnect&&eventCalls>1)yield {type:'ready',generation:1};for(const frame of frames)yield frame;if(!signal?.aborted)await new Promise<void>(resolve=>signal?.addEventListener('abort',()=>resolve(),{once:true}));}finally{streamStopped++;}}};
 const tunnel={url:'http://127.0.0.1:1234',close:vi.fn(async()=>{})};const service:any={port:4321,pid:1,token:'managed-secret',version:'0.27.6',deploymentId:'remote'};
 const manager={serviceInfo:vi.fn(async()=>service),openLoopbackTunnel:vi.fn(async()=>tunnel),prepare:vi.fn(async(_confirmed:boolean,_onProgress?:any)=>({} as any)),start:vi.fn(async()=>service),upgrade:vi.fn(async(_confirmed:boolean,active:boolean|null|undefined)=>({deferred:active!==false})),probeActiveWork:vi.fn(async():Promise<boolean|null>=>null),closeLocal:vi.fn(async()=>{})};
 const options:LocalRemoteControllerOptions={stateDir:dir,runtimeArchive:archive,loadLocalData:local,credentials,createClient:o=>{clientOptions=o;return client as any;},createServiceManager:o=>{managerOptions=o;return manager;},...overrides};const controller=new LocalRemoteController(options);cleanups.push(async()=>{await controller.close();await rm(dir,{recursive:true,force:true});});
 return {dir,archive,host,caps,data,snapshot,client,controller,credentials,secrets,local,manager,tunnel,service,options,get clientOptions(){return clientOptions;},get managerOptions(){return managerOptions;},set frames(value:RemoteEventFrame[]){frames=value;},set readyOnReconnect(value:boolean){readyOnReconnect=value;},get streamStopped(){return streamStopped;},async connect(){await controller.saveHost(host,'secret');return controller.connect();}};
}
async function untilPhase(f:any,phase:string){for(let i=0;i<2000;i++){if((await f.controller.status()).phase===phase)return;await new Promise<void>(resolve=>setImmediate(resolve));}}
async function http(controller:LocalRemoteController,kind='owner'){const admit=vi.fn(async()=>kind==='rejected'?{rejection:{status:401}}:{peer:{principal:{kind}}});const route=createRemoteControlRoute(controller,{admit});const server=createServer((req,res)=>{void route.handler(req,res);});await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));cleanups.push(async()=>{server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));});return {route,admit,url:'http://127.0.0.1:'+(server.address() as any).port+'/creator-studio/api/remote'};}
const command:RemoteCommand={operationId:'op',action:'conversation.chat',conversationId:'conversation',payload:{text:'private input'}};
describe('independent local remote controller',()=>{
 it('status/init/close never loads LocalDB or creates network objects',async()=>{const f=await fixture({loadLocalData:async()=>{throw Error('corrupt local');}});expect(await f.controller.status()).toEqual({host:null,phase:'unconfigured'});expect(f.client.connect).not.toHaveBeenCalled();expect(f.manager.serviceInfo).not.toHaveBeenCalled();await f.controller.close();await f.controller.close();await expect(f.controller.status()).rejects.toMatchObject({code:'CLOSED'});});
 it('LocalDB corrupt does not block connection, snapshot, action or session reads',async()=>{const f=await fixture({loadLocalData:async()=>{throw Error('local secret error');}});expect((await f.connect()).phase).toBe('ready');expect(await f.controller.snapshot()).toEqual(f.snapshot);expect((await f.controller.action(command)).receipt.status).toBe('committed');expect(await f.controller.readSession('session',8,10)).toEqual({address:{kind:'session',sessionId:'session'},beforeSeq:8,maxMessages:10});await expect(f.controller.deploySources()).rejects.toMatchObject({code:'LOCAL_SOURCE_UNAVAILABLE'});expect((await f.controller.status()).phase).toBe('ready');});
 it('persists references only, dynamic external credentials and unique POSIX name',async()=>{const f=await fixture();await f.connect();const ref=f.credentials.set.mock.calls[0][0];expect(ref).toMatch(/^CREATOR_STUDIO_REMOTE_[A-F0-9]{32}$/);expect(await readFile(join(f.dir,'remote-hosts.json'),'utf8')).not.toContain('secret');f.secrets.set(ref,'rotated');expect(await f.clientOptions.token()).toBe('rotated');expect(f.local).not.toHaveBeenCalled();expect((await stat(join(f.dir,'remote-hosts.json'))).mode&0o777).toBe(0o600);await f.controller.saveHost(f.host,'');expect(f.credentials.unset).toHaveBeenCalledWith(ref);await expect(f.clientOptions.token()).rejects.toMatchObject({code:'AUTH_REQUIRED'});});
 it('connect managed opens existing service tunnel but never prepares or starts',async()=>{const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});expect((await f.controller.connect()).phase).toBe('ready');expect(f.manager.openLoopbackTunnel).toHaveBeenCalledWith(4321);expect(f.manager.prepare).not.toHaveBeenCalled();expect(f.manager.start).not.toHaveBeenCalled();f.service.token='rotated';expect(await f.clientOptions.token()).toBe('rotated');expect(JSON.stringify(await f.controller.status())).not.toContain('rotated');expect(f.managerOptions.archiveHash).toHaveLength(64);});
 it('managed missing service never auto starts',async()=>{const f=await fixture();f.manager.serviceInfo.mockResolvedValue(null as any);await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});await expect(f.controller.connect()).rejects.toMatchObject({code:'NOT_PREPARED'});expect(f.manager.start).not.toHaveBeenCalled();expect((await f.controller.status()).message).toContain('准备环境并连接');});
 it.each(['prepare','start','upgrade'] as const)('%s requires exact true confirmation',async method=>{const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});await expect(f.controller[method](false)).rejects.toMatchObject({code:'CONFIRMATION_REQUIRED'});expect(f.manager[method]).not.toHaveBeenCalled();await f.controller[method](true);expect(f.manager[method]).toHaveBeenCalled();expect(JSON.stringify(await f.controller.status())).not.toContain('managed-secret');});
 it('tracks prepare progress and marks the failing step without exposing secrets',async()=>{const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});expect(await f.controller.prepareProgress()).toMatchObject({running:false,steps:{verify:{status:'pending'},node:{status:'pending'},upload:{status:'pending'},install:{status:'pending'}}});let release!:(value:any)=>void;f.manager.prepare.mockImplementationOnce(async(_confirmed:boolean,onProgress:any)=>{onProgress({step:'verify',status:'active',detail:'校验'});onProgress({step:'verify',status:'done',detail:'通过'});onProgress({step:'node',status:'active',detail:'下载 Node'});await new Promise(resolve=>{release=resolve;});return {fresh:true};});const running=f.controller.prepare(true);await vi.waitFor(()=>expect(release).toBeTypeOf('function'));expect(await f.controller.prepareProgress()).toMatchObject({running:true,steps:{verify:{status:'done'},node:{status:'active',detail:'下载 Node'},upload:{status:'pending'}}});release({});await running;expect(await f.controller.prepareProgress()).toMatchObject({running:false,steps:{verify:{status:'done'},node:{status:'done'},upload:{status:'done'},install:{status:'done'}}});f.manager.prepare.mockImplementationOnce(async(_confirmed:boolean,onProgress:any)=>{onProgress({step:'verify',status:'done'});onProgress({step:'node',status:'done'});onProgress({step:'upload',status:'active',detail:'上传运行时'});throw new Error('上传失败');});await expect(f.controller.prepare(true)).rejects.toMatchObject({message:'上传失败'});const failed=await f.controller.prepareProgress();expect(failed).toMatchObject({running:false,error:'上传失败',steps:{upload:{status:'error',detail:'上传失败'}}});expect(JSON.stringify(failed)).not.toContain('managed-secret');});
 it('records a prepare failure before any progress event and rejects progress reads after close',async()=>{const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});f.manager.prepare.mockRejectedValueOnce(new Error(''));await expect(f.controller.prepare(true)).rejects.toThrow();expect(await f.controller.prepareProgress()).toMatchObject({running:false,error:'准备环境失败，请重试。',steps:{verify:{status:'pending'}}});await f.controller.close();expect(()=>f.controller.prepareProgress()).toThrow();});
 it('upgrade uses fresh active work and unknown defaults to pending',async()=>{const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});expect((await f.controller.upgrade(true)).upgradePending).toBe(true);expect(f.manager.upgrade).toHaveBeenLastCalledWith(true,null,false,expect.any(Function));await f.controller.connect();f.caps.activeWork=true;expect((await f.controller.upgrade(true)).upgradePending).toBe(true);expect(f.manager.upgrade).toHaveBeenLastCalledWith(true,true,false,expect.any(Function));f.caps.activeWork=true;await f.controller.upgrade(true,true);expect(f.manager.upgrade).toHaveBeenLastCalledWith(true,true,false,expect.any(Function));f.caps.activeWork=null;await f.controller.upgrade(true,true);expect(f.manager.upgrade).toHaveBeenLastCalledWith(true,null,true,expect.any(Function));f.caps.activeWork=false;expect((await f.controller.upgrade(true)).upgradePending).toBe(false);expect(f.manager.upgrade).toHaveBeenLastCalledWith(true,false,false,expect.any(Function));});
 it('external mismatched version permits reads but strictly forbids action/deploy',async()=>{const f=await fixture();f.caps.version='old';expect((await f.connect()).phase).toBe('needs-update');await f.controller.snapshot();await expect(f.controller.action(command)).rejects.toMatchObject({code:'INCOMPATIBLE'});await expect(f.controller.deploy('bot')).rejects.toMatchObject({code:'INCOMPATIBLE'});expect(f.client.action).not.toHaveBeenCalled();expect(f.client.deploy).not.toHaveBeenCalled();});
 it('persists first deployment identity and rejects replacements',async()=>{const f=await fixture();await f.connect();expect((await f.controller.status()).host?.deploymentId).toBe('remote');await f.controller.disconnect();f.caps.deploymentId='replacement';await expect(f.controller.connect()).rejects.toMatchObject({code:'HOST_IDENTITY'});expect((await f.controller.status()).message).toContain('主机身份');});
 it('rejects non-runtime-only and invalid protocol capabilities',async()=>{const f=await fixture();f.caps.runtimeOnly=false;await expect(f.connect()).rejects.toMatchObject({code:'INCOMPATIBLE'});});
 it('rejects snapshot identity mismatches and keeps prior cache',async()=>{const f=await fixture();await f.connect();f.snapshot.deploymentId='replacement';await expect(f.controller.snapshot()).rejects.toMatchObject({code:'HOST_IDENTITY'});expect((await f.controller.status()).runtime?.deploymentId).toBe('remote');});
 it('snapshot is independent and disconnect preserves read-only cached data without cancelling remote',async()=>{const f=await fixture();await f.connect();const v=await f.controller.status();v.runtime!.data.conversations=[];expect((await f.controller.status()).runtime?.data.conversations).toHaveLength(1);expect((await f.controller.disconnect()).runtime?.data.conversations).toHaveLength(1);expect(f.client.close).toHaveBeenCalled();expect(f.client.rpc).not.toHaveBeenCalled();});
 it('deploy explicitly reads only selected role plus complete stable skills and stable source ID',async()=>{const f=await fixture();await f.connect();expect(await f.controller.sources()).toEqual([{id:'bot',name:'Bot',revision:2}]);await f.controller.deploy('bot');const pkg=f.client.deploy.mock.calls[0]?.[0] as any;expect(pkg.skills[0].draftFiles[0].content).toBe('stable');expect(pkg.skills[0].versions[0].files[0].content).toBe('stable');expect(pkg.sourceId).toMatch(/^source-/);await f.controller.deploy('bot');expect((f.client.deploy.mock.calls[1]?.[0] as any).sourceId).toBe(pkg.sourceId);});
 it('missing stable binding fails without deployment',async()=>{const f=await fixture();await f.connect();f.data.skills=[];await expect(f.controller.deploy('bot')).rejects.toMatchObject({code:'INVALID_STATE'});expect(f.client.deploy).not.toHaveBeenCalled();});
 it('unknown operation retains original ID and rejects new ID or changed payload, across restart',async()=>{const f=await fixture();await f.connect();f.client.action.mockRejectedValue(new RemoteClientError('UNKNOWN'));await expect(f.controller.action(command)).rejects.toMatchObject({code:'UNKNOWN'});await expect(f.controller.action({...command,operationId:'new'})).rejects.toMatchObject({code:'UNKNOWN_RESULT'});await expect(f.controller.action({...command,payload:{text:'other'}})).rejects.toMatchObject({code:'OPERATION_CONFLICT'});expect(f.client.action).toHaveBeenCalledOnce();const text=await readFile(join(f.dir,'remote-control.json'),'utf8');expect(text).not.toContain('private input');await f.controller.close();const next=new LocalRemoteController(f.options);cleanups.push(()=>next.close());await next.connect();await expect(next.action({...command,operationId:'new'})).rejects.toMatchObject({code:'UNKNOWN_RESULT'});expect((await next.action(command)).receipt.status).toBe('committed');expect(f.client.action).toHaveBeenCalledOnce();});
 it('saveHost refuses unknown/active target changes before changing credentials/config',async()=>{const f=await fixture();await f.connect();f.caps.activeWork=true;await expect(f.controller.saveHost({...f.host,id:'other'},'new-secret')).rejects.toMatchObject({code:'INVALID_STATE'});expect(f.credentials.set).toHaveBeenCalledOnce();expect((await f.controller.status()).host?.id).toBe('host');f.caps.activeWork=false;await f.controller.saveHost({...f.host,id:'other'},'other-secret');expect((await f.controller.status()).host?.id).toBe('other');});
 it('unsettled operation locks host even when capabilities report idle',async()=>{const f=await fixture();await f.connect();f.client.action.mockRejectedValue(new RemoteClientError('UNKNOWN'));await expect(f.controller.action(command)).rejects.toThrow();await expect(f.controller.saveHost({...f.host,id:'other'})).rejects.toMatchObject({code:'INVALID_STATE'});});
 it.each(['sessionState','readSession'] as const)('%s is not an arbitrary Native proxy',async method=>{const f=await fixture();await f.connect();await expect(f.controller[method]('ordinary')).rejects.toMatchObject({code:'NOT_FOUND'});expect(f.client.rpc).not.toHaveBeenCalled();await f.controller[method]('session');expect(f.client.rpc).toHaveBeenCalled();f.data.conversations=[];await f.controller.snapshot();await expect(f.controller[method]('session')).rejects.toMatchObject({code:'NOT_FOUND'});});
 it('reuses the last confirmed runtime snapshot for read-only session observation',async()=>{const f=await fixture();await f.connect();f.client.snapshot.mockClear();await f.controller.sessionState('session');await f.controller.readSession('session');const stream=f.controller.follow('session')[Symbol.asyncIterator]();await stream.next();await stream.return?.();expect(f.client.snapshot).not.toHaveBeenCalled();await f.controller.snapshot();expect(f.client.snapshot).toHaveBeenCalledTimes(1);});
 it('updates one queued item through DSH updateQueue with ownership, archive and termination checks',async()=>{const f=await fixture();await f.connect();await expect(f.controller.updateQueue('session','item',{kind:'steer'})).resolves.toEqual({accepted:true});expect(f.client.updateQueue).toHaveBeenCalledWith('session','item',{kind:'steer'});await expect(f.controller.updateQueue('ordinary','item',{kind:'remove'})).rejects.toMatchObject({code:'NOT_FOUND'});await expect(f.controller.updateQueue('session','item',{kind:'edit' as any})).rejects.toMatchObject({code:'VALIDATION_ERROR'});f.snapshot.terminations.creation={epoch:1,requestedAt:'now'};await expect(f.controller.updateQueue('session','item',{kind:'remove'})).rejects.toMatchObject({code:'EXPIRED_EVENT'});});
 it('session pagination rejects invalid/unbounded values',async()=>{const f=await fixture();await f.connect();await expect(f.controller.readSession('session',NaN)).rejects.toMatchObject({code:'VALIDATION_ERROR'});await expect(f.controller.readSession('session',0,1001)).rejects.toMatchObject({code:'LIMIT'});});
 it('follow abort cleans observation only and rejects deleted session',async()=>{const f=await fixture();await f.connect();const abort=new AbortController();const stream=f.controller.follow('session',abort.signal)[Symbol.asyncIterator]();expect((await stream.next()).value).toMatchObject({sessionId:'session'});abort.abort();expect((await stream.next()).done).toBe(true);expect(f.streamStopped).toBe(1);expect(f.client.rpc).not.toHaveBeenCalled();await expect(f.controller.follow('ordinary')[Symbol.asyncIterator]().next()).rejects.toMatchObject({code:'NOT_FOUND'});});
 it('events filter session ownership and termination then answers exact result envelope once',async()=>{const f=await fixture();await f.connect();f.frames=[{type:'interaction',interaction:{eventId:'foreign',agentId:'ordinary',event:'user-questions/request',request:{questions:[{id:'q',question:'Pick',options:[{label:'yes'}]}]},generation:1,bootId:'boot'}},{type:'interaction',interaction:{eventId:'question',agentId:'session',event:'user-questions/request',request:{questions:[{id:'q',question:'Pick',options:[{label:'yes'}]}]},generation:1,bootId:'boot'}}];const stream=f.controller.events()[Symbol.asyncIterator]();expect((await stream.next()).value).toMatchObject({interaction:{eventId:'question'}});const outcome={answers:[{id:'q',selected:['yes']} ]};await f.controller.answer('question',outcome,'decision');expect(f.client.answer).toHaveBeenCalledWith('question',{kind:'result',value:outcome},'decision');await f.controller.answer('question',outcome,'decision');expect(f.client.answer).toHaveBeenCalledOnce();await expect(f.controller.answer('question',{answers:[{id:'q',selected:[]}]},'decision')).rejects.toMatchObject({code:'OPERATION_CONFLICT'});f.snapshot.terminations.creation={epoch:1,requestedAt:'now'};await expect(f.controller.answer('question',outcome,'decision')).rejects.toMatchObject({code:'EXPIRED_EVENT'});await stream.return?.();});
 it('unknown decision never blindly replays and boot changes expire old answers',async()=>{const f=await fixture();await f.connect();f.frames=[{type:'interaction',interaction:{eventId:'question',agentId:'session',event:'user-questions/request',request:{questions:[{id:'q',question:'Pick',options:[{label:'yes'}]}]},generation:1,bootId:'boot'}}];const stream=f.controller.events()[Symbol.asyncIterator]();await stream.next();f.client.answer.mockRejectedValue(new RemoteClientError('UNKNOWN'));await expect(f.controller.answer('question',{answers:[{id:'q',selected:[]}]},'decision')).rejects.toMatchObject({code:'UNKNOWN'});await expect(f.controller.answer('question',{answers:[{id:'q',selected:[]}]},'decision')).rejects.toMatchObject({code:'UNKNOWN_RESULT'});expect(f.client.answer).toHaveBeenCalledOnce();f.caps.bootId='new';await expect(f.controller.answer('question',{answers:[{id:'q',selected:[]}]},'decision')).rejects.toMatchObject({code:'EXPIRED_EVENT'});await stream.return?.();});
 it('artifact revalidates completion/archive/termination/deletion and forwards exact revision',async()=>{const f=await fixture();await f.connect();expect(await (await f.controller.artifact('creation','outputs/file',3)).text()).toBe('file');expect(f.client.artifact).toHaveBeenCalledWith('creation','outputs/file',3);f.snapshot.terminations.creation={epoch:1,requestedAt:'now'};await expect(f.controller.artifact('creation','outputs/file')).rejects.toMatchObject({code:'NOT_FOUND'});delete f.snapshot.terminations.creation;f.data.conversations[0].archivedAt='now';await expect(f.controller.artifact('creation','outputs/file')).rejects.toMatchObject({code:'NOT_FOUND'});await expect(f.controller.artifact('creation','../secret')).rejects.toMatchObject({code:'VALIDATION_ERROR'});});
 it('lists local model sources and explicitly syncs the selected provider without exposing its credential',async()=>{const f=await fixture({loadLocalModels:async()=>[{id:'ark',displayName:'ark',models:[{id:'m1'}],apiKeyEnv:'ARK_API_KEY',credentialConfigured:true}],readLocalModel:async()=>({provider:{displayName:'ark',apiKeyEnv:'ARK_API_KEY',models:[{id:'m1'}]},credential:{ref:'ARK_API_KEY',value:'local-secret'}})});await f.connect();expect(await f.controller.modelSources()).toEqual([{id:'ark',displayName:'ark',models:[{id:'m1'}],apiKeyEnv:'ARK_API_KEY',credentialConfigured:true}]);expect((await f.controller.modelConfig()).available).toBe(true);const synced=await f.controller.syncModel('ark');expect(f.client.modelSync).toHaveBeenCalledWith({providerId:'ark',provider:{displayName:'ark',apiKeyEnv:'ARK_API_KEY',models:[{id:'m1'}]},credential:{ref:'ARK_API_KEY',value:'local-secret'}});expect(JSON.stringify(synced)).not.toContain('local-secret');await expect(f.controller.syncModel('bad id')).rejects.toMatchObject({code:'VALIDATION_ERROR'});});
 it('can omit the local credential during sync and explicitly sets the remote default model',async()=>{const readLocalModel=vi.fn(async()=>({provider:{displayName:'ark',apiKeyEnv:'ARK_API_KEY',models:[{id:'m1'}]},credential:{ref:'ARK_API_KEY',value:'local-secret'}}));const f=await fixture({readLocalModel});await f.connect();await f.controller.syncModel('ark',false);expect(readLocalModel).toHaveBeenCalledWith('ark',{includeCredential:false});expect(f.client.modelSync).toHaveBeenLastCalledWith({providerId:'ark',provider:{displayName:'ark',apiKeyEnv:'ARK_API_KEY',models:[{id:'m1'}]}});expect(JSON.stringify(await f.controller.syncModel('ark',true))).not.toContain('local-secret');const changed=await f.controller.setDefaultModel('ark','m1');expect(f.client.modelDefault).toHaveBeenCalledWith({provider:'ark',model:'m1'});expect(changed).toMatchObject({defaultAvailable:true,default:{provider:'ark',model:'m1'}});await expect(f.controller.setDefaultModel('bad id','m1')).rejects.toMatchObject({code:'VALIDATION_ERROR'});await expect(f.controller.setDefaultModel('ark','bad model')).rejects.toMatchObject({code:'VALIDATION_ERROR'});});
 it('late snapshot after disconnect cannot overwrite view',async()=>{const f=await fixture();await f.connect();let resolve!:(v:any)=>void;f.client.snapshot.mockImplementationOnce(()=>new Promise(r=>resolve=r));const request=f.controller.snapshot();await vi.waitFor(()=>expect(resolve).toBeTypeOf('function'));await f.controller.disconnect();resolve({...f.snapshot,data:{...f.data,conversations:[]}});await expect(request).rejects.toMatchObject({code:'DISCONNECTED'});expect((await f.controller.status()).runtime?.data.conversations).toHaveLength(1);});
});
describe('authenticated remote HTTP route',()=>{
 it.each(['guest','agent','rejected'])('secondary admission rejects %s before any controller work',async kind=>{const f=await fixture();const h=await http(f.controller,kind);expect(h.route).toMatchObject({kind:'prefix',path:'/creator-studio/api/remote',auth:'required'});for(const path of ['/status','/snapshot','/events','/artifact?creationId=creation&path=x']){const res=await fetch(h.url+path);expect(res.status).toBe(403);expect(await res.text()).not.toContain('secret');}expect(f.local).not.toHaveBeenCalled();expect(f.client.connect).not.toHaveBeenCalled();});
 it('status owner success, methods, missing route and malformed/body errors are fixed Chinese',async()=>{const f=await fixture();const h=await http(f.controller);expect((await (await fetch(h.url+'/status')).json()).phase).toBe('unconfigured');expect((await fetch(h.url+'/status',{method:'POST',body:'{}'})).status).toBe(405);expect((await fetch(h.url+'/missing')).status).toBe(404);expect((await fetch(h.url+'/host',{method:'POST',body:'not-json'})).status).toBe(400);expect(h.admit).toHaveBeenCalledTimes(4);});
 it('owner host/connect/snapshot/action/operation/session/deploy routes succeed independently',async()=>{const f=await fixture();const h=await http(f.controller);const post=async(path:string,value:any)=>(await fetch(h.url+path,{method:'POST',body:JSON.stringify(value)}));expect((await post('/host',{host:f.host,token:'secret'})).status).toBe(200);expect((await post('/connect',{})).status).toBe(200);for(const p of ['/snapshot?conversationId=conversation','/session/state?sessionId=session','/session/read?sessionId=session&beforeSeq=1&maxMessages=10','/deploy/sources'])expect((await fetch(h.url+p)).status).toBe(200);expect((await post('/action',command)).status).toBe(200);expect((await fetch(h.url+'/operation?operationId=op')).status).toBe(200);expect((await post('/deploy',{roleId:'bot'})).status).toBe(200);expect((await post('/disconnect',{})).status).toBe(200);});
 it('streams attachment uploads through the owner route into the remote client',async()=>{const f=await fixture();await f.connect();const h=await http(f.controller);const response=await fetch(h.url+'/attachment/upload?name=stream.txt',{method:'POST',headers:{'content-type':'application/octet-stream'},body:'uploaded'});expect(response.status).toBe(200);expect(await response.json()).toEqual({uploadId:'upload-'+'a'.repeat(36),bytes:8});expect(f.client.uploadAttachment).toHaveBeenCalledOnce();const upstream=f.client.uploadAttachment.mock.calls[0][0];expect(upstream).toBeTruthy();const wrong=await fetch(h.url+'/attachment/upload');expect(wrong.status).toBe(405);expect(wrong.headers.get('allow')).toBe('POST');});
 it('streams artifact chunks before the remote body completes and forwards bounded headers',async()=>{const f=await fixture();await f.connect();let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});const encoder=new TextEncoder();const body=new ReadableStream({start(controller){controller.enqueue(encoder.encode('first-'));void gate.then(()=>{controller.enqueue(encoder.encode('second!'));controller.close();});}});f.client.artifact.mockResolvedValueOnce(new Response(body,{headers:{'Content-Type':'text/plain','Content-Length':'13','X-Creator-Studio-Revision':'rev-1','set-cookie':'secret'}}));const h=await http(f.controller);const timer=()=>new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error('artifact was buffered')),1000));let res:Response|undefined;try{res=await Promise.race([fetch(h.url+'/artifact?creationId=creation&path=outputs/file'),timer()]);expect(res.status).toBe(200);expect(res.headers.get('content-length')).toBe('13');expect(res.headers.get('x-creator-studio-revision')).toBe('rev-1');expect(res.headers.has('set-cookie')).toBe(false);const reader=res.body!.getReader();const first=await Promise.race([reader.read(),timer()]);expect(new TextDecoder().decode(first.value)).toBe('first-');release();let rest='';for(;;){const chunk=await reader.read();if(chunk.done)break;rest+=new TextDecoder().decode(chunk.value);}expect(rest).toBe('second!');}finally{release();}});
 it('handles remote artifact bodies that are absent or fail after headers',async()=>{const f=await fixture();await f.connect();f.client.artifact.mockResolvedValueOnce(new Response(null));const h=await http(f.controller);const empty=await fetch(h.url+'/artifact?creationId=creation&path=outputs/empty');expect(empty.status).toBe(200);expect(await empty.text()).toBe('');f.client.artifact.mockResolvedValueOnce(new Response(new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode('partial'));setTimeout(()=>controller.error(new Error('upstream cut')),20);}}),{headers:{'Content-Type':'text/plain'}}));const broken=await fetch(h.url+'/artifact?creationId=creation&path=outputs/broken');expect(broken.status).toBe(200);await expect(broken.text()).rejects.toThrow();});
 it('artifact strips remote headers, forces safe media and supports attachment download',async()=>{const f=await fixture();await f.connect();const h=await http(f.controller);const res=await fetch(h.url+'/artifact?creationId=creation&path=outputs/file.html&revision=3&download=1');expect(res.status).toBe(200);expect(res.headers.has('set-cookie')).toBe(false);expect(res.headers.get('content-type')).toBe('application/octet-stream');expect(res.headers.get('content-disposition')).toContain('attachment');expect(res.headers.get('content-security-policy')).toContain('sandbox');expect(res.headers.get('x-content-type-options')).toBe('nosniff');expect(res.headers.get('cache-control')).toBe('no-store');expect(await res.text()).toBe('file');});
 it('SSE socket abort promptly closes native observation without remote cancellation',async()=>{const f=await fixture();await f.connect();const h=await http(f.controller);const abort=new AbortController();const response=await fetch(h.url+'/session/follow?sessionId=session',{signal:abort.signal});const reader=response.body!.getReader();expect(new TextDecoder().decode((await reader.read()).value)).toContain('data:');abort.abort();await reader.cancel().catch(()=>{});await vi.waitFor(()=>expect(f.streamStopped).toBe(1));expect(f.client.rpc).not.toHaveBeenCalled();});
});

describe('remote control recovery and exhaustive route fences',()=>{
 const routes=[['GET','/status',{}],['POST','/host',{host:{id:'host',name:'远端',mode:'external',url:'https://remote.example'}}],['POST','/connect',{}],['POST','/disconnect',{}],['POST','/prepare',{confirmed:true}],['GET','/prepare/progress',{}],['POST','/start',{confirmed:true}],['POST','/upgrade',{confirmed:true}],['GET','/deploy/sources',{}],['POST','/deploy',{roleId:'bot'}],['GET','/snapshot?conversationId=conversation',{}],['POST','/action',command],['GET','/operation?operationId=op',{}],['GET','/session/state?sessionId=session',{}],['GET','/session/read?sessionId=session&beforeSeq=0&maxMessages=5',{}],['POST','/session/queue',{sessionId:'session',itemId:'item',action:{kind:'steer'}}],['GET','/session/follow?sessionId=session',{}],['GET','/events',{}],['POST','/answer',{eventId:'question',outcome:{approved:true},decisionId:'decision'}],['GET','/artifact?creationId=creation&path=outputs/file',{}],['POST','/attachment/upload',{}],['GET','/model-sources',{}],['GET','/model-config',{}],['POST','/model-sync',{providerId:'ark',confirmed:true}],['POST','/model-default',{provider:'ark',model:'m1',confirmed:true}]] as const;
 it.each(routes)('%s %s secondary admission denies non-owner',async(method,path,payload)=>{const f=await fixture();const h=await http(f.controller,'agent');const response=await fetch(h.url+path,{method,...(method==='POST'?{body:JSON.stringify(payload)}:{})});expect(response.status).toBe(403);expect(f.client.connect).not.toHaveBeenCalled();expect(f.client.action).not.toHaveBeenCalled();expect(f.local).not.toHaveBeenCalled();});
 it.each(routes)('%s %s owner route dispatches only exact controller method',async(method,path,payload)=>{const mocked:any={};for(const name of ['status','saveHost','connect','disconnect','prepare','prepareProgress','start','upgrade','deploySources','deploy','snapshot','action','operation','sessionState','readSession','updateQueue','answer','uploadAttachment','modelSources','modelConfig','syncModel','setDefaultModel'])mocked[name]=vi.fn(async()=>({ok:true}));mocked.follow=async function*(){yield {type:'snapshot'};};mocked.events=async function*(){yield {type:'ready'};};mocked.artifact=vi.fn(async()=>new Response('safe'));const h=await http(mocked);const response=await fetch(h.url+path,{method,...(method==='POST'?{body:JSON.stringify(payload)}:{})});expect(response.status).toBe(200);expect(await response.text()).not.toContain('secret');expect(h.admit).toHaveBeenCalledOnce();});
 it('model sync and default-model routes require explicit confirmation and valid option types',async()=>{const f=await fixture();const h=await http(f.controller);const post=async(path:string,value:any)=>(await fetch(h.url+path,{method:'POST',body:JSON.stringify(value)}));expect((await post('/model-sync',{providerId:'ark'})).status).toBe(400);expect((await post('/model-sync',{providerId:'ark',includeCredential:'no',confirmed:true})).status).toBe(400);expect((await post('/model-default',{provider:'ark',model:'m1'})).status).toBe(400);expect((await post('/model-default',{provider:'ark',model:'bad model',confirmed:true})).status).toBe(400);});
 it('body limit is enforced before host mutation, malformed arrays are rejected',async()=>{const f=await fixture();const h=await http(f.controller);const response=await fetch(h.url+'/host',{method:'POST',body:JSON.stringify({padding:'x'.repeat(32*1024*1024)})});expect(response.status).toBe(413);expect(f.credentials.set).not.toHaveBeenCalled();expect((await fetch(h.url+'/connect',{method:'POST',body:'[]'})).status).toBe(400);});
 it('invalid follow ownership rejects before SSE success headers',async()=>{const f=await fixture();await f.connect();const h=await http(f.controller);const response=await fetch(h.url+'/session/follow?sessionId=ordinary');expect(response.status).toBe(404);expect(response.headers.get('content-type')).toContain('application/json');expect(f.streamStopped).toBe(0);});
 it('deployment commit with unavailable view is success and never automatically retried',async()=>{const f=await fixture();await f.connect();f.client.deploy.mockResolvedValue({deployment:{deploymentId:'remote',roleId:'bot',hash:'a'.repeat(64)},viewUnavailable:true} as any);const result=await f.controller.deploy('bot');expect(result.viewUnavailable).toBe(true);expect((await f.controller.status()).runtime).toEqual(f.snapshot);expect((await f.controller.status()).message).toContain('部署已提交');expect(f.client.deploy).toHaveBeenCalledOnce();});
 it('unknown decision survives disconnect/reconnect within the same boot',async()=>{const f=await fixture();await f.connect();f.frames=[{type:'interaction',interaction:{eventId:'question',agentId:'session',event:'user-questions/request',request:{questions:[{id:'q',question:'Pick',options:[{label:'yes'}]}]},generation:1,bootId:'boot'}}];const first=f.controller.events()[Symbol.asyncIterator]();await first.next();f.client.answer.mockRejectedValue(new RemoteClientError('UNKNOWN'));await expect(f.controller.answer('question',{answers:[{id:'q',selected:[]}]},'decision')).rejects.toThrow();await first.return?.();await f.controller.disconnect();await f.controller.connect();const second=f.controller.events()[Symbol.asyncIterator]();await second.next();await expect(f.controller.answer('question',{answers:[{id:'q',selected:[]}]},'decision')).rejects.toMatchObject({code:'UNKNOWN_RESULT'});expect(f.client.answer).toHaveBeenCalledOnce();await second.return?.();});
 it('old boot and cancelled events cannot authorize answers',async()=>{const f=await fixture();await f.connect();f.frames=[{type:'interaction',interaction:{eventId:'old',agentId:'session',event:'user-questions/request',request:{questions:[{id:'q',question:'Pick',options:[{label:'yes'}]}]},generation:1,bootId:'old'}},{type:'interaction',interaction:{eventId:'question',agentId:'session',event:'user-questions/request',request:{questions:[{id:'q',question:'Pick',options:[{label:'yes'}]}]},generation:1,bootId:'boot'}},{type:'cancel',eventId:'question',generation:1}];const stream=f.controller.events()[Symbol.asyncIterator]();expect((await stream.next()).value).toMatchObject({interaction:{eventId:'question'}});expect((await stream.next()).value).toMatchObject({type:'cancel'});await expect(f.controller.answer('question',{answers:[{id:'q',selected:[]}]},'decision')).rejects.toMatchObject({code:'EXPIRED_EVENT'});await expect(f.controller.answer('old',{answers:[{id:'q',selected:[]}]},'decision')).rejects.toMatchObject({code:'EXPIRED_EVENT'});await stream.return?.();});
 it('termination uses creation key and prevents all Native session observations',async()=>{const f=await fixture();await f.connect();f.snapshot.terminations.creation={epoch:1,requestedAt:'now'};await f.controller.snapshot();await expect(f.controller.sessionState('session')).rejects.toMatchObject({code:'EXPIRED_EVENT'});await expect(f.controller.readSession('session')).rejects.toMatchObject({code:'EXPIRED_EVENT'});await expect(f.controller.follow('session')[Symbol.asyncIterator]().next()).rejects.toMatchObject({code:'EXPIRED_EVENT'});expect(f.client.rpc).not.toHaveBeenCalled();});
 it('late managed tunnel is closed after controller closes during connect',async()=>{const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});let resolve!:(t:any)=>void;f.manager.openLoopbackTunnel.mockImplementationOnce(()=>new Promise(r=>resolve=r));const connecting=f.controller.connect();await vi.waitFor(()=>expect(resolve).toBeTypeOf('function'));await f.controller.close();resolve(f.tunnel);await expect(connecting).rejects.toMatchObject({code:'CLOSED'});expect(f.tunnel.close).toHaveBeenCalled();expect(f.client.connect).not.toHaveBeenCalled();});
 it('bad host/token and missing credentials fail without unsafe configuration',async()=>{const f=await fixture();await expect(f.controller.saveHost({...f.host,url:'http://remote.example'})).rejects.toMatchObject({code:'INVALID_URL'});await expect(f.controller.saveHost({...f.host,token:'leak'} as any)).rejects.toMatchObject({code:'INVALID_CONFIG'});await expect(f.controller.saveHost(f.host,'bad'+String.fromCharCode(10))).rejects.toMatchObject({code:'INVALID_CONFIG'});const g=await fixture({credentials:undefined});await expect(g.controller.saveHost(g.host,'secret')).rejects.toMatchObject({code:'AUTH_REQUIRED'});await g.controller.saveHost(g.host);await expect(g.controller.connect()).rejects.toMatchObject({code:'AUTH_REQUIRED'});});
 it('never-connected bad configuration can be explicitly corrected without unknown runtime lock',async()=>{const f=await fixture();await f.controller.saveHost(f.host);await f.controller.saveHost({...f.host,id:'other',url:'https://other.example'});expect((await f.controller.status()).host?.id).toBe('other');});
 it('corrupt independent operation metadata is rejected without touching LocalDB',async()=>{const f=await fixture();await writeFile(join(f.dir,'remote-control.json'),'bad json');await expect(f.controller.status()).rejects.toMatchObject({code:'CORRUPT_CONFIG'});expect(f.local).not.toHaveBeenCalled();});
 it('disconnected events yield reconnecting while auto-reconnect is available and preserve the cached snapshot',async()=>{const f=await fixture();await f.connect();f.frames=[{type:'disconnected',generation:2,message:'ignored external error'}];const stream=f.controller.events()[Symbol.asyncIterator]();expect((await stream.next()).value).toMatchObject({type:'reconnecting'});expect((await f.controller.status()).phase).toBe('ready');expect((await f.controller.status()).runtime).toEqual(f.snapshot);await stream.return?.();});
 it('yields a terminal disconnected frame when automatic reconnect is unavailable',async()=>{const f=await fixture();await f.connect();(f.controller as any).autoReconnect=false;f.frames=[{type:'disconnected',generation:2,message:'lost'}];const stream=f.controller.events()[Symbol.asyncIterator]();expect((await stream.next()).value).toMatchObject({type:'disconnected'});expect((await f.controller.status()).phase).toBe('disconnected');expect((await f.controller.status()).runtime).toEqual(f.snapshot);await stream.return?.();});
 it('reconnects in the background when the mux drops with no observation observers',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.connect();
     expect(typeof f.clientOptions.onInvalidate).toBe('function');
     f.clientOptions.onInvalidate(new RemoteClientError('CLOSED'));
     await vi.advanceTimersByTimeAsync(600);
     expect(f.client.connect).toHaveBeenCalledTimes(1);
     f.clientOptions.onInvalidate(new RemoteClientError('DISCONNECTED'));
     await vi.advanceTimersByTimeAsync(600);
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     await untilPhase(f,'ready');
   } finally {vi.useRealTimers();}
 });
 it('keeps the events stream open across a managed mux reconnect and resumes with ready',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});await f.controller.connect();f.readyOnReconnect=true;
     f.frames=[{type:'disconnected',generation:2,message:'lost'}];
     const stream=f.controller.events()[Symbol.asyncIterator]();
     expect((await stream.next()).value).toMatchObject({type:'reconnecting'});
     f.frames=[];
     await vi.advanceTimersByTimeAsync(600);
     expect((await stream.next()).value).toMatchObject({type:'ready'});
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     await stream.return?.();
   } finally {vi.useRealTimers();}
 });
 it('keeps the follow stream open across a managed mux reconnect',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});await f.controller.connect();
     let calls=0;
     (f.client as any).follow=async function*(sessionId:string,signal?:AbortSignal){calls++;yield {type:'snapshot',sessionId,call:calls};if(calls===1)throw new RemoteClientError('DISCONNECTED');if(!signal?.aborted)await new Promise<void>(resolve=>signal?.addEventListener('abort',()=>resolve(),{once:true}));};
     const stream=f.controller.follow('session')[Symbol.asyncIterator]();
     expect((await stream.next()).value).toMatchObject({type:'snapshot',call:1});
     const pending=stream.next();
     await vi.advanceTimersByTimeAsync(600);
     expect((await pending).value).toMatchObject({type:'snapshot',call:2});
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     await stream.return?.();
   } finally {vi.useRealTimers();}
 });
 it('keeps the events stream open across a full reconnect fallback and resumes with ready',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.connect();f.readyOnReconnect=true;
     f.frames=[{type:'disconnected',generation:2,message:'lost'}];
     const stream=f.controller.events()[Symbol.asyncIterator]();
     expect((await stream.next()).value).toMatchObject({type:'reconnecting'});
     f.frames=[];
     await vi.advanceTimersByTimeAsync(600);
     expect((await stream.next()).value).toMatchObject({type:'ready'});
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     await stream.return?.();
   } finally {vi.useRealTimers();}
 });
 it('keeps the follow stream open across a full reconnect fallback',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.connect();
     let calls=0;
     (f.client as any).follow=async function*(sessionId:string,signal?:AbortSignal){calls++;yield {type:'snapshot',sessionId,call:calls};if(calls===1)throw new RemoteClientError('DISCONNECTED');if(!signal?.aborted)await new Promise<void>(resolve=>signal?.addEventListener('abort',()=>resolve(),{once:true}));};
     const stream=f.controller.follow('session')[Symbol.asyncIterator]();
     expect((await stream.next()).value).toMatchObject({type:'snapshot',call:1});
     const pending=stream.next();
     await vi.advanceTimersByTimeAsync(600);
     expect((await pending).value).toMatchObject({type:'snapshot',call:2});
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     await stream.return?.();
   } finally {vi.useRealTimers();}
 });
 it('follow waits for a new client when ownership hits a disconnected transport',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.connect();
     (f.controller as any).client=undefined;
     const stream=f.controller.follow('session')[Symbol.asyncIterator]();
     const pending=stream.next();
     await vi.advanceTimersByTimeAsync(600);
     expect((await pending).value).toMatchObject({sessionId:'session'});
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     await stream.return?.();
   } finally {vi.useRealTimers();}
 });
 it('follow surfaces a transport error when automatic reconnect is unavailable',async()=>{
   const f=await fixture();await f.connect();
   let calls=0;
   (f.client as any).follow=async function*(sessionId:string,signal?:AbortSignal){calls++;yield {type:'snapshot',sessionId};if(calls===1)throw new RemoteClientError('DISCONNECTED');if(!signal?.aborted)await new Promise<void>(resolve=>signal?.addEventListener('abort',()=>resolve(),{once:true}));};
   const stream=f.controller.follow('session')[Symbol.asyncIterator]();
   expect((await stream.next()).value).toMatchObject({sessionId:'session'});
   (f.controller as any).autoReconnect=false;
   await expect(stream.next()).rejects.toMatchObject({code:'DISCONNECTED'});
 });
 it('events waits for a new client when started without one',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.connect();
     f.frames=[{type:'ready',generation:1}];
     (f.controller as any).client=undefined;
     const stream=f.controller.events()[Symbol.asyncIterator]();
     expect((await stream.next()).value).toMatchObject({type:'reconnecting'});
     await vi.advanceTimersByTimeAsync(600);
     expect((await stream.next()).value).toMatchObject({type:'ready'});
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     await stream.return?.();
   } finally {vi.useRealTimers();}
 });
 it('events yields terminal disconnected when reconnect attempts are exhausted',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.connect();
     f.client.connect.mockRejectedValue(new RemoteClientError('DISCONNECTED'));
     f.frames=[{type:'disconnected',generation:2,message:'lost'}];
     const stream=f.controller.events()[Symbol.asyncIterator]();
     expect((await stream.next()).value).toMatchObject({type:'reconnecting'});
     await vi.advanceTimersByTimeAsync(60000);
     expect((await stream.next()).value).toMatchObject({type:'disconnected'});
     expect((await f.controller.status()).phase).toBe('disconnected');
     expect(f.client.connect).toHaveBeenCalledTimes(9);
   } finally {vi.useRealTimers();}
 });
 it('events rethrows non-transport stream errors',async()=>{
   const f=await fixture();await f.connect();
   (f.client as any).events=async function*(){throw new RemoteClientError('LIMIT');};
   const stream=f.controller.events()[Symbol.asyncIterator]();
   await expect(stream.next()).rejects.toMatchObject({code:'LIMIT'});
 });
 it('auto reconnects observation after a transport disconnect and resumes ready',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.connect();
     f.frames=[{type:'disconnected',generation:2,message:'transport lost'}];
     const stream=f.controller.events()[Symbol.asyncIterator]();
     expect((await stream.next()).value).toMatchObject({type:'reconnecting'});
     await stream.return?.();
     expect((await f.controller.status()).phase).toBe('ready');
     expect(f.client.connect).toHaveBeenCalledTimes(1);
     await vi.advanceTimersByTimeAsync(600);
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     await untilPhase(f,'ready');
     expect((await f.controller.status()).phase).toBe('ready');
   } finally {vi.useRealTimers();}
 });
 it('reuses tunnel/token for a fast managed reconnect and falls back to full connect when cached auth fails',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();
     await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});
     await f.controller.connect();
     const infoCalls=f.manager.serviceInfo.mock.calls.length;
     const tunnelCalls=f.manager.openLoopbackTunnel.mock.calls.length;
     f.frames=[{type:'disconnected',generation:2,message:'transport lost'}];
     const stream=f.controller.events()[Symbol.asyncIterator]();await stream.next();await stream.return?.();
     await vi.advanceTimersByTimeAsync(600);
     await untilPhase(f,'ready');
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     expect(f.manager.serviceInfo).toHaveBeenCalledTimes(infoCalls);
     expect(f.manager.openLoopbackTunnel).toHaveBeenCalledTimes(tunnelCalls);
     expect(f.tunnel.close).not.toHaveBeenCalled();
     expect(await f.clientOptions.token()).toBe('managed-secret');
     expect(f.manager.serviceInfo).toHaveBeenCalledTimes(infoCalls);
     f.client.connect.mockRejectedValueOnce(new RemoteClientError('AUTH_REQUIRED'));
     f.frames=[{type:'disconnected',generation:4,message:'transport lost'}];
     const next=f.controller.events()[Symbol.asyncIterator]();await next.next();await next.return?.();
     await vi.advanceTimersByTimeAsync(600);
     await untilPhase(f,'ready');
     expect(f.client.connect).toHaveBeenCalledTimes(4);
     expect(f.manager.serviceInfo).toHaveBeenCalledTimes(infoCalls+2);
     expect(f.manager.openLoopbackTunnel).toHaveBeenCalledTimes(tunnelCalls+1);
   } finally {vi.useRealTimers();}
 }); it('manual disconnect cancels a pending automatic reconnect',async()=>{
   vi.useFakeTimers();
   try {
     const f=await fixture();await f.connect();
     f.frames=[{type:'disconnected',generation:2,message:'transport lost'}];
     const stream=f.controller.events()[Symbol.asyncIterator]();await stream.next();await stream.return?.();
     await f.controller.disconnect();
     await vi.advanceTimersByTimeAsync(60000);
     expect(f.client.connect).toHaveBeenCalledTimes(1);
     expect((await f.controller.status()).phase).toBe('disconnected');
   } finally {vi.useRealTimers();}
 });
 it('backs off retryable reconnect failures and stops on auth failure',async()=>{
   vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
   try {
     const f=await fixture();await f.connect();
     f.client.connect.mockRejectedValueOnce(new RemoteClientError('DISCONNECTED'));
     f.frames=[{type:'disconnected',generation:2,message:'transport lost'}];
     const stream=f.controller.events()[Symbol.asyncIterator]();await stream.next();await stream.return?.();
     await vi.advanceTimersByTimeAsync(600);
     expect(f.client.connect).toHaveBeenCalledTimes(2);
     expect((await f.controller.status()).phase).toBe('error');
     await vi.advanceTimersByTimeAsync(1000);
     expect(f.client.connect).toHaveBeenCalledTimes(3);
     await untilPhase(f,'ready');
     expect((await f.controller.status()).phase).toBe('ready');
     f.client.connect.mockRejectedValueOnce(new RemoteClientError('AUTH_REQUIRED'));
     f.frames=[{type:'disconnected',generation:4,message:'transport lost'}];
     const next=f.controller.events()[Symbol.asyncIterator]();await next.next();await next.return?.();
     await vi.advanceTimersByTimeAsync(600);
     expect(f.client.connect).toHaveBeenCalledTimes(4);
     expect((await f.controller.status()).phase).toBe('auth-required');
     await vi.advanceTimersByTimeAsync(60000);
     expect(f.client.connect).toHaveBeenCalledTimes(4);
   } finally {vi.useRealTimers();}
 });
 it('stops automatic reconnect after the bounded attempt budget',async()=>{
   vi.useFakeTimers();
   try {
     const f=await fixture();await f.connect();
     f.client.connect.mockRejectedValue(new RemoteClientError('DISCONNECTED'));
     f.frames=[{type:'disconnected',generation:2,message:'transport lost'}];
     const stream=f.controller.events()[Symbol.asyncIterator]();await stream.next();await stream.return?.();
     await vi.advanceTimersByTimeAsync(50000);
     expect(f.client.connect).toHaveBeenCalledTimes(9);
     await vi.advanceTimersByTimeAsync(60000);
     expect(f.client.connect).toHaveBeenCalledTimes(9);
     expect((await f.controller.status()).phase).toBe('disconnected');
   } finally {vi.useRealTimers();}
 });
});

describe('bounded streams and control failure paths',()=>{
 async function direct(source:(signal:AbortSignal)=>AsyncIterable<unknown>,options:{buffer?:number;blocked?:boolean;headers?:boolean}={}){
  const {EventEmitter}=await import('node:events');const req:any=new EventEmitter();req.method='GET';req.url='/events';const res:any=new EventEmitter();Object.assign(res,{headersSent:options.headers??false,destroyed:false,writableLength:options.buffer??0,statusCode:200,headers:{},chunks:[]});res.setHeader=(key:string,value:string)=>res.headers[key]=value;res.flushHeaders=()=>res.headersSent=true;res.write=(text:string)=>{res.chunks.push(text);return !options.blocked;};res.end=(text?:string)=>{res.chunks.push(text);res.ended=true;};const route=createRemoteControlRoute({events:source} as any,{admit:async()=>({peer:{principal:{kind:'owner'}}})});const running=route.handler(req,res);return {req,res,running};
 }
 it('SSE backpressure resumes only on drain and removes listeners',async()=>{const f=await direct(async function*(){yield {type:'ready'};},{blocked:true});await vi.waitFor(()=>expect(f.res.chunks).toHaveLength(1));expect(f.res.chunks[0]).toContain('retry: 1000');f.res.emit('drain');await f.running;expect(f.res.listenerCount('drain')).toBe(0);expect(f.res.listenerCount('close')).toBe(0);expect(f.res.ended).toBe(true);});
 it('SSE backpressure socket close aborts only observer and cleans listeners',async()=>{let aborted=false;const f=await direct(async function*(signal){signal.addEventListener('abort',()=>aborted=true);yield {type:'ready'};},{blocked:true});await vi.waitFor(()=>expect(f.res.chunks).toHaveLength(1));f.res.emit('close');await f.running;expect(aborted).toBe(true);expect(f.res.listenerCount('close')).toBe(0);});
 it('SSE stalled drain is bounded at five seconds',async()=>{vi.useFakeTimers();try{const f=await direct(async function*(){yield {type:'ready'};},{blocked:true});await vi.advanceTimersByTimeAsync(5000);await f.running;expect(f.res.ended).toBe(true);expect(f.res.listenerCount('drain')).toBe(0);}finally{vi.useRealTimers();}});
 it('SSE keepalive is bounded, source abort and oversized frame end cleanly',async()=>{vi.useFakeTimers();try{let cleaned=false;const f=await direct(async function*(signal){try{yield {type:'ready'};await new Promise<void>(resolve=>signal.addEventListener('abort',()=>resolve()));}finally{cleaned=true;}});await vi.advanceTimersByTimeAsync(15000);expect(f.res.chunks.some((v:string)=>v?.startsWith(': keepalive'))).toBe(true);f.res.emit('close');await f.running;expect(cleaned).toBe(true);}finally{vi.useRealTimers();}const large=await direct(async function*(){yield {text:'x'.repeat(4*1024*1024)};});await large.running;expect(large.res.statusCode).toBe(400);const buffered=await direct(async function*(){yield {type:'ready'};},{buffer:1024*1024+1});await buffered.running;expect(buffered.res.statusCode).toBe(400);});
 it('already aborted observer produces no frame and cannot cancel Native agent',async()=>{const f=await fixture();await f.connect();const abort=new AbortController();abort.abort();const stream=f.controller.follow('session',abort.signal)[Symbol.asyncIterator]();expect((await stream.next()).done).toBe(true);expect(f.client.rpc).not.toHaveBeenCalled();});
 it('independent metadata disk failure blocks admission before external writes',async()=>{const f=await fixture();await f.connect();await rm(join(f.dir,'remote-control.json'));await mkdir(join(f.dir,'remote-control.json'));await expect(f.controller.action(command)).rejects.toThrow();expect(f.client.action).not.toHaveBeenCalled();});
 it.each([{version:2,operations:{}},{version:1,operations:{op:{hash:'bad',hostId:'host',resource:'c',status:'unknown'}}}])('corrupt control structure fails closed %j',async content=>{const f=await fixture();await writeFile(join(f.dir,'remote-control.json'),JSON.stringify(content));await expect(f.controller.status()).rejects.toMatchObject({code:'CORRUPT_CONFIG'});});
 it('source/deploy missing role and malformed command fail before write',async()=>{const f=await fixture();await f.connect();await expect(f.controller.deploy('missing')).rejects.toMatchObject({code:'NOT_FOUND'});await expect(f.controller.action({} as any)).rejects.toMatchObject({code:'VALIDATION_ERROR'});const g=await fixture({loadLocalData:async()=>{throw Error('private local failure');}});await g.connect();await expect(g.controller.deploy('bot')).rejects.toMatchObject({code:'LOCAL_SOURCE_UNAVAILABLE'});});
 it('confirms a cold idle managed remote with the safe work probe before upgrade',async()=>{const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});await f.controller.connect();f.caps.activeWork=null;f.manager.probeActiveWork.mockResolvedValueOnce(true);expect((await f.controller.upgrade(true)).upgradePending).toBe(true);expect(f.manager.upgrade).toHaveBeenLastCalledWith(true,true,false,expect.any(Function));f.manager.probeActiveWork.mockResolvedValueOnce(null);expect((await f.controller.upgrade(true)).upgradePending).toBe(true);expect(f.manager.upgrade).toHaveBeenLastCalledWith(true,null,false,expect.any(Function));f.manager.probeActiveWork.mockResolvedValueOnce(false);expect((await f.controller.upgrade(true)).upgradePending).toBe(false);expect(f.manager.probeActiveWork).toHaveBeenCalledTimes(3);expect(f.manager.upgrade).toHaveBeenLastCalledWith(true,false,false,expect.any(Function));});
 it('fresh capability unknown/errors defer upgrade, token reread rejects stopped managed service',async()=>{const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});await f.controller.connect();f.caps.activeWork=null;expect((await f.controller.upgrade(true)).upgradePending).toBe(true);f.client.freshCapabilities.mockRejectedValue(new RemoteClientError('DISCONNECTED'));expect((await f.controller.upgrade(true)).upgradePending).toBe(true);f.manager.serviceInfo.mockResolvedValue(null as any);await expect(f.clientOptions.token()).rejects.toMatchObject({code:'AUTH_REQUIRED'});});
 it('no configured target rejects connect/lifecycle, external cannot prepare managed environment',async()=>{const f=await fixture();await expect(f.controller.connect()).rejects.toMatchObject({code:'INVALID_CONFIG'});await expect(f.controller.prepare(true)).rejects.toMatchObject({code:'INVALID_CONFIG'});await f.controller.saveHost(f.host);await expect(f.controller.prepare(true)).rejects.toMatchObject({code:'INVALID_STATE'});});
 it('immutable identity cannot be changed by saveHost or credential update',async()=>{const f=await fixture();await f.connect();await expect(f.controller.saveHost({...f.host,deploymentId:'replacement'},'new')).resolves.toMatchObject({host:{deploymentId:'remote'}});expect((await f.controller.status()).host?.deploymentId).toBe('remote');});
 it('operation host mismatch and late Native result never replace cache',async()=>{const f=await fixture();await f.connect();await f.controller.action(command);(f.controller as any).operations.op.hostId='other';await expect(f.controller.operation('op')).rejects.toMatchObject({code:'HOST_IDENTITY'});let resolve!:(v:any)=>void;f.client.rpc.mockImplementationOnce(()=>new Promise(r=>resolve=r));const state=f.controller.sessionState('session');await vi.waitFor(()=>expect(resolve).toBeTypeOf('function'));await f.controller.disconnect();resolve({running:true});await expect(state).rejects.toMatchObject({code:'DISCONNECTED'});});
 it('default factories construct own client/manager without remote network',async()=>{const f=await fixture();const {RemoteDshClient}=await import('../src/host/remote/client');const {RemoteServiceManager}=await import('../src/host/remote/service-manager');const spies=[vi.spyOn(RemoteDshClient.prototype,'connect').mockResolvedValue(f.caps),vi.spyOn(RemoteDshClient.prototype,'snapshot').mockResolvedValue(f.snapshot),vi.spyOn(RemoteServiceManager.prototype,'serviceInfo').mockResolvedValue(f.service),vi.spyOn(RemoteServiceManager.prototype,'openLoopbackTunnel').mockResolvedValue(f.tunnel),vi.spyOn(RemoteServiceManager.prototype,'closeLocal').mockResolvedValue()];const c=new LocalRemoteController({...f.options,createClient:undefined,createServiceManager:undefined});try{await c.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});expect((await c.connect()).phase).toBe('ready');}finally{await c.close();for(const spy of spies)spy.mockRestore();}});
});

describe('real controller Native wire contract',()=>{
 it('uses own HTTP cookie/mux and exact public Native page/state requests, without LocalDB',async()=>{
  const f=await fixture();const {WebSocketServer}=await import('ws');const seen:Array<{url:string;body:any}>=[];const sockets:any[]=[];
  const server=createServer(async(req,res)=>{
   const chunks:Buffer[]=[];for await(const chunk of req)chunks.push(Buffer.from(chunk));const raw=Buffer.concat(chunks).toString();const value=raw?JSON.parse(raw):undefined;seen.push({url:req.url!,body:value});
   if(req.url!.startsWith('/connect?')){res.writeHead(302,{'set-cookie':'api=wire; HttpOnly; Path=/','location':'/'});res.end();return;}
   if(req.headers.cookie!=='api=wire'){res.writeHead(401);res.end();return;}
   let result:any;if(req.url!.startsWith('/creator-studio/runtime/capabilities'))result=f.caps;else if(req.url!.startsWith('/creator-studio/runtime/snapshot'))result=f.snapshot;else if(req.url!.startsWith('/api/')){expect(value.type).toBe('client-request');expect(value.method).toBe(req.url!.slice(5));result={type:'server-response',rpcId:value.rpcId,result:{ok:true,value:value.payload.args.request}};}else{res.writeHead(404);res.end();return;}res.setHeader('Content-Type','application/json');res.end(JSON.stringify(result));
  });
  const ws=new WebSocketServer({noServer:true});server.on('upgrade',(req,socket,head)=>{if(req.headers.cookie!=='api=wire'){socket.destroy();return;}ws.handleUpgrade(req,socket,head,connected=>{sockets.push(connected);connected.on('message',bytes=>{const frame=JSON.parse(bytes.toString());if(frame.type==='open'&&frame.endpoint==='$events')connected.send(JSON.stringify({type:'item',streamId:frame.streamId,value:{type:'ready',clientId:'wire-client'}}));});});});
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));cleanups.push(async()=>{for(const socket of sockets)socket.terminate();await new Promise<void>(resolve=>ws.close(()=>resolve()));server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));});
  const local=vi.fn(async()=>{throw Error('broken local business database');});const controller=new LocalRemoteController({...f.options,loadLocalData:local,createClient:undefined});cleanups.push(()=>controller.close());
  await controller.saveHost({...f.host,url:'http://127.0.0.1:'+(server.address() as any).port},'secret');await controller.connect();
  expect(await controller.readSession('session',9,20)).toEqual({address:{kind:'session',sessionId:'session'},beforeSeq:9,maxMessages:20});
  expect(await controller.sessionState('session')).toEqual({sessionId:'session'});
  const page=seen.find(call=>call.url==='/api/session/events')!.body;expect(page.payload.args.request).toEqual({address:{kind:'session',sessionId:'session'},beforeSeq:9,maxMessages:20});expect(page.payload.args.request).not.toHaveProperty('sessionId');
  const state=seen.find(call=>call.url==='/api/session/state')!.body;expect(state.payload.args.request).toEqual({sessionId:'session'});expect(local).not.toHaveBeenCalled();
 });
 it('pins host hash across disconnect and process restart independently of LocalDB',async()=>{const f=await fixture();await f.connect();const metadata=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(metadata.identities.host).toEqual({deploymentId:'remote',hostHash:'hash'});await f.controller.close();const resumed=new LocalRemoteController(f.options);cleanups.push(()=>resumed.close());f.caps.hostHash='replacement-hash';await expect(resumed.connect()).rejects.toMatchObject({code:'HOST_IDENTITY'});expect(f.clientOptions.expectedHostHash).toBe('hash');});
 it('persists compact deployment references and tolerates local receipt storage failure after remote commit',async()=>{const f=await fixture();await f.connect();await f.controller.deploy('bot');const meta=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(meta.deploymentRefs.bot).toEqual({hostId:'host',roleId:'bot',hash:'a'.repeat(64)});expect(JSON.stringify(meta)).not.toContain('stable');await f.controller.close();const resumed=new LocalRemoteController(f.options);cleanups.push(()=>resumed.close());await resumed.connect();await rm(join(f.dir,'remote-control.json'));await mkdir(join(f.dir,'remote-control.json'));expect((await resumed.deploy('bot')).deployment.roleId).toBe('bot');expect((await resumed.status()).message).toContain('部署已提交');});
});

describe('committed receipt and lifetime final fences',()=>{
 it('committed action survives local receipt disk failure without becoming an unknown resend',async()=>{const f=await fixture();await f.connect();f.client.action.mockImplementationOnce(async(c)=>{await rm(join(f.dir,'remote-control.json'));await mkdir(join(f.dir,'remote-control.json'));return {receipt:{operationId:c.operationId,action:c.action,status:'committed'},snapshot:structuredClone(f.snapshot)};});const result=await f.controller.action(command);expect(result.receipt.status).toBe('committed');expect(result.receipt.viewUnavailable).toBe(true);expect(f.client.action).toHaveBeenCalledOnce();expect((await f.controller.status()).runtime).toEqual(f.snapshot);});
 it('committed action with unavailable/mismatched view preserves receipt and last confirmed cache',async()=>{const f=await fixture();await f.connect();f.client.action.mockResolvedValueOnce({receipt:{operationId:'op',action:command.action,status:'committed'},snapshot:{...f.snapshot,deploymentId:'replacement'}});const result=await f.controller.action(command);expect(result.receipt.status).toBe('committed');expect(result.receipt.viewUnavailable).toBe(true);expect(result.snapshot).toBeUndefined();expect((await f.controller.status()).runtime?.deploymentId).toBe('remote');});
 it('reconnect snapshot failure preserves last confirmed cache',async()=>{const f=await fixture();await f.connect();await f.controller.disconnect();f.client.snapshot.mockRejectedValueOnce(new RemoteClientError('DISCONNECTED'));await expect(f.controller.connect()).rejects.toMatchObject({code:'DISCONNECTED'});expect((await f.controller.status()).runtime).toEqual(f.snapshot);});
 it('configuration transition blocks new write admission until immutable target is settled',async()=>{const f=await fixture();await f.connect();let finish!:(v:any)=>void;f.client.freshCapabilities.mockImplementationOnce(()=>new Promise(r=>finish=r));const changing=f.controller.saveHost({...f.host,id:'other'});await vi.waitFor(()=>expect(finish).toBeTypeOf('function'));await expect(f.controller.action(command)).rejects.toMatchObject({code:'INVALID_STATE'});finish({...f.caps,activeWork:false});await changing;expect(f.client.action).not.toHaveBeenCalled();});
});

describe('confirmed upgrade identity continuity',()=>{
 async function managed(){const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});await f.controller.connect();return f;}
 it('healthy confirmed upgrade releases only old hash and preserves deployment/op namespaces across restart',async()=>{const f=await managed();await f.controller.action(command);await f.controller.deploy('bot');f.manager.upgrade.mockResolvedValueOnce({deferred:false,service:{...f.service,archiveHash:f.managerOptions.archiveHash}} as any);expect((await f.controller.upgrade(true)).phase).toBe('disconnected');const before=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(before.identities.managed).toEqual({deploymentId:'remote'});expect(before.operations.op.status).toBe('committed');expect(before.deploymentRefs.bot.hash).toBe('a'.repeat(64));expect((await f.controller.status()).host?.deploymentId).toBe('remote');await f.controller.close();f.caps.hostHash='new-host-js-hash';const resumed=new LocalRemoteController(f.options);cleanups.push(()=>resumed.close());expect((await resumed.connect()).phase).toBe('ready');expect(f.clientOptions.expectedDeploymentId).toBe('remote');expect(f.clientOptions.expectedHostHash).toBeUndefined();const after=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(after.identities.managed).toEqual({deploymentId:'remote',hostHash:'new-host-js-hash'});expect(after.operations.op.status).toBe('committed');await resumed.disconnect();f.caps.deploymentId='new-deployment';await expect(resumed.connect()).rejects.toMatchObject({code:'HOST_IDENTITY'});});
 it.each(['deferred','failed','unhealthy'] as const)('%s upgrade does not release old hash',async mode=>{const f=await managed();if(mode==='deferred'){f.manager.upgrade.mockResolvedValueOnce({deferred:true} as any);expect((await f.controller.upgrade(true)).upgradePending).toBe(true);}else if(mode==='failed'){f.manager.upgrade.mockRejectedValueOnce(new RemoteClientError('UPGRADE_FAILED_RETAINED'));await expect(f.controller.upgrade(true)).rejects.toMatchObject({code:'UPGRADE_FAILED_RETAINED'});}else{f.manager.upgrade.mockResolvedValueOnce({deferred:false,service:{...f.service,archiveHash:'not-the-local-archive'}} as any);await f.controller.upgrade(true);}const stored=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(stored.identities.managed.hostHash).toBe('hash');f.caps.hostHash='new-host-js-hash';await expect(f.controller.connect()).rejects.toMatchObject({code:'HOST_IDENTITY'});expect(f.clientOptions.expectedHostHash).toBe('hash');});
 it('successful transport cannot authorize a different deployment identity',async()=>{const f=await managed();f.manager.upgrade.mockResolvedValueOnce({deferred:false,service:{...f.service,deploymentId:'replacement',archiveHash:f.managerOptions.archiveHash}} as any);await expect(f.controller.upgrade(true)).rejects.toMatchObject({code:'HOST_IDENTITY'});const stored=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(stored.identities.managed).toEqual({deploymentId:'remote',hostHash:'hash'});expect((await f.controller.status()).host?.deploymentId).toBe('remote');f.caps.deploymentId='replacement';await expect(f.controller.connect()).rejects.toMatchObject({code:'HOST_IDENTITY'});});
 it('identity release persistence failure restores the in-memory hash pin',async()=>{const f=await managed();f.manager.upgrade.mockImplementationOnce(async()=>{await rm(join(f.dir,'remote-control.json'));await mkdir(join(f.dir,'remote-control.json'));return {deferred:false,service:{...f.service,archiveHash:f.managerOptions.archiveHash}} as any;});await expect(f.controller.upgrade(true)).rejects.toThrow();expect((f.controller as any).identities.managed).toEqual({deploymentId:'remote',hostHash:'hash'});});
  it('healthy explicit start releases a stale hash pin and preserves deployment and operation namespaces',async()=>{const f=await managed();await f.controller.action(command);await f.controller.disconnect();f.manager.start.mockResolvedValueOnce({...f.service,archiveHash:f.managerOptions.archiveHash} as any);await f.controller.start(true);const before=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(before.identities.managed).toEqual({deploymentId:'remote'});expect(before.operations.op.status).toBe('committed');f.caps.hostHash='new-host-js-hash';expect((await f.controller.connect()).phase).toBe('ready');expect(f.clientOptions.expectedDeploymentId).toBe('remote');expect(f.clientOptions.expectedHostHash).toBeUndefined();const after=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(after.identities.managed).toEqual({deploymentId:'remote',hostHash:'new-host-js-hash'});});
  it('fresh confirmed prepare clears a stale identity before first use of a new environment',async()=>{const f=await managed();await f.controller.disconnect();f.manager.prepare.mockResolvedValueOnce({fresh:true} as any);await f.controller.prepare(true);const hosts=JSON.parse(await readFile(join(f.dir,'remote-hosts.json'),'utf8'));expect(hosts.host.deploymentId).toBeUndefined();expect(hosts.records.managed.host.deploymentId).toBeUndefined();expect(JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8')).identities.managed).toBeUndefined();f.caps.deploymentId='fresh-deployment';f.caps.hostHash='fresh-hash';f.snapshot.deploymentId='fresh-deployment';f.manager.start.mockResolvedValueOnce({...f.service,deploymentId:'fresh-deployment',archiveHash:f.managerOptions.archiveHash} as any);await f.controller.start(true);expect((await f.controller.connect()).phase).toBe('ready');expect(JSON.parse(await readFile(join(f.dir,'remote-hosts.json'),'utf8')).host.deploymentId).toBe('fresh-deployment');});
  it('new user can prepare, start and connect a fresh managed host',async()=>{const f=await fixture();await f.controller.saveHost({id:'new-host',name:'新主机',mode:'managed',sshAlias:'owned'});f.manager.prepare.mockResolvedValueOnce({fresh:true} as any);await f.controller.prepare(true);f.manager.start.mockResolvedValueOnce({...f.service,deploymentId:'first-deployment',archiveHash:f.managerOptions.archiveHash} as any);await f.controller.start(true);f.caps.deploymentId='first-deployment';f.caps.hostHash='first-hash';f.snapshot.deploymentId='first-deployment';expect((await f.controller.connect()).phase).toBe('ready');expect(JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8')).identities['new-host']).toEqual({deploymentId:'first-deployment',hostHash:'first-hash'});});
  it('existing environment prepare keeps the pinned identity until a healthy start',async()=>{const f=await managed();await f.controller.disconnect();f.manager.prepare.mockResolvedValueOnce({fresh:false} as any);await f.controller.prepare(true);const stored=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(stored.identities.managed).toEqual({deploymentId:'remote',hostHash:'hash'});expect((await f.controller.status()).host?.deploymentId).toBe('remote');});
  it('fresh prepare retains the old identity while operations are unsettled',async()=>{const f=await managed();f.client.action.mockRejectedValueOnce(new RemoteClientError('UNKNOWN'));await expect(f.controller.action(command)).rejects.toThrow();await f.controller.disconnect();f.manager.prepare.mockResolvedValueOnce({fresh:true} as any);await f.controller.prepare(true);expect(JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8')).identities.managed).toEqual({deploymentId:'remote',hostHash:'hash'});expect((await f.controller.status()).message).toContain('未结算');});
  it('connect enforces the cached deployment identity even when host config lacks deploymentId',async()=>{const f=await fixture();await f.controller.saveHost({id:'managed',name:'托管',mode:'managed',sshAlias:'owned'});await f.controller.connect();await f.controller.close();const hosts=JSON.parse(await readFile(join(f.dir,'remote-hosts.json'),'utf8'));delete hosts.host.deploymentId;delete hosts.records.managed.host.deploymentId;await writeFile(join(f.dir,'remote-hosts.json'),JSON.stringify(hosts));const resumed=new LocalRemoteController(f.options);cleanups.push(()=>resumed.close());f.caps.deploymentId='replacement';await expect(resumed.connect()).rejects.toMatchObject({code:'HOST_IDENTITY'});expect(f.clientOptions.expectedDeploymentId).toBe('remote');});
  it.each(['unhealthy','deployment'] as const)('%s explicit start keeps the old hash pin',async mode=>{const f=await managed();await f.controller.disconnect();if(mode==='unhealthy'){f.manager.start.mockResolvedValueOnce({...f.service,archiveHash:'not-the-local-archive'} as any);await f.controller.start(true);expect((await f.controller.status()).message).toContain('尚未核验');}else{f.manager.start.mockResolvedValueOnce({...f.service,deploymentId:'replacement',archiveHash:f.managerOptions.archiveHash} as any);await expect(f.controller.start(true)).rejects.toMatchObject({code:'HOST_IDENTITY'});}const stored=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(stored.identities.managed.hostHash).toBe('hash');f.caps.hostHash='new-host-js-hash';await expect(f.controller.connect()).rejects.toMatchObject({code:'HOST_IDENTITY'});});
  it('start identity release persistence failure restores the in-memory hash pin',async()=>{const f=await managed();await f.controller.disconnect();f.manager.start.mockImplementationOnce(async()=>{await rm(join(f.dir,'remote-control.json'));await mkdir(join(f.dir,'remote-control.json'));return {...f.service,archiveHash:f.managerOptions.archiveHash} as any;});await expect(f.controller.start(true)).rejects.toThrow();expect((f.controller as any).identities.managed).toEqual({deploymentId:'remote',hostHash:'hash'});});
  it('fresh prepare identity persistence failure restores the in-memory identity',async()=>{const f=await managed();await f.controller.disconnect();f.manager.prepare.mockImplementationOnce(async()=>{await rm(join(f.dir,'remote-control.json'));await mkdir(join(f.dir,'remote-control.json'));return {fresh:true} as any;});await expect(f.controller.prepare(true)).rejects.toThrow();expect((f.controller as any).identities.managed).toEqual({deploymentId:'remote',hostHash:'hash'});});
  it('fresh prepare host identity reset failure restores the in-memory identity',async()=>{const f=await managed();await f.controller.disconnect();const hostsPath=join(f.dir,'remote-hosts.json');await rm(hostsPath);await mkdir(hostsPath);f.manager.prepare.mockResolvedValueOnce({fresh:true} as any);await expect(f.controller.prepare(true)).rejects.toThrow();expect((f.controller as any).identities.managed).toEqual({deploymentId:'remote',hostHash:'hash'});});
  it('fresh prepare clears a host deployment pin even when the control identity cache is missing',async()=>{const f=await managed();await f.controller.disconnect();await f.controller.close();await writeFile(join(f.dir,'remote-control.json'),JSON.stringify({version:1,operations:{},deploymentRefs:{}}));const resumed=new LocalRemoteController(f.options);cleanups.push(()=>resumed.close());f.manager.prepare.mockResolvedValueOnce({fresh:true} as any);await resumed.prepare(true);const hosts=JSON.parse(await readFile(join(f.dir,'remote-hosts.json'),'utf8'));expect(hosts.host.deploymentId).toBeUndefined();expect(hosts.records.managed.host.deploymentId).toBeUndefined();});
});

describe('exact native answer contracts',()=>{
 async function interaction(event:string,request:Record<string,unknown>){const f=await fixture();await f.connect();f.frames=[{type:'interaction',interaction:{eventId:'native-event',agentId:'session',event,request,generation:1,bootId:'boot'}}];const stream=f.controller.events()[Symbol.asyncIterator]();await stream.next();cleanups.push(async()=>{await stream.return?.();});return f;}
 it.each(['allowed-once','rejected','cancelled','unavailable'])('approval/request returns exact native %s outcome',async outcome=>{const f=await interaction('approval/request',{toolName:'test-tool',callId:'call'});await f.controller.answer('native-event',outcome,'decision');expect(f.client.answer).toHaveBeenCalledWith('native-event',{kind:'result',value:outcome},'decision');});
 it.each([true,false,{approved:true},{approved:false},'allowed','approve',{},null])('approval/request rejects non-native outcome %j',async outcome=>{const f=await interaction('approval/request',{toolName:'test-tool'});await expect(f.controller.answer('native-event',outcome,'decision')).rejects.toMatchObject({code:'VALIDATION_ERROR'});expect(f.client.answer).not.toHaveBeenCalled();});
 const question={id:'q',question:'Choose',options:[{label:'yes'},{label:'no'}]};
 it.each([{answers:[{id:'q',selected:['yes']}]},{answers:[{id:'q',selected:[]}]},{answers:[{id:'q',selected:[],custom:'Other'}]}])('generic question accepts complete structured batch %j',async outcome=>{const f=await interaction('user-questions/request',{questions:[question]});await f.controller.answer('native-event',outcome,'decision');expect(f.client.answer).toHaveBeenCalledWith('native-event',{kind:'result',value:outcome},'decision');});
 it.each([{},'allowed-once',{answers:[]},{answers:[{id:'other',selected:[]}]},{answers:[{id:'q',selected:['forged']}]},{answers:[{id:'q',selected:['yes','no']}]},{answers:[{id:'q',selected:['yes','yes']}]},{answers:[{id:'q',selected:['yes'],custom:'Other'}]},{answers:[{id:'q',selected:'yes'}]},{answers:[{id:'q',selected:[],custom:42}]},{answers:[{id:'q',selected:[],extra:true}]},{answers:[{id:'q',selected:[]}],approved:true}])('question rejects malformed or unauthorized batch %j',async outcome=>{const f=await interaction('user-questions/request',{questions:[question]});await expect(f.controller.answer('native-event',outcome,'decision')).rejects.toMatchObject({code:'VALIDATION_ERROR'});expect(f.client.answer).not.toHaveBeenCalled();});
 it('batch requires each question exactly once and respects native multiSelect',async()=>{const f=await interaction('user-questions/request',{questions:[{...question,multiSelect:true},{id:'second',question:'Free text'}]});await expect(f.controller.answer('native-event',{answers:[{id:'q',selected:[]},{id:'q',selected:[]}]},'decision')).rejects.toMatchObject({code:'VALIDATION_ERROR'});const outcome={answers:[{id:'q',selected:['yes','no'],custom:'More'},{id:'second',selected:[],custom:'Free'}]};await f.controller.answer('native-event',outcome,'decision');expect(f.client.answer).toHaveBeenCalledWith('native-event',{kind:'result',value:outcome},'decision');});
 it('question approval intent remains a structured offered label, never a free-text grant',async()=>{const f=await interaction('user-questions/request',{questions:[{...question,detail:'Scope',intent:{kind:'approval',approve:'yes',reject:'no'}}]});await expect(f.controller.answer('native-event',{answers:[{id:'q',selected:[],custom:'allowed-once'}]},'decision')).rejects.toMatchObject({code:'VALIDATION_ERROR'});const outcome={answers:[{id:'q',selected:['yes']}]};await f.controller.answer('native-event',outcome,'decision');expect(f.client.answer).toHaveBeenCalledWith('native-event',{kind:'result',value:outcome},'decision');});
 it.each([{event:'unknown/waterfall',request:{}},{event:'user/question',request:{questions:[question]}},{event:'approval/request',request:{}},{event:'user-questions/request',request:{questions:[]}},{event:'user-questions/request',request:{questions:[{id:'q'}]}},{event:'user-questions/request',request:{questions:[question,question]}},{event:'user-questions/request',request:{questions:[{...question,multiSelect:'yes'}]}},{event:'user-questions/request',request:{questions:[{...question,options:[{label:1}]}]}}])('unsupported/malformed native event is not displayed or answered %j',async frame=>{const f=await fixture();await f.connect();f.frames=[{type:'interaction',interaction:{eventId:'unsupported',agentId:'session',event:frame.event,request:frame.request as any,generation:1,bootId:'boot'}},{type:'ready',generation:1,bootId:'boot'}];const stream=f.controller.events()[Symbol.asyncIterator]();expect((await stream.next()).value).toMatchObject({type:'ready'});await expect(f.controller.answer('unsupported','allowed-once','decision')).rejects.toMatchObject({code:'EXPIRED_EVENT'});expect(f.client.answer).not.toHaveBeenCalled();await stream.return?.();});
});

describe('real HTTP control to runtime operation settlement',()=>{
 it.each(['admitted','unknown'] as const)('HTTP first chat %s permits explicit discard/abandon without input replay',async mode=>{
  const f=await fixture();const {RemoteStudioCoordinator}=await import('../src/host/remote/runtime');const {createRemoteRuntimeHandler}=await import('../src/host/remote/server');const {WebSocketServer}=await import('ws');
  const live=new Map<string,any>();const creates:any[]=[],inputs:any[]=[],eventLogs=new Map<string,any[]>();
  const services:any={agents:{create:vi.fn(async(call:any)=>{creates.push(call);const events:any[]=[];const agent:any={id:call.sessionId,session:{header:{id:call.sessionId,...call.meta},readEvents:async()=>events},status:'idle',model:{current:()=>call.agentOptions},inbox:{nextTurn:[],nextStep:[],clear(){this.nextTurn=[];this.nextStep=[];}},followup(m:any){inputs.push(m);events.push({type:'agent/inbox/spliced',data:{inserted:[m]}});this.inbox.nextTurn.push(m);},whenIdle:vi.fn(async()=>{throw Error('stop observation lost');})};await call.setup({get:()=>({section:vi.fn()})});live.set(call.sessionId,agent);eventLogs.set(call.sessionId,events);return {agent};}),get:(id:string)=>live.get(id),resume:vi.fn()},agentPresets:{resolve:async(id:string)=>({id:id||'standard'}),mount:vi.fn(),inspectCompositions:()=>[]},agentDefaultModel:{currentSelection:()=>({provider:'test',model:'model'})},nativeLlm:{resolveModelInfo:async()=>({inputModalities:['text','image']})},sessionController:{prompt:vi.fn(async(r:any)=>{const a=live.get(r.sessionId);const m={id:r.requestId,source:{kind:'user',rpcId:r.requestId},content:r.content};a.inbox.nextTurn.push(m);inputs.push(m);eventLogs.get(r.sessionId)!.push({type:'agent/inbox/spliced',data:{inserted:[m]}});return {accepted:true};}),cancel:vi.fn(async()=>({accepted:true}))}};
  const runtime=new RemoteStudioCoordinator({rootDir:join(f.dir,'runtime'),services,hostHash:'wire-runtime',runtimeOnly:true});await runtime.init();cleanups.push(async()=>runtime.close());
  const remoteHandler=createRemoteRuntimeHandler(runtime,{admit:(req)=>req.headers.cookie==='api=runtime'?{peer:{principal:{kind:'owner'}}}:{rejection:401}});const nativeAnswers:any[]=[];const sockets:any[]=[];let eventsStream:string|undefined;
  const remote=createServer(async(req,res)=>{if(req.url!.startsWith('/connect?')){res.writeHead(302,{'set-cookie':'api=runtime; HttpOnly; Path=/','location':'/'});res.end();return;}if(req.url!.startsWith('/api/')){if(req.headers.cookie!=='api=runtime'){res.writeHead(401);res.end();return;}const chunks:Buffer[]=[];for await(const part of req)chunks.push(Buffer.from(part));const rpc=JSON.parse(Buffer.concat(chunks).toString());expect(rpc.method).toBe('$events/result');nativeAnswers.push(rpc.payload.args.request);res.setHeader('Content-Type','application/json');res.end(JSON.stringify({type:'server-response',rpcId:rpc.rpcId,result:{ok:true,value:{settled:true}}}));return;}await remoteHandler(req,res);});
  const ws=new WebSocketServer({noServer:true});remote.on('upgrade',(req,socket,head)=>{if(req.headers.cookie!=='api=runtime'){socket.destroy();return;}ws.handleUpgrade(req,socket,head,connected=>{sockets.push(connected);connected.on('message',bytes=>{const frame=JSON.parse(bytes.toString());if(frame.type==='open'&&frame.endpoint==='$events'){eventsStream=frame.streamId;connected.send(JSON.stringify({type:'item',streamId:frame.streamId,value:{type:'ready',clientId:'native-controller'}}));}});});});
  await new Promise<void>(resolve=>remote.listen(0,'127.0.0.1',resolve));cleanups.push(async()=>{for(const socket of sockets)socket.terminate();await new Promise<void>(resolve=>ws.close(()=>resolve()));remote.closeAllConnections();await new Promise<void>(resolve=>remote.close(()=>resolve()));});
  const controller=new LocalRemoteController({...f.options,createClient:undefined,loadLocalData:async()=>{throw Error('LocalDB unavailable');}});cleanups.push(()=>controller.close());const local=await http(controller);const post=async(path:string,value:any)=>{const response=await fetch(local.url+path,{method:'POST',body:JSON.stringify(value)});expect(response.status).toBe(200);return response.json();};
  await post('/host',{host:{...f.host,url:'http://127.0.0.1:'+(remote.address() as any).port},token:'secret'});await post('/connect',{});
  const made=await post('/action',{operationId:'create-wire',action:'conversation.create',conversationId:'wire-conversation',payload:{conversationId:'wire-conversation'}});expect(made.receipt.status).toBe('committed');const snapshot=await runtime.snapshot('wire-conversation');const roleId=snapshot.data.roles[0].id;
  if(mode==='unknown')services.sessionController.prompt.mockRejectedValueOnce(Error('Native admission unavailable before any input'));
  const sent=await post('/action',{operationId:'chat-wire',action:'conversation.chat',conversationId:'wire-conversation',expectedRevision:snapshot.revisions['conversation:wire-conversation']??0,payload:{text:'Synthetic no-model wire input',botId:roleId}});expect(sent.receipt.status).toBe(mode);const bound=await runtime.snapshot('wire-conversation');const sessionId=bound.data.conversations.find(c=>c.id==='wire-conversation')!.sessionId,creationId=bound.data.creations.find(c=>c.conversationId==='wire-conversation')!.id;expect(creates).toHaveLength(1);expect(inputs).toHaveLength(mode==='unknown'?0:1);
  if(mode==='unknown'){
    for(const action of ['conversation.chat','conversation.bot.set','conversation.model.set']){const response=await fetch(local.url+'/action',{method:'POST',body:JSON.stringify({operationId:'blocked-'+action,action,conversationId:'wire-conversation',expectedRevision:bound.revisions['conversation:wire-conversation']??0,payload:{text:'Do not resend',botId:roleId}})});expect(response.status).toBe(409);expect((await response.json()).error.code).toBe('UNKNOWN_RESULT');}
    const cleared=await post('/action',{operationId:'discard-wire',action:'session.queue.clear',conversationId:'wire-conversation',expectedRevision:bound.revisions['conversation:wire-conversation']??0,payload:{}});expect(cleared.receipt.status).toBe('committed');expect(services.sessionController.cancel).not.toHaveBeenCalled();expect(agentCount()).toBe(0);
  }
  function agentCount(){return inputs.length;}
  const abort=new AbortController();const eventResponse=await fetch(local.url+'/events',{signal:abort.signal});const reader=eventResponse.body!.getReader();expect(new TextDecoder().decode((await reader.read()).value)).toContain('ready');
  sockets[0].send(JSON.stringify({type:'item',streamId:eventsStream,value:{type:'waterfall',eventId:'approval-wire',agentId:sessionId,event:'approval/request',request:{toolName:'synthetic-tool',callId:'call-wire'}}}));const approvalFrame=new TextDecoder().decode((await reader.read()).value);expect(approvalFrame).toContain('approval/request');
  const rejected=await fetch(local.url+'/answer',{method:'POST',body:JSON.stringify({eventId:'approval-wire',outcome:{approved:true},decisionId:'approval-decision'})});expect(rejected.status).toBe(400);expect(nativeAnswers).toHaveLength(0);await post('/answer',{eventId:'approval-wire',outcome:'allowed-once',decisionId:'approval-decision'});expect(nativeAnswers).toEqual([{clientId:'native-controller',eventId:'approval-wire',outcome:{kind:'result',value:'allowed-once'}}]);abort.abort();await reader.cancel().catch(()=>{});
  const agent=live.get(sessionId),events=eventLogs.get(sessionId)!;agent.status='running';events.push({type:'turn/start',data:{}});const before=await runtime.snapshot('wire-conversation');
  const abandon=await post('/action',{operationId:'abandon-wire',action:'creation.abandon',conversationId:'wire-conversation',creationId,expectedRevision:before.revisions['creation:'+creationId]??0,payload:{queue:'discard'}});expect(abandon.receipt.status).toBe('unknown');expect(services.sessionController.cancel).toHaveBeenCalledOnce();expect(agent.whenIdle).toHaveBeenCalledOnce();
  if(mode==='unknown'){const requestedOnly=await (await fetch(local.url+'/operation?operationId=chat-wire')).json();expect(requestedOnly.status).toBe('unknown');const stillLocked=await fetch(local.url+'/host',{method:'POST',body:JSON.stringify({host:{...f.host,id:'another',url:'http://127.0.0.1:'+(remote.address() as any).port}})});expect(stillLocked.status).toBe(409);expect((await stillLocked.json()).error.code).toBe('INVALID_STATE');}
  const operation=async()=>{const response=await fetch(local.url+'/operation?operationId=abandon-wire');expect(response.status).toBe(200);return response.json();};expect((await operation()).status).toBe('unknown');agent.status='idle';expect((await operation()).status).toBe('unknown');events.push({type:'turn/end',data:{}});const settled=await operation();expect(settled).toMatchObject({operationId:'abandon-wire',status:'committed',result:{abandoned:true}});
  const latest=await (await fetch(local.url+'/snapshot?conversationId=wire-conversation')).json();expect(latest.terminations[creationId].abandonedAt).toBeTruthy();expect(latest.data.creations[0].completedAt).toBeUndefined();const metadata=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(metadata.operations['abandon-wire'].status).toBe('committed');expect(services.sessionController.cancel).toHaveBeenCalledOnce();expect(agent.whenIdle).toHaveBeenCalledOnce();expect(services.agents.create).toHaveBeenCalledOnce();expect(services.agents.resume).not.toHaveBeenCalled();expect(services.sessionController.prompt).toHaveBeenCalledOnce();
  if(mode==='unknown'){expect(inputs).toHaveLength(0);expect(metadata.operations['chat-wire'].status).toBe('unknown');const original=await (await fetch(local.url+'/operation?operationId=chat-wire')).json();expect(original).toMatchObject({operationId:'chat-wire',status:'committed',result:{conversationId:'wire-conversation',creationId,sessionId,deliveryTerminated:true,inputAcceptanceUnknown:true,terminationReason:'abandoned'}});expect(original.status).not.toBe('admitted');expect(original.error).toBeUndefined();const settledMetadata=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(settledMetadata.operations['chat-wire'].status).toBe('committed');expect((runtime as any).db().outbox('chat-wire').every((input:any)=>input.status==='cut')).toBe(true);const fenced=await fetch('http://127.0.0.1:'+(remote.address() as any).port+'/creator-studio/runtime/action',{method:'POST',headers:{Cookie:'api=runtime'},body:JSON.stringify({operationId:'late-old-input',action:'conversation.chat',conversationId:'wire-conversation',expectedRevision:latest.revisions['conversation:wire-conversation']??0,payload:{text:'Old input must not revive',botId:roleId}})});const refused=await fenced.json();expect(refused.receipt.status).toBe('rejected');expect(services.sessionController.prompt).toHaveBeenCalledOnce();expect(inputs).toHaveLength(0);await post('/host',{host:{...f.host,id:'another',url:'http://127.0.0.1:'+(remote.address() as any).port}});expect((await controller.status()).host?.id).toBe('another');expect(services.sessionController.cancel).toHaveBeenCalledOnce();expect(services.sessionController.prompt).toHaveBeenCalledOnce();}
 });
});

describe('explicit stop escapes unknown input locks',()=>{
 it.each(['session.cancel','session.queue.clear','creation.abandon','conversation.stop'])('%s accepts a new stable explicit CAS command while preserving old unknown receipt',async action=>{const f=await fixture();await f.connect();f.client.action.mockResolvedValueOnce({receipt:{operationId:'op',action:command.action,status:'unknown' as any},snapshot:f.snapshot});expect((await f.controller.action(command)).receipt.status).toBe('unknown');const stop={operationId:'stop',action,conversationId:'conversation',creationId:'creation',expectedRevision:0,payload:action==='creation.abandon'?{queue:'discard'}:{}};expect((await f.controller.action(stop)).receipt.status).toBe('committed');const metadata=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));expect(metadata.operations.op.status).toBe('unknown');expect(metadata.operations.stop.status).toBe('committed');expect(f.client.action).toHaveBeenCalledTimes(2);await f.controller.action(stop);expect(f.client.action).toHaveBeenCalledTimes(2);});
 it.each(['session.cancel','session.queue.clear','creation.abandon','conversation.stop'])('%s missing explicit CAS cannot bypass unknown lock',async action=>{const f=await fixture();await f.connect();f.client.action.mockResolvedValueOnce({receipt:{operationId:'op',action:command.action,status:'unknown' as any},snapshot:f.snapshot});await f.controller.action(command);await expect(f.controller.action({operationId:'stop',action,conversationId:'conversation',payload:{}})).rejects.toMatchObject({code:'VALIDATION_ERROR'});expect(f.client.action).toHaveBeenCalledOnce();});
 it('creation-only ordinary writes are normalized to unknown conversation lock, explicit abandon remains allowed',async()=>{const f=await fixture();await f.connect();f.client.action.mockResolvedValueOnce({receipt:{operationId:'op',action:command.action,status:'unknown' as any},snapshot:f.snapshot});await f.controller.action(command);await expect(f.controller.action({operationId:'execute',action:'creation.execute',creationId:'creation',expectedRevision:0,payload:{title:'No replay',content:'No replay'}})).rejects.toMatchObject({code:'UNKNOWN_RESULT'});expect((await f.controller.action({operationId:'abandon',action:'creation.abandon',creationId:'creation',expectedRevision:0,payload:{queue:'discard'}})).receipt.status).toBe('committed');expect(f.client.action).toHaveBeenCalledTimes(2);});
});

describe('multi-host selection and local removal',()=>{
 const manual={id:'host',name:'手动',mode:'managed' as const,sshHost:'dev.example.com',sshUser:'alice',sshPort:2222,sshIdentityFile:'~/.ssh/id_ed25519'};
 const other={id:'other',name:'另一台',mode:'managed' as const,sshAlias:'owned'};
 it('lists active and retained candidate hosts without credentials',async()=>{
   const f=await fixture();
   await f.controller.saveHost(manual,'secret');
   await f.controller.saveHost(other);
   const listed=await f.controller.hosts();
   expect(listed).toEqual({activeId:'other',hosts:[{host:manual,active:false},{host:other,active:true}]});
   expect(await f.controller.listHosts()).toEqual(listed);
   expect(JSON.stringify(listed)).not.toContain('secret');
   const stored=JSON.parse(await readFile(join(f.dir,'remote-hosts.json'),'utf8'));
   expect(stored.records.host.host).toEqual(manual);
   expect(stored.records.host.credentialRef).toMatch(/^CREATOR_STUDIO_REMOTE_/);
   await expect(f.controller.activateHost('__proto__')).rejects.toMatchObject({code:'NOT_FOUND'});
   await expect(f.controller.removeHost('constructor')).rejects.toMatchObject({code:'NOT_FOUND'});
 });
 it('activates a retained host, clears local observation and never auto connects or cancels remote work',async()=>{
   const f=await fixture();
   await f.controller.saveHost(manual,'secret');
   await f.controller.saveHost(other,'other-secret');
   await f.controller.connect();
   expect((await f.controller.status()).phase).toBe('ready');
   f.caps.activeWork=true;
   const view=await f.controller.activateHost('host');
   expect(view).toEqual({host:manual,phase:'disconnected'});
   expect(view.capabilities).toBeUndefined();expect(view.runtime).toBeUndefined();
   expect(f.client.close).toHaveBeenCalledOnce();expect(f.tunnel.close).toHaveBeenCalledOnce();expect(f.manager.closeLocal).toHaveBeenCalledOnce();
   expect(f.client.connect).toHaveBeenCalledOnce();
   expect(f.client.action).not.toHaveBeenCalled();expect(f.client.rpc).not.toHaveBeenCalled();
   expect(f.manager.prepare).not.toHaveBeenCalled();expect(f.manager.start).not.toHaveBeenCalled();expect(f.manager.upgrade).not.toHaveBeenCalled();
   const config=JSON.parse(await readFile(join(f.dir,'remote-hosts.json'),'utf8'));
   expect(config.host).toEqual(manual);
   expect(config.credentialRef).toBe((f.credentials.set.mock.calls[0] as any)[0]);
   expect(config.records.other.host.deploymentId).toBe('remote');
   expect(config.records.other.removedAt).toBeUndefined();
   const control=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));
   expect(control.identities.other).toEqual({deploymentId:'remote',hostHash:'hash'});
   expect(await f.controller.status()).toEqual({host:manual,phase:'disconnected'});
   const back=await f.controller.activateHost('other');
   expect(back).toEqual({host:{...other,deploymentId:'remote'},phase:'disconnected'});
   expect(f.client.connect).toHaveBeenCalledOnce();
 });
 it('rejects activation and removal while an operation is unsettled without losing recovery metadata',async()=>{
   const f=await fixture();
   await f.controller.saveHost(f.host,'secret');
   await f.controller.saveHost({...f.host,id:'other',name:'另一台'},'other-secret');
   await f.controller.connect();
   f.client.action.mockRejectedValue(new RemoteClientError('UNKNOWN'));
   await expect(f.controller.action(command)).rejects.toMatchObject({code:'UNKNOWN'});
   const before=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));
   await expect(f.controller.activateHost('host')).rejects.toMatchObject({code:'INVALID_STATE'});
   await expect(f.controller.removeHost('other')).rejects.toMatchObject({code:'INVALID_STATE'});
   await expect(f.controller.activateHost('missing')).rejects.toMatchObject({code:'NOT_FOUND'});
   await expect(f.controller.activateHost('')).rejects.toMatchObject({code:'VALIDATION_ERROR'});
   expect((await f.controller.status()).host?.id).toBe('other');
   expect((await f.controller.status()).phase).toBe('ready');
   expect(f.client.close).not.toHaveBeenCalled();
   const config=JSON.parse(await readFile(join(f.dir,'remote-hosts.json'),'utf8'));
   expect(config.host.id).toBe('other');expect(config.records.host.removedAt).toBeUndefined();expect(config.records.other.removedAt).toBeUndefined();
   const after=JSON.parse(await readFile(join(f.dir,'remote-control.json'),'utf8'));
   expect(after.operations).toEqual(before.operations);expect(after.identities).toEqual(before.identities);
 });
 it('removes local host records and credentials without remote cancellation or deleting retained hosts',async()=>{
   const f=await fixture();
   await f.controller.saveHost(f.host,'secret');
   await f.controller.saveHost({...f.host,id:'other',name:'另一台'},'other-secret');
   await f.controller.connect();
   const refHost=(f.credentials.set.mock.calls[0] as any)[0],refOther=(f.credentials.set.mock.calls[1] as any)[0];
   const inactive=await f.controller.removeHost('host');
   expect(inactive).toMatchObject({host:{id:'other'},phase:'ready'});
   expect(f.client.close).not.toHaveBeenCalled();
   expect(f.credentials.unset).toHaveBeenCalledWith(refHost);
   let config=JSON.parse(await readFile(join(f.dir,'remote-hosts.json'),'utf8'));
   expect(config.host.id).toBe('other');expect(config.records.host.removedAt).toBeTypeOf('string');
   expect(await f.controller.hosts()).toMatchObject({activeId:'other',hosts:[{host:{id:'other'},active:true}]});
   const active=await f.controller.removeHost('other');
   expect(active).toEqual({host:null,phase:'unconfigured'});
   expect(f.client.close).toHaveBeenCalledOnce();
   expect(f.credentials.unset).toHaveBeenCalledWith(refOther);
   config=JSON.parse(await readFile(join(f.dir,'remote-hosts.json'),'utf8'));
   expect(config.host).toBeNull();expect(config.credentialRef).toBeUndefined();expect(config.records.other.removedAt).toBeTypeOf('string');
   expect(f.client.action).not.toHaveBeenCalled();expect(f.client.rpc).not.toHaveBeenCalled();
   expect(f.manager.prepare).not.toHaveBeenCalled();expect(f.manager.start).not.toHaveBeenCalled();expect(f.manager.upgrade).not.toHaveBeenCalled();
   await expect(f.controller.activateHost('host')).rejects.toMatchObject({code:'NOT_FOUND'});
   await expect(f.controller.removeHost('other')).rejects.toMatchObject({code:'NOT_FOUND'});
   expect(await f.controller.hosts()).toEqual({activeId:null,hosts:[]});
 });
 it('cleans only unshared credentials and stops local observation if active removal persistence fails',async()=>{
   const f=await fixture();
   const hostA={id:'host',name:'A',mode:'external' as const,url:'https://remote.example'};
   const hostB={id:'other',name:'B',mode:'external' as const,url:'https://other.example'};
   await writeFile(join(f.dir,'remote-hosts.json'),JSON.stringify({version:1,generation:1,stableLocalSourceId:'source-00000000-0000-4000-8000-000000000000',host:hostB,credentialRef:'shared-ref',records:{host:{host:hostA,credentialRef:'shared-ref'},other:{host:hostB,credentialRef:'shared-ref'}}}));
   await expect(f.controller.removeHost('host')).resolves.toMatchObject({host:{id:'other'},phase:'disconnected'});
   expect(f.credentials.unset).not.toHaveBeenCalled();
   await expect(f.controller.removeHost('other')).resolves.toEqual({host:null,phase:'unconfigured'});
   expect(f.credentials.unset).toHaveBeenCalledWith('shared-ref');
   expect(f.credentials.unset).toHaveBeenCalledOnce();
   const g=await fixture();
   await g.controller.saveHost(g.host,'secret');
   await g.controller.connect();
   expect((await g.controller.status()).phase).toBe('ready');
   await rm(join(g.dir,'remote-hosts.json'));
   await mkdir(join(g.dir,'remote-hosts.json'));
   await expect(g.controller.removeHost('host')).rejects.toMatchObject({code:'IO_ERROR'});
   expect(g.client.close).toHaveBeenCalledOnce();
   const view=await g.controller.status();
   expect(view.host?.id).toBe('host');
   expect(view.phase).toBe('disconnected');
   expect(view.capabilities).toBeUndefined();
 });
});
describe('multi-host HTTP routes',()=>{
 const routes=[['GET','/hosts',{}],['GET','/ssh-config',{}],['POST','/host/activate',{id:'host'}],['POST','/host/remove',{id:'host'}]] as const;
 it.each(routes)('%s %s secondary admission denies non-owner',async(method,path,payload)=>{const f=await fixture();const h=await http(f.controller,'agent');const response=await fetch(h.url+path,{method,...(method==='POST'?{body:JSON.stringify(payload)}:{})});expect(response.status).toBe(403);expect(f.client.connect).not.toHaveBeenCalled();expect(f.manager.serviceInfo).not.toHaveBeenCalled();expect(f.local).not.toHaveBeenCalled();});
 it.each(routes)('%s %s owner route dispatches only the exact controller method',async(method,path,payload)=>{const mocked:any={};const names=['status','saveHost','hosts','sshConfig','activateHost','removeHost','connect','disconnect','prepare','start','upgrade','deploySources','deploy','snapshot','action','operation','sessionState','readSession','answer'];for(const name of names)mocked[name]=vi.fn(async()=>({ok:true}));mocked.follow=async function*(){yield {type:'snapshot'};};mocked.events=async function*(){yield {type:'ready'};};mocked.artifact=vi.fn(async()=>new Response('safe'));const h=await http(mocked);const response=await fetch(h.url+path,{method,...(method==='POST'?{body:JSON.stringify(payload)}:{})});expect(response.status).toBe(200);expect(h.admit).toHaveBeenCalledOnce();const expected=path==='/hosts'?'hosts':path==='/ssh-config'?'sshConfig':path==='/host/activate'?'activateHost':'removeHost';expect(mocked[expected]).toHaveBeenCalledOnce();if(expected==='activateHost'||expected==='removeHost')expect(mocked[expected]).toHaveBeenCalledWith('host');for(const name of names.filter(name=>name!==expected))expect(mocked[name]).not.toHaveBeenCalled();});
 it('serves host list and SSH discovery and validates activate/remove bodies',async()=>{
   const f=await fixture();const h=await http(f.controller);
   const manual={id:'manual',name:'手动',mode:'managed',sshHost:'dev.example.com',sshUser:'alice',sshPort:2222,sshIdentityFile:'~/.ssh/id_ed25519'};
   const saved=await fetch(h.url+'/host',{method:'POST',body:JSON.stringify({host:manual,token:'secret'})});
   expect(saved.status).toBe(200);const savedView=await saved.json();expect(savedView.host).toEqual(manual);expect(JSON.stringify(savedView)).not.toContain('secret');
   const listed=await (await fetch(h.url+'/hosts')).json();
   expect(listed).toEqual({activeId:'manual',hosts:[{host:manual,active:true}]});
   expect(JSON.stringify(listed)).not.toContain('secret');
   const home=join(f.dir,'home');await mkdir(join(home,'.ssh'),{recursive:true});await writeFile(join(home,'.ssh','config'),'Host synthetic\n  HostName synthetic.example\n  User alice\n  Port 2222\n');
   vi.stubEnv('HOME',home);
   try{expect(await (await fetch(h.url+'/ssh-config')).json()).toEqual({hosts:[{alias:'synthetic',hostName:'synthetic.example',user:'alice',port:2222}]});}finally{vi.unstubAllEnvs();}
   for(const body of [{},{id:''},{id:'bad id'},{id:42}])for(const path of ['/host/activate','/host/remove']){const response=await fetch(h.url+path,{method:'POST',body:JSON.stringify(body)});expect(response.status).toBe(400);expect((await response.json()).error.code).toBe('VALIDATION_ERROR');}
   expect((await fetch(h.url+'/host/activate',{method:'POST',body:'[]'})).status).toBe(400);
   expect((await fetch(h.url+'/hosts',{method:'POST',body:'{}'})).status).toBe(405);
   expect((await fetch(h.url+'/host/activate')).status).toBe(405);
   const missing=await fetch(h.url+'/host/remove',{method:'POST',body:JSON.stringify({id:'missing'})});
   expect(missing.status).toBe(404);expect((await missing.json()).error.code).toBe('NOT_FOUND');
   const second={id:'second',name:'第二',mode:'managed',sshAlias:'owned'};
   expect((await fetch(h.url+'/host',{method:'POST',body:JSON.stringify({host:second})})).status).toBe(200);
   const activated=await fetch(h.url+'/host/activate',{method:'POST',body:JSON.stringify({id:'manual'})});
   expect(activated.status).toBe(200);expect(await activated.json()).toEqual({host:manual,phase:'disconnected'});
   const removed=await fetch(h.url+'/host/remove',{method:'POST',body:JSON.stringify({id:'manual'})});
   expect(removed.status).toBe(200);expect(await removed.json()).toEqual({host:null,phase:'unconfigured'});
   expect(await (await fetch(h.url+'/hosts')).json()).toEqual({activeId:null,hosts:[{host:second,active:false}]});
 });
});
