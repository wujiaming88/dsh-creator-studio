import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const read = (relative: string) => readFile(path.join(root, relative), 'utf8');
const packageRoot = path.resolve(root) + path.sep;

function safeRelativeMarkdown(value: unknown): value is string {
  return typeof value === 'string'
    && value.endsWith('.md')
    && !value.startsWith('/')
    && !value.includes('\\')
    && !/^[a-z][a-z0-9+.-]*:/i.test(value)
    && value.split('/').every(segment => segment.length > 0 && segment !== '.' && segment !== '..');
}

/** DSH reads meta.detail from each locale and fails the whole detail section when a declared file is absent. */
describe('plugin detail metadata', () => {
  it('declares existing localized one-image documents and includes their assets in the package', async () => {
    const pkg = JSON.parse(await read('package.json'));
    expect(pkg.files).toContain('docs');
    expect(pkg.files).toContain('locale');
    expect(pkg.exports['./locale/*.json']).toBe('./locale/*.json');

    for (const lang of ['en', 'zh'] as const) {
      const locale = JSON.parse(await read(`locale/${lang}.json`));
      expect(locale.meta.title.length).toBeGreaterThan(0);
      expect(locale.meta.description.length).toBeGreaterThan(40);
      expect(safeRelativeMarkdown(locale.meta.detail)).toBe(true);

      const detailRelative = locale.meta.detail as string;
      const detailFile = path.resolve(root, detailRelative);
      expect(detailFile.startsWith(packageRoot)).toBe(true);
      expect((await stat(detailFile)).isFile()).toBe(true);

      const detail = (await read(detailRelative)).replace(/^\uFEFF/, '').trim();
      const lines = detail.split(/\r?\n/);
      expect(lines).toHaveLength(1);
      const imageMatch = lines[0].match(/^!\[([^\]]+)\]\(([^)]+)\)$/);
      expect(imageMatch).not.toBeNull();
      const alt = imageMatch![1].trim();
      const imageRelative = imageMatch![2].trim();
      expect(alt.length).toBeGreaterThanOrEqual(8);
      expect(imageRelative.endsWith('.svg')).toBe(true);
      expect(imageRelative).not.toMatch(/^[a-z][a-z0-9+.-]*:/i);
      expect(imageRelative.startsWith('/')).toBe(false);
      expect(imageRelative).not.toContain('..');

      const imageFile = path.resolve(path.dirname(detailFile), imageRelative);
      expect(imageFile.startsWith(packageRoot)).toBe(true);
      expect((await stat(imageFile)).isFile()).toBe(true);
      expect((await stat(imageFile)).size).toBeLessThanOrEqual(1024 * 1024);

      const svg = await read(path.relative(root, imageFile));
      expect(svg).toMatch(/<svg\b[^>]*\bwidth="640"[^>]*\bheight="300"[^>]*\bviewBox="0 0 640 300"/);
      expect(svg).not.toMatch(/<(?:script|style|foreignObject|text|image)\b/i);
      expect(svg).not.toMatch(/\son[a-z]+\s*=\s*["']/i);
      expect(svg).not.toMatch(/javascript:/i);
      expect(svg).not.toMatch(/\b(?:href|src)\s*=\s*["'](?:https?:)?\/\//i);
    }
  });

  it('keeps the preview self-contained with opaque paper and ink colors instead of UI theme tokens', async () => {
    const preview = await read('docs/preview.svg');
    expect(preview).not.toMatch(/var\(--|currentColor/i);
    expect(preview).toContain('fill="#F5F1E7"');
    expect(preview).toContain('fill="#252C25"');
    expect(preview).toContain('fill="#2A4C3B"');
    expect(preview).toContain('clipPath id="csPreviewCanvas"');
  });
});
