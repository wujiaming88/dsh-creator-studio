import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { MemoryEntry, MemoryFormedBy, MemoryKind, MemoryScope, MemoryStatus } from '../shared/types';

export type MemoryErrorCode = 'VALIDATION_ERROR' | 'NOT_FOUND' | 'INVALID_STATE' | 'CORRUPT_STATE' | 'IO_ERROR';

export class MemoryError extends Error {
  readonly code: MemoryErrorCode;

  constructor(message: string, code: MemoryErrorCode = 'VALIDATION_ERROR') {
    super(message);
    this.name = 'MemoryError';
    this.code = code;
  }
}

export interface MemorySource {
  sourceSessionId?: string;
  sourceJobId?: string;
  formedBy?: MemoryFormedBy;
}

export interface MemoryStoreOptions {
  rootDir: string;
  now?: () => number;
  makeId?: (prefix: string) => string;
}

interface MemoryFile {
  version: 1;
  entries: MemoryEntry[];
}

const KINDS: MemoryKind[] = ['preference', 'decision', 'fact'];
const SCOPES: MemoryScope[] = ['global', 'bot', 'skill', 'project'];
const STATUSES: MemoryStatus[] = ['active', 'candidate'];
const FORMED_BY: MemoryFormedBy[] = ['user', 'main_bot', 'host_decision', 'import'];
const MAX_TEXT = 2000;
const MAX_SCOPE_ID = 120;
const MAX_ENTRIES = 500;
const DEFAULT_SEARCH_LIMIT = 8;
const MAX_SEARCH_LIMIT = 20;

function clone<T>(value: T): T {
  return structuredClone(value);
}

function textValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function optionalText(value: unknown, max: number): string | undefined {
  const text = textValue(value);
  if (!text) return undefined;
  return text.length > max ? text.slice(0, max).trim() : text;
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function normalize(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

/** Whether a real user message explicitly asks the assistant to remember something. */
export function hasExplicitRememberCue(text: string): boolean {
  return /记住|记下|记一下|别忘(记)?|不要忘记|帮我记|保存.{0,8}记忆|\bremember\b|\bdon'?t forget\b/i.test(text);
}

function validEntry(value: unknown): value is MemoryEntry {
  const item = record(value);
  if (!item) return false;
  return (
    typeof item.id === 'string' && item.id.length > 0
    && KINDS.includes(item.kind as MemoryKind)
    && SCOPES.includes(item.scope as MemoryScope)
    && (item.scope === 'global'
      ? item.scopeId === undefined || item.scopeId === ''
      : typeof item.scopeId === 'string' && item.scopeId.length > 0 && item.scopeId.length <= MAX_SCOPE_ID)
    && typeof item.text === 'string' && item.text.trim().length > 0 && item.text.length <= MAX_TEXT
    && typeof item.pinned === 'boolean'
    && typeof item.enabled === 'boolean'
    && STATUSES.includes(item.status as MemoryStatus)
    && FORMED_BY.includes(item.formedBy as MemoryFormedBy)
    && (item.sourceSessionId === undefined || typeof item.sourceSessionId === 'string')
    && (item.sourceJobId === undefined || typeof item.sourceJobId === 'string')
    && (item.supersedes === undefined || (Array.isArray(item.supersedes) && item.supersedes.every((id: unknown) => typeof id === 'string')))
    && (item.supersededBy === undefined || typeof item.supersededBy === 'string')
    && typeof item.createdAt === 'string' && typeof item.updatedAt === 'string'
  );
}

function validFile(value: unknown): value is MemoryFile {
  const item = record(value);
  return Boolean(item) && item!.version === 1
    && Array.isArray(item!.entries) && item!.entries.every(validEntry);
}

/**
 * Local, editable long-term memory. Only enabled `active` entries participate in
 * recall; candidates are proposals and need an explicit user confirmation.
 * Every mutation is written atomically before it becomes visible.
 */
export class MemoryStore {
  readonly file: string;
  private readonly clock: () => number;
  private readonly makeId: (prefix: string) => string;
  private data: MemoryFile = { version: 1, entries: [] };
  private loaded = false;

  constructor(options: MemoryStoreOptions) {
    this.file = path.join(options.rootDir, 'memory.json');
    this.clock = options.now ?? Date.now;
    this.makeId = options.makeId ?? (prefix => `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 12)}`);
  }

  private now(): string {
    return new Date(this.clock()).toISOString();
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    try {
      const raw = await readFile(this.file, 'utf8');
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new MemoryError('本地记忆文件不是有效的 JSON。', 'CORRUPT_STATE');
      }
      if (!validFile(parsed)) throw new MemoryError('本地记忆文件结构不受支持，请备份后重置。', 'CORRUPT_STATE');
      this.data = parsed;
      this.loaded = true;
    } catch (error) {
      if (error instanceof MemoryError) throw error;
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw new MemoryError(`读取本地记忆失败：${(error as Error).message}`, 'IO_ERROR');
      }
      this.loaded = true;
    }
  }

  private async persist(next: MemoryFile): Promise<void> {
    await mkdir(path.dirname(this.file), { recursive: true });
    const temp = `${this.file}.${process.pid}.tmp`;
    try {
      await writeFile(temp, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
      await rename(temp, this.file);
    } catch (error) {
      throw new MemoryError(`保存本地记忆失败：${(error as Error).message}`, 'IO_ERROR');
    }
    this.data = next;
  }

  list(): MemoryEntry[] {
    return clone(this.data.entries);
  }

  exportData(): MemoryFile {
    return { version: 1, entries: clone(this.data.entries) };
  }

  private validateFields(input: Record<string, unknown>, current?: MemoryEntry): {
    kind: MemoryKind;
    scope: MemoryScope;
    scopeId?: string;
    text: string;
    pinned: boolean;
    enabled: boolean;
    status: MemoryStatus;
  } {
    const kind = input.kind === undefined ? current?.kind : input.kind;
    if (!KINDS.includes(kind as MemoryKind)) throw new MemoryError('记忆类型无效。', 'VALIDATION_ERROR');
    const scope = input.scope === undefined ? current?.scope : input.scope;
    if (!SCOPES.includes(scope as MemoryScope)) throw new MemoryError('记忆作用域无效。', 'VALIDATION_ERROR');
    const rawScopeId = input.scopeId === undefined ? current?.scopeId : input.scopeId;
    if (scope === 'global') {
      if (rawScopeId !== undefined && rawScopeId !== null && textValue(rawScopeId)) {
        throw new MemoryError('全局记忆不需要作用域对象。', 'VALIDATION_ERROR');
      }
    }
    const scopeId = scope === 'global' ? undefined : optionalText(rawScopeId, MAX_SCOPE_ID);
    if (scope !== 'global' && !scopeId) throw new MemoryError('这个作用域需要指定对象。', 'VALIDATION_ERROR');
    const text = input.text === undefined ? current?.text : textValue(input.text);
    if (!text) throw new MemoryError('记忆内容不能为空。', 'VALIDATION_ERROR');
    if (text.length > MAX_TEXT) throw new MemoryError(`记忆内容不能超过 ${MAX_TEXT} 个字符。`, 'VALIDATION_ERROR');
    const pinned = input.pinned === undefined ? current?.pinned ?? false : input.pinned;
    if (typeof pinned !== 'boolean') throw new MemoryError('置顶状态无效。', 'VALIDATION_ERROR');
    const enabled = input.enabled === undefined ? current?.enabled ?? true : input.enabled;
    if (typeof enabled !== 'boolean') throw new MemoryError('启用状态无效。', 'VALIDATION_ERROR');
    const status = input.status === undefined ? current?.status ?? 'active' : input.status;
    if (!STATUSES.includes(status as MemoryStatus)) throw new MemoryError('记忆状态无效。', 'VALIDATION_ERROR');
    return {
      kind: kind as MemoryKind,
      scope: scope as MemoryScope,
      ...(scopeId ? { scopeId } : {}),
      text,
      pinned: status === 'candidate' ? false : pinned,
      enabled: status === 'candidate' ? false : enabled,
      status: status as MemoryStatus,
    };
  }

  private isReplaced(entry: MemoryEntry): boolean {
    return Boolean(entry.supersededBy) || this.data.entries.some(other => other.id !== entry.id && other.supersedes?.includes(entry.id));
  }

  private sameMemory(
    a: Pick<MemoryEntry, 'kind' | 'scope' | 'scopeId' | 'text'>,
    b: Pick<MemoryEntry, 'kind' | 'scope' | 'scopeId' | 'text'>,
  ): boolean {
    return a.kind === b.kind && a.scope === b.scope && (a.scopeId ?? '') === (b.scopeId ?? '') && normalize(a.text) === normalize(b.text);
  }

  async save(input: unknown, source: MemorySource = {}): Promise<{ entry: MemoryEntry; created: boolean }> {
    const item = record(input);
    if (!item) throw new MemoryError('记忆参数必须是一个对象。', 'VALIDATION_ERROR');
    const id = textValue(item.id);
    const existing = id ? this.data.entries.find(entry => entry.id === id) : undefined;
    if (id && !existing) throw new MemoryError('找不到这条记忆，请刷新后重试。', 'NOT_FOUND');
    const fields = this.validateFields(item, existing);
    const supersedes = item.supersedes === undefined
      ? existing?.supersedes
      : Array.isArray(item.supersedes)
        ? [...new Set(item.supersedes.filter((value): value is string => typeof value === 'string').map(value => value.trim()).filter(Boolean))]
        : null;
    if (supersedes === null) throw new MemoryError('替代记忆列表无效。', 'VALIDATION_ERROR');
    if (supersedes?.some(value => value === id)) throw new MemoryError('一条记忆不能替代自己。', 'VALIDATION_ERROR');
    if (supersedes) {
      for (const previousId of supersedes) {
        if (!this.data.entries.some(entry => entry.id === previousId)) throw new MemoryError(`找不到被替代的记忆：${previousId}`, 'NOT_FOUND');
      }
    }
    if (!existing) {
      const duplicate = this.data.entries.find(entry => !this.isReplaced(entry) && this.sameMemory(entry, fields));
      if (duplicate) return { entry: clone(duplicate), created: false };
    }
    if (this.data.entries.length >= MAX_ENTRIES && !existing) {
      throw new MemoryError(`最多保存 ${MAX_ENTRIES} 条记忆，请先删除不再需要的内容。`, 'INVALID_STATE');
    }
    const now = this.now();
    const entry: MemoryEntry = existing
      ? {
          ...clone(existing), ...fields,
          ...(supersedes !== undefined ? { supersedes } : {}),
          ...(source.sourceSessionId !== undefined ? { sourceSessionId: source.sourceSessionId } : {}),
          ...(source.sourceJobId !== undefined ? { sourceJobId: source.sourceJobId } : {}),
          updatedAt: now,
        }
      : {
          id: this.makeId('memory'),
          ...fields,
          formedBy: source.formedBy ?? 'user',
          ...(supersedes?.length ? { supersedes } : {}),
          ...(source.sourceSessionId ? { sourceSessionId: source.sourceSessionId } : {}),
          ...(source.sourceJobId ? { sourceJobId: source.sourceJobId } : {}),
          createdAt: now,
          updatedAt: now,
        };
    if (entry.status === 'candidate') {
      entry.pinned = false;
      entry.enabled = false;
    }
    const next = clone(this.data);
    if (existing) next.entries = next.entries.map(row => row.id === existing.id ? entry : row);
    else next.entries.unshift(entry);
    for (const previousId of supersedes ?? []) {
      const previous = next.entries.find(row => row.id === previousId);
      if (previous) {
        previous.supersededBy = entry.id;
        previous.pinned = false;
        previous.updatedAt = now;
      }
    }
    await this.persist(next);
    return { entry: clone(entry), created: !existing };
  }

  /**
   * Metadata (pin / pause) changes are in place. A change to the fact itself
   * creates a replacement and keeps the old entry as history.
   */
  async update(idValue: unknown, patch: unknown): Promise<MemoryEntry> {
    const id = textValue(idValue);
    const existing = this.data.entries.find(entry => entry.id === id);
    if (!existing) throw new MemoryError('找不到这条记忆，请刷新后重试。', 'NOT_FOUND');
    const item = record(patch);
    if (!item) throw new MemoryError('记忆参数必须是一个对象。', 'VALIDATION_ERROR');
    delete item.id;
    if (existing.supersededBy) throw new MemoryError('已被替代的记忆不能再修改；可以删除历史或新建一条。', 'INVALID_STATE');
    if (item.status !== undefined && item.status !== existing.status) {
      throw new MemoryError('请使用确认或忽略操作改变候选状态。', 'INVALID_STATE');
    }
    const fields = this.validateFields(item, existing);
    const semanticChanged = fields.kind !== existing.kind || fields.scope !== existing.scope
      || (fields.scopeId ?? '') !== (existing.scopeId ?? '') || fields.text !== existing.text;
    const duplicate = this.data.entries.find(entry => entry.id !== existing.id && !this.isReplaced(entry) && this.sameMemory(entry, fields));
    if (duplicate) throw new MemoryError('已有相同内容的记忆。', 'INVALID_STATE');
    const now = this.now();
    if (!semanticChanged) {
      const updated: MemoryEntry = { ...clone(existing), ...fields, updatedAt: now };
      if (updated.status === 'candidate') {
        updated.pinned = false;
        updated.enabled = false;
      }
      await this.persist({ ...clone(this.data), entries: this.data.entries.map(entry => entry.id === id ? updated : entry) });
      return clone(updated);
    }
    const replacement: MemoryEntry = {
      ...fields,
      id: this.makeId('memory'),
      formedBy: existing.formedBy,
      ...(existing.sourceSessionId ? { sourceSessionId: existing.sourceSessionId } : {}),
      ...(existing.sourceJobId ? { sourceJobId: existing.sourceJobId } : {}),
      supersedes: [existing.id],
      createdAt: now,
      updatedAt: now,
    };
    if (replacement.status === 'candidate') {
      replacement.pinned = false;
      replacement.enabled = false;
    }
    const previous: MemoryEntry = {
      ...clone(existing),
      supersededBy: replacement.id,
      pinned: false,
      updatedAt: now,
    };
    await this.persist({
      version: 1,
      entries: [replacement, ...this.data.entries.map(entry => entry.id === id ? previous : entry)],
    });
    return clone(replacement);
  }

  async remove(idValue: unknown): Promise<{ deletedId: string }> {
    const id = textValue(idValue);
    if (!this.data.entries.some(entry => entry.id === id)) throw new MemoryError('找不到这条记忆，请刷新后重试。', 'NOT_FOUND');
    const nextEntries = this.data.entries
      .filter(entry => entry.id !== id)
      .map(entry => {
        const successors = entry.supersedes?.filter(value => value !== id);
        const supersededBy = entry.supersededBy === id ? undefined : entry.supersededBy;
        return {
          ...entry,
          ...(entry.supersedes ? { supersedes: successors?.length ? successors : undefined } : {}),
          ...(entry.supersededBy ? { supersededBy } : {}),
        };
      });
    await this.persist({ version: 1, entries: nextEntries });
    return { deletedId: id };
  }

  async confirm(idValue: unknown): Promise<{ entry: MemoryEntry; merged?: boolean }> {
    const id = textValue(idValue);
    const existing = this.data.entries.find(entry => entry.id === id);
    if (!existing) throw new MemoryError('找不到这条记忆，请刷新后重试。', 'NOT_FOUND');
    if (existing.supersededBy) throw new MemoryError('这条记忆已被替代，不能再确认。', 'INVALID_STATE');
    if (existing.status === 'active') return { entry: clone(existing) };
    const duplicate = this.data.entries.find(entry => entry.id !== id && entry.status === 'active' && entry.enabled && !this.isReplaced(entry) && this.sameMemory(entry, existing));
    if (duplicate) {
      const remaining = this.data.entries.filter(entry => entry.id !== id);
      await this.persist({ version: 1, entries: remaining });
      return { entry: clone(duplicate), merged: true };
    }
    const entry: MemoryEntry = { ...clone(existing), status: 'active', enabled: true, pinned: false, updatedAt: this.now() };
    await this.persist({ version: 1, entries: this.data.entries.map(row => row.id === id ? entry : row) });
    return { entry: clone(entry) };
  }

  async search(queryValue: unknown, filters: { scope?: unknown; scopeId?: unknown; limit?: unknown } = {}): Promise<MemoryEntry[]> {
    const query = textValue(queryValue).toLocaleLowerCase();
    const scope = filters.scope === undefined || filters.scope === '' ? undefined : filters.scope;
    if (scope !== undefined && !SCOPES.includes(scope as MemoryScope)) throw new MemoryError('记忆作用域无效。', 'VALIDATION_ERROR');
    const scopeId = optionalText(filters.scopeId, MAX_SCOPE_ID);
    const rawLimit = filters.limit === undefined || filters.limit === null || filters.limit === '' ? DEFAULT_SEARCH_LIMIT : Number(filters.limit);
    if (!Number.isInteger(rawLimit) || rawLimit < 1) throw new MemoryError('记忆搜索条数无效。', 'VALIDATION_ERROR');
    const limit = Math.min(MAX_SEARCH_LIMIT, rawLimit);
    const terms = query ? [...new Set(query.split(/\s+/).filter(Boolean))] : [];
    const compact = query.replace(/\s+/g, '');
    if (compact.length >= 2) {
      for (let index = 0; index < compact.length - 1; index += 1) terms.push(compact.slice(index, index + 2));
    }
    return this.data.entries
      .filter(entry => entry.status === 'active' && entry.enabled && !this.isReplaced(entry))
      .filter(entry => scope === undefined || entry.scope === scope)
      .filter(entry => !scopeId || entry.scopeId === scopeId)
      .map(entry => {
        const haystack = normalize(`${entry.text} ${entry.kind} ${entry.scope} ${entry.scopeId ?? ''}`);
        const score = terms.length === 0
          ? 1
          : terms.reduce((sum, term) => sum + (haystack.includes(term) ? (term.length >= 2 ? 2 : 1) : 0), 0) + (query && haystack.includes(query) ? 5 : 0);
        return { entry, score };
      })
      .filter(hit => terms.length === 0 || hit.score > 0)
      .sort((a, b) => (b.score - a.score) || (Number(b.entry.pinned) - Number(a.entry.pinned)) || b.entry.updatedAt.localeCompare(a.entry.updatedAt))
      .slice(0, limit)
      .map(hit => clone(hit.entry));
  }

  /** The bounded always-on memory section injected into the main Bot prompt. */
  core(context: { roleId?: string; skillIds?: string[] } = {}, charLimit = 3000): MemoryEntry[] {
    const relevant = this.data.entries.filter(entry => {
      if (entry.status !== 'active' || !entry.enabled || this.isReplaced(entry)) return false;
      if (entry.scope === 'global' || entry.scope === 'project') return true;
      if (entry.scope === 'bot') return Boolean(context.roleId && entry.scopeId === context.roleId);
      return Boolean(context.skillIds?.includes(entry.scopeId ?? ''));
    });
    const ranked = [...relevant].sort((a, b) => (Number(b.pinned) - Number(a.pinned))
      || ((a.scope === 'global' || a.scope === 'project' ? 0 : 1) - (b.scope === 'global' || b.scope === 'project' ? 0 : 1))
      || b.updatedAt.localeCompare(a.updatedAt));
    const selected: MemoryEntry[] = [];
    let used = 0;
    for (const entry of ranked) {
      const cost = entry.text.length + 24;
      if (selected.length && used + cost > charLimit) continue;
      selected.push(clone(entry));
      used += cost;
    }
    return selected;
  }

  async suggest(input: unknown, source: MemorySource = {}): Promise<{ entry: MemoryEntry; created: boolean }> {
    const item = record(input);
    if (!item) throw new MemoryError('候选记忆参数必须是一个对象。', 'VALIDATION_ERROR');
    const fields = this.validateFields({ ...item, status: 'candidate', pinned: false, enabled: false }, undefined);
    const duplicate = this.data.entries.find(entry => !this.isReplaced(entry) && this.sameMemory(entry, fields));
    if (duplicate) return { entry: clone(duplicate), created: false };
    const now = this.now();
    const entry: MemoryEntry = {
      id: this.makeId('memory'),
      ...fields,
      status: 'candidate',
      pinned: false,
      enabled: false,
      formedBy: source.formedBy ?? 'main_bot',
      ...(source.sourceSessionId ? { sourceSessionId: source.sourceSessionId } : {}),
      ...(source.sourceJobId ? { sourceJobId: source.sourceJobId } : {}),
      createdAt: now,
      updatedAt: now,
    };
    if (this.data.entries.length >= MAX_ENTRIES) throw new MemoryError(`最多保存 ${MAX_ENTRIES} 条记忆，请先整理。`, 'INVALID_STATE');
    await this.persist({ version: 1, entries: [entry, ...clone(this.data.entries)] });
    return { entry: clone(entry), created: true };
  }

  async importEntries(value: unknown, modeValue: unknown = 'merge'): Promise<{ imported: number; updated: number; total: number }> {
    const mode = modeValue === undefined || modeValue === null || modeValue === '' ? 'merge' : modeValue;
    if (mode !== 'merge' && mode !== 'replace') throw new MemoryError('导入模式无效。', 'VALIDATION_ERROR');
    const root = record(value);
    const rawEntries = Array.isArray(value) ? value : root?.entries;
    if (!Array.isArray(rawEntries)) throw new MemoryError('导入数据缺少 entries 数组。', 'VALIDATION_ERROR');
    if (root && root.version !== undefined && root.version !== 1) throw new MemoryError('导入的记忆版本不受支持。', 'VALIDATION_ERROR');
    if (!rawEntries.every(validEntry)) throw new MemoryError('导入数据包含不合法的记忆条目。', 'VALIDATION_ERROR');
    const incoming = (rawEntries as MemoryEntry[]).map(entry => ({
      ...clone(entry),
      formedBy: 'import' as const,
      ...(entry.status === 'candidate' ? { pinned: false, enabled: false } : {}),
    }));
    const incomingIds = new Set<string>();
    for (const entry of incoming) {
      if (incomingIds.has(entry.id)) throw new MemoryError('导入数据包含重复的记忆 id。', 'VALIDATION_ERROR');
      incomingIds.add(entry.id);
      for (const previous of entry.supersedes ?? []) {
        if (previous === entry.id) throw new MemoryError('一条记忆不能替代自己。', 'VALIDATION_ERROR');
      }
    }
    const base = mode === 'replace' ? [] : clone(this.data.entries);
    let imported = 0;
    let updated = 0;
    for (const entry of incoming) {
      const index = base.findIndex(row => row.id === entry.id);
      if (index >= 0) {
        base[index] = clone(entry);
        updated += 1;
      } else {
        base.push(clone(entry));
        imported += 1;
      }
    }
    if (base.length > MAX_ENTRIES) throw new MemoryError(`最多保存 ${MAX_ENTRIES} 条记忆，请先整理。`, 'INVALID_STATE');
    for (const entry of incoming) {
      for (const previousId of entry.supersedes ?? []) {
        if (!base.some(row => row.id === previousId)) throw new MemoryError(`找不到被替代的记忆：${previousId}`, 'VALIDATION_ERROR');
      }
    }
    for (const entry of base) {
      for (const previousId of entry.supersedes ?? []) {
        const previous = base.find(row => row.id === previousId);
        if (previous) {
          previous.supersededBy = entry.id;
          previous.pinned = false;
        }
      }
      if (entry.status === 'candidate') {
        entry.pinned = false;
        entry.enabled = false;
      }
    }
    await this.persist({ version: 1, entries: base });
    return { imported, updated, total: base.length };
  }
}
