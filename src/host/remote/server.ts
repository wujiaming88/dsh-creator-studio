import { createReadStream } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { REMOTE_RUNTIME_API, remoteCommandSchema, remoteFailure } from '../../shared/remote';
import { MAX_ARTIFACT_DOWNLOAD_BYTES } from '../../shared/constants';
import { artifactContentDisposition, MAX_BODY_BYTES, type StudioHandler, type StudioWebRoute } from '../server';
import type { RemoteStudioCoordinator } from './runtime';

export interface RemoteRuntimeAdmission { admit(req:IncomingMessage):Promise<unknown>|unknown; }
export interface RemoteRuntimeHandlerOptions { maxBodyBytes?:number; /** Adapt only a verified owner admission, never payload identity. */ isOwner?:(admitted:unknown)=>boolean; }
function json(res:ServerResponse,status:number,value:unknown):void { const text=JSON.stringify(value);res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(text); }
function error(code:string,message:string,status=400):never {throw Object.assign(new Error(message),{code,status});}
async function body(req:IncomingMessage,limit:number):Promise<any> { const chunks:Buffer[]=[];let count=0;for await(const raw of req){const b=Buffer.isBuffer(raw)?raw:Buffer.from(raw);count+=b.length;if(count>limit) return error('PAYLOAD_TOO_LARGE','请求内容过大',413);chunks.push(b);}try{const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!value || typeof value!=='object' || Array.isArray(value))return error('INVALID_JSON','请求必须是 JSON 对象');return value;}catch(e){if((e as any).code)throw e;return error('INVALID_JSON','请求不是有效 JSON');} }
function defaultOwner(value:unknown):boolean { const v=value as {peer?:{principal?:{kind?:string}}}|undefined;return v?.peer?.principal?.kind==='owner'; }
export function createRemoteRuntimeHandler(coordinator:RemoteStudioCoordinator,connection:RemoteRuntimeAdmission,options:RemoteRuntimeHandlerOptions={}):StudioHandler {
  return async(req,res)=>{try{
    if(typeof connection?.admit!=='function')return error('AUTH_REQUIRED','远端准入服务不可用',401);
    const admitted=await connection.admit(req);const rejection=(admitted as {rejection?:number}|undefined)?.rejection;if(rejection)return error('AUTH_REQUIRED','远端连接认证失败',rejection);if(!(options.isOwner ?? defaultOwner)(admitted))return error('FORBIDDEN','只有已认证远端 owner 可以访问创作运行时',403);
    const url=new URL(req.url || '/', 'http://runtime.local');
    const route=url.pathname.startsWith(REMOTE_RUNTIME_API+'/')?url.pathname.slice(REMOTE_RUNTIME_API.length):url.pathname;
    if(route==='/model-config'){
      if(req.method==='GET')return json(res,200,await coordinator.modelConfig());
      if(req.method==='POST')return json(res,200,await coordinator.configureModel(await body(req,options.maxBodyBytes ?? MAX_BODY_BYTES)));
      res.setHeader('Allow','GET, POST');return error('METHOD_NOT_ALLOWED','请求方法不支持',405);
    }
    if(route==='/model-default'){
      if(req.method==='POST')return json(res,200,await coordinator.setDefaultModel(await body(req,options.maxBodyBytes ?? MAX_BODY_BYTES)));
      res.setHeader('Allow','POST');return error('METHOD_NOT_ALLOWED','请求方法不支持',405);
    }
    if(route==='/attachment/upload'){
      if(req.method!=='POST'){res.setHeader('Allow','POST');return error('METHOD_NOT_ALLOWED','请求方法不支持',405);}
      return json(res,200,await coordinator.saveUploadStream(req));
    }
    const expected=['/action','/deploy'].includes(route)?'POST':'GET';
    if(req.method!==expected){res.setHeader('Allow',expected);return error('METHOD_NOT_ALLOWED','请求方法不支持',405);}
    if(route==='/capabilities')return json(res,200,await coordinator.capabilities());
    if(route==='/snapshot')return json(res,200,await coordinator.snapshot(url.searchParams.get('conversationId') || undefined));
    if(route==='/operation'){const id=url.searchParams.get('operationId') || url.searchParams.get('id');if(!id)return error('INVALID_REQUEST','缺少操作 ID');return json(res,200,await coordinator.operation(id));}
    if(route==='/action'){const raw=await body(req,options.maxBodyBytes ?? MAX_BODY_BYTES),parsed=remoteCommandSchema.safeParse(raw);if(!parsed.success)return error('INVALID_ACTION','远端动作格式不正确');const result=await coordinator.action(parsed.data);const code=result.receipt.error?.code;const status=result.receipt.status==='rejected' && code && /CONFLICT|INVALID_STATE/.test(code)?409:200;return json(res,status,result);}
    if(route==='/deploy')return json(res,200,await coordinator.deploy(await body(req,options.maxBodyBytes ?? MAX_BODY_BYTES)));
    if(route==='/artifact'){const id=url.searchParams.get('creationId'),p=url.searchParams.get('path');if(!id || !p)return error('INVALID_REQUEST','缺少创作或文件路径');const info=await coordinator.artifactFileInfo(id,p,url.searchParams.get('revision') || undefined);
      if(info.artifact.bytes>MAX_ARTIFACT_DOWNLOAD_BYTES)return error('PAYLOAD_TOO_LARGE',`交付文件超过 ${MAX_ARTIFACT_DOWNLOAD_BYTES / (1024 * 1024 * 1024)} GB 下载上限。`,413);
      const download=url.searchParams.get('download')==='1' || info.artifact.kind==='other';res.statusCode=200;res.setHeader('Content-Type',download?'application/octet-stream':info.artifact.kind==='image'?info.artifact.mediaType:'text/plain; charset=utf-8');res.setHeader('Content-Length',String(info.artifact.bytes));res.setHeader('Content-Disposition',artifactContentDisposition(download?'attachment':'inline',info.artifact.name));res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");res.setHeader('X-Creator-Studio-Revision',info.revision);const stream=createReadStream(info.absolutePath);stream.on('error',()=>res.destroy());stream.pipe(res);return;
    }
    return error('NOT_FOUND','远端接口不存在',404);
  }catch(e){const f=remoteFailure(e),status=(e as any).status ?? (f.code==='NOT_FOUND'?404:/CONFLICT|INVALID_STATE|ABANDONED|FENCED/.test(f.code)?409:f.code==='FORBIDDEN'?403:f.code==='PAYLOAD_TOO_LARGE'?413:f.code==='AUTH_REQUIRED'?401:f.code==='MODEL_CONFIG_ERROR'||f.code==='MODEL_CONFIG_UNAVAILABLE'?400:500);json(res,status,{error:{code:f.code,message:status>=500?'远端运行时暂时不可用':f.message}});}};
}
export function createRemoteRuntimeRoute(coordinator:RemoteStudioCoordinator,connection:RemoteRuntimeAdmission,options:RemoteRuntimeHandlerOptions={}):StudioWebRoute {return {kind:'prefix',path:REMOTE_RUNTIME_API,auth:'required',handler:createRemoteRuntimeHandler(coordinator,connection,options)};}
