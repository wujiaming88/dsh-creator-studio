/**
 * Small, dependency-free Markdown reader for main-Bot replies.
 *
 * The model output is untrusted text. This module deliberately returns a typed
 * tree only — the UI renders React elements and never injects HTML. Only
 * http(s) and mailto links become anchors; explicit http(s) images are rendered
 * with no-referrer / lazy loading, never raw HTML.
 */

export type MarkdownInline =
  | { type: 'text'; text: string }
  | { type: 'code'; text: string }
  | { type: 'strong'; children: MarkdownInline[] }
  | { type: 'em'; children: MarkdownInline[] }
  | { type: 'del'; children: MarkdownInline[] }
  | { type: 'link'; href: string | null; children: MarkdownInline[] }
  | { type: 'image'; src: string | null; href: string | null; alt: string };

export type MarkdownBlock =
  | { type: 'paragraph'; inlines: MarkdownInline[] }
  | { type: 'heading'; level: number; inlines: MarkdownInline[] }
  | { type: 'code'; lang: string; code: string }
  | { type: 'list'; ordered: boolean; start: number; items: Array<{ inlines: MarkdownInline[]; checked: boolean | null }> }
  | { type: 'blockquote'; children: MarkdownBlock[] }
  | { type: 'table'; align: Array<'left' | 'center' | 'right'>; head: MarkdownInline[][]; rows: MarkdownInline[][][] }
  | { type: 'image'; src: string | null; href: string | null; alt: string }
  | { type: 'rule' };

const ESCAPABLE = /[\\`*_{}\[\]()#+\-.!|~>]/;
const HEADING_RE = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const HR_RE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE_RE = /^ {0,3}>\s?(.*)$/;
const LIST_RE = /^ {0,3}([-+*]|\d{1,9}[.)])\s+(.*)$/;
const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})\s*([^\s]*)?.*$/;
const DELIMITER_CELL_RE = /^:?-{3,}:?$/;

function isEscaped(text: string, index: number): boolean {
  let slashes = 0;
  for (let i = index - 1; i >= 0 && text[i] === '\\'; i--) slashes++;
  return slashes % 2 === 1;
}

/** Only explicit, safe schemes become clickable. Everything else stays text. */
export function safeMarkdownUrl(raw: string): string | null {
  const value = raw.trim().replace(/^<|>$/g, '');
  if (!value || /[\u0000-\u001f\u007f]/.test(value)) return null;
  if (!/^(https?:\/\/|mailto:)/i.test(value)) return null;
  return value;
}

/** Explicit http(s) images only; relative paths / data URLs / javascript stay inert. */
export function safeMarkdownImageUrl(raw: string): string | null {
  const value = raw.trim().replace(/^<|>$/g, '');
  if (!value || /[\u0000-\u001f\u007f]/.test(value)) return null;
  if (!/^https?:\/\//i.test(value)) return null;
  return value;
}

function matchFence(line: string): { char: string; length: number; lang: string } | null {
  const match = FENCE_OPEN_RE.exec(line);
  if (!match) return null;
  return { char: match[1][0], length: match[1].length, lang: (match[2] ?? '').split(/[,\s]/)[0] };
}

function isFenceClose(line: string, char: string, length: number): boolean {
  const trimmed = line.trim();
  return trimmed.length >= length && [...trimmed].every(ch => ch === char);
}

function splitTableRow(line: string): string[] {
  let source = line.trim();
  if (source.startsWith('|')) source = source.slice(1);
  if (source.endsWith('|') && !source.endsWith('\\|')) source = source.slice(0, -1);
  const cells: string[] = [];
  let current = '';
  let escaped = false;
  for (const ch of source) {
    if (ch === '|' && !escaped) {
      cells.push(current);
      current = '';
      continue;
    }
    if (escaped) {
      if (ch !== '|') current += '\\';
      current += ch;
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    current += ch;
  }
  if (escaped) current += '\\';
  cells.push(current);
  return cells.map(cell => cell.trim());
}

function tableAlign(line: string): Array<'left' | 'center' | 'right'> | null {
  if (!line.includes('|') && !line.trim().startsWith('|')) return null;
  const cells = splitTableRow(line);
  if (!cells.length || !cells.every(cell => DELIMITER_CELL_RE.test(cell))) return null;
  return cells.map(cell => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    return 'left';
  });
}

function isTableStart(lines: string[], index: number): boolean {
  const header = lines[index] ?? '';
  const next = lines[index + 1] ?? '';
  return header.includes('|') && tableAlign(next) !== null;
}

function isListStart(line: string): boolean {
  return LIST_RE.test(line);
}

function startsBlock(lines: string[], index: number): boolean {
  const line = lines[index] ?? '';
  return Boolean(matchFence(line)) || HEADING_RE.test(line) || HR_RE.test(line)
    || QUOTE_RE.test(line) || isListStart(line) || isTableStart(lines, index);
}

function findClosingMarker(text: string, marker: string, from: number, underscore: boolean): number {
  let index = from;
  while ((index = text.indexOf(marker, index)) !== -1) {
    if (!isEscaped(text, index) && index > from && !/\s/.test(text[index - 1])) {
      if (!underscore || index + marker.length >= text.length || !/[A-Za-z0-9]/.test(text[index + marker.length])) {
        return index;
      }
    }
    index += marker.length;
  }
  return -1;
}

function parseLink(text: string, start: number): { end: number; label: string; url: string } | null {
  if (text[start] !== '[') return null;
  let close = -1;
  for (let i = start + 1; i < text.length; i++) {
    if (text[i] === ']' && !isEscaped(text, i)) { close = i; break; }
  }
  if (close === -1 || text[close + 1] !== '(') return null;
  let end = -1;
  let depth = 0;
  for (let i = close + 2; i < text.length; i++) {
    if (isEscaped(text, i)) continue;
    if (text[i] === '(') depth++;
    else if (text[i] === ')') {
      if (depth === 0) { end = i; break; }
      depth--;
    }
  }
  if (end === -1) return null;
  return { end, label: text.slice(start + 1, close), url: text.slice(close + 2, end) };
}

const AUTOLINK_RE = /^<((?:https?:\/\/|mailto:)[^<>\s]+)>/i;
const BARE_URL_RE = /^https?:\/\/[^\s<>"'`\u3000-\u303f\uff00-\uffef]+/i;

function trimAutolink(raw: string): string {
  let value = raw.replace(/[.,;:!?]+$/g, '');
  for (const [open, close] of [['(', ')'], ['[', ']'], ['{', '}']] as const) {
    while (value.endsWith(close) && value.split(open).length < value.split(close).length) {
      value = value.slice(0, -1);
    }
  }
  return value;
}

/**
 * Inline subset: code spans, [links](url), images, autolinks, **strong**,
 * *emphasis*, ~~strike~~ and backslash escapes. Parsing is recursive so nested
 * emphasis works without ever turning content into HTML.
 */
export function parseMarkdownInline(text: string, allowAutolink = true): MarkdownInline[] {
  const nodes: MarkdownInline[] = [];
  let buffer = '';
  const flush = () => {
    if (buffer) {
      nodes.push({ type: 'text', text: buffer });
      buffer = '';
    }
  };
  const pushWrapped = (type: 'strong' | 'em' | 'del', marker: string, start: number): boolean => {
    const end = findClosingMarker(text, marker, start + marker.length, marker.startsWith('_'));
    if (end === -1) return false;
    flush();
    nodes.push({ type, children: parseMarkdownInline(text.slice(start + marker.length, end), allowAutolink) });
    index = end + marker.length;
    return true;
  };

  let index = 0;
  while (index < text.length) {
    const ch = text[index];
    if (ch === '\\' && index + 1 < text.length && ESCAPABLE.test(text[index + 1])) {
      buffer += text[index + 1];
      index += 2;
      continue;
    }
    if (ch === '`') {
      const run = /^`+/.exec(text.slice(index))![0];
      const end = text.indexOf(run, index + run.length);
      if (end !== -1) {
        flush();
        nodes.push({ type: 'code', text: text.slice(index + run.length, end).replace(/\n/g, ' ') });
        index = end + run.length;
      } else {
        buffer += run;
        index += run.length;
      }
      continue;
    }
    const image = ch === '!' && text[index + 1] === '[';
    if (ch === '[' || image) {
      const link = parseLink(text, image ? index + 1 : index);
      if (link) {
        flush();
        const label = link.label || (image ? '' : link.url);
        if (image) {
          nodes.push({ type: 'image', src: safeMarkdownImageUrl(link.url), href: safeMarkdownUrl(link.url), alt: label });
        } else {
          nodes.push({ type: 'link', href: safeMarkdownUrl(link.url), children: parseMarkdownInline(label, false) });
        }
        index = link.end + 1;
        continue;
      }
    }
    if (allowAutolink && ch === '<') {
      const match = AUTOLINK_RE.exec(text.slice(index));
      if (match) {
        flush();
        nodes.push({ type: 'link', href: safeMarkdownUrl(match[1]), children: [{ type: 'text', text: match[1] }] });
        index += match[0].length;
        continue;
      }
    }
    if (allowAutolink && (ch === 'h' || ch === 'H') && (index === 0 || !/[A-Za-z0-9]/.test(text[index - 1]))) {
      const match = BARE_URL_RE.exec(text.slice(index));
      if (match) {
        flush();
        const url = trimAutolink(match[0]);
        nodes.push({ type: 'link', href: safeMarkdownUrl(url), children: [{ type: 'text', text: url }] });
        index += url.length;
        continue;
      }
    }
    if (ch === '*' || ch === '_') {
      const double = ch.repeat(2);
      const triple = ch.repeat(3);
      const intraword = ch === '_' && index > 0 && /[A-Za-z0-9]/.test(text[index - 1]);
      const validOpen = !intraword && index + 1 < text.length && !/\s/.test(text[index + 1]);
      if (validOpen && text.startsWith(triple, index)) {
        const end = findClosingMarker(text, triple, index + 3, ch === '_');
        if (end !== -1 && end > index + 3) {
          flush();
          nodes.push({
            type: 'strong',
            children: [{ type: 'em', children: parseMarkdownInline(text.slice(index + 3, end)) }],
          });
          index = end + 3;
          continue;
        }
      }
      if (validOpen && text.startsWith(double, index)) {
        if (pushWrapped('strong', double, index)) continue;
        // Unmatched strong markers stay literal rather than becoming two em spans.
        buffer += double;
        index += double.length;
        continue;
      }
      if (validOpen && pushWrapped('em', ch, index)) continue;
    }
    if (ch === '~' && text.startsWith('~~', index)) {
      if (pushWrapped('del', '~~', index)) continue;
    }
    buffer += ch;
    index++;
  }
  flush();
  return nodes;
}

/** Parse the block subset used by typical assistant replies (GFM-like, no HTML). */
export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    const fence = matchFence(line);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !isFenceClose(lines[i], fence.char, fence.length)) {
        body.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', lang: fence.lang, code: body.join('\n') });
      continue;
    }

    const heading = HEADING_RE.exec(line);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, inlines: parseMarkdownInline(heading[2]) });
      i++;
      continue;
    }

    if (HR_RE.test(line)) {
      blocks.push({ type: 'rule' });
      i++;
      continue;
    }

    if (isTableStart(lines, i)) {
      const head = splitTableRow(lines[i]).map(cell => parseMarkdownInline(cell));
      const align = tableAlign(lines[i + 1])!;
      const width = head.length;
      const rows: MarkdownInline[][][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        const cells = splitTableRow(lines[i]);
        const normalized = Array.from({ length: width }, (_, index) => parseMarkdownInline(cells[index] ?? ''));
        rows.push(normalized);
        i++;
      }
      blocks.push({ type: 'table', align: align.slice(0, width), head, rows });
      continue;
    }

    if (QUOTE_RE.test(line)) {
      const inner: string[] = [];
      while (i < lines.length) {
        const quote = QUOTE_RE.exec(lines[i]);
        if (!quote) break;
        inner.push(quote[1]);
        i++;
      }
      blocks.push({ type: 'blockquote', children: parseMarkdown(inner.join('\n')) });
      continue;
    }

    if (isListStart(line)) {
      const first = LIST_RE.exec(line)!;
      const ordered = /^\d/.test(first[1]);
      const start = ordered ? Number.parseInt(first[1], 10) : 1;
      const items: Array<{ inlines: MarkdownInline[]; checked: boolean | null }> = [];
      while (i < lines.length) {
        const match = LIST_RE.exec(lines[i]);
        if (!match) break;
        const sameKind = /^\d/.test(match[1]) === ordered;
        if (!sameKind) break;
        let body = match[2];
        i++;
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !LIST_RE.test(lines[i])) {
          body += `\n${lines[i].trim()}`;
          i++;
        }
        let checked: boolean | null = null;
        const task = /^\[([ xX])\]\s+(.*)$/s.exec(body);
        if (task) {
          checked = task[1].toLowerCase() === 'x';
          body = task[2];
        }
        items.push({ inlines: parseMarkdownInline(body), checked });
      }
      blocks.push({ type: 'list', ordered, start, items });
      continue;
    }

    const paragraph: string[] = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !startsBlock(lines, i)) {
      paragraph.push(lines[i].trim());
      i++;
    }
    const inlines = parseMarkdownInline(paragraph.join('\n'));
    if (paragraph.length === 1 && inlines.length === 1 && inlines[0].type === 'image') {
      const image = inlines[0];
      blocks.push({ type: 'image', src: image.src, href: image.href, alt: image.alt });
    } else {
      blocks.push({ type: 'paragraph', inlines });
    }
  }

  return blocks;
}
