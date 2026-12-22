import { describe, expect, it } from 'vitest';
import { diffSkillFiles, SKILL_DIFF_LCS_LIMIT } from '../src/client/skill-diff';

describe('Skill folder file diff', () => {
  it('classifies added / removed / modified / unchanged files and aligns A → B line numbers', () => {
    const diff = diffSkillFiles([
      { path: 'SKILL.md', content: '# 标题\n\n旧的一行\n保持不变\n' },
      { path: 'references/old.md', content: '旧文件\n' },
      { path: 'references/same.md', content: '相同文件\n' },
    ], [
      { path: 'SKILL.md', content: '# 标题\n\n新的一行\n保持不变\n新增一行\n' },
      { path: 'references/new.md', content: '新文件\n' },
      { path: 'references/same.md', content: '相同文件\n' },
    ]);

    expect(diff.files.map(file => [file.path, file.status])).toEqual([
      ['SKILL.md', 'modified'],
      ['references/new.md', 'added'],
      ['references/old.md', 'removed'],
      ['references/same.md', 'unchanged'],
    ]);
    expect(diff).toMatchObject({
      addedFiles: 1, removedFiles: 1, modifiedFiles: 1, unchangedFiles: 1,
      addedLines: 3, removedLines: 2,
    });

    const skill = diff.files[0];
    expect(skill.lines.map(line => line.kind)).toEqual(['equal', 'equal', 'del', 'add', 'equal', 'add']);
    expect(skill.lines.map(line => [line.oldLine, line.newLine, line.text])).toEqual([
      [1, 1, '# 标题'],
      [2, 2, ''],
      [3, null, '旧的一行'],
      [null, 3, '新的一行'],
      [4, 4, '保持不变'],
      [null, 5, '新增一行'],
    ]);

    const added = diff.files[1];
    expect(added).toMatchObject({ addedLines: 1, removedLines: 0 });
    expect(added.lines).toEqual([{ kind: 'add', oldLine: null, newLine: 1, text: '新文件' }]);
    const removed = diff.files[2];
    expect(removed).toMatchObject({ addedLines: 0, removedLines: 1 });
    expect(removed.lines).toEqual([{ kind: 'del', oldLine: 1, newLine: null, text: '旧文件' }]);
    const same = diff.files[3];
    expect(same).toMatchObject({ addedLines: 0, removedLines: 0 });
    expect(same.lines).toEqual([{ kind: 'equal', oldLine: 1, newLine: 1, text: '相同文件' }]);
  });

  it('normalizes CRLF, ignores an identical final newline, and surfaces a final-newline-only change', () => {
    const crlf = diffSkillFiles(
      [{ path: 'SKILL.md', content: 'a\r\nb\r\n' }],
      [{ path: 'SKILL.md', content: 'a\nb\n' }],
    );
    expect(crlf.files[0].status).toBe('unchanged');
    expect(crlf.addedLines + crlf.removedLines).toBe(0);
    expect(crlf.files[0].lines.map(line => line.kind)).toEqual(['equal', 'equal']);

    const newlineOnly = diffSkillFiles(
      [{ path: 'SKILL.md', content: 'a\n' }],
      [{ path: 'SKILL.md', content: 'a' }],
    );
    expect(newlineOnly.files[0].status).toBe('modified');
    expect(newlineOnly.files[0].addedLines).toBe(0);
    expect(newlineOnly.files[0].removedLines).toBe(0);
    expect(newlineOnly.files[0].lines.map(line => line.kind)).toEqual(['equal', 'note']);
    expect(newlineOnly.files[0].lines[1].text).toBe('文件末尾换行不同（A 有，B 无）');

    const newlineAdded = diffSkillFiles(
      [{ path: 'SKILL.md', content: 'a' }],
      [{ path: 'SKILL.md', content: 'a\n' }],
    );
    expect(newlineAdded.files[0].status).toBe('modified');
    expect(newlineAdded.files[0].lines[1].text).toBe('文件末尾换行不同（A 无，B 有）');
  });

  it('folds large unchanged stretches into gap rows while keeping nearby context', () => {
    const oldLines = Array.from({ length: 20 }, (_, index) => `line ${index + 1}`);
    const newLines = [...oldLines];
    newLines[1] = 'line 2 changed';
    newLines[18] = 'line 19 changed';
    const file = diffSkillFiles(
      [{ path: 'SKILL.md', content: oldLines.join('\n') }],
      [{ path: 'SKILL.md', content: newLines.join('\n') }],
    ).files[0];

    const kinds = file.lines.map(line => line.kind);
    expect(kinds.filter(kind => kind === 'gap').length).toBeGreaterThan(0);
    expect(file.lines.find(line => line.kind === 'gap')?.hiddenLines).toBeGreaterThan(0);
    expect(file.lines.find(line => line.kind === 'gap')?.text).toContain('隐藏');
    expect(file.lines.some(line => line.kind === 'equal' && line.oldLine === 1)).toBe(true);
    expect(file.lines.some(line => line.kind === 'equal' && line.oldLine === 20)).toBe(true);
    expect(file.lines.some(line => line.kind === 'add' && line.text === 'line 19 changed' && line.newLine === 19)).toBe(true);
    expect(file.lines.some(line => line.kind === 'del' && line.text === 'line 2' && line.oldLine === 2)).toBe(true);
    // A gap never carries line numbers, since it stands for several omitted lines.
    for (const gap of file.lines.filter(line => line.kind === 'gap')) {
      expect(gap.oldLine).toBeNull();
      expect(gap.newLine).toBeNull();
    }
  });

  it('handles no files, empty files, and no-op comparisons without inventing rows', () => {
    expect(diffSkillFiles([], [])).toMatchObject({
      files: [], addedFiles: 0, removedFiles: 0, modifiedFiles: 0, unchangedFiles: 0, addedLines: 0, removedLines: 0,
    });
    const addedEmpty = diffSkillFiles([], [{ path: 'SKILL.md', content: '' }]);
    expect(addedEmpty.files[0]).toMatchObject({ status: 'added', addedLines: 0, removedLines: 0, lines: [] });
    const bothEmpty = diffSkillFiles([{ path: 'SKILL.md', content: '' }], [{ path: 'SKILL.md', content: '' }]);
    expect(bothEmpty.files[0]).toMatchObject({ status: 'unchanged', lines: [] });
  });

  it('falls back to a whole-block replacement for pathologically huge LCS inputs', () => {
    const size = Math.ceil(Math.sqrt(SKILL_DIFF_LCS_LIMIT)) + 1;
    const before = Array.from({ length: size }, (_, index) => `old ${index}`);
    const after = Array.from({ length: size }, (_, index) => `new ${index}`);
    const diff = diffSkillFiles(
      [{ path: 'SKILL.md', content: before.join('\n') }],
      [{ path: 'SKILL.md', content: after.join('\n') }],
    );
    expect(diff.files[0]).toMatchObject({ status: 'modified', addedLines: size, removedLines: size });
    expect(diff.files[0].lines.filter(line => line.kind === 'gap')).toHaveLength(0);
    expect(diff.files[0].lines).toHaveLength(size * 2);
  });
});
