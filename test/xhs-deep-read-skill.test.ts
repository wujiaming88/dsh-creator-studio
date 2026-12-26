import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { AGENT_HARNESS_ROLE_ID, AGENT_HARNESS_ROLE_NAME, builtinRoles, builtinSkills } from '../src/host/seed';
import { prepareSkillFolder } from '../src/host/skill-folder';
import { StudioEngine } from '../src/host/studio';
import {
  XHS_DEEP_READ_DESCRIPTION,
  XHS_DEEP_READ_ID,
  XHS_DEEP_READ_NAME,
  XHS_DEEP_READ_SLUG,
  builtinXhsDeepReadSkill,
} from '../src/host/xhs-deep-read';
import { XHS_PUBLISH_GUARD_ID } from '../src/host/xhs-publish-guard';
import { makeStudioFixture, type StudioFixture } from './support';
import { readStudioDb, writeStudioDb } from './sqlite-helpers';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

const now = '2026-12-26T15:00:00.000Z';

// SHA-256 of the xhs-deep-read files in the delivered custom Skill folder.
const EXPECTED_FILES: Record<string, string> = {
  'SKILL.md': 'e1d479e7b51be5264a5819a1c38faf09560383e2aab9dfc9b8e26f8cca1dc551',
  'references/deep-reading-workbench.md': '11e240e3ebb3328ca80969aaa59e3c10a242280a5eee99b3a1b021e388a7acd7',
  'references/image-and-copy-spec.md': '268711f44d1149b52d21f4e32444cde4b858edb8e3b913f61979534203cbe701',
  'scripts/check_package.py': '799fc6f648e729a8f58acc6c827514a2bcc7229dc6631fe52eaf40669c4ef998',
};

describe('built-in xhs-deep-read Skill and Agent Harness Bot', () => {
  it('ships the delivered xhs-deep-read metadata and four files byte-for-byte', () => {
    const skill = builtinXhsDeepReadSkill(now);
    expect(skill).toMatchObject({
      id: XHS_DEEP_READ_ID,
      slug: XHS_DEEP_READ_SLUG,
      name: XHS_DEEP_READ_NAME,
      description: XHS_DEEP_READ_DESCRIPTION,
      category: '写作',
      icon: 'skill',
      color: '#F25F7A',
      stableVersion: 1,
      stableHistory: [1],
      updatedAt: now,
    });
    expect(skill.id).toBe('skill_2cd28bd76430');
    expect(skill.slug).toBe('xhs-deep-read');
    expect(skill.name).toBe('链接深读 · 小红书图文');
    expect(skill.draftFiles.map(file => file.path)).toEqual(Object.keys(EXPECTED_FILES));
    for (const file of skill.draftFiles) {
      expect(createHash('sha256').update(file.content).digest('hex')).toBe(EXPECTED_FILES[file.path]);
    }
    expect(skill.draftFiles.reduce((sum, file) => sum + file.content.length, 0)).toBe(26077);
    expect(skill.versions).toHaveLength(1);
    expect(skill.versions[0]).toMatchObject({ version: 1, note: '内置写作 Skill', createdAt: now });
    expect(skill.versions[0].files).toEqual(skill.draftFiles);

    const prepared = prepareSkillFolder(skill.draftFiles, skill.slug);
    expect(prepared.frontmatter.name).toBe(skill.slug);
    expect(prepared.frontmatter.description).toBe(skill.description);
  });

  it('seeds the built-in Agent Harness researcher Bot and binds deep-read, compliance and image generation', async () => {
    expect(builtinSkills(now).find(skill => skill.id === XHS_DEEP_READ_ID)?.name).toBe(XHS_DEEP_READ_NAME);
    const roles = builtinRoles(now);
    expect(roles).toHaveLength(5);
    const harness = roles.find(role => role.id === AGENT_HARNESS_ROLE_ID)!;
    expect(harness).toMatchObject({
      name: AGENT_HARNESS_ROLE_NAME,
      skillIds: [XHS_PUBLISH_GUARD_ID, XHS_DEEP_READ_ID, 'skill-image-generation'],
      execution: { environmentId: 'dsh', agentId: 'standard' },
      model: {
        provider: 'ark', model: 'deepseek-v4-1-flash-261214',
        label: 'deepseek-v4-1-flash-261214', reasoningEffort: 'max', reasoningLabel: 'Max',
      },
    });
    expect(roles.slice(0, 4).every(role => role.skillIds.length === 1 && role.skillIds[0] === 'skill-review-gate')).toBe(true);

    const f = await fixture();
    const snapshot = await f.engine.snapshot();
    expect(snapshot.roles).toHaveLength(5);
    expect(snapshot.skills).toHaveLength(8);
    expect(snapshot.skills.find(skill => skill.id === XHS_DEEP_READ_ID)?.slug).toBe(XHS_DEEP_READ_SLUG);
    expect(snapshot.roles.find(role => role.id === AGENT_HARNESS_ROLE_ID)?.name).toBe(AGENT_HARNESS_ROLE_NAME);
  });

  it('adds the built-in deep-read Skill and Agent Harness Bot to existing v5 data once without overwriting user edits', async () => {
    const f = await fixture();
    const raw = readStudioDb(f.dir);
    raw.skills = raw.skills.filter((skill: any) => skill.id !== XHS_DEEP_READ_ID);
    raw.roles = raw.roles.filter((role: any) => role.id !== AGENT_HARNESS_ROLE_ID);
    raw.skills[0].name = '我改过的 B 站策划';
    raw.roles[0].name = '我改过的大模型研究';
    writeStudioDb(f.dir, raw);
    expect(raw.skills).toHaveLength(7);
    expect(raw.roles).toHaveLength(4);

    const reloaded = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(now) });
    try {
      const snapshot = await reloaded.snapshot();
      expect(snapshot.skills).toHaveLength(8);
      expect(snapshot.roles).toHaveLength(5);
      expect(snapshot.skills.find(skill => skill.id === XHS_DEEP_READ_ID)?.draftFiles).toEqual(
        builtinXhsDeepReadSkill(now).draftFiles,
      );
      expect(snapshot.skills[0].name).toBe('我改过的 B 站策划');
      expect(snapshot.roles[0].name).toBe('我改过的大模型研究');
      expect(snapshot.roles.find(role => role.id === AGENT_HARNESS_ROLE_ID)).toMatchObject({
        name: AGENT_HARNESS_ROLE_NAME,
        skillIds: [XHS_PUBLISH_GUARD_ID, XHS_DEEP_READ_ID, 'skill-image-generation'],
      });
      expect(snapshot.conversations).toEqual([]);
      const saved = readStudioDb(f.dir);
      expect(saved.skills.filter((skill: any) => skill.id === XHS_DEEP_READ_ID)).toHaveLength(1);
      expect(saved.roles.filter((role: any) => role.id === AGENT_HARNESS_ROLE_ID)).toHaveLength(1);
    } finally {
      reloaded.close();
    }

    const again = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(now) });
    try {
      const snapshot = await again.snapshot();
      expect(snapshot.skills.filter(skill => skill.id === XHS_DEEP_READ_ID)).toHaveLength(1);
      expect(snapshot.roles.filter(role => role.id === AGENT_HARNESS_ROLE_ID)).toHaveLength(1);
      expect(snapshot.skills).toHaveLength(8);
      expect(snapshot.roles).toHaveLength(5);
    } finally {
      again.close();
    }
  });

  it('preserves user-customized xhs-deep-read and Agent Harness content on reload and while ensuring missing builtins', async () => {
    const f = await fixture();
    const raw = readStudioDb(f.dir);
    raw.skills.find((skill: any) => skill.id === XHS_DEEP_READ_ID)!.name = '我的链接深读';
    raw.roles.find((role: any) => role.id === AGENT_HARNESS_ROLE_ID)!.name = '我的 Harness 专家';
    // Remove a different builtin so this load still exercises the ensure path.
    raw.skills = raw.skills.filter((skill: any) => skill.id !== XHS_PUBLISH_GUARD_ID);
    writeStudioDb(f.dir, raw);

    const reloaded = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(now) });
    try {
      const snapshot = await reloaded.snapshot();
      expect(snapshot.skills).toHaveLength(8);
      expect(snapshot.roles).toHaveLength(5);
      expect(snapshot.skills.find(skill => skill.id === XHS_DEEP_READ_ID)?.name).toBe('我的链接深读');
      expect(snapshot.roles.find(role => role.id === AGENT_HARNESS_ROLE_ID)?.name).toBe('我的 Harness 专家');
      expect(snapshot.skills.some(skill => skill.id === XHS_PUBLISH_GUARD_ID)).toBe(true);
    } finally {
      reloaded.close();
    }
  });
});
