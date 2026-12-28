import { readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, isAbsolute, join, resolve } from 'node:path';
import type { RemoteSshConfigView, RemoteSshHost } from '../../shared/remote';

export interface DiscoverSshHostsOptions { homeDir?: string; configPath?: string; }

const MAX_FILES = 64;
const MAX_DEPTH = 8;
const MAX_FILE_BYTES = 256 * 1024;
const MAX_TOTAL_BYTES = 2 * 1024 * 1024;
const MAX_HOSTS = 1024;
const SAFE_ALIAS = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,159}$/;
// Never read key material, known-hosts or certificate files when a glob/include matches them.
const SECRET_FILE = /^(id_[^/]+|known_hosts(?:\.old)?|authorized_keys|passwords?(?:\.[^/]+)?|passwds?(?:\.[^/]+)?|secret(?:s|\.[^/]+)?|.*\.(?:pem|key|ppk|p12|pfx|crt|pass|passwd|password|secret))$/i;

interface HostEntry extends RemoteSshHost {}
interface ParseState {
  hosts: Map<string, HostEntry>;
  current: string[];
  active: boolean;
  match: boolean;
  files: Set<string>;
  fileCount: number;
  totalBytes: number;
}

function tokenize(line: string): string[] {
  const tokens: string[] = [];
  let index = 0;
  while (index < line.length) {
    while (index < line.length && (line[index] === ' ' || line[index] === '\t')) index++;
    if (index >= line.length || line[index] === '#') break;
    let token = '';
    while (index < line.length) {
      const char = line[index];
      if (char === ' ' || char === '\t') break;
      if (char === '#') { index = line.length; break; }
      if (char === '"') {
        index++;
        while (index < line.length && line[index] !== '"') {
          if (line[index] === '\\' && index + 1 < line.length) { index++; token += line[index]; index++; }
          else { token += line[index]; index++; }
        }
        if (index < line.length) index++;
        continue;
      }
      if (char === '\\' && index + 1 < line.length) { token += line[index + 1]; index += 2; continue; }
      token += char;
      index++;
    }
    if (token) tokens.push(token);
  }
  return tokens;
}

function directive(line: string): { keyword: string; args: string[] } | null {
  const tokens = tokenize(line);
  if (!tokens.length) return null;
  let keyword = tokens[0];
  let args = tokens.slice(1);
  const equals = keyword.indexOf('=');
  if (equals > 0) {
    const rest = keyword.slice(equals + 1);
    keyword = keyword.slice(0, equals);
    if (rest) args = [rest, ...args];
  } else if (args[0] === '=') args = args.slice(1);
  return { keyword: keyword.toLowerCase(), args };
}

function globRegex(pattern: string): RegExp {
  let source = '^';
  for (let index = 0; index < pattern.length; index++) {
    const char = pattern[index];
    if (char === '*') source += '[^/]*';
    else if (char === '?') source += '[^/]';
    else if (char === '[') {
      const end = pattern.indexOf(']', index + 1);
      if (end > index + 1) {
        let body = pattern.slice(index + 1, end);
        if (body.startsWith('!') || body.startsWith('^')) body = '^' + body.slice(1);
        source += '[' + body.replace(/\\/g, '\\\\') + ']';
        index = end;
      } else source += '\\[';
    } else source += char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  try { return new RegExp(source + '$'); }
  catch { return new RegExp('^' + pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'); }
}

function globMatch(pattern: string, value: string): boolean {
  return globRegex(pattern).test(value);
}

function expandGlob(pattern: string): string[] {
  if (!/[*?[]/.test(pattern)) return [pattern];
  const absolute = pattern.startsWith('/');
  const parts = pattern.split('/');
  if (absolute) parts.shift();
  let paths: string[] = [absolute ? '/' : ''];
  for (const part of parts) {
    if (!part) continue;
    if (!/[*?[]/.test(part)) {
      paths = paths.map(prefix => prefix === '' ? part : prefix === '/' ? '/' + part : prefix + '/' + part);
      continue;
    }
    const regex = globRegex(part);
    const next: string[] = [];
    for (const prefix of paths) {
      let names: string[];
      try { names = readdirSync(prefix === '' ? '.' : prefix); } catch { continue; }
      names.sort();
      for (const name of names) {
        if (name.startsWith('.') && !part.startsWith('.')) continue;
        if (!regex.test(name)) continue;
        next.push(prefix === '' ? name : prefix === '/' ? '/' + name : prefix + '/' + name);
        if (next.length >= MAX_FILES * 4) break;
      }
    }
    paths = next;
  }
  return paths;
}

function resolvePath(raw: string, homeDir: string): string | null {
  if (!raw) return null;
  let value = raw;
  if (value === '~') value = homeDir;
  else if (value.startsWith('~/')) value = join(homeDir, value.slice(2));
  else if (value.startsWith('~')) return null;
  if (!isAbsolute(value)) value = join(homeDir, '.ssh', value);
  return resolve(value);
}

function parsePort(value: string): number | undefined {
  if (!/^[0-9]{1,5}$/.test(value)) return undefined;
  const port = Number(value);
  return port >= 1 && port <= 65535 ? port : undefined;
}

function readConfig(path: string, depth: number, state: ParseState, homeDir: string, included: boolean): void {
  if (depth > MAX_DEPTH || state.fileCount >= MAX_FILES) return;
  if (included && SECRET_FILE.test(basename(path))) return;
  let real: string;
  let stats: ReturnType<typeof statSync>;
  try { real = realpathSync(path); stats = statSync(real); } catch { return; }
  if (!stats.isFile() || stats.size > MAX_FILE_BYTES) return;
  if (state.files.has(real) || state.totalBytes + stats.size > MAX_TOTAL_BYTES) return;
  let text: string;
  try { text = readFileSync(real, 'utf8'); } catch { return; }
  state.files.add(real);
  state.fileCount++;
  state.totalBytes += stats.size;
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  for (const rawLine of text.split('\n')) {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
    const parsed = directive(line);
    if (!parsed) continue;
    const { keyword, args } = parsed;
    if (keyword === 'host') {
      const negated = args.filter(value => value.startsWith('!')).map(value => value.slice(1));
      const aliases: string[] = [];
      for (const value of args) {
        if (!value || value.startsWith('!') || /[*?[]/.test(value) || !SAFE_ALIAS.test(value)) continue;
        if (negated.some(pattern => globMatch(pattern, value))) continue;
        if (!aliases.includes(value)) aliases.push(value);
      }
      state.current = aliases;
      state.active = aliases.length > 0;
      state.match = false;
      for (const alias of aliases) if (!state.hosts.has(alias) && state.hosts.size < MAX_HOSTS) state.hosts.set(alias, { alias });
    } else if (keyword === 'match') {
      state.current = [];
      state.active = false;
      state.match = true;
    } else if (keyword === 'include') {
      if (state.match) continue;
      for (const raw of args) {
        const resolved = resolvePath(raw, homeDir);
        if (!resolved) continue;
        for (const match of expandGlob(resolved).sort()) readConfig(match, depth + 1, state, homeDir, true);
        if (state.fileCount >= MAX_FILES) break;
      }
    } else if (state.active && state.current.length) {
      if (keyword !== 'hostname' && keyword !== 'user' && keyword !== 'port') continue;
      const value = (args[0] ?? '').trim();
      if (!value) continue;
      for (const alias of state.current) {
        const entry = state.hosts.get(alias);
        if (!entry) continue;
        if (keyword === 'hostname' && entry.hostName === undefined) entry.hostName = value;
        else if (keyword === 'user' && entry.user === undefined) entry.user = value;
        else if (keyword === 'port' && entry.port === undefined) {
          const port = parsePort(value);
          if (port !== undefined) entry.port = port;
        }
      }
    }
  }
}

/** Read-only discovery of standard OpenSSH user configuration and its Includes. */
export function discoverSshHosts(options: DiscoverSshHostsOptions = {}): RemoteSshConfigView {
  const home = options.homeDir ? resolve(options.homeDir) : homedir();
  const sshDir = join(home, '.ssh');
  let main: string;
  if (options.configPath) {
    const resolved = resolvePath(options.configPath, home);
    if (!resolved) return { hosts: [] };
    main = resolved;
  } else main = join(sshDir, 'config');
  const state: ParseState = { hosts: new Map(), current: [], active: false, match: false, files: new Set(), fileCount: 0, totalBytes: 0 };
  readConfig(main, 0, state, home, false);
  const hosts = [...state.hosts.values()]
    .sort((left, right) => left.alias < right.alias ? -1 : left.alias > right.alias ? 1 : 0)
    .map(entry => ({
      alias: entry.alias,
      ...(entry.hostName === undefined ? {} : { hostName: entry.hostName }),
      ...(entry.user === undefined ? {} : { user: entry.user }),
      ...(entry.port === undefined ? {} : { port: entry.port }),
    }));
  return { hosts };
}
