import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import type { SkillFile } from '../shared/types';

/**
 * Agent Skills (https://agentskills.io/specification) folder handling.
 *
 * A Skill is a folder with SKILL.md (YAML frontmatter + Markdown) and optional
 * text resources such as references/, scripts/ and assets/. Studio stores a
 * folder snapshot as `{path, content}` pairs; it does not execute scripts or
 * store binary assets yet.
 */
export const SKILL_MD_PATH = 'SKILL.md';
export const SKILL_MAX_FILES = 32;
export const SKILL_MAX_PATH = 200;
export const SKILL_MAX_FILE_CHARS = 64_000;
export const SKILL_MAX_TOTAL_CHARS = 256_000;
export const SKILL_MAX_NAME = 64;
export const SKILL_MAX_DESCRIPTION = 1024;
export const SKILL_MAX_COMPATIBILITY = 500;

const ALLOWED_FIELDS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);
const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface SkillFrontmatter {
  name: string;
  description: string;
  license?: string;
  compatibility?: string;
  metadata?: Record<string, string>;
  'allowed-tools'?: string;
}

export interface PreparedSkillFolder {
  slug: string;
  description: string;
  frontmatter: SkillFrontmatter;
  files: SkillFile[];
}

export class SkillFolderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SkillFolderError';
  }
}

function fail(message: string): never {
  throw new SkillFolderError(message);
}

/** Validate a folder (name) and frontmatter `name` against Agent Skills naming rules. */
export function validateSkillSlug(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) fail('Skill 文件夹名（slug）不能为空。');
  const slug = value.trim();
  if (slug.length > SKILL_MAX_NAME) fail(`Skill 文件夹名不能超过 ${SKILL_MAX_NAME} 个字符。`);
  if (slug !== slug.toLowerCase()) fail('Skill 文件夹名只能使用小写字母、数字和连字符（a-z、0-9、-）。');
  if (slug.startsWith('-') || slug.endsWith('-')) fail('Skill 文件夹名不能以连字符开头或结尾。');
  if (slug.includes('--')) fail('Skill 文件夹名不能包含连续的连字符（--）。');
  if (!NAME_PATTERN.test(slug)) fail('Skill 文件夹名只能使用小写字母、数字和连字符（a-z、0-9、-）。');
  return slug;
}

/** Validate one relative POSIX path inside a skill folder. */
export function validateSkillFilePath(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) fail('Skill 文件需要非空的相对路径。');
  if (value !== value.trim()) fail('Skill 文件路径前后不能有空白。');
  if (value.length > SKILL_MAX_PATH) fail(`Skill 文件路径不能超过 ${SKILL_MAX_PATH} 个字符（${value}）。`);
  if (value.includes('\\') || value.includes('\0') || value.startsWith('/') || value.endsWith('/')) {
    fail(`Skill 文件路径必须是不以斜杠开头 / 结尾的 POSIX 相对路径（${value}）。`);
  }
  const segments = value.split('/');
  if (segments.some(segment => !segment || segment === '.' || segment === '..')) {
    fail(`Skill 文件路径不能包含空段、. 或 ..（${value}）。`);
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) fail(`Skill 文件路径不能包含控制字符（${value}）。`);
  return value;
}

function sortFiles(files: SkillFile[]): SkillFile[] {
  return [...files].sort((a, b) => {
    if (a.path === SKILL_MD_PATH) return -1;
    if (b.path === SKILL_MD_PATH) return 1;
    return a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
  });
}

/**
 * Normalize an untrusted `files` value and enforce the folder shape. Frontmatter
 * and the standard naming/description constraints are checked separately in
 * `prepareSkillFolder`; this helper keeps type/shape/path checks reusable.
 */
export function normalizeSkillFiles(value: unknown): SkillFile[] {
  if (!Array.isArray(value)) fail('Skill 文件夹需要 files 数组（每个文件包含 path 和 content）。');
  if (!value.length) fail('Skill 文件夹至少需要 SKILL.md。');
  if (value.length > SKILL_MAX_FILES) fail(`Skill 文件夹最多支持 ${SKILL_MAX_FILES} 个文本文件。`);
  const seen = new Set<string>();
  let total = 0;
  const files: SkillFile[] = [];
  for (const [index, raw] of value.entries()) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(`Skill 文件第 ${index + 1} 项需要包含 path 和 content。`);
    const item = raw as Record<string, unknown>;
    if (typeof item.content !== 'string') fail(`Skill 文件第 ${index + 1} 项的 content 必须是 UTF-8 文本字符串（暂不支持二进制文件）。`);
    const filePath = validateSkillFilePath(item.path);
    if (seen.has(filePath)) fail(`Skill 文件夹内存在重复文件：${filePath}。`);
    seen.add(filePath);
    const content = item.content.replace(/\r\n?/g, '\n');
    if (content.length > SKILL_MAX_FILE_CHARS) fail(`Skill 文件 ${filePath} 超过单文件 ${SKILL_MAX_FILE_CHARS} 字符上限。`);
    total += content.length;
    if (total > SKILL_MAX_TOTAL_CHARS) fail(`Skill 文件夹超过 ${SKILL_MAX_TOTAL_CHARS} 字符上限。`);
    files.push({ path: filePath, content });
  }
  if (!seen.has(SKILL_MD_PATH)) fail('Skill 文件夹根目录必须包含 SKILL.md（大写）。');
  return sortFiles(files);
}

/** Build a valid SKILL.md from frontmatter + Markdown body. Used by seed and fixtures. */
export function formatSkillMarkdown(frontmatter: SkillFrontmatter, body: string): string {
  const cleaned: Record<string, unknown> = { name: frontmatter.name, description: frontmatter.description };
  if (frontmatter.license !== undefined) cleaned.license = frontmatter.license;
  if (frontmatter.compatibility !== undefined) cleaned.compatibility = frontmatter.compatibility;
  if (frontmatter.metadata !== undefined) cleaned.metadata = frontmatter.metadata;
  if (frontmatter['allowed-tools'] !== undefined) cleaned['allowed-tools'] = frontmatter['allowed-tools'];
  const yaml = stringifyYaml(cleaned, { lineWidth: 0 }).trimEnd();
  return `---\n${yaml}\n---\n\n${body.trim()}\n`;
}

/** Convenience for seed data and tests: SKILL.md plus optional extra text files. */
export function makeSkillFolder(
  slug: string,
  description: string,
  body: string,
  extras: SkillFile[] = [],
  optional: Partial<Pick<SkillFrontmatter, 'license' | 'compatibility' | 'metadata' | 'allowed-tools'>> = {},
): SkillFile[] {
  return normalizeSkillFiles([
    { path: SKILL_MD_PATH, content: formatSkillMarkdown({ name: slug, description, ...optional }, body) },
    ...extras,
  ]);
}

/**
 * Validate a Skill folder snapshot:
 * - required root SKILL.md and optional text files (paths/limits)
 * - YAML frontmatter; required name + description, optional standard fields
 * - name must equal the folder slug and follow the standard naming rules
 * - optional compatibility <= 500 chars, metadata string map, allowed-tools string
 * - Markdown body after frontmatter must be non-empty
 */
export function prepareSkillFolder(value: unknown, expectedSlug?: string): PreparedSkillFolder {
  if (!expectedSlug) fail('Skill 需要文件夹名（slug）。');
  const slug = validateSkillSlug(expectedSlug);
  const files = normalizeSkillFiles(value);
  const skillMd = files.find(file => file.path === SKILL_MD_PATH)!;
  const text = skillMd.content.replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  if (lines[0]?.trim() !== '---') fail('SKILL.md 必须以 YAML frontmatter（---）开头。');
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end < 0) fail('SKILL.md 的 YAML frontmatter 没有以 --- 正确闭合。');
  let parsed: unknown;
  try {
    parsed = parseYaml(lines.slice(1, end).join('\n'));
  } catch (error) {
    fail(`SKILL.md 的 YAML frontmatter 无效：${(error as Error).message}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) fail('SKILL.md frontmatter 必须是 YAML 映射。');
  const raw = parsed as Record<string, unknown>;
  const extraFields = Object.keys(raw).filter(key => !ALLOWED_FIELDS.has(key));
  if (extraFields.length) fail(`SKILL.md frontmatter 包含 Agent Skills 标准之外的字段：${extraFields.join('、')}。`);
  if (typeof raw.name !== 'string') fail('SKILL.md frontmatter 缺少必填字段 name（字符串）。');
  const name = raw.name.trim();
  if (!name) fail('SKILL.md frontmatter 的 name 不能为空。');
  if (name.length > SKILL_MAX_NAME) fail(`SKILL.md frontmatter 的 name 不能超过 ${SKILL_MAX_NAME} 个字符。`);
  if (name !== slug) fail(`SKILL.md frontmatter 的 name（${name}）必须与 Skill 文件夹名（${slug}）一致。`);
  validateSkillSlug(name);
  if (typeof raw.description !== 'string' || !raw.description.trim()) fail('SKILL.md frontmatter 缺少非空的 description 字符串。');
  const description = raw.description.trim();
  if (description.length > SKILL_MAX_DESCRIPTION) fail(`SKILL.md frontmatter 的 description 不能超过 ${SKILL_MAX_DESCRIPTION} 个字符。`);
  const frontmatter: SkillFrontmatter = { name, description };
  if (raw.license !== undefined) {
    if (typeof raw.license !== 'string' || !raw.license.trim()) fail('frontmatter 的 license 必须是字符串。');
    frontmatter.license = raw.license.trim();
  }
  if (raw.compatibility !== undefined) {
    if (typeof raw.compatibility !== 'string') fail('frontmatter 的 compatibility 必须是字符串。');
    if (raw.compatibility.length > SKILL_MAX_COMPATIBILITY) fail(`frontmatter 的 compatibility 不能超过 ${SKILL_MAX_COMPATIBILITY} 个字符。`);
    frontmatter.compatibility = raw.compatibility;
  }
  if (raw.metadata !== undefined) {
    if (!raw.metadata || typeof raw.metadata !== 'object' || Array.isArray(raw.metadata)) fail('frontmatter 的 metadata 必须是字符串键值映射。');
    const metadata: Record<string, string> = {};
    for (const [key, item] of Object.entries(raw.metadata as Record<string, unknown>)) {
      if (typeof item !== 'string') fail(`frontmatter 的 metadata.${key} 必须是字符串。`);
      metadata[key] = item;
    }
    frontmatter.metadata = metadata;
  }
  if (raw['allowed-tools'] !== undefined) {
    if (typeof raw['allowed-tools'] !== 'string') fail('frontmatter 的 allowed-tools 必须是空格分隔的字符串。');
    frontmatter['allowed-tools'] = raw['allowed-tools'];
  }
  const body = lines.slice(end + 1).join('\n').trim();
  if (!body) fail('SKILL.md 在 frontmatter 之后需要非空的 Markdown 正文（具体步骤、边界或检查方式）。');
  files[0] = { path: SKILL_MD_PATH, content: text };
  return { slug, description, frontmatter, files };
}

/**
 * Read `name` from SKILL.md only to derive the slug of a root-level upload
 * (a ZIP whose entries are SKILL.md + references/...). All full frontmatter
 * validation still runs in prepareSkillFolder.
 */
function uploadedRootSlug(files: SkillFile[]): string {
  const skillMd = files.find(file => file.path === SKILL_MD_PATH)!;
  const lines = skillMd.content.replace(/\r\n?/g, '\n').split('\n');
  if (lines[0]?.trim() !== '---') fail('SKILL.md 必须以 YAML frontmatter（---）开头。');
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end < 0) fail('SKILL.md 的 YAML frontmatter 没有以 --- 正确闭合。');
  let parsed: unknown;
  try {
    parsed = parseYaml(lines.slice(1, end).join('\n'));
  } catch (error) {
    fail(`SKILL.md 的 YAML frontmatter 无效：${(error as Error).message}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) fail('SKILL.md frontmatter 必须是 YAML 映射。');
  const raw = (parsed as Record<string, unknown>).name;
  if (typeof raw !== 'string') fail('SKILL.md frontmatter 缺少必填字段 name（字符串）。');
  const name = raw.trim();
  if (!name) fail('SKILL.md frontmatter 的 name 不能为空。');
  return validateSkillSlug(name);
}

/**
 * Validate an uploaded Skill folder. Accepts either files rooted at SKILL.md
 * (ZIP contents) or a single top-level folder root (folder uploads); derives
 * the slug and then applies the exact same Agent Skills validator as every
 * other write path. Client-side OS junk must be removed before this call.
 */
export function prepareUploadedSkillFolder(value: unknown): PreparedSkillFolder {
  if (!Array.isArray(value) || !value.length) fail('Skill 文件夹至少需要 SKILL.md。');
  const rawFiles: SkillFile[] = value.map((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(`Skill 文件第 ${index + 1} 项需要包含 path 和 content。`);
    const item = raw as Record<string, unknown>;
    if (typeof item.path !== 'string' || typeof item.content !== 'string') {
      fail(`Skill 文件第 ${index + 1} 项的 path 和 content 必须是字符串。`);
    }
    return { path: item.path, content: item.content };
  });
  const paths = rawFiles.map(file => file.path);
  let prefix = '';
  if (!paths.includes(SKILL_MD_PATH)) {
    const first = paths[0].split('/')[0];
    if (first && paths.every(filePath => filePath.startsWith(`${first}/`))) prefix = `${first}/`;
  }
  const files = prefix ? rawFiles.map(file => ({ ...file, path: file.path.slice(prefix.length) })) : rawFiles;
  if (!files.some(file => file.path === SKILL_MD_PATH)) fail('Skill 文件夹根目录必须包含 SKILL.md（大写）。');
  const expectedSlug = prefix ? prefix.slice(0, -1) : uploadedRootSlug(files);
  return prepareSkillFolder(files, expectedSlug);
}

/** Deterministic comparison/serialization key for folder snapshots. */
export function skillFilesKey(files: SkillFile[]): string {
  return JSON.stringify(sortFiles(files.map(file => ({ path: file.path, content: file.content.replace(/\r\n?/g, '\n') }))));
}

export function skillFilesEqual(a: SkillFile[], b: SkillFile[]): boolean {
  return skillFilesKey(a) === skillFilesKey(b);
}

export function skillMdOf(files: SkillFile[]): string {
  return files.find(file => file.path === SKILL_MD_PATH)?.content ?? '';
}

function codeFenceFor(content: string): string {
  const runs = content.match(/`+/g) ?? [];
  return '`'.repeat(Math.max(3, ...runs.map(run => run.length + 1)));
}

/**
 * Render a complete text folder for prompts. The Agent Skills standard uses
 * progressive disclosure on disk; Studio sessions don't mount the folder, so
 * bounded text files travel together with SKILL.md in the durable user message.
 */
export function renderSkillFolderForPrompt(slug: string, files: SkillFile[]): string {
  const sorted = sortFiles(files);
  const label = `Skill 文件夹 ${slug}/（Agent Skills 标准；以下给出全部文本文件）`;
  const blocks = sorted.map(file => {
    const fence = codeFenceFor(file.content);
    return `#### ${file.path}\n${fence}\n${file.content.replace(/\s+$/, '')}\n${fence}`;
  });
  return [label, ...blocks].join('\n\n');
}
