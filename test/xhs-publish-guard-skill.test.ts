import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { builtinSkills } from '../src/host/seed';
import { prepareSkillFolder } from '../src/host/skill-folder';
import { StudioEngine } from '../src/host/studio';
import { XHS_DEEP_READ_ID } from '../src/host/xhs-deep-read';
import {
  XHS_PUBLISH_GUARD_DESCRIPTION,
  XHS_PUBLISH_GUARD_ID,
  XHS_PUBLISH_GUARD_NAME,
  XHS_PUBLISH_GUARD_SLUG,
  builtinXhsPublishGuardSkill,
} from '../src/host/xhs-publish-guard';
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

const now = '2026-12-26T12:00:00.000Z';

// SHA-256 of the user's original v0.18.0 custom Skill files, in backup order.
const EXPECTED_FILES: Record<string, string> = {
  'SKILL.md': '5d93d5af784ec4099cf31dbf21f799db3873d5f82ea3b737e3f1e22000de13e3',
  'references/banned-entities.md': 'b6ef69d95909156127ba28f21f3dfd4d86e0b6490a3828848f61c94fc1562ce9',
  'references/review-checklist.md': '75cafc55a6d18cfe0d5d312a17924daf7009b2cebbc25a4185f3ac9e5718c6d1',
  'references/rewrite-examples.md': '8b1c1e3edc70e914357a851bd9a1852342ed310ce2f6253c38b1188a9511d19b',
};

describe('built-in Xiaohongshu publish-compliance Skill', () => {
  it('ships the original custom Skill metadata and four files byte-for-byte', () => {
    const skill = builtinXhsPublishGuardSkill(now);
    expect(skill).toMatchObject({
      id: XHS_PUBLISH_GUARD_ID,
      slug: XHS_PUBLISH_GUARD_SLUG,
      name: XHS_PUBLISH_GUARD_NAME,
      description: XHS_PUBLISH_GUARD_DESCRIPTION,
      category: '审稿',
      icon: 'skill',
      color: '#0EA5A4',
      stableVersion: 1,
      stableHistory: [1],
      updatedAt: now,
    });
    expect(skill.id).toBe('skill_3a0a08e6cb26');
    expect(skill.slug).toBe('xhs-publish-guard');
    expect(skill.name).toBe('小红书发布合规与限流应对');
    expect(skill.draftFiles.map(file => file.path)).toEqual(Object.keys(EXPECTED_FILES));
    for (const file of skill.draftFiles) {
      expect(createHash('sha256').update(file.content).digest('hex')).toBe(EXPECTED_FILES[file.path]);
    }
    expect(skill.draftFiles.reduce((sum, file) => sum + file.content.length, 0)).toBe(7896);
    expect(skill.versions).toHaveLength(1);
    expect(skill.versions[0]).toMatchObject({ version: 1, note: '内置审稿 Skill', createdAt: now });
    expect(skill.versions[0].files).toEqual(skill.draftFiles);

    const prepared = prepareSkillFolder(skill.draftFiles, skill.slug);
    expect(prepared.frontmatter.name).toBe(skill.slug);
    expect(prepared.frontmatter.description).toBe(skill.description);
  });

  it('is part of the fresh built-in seed, unbound from domain Bots and bound to the built-in Agent Harness Bot', async () => {
    expect(builtinSkills(now).find(skill => skill.id === XHS_PUBLISH_GUARD_ID)?.name).toBe('小红书发布合规与限流应对');
    const f = await fixture();
    const snapshot = await f.engine.snapshot();
    expect(snapshot.skills).toHaveLength(8);
    expect(snapshot.skills.find(skill => skill.id === XHS_PUBLISH_GUARD_ID)).toMatchObject({
      slug: XHS_PUBLISH_GUARD_SLUG,
      name: XHS_PUBLISH_GUARD_NAME,
      category: '审稿',
      stableVersion: 1,
      stableHistory: [1],
    });
    expect(snapshot.roles.slice(0, 4).every(role => role.skillIds.length === 1 && role.skillIds[0] === 'skill-review-gate')).toBe(true);
    expect(snapshot.roles.slice(0, 4).every(role => !role.skillIds.includes(XHS_PUBLISH_GUARD_ID))).toBe(true);
    expect(snapshot.roles.find(role => role.name === 'Agent Harness研究员')?.skillIds).toEqual([
      XHS_PUBLISH_GUARD_ID, XHS_DEEP_READ_ID, 'skill-image-generation',
    ]);
  });

  it('adds the built-in Skill to existing v4 data once without overwriting user edits', async () => {
    const f = await fixture();
    const raw = readStudioDb(f.dir);
    raw.skills = raw.skills.filter(skill => skill.id !== XHS_PUBLISH_GUARD_ID);
    raw.skills[0].name = '我改过的 B 站策划';
    writeStudioDb(f.dir, raw);
    expect(raw.skills).toHaveLength(7);

    const reloaded = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(now) });
    try {
      const snapshot = await reloaded.snapshot();
      expect(snapshot.skills).toHaveLength(8);
      expect(snapshot.skills.find(skill => skill.id === XHS_PUBLISH_GUARD_ID)?.draftFiles).toEqual(
        builtinXhsPublishGuardSkill(now).draftFiles,
      );
      expect(snapshot.skills[0].name).toBe('我改过的 B 站策划');
      expect(snapshot.roles).toHaveLength(5);
      expect(snapshot.conversations).toEqual([]);
      expect(readStudioDb(f.dir).skills.filter(skill => skill.id === XHS_PUBLISH_GUARD_ID)).toHaveLength(1);
    } finally {
      reloaded.close();
    }

    const again = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(now) });
    try {
      expect((await again.snapshot()).skills.filter(skill => skill.id === XHS_PUBLISH_GUARD_ID)).toHaveLength(1);
    } finally {
      again.close();
    }
  });

  it('preserves a user-owned Skill that already occupies the same slug', async () => {
    const f = await fixture();
    const raw = readStudioDb(f.dir);
    const custom = raw.skills.find(skill => skill.id === XHS_PUBLISH_GUARD_ID)!;
    custom.id = 'skill_user_xhs_guard';
    custom.name = '我的自定义限流手册';
    writeStudioDb(f.dir, raw);

    const reloaded = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(now) });
    try {
      const snapshot = await reloaded.snapshot();
      expect(snapshot.skills).toHaveLength(8);
      expect(snapshot.skills.filter(skill => skill.slug === XHS_PUBLISH_GUARD_SLUG)).toHaveLength(1);
      expect(snapshot.skills.find(skill => skill.slug === XHS_PUBLISH_GUARD_SLUG)).toMatchObject({
        id: 'skill_user_xhs_guard',
        name: '我的自定义限流手册',
      });
      expect(snapshot.skills.some(skill => skill.id === XHS_PUBLISH_GUARD_ID)).toBe(false);
    } finally {
      reloaded.close();
    }
  });

  it('preserves a same-id built-in that the user has customized', async () => {
    const f = await fixture();
    const raw = readStudioDb(f.dir);
    raw.skills.find(skill => skill.id === XHS_PUBLISH_GUARD_ID)!.name = '我的合规审稿';
    writeStudioDb(f.dir, raw);

    const reloaded = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(now) });
    try {
      const snapshot = await reloaded.snapshot();
      expect(snapshot.skills).toHaveLength(8);
      expect(snapshot.skills.find(skill => skill.id === XHS_PUBLISH_GUARD_ID)?.name).toBe('我的合规审稿');
    } finally {
      reloaded.close();
    }
  });
});
