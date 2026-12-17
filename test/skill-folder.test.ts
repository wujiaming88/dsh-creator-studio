import { describe, expect, it } from 'vitest';
import { builtinSkills } from '../src/host/seed';
import {
  formatSkillMarkdown,
  makeSkillFolder,
  normalizeSkillFiles,
  prepareSkillFolder,
  renderSkillFolderForPrompt,
  skillFilesEqual,
  skillFilesKey,
  skillMdOf,
  SkillFolderError,
  validateSkillFilePath,
  validateSkillSlug,
} from '../src/host/skill-folder';

const description = '在测试场景检查内容；用于自动化验收。';

function problem(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(SkillFolderError);
    expect((error as SkillFolderError).name).toBe('SkillFolderError');
    return (error as Error).message;
  }
  throw new Error('expected SkillFolderError');
}

function skillMd(overrides: Record<string, string> = {}, body = '# 方法\n\n- 一步。'): string {
  const facts: Record<string, string> = { name: 'method-check', description, ...overrides };
  return `---\n${Object.entries(facts).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n\n${body}`;
}

describe('Agent Skills folder validation', () => {
  it('accepts every seed Skill, keeps SKILL.md first and exposes immutable folder snapshots', () => {
    for (const skill of builtinSkills('2026-01-01T00:00:00.000Z')) {
      const prepared = prepareSkillFolder(skill.draftFiles, skill.slug);
      expect(prepared.slug).toBe(skill.slug);
      expect(prepared.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(prepared.files[0].path).toBe('SKILL.md');
      expect(prepared.frontmatter.name).toBe(skill.slug);
      expect(prepared.frontmatter.description).toBe(skill.description);
      expect(prepared.description.length).toBeLessThanOrEqual(1024);
      expect(prepared.files).toEqual(normalizeSkillFiles(skill.draftFiles));
      const stable = skill.versions.find(version => version.version === skill.stableVersion)!;
      expect(skillFilesEqual(stable.files, skill.draftFiles)).toBe(skill.id !== 'skill-source-check' && skill.id !== 'skill-xhs-voice');
    }
    const source = builtinSkills('2026-01-01T00:00:00.000Z')[0];
    expect(source.draftFiles.map(file => file.path)).toEqual(['SKILL.md', 'references/source-card-template.md']);
    expect(skillMdOf(source.draftFiles)).toContain('[references/source-card-template.md](references/source-card-template.md)');
    expect(skillMdOf(source.stableVersion === 1 ? source.versions[0].files : [])).not.toContain('链接要保留原始标题');
    expect(skillFilesKey(source.draftFiles)).not.toBe(skillFilesKey(source.versions[0].files));
    expect(skillFilesKey([])).toBe('[]');
    expect(skillMdOf([])).toBe('');
  });

  it('accepts optional standard frontmatter fields and renders them without dropping data', () => {
    const files = makeSkillFolder('pdf-notes', description, '# 做笔记\n\n- 小结。', [], {
      license: 'MIT',
      compatibility: 'Requires Python 3.12+',
      metadata: { author: 'studio', version: '1.0' },
      'allowed-tools': 'Read Bash(git:*)',
    });
    const prepared = prepareSkillFolder(files, 'pdf-notes');
    expect(prepared.frontmatter).toEqual({
      name: 'pdf-notes', description, license: 'MIT', compatibility: 'Requires Python 3.12+',
      metadata: { author: 'studio', version: '1.0' }, 'allowed-tools': 'Read Bash(git:*)',
    });
    expect(skillMdOf(files)).toContain('license: MIT');
    expect(skillMdOf(files)).toContain('allowed-tools: Read Bash(git:*)');
    expect(renderSkillFolderForPrompt('pdf-notes', files)).toContain('Skill 文件夹 pdf-notes/');
    expect(renderSkillFolderForPrompt('pdf-notes', files)).toContain('#### SKILL.md');
  });

  it('normalizes CRLF, sorts files deterministically, and compares complete folders by content', () => {
    const files = normalizeSkillFiles([
      { path: 'references/z.md', content: 'z\r\n' },
      { path: 'scripts/check.py', content: 'print(1)\r\n' },
      { path: 'SKILL.md', content: skillMd().replace(/\n/g, '\r\n') },
    ]);
    expect(files.map(file => file.path)).toEqual(['SKILL.md', 'references/z.md', 'scripts/check.py']);
    expect(skillMdOf(files)).not.toContain('\r');
    expect(skillFilesEqual(files, [...files].reverse())).toBe(true);
    expect(skillFilesEqual(files, files.map(file => ({ ...file, content: `${file.content} ` })))).toBe(false);
    expect(skillFilesKey(files)).toBe(skillFilesKey([...files].reverse()));
  });

  it('validates skill slug rules', () => {
    expect(validateSkillSlug(' source-check ')).toBe('source-check');
    expect(validateSkillSlug('a1-b2')).toBe('a1-b2');
    expect(problem(() => validateSkillSlug(''))).toContain('不能为空');
    expect(problem(() => validateSkillSlug('  '))).toContain('不能为空');
    expect(problem(() => validateSkillSlug(null))).toContain('不能为空');
    expect(problem(() => validateSkillSlug('a'.repeat(65)))).toContain('不能超过');
    expect(problem(() => validateSkillSlug('Source'))).toContain('小写字母');
    expect(problem(() => validateSkillSlug('-source'))).toContain('开头或结尾');
    expect(problem(() => validateSkillSlug('source-'))).toContain('开头或结尾');
    expect(problem(() => validateSkillSlug('source--check'))).toContain('连续');
    expect(problem(() => validateSkillSlug('source_check'))).toContain('只能使用小写字母');
  });

  it('validates relative file paths and folder limits', () => {
    expect(validateSkillFilePath('references/a.md')).toBe('references/a.md');
    expect(validateSkillFilePath('.gitignore')).toBe('.gitignore');
    expect(problem(() => validateSkillFilePath(7))).toContain('非空');
    expect(problem(() => validateSkillFilePath(''))).toContain('非空');
    expect(problem(() => validateSkillFilePath(' path'))).toContain('空白');
    expect(problem(() => validateSkillFilePath('a'.repeat(201)))).toContain('不能超过');
    expect(problem(() => validateSkillFilePath('a\\b.md'))).toContain('POSIX');
    expect(problem(() => validateSkillFilePath('/abs.md'))).toContain('POSIX');
    expect(problem(() => validateSkillFilePath('dir/'))).toContain('POSIX');
    expect(problem(() => validateSkillFilePath('a//b.md'))).toContain('不能包含空段');
    expect(problem(() => validateSkillFilePath('a/../b.md'))).toContain('不能包含空段');
    expect(problem(() => validateSkillFilePath('a/./b.md'))).toContain('不能包含空段');
    expect(problem(() => validateSkillFilePath('a/\u0001.md'))).toContain('控制字符');

    expect(problem(() => normalizeSkillFiles('nope'))).toContain('需要 files 数组');
    expect(problem(() => normalizeSkillFiles([]))).toContain('至少需要 SKILL.md');
    expect(problem(() => normalizeSkillFiles([null]))).toContain('第 1 项');
    expect(problem(() => normalizeSkillFiles([[]]))).toContain('第 1 项');
    expect(problem(() => normalizeSkillFiles([{ path: 'SKILL.md', content: 1 }]))).toContain('UTF-8 文本');
    expect(problem(() => normalizeSkillFiles([{ path: 'a.md', content: 'x' }]))).toContain('必须包含 SKILL.md');
    expect(problem(() => normalizeSkillFiles([{ path: 'a.txt', content: 'x' }, { path: 'a.txt', content: 'y' }]))).toContain('重复文件');
    const tooMany = Array.from({ length: 33 }, (_, index) => ({ path: index === 0 ? 'SKILL.md' : `references/${index}.md`, content: 'x' }));
    expect(problem(() => normalizeSkillFiles(tooMany))).toContain('最多支持 32');
    expect(problem(() => normalizeSkillFiles([{ path: 'SKILL.md', content: 'x'.repeat(64_001) }]))).toContain('单文件');
    const big = Array.from({ length: 5 }, (_, index) => ({ path: `references/${index}.md`, content: 'x'.repeat(60_000) }));
    expect(problem(() => normalizeSkillFiles([{ path: 'SKILL.md', content: 'x' }, ...big]))).toContain('256000');
  });

  it('rejects malformed or non-standard SKILL.md frontmatter and body', () => {
    expect(problem(() => prepareSkillFolder(makeSkillFolder('a', description, 'x'), ''))).toContain('需要文件夹名');
    expect(problem(() => prepareSkillFolder([], 'a'))).toContain('至少需要');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '# 无 frontmatter' }], 'a'))).toContain('YAML frontmatter');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\n# no close' }], 'a'))).toContain('没有以 --- 正确闭合');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: [oops\n---\n\nbody' }], 'a'))).toContain('YAML frontmatter 无效');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\n- a\n---\n\nbody' }], 'a'))).toContain('YAML 映射');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\ndescription: x\nowner: me\n---\n\nbody' }], 'a'))).toContain('标准之外的字段：owner');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\ndescription: x\n---\n\nbody' }], 'a'))).toContain('缺少必填字段 name');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: " "\ndescription: x\n---\n\nbody' }], 'a'))).toContain('name 不能为空');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: `---\nname: ${'a'.repeat(65)}\ndescription: x\n---\n\nbody` }], 'a'))).toContain('name 不能超过');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: other\ndescription: x\n---\n\nbody' }], 'a'))).toContain('必须与 Skill 文件夹名（a）一致');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\n---\n\nbody' }], 'a'))).toContain('缺少非空的 description');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\ndescription: " "\n---\n\nbody' }], 'a'))).toContain('缺少非空的 description');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: `---\nname: a\ndescription: ${'x'.repeat(1025)}\n---\n\nbody` }], 'a'))).toContain('description 不能超过');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\ndescription: x\nlicense: 42\n---\n\nbody' }], 'a'))).toContain('license 必须是字符串');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\ndescription: x\nlicense: " "\n---\n\nbody' }], 'a'))).toContain('license 必须是字符串');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\ndescription: x\ncompatibility: 42\n---\n\nbody' }], 'a'))).toContain('compatibility 必须是字符串');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: `---\nname: a\ndescription: x\ncompatibility: ${'y'.repeat(501)}\n---\n\nbody` }], 'a'))).toContain('compatibility 不能超过');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\ndescription: x\nmetadata: [a, b]\n---\n\nbody' }], 'a'))).toContain('metadata 必须是字符串键值映射');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\ndescription: x\nmetadata:\n  version: 2\n---\n\nbody' }], 'a'))).toContain('metadata.version 必须是字符串');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\ndescription: x\nallowed-tools: [Read, Write]\n---\n\nbody' }], 'a'))).toContain('allowed-tools 必须是');
    expect(problem(() => prepareSkillFolder([{ path: 'SKILL.md', content: '---\nname: a\ndescription: x\n---\n\n' }], 'a'))).toContain('非空的 Markdown 正文');
  });

  it('formats safe YAML and renders markdown code fences around arbitrary file content', () => {
    const formatted = formatSkillMarkdown({ name: 'a', description: '包含: 冒号 与 # 井号；在需要时使用。' }, '# 标题\n\n正文。');
    expect(formatted.startsWith('---\n')).toBe(true);
    expect(formatted).toContain('name: a');
    expect(formatted.endsWith('# 标题\n\n正文。\n')).toBe(true);
    expect(prepareSkillFolder([{ path: 'SKILL.md', content: formatted }], 'a').description).toContain('冒号');
    const files = makeSkillFolder('fence-test', description, '# 正文\n\n````js\nconst a = 1;\n````', [
      { path: 'references/note.md', content: '没有反引号。' },
    ]);
    const rendered = renderSkillFolderForPrompt('fence-test', files);
    expect(rendered).toContain('#### SKILL.md');
    expect(rendered).toContain('`````\n---');
    expect(rendered).toContain('#### references/note.md');
    expect(rendered.endsWith('没有反引号。\n```')).toBe(true);
  });
});
