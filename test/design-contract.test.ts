import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const read = (relative: string) => readFile(path.join(root, relative), 'utf8');

const colorContracts = [
  ['canvas', '#e9ebdf', '--cs-bg: #e9ebdf;'],
  ['surface', '#f4f4ee', '--cs-surface: #f4f4ee;'],
  ['surface-2', '#dfe0d4', '--cs-surface2: #dfe0d4;'],
  ['overlay', '#1c1c1b', '--cs-overlay: #1c1c1b;'],
  ['border', 'rgba(21, 21, 21, .16)', '--cs-border: rgba(21, 21, 21, .16);'],
  ['border-strong', 'rgba(21, 21, 21, .3)', '--cs-border-strong: rgba(21, 21, 21, .3);'],
  ['ink', '#151515', '--cs-text: #151515;'],
  ['ink-muted', '#64645d', '--cs-muted: #64645d;'],
  ['brand', '#151515', '--cs-brand: #151515;'],
  ['success', '#245f45', '--cs-success: #245f45;'],
  ['warn', '#7a4f1e', '--cs-warn: #7a4f1e;'],
  ['error', '#9d3e2e', '--cs-error: #9d3e2e;'],
  ['idle', '#77776e', '--cs-idle: #77776e;'],
  ['on-brand', '#f5f6f0', '--cs-on-brand: #f5f6f0;'],
  ['charcoal', '#151515', '--cs-ink: #151515;'],
  ['charcoal-raised', '#242424', '--cs-ink-surface: #242424;'],
  ['charcoal-hairline', '#3f3f3d', '--cs-ink-border: #3f3f3d;'],
  ['bone', '#e9ebdf', '--cs-ink-bone: #e9ebdf;'],
  ['bone-muted', '#b6b8af', '--cs-ink-muted: #b6b8af;'],
  ['sky', '#d8e6f3', '--cs-sky: #d8e6f3;'],
  ['send-blue', '#518dd2', '--cs-blue: #518dd2;'],
] as const;

const pageScreenshots = [
  'overview.png',
  'content.png',
  'content-detail.png',
  'content-detail-channel.png',
  'flows.png',
  'roles.png',
  'skills.png',
  'skill-preview.png',
  'skills-media.png',
  'skill-media-image.png',
  'skill-media-video.png',
  'skill-media-audio.png',
  'skill-media-3d.png',
  'new-project-modal.png',
  'capabilities.png',
  'model-modal.png',
  'acceptance-dsh-generated.png',
  'acceptance-stale-master.png',
  'acceptance-one-channel-regenerated.png',
  'acceptance-review-restored.png',
  'acceptance-approved.png',
  'acceptance-exported.png',
  'acceptance-publish-files.png',
  'acceptance-skill-draft.png',
  'acceptance-skill-published.png',
  'acceptance-skill-rolledback.png',
  'acceptance-workflow-saved.png',
  'acceptance-role-saved.png',
  'acceptance-local-engine.png',
  'acceptance-local-project.png',
  'acceptance-workbench.png',
  'acceptance-assets.png',
  'acceptance-assets-bound.png',
  'acceptance-channel-assets.png',
  'acceptance-asset-export.png',
  'acceptance-content-library.png',
  'acceptance-content-board.png',
  'acceptance-flows-chips.png',
  'acceptance-roles-compact.png',
  'acceptance-skills-filter.png',
  'acceptance-models-channels.png',
  'acceptance-legacy-content.png',
  'acceptance-execution-workbench.png',
  'acceptance-execution-environments.png',
  'acceptance-roles-execution.png',
  'acceptance-role-editor-execution.png',
  'acceptance-workflow-execution.png',
  'v02-ab-verdict.png',
  'v02-channel-editor.png',
  'v02-role-editor.png',
  'v02-real-generated.png',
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
    expect(design).toContain('228px');
    expect(styles).toContain('width: 228px;');
    expect(styles).toContain('max-width: 1280px;');
    expect(design).toContain('1280px');
    expect(design).toContain('min-height: 360px');
    expect(styles).toContain('.cs-textarea.cs-textarea--code { min-height: 360px;');
    expect(design).toContain('fontWeight: 330');
    expect(styles).toContain('font-size: clamp(36px, 3.5vw, 52px);');
    expect(styles).toContain('font-weight: 330;');
    expect(design).toContain('430px');
    expect(styles).toContain('grid-template-columns: minmax(0, 1fr) 430px;');
    expect(design).toContain('color-mix');
    expect(design).toContain('暖炭');
    expect(design).toContain('骨白');
    expect(design).toContain('Retool');
  });

  it('keeps anchor buttons outside the shell’s inherited link color rule', async () => {
    const styles = await read('src/client/styles.ts');
    // `.cs-shell a` has higher specificity than `.cs-btn--primary`; without
    // excluding link-buttons the exported download label is ink-on-ink.
    expect(styles).toContain('.cs-shell a:not(.cs-btn) { color: inherit; text-decoration: none; }');
    expect(styles).toMatch(/\.cs-btn--primary\s*\{[^}]*color:\s*var\(--cs-ink-bone\)/);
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
