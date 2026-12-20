import { afterEach, describe, expect, it } from 'vitest';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { builtinGenerationSkills, GENERATION_SKILL_IDS, GENERATION_SKILL_REFS } from '../src/host/generation-skills';
import { createSeedData } from '../src/host/seed';
import { prepareSkillFolder, skillMdOf } from '../src/host/skill-folder';
import { StudioEngine } from '../src/host/studio';
import { makeStudioFixture, type StudioFixture } from './support';

const fixtures: StudioFixture[] = [];
afterEach(async () => {
  await Promise.all(fixtures.splice(0).map(item => item.cleanup()));
});

async function fixture(): Promise<StudioFixture> {
  const item = await makeStudioFixture();
  fixtures.push(item);
  return item;
}

const now = '2026-12-18T00:00:00.000Z';

describe('built-in generation Skills', () => {
  it('defines four valid Agent Skills folders for image, video, audio and 3D generation', () => {
    const skills = builtinGenerationSkills(now);
    expect(skills.map(skill => skill.slug)).toEqual(['image-generation', 'video-generation', 'audio-generation', '3d-generation']);
    expect(GENERATION_SKILL_REFS).toEqual([
      { slug: 'image-generation', name: '图像生成' },
      { slug: 'video-generation', name: '视频生成' },
      { slug: 'audio-generation', name: '音频生成' },
      { slug: '3d-generation', name: '3D 生成' },
    ]);
    expect(skills.map(skill => skill.id)).toEqual(GENERATION_SKILL_IDS);
    const expectedTool = {
      'image-generation': 'creator_studio_image_generate',
      'video-generation': 'creator_studio_video_generate',
      'audio-generation': 'creator_studio_audio_generate',
      '3d-generation': 'creator_studio_3d_generate',
    } as const;
    const expectedModel = {
      'image-generation': 'doubao-seedream-5-5',
      'video-generation': 'doubao-seedance-2-5-flash',
      'audio-generation': 'doubao-seed-audio-1-5',
      '3d-generation': 'doubao-seed3d-2-0',
    } as const;
    for (const skill of skills) {
      const prepared = prepareSkillFolder(skill.draftFiles, skill.slug);
      expect(prepared.frontmatter.name).toBe(skill.slug);
      expect(prepared.frontmatter.description).toBe(skill.description);
      expect(skill.description.length).toBeLessThanOrEqual(1024);
      expect(skill.stableVersion).toBe(1);
      expect(skill.versions[0].files).toEqual(skill.draftFiles);
      expect(skill.draftFiles.map(file => file.path)).toEqual(expect.arrayContaining(['SKILL.md', 'references/api.md']));
      expect(skill.draftFiles.every(file => !file.path.endsWith('.py') && !file.path.endsWith('.sh') && !file.path.endsWith('.js'))).toBe(true);
      const md = skillMdOf(skill.draftFiles);
      const api = skill.draftFiles.find(file => file.path === 'references/api.md')!.content;
      expect(md).toContain(expectedTool[skill.slug as keyof typeof expectedTool]);
      expect(md).toContain(expectedModel[skill.slug as keyof typeof expectedModel]);
      expect(md).toContain('DSH');
      expect(md).toContain(createGeneratedToolName(skill.slug));
      expect(md + api).not.toContain('SEEDREAM_API_KEY');
      expect(md + api).not.toContain('SEEDANCE_API_KEY');
      expect(md + api).not.toContain('uv run');
      expect(md + api).not.toContain('scripts/');
      expect(api).toContain('https://docs.volcengine.com/docs/');
    }
  });

  it('is seeded with the existing six editorial Skills and is added to existing v7 data without losing user content', async () => {
    const seeded = createSeedData(now);
    expect(seeded.skills).toHaveLength(10);
    expect(seeded.skills.slice(6).map(skill => skill.id)).toEqual(GENERATION_SKILL_IDS);

    const f = await fixture();
    const stateFile = path.join(f.dir, 'studio.json');
    const raw = JSON.parse(await readFile(stateFile, 'utf8'));
    raw.skills = raw.skills.filter((skill: any) => !skill.id.includes('generation'));
    raw.skills[0].name = '我改过的来源核查';
    raw.roles[0].name = '我改过的 Bot';
    raw.channels[0].name = '我改过的平台';
    await writeFile(stateFile, JSON.stringify(raw, null, 2), 'utf8');
    expect(raw.skills).toHaveLength(6);

    const reloaded = new StudioEngine({ rootDir: f.dir });
    const snapshot = await reloaded.snapshot();
    expect(snapshot.skills.map(skill => skill.id)).toEqual([
      ...raw.skills.map((skill: any) => skill.id), ...GENERATION_SKILL_IDS,
    ]);
    expect(snapshot.skills[0].name).toBe('我改过的来源核查');
    expect(snapshot.roles[0].name).toBe('我改过的 Bot');
    expect(snapshot.channels[0].name).toBe('我改过的平台');
    const saved = JSON.parse(await readFile(stateFile, 'utf8'));
    expect(saved.skills.filter((skill: any) => skill.id.includes('generation'))).toHaveLength(4);
    expect(saved.version).toBe(9);

    // Loading again is stable and does not duplicate built-ins.
    const again = await new StudioEngine({ rootDir: f.dir }).snapshot();
    expect(again.skills.filter(skill => skill.id.includes('generation'))).toHaveLength(4);
  });

  it('preserves a user-owned Skill if its slug already occupies a built-in generation slug', async () => {
    const f = await fixture();
    const stateFile = path.join(f.dir, 'studio.json');
    const raw = JSON.parse(await readFile(stateFile, 'utf8'));
    raw.skills = raw.skills.filter((skill: any) => !skill.id.includes('generation'));
    const original = raw.skills[0];
    raw.skills.push({ ...original, id: 'user-custom-image', slug: 'image-generation', name: '我的图像生成' });
    await writeFile(stateFile, JSON.stringify(raw, null, 2), 'utf8');
    const engine = new StudioEngine({ rootDir: f.dir });
    const snapshot = await engine.snapshot();
    expect(snapshot.skills.filter((skill: any) => skill.slug === 'image-generation')).toHaveLength(1);
    expect(snapshot.skills.find((skill: any) => skill.slug === 'image-generation')?.name).toBe('我的图像生成');
    expect(snapshot.skills.filter((skill: any) => skill.id.includes('generation'))).toHaveLength(3);
  });
});

function createGeneratedToolName(slug: string): string {
  return `creator_studio_${slug.replace('-generation', '')}_generate`;
}
