import { mkdir, readFile, readdir, realpath, stat, writeFile } from 'node:fs/promises';
import type { Dirent } from 'node:fs';
import path from 'node:path';
import type { CreationArtifact, CreationArtifactKind, CreationArtifactSource } from '../shared/types';

/**
 * Delivery files never leave the native execution-session workspace. The
 * completion tool records a small manifest there; Studio only reads it for
 * snapshot metadata and streams allow-listed files through its local API.
 */
export const ARTIFACT_MANIFEST_DIR = '.creator-studio';
export const ARTIFACT_MANIFEST_NAME = 'deliverables.json';
export const MAX_ARTIFACT_COUNT = 80;
export const MAX_ARTIFACT_PATH_LENGTH = 500;
export const MAX_TEXT_PREVIEW_BYTES = 512 * 1024;

const IMAGE_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
};

const MARKDOWN_TYPES: Record<string, string> = {
  '.md': 'text/markdown',
  '.markdown': 'text/markdown',
};

const TEXT_TYPES: Record<string, string> = {
  '.txt': 'text/plain',
  '.log': 'text/plain',
  '.json': 'application/json',
  '.csv': 'text/csv',
  '.tsv': 'text/tab-separated-values',
  '.yml': 'text/yaml',
  '.yaml': 'text/yaml',
  '.xml': 'application/xml',
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.cjs': 'text/javascript',
  '.ts': 'text/plain',
  '.tsx': 'text/plain',
  '.jsx': 'text/plain',
  '.py': 'text/plain',
  '.rb': 'text/plain',
  '.go': 'text/plain',
  '.rs': 'text/plain',
  '.java': 'text/plain',
  '.sh': 'text/plain',
  '.sql': 'text/plain',
  '.toml': 'text/plain',
  '.ini': 'text/plain',
  '.srt': 'text/plain',
  '.vtt': 'text/plain',
};

/** These known output folders are scanned only for legacy tasks without a manifest. */
const DISCOVERED_OUTPUT_DIRS = new Set(['images', 'outputs', 'exports', 'deliverables']);
const MAX_DISCOVERY_DEPTH = 3;

function pathInside(root: string, target: string): boolean {
  const relative = path.relative(root, target);
  return Boolean(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function manifestPath(root: string): string {
  return path.join(root, ARTIFACT_MANIFEST_DIR, ARTIFACT_MANIFEST_NAME);
}

/**
 * Accept only clean, relative, forward-slash paths. The same rules are used
 * while writing manifests and again when serving a file.
 */
export function normalizeArtifactPath(raw: string): string {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) throw new Error('交付文件路径不能为空。');
  if (value.length > MAX_ARTIFACT_PATH_LENGTH) throw new Error('交付文件路径过长。');
  if (value.includes('\0') || value.includes('\\')) throw new Error(`交付文件路径格式不正确：${value.slice(0, 80)}`);
  const withoutDotPrefix = value.replace(/^\.\/+/, '');
  const normalized = path.posix.normalize(withoutDotPrefix);
  if (!withoutDotPrefix || normalized === '.' || normalized === '..' || normalized.startsWith('../')
    || normalized.startsWith('/') || normalized.endsWith('/') || normalized !== withoutDotPrefix) {
    throw new Error(`交付文件必须是当前执行会话目录内的相对路径：${value.slice(0, 80)}`);
  }
  return normalized;
}

export function classifyArtifact(relativePath: string): { kind: CreationArtifactKind; mediaType: string } {
  const extension = path.posix.extname(relativePath).toLowerCase();
  if (IMAGE_TYPES[extension]) return { kind: 'image', mediaType: IMAGE_TYPES[extension] };
  if (MARKDOWN_TYPES[extension]) return { kind: 'markdown', mediaType: MARKDOWN_TYPES[extension] };
  if (TEXT_TYPES[extension]) return { kind: 'text', mediaType: TEXT_TYPES[extension] };
  return { kind: 'other', mediaType: 'application/octet-stream' };
}

export function isPreviewableArtifact(kind: CreationArtifactKind): boolean {
  return kind === 'image' || kind === 'markdown' || kind === 'text';
}

export function artifactDisplayName(relativePath: string): string {
  return path.posix.basename(relativePath) || relativePath;
}

async function sessionRoot(sessionDir: string): Promise<string | null> {
  try {
    return await realpath(sessionDir);
  } catch {
    return null;
  }
}

async function resolveFile(root: string, relativePath: string): Promise<{ absolutePath: string; bytes: number }> {
  const candidate = path.resolve(root, ...relativePath.split('/'));
  let resolved: string;
  try {
    resolved = await realpath(candidate);
  } catch {
    throw new Error(`交付文件不存在：${relativePath}`);
  }
  if (!pathInside(root, resolved)) throw new Error(`交付文件不在当前执行会话目录内：${relativePath}`);
  let info: Awaited<ReturnType<typeof stat>>;
  try {
    info = await stat(resolved);
  } catch {
    throw new Error(`交付文件不存在：${relativePath}`);
  }
  if (!info.isFile()) throw new Error(`交付路径不是普通文件：${relativePath}`);
  return { absolutePath: resolved, bytes: info.size };
}

async function validateRoot(sessionDir: string): Promise<string> {
  const root = await sessionRoot(sessionDir);
  if (!root) throw new Error('执行会话工作目录不存在，无法登记交付文件。');
  return root;
}

/** Validate the completion tool's declared files before writing the manifest. */
export async function resolveDeclaredArtifacts(sessionDir: string, rawPaths: readonly string[]): Promise<string[]> {
  if (rawPaths.length > MAX_ARTIFACT_COUNT) throw new Error(`一次最多登记 ${MAX_ARTIFACT_COUNT} 个交付文件。`);
  const root = await validateRoot(sessionDir);
  const paths: string[] = [];
  const seen = new Set<string>();
  for (const raw of rawPaths) {
    try {
      const relativePath = normalizeArtifactPath(raw);
      if (seen.has(relativePath)) continue;
      seen.add(relativePath);
      await resolveFile(root, relativePath);
      paths.push(relativePath);
    } catch (error) {
      throw new Error(`无法登记交付文件：${(error as Error).message}`);
    }
  }
  return paths;
}

/** Write the session-local manifest after paths have been validated. */
export async function writeArtifactManifest(sessionDir: string, paths: readonly string[], recordedAt: string): Promise<void> {
  const root = await validateRoot(sessionDir);
  const directory = path.join(root, ARTIFACT_MANIFEST_DIR);
  await mkdir(directory, { recursive: true });
  const directoryReal = await realpath(directory);
  if (!pathInside(root, directoryReal)) throw new Error('交付清单目录不在当前执行会话目录内。');
  const manifest = { version: 1, recordedAt, paths: [...paths] };
  await writeFile(path.join(directoryReal, ARTIFACT_MANIFEST_NAME), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}

async function readArtifactManifest(root: string): Promise<string[] | null> {
  let text: string;
  try {
    text = await readFile(manifestPath(root), 'utf8');
  } catch {
    return null;
  }
  try {
    const parsed = JSON.parse(text) as { version?: unknown; paths?: unknown };
    if (parsed.version !== 1 || !Array.isArray(parsed.paths)) return null;
    const paths: string[] = [];
    for (const raw of parsed.paths) {
      if (typeof raw !== 'string') continue;
      try {
        paths.push(normalizeArtifactPath(raw));
      } catch {
        // A hand-edited invalid path is ignored; valid paths still work.
      }
    }
    return paths.slice(0, MAX_ARTIFACT_COUNT);
  } catch {
    return null;
  }
}

async function walkOutputDirectory(
  directory: string,
  relativePrefix: string,
  depth: number,
  output: string[],
): Promise<void> {
  let entries: Dirent[];
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return;
  }
  const sorted = entries
    .filter(entry => !entry.name.startsWith('.') && entry.name !== 'node_modules' && !entry.isSymbolicLink())
    .sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of sorted) {
    if (output.length >= MAX_ARTIFACT_COUNT) return;
    const relativePath = `${relativePrefix}/${entry.name}`;
    if (entry.isFile()) {
      output.push(relativePath);
    } else if (entry.isDirectory() && depth < MAX_DISCOVERY_DEPTH) {
      await walkOutputDirectory(path.join(directory, entry.name), relativePath, depth + 1, output);
    }
  }
}

async function discoverLegacyArtifacts(root: string): Promise<string[]> {
  let entries: Dirent[];
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch {
    return [];
  }
  const rootFiles: string[] = [];
  const directories: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue;
    if (entry.isFile()) rootFiles.push(entry.name);
    else if (entry.isDirectory() && DISCOVERED_OUTPUT_DIRS.has(entry.name)) directories.push(entry.name);
  }
  rootFiles.sort((a, b) => a.localeCompare(b));
  directories.sort((a, b) => a.localeCompare(b));
  const output = rootFiles.slice(0, MAX_ARTIFACT_COUNT);
  for (const directory of directories) {
    await walkOutputDirectory(path.join(root, directory), directory, 1, output);
    if (output.length >= MAX_ARTIFACT_COUNT) break;
  }
  return output.slice(0, MAX_ARTIFACT_COUNT);
}

async function artifactMetadata(
  root: string,
  relativePath: string,
  source: CreationArtifactSource,
): Promise<CreationArtifact | null> {
  try {
    const normalized = normalizeArtifactPath(relativePath);
    const { bytes } = await resolveFile(root, normalized);
    const { kind, mediaType } = classifyArtifact(normalized);
    return {
      path: normalized,
      name: artifactDisplayName(normalized),
      kind,
      mediaType,
      bytes,
      source,
    };
  } catch {
    return null;
  }
}

/**
 * List files for one execution session. A completion manifest is authoritative
 * when present, including an explicit empty list. Legacy sessions without a
 * manifest fall back to root files plus known output folders.
 */
export async function collectCreationArtifacts(sessionDir: string): Promise<CreationArtifact[] | undefined> {
  const root = await sessionRoot(sessionDir);
  if (!root) return undefined;
  const declared = await readArtifactManifest(root);
  const source: CreationArtifactSource = declared === null ? 'discovered' : 'declared';
  const paths = declared === null ? await discoverLegacyArtifacts(root) : declared;
  const artifacts: CreationArtifact[] = [];
  for (const relativePath of paths) {
    if (artifacts.length >= MAX_ARTIFACT_COUNT) break;
    const artifact = await artifactMetadata(root, relativePath, source);
    if (artifact) artifacts.push(artifact);
  }
  return artifacts;
}

/** Resolve an indexed file again and enforce the traversal/symlink boundary. */
export async function resolveListedArtifact(
  sessionDir: string,
  rawPath: string,
): Promise<{ artifact: CreationArtifact; absolutePath: string }> {
  const relativePath = normalizeArtifactPath(rawPath);
  const root = await validateRoot(sessionDir);
  const artifacts = await collectCreationArtifacts(sessionDir);
  const artifact = artifacts?.find(item => item.path === relativePath);
  if (!artifact) throw new Error('找不到这个交付文件。');
  const { absolutePath } = await resolveFile(root, relativePath);
  return { artifact, absolutePath };
}
