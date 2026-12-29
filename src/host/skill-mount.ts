import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ExecutionRuntimeId, Skill, SkillFile } from '../shared/types';
import { validateSkillFilePath, validateSkillSlug } from './skill-folder';

/**
 * Native DSH project skills. DSH's filesystem provider scans
 * `<projectRoot>/.dsh/skills/<slug>/SKILL.md` before user-level skills; our
 * session cwd is a fresh directory, so writing the Bot's stable folder there
 * makes it visible to `dsh-tool-skill` without touching global DSH skills.
 */
export const DSH_PROJECT_SKILLS_DIR = path.join('.dsh', 'skills');
export const PROJECT_SKILLS_DIRS: Readonly<Record<ExecutionRuntimeId, string>> = {
  dsh: DSH_PROJECT_SKILLS_DIR,
  codex: path.join('.codex', 'skills'),
  'claude-code': path.join('.claude', 'skills'),
};
const SKILLS_MANIFEST = path.join('.creator-studio', 'skills.json');

function projectSkillsDir(runtime: ExecutionRuntimeId = 'dsh'): string {
  return PROJECT_SKILLS_DIRS[runtime] ?? DSH_PROJECT_SKILLS_DIR;
}

/** The immutable stable folder of a Skill, or null when its stable pointer has no usable content. */
export function stableSkillFiles(skill: Skill): SkillFile[] | null {
  const stable = skill.versions.find(version => version.version === skill.stableVersion);
  return stable?.files.length ? stable.files : null;
}

/**
 * DSH's local provider treats the nearest ancestor containing `.git` as the
 * project root, or the cwd itself when there is none. We only mount when that
 * root is the session cwd; otherwise `<cwd>/.dsh/skills` would not be scanned.
 */
export function projectRootIsSessionCwd(cwd: string): boolean {
  let current = path.resolve(cwd);
  for (;;) {
    if (existsSync(path.join(current, '.git'))) return current === path.resolve(cwd);
    const parent = path.dirname(current);
    if (parent === current) return true;
    current = parent;
  }
}

export interface MountedBotSkills {
  /** `<cwd>/.dsh/skills`, for diagnostics and tests. */
  directory: string;
  /** Stable Skill slugs written this launch. */
  slugs: string[];
}

/**
 * Write every bound Skill's stable folder into the fresh session cwd. Returns
 * null (leaving the caller on its inline-prompt fallback) when the project
 * root would not be the cwd, a stable folder is missing, or any write fails.
 * Partial mounts are removed so no half a Skill can appear in the catalog.
 */
export async function mountBotSkills(
  cwd: string,
  skills: Skill[],
  runtime: ExecutionRuntimeId = 'dsh',
): Promise<MountedBotSkills | null> {
  if (!skills.length || !projectRootIsSessionCwd(cwd)) return null;
  const directory = path.join(cwd, projectSkillsDir(runtime));
  try {
    for (const skill of skills) {
      const slug = validateSkillSlug(skill.slug);
      const files = stableSkillFiles(skill);
      if (!files) throw new Error(`Skill ${slug} has no stable folder`);
      const skillDir = path.join(directory, slug);
      for (const file of files) {
        const relative = validateSkillFilePath(file.path);
        const target = path.resolve(skillDir, relative);
        if (!target.startsWith(`${path.resolve(skillDir)}${path.sep}`)) {
          throw new Error(`Skill ${slug} has a path outside its folder`);
        }
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, file.content, 'utf8');
      }
    }
    return { directory, slugs: skills.map(skill => skill.slug) };
  } catch {
    try {
      await rm(directory, { recursive: true, force: true });
    } catch {
      // The caller falls back to inline Skills even if cleanup is unavailable.
    }
    return null;
  }
}

interface SkillMountManifest {
  version: 1;
  signature: string;
  slugs: string[];
}

function skillsSignature(skills: Skill[], runtime: ExecutionRuntimeId = 'dsh'): string {
  const hash = createHash('sha256');
  if (runtime !== 'dsh') { hash.update(`runtime:${runtime}`); hash.update('\0'); }
  for (const skill of [...skills].sort((left, right) => left.slug.localeCompare(right.slug))) {
    hash.update(skill.slug);
    hash.update('\0');
    for (const file of [...(stableSkillFiles(skill) ?? [])].sort((left, right) => left.path.localeCompare(right.path))) {
      hash.update(file.path);
      hash.update('\0');
      hash.update(file.content);
      hash.update('\0');
    }
  }
  return hash.digest('hex');
}

async function readManifest(cwd: string): Promise<SkillMountManifest | null> {
  try {
    const raw = JSON.parse(await readFile(path.join(cwd, SKILLS_MANIFEST), 'utf8'));
    if (raw?.version !== 1 || typeof raw.signature !== 'string' || !Array.isArray(raw.slugs)) return null;
    return raw as SkillMountManifest;
  } catch {
    return null;
  }
}

/**
 * Reconcile the project Skills for a persistent Bot conversation. Unlike the
 * fresh-session mount, this removes Skills that are no longer bound and
 * refreshes stable content when the binding changes. An unchanged signature
 * is a no-op, so DSH does not see pointless directory churn on every turn.
 */
export async function syncBotSkills(
  cwd: string,
  skills: Skill[],
  runtime: ExecutionRuntimeId = 'dsh',
): Promise<MountedBotSkills | null> {
  if (!projectRootIsSessionCwd(cwd)) return null;
  const directory = path.join(cwd, projectSkillsDir(runtime));
  try {
    const signature = skillsSignature(skills, runtime);
    const previous = await readManifest(cwd);
    const slugs = skills.map(skill => skill.slug).sort();
    if (previous?.signature === signature && previous.slugs.length === slugs.length
      && previous.slugs.every((slug, index) => slug === slugs[index])) {
      return { directory, slugs };
    }
    for (const slug of new Set([...(previous?.slugs ?? []), ...slugs])) {
      const safe = validateSkillSlug(slug);
      await rm(path.join(directory, safe), { recursive: true, force: true });
    }
    if (skills.length) {
      const mounted = await mountBotSkills(cwd, skills, runtime);
      if (!mounted) return null;
    }
    const manifestPath = path.join(cwd, SKILLS_MANIFEST);
    await mkdir(path.dirname(manifestPath), { recursive: true });
    await writeFile(
      manifestPath,
      JSON.stringify({ version: 1, signature, slugs: [...slugs].sort() } satisfies SkillMountManifest),
      'utf8',
    );
    return { directory, slugs };
  } catch {
    try {
      await rm(directory, { recursive: true, force: true });
    } catch {
      // Keep the inline fallback even if cleanup is unavailable.
    }
    return null;
  }
}
