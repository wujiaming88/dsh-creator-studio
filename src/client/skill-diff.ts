import type { SkillFile } from '../shared/types';

export type SkillFileDiffStatus = 'added' | 'removed' | 'modified' | 'unchanged';
export type SkillDiffLineKind = 'equal' | 'add' | 'del' | 'gap' | 'note';

/** One rendered line of a file comparison, with old (A) and new (B) line numbers. */
export interface SkillDiffLine {
  kind: SkillDiffLineKind;
  oldLine: number | null;
  newLine: number | null;
  text: string;
  /** Only for gap rows: how many equal lines were folded away. */
  hiddenLines?: number;
}

export interface SkillFileDiff {
  path: string;
  status: SkillFileDiffStatus;
  addedLines: number;
  removedLines: number;
  lines: SkillDiffLine[];
}

export interface SkillDiff {
  files: SkillFileDiff[];
  addedFiles: number;
  removedFiles: number;
  modifiedFiles: number;
  unchangedFiles: number;
  addedLines: number;
  removedLines: number;
}

/** Lines of unchanged context shown on either side of a change. */
export const SKILL_DIFF_CONTEXT = 3;
/** Exceeding this cell count falls back to a delete-all + add-all block for pathological files. */
export const SKILL_DIFF_LCS_LIMIT = 1_500_000;

type RawOp = { kind: 'equal' | 'add' | 'del'; text: string };

function normalizeContent(content: string): string {
  return content.replace(/\r\n?/g, '\n');
}

/** Display lines: CRLF is normalized and the usual final newline does not add a phantom row. */
function displayLines(content: string): string[] {
  if (content === '') return [];
  const lines = content.split('\n');
  if (lines[lines.length - 1] === '') lines.pop();
  return lines;
}

function rawLineOperations(oldLines: string[], newLines: string[]): RawOp[] {
  let prefix = 0;
  while (prefix < oldLines.length && prefix < newLines.length && oldLines[prefix] === newLines[prefix]) prefix += 1;
  let suffix = 0;
  while (suffix < oldLines.length - prefix && suffix < newLines.length - prefix
    && oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]) suffix += 1;
  const oldMiddle = oldLines.slice(prefix, oldLines.length - suffix);
  const newMiddle = newLines.slice(prefix, newLines.length - suffix);
  const n = oldMiddle.length;
  const m = newMiddle.length;
  const ops: RawOp[] = [];
  for (let i = 0; i < prefix; i += 1) ops.push({ kind: 'equal', text: oldLines[i] });

  if (n === 0 || m === 0) {
    for (const text of oldMiddle) ops.push({ kind: 'del', text });
    for (const text of newMiddle) ops.push({ kind: 'add', text });
  } else if (n * m > SKILL_DIFF_LCS_LIMIT) {
    // Keep the viewer responsive for pathological files; this remains a valid directional diff,
    // just without a minimal alignment inside the replaced middle.
    for (const text of oldMiddle) ops.push({ kind: 'del', text });
    for (const text of newMiddle) ops.push({ kind: 'add', text });
  } else {
    const stride = m + 1;
    const lcs = new Uint16Array((n + 1) * stride);
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        lcs[i * stride + j] = oldMiddle[i] === newMiddle[j]
          ? lcs[(i + 1) * stride + j + 1] + 1
          : Math.max(lcs[(i + 1) * stride + j], lcs[i * stride + j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (oldMiddle[i] === newMiddle[j]) {
        ops.push({ kind: 'equal', text: oldMiddle[i] });
        i += 1;
        j += 1;
      } else if (lcs[(i + 1) * stride + j] >= lcs[i * stride + j + 1]) {
        ops.push({ kind: 'del', text: oldMiddle[i] });
        i += 1;
      } else {
        ops.push({ kind: 'add', text: newMiddle[j] });
        j += 1;
      }
    }
    while (i < n) ops.push({ kind: 'del', text: oldMiddle[i++] });
    while (j < m) ops.push({ kind: 'add', text: newMiddle[j++] });
  }

  for (let i = oldLines.length - suffix; i < oldLines.length; i += 1) ops.push({ kind: 'equal', text: oldLines[i] });
  return ops;
}

function annotate(ops: RawOp[]): SkillDiffLine[] {
  let oldLine = 1;
  let newLine = 1;
  return ops.map(op => {
    if (op.kind === 'equal') {
      const line: SkillDiffLine = { kind: 'equal', oldLine, newLine, text: op.text };
      oldLine += 1;
      newLine += 1;
      return line;
    }
    if (op.kind === 'del') {
      const line: SkillDiffLine = { kind: 'del', oldLine, newLine: null, text: op.text };
      oldLine += 1;
      return line;
    }
    const line: SkillDiffLine = { kind: 'add', oldLine: null, newLine, text: op.text };
    newLine += 1;
    return line;
  });
}

function foldUnchanged(annotated: SkillDiffLine[]): SkillDiffLine[] {
  if (!annotated.some(line => line.kind === 'add' || line.kind === 'del')) return annotated;
  const keep = new Uint8Array(annotated.length);
  annotated.forEach((line, index) => {
    if (line.kind !== 'add' && line.kind !== 'del') return;
    const start = Math.max(0, index - SKILL_DIFF_CONTEXT);
    const end = Math.min(annotated.length - 1, index + SKILL_DIFF_CONTEXT);
    for (let cursor = start; cursor <= end; cursor += 1) keep[cursor] = 1;
  });
  const folded: SkillDiffLine[] = [];
  let index = 0;
  while (index < annotated.length) {
    if (keep[index]) {
      folded.push(annotated[index]);
      index += 1;
      continue;
    }
    let end = index;
    while (end < annotated.length && !keep[end]) end += 1;
    const hiddenLines = end - index;
    folded.push({
      kind: 'gap',
      oldLine: null,
      newLine: null,
      text: `⋯ 隐藏 ${hiddenLines} 行未变更内容`,
      hiddenLines,
    });
    index = end;
  }
  return folded;
}

function equalLines(lines: string[]): SkillDiffLine[] {
  return lines.map((text, index) => ({ kind: 'equal', oldLine: index + 1, newLine: index + 1, text }));
}

function pathOrder(a: string, b: string): number {
  if (a === b) return 0;
  if (a === 'SKILL.md') return -1;
  if (b === 'SKILL.md') return 1;
  return a < b ? -1 : 1;
}

/**
 * Compare Skill folder snapshots for A/B inspection. A is the base (old) side and B is the
 * candidate (new) side: added lines/files exist only in B; removed ones exist only in A.
 * This is pure and deterministic so the A/B modal can update as soon as versions change.
 */
export function diffSkillFiles(a: SkillFile[], b: SkillFile[]): SkillDiff {
  const oldByPath = new Map(a.map(file => [file.path, file]));
  const newByPath = new Map(b.map(file => [file.path, file]));
  const paths = [...new Set([...oldByPath.keys(), ...newByPath.keys()])].sort(pathOrder);
  const files: SkillFileDiff[] = [];
  const summary = { addedFiles: 0, removedFiles: 0, modifiedFiles: 0, unchangedFiles: 0, addedLines: 0, removedLines: 0 };

  for (const path of paths) {
    const oldFile = oldByPath.get(path);
    const newFile = newByPath.get(path);
    let status: SkillFileDiffStatus;
    let addedLines = 0;
    let removedLines = 0;
    let lines: SkillDiffLine[];

    if (!oldFile) {
      status = 'added';
      const newLines = displayLines(normalizeContent(newFile!.content));
      addedLines = newLines.length;
      lines = newLines.map((text, index) => ({ kind: 'add', oldLine: null, newLine: index + 1, text }));
    } else if (!newFile) {
      status = 'removed';
      const oldLines = displayLines(normalizeContent(oldFile.content));
      removedLines = oldLines.length;
      lines = oldLines.map((text, index) => ({ kind: 'del', oldLine: index + 1, newLine: null, text }));
    } else {
      const oldText = normalizeContent(oldFile.content);
      const newText = normalizeContent(newFile.content);
      if (oldText === newText) {
        status = 'unchanged';
        lines = equalLines(displayLines(oldText));
      } else {
        status = 'modified';
        const annotated = annotate(rawLineOperations(displayLines(oldText), displayLines(newText)));
        addedLines = annotated.filter(line => line.kind === 'add').length;
        removedLines = annotated.filter(line => line.kind === 'del').length;
        lines = foldUnchanged(annotated);
        if (oldText.endsWith('\n') !== newText.endsWith('\n')) {
          lines.push({
            kind: 'note',
            oldLine: null,
            newLine: null,
            text: `文件末尾换行不同（A ${oldText.endsWith('\n') ? '有' : '无'}，B ${newText.endsWith('\n') ? '有' : '无'}）`,
          });
        }
      }
    }

    if (status === 'added') summary.addedFiles += 1;
    else if (status === 'removed') summary.removedFiles += 1;
    else if (status === 'modified') summary.modifiedFiles += 1;
    else summary.unchangedFiles += 1;
    summary.addedLines += addedLines;
    summary.removedLines += removedLines;
    files.push({ path, status, addedLines, removedLines, lines });
  }

  return { files, ...summary };
}
