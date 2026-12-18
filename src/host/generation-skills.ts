import type { Skill } from '../shared/types';
import { BUILTIN_GENERATION_SKILLS } from './generation-skill-files.generated';

/** Stable metadata used by prompts without loading the full generated folder payload. */
export const GENERATION_SKILL_REFS = BUILTIN_GENERATION_SKILLS.map(skill => ({
  slug: skill.slug,
  name: skill.name,
}));

export const GENERATION_SKILL_IDS = BUILTIN_GENERATION_SKILLS.map(skill => skill.id);

/**
 * Four base generation capabilities. They are seeded and merged into existing
 * v7 data on load (without bumping the data version) so current users get them
 * without losing their own Bots, Skills, platforms or records.
 */
export function builtinGenerationSkills(now: string): Skill[] {
  return BUILTIN_GENERATION_SKILLS.map(definition => {
    const files = definition.files.map(file => ({ path: file.path, content: file.content }));
    return {
      id: definition.id,
      slug: definition.slug,
      name: definition.name,
      description: definition.description,
      category: definition.category,
      icon: definition.icon,
      color: definition.color,
      draftFiles: files.map(file => ({ ...file })),
      stableVersion: 1,
      stableHistory: [1],
      versions: [{
        version: 1,
        files: files.map(file => ({ ...file })),
        note: '内置生成 Skill',
        createdAt: now,
      }],
      updatedAt: now,
    };
  });
}
