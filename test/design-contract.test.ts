import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const read = (relative: string) => readFile(path.join(root, relative), 'utf8');

const colorContracts = [
  ['canvas', '#f6f5f0', '--cs-bg: var(--dsw-alias-bg-base, #f6f5f0);'],
  ['surface', '#ffffff', '--cs-surface: var(--dsw-alias-bg-layer-1, #ffffff);'],
  ['surface-2', '#f8f7f4', '--cs-surface2: var(--dsw-alias-bg-layer-2, #f8f7f4);'],
  ['overlay', '#ffffff', '--cs-overlay: var(--dsw-alias-bg-overlay, #ffffff);'],
  ['border', 'rgba(24, 28, 45, .10)', '--cs-border: var(--dsw-alias-border-l1, rgba(24, 28, 45, .10));'],
  ['border-strong', 'rgba(24, 28, 45, .18)', '--cs-border-strong: var(--dsw-alias-border-l2, rgba(24, 28, 45, .18));'],
  ['ink', '#1d2130', '--cs-text: var(--dsw-alias-label-primary, #1d2130);'],
  ['ink-muted', '#6a7080', '--cs-muted: var(--dsw-alias-label-secondary, #6a7080);'],
  ['brand', '#4b63e8', '--cs-brand: var(--dsw-alias-brand-primary, #4b63e8);'],
  ['success', '#15803d', '--cs-success: var(--dsw-alias-state-success-primary, #15803d);'],
  ['warn', '#b45309', '--cs-warn: var(--dsw-alias-state-warn-primary, #b45309);'],
  ['error', '#be123c', '--cs-error: var(--dsw-alias-state-error-primary, #be123c);'],
  ['idle', '#8b8f9d', '--cs-idle: var(--dsw-alias-state-idle-primary, #8b8f9d);'],
  ['on-brand', '#ffffff', '--cs-on-brand: var(--dsw-alias-bg-base, #ffffff);'],
] as const;

const pageScreenshots = [
  'overview.png',
  'content.png',
  'content-detail.png',
  'flows.png',
  'roles.png',
  'skills.png',
  'skill-preview.png',
  'new-project-modal.png',
  'capabilities.png',
];

describe('DESIGN.md contract', () => {
  it('defines the required design-system sections and structured tokens', async () => {
    const design = await read('DESIGN.md');
    expect(design.startsWith('---\n')).toBe(true);
    expect(design).toMatch(/\n---\n/);
    for (const section of [
      'Visual Theme & Atmosphere',
      'Color Palette & Roles',
      'Typography Rules',
      'Component Stylings',
      'Layout Principles',
      'Depth & Elevation',
      "Do's and Don'ts",
      'Responsive Behavior',
      'Agent Prompt Guide',
      '页面完成门禁',
      'Known Gaps',
    ]) {
      expect(design).toContain(section);
    }
    for (const block of ['colors:', 'typography:', 'rounded:', 'spacing:', 'components:']) {
      expect(design).toMatch(new RegExp(`^${block}`, 'm'));
    }
    expect(design).toContain('docs/UI-ACCEPTANCE.md');
    expect(design).toContain('docs/screenshots/');
    expect(design).toContain('没有真实截图和判定记录的页面不算完成');
    expect(design).toContain('只跑过 vitest 或 jsdom、只看过代码、只有旧截图，都不算完成');
  });

  it('keeps DESIGN.md colors and layout contract synchronized with the runtime styles', async () => {
    const [design, styles] = await Promise.all([read('DESIGN.md'), read('src/client/styles.ts')]);
    for (const [name, value, cssDeclaration] of colorContracts) {
      expect(design).toContain(`${name}: "${value}"`);
      expect(styles).toContain(cssDeclaration);
    }
    for (const breakpoint of ['1120px', '860px', '620px']) {
      expect(design).toContain(breakpoint);
      expect(styles).toContain(`@media (max-width: ${breakpoint})`);
    }
    expect(design).toMatch(/侧栏[^\n]*244px|侧栏宽 244px/);
    expect(styles).toContain('width: 244px;');
    expect(styles).toContain('max-width: 1320px;');
    expect(design).toContain('1320px');
    expect(design).toContain('min-height: 330px');
    expect(styles).toContain('.cs-textarea.cs-textarea--code { min-height: 330px;');
    expect(design).toContain('color-mix');
    expect(design).toContain('--dsw-alias-');
  });

  it('makes screenshot review a mandatory gate in contributor guidance and README', async () => {
    const [agents, readme, pkg] = await Promise.all([
      read('AGENTS.md'),
      read('README.md'),
      read('package.json'),
    ]);
    expect(agents).toContain('DESIGN.md');
    expect(agents).toContain('docs/UI-ACCEPTANCE.md');
    expect(agents).toContain('截图');
    expect(agents).toMatch(/页面完成[\s\S]{0,120}(截图|真实 DSH)/);
    expect(agents).toContain('没有新截图与判定的页面，不得标记为完成');
    expect(readme).toContain('DESIGN.md');
    expect(readme).toContain('UI-ACCEPTANCE.md');
    expect(readme).toContain('design:check');
    expect(pkg).toContain('"design:check"');
  });

  it('has committed, readable page screenshots and a matching page-by-page verdict', async () => {
    const acceptance = await read('docs/UI-ACCEPTANCE.md');
    for (const file of pageScreenshots) {
      expect(acceptance).toContain(`screenshots/${file}`);
      const info = await stat(path.join(root, 'docs/screenshots', file));
      expect(info.isFile()).toBe(true);
      expect(info.size).toBeGreaterThan(100_000);
      const bytes = await readFile(path.join(root, 'docs/screenshots', file));
      expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    }
    expect(acceptance).toContain('总体结论');
    expect(acceptance).toContain('待改进');
    expect(acceptance).toContain('尚未验证');
    expect(acceptance).toContain('复验记录');
  });
});
