import { afterEach, describe, expect, it } from 'vitest';
import { access, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { builtinSkills } from '../src/host/seed';
import { builtinGenerationSkills } from '../src/host/generation-skills';
import {
  DSH_PROJECT_SKILLS_DIR,
  PROJECT_SKILLS_DIRS,
  mountBotSkills,
  projectRootIsSessionCwd,
  syncBotSkills,
  stableSkillFiles,
} from '../src/host/skill-mount';

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true })));
});

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'creator-studio-skill-mount-'));
  dirs.push(dir);
  return dir;
}

describe('DSH native project Skill mounting', () => {
  it('writes every stable file of every bound Skill under cwd/.dsh/skills and never writes a draft', async () => {
    const cwd = await tempDir();
    const skills = builtinSkills('2026-03-03T08:00:00.000Z').slice(0, 2);
    const marker = 'DRAFT ONLY MUST NOT APPEAR ON DISK';
    const withDraft = skills.map(skill => ({
      ...skill,
      draftFiles: [{ path: 'SKILL.md', content: `---\nname: ${skill.slug}\ndescription: x\n---\n\n${marker}\n` }],
    }));
    const mounted = await mountBotSkills(cwd, withDraft);
    expect(mounted).toEqual({
      directory: path.join(cwd, DSH_PROJECT_SKILLS_DIR),
      slugs: withDraft.map(skill => skill.slug),
    });
    for (const skill of withDraft) {
      const stable = stableSkillFiles(skill)!;
      for (const file of stable) {
        expect(await readFile(path.join(cwd, DSH_PROJECT_SKILLS_DIR, skill.slug, file.path), 'utf8')).toBe(file.content);
      }
    }
    const directories = await import('node:fs/promises').then(fs => fs.readdir(mounted!.directory));
    expect(directories.sort()).toEqual(withDraft.map(skill => skill.slug).sort());
    for (const slug of directories) {
      const skillMd = await readFile(path.join(mounted!.directory, slug, 'SKILL.md'), 'utf8');
      expect(skillMd).not.toContain(marker);
    }
  });

  it('mounts nothing and removes partial output when a bound Skill has no stable folder', async () => {
    const cwd = await tempDir();
    const [first, second] = builtinSkills('2026-03-03T08:00:00.000Z');
    await expect(mountBotSkills(cwd, [first, { ...second, stableVersion: 999 }])).resolves.toBeNull();
    await expect(access(path.join(cwd, DSH_PROJECT_SKILLS_DIR))).rejects.toThrow();
    await expect(mountBotSkills(cwd, [])).resolves.toBeNull();
    await expect(access(path.join(cwd, DSH_PROJECT_SKILLS_DIR))).rejects.toThrow();
  });

  it('cleans up and returns null for malformed or escaping Skill paths', async () => {
    const cwd = await tempDir();
    const skill = builtinSkills('2026-03-03T08:00:00.000Z')[0];
    const stable = skill.versions.find(version => version.version === skill.stableVersion)!;
    const unsafe = {
      ...skill,
      versions: skill.versions.map(version => version.version === stable.version
        ? { ...version, files: [...stable.files.slice(1), { path: '../escape.md', content: 'bad' }] }
        : version),
      stableVersion: stable.version,
    };
    await expect(mountBotSkills(cwd, [unsafe])).resolves.toBeNull();
    await expect(access(path.join(cwd, DSH_PROJECT_SKILLS_DIR))).rejects.toThrow();
    await expect(stat(path.join(path.dirname(cwd), 'escape.md'))).rejects.toThrow();
  });

  it('moves to the inline fallback when a .git ancestor makes the project root different from the cwd', async () => {
    const repo = await tempDir();
    await mkdir(path.join(repo, '.git'));
    const cwd = path.join(repo, 'sessions', 'session-one');
    await mkdir(cwd, { recursive: true });
    expect(projectRootIsSessionCwd(cwd)).toBe(false);
    await expect(mountBotSkills(cwd, builtinSkills('2026-03-03T08:00:00.000Z').slice(0, 1))).resolves.toBeNull();
    await expect(access(path.join(cwd, DSH_PROJECT_SKILLS_DIR))).rejects.toThrow();

    const ownGit = await tempDir();
    await mkdir(path.join(ownGit, '.git'));
    expect(projectRootIsSessionCwd(ownGit)).toBe(true);
    const cwdWithoutGit = await tempDir();
    expect(projectRootIsSessionCwd(cwdWithoutGit)).toBe(true);
  });

  it('returns null when the target skill directory cannot be created', async () => {
    const cwd = await tempDir();
    await mkdir(path.join(cwd, '.dsh'), { recursive: true });
    await writeFile(path.join(cwd, '.dsh', 'skills'), 'not a directory');
    await expect(mountBotSkills(cwd, builtinSkills('2026-03-03T08:00:00.000Z').slice(0, 1))).resolves.toBeNull();
  });
});

describe('persistent conversation Skill synchronisation', () => {
  it('mounts and synchronises Codex and Claude Code project Skill directories', async () => {
    const skill = builtinSkills('2026-03-03T08:00:00.000Z')[0];
    for (const runtime of ['codex', 'claude-code'] as const) {
      const cwd = await tempDir();
      const mounted = await mountBotSkills(cwd, [skill], runtime);
      expect(mounted).toEqual({ directory: path.join(cwd, PROJECT_SKILLS_DIRS[runtime]), slugs: [skill.slug] });
      expect(await readFile(path.join(cwd, PROJECT_SKILLS_DIRS[runtime], skill.slug, 'SKILL.md'), 'utf8')).toBe(stableSkillFiles(skill)![0].content);
      const synced = await syncBotSkills(cwd, [skill], runtime);
      expect(synced).toEqual({ directory: path.join(cwd, PROJECT_SKILLS_DIRS[runtime]), slugs: [skill.slug] });
      expect(await syncBotSkills(cwd, [], runtime)).toEqual({ directory: path.join(cwd, PROJECT_SKILLS_DIRS[runtime]), slugs: [] });
      await expect(access(path.join(cwd, PROJECT_SKILLS_DIRS[runtime], skill.slug))).rejects.toThrow();
    }
  });

  it('writes once, no-ops for an unchanged binding, and removes or replaces Skills when the binding changes', async () => {
    const cwd = await tempDir();
    const skills = [
      ...builtinSkills('2026-03-03T08:00:00.000Z'),
      ...builtinGenerationSkills('2026-03-03T08:00:00.000Z'),
    ];
    const [first, second, third] = skills;
    const initial = await syncBotSkills(cwd, [first, second]);
    expect(initial).toEqual({ directory: path.join(cwd, DSH_PROJECT_SKILLS_DIR), slugs: [first.slug, second.slug].sort() });
    expect(await readFile(path.join(cwd, DSH_PROJECT_SKILLS_DIR, first.slug, 'SKILL.md'), 'utf8')).toBe(stableSkillFiles(first)![0].content);
    const manifestPath = path.join(cwd, '.creator-studio', 'skills.json');
    const manifest = await readFile(manifestPath, 'utf8');
    expect(JSON.parse(manifest)).toMatchObject({ version: 1, slugs: [first.slug, second.slug].sort() });
    expect(await readFile(path.join(cwd, DSH_PROJECT_SKILLS_DIR, second.slug, 'SKILL.md'), 'utf8')).toBe(stableSkillFiles(second)![0].content);

    const again = await syncBotSkills(cwd, [second, first]);
    expect(again?.slugs).toEqual([first.slug, second.slug].sort());
    expect(await readFile(manifestPath, 'utf8')).toBe(manifest);

    const replaced = await syncBotSkills(cwd, [third]);
    expect(replaced?.slugs).toEqual([third.slug]);
    await expect(access(path.join(cwd, DSH_PROJECT_SKILLS_DIR, first.slug))).rejects.toThrow();
    await expect(access(path.join(cwd, DSH_PROJECT_SKILLS_DIR, second.slug))).rejects.toThrow();
    expect(await readFile(path.join(cwd, DSH_PROJECT_SKILLS_DIR, third.slug, 'SKILL.md'), 'utf8')).toBe(stableSkillFiles(third)![0].content);
    expect(JSON.parse(await readFile(manifestPath, 'utf8')).slugs).toEqual([third.slug]);

    const cleared = await syncBotSkills(cwd, []);
    expect(cleared).toEqual({ directory: path.join(cwd, DSH_PROJECT_SKILLS_DIR), slugs: [] });
    await expect(access(path.join(cwd, DSH_PROJECT_SKILLS_DIR, third.slug))).rejects.toThrow();
    expect(JSON.parse(await readFile(manifestPath, 'utf8')).slugs).toEqual([]);
  });

  it('ignores a corrupt or stale manifest and rewrites it after mounting', async () => {
    const cwd = await tempDir();
    const [skill] = builtinSkills('2026-03-03T08:00:00.000Z');
    const manifestDir = path.join(cwd, '.creator-studio');
    await mkdir(manifestDir, { recursive: true });
    const manifestPath = path.join(manifestDir, 'skills.json');
    for (const raw of ['{broken', '{"version":2,"signature":"x","slugs":[]}', '{"version":1,"signature":42,"slugs":[]}', '{"version":1,"signature":"x","slugs":"bad"}']) {
      await writeFile(manifestPath, raw, 'utf8');
      const result = await syncBotSkills(cwd, [skill]);
      expect(result?.slugs).toEqual([skill.slug]);
      expect(JSON.parse(await readFile(manifestPath, 'utf8'))).toMatchObject({ version: 1, slugs: [skill.slug] });
    }
  });

  it('returns null for nested .git projects, missing stable folders, escaping paths and unwritable manifests', async () => {
    const repo = await tempDir();
    await mkdir(path.join(repo, '.git'));
    const nested = path.join(repo, 'sessions', 'one');
    await mkdir(nested, { recursive: true });
    expect(await syncBotSkills(nested, builtinSkills('2026-03-03T08:00:00.000Z'))).toBeNull();

    const cwd = await tempDir();
    const [first, second] = builtinSkills('2026-03-03T08:00:00.000Z');
    expect(await syncBotSkills(cwd, [{ ...first, stableVersion: 999 }])).toBeNull();
    const stable = first.versions.find(version => version.version === first.stableVersion)!;
    const unsafe = {
      ...first,
      versions: first.versions.map(version => version.version === stable.version
        ? { ...version, files: [...stable.files.slice(1), { path: '../escape.md', content: 'bad' }] }
        : version),
    };
    expect(await syncBotSkills(cwd, [unsafe])).toBeNull();
    await expect(access(path.join(path.dirname(cwd), 'escape.md'))).rejects.toThrow();

    const blocked = await tempDir();
    await writeFile(path.join(blocked, '.creator-studio'), 'not a directory', 'utf8');
    expect(await syncBotSkills(blocked, [second])).toBeNull();
    await expect(access(path.join(blocked, DSH_PROJECT_SKILLS_DIR, second.slug, 'SKILL.md'))).rejects.toThrow();
  });
});
