import { afterEach, describe, expect, it } from 'vitest';
import { StudioEngine } from '../src/host/studio';
import {
  createSeedData,
  RETIRED_BUILTIN_SKILL_IDS,
  RETIRED_BUILTIN_SKILL_SLUGS,
} from '../src/host/seed';
import { makeSkillFolder } from '../src/host/skill-folder';
import type { Skill } from '../src/shared/types';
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

const MIGRATION_NOW = '2026-04-01T00:00:00.000Z';

function legacySkill(base: Skill, id: string, slug: string, name: string, category: string): Skill {
  const description = `${name}；用于旧库删除回归测试。`;
  const files = makeSkillFolder(slug, description, `# ${name}\n\n- 旧版正文。`);
  return {
    ...structuredClone(base),
    id,
    slug,
    name,
    description,
    category,
    draftFiles: files,
    stableVersion: 1,
    stableHistory: [1],
    versions: [{ version: 1, files, note: '初始版本', createdAt: '2026-01-01T00:00:00.000Z' }],
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

const isRetired = (skill: Skill): boolean =>
  RETIRED_BUILTIN_SKILL_IDS.includes(skill.id) || RETIRED_BUILTIN_SKILL_SLUGS.includes(skill.slug);

describe('v0.24.0 retirement of the two old built-in Skills', () => {
  it('seeds five Bots and six Skills without the retired IDs, slugs, or default bindings', () => {
    const data = createSeedData(MIGRATION_NOW);
    expect(data.roles).toHaveLength(5);
    expect(data.skills).toHaveLength(6);
    expect(data.roles.slice(0, 4).every(role => role.skillIds.length === 0)).toBe(true);
    expect(data.roles[4].skillIds).toEqual(['skill_3a0a08e6cb26', 'skill_2cd28bd76430', 'skill-image-generation']);
    expect(data.skills.some(isRetired)).toBe(false);
    expect(data.roles.some(role => role.skillIds.some(id => RETIRED_BUILTIN_SKILL_IDS.includes(id)))).toBe(false);
  });

  it('removes persisted retired Skills by id or slug and detaches every Bot binding without touching other data', async () => {
    const f = await fixture();
    const raw = readStudioDb(f.dir);
    const base = raw.skills[0];
    raw.skills.push(
      legacySkill(base, 'skill-review-gate', 'review-redlines', '审稿红线', '审稿'),
      legacySkill(base, 'skill-bilibili-plan', 'my-bilibili-copy', '我改过 slug 的 B 站策划', '格式'),
      legacySkill(base, 'user-bili-clone', 'bilibili-video-plan', '我上传的 B 站策划', '格式'),
      legacySkill(base, 'user-custom', 'user-notes', '保留的自建 Skill', '写作'),
    );
    const beforeRevision = raw.roles.map(role => role.revision);
    const beforeUpdatedAt = raw.roles.map(role => role.updatedAt);
    raw.roles[0].skillIds = ['skill-review-gate', 'skill_3a0a08e6cb26', 'skill-bilibili-plan', 'user-custom'];
    raw.roles[1].skillIds = ['user-bili-clone'];
    raw.roles[2].skillIds = ['skill_2cd28bd76430'];
    raw.roles[3].skillIds = ['skill-review-gate'];
    f.engine.close();
    writeStudioDb(f.dir, raw);

    const migrated = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(MIGRATION_NOW) });
    let expectedRevisions = beforeRevision;
    try {
      const snapshot = await migrated.snapshot();
      expect(snapshot.skills).toHaveLength(7);
      expect(snapshot.skills.some(isRetired)).toBe(false);
      expect(snapshot.skills.find(skill => skill.id === 'user-custom')).toMatchObject({ slug: 'user-notes', name: '保留的自建 Skill' });
      expect(snapshot.roles[0].skillIds).toEqual(['skill_3a0a08e6cb26', 'user-custom']);
      expect(snapshot.roles[1].skillIds).toEqual([]);
      expect(snapshot.roles[2].skillIds).toEqual(['skill_2cd28bd76430']);
      expect(snapshot.roles[3].skillIds).toEqual([]);
      expect(snapshot.roles[4].skillIds).toEqual(raw.roles[4].skillIds);
      expectedRevisions = [
        beforeRevision[0] + 1, beforeRevision[1] + 1, beforeRevision[2],
        beforeRevision[3] + 1, beforeRevision[4],
      ];
      expect(snapshot.roles.map(role => role.revision)).toEqual(expectedRevisions);
      for (const index of [0, 1, 3]) expect(snapshot.roles[index].updatedAt).toBe(MIGRATION_NOW);
      for (const index of [2, 4]) expect(snapshot.roles[index].updatedAt).toBe(beforeUpdatedAt[index]);

      const stored = readStudioDb(f.dir);
      expect(stored.skills).toHaveLength(7);
      expect(stored.skills.some(isRetired)).toBe(false);
      expect(stored.roles.map(role => role.skillIds)).toEqual(snapshot.roles.map(role => role.skillIds));
      expect(stored.roles.map(role => role.revision)).toEqual(expectedRevisions);
    } finally {
      migrated.close();
    }

    const again = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(MIGRATION_NOW) });
    try {
      const snapshot = await again.snapshot();
      expect(snapshot.skills.some(isRetired)).toBe(false);
      expect(snapshot.roles.map(role => role.revision)).toEqual(expectedRevisions);
      expect(snapshot.roles[0].skillIds).toEqual(['skill_3a0a08e6cb26', 'user-custom']);
    } finally {
      again.close();
    }

    const dangling = readStudioDb(f.dir);
    dangling.roles[2].skillIds = ['skill_2cd28bd76430', 'skill-review-gate'];
    writeStudioDb(f.dir, dangling);
    const cleanup = new StudioEngine({ rootDir: f.dir, now: () => Date.parse(MIGRATION_NOW) });
    try {
      const snapshot = await cleanup.snapshot();
      expect(snapshot.skills.some(isRetired)).toBe(false);
      expect(snapshot.roles[2].skillIds).toEqual(['skill_2cd28bd76430']);
      expect(snapshot.roles[2].revision).toBe(expectedRevisions[2] + 1);
      expect(snapshot.roles[2].updatedAt).toBe(MIGRATION_NOW);
    } finally {
      cleanup.close();
    }
  });
});
