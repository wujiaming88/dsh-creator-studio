import { describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, stat, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RemoteConfigStore } from '../src/host/remote/config-store';
import { createRemoteApi } from '../src/client/remote/api';
import { REMOTE_LOCAL_API, remoteHostSchema } from '../src/shared/remote';
const host={id:'host',name:'远端 Bot',mode:'external' as const,url:'http://127.0.0.1:1234',deploymentId:'deployment'};
async function testStore(run:(store:RemoteConfigStore,dir:string)=>Promise<void>){const dir=await mkdtemp(join(tmpdir(),'creator-remote-config-'));try{await run(new RemoteConfigStore(dir),dir);}finally{await rm(dir,{recursive:true,force:true});}}
describe('independent RemoteConfigStore',()=>{
  it('persists stable source identity, atomic generations and credential references without a business database',async()=>testStore(async(store,dir)=>{const [initial,second]=await Promise.all([store.load(),store.load()]);expect(initial.stableLocalSourceId).toBe(second.stableLocalSourceId);expect(initial.host).toBe(null);const saved=await store.saveHost(host,'credentials:remote-host');expect(saved.generation).toBe(1);expect(saved.host).toEqual(host);expect(saved.credentialRef).toBe('credentials:remote-host');const reopened=await new RemoteConfigStore(dir).load();expect(reopened).toEqual(saved);expect((await stat(join(dir,'remote-hosts.json'))).mode&0o777).toBe(0o600);expect(await readFile(join(dir,'remote-hosts.json'),'utf8')).not.toContain('token');saved.host!.name='mutated';expect((await store.load()).host?.name).toBe(host.name);}));
  it('serializes concurrent writes, retains disconnected/removed tombstones and refuses identity replacement',async()=>testStore(async(store,dir)=>{const [a,b]=await Promise.all([store.saveHost(host),store.disconnect('host')]);expect(a.generation).toBe(1);expect(b.generation).toBe(2);expect(b.records.host.disconnectedAt).toBeTypeOf('string');await expect(store.saveHost({...host,deploymentId:'replacement'})).rejects.toMatchObject({code:'HOST_IDENTITY'});expect((await store.load()).generation).toBe(2);const removed=await store.remove();expect(removed.host).toBeNull();expect(removed.records.host.removedAt).toBeTypeOf('string');expect((await new RemoteConfigStore(dir).load()).records.host.host.deploymentId).toBe('deployment');await expect(store.saveHost({...host,deploymentId:'replacement'})).rejects.toMatchObject({code:'HOST_IDENTITY'});expect((await store.saveHost(host)).records.host.removedAt).toBeUndefined();}));
  it('does not alter another host when disconnecting/removing an absent id',async()=>testStore(async(store)=>{await store.disconnect();await store.remove();await store.saveHost(host);await store.disconnect('missing');const next=await store.remove('missing');expect(next.host).toEqual(host);expect((await store.disconnect()).records.host.disconnectedAt).toBeTypeOf('string');expect((await store.remove('host')).host).toBeNull();}));
  it.each([{...host,token:'secret'},{...host,id:'__proto__'},{...host,url:'http://remote.example'},{...host,url:'https://example.com?token=secret'},{...host,name:''},{...host,mode:'managed',sshAlias:'--unsafe'}])('rejects unsafe configuration without overwriting metadata %j',async bad=>testStore(async(store,dir)=>{const before=await store.load();await expect(store.saveHost(bad as any)).rejects.toBeDefined();expect(await new RemoteConfigStore(dir).load()).toEqual(before);}));
  it('retains active host when retiring historical hosts and rejects inherited dictionary entries',async()=>testStore(async(store)=>{await store.saveHost(host);await store.saveHost({...host,id:'second'});await store.remove('host');expect((await store.load()).host?.id).toBe('second');await store.disconnect('__proto__');await store.remove('constructor');expect(Object.prototype).not.toHaveProperty('disconnectedAt');expect(Object).not.toHaveProperty('removedAt');}));
  it('rejects invalid credential refs but allows managed config and valid opaque refs',async()=>testStore(async(store)=>{await expect(store.saveHost(host,'secret with spaces')).rejects.toMatchObject({code:'INVALID_CONFIG'});const managed={id:'managed',name:'托管 Bot',mode:'managed' as const,sshAlias:'devbox',root:'/home/test'};expect((await store.saveHost(managed,'credential/entry:1')).host).toEqual(managed);}));
  it.each(['not json',JSON.stringify({version:2}),JSON.stringify({version:1,generation:-1}),JSON.stringify({version:1,generation:0,stableLocalSourceId:'source-bad',host:null,records:{}}),'x'.repeat(1024*1024+1)])('rejects corrupt/unknown schema instead of resetting',async text=>testStore(async(store,dir)=>{await writeFile(join(dir,'remote-hosts.json'),text);await expect(store.load()).rejects.toMatchObject({code:'CORRUPT_CONFIG'});expect(await readFile(join(dir,'remote-hosts.json'),'utf8')).toBe(text);}));
  it('validates loaded records, active tombstones and rejects secret fields',async()=>testStore(async(store,dir)=>{const saved=await store.saveHost(host);for(const change of [(d:any)=>d.token='secret',(d:any)=>d.records.host.token='secret',(d:any)=>d.records.host.host.id='different',(d:any)=>d.records.host.removedAt='yesterday',(d:any)=>d.records.host.removedAt=new Date().toISOString(),(d:any)=>delete d.records.host]){const bad=structuredClone(saved);change(bad);await writeFile(join(dir,'remote-hosts.json'),JSON.stringify(bad));await expect(new RemoteConfigStore(dir).load()).rejects.toMatchObject({code:'CORRUPT_CONFIG'});}}));
  it('reports IO failure without a plaintext path or overwritten cache',async()=>testStore(async(store,dir)=>{const file=join(dir,'file');await writeFile(file,'owned');await expect(new RemoteConfigStore(file).load()).rejects.toMatchObject({code:'CORRUPT_CONFIG'});const initial=await store.load();await rm(join(dir,'remote-hosts.json'));await rm(dir,{recursive:true});await writeFile(dir,'owned');await expect(store.saveHost(host)).rejects.toBeDefined();expect((await store.load()).generation).toBe(initial.generation);await rm(dir); }));
  it('persists manual SSH host fields while rejecting unsafe or secret configurations',async()=>testStore(async(store,dir)=>{
    const manual={id:'manual',name:'手动远端',mode:'managed' as const,sshHost:'dev.example.com',sshUser:'alice',sshPort:2222,sshIdentityFile:'~/.ssh/id_ed25519'};
    expect((await store.saveHost(manual)).host).toEqual(manual);
    expect((await new RemoteConfigStore(dir).load()).host).toEqual(manual);
    const text=await readFile(join(dir,'remote-hosts.json'),'utf8');
    expect(text).not.toMatch(/PRIVATE KEY|BEGIN|password|token/i);
    expect(remoteHostSchema.safeParse({...manual,privateKey:'secret'}).success).toBe(false);
    expect(remoteHostSchema.safeParse({...manual,sshPort:0}).success).toBe(false);
    expect(remoteHostSchema.safeParse({...manual,sshHost:'  dev.example.com  '}).data?.sshHost).toBe('dev.example.com');
    for(const bad of [
      {...manual,sshHost:'-oProxyCommand=evil'},{...manual,sshHost:'bad host'},{...manual,sshHost:''},{...manual,sshHost:undefined},
      {...manual,sshPort:0},{...manual,sshPort:65536},{...manual,sshPort:22.5},{...manual,sshUser:'-root'},
      {...manual,sshIdentityFile:'/tmp/key\nHost evil'},{...manual,sshIdentityFile:'x'.repeat(1001)},
      {id:'no-target',name:'无',mode:'managed'},{...manual,privateKey:'secret'},{...manual,password:'secret'},{...manual,token:'secret'},
    ]) await expect(store.saveHost(bad as any)).rejects.toBeDefined();
    expect((await store.load()).host).toEqual(manual);
    const second={id:'alias',name:'别名远端',mode:'managed' as const,sshAlias:'devbox'};
    await store.saveHost(second);
    const both=await new RemoteConfigStore(dir).load();
    expect(both.host).toEqual(second);
    expect(both.records.manual.host).toEqual(manual);
  }));
});
describe('RemoteApi multi-host methods',()=>{
  it('uses dedicated host list, SSH discovery and activate/remove endpoints',async()=>{
    const calls:Array<{url:string;method?:string;body?:unknown}>=[];
    const view={host:{id:'h',name:'远端',mode:'external',url:'https://remote.example'},phase:'disconnected'};
    const hostsView={activeId:'h',hosts:[{host:view.host,active:true}]},sshView={hosts:[{alias:'dev',hostName:'dev.example.com',user:'alice',port:2222}]};
    const fetcher=vi.fn(async(url:any,init?:any)=>{calls.push({url:String(url),...(init?.method?{method:init.method}:{}),...(init?.body?{body:JSON.parse(init.body)}:{})});const path=String(url).slice(REMOTE_LOCAL_API.length);const value=path==='/hosts'?hostsView:path==='/ssh-config'?sshView:view;return {ok:true,status:200,json:async()=>value,text:async()=>JSON.stringify(value)};}) as any;
    const api=createRemoteApi(fetcher);
    expect(await api.hosts()).toEqual(hostsView);
    expect(await api.sshConfig()).toEqual(sshView);
    expect(await api.activateHost('h')).toEqual(view);
    expect(await api.removeHost('other')).toEqual(view);
    expect(calls).toEqual([
      {url:REMOTE_LOCAL_API+'/hosts'},
      {url:REMOTE_LOCAL_API+'/ssh-config'},
      {url:REMOTE_LOCAL_API+'/host/activate',method:'POST',body:{id:'h'}},
      {url:REMOTE_LOCAL_API+'/host/remove',method:'POST',body:{id:'other'}},
    ]);
    const failing=createRemoteApi(vi.fn(async()=>({ok:false,status:404,json:async()=>({error:{code:'NOT_FOUND',message:'找不到远端记录，请刷新后重试。'}}) })) as any);
    await expect(failing.activateHost('missing')).rejects.toMatchObject({code:'NOT_FOUND',status:404,message:'找不到远端记录，请刷新后重试。'});
  });
});
