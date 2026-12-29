import { createHash, randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import type { RemoteCommand, RemoteReceipt, RemoteTermination, RemoteDeploymentInfo, RemoteDeploymentPackage } from '../../shared/remote';
import type { ConversationLaunchCall } from '../agent-session';

/** Canonical JSON makes operation identity independent of HTTP object key order. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).filter(([,v]) => v !== undefined).sort(([a],[b]) => a < b ? -1 : a > b ? 1 : 0).map(([k,v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
export function digest(value: unknown): string { return createHash('sha256').update(canonical(value)).digest('hex'); }
export interface RuntimeOperation { command: RemoteCommand; hash: string; receipt: RemoteReceipt; epoch: number; }
export interface RuntimeBinding { conversationId: string; creationId: string; sessionId: string; cwd: string; spec: ConversationLaunchCall; epoch: number; nativeReady: boolean; runtime?: import('../../shared/types').ExecutionRuntimeId; runtimeSessionId?: string; runtimeReady?: boolean; deleted?: boolean; archived?:boolean; }
export interface RuntimeOutbox { operationId: string; ordinal: number; sessionId: string; inputId: string; text: string; attachments?: ConversationLaunchCall['attachments']; epoch: number; status: 'pending'|'sending'|'admitted'|'unknown'|'cut'; source: 'user'|'creator-studio'; }
export interface RuntimeFile { kind: 'brief'|'manifest'; key: string; revision: string; absolutePath: string; paths?: string[]; }
export interface RuntimeDeployment { info: RemoteDeploymentInfo; package: RemoteDeploymentPackage; }

/** Only remote_* tables are owned here. Business writes stay in StudioEngine. */
export class RemoteRuntimeStore {
  readonly deploymentId: string;
  readonly sourceId: string;
  constructor(readonly sqlite: Database.Database) {
    sqlite.exec('CREATE TABLE IF NOT EXISTS remote_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS remote_records (deployment TEXT NOT NULL, namespace TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(deployment,namespace,kind,key)); CREATE TABLE IF NOT EXISTS remote_outbox (deployment TEXT NOT NULL, namespace TEXT NOT NULL, operation_id TEXT NOT NULL, effect TEXT NOT NULL, ordinal INTEGER NOT NULL, value TEXT NOT NULL, PRIMARY KEY(deployment,namespace,operation_id,effect,ordinal));');
    const version = this.meta('schemaVersion');
    if (version && version !== '1') throw Object.assign(new Error('远端控制表版本不兼容'), {code:'CORRUPT_STATE'});
    sqlite.transaction(() => {
      if (!version) this.setMeta('schemaVersion', '1');
      if (!this.meta('deploymentId')) this.setMeta('deploymentId', randomUUID());
      if (!this.meta('sourceId')) this.setMeta('sourceId', randomUUID());
    })();
    this.deploymentId = this.meta('deploymentId')!;
    this.sourceId = this.meta('sourceId')!;
  }
  meta(key: string): string | undefined { return (this.sqlite.prepare('SELECT value FROM remote_meta WHERE key=?').get(key) as {value:string}|undefined)?.value; }
  setMeta(key: string, value: string): void { this.sqlite.prepare('INSERT INTO remote_meta(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,value); }
  get<T>(kind: string, key: string): T | undefined {
    const row = this.sqlite.prepare('SELECT value FROM remote_records WHERE deployment=? AND namespace=? AND kind=? AND key=?').get(this.deploymentId,this.sourceId,kind,key) as {value:string}|undefined;
    return row ? JSON.parse(row.value) as T : undefined;
  }
  put(kind: string, key: string, value: unknown): void { this.sqlite.prepare('INSERT INTO remote_records VALUES(?,?,?,?,?) ON CONFLICT(deployment,namespace,kind,key) DO UPDATE SET value=excluded.value').run(this.deploymentId,this.sourceId,kind,key,JSON.stringify(value)); }
  list<T>(kind: string): Record<string,T> {
    const rows = this.sqlite.prepare('SELECT key,value FROM remote_records WHERE deployment=? AND namespace=? AND kind=? ORDER BY key').all(this.deploymentId,this.sourceId,kind) as Array<{key:string;value:string}>;
    return Object.fromEntries(rows.map(row => [row.key,JSON.parse(row.value) as T]));
  }
  operation(id: string): RuntimeOperation | undefined { return this.get('operation',id); }
  saveOperation(operation: RuntimeOperation): void { this.put('operation', operation.command.operationId, operation); }
  revision(key: string): number { return this.get<number>('revision',key) ?? 0; }
  bump(key: string): void { this.put('revision',key,this.revision(key)+1); }
  termination(id: string): RemoteTermination { return this.get('termination',id) ?? {epoch:0}; }
  binding(id: string): RuntimeBinding | undefined { return this.get('binding',id); }
  addOutbox(value: RuntimeOutbox): void {
    this.sqlite.prepare('INSERT INTO remote_outbox VALUES(?,?,?,?,?,?)').run(this.deploymentId,this.sourceId,value.operationId,'input',value.ordinal,JSON.stringify(value));
  }
  saveOutbox(value: RuntimeOutbox): void { this.sqlite.prepare('UPDATE remote_outbox SET value=? WHERE deployment=? AND namespace=? AND operation_id=? AND effect=? AND ordinal=?').run(JSON.stringify(value),this.deploymentId,this.sourceId,value.operationId,'input',value.ordinal); }
  outbox(operationId?: string): RuntimeOutbox[] {
    const rows = operationId ? this.sqlite.prepare('SELECT value FROM remote_outbox WHERE deployment=? AND namespace=? AND operation_id=? ORDER BY ordinal').all(this.deploymentId,this.sourceId,operationId) : this.sqlite.prepare('SELECT value FROM remote_outbox WHERE deployment=? AND namespace=? ORDER BY operation_id,ordinal').all(this.deploymentId,this.sourceId);
    return (rows as Array<{value:string}>).map(row => JSON.parse(row.value));
  }
}
