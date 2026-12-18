import { afterEach, describe, expect, it } from 'vitest';
import { access, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { builtinSkills } from '../src/host/seed';
import {
  DSH_PROJECT_SKILLS_DIR,
  mountBotSkills,
  projectRootIsSessionCwd,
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
