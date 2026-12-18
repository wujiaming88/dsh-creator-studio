import type { Skill, SkillFile } from '../shared/types';
import { createUiKit } from './ui-kit';

export { roleInitial, roleTone } from './ui-kit';

export function stableFilesOf(skill: Skill): SkillFile[] {
  return skill.versions.find(version => version.version === skill.stableVersion)?.files ?? [];
}

export function skillFilesKey(files: SkillFile[]): string {
  return JSON.stringify([...files]
    .map(file => ({ path: file.path, content: file.content.replace(/\r\n?/g, '\n') }))
    .sort((a, b) => (a.path === 'SKILL.md' ? -1 : b.path === 'SKILL.md' ? 1 : a.path < b.path ? -1 : a.path > b.path ? 1 : 0)));
}

export function skillMdText(files: SkillFile[]): string {
  return files.find(file => file.path === 'SKILL.md')?.content ?? '';
}

export function isSkillDraftChanged(skill: Skill): boolean {
  return skillFilesKey(skill.draftFiles) !== skillFilesKey(stableFilesOf(skill));
}

/**
 * 数据辅助函数 + 共享 UI kit 的聚合入口。
 * 新页面请从 `core` 解构 `Button` / `Field` / `Card` 等组件，不要重新拼装
 * `.cs-btn`、`.cs-input` 等原子类名。组件目录见 docs/COMPONENTS.md。
 */
export function createCore(React: any) {
  const ui = createUiKit(React);
  return {
    ...ui,
    stableFilesOf,
    skillFilesKey,
    skillMdText,
    isSkillDraftChanged,
  };
}
