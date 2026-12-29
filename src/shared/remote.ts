import { z } from 'zod';
import type { CreationArtifact, RoleProfile, Skill, StudioData } from './types';

export const REMOTE_PROTOCOL_VERSION = 1;
export const REMOTE_RUNTIME_VERSION = '0.28.1';
export const REMOTE_LOCAL_API = '/creator-studio/api/remote';
export const REMOTE_RUNTIME_API = '/creator-studio/runtime';

export interface RemoteHostConfig {
  id: string;
  name: string;
  mode: 'managed' | 'external';
  sshAlias?: string;
  sshHost?: string;
  sshUser?: string;
  sshPort?: number;
  sshIdentityFile?: string;
  url?: string;
  root?: string;
  deploymentId?: string;
}
export interface RemoteHostSummary { host: RemoteHostConfig; active: boolean; }
export interface RemoteHostsView { activeId: string | null; hosts: RemoteHostSummary[]; }
export interface RemoteSshHost { alias: string; hostName?: string; user?: string; port?: number; }
export interface RemoteSshConfigView { hosts: RemoteSshHost[]; }
export type RemoteConnectionPhase = 'unconfigured' | 'disconnected' | 'connecting' | 'ready' | 'needs-update' | 'auth-required' | 'incompatible' | 'error';
export interface RemoteCapabilities {
  protocol: number;
  version: string;
  deploymentId: string;
  hostHash: string;
  nodeVersion: string;
  dshVersion?: string;
  bootId?: string;
  runtimeOnly: boolean;
  activeWork: boolean | null;
}
export interface RemoteFailure { code: string; message: string; }
export type RemoteOperationStatus = 'prepared' | 'admitted' | 'committed' | 'rejected' | 'unknown';
export interface RemoteReceipt {
  operationId: string; action: string; status: RemoteOperationStatus;
  result?: unknown; error?: RemoteFailure; viewUnavailable?: boolean;
}
export interface RemoteTermination {
  requestedAt?: string; abandonedAt?: string; epoch: number;
  message?: string; externalWorkUnknown?: boolean;
}
export interface RemoteDeploymentInfo {
  deploymentId: string; roleId: string; sourceRoleId: string; sourceId: string;
  roleRevision: number; hash: string; createdAt: string;
  skills: Array<{id:string; slug:string; name:string; version:number; hash:string}>;
}
export interface RemoteRuntimeSnapshot {
  artifactRevisions?: Record<string, Record<string, string>>;
  data: StudioData; revisions: Record<string, number>;
  terminations: Record<string, RemoteTermination>;
  deployments: Record<string, RemoteDeploymentInfo>;
  deploymentId: string;
}
export interface RemoteCommand {
  operationId: string; action: string; conversationId?: string; creationId?: string;
  expectedRevision?: number; expectedBriefDigest?: string;
  payload: Record<string, unknown>;
}
export interface RemoteRuntimeResponse { receipt: RemoteReceipt; snapshot?: RemoteRuntimeSnapshot; }
export interface RemoteDeploymentResult { deployment: RemoteDeploymentInfo; snapshot?: RemoteRuntimeSnapshot; viewUnavailable?: boolean; }
export interface RemoteDeploymentPackage { sourceId: string; role: RoleProfile; skills: Skill[]; }
export interface RemoteInteraction {
  eventId: string; agentId: string; event: string; request: Record<string, unknown>; generation: number;
  bootId?: string;
  /** Studio-owned ACP interaction (answered through the Studio runtime, not DSH $events). */
  source?: 'studio';
}
export type RemoteEventFrame =
  | {type:'ready'; generation:number; bootId?:string}
  | {type:'interaction'; interaction:RemoteInteraction}
  | {type:'cancel'; eventId:string; generation:number}
  | {type:'reconnecting'; generation:number; message?:string}
  | {type:'disconnected'; generation:number; message?:string};
export interface RemoteView {
  host: RemoteHostConfig | null; phase: RemoteConnectionPhase; message?: string;
  capabilities?: RemoteCapabilities; runtime?: RemoteRuntimeSnapshot;
  serviceRunning?: boolean; upgradePending?: boolean;
}
export interface RemotePreparedEnvironment {
  root: string; nodeVersion: string; dshVersion: string; runtimeVersion: string;
  runtimeHash: string; changed: boolean; fresh?: boolean;
}
export type RemotePrepareStepKey = 'verify' | 'node' | 'upload' | 'install';
export type RemotePrepareStepStatus = 'pending' | 'active' | 'done' | 'skipped' | 'error';
export interface RemotePrepareStepProgress { status: RemotePrepareStepStatus; detail?: string; }
export interface RemotePrepareProgress {
  running: boolean;
  steps: Record<RemotePrepareStepKey, RemotePrepareStepProgress>;
  error?: string;
  startedAt?: number;
  finishedAt?: number;
}
export const REMOTE_PREPARE_SERVER_STEPS: readonly RemotePrepareStepKey[] = ['verify', 'node', 'upload', 'install'];
export interface RemoteServiceInfo {
  pid: number; port: number; token: string; version: string; deploymentId?: string;
}
export interface RemoteArtifactInfo { artifact: CreationArtifact; absolutePath: string; revision?: string; }
export interface RemoteModelOption { id: string; name?: string; }
export interface RemoteModelProviderView {
  id: string; displayName: string; api?: string; baseURL?: string;
  models: RemoteModelOption[]; apiKeyEnv?: string;
  credentialConfigured: boolean; configured: boolean;
}
export interface RemoteModelCatalogView {
  available: boolean;
  providers: Array<{ id: string; name?: string; models: RemoteModelOption[] }>;
  /** Provider ids the remote DSH can currently route; absent on older runtimes. */
  routableProviders?: string[];
  default: { provider: string; model: string } | null;
  failures?: Array<{ id: string; name?: string; message: string }>;
}
export interface RemoteModelConfigView {
  available: boolean;
  providers: RemoteModelProviderView[];
  catalog: RemoteModelCatalogView;
  default: { provider: string; model: string } | null;
  /** Whether the remote DSH default model can actually be used. Absent on older runtimes. */
  defaultAvailable?: boolean;
  defaultMessage?: string;
  message?: string;
}
export interface LocalModelSource {
  id: string; displayName: string; api?: string; baseURL?: string;
  models: RemoteModelOption[]; apiKeyEnv?: string; credentialConfigured: boolean;
}
export interface RemoteModelSyncRequest {
  providerId: string;
  provider: Record<string, unknown>;
  credential?: { ref: string; value: string };
}

const safeId = z.string().min(1).max(160).regex(/^[A-Za-z0-9_.:-]+$/);
export const remoteHostSchema = z.object({
  id: safeId, name: z.string().trim().min(1).max(80),
  mode: z.enum(['managed', 'external']),
  sshAlias: z.string().trim().min(1).max(160).regex(/^[A-Za-z0-9_.-]+$/).optional(),
  sshHost: z.string().trim().min(1).max(255).regex(/^(?!-)[A-Za-z0-9_.:%\[\]-]+$/).optional(),
  sshUser: z.string().trim().min(1).max(128).regex(/^(?!-)[A-Za-z0-9_.-]+$/).optional(),
  sshPort: z.number().int().min(1).max(65535).optional(),
  sshIdentityFile: z.string().trim().min(1).max(1000).refine(value => !/[\0\r\n]/.test(value), 'SSH 私钥路径无效').optional(),
  url: z.string().url().max(2048).optional(), root: z.string().min(1).max(1000).optional(), deploymentId: safeId.optional(),
}).strict().superRefine((host, ctx) => {
  if (host.mode === 'managed' && !host.sshAlias && !host.sshHost) ctx.addIssue({code:'custom', message:'托管远端需要 SSH 别名或手动 SSH 主机', path:['sshHost']});
  if (host.mode === 'external' && !host.url) ctx.addIssue({code:'custom', message:'已有远端需要 DSH Web 地址', path:['url']});
});
export const remoteCommandSchema = z.object({
  operationId: safeId, action: z.string().min(1).max(80),
  conversationId: safeId.optional(), creationId: safeId.optional(),
  expectedRevision: z.number().int().nonnegative().optional(),
  expectedBriefDigest: z.string().max(128).optional(), payload: z.record(z.string(), z.unknown()).default({}),
});
export function remoteFailure(error: unknown, fallback = 'REMOTE_ERROR'): RemoteFailure {
  const value = error as { code?: unknown; message?: unknown };
  const code = typeof value?.code === 'string' && /^[A-Za-z0-9_.:/-]{1,100}$/.test(value.code) ? value.code : fallback;
  const messages: Record<string,string> = {
    NOT_FOUND:'找不到远端记录，请刷新后重试。', INVALID_STATE:'当前远端状态不支持此操作，请刷新后重试。', NOT_PREPARED:'远端环境尚未准备，请先点击「准备环境并连接」。', HOST_IDENTITY:'远端主机身份与已保存记录不一致，已停止连接。', PAYLOAD_TOO_LARGE:'附件或交付文件超过大小上限。',
    VALIDATION_ERROR:'远端操作参数无效，请检查输入。', VERSION_MISMATCH:'远端运行时版本不匹配，请更新后再创建任务。',
    IDENTITY_MISMATCH:'远端部署身份发生变化，已停止访问原会话。', AUTH_REQUIRED:'远端鉴权失效，请重新连接。',
    AUTH_FAILED:'远端鉴权失败，请检查连接授权。', IO_ERROR:'远端存储操作失败，尚未确认结果。',
    UNKNOWN_RESULT:'操作结果未知，请先查询原操作。', OWNER_REQUIRED:'只有已授权的用户才能操作远端运行时。',
    REVISION_CONFLICT:'远端记录已变化，请刷新后重新确认。', OPERATION_CONFLICT:'同一操作的内容不一致，已阻止重复提交。',
    MODEL_PROVIDER_UNAVAILABLE:'远端没有配置该模型服务；请在远端 DSH 配置模型与凭据，或选择远端可用的模型。',
    MODEL_UNAVAILABLE:'远端模型或会话服务不可用，请检查远端 DSH 配置。',
    MODEL_CAPABILITY_UNAVAILABLE:'远端无法验证当前模型的图片输入能力。',
    MODEL_IMAGE_UNAVAILABLE:'当前远端模型不支持图片输入，请选择支持图片的远端模型。',
    MODEL_CONFIG_UNAVAILABLE:'远端 DSH 没有提供模型配置服务。',
    MODEL_CONFIG_ERROR:'远端模型配置未保存；请检查配置后重试。',
    MODEL_CONFIG_CONFLICT:'远端模型配置已被其他操作修改，请刷新后重试。',
    LOCAL_MODEL_SOURCE_UNAVAILABLE:'本机没有可同步的模型配置。',
    MODEL_SYNC_UNAVAILABLE:'当前连接不支持模型配置，请确认远端运行时版本。',
    CONFIRMATION_REQUIRED:'需要显式确认后才能同步模型配置。',
    QUEUE_ITEM_NOT_FOUND:'这条待发送消息已被处理或移除，请刷新队列。',
    STEER_UNAVAILABLE:'当前轮次已结束，无法立即追加；消息仍在待发送队列。',
    EXPIRED_EVENT:'这次权限确认已过期，请刷新后重试。',
    RUNTIME_UNAVAILABLE:'所选执行运行时当前不可用，请先在远端配置页准备运行时。',
    SESSION_START_FAILED:'无法启动执行运行时会话，请检查远端运行时配置。',
    SESSION_RESUME_FAILED:'无法恢复原执行会话，请稍后重试或新建对话。',
    ACP_STOP_UNKNOWN:'未能确认 ACP 轮次已停止，请稍后核对原操作。',
    MCP_SERVER_UNAVAILABLE:'Studio 工具服务未就绪，无法提供任务书与完成工具。',
    SKILL_MOUNT_FAILED:'无法把 Bot 绑定的 Skill 挂载到运行时工作区。',
    OPERATION_UNKNOWN:'原输入结果尚未确认，请先核对原操作。',
    RUNTIME_NOT_PREPARED:'执行运行时尚未准备，请先在远端配置页准备。',
  };
  return {code, message:messages[code] ?? '远端操作失败，请检查连接状态或查询原操作。'};
}
export function resourceRevisionKey(command: Pick<RemoteCommand, 'conversationId' | 'creationId'>): string | null {
  return command.creationId ? `creation:${command.creationId}` : command.conversationId ? `conversation:${command.conversationId}` : null;
}
