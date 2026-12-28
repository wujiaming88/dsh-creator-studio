import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, open } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { remoteHostSchema } from '../../shared/remote';
import type { RemoteHostConfig } from '../../shared/remote';
import { RemoteClientError, validateRemoteUrl } from './client';
export type { RemoteHostConfig } from '../../shared/remote';

export interface RemoteHostRecord { host: RemoteHostConfig; credentialRef?: string; disconnectedAt?: string; removedAt?: string; }
export interface RemoteConfigData { version:1; generation:number; stableLocalSourceId:string; host:RemoteHostConfig|null; credentialRef?:string; records:Record<string,RemoteHostRecord>; }
/** Independent application metadata, not the local Studio business database. Never persists tokens. */
export class RemoteConfigStore {
  private readonly path:string; private cache?:RemoteConfigData; private reading?:Promise<RemoteConfigData>; private writes:Promise<unknown>=Promise.resolve();
  constructor(stateDir:string) { this.path=join(resolve(stateDir),'remote-hosts.json'); }
  async load():Promise<RemoteConfigData> { await this.writes;return structuredClone(await this.read()); }
  private async read():Promise<RemoteConfigData> {
    if(this.reading)return this.reading; const attempt=this.readOnce();this.reading=attempt;try{return await attempt;}finally{this.reading=undefined;}
  }
  private async readOnce():Promise<RemoteConfigData> {
    if(this.cache)return this.cache;
    try {const text=await readFile(this.path,'utf8');if(Buffer.byteLength(text)>1024*1024)throw new Error();const data=JSON.parse(text) as RemoteConfigData;
      if(Object.keys(data).some(key=>!['version','generation','stableLocalSourceId','host','credentialRef','records'].includes(key)) || data.version!==1 || !Number.isSafeInteger(data.generation) || data.generation<0 || !/^source-[a-f0-9-]{36}$/.test(data.stableLocalSourceId) || !data.records || typeof data.records!=='object' || Array.isArray(data.records) || (data.host!==null && typeof data.host!=='object'))throw new Error();
      if(data.host)validateHost(data.host);validateRef(data.credentialRef);
      for(const [id,record] of Object.entries(data.records)){if(Object.keys(record).some(key=>!['host','credentialRef','disconnectedAt','removedAt'].includes(key)))throw new Error();validateHost(record.host);if(id!==record.host.id)throw new Error();validateRef(record.credentialRef);for(const stamp of [record.removedAt,record.disconnectedAt])if(stamp!==undefined && (typeof stamp!=='string'||!Number.isFinite(Date.parse(stamp))))throw new Error();}
      if(data.host && (!data.records[data.host.id] || data.records[data.host.id].removedAt))throw new Error();this.cache=data;return data;
    }catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT'){const data:RemoteConfigData={version:1,generation:0,stableLocalSourceId:'source-'+randomUUID(),host:null,records:{}};await this.persist(data);this.cache=data;return data;}throw new RemoteClientError('CORRUPT_CONFIG');}
  }
  saveHost(host:RemoteHostConfig,credentialRef?:string):Promise<RemoteConfigData> {
    return this.change(data=>{const safe=validateHost(host);validateRef(credentialRef);const old=data.records[safe.id];if(old?.host.deploymentId && safe.deploymentId!==old.host.deploymentId)throw new RemoteClientError('HOST_IDENTITY');
      data.host=safe;data.credentialRef=credentialRef;data.records[safe.id]={host:safe,...(credentialRef?{credentialRef}:{})};});
  }
  disconnect(id?:string):Promise<RemoteConfigData> {return this.change(data=>{const key=id??data.host?.id;if(!key || !Object.hasOwn(data.records,key))return;data.records[key].disconnectedAt=new Date().toISOString();});}
  clearDeploymentIdentity(id?:string):Promise<RemoteConfigData> {return this.change(data=>{const key=id??data.host?.id;if(!key||!Object.hasOwn(data.records,key))return;delete data.records[key].host.deploymentId;if(data.host?.id===key)delete data.host.deploymentId;});}
  remove(id?:string):Promise<RemoteConfigData> {return this.change(data=>{const key=id??data.host?.id;if(!key||!Object.hasOwn(data.records,key))return;data.records[key].removedAt=new Date().toISOString();if(data.host?.id===key){data.host=null;delete data.credentialRef;} });}
  private change(apply:(data:RemoteConfigData)=>void):Promise<RemoteConfigData> {
    const result=this.writes.then(async()=>{const data=structuredClone(await this.read());apply(data);data.generation++;await this.persist(data);this.cache=data;return structuredClone(data);});this.writes=result.catch(()=>{});return result;
  }
  private async persist(data:RemoteConfigData):Promise<void> {
    const directory=resolve(this.path,'..');const temporary=this.path+'.'+randomUUID()+'.tmp';let file;
    try{await mkdir(directory,{recursive:true,mode:0o700});file=await open(temporary,'wx',0o600);await file.writeFile(JSON.stringify(data));await file.sync();await file.close();file=undefined;await rename(temporary,this.path);}
    catch{await file?.close().catch(()=>{});await unlink(temporary).catch(()=>{});throw new RemoteClientError('IO_ERROR');}
  }
}
function validateHost(host:RemoteHostConfig):RemoteHostConfig {
  // Reject unknown keys rather than silently accepting a plaintext credential field.
  if(!host || Object.keys(host).some(key=>!['id','name','mode','sshAlias','sshHost','sshUser','sshPort','sshIdentityFile','url','root','deploymentId'].includes(key)))throw new RemoteClientError('INVALID_CONFIG');
  const parsed=remoteHostSchema.safeParse(host);if(!parsed.success || ['__proto__','constructor','prototype'].includes(parsed.data.id) || parsed.data.sshAlias?.startsWith('-'))throw new RemoteClientError('INVALID_CONFIG');if(parsed.data.url)validateRemoteUrl(parsed.data.url);return parsed.data;
}
function validateRef(value:unknown):void {if(value!==undefined && (typeof value!=='string'||!/^[-A-Za-z0-9_.:/]{1,240}$/.test(value)))throw new RemoteClientError('INVALID_CONFIG');}
