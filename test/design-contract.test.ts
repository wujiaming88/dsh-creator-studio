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

/** Current v0.5 real-window screenshots, cropped to the 雕龙阁 region only. */
const pageScreenshots = [
  'v05-create.png',
  'v05-create-attachments.png',
  'v05-create-records.png',
  'v05-archived-records.png',
  'v05-brief-review.png',
  'v05-execution-started.png',
  'v05-roles.png',
  'v05-role-editor.png',
  'v05-skills.png',
  'v05-skill-reference.png',
  'v05-skill-upload.png',
  'v05-skill-uploaded.png',
  'v05-skill-compare.png',
  'v05-platforms.png',
  'v05-config.png',
  'v05-model-modal.png',
  'v05-platform-editor.png',
] as const;

const requiredSections = [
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
] as const;

const requiredRuntimeClasses = [
  '.cs-briefReview',
  '.cs-briefTop',
  '.cs-skillLayout',
  '.cs-channelGrid',
  '.cs-roleGrid',
  '.cs-composerBar',
  '.cs-inlineNotice',
  '.cs-sessionRow',
  '.cs-skillFolder',
  '.cs-skillTree',
  '.cs-skillFileButton',
  '.cs-skillFilePane',
] as const;

describe('DESIGN.md contract · v0.5.0', () => {
  it('defines the required design-system sections and structured tokens', async () => {
    const design = await read('DESIGN.md');
    expect(design.startsWith('---\n')).toBe(true);
    expect(design).toMatch(/version: 0\.5\.0/);
    for (const section of requiredSections) expect(design).toContain(section);
    for (const block of ['colors:', 'typography:', 'rounded:', 'spacing:', 'components:']) {
      expect(design).toMatch(new RegExp(`^${block}`, 'm'));
    }
    expect(design).toContain('docs/UI-ACCEPTANCE.md');
    expect(design).toContain('docs/screenshots/');
    expect(design).toContain('没有真实截图和判定记录的页面不算完成');
    expect(design).toContain('只跑过 vitest 或 jsdom、只看过代码、只有旧截图，都不算完成');
    // v0.3 removed the old content pipeline; DESIGN must keep the red lines visible.
    expect(design).toContain('不要恢复内容库、创作流、审稿、人工确认、导出 ZIP、媒体库或素材生成');
    expect(design).toContain('不要在 UI 里给 Skill 名称 / 正文编辑表单');
    expect(design).toContain('agentskills.io/specification');
    expect(design).toContain('Skill 文件 {path}');
    expect(design).toContain('草稿待发布');
    expect(design).toContain('上传 Skill');
    expect(design).toContain('创作记录');
    expect(design).toContain('已归档');
    for (const cls of requiredRuntimeClasses) expect(design).toContain(cls);
    for (const cls of ['.cs-skillPicker', '.cs-uploadChoices', '.cs-attachmentChip', '.cs-briefFiles', '.cs-uploadError']) {
      expect(design).toContain(cls);
      expect(await read('src/client/styles.ts')).toContain(cls);
    }
  });

  it('keeps colors, typography and layout synchronized with the runtime styles', async () => {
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
    expect(design).toContain('1280px');
    expect(styles).toContain('max-width: 1280px;');
    expect(design).toContain('fontWeight: 330');
    expect(design).toContain('clamp(36px, 3.5vw, 52px)');
    expect(styles).toContain('font-size: clamp(36px, 3.5vw, 52px);');
    expect(styles).toContain('font-weight: 330;');
    expect(design).toContain('color-mix');
    expect(design).toContain('暖炭');
    expect(design).toContain('骨白');
    expect(design).toContain('Retool');
    for (const cls of requiredRuntimeClasses) expect(styles).toContain(cls);
    expect(styles).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('makes the real-window screenshot gate mandatory in contributor guidance and README', async () => {
    const [agents, readme, pkg] = await Promise.all([
      read('AGENTS.md'),
      read('README.md'),
      read('package.json'),
    ]);
    expect(agents).toContain('DESIGN.md');
    expect(agents).toContain('docs/UI-ACCEPTANCE.md');
    expect(agents).toContain('截图');
    expect(agents).toContain('页面完成 = 功能正确 + 真实 DSH 窗口截图 + 对照 DESIGN.md 的评估记录');
    expect(agents).toContain('只跑过 vitest / jsdom、只看过代码或使用旧截图都不算完成');
    expect(agents).toContain('页面完成门禁');
    expect(agents).toContain('agentskills.io/specification');
    expect(readme).toContain('DESIGN.md');
    expect(readme).toContain('docs/UI-ACCEPTANCE.md');
    expect(readme).toContain('design:check');
    expect(readme).toContain('**页面完成门禁**');
    expect(pkg).toContain('"design:check"');
    expect(pkg).toContain('"version": "0.5.0"');
  });

  it('uses Bot terminology in every user-facing surface and keeps role identifiers internal', async () => {
    const files = [
      'src/client/factory.tsx',
      'src/client/pages-create.tsx',
      'src/client/pages-studio.tsx',
      'src/host/agent-session.ts',
      'src/host/seed.ts',
      'src/host/session-prompt.ts',
      'src/host/studio.ts',
      'locale/zh.json',
      'locale/en.json',
      'scripts/benchmark.ts',
    ];
    const copy = (await Promise.all(files.map(read))).join('\n');
    expect(copy).not.toMatch(/岗位|领域主理人/);
    expect(copy).toContain('选择 Bot');
    expect(copy).toContain('新建 Bot');
    expect(copy).toContain('协作 Bot');
    expect(copy).toContain('草稿待发布');
    expect(copy).toContain('选择文本模型后才能开始。');
    expect(copy).toContain('选择文本模型后才能新建或迭代。');
    // v0.4 removed the old explanatory paragraphs instead of keeping them as visually hidden hints.
    expect(copy).not.toContain('Bot 仍在使用 stable');
    expect(copy).not.toContain('先确认这次要做什么');
    expect(copy).not.toContain('作为自然语言上下文');
    expect(copy).not.toContain('凭据由 DSH 提供');

    const [agents, readme, design, product, usage] = await Promise.all([
      read('AGENTS.md'),
      read('README.md'),
      read('DESIGN.md'),
      read('docs/PRODUCT.md'),
      read('docs/USAGE.md'),
    ]);
    for (const doc of [readme, design, product, usage]) {
      expect(doc).not.toMatch(/岗位|领域主理人/);
    }
    expect(agents).toContain('统一称 **Bot**');
    expect(agents).toContain('`RoleProfile / roleId / roles`');
    expect(readme).toContain('**Bot 是协作助手**');
    expect(design).toContain('Bot 是协同创作的领域助手');
    expect(product).toContain('Bot（内部 `RoleProfile`）');
    expect(usage).toContain('选择一个 **Bot**');
  });

  it('has committed, readable current page screenshots and a matching page-by-page verdict', async () => {
    const acceptance = await read('docs/UI-ACCEPTANCE.md');
    for (const section of ['总体结论', '待改进', '尚未验证', '复验记录']) {
      expect(acceptance).toContain(section);
    }
    for (const file of pageScreenshots) {
      expect(acceptance).toContain(`screenshots/${file}`);
      const screenshotPath = path.join(root, 'docs/screenshots', file);
      const info = await stat(screenshotPath);
      expect(info.isFile()).toBe(true);
      expect(info.size).toBeGreaterThan(100_000);
      const bytes = await readFile(screenshotPath);
      expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    }
    // No stale screenshots from earlier versions may remain in the screenshot folder.
    const oldNames = ['overview.png', 'content.png', 'capabilities.png', 'roles.png', 'skills.png', 'v03-create.png', 'v03-capabilities.png', 'v04-create.png'];
    for (const name of oldNames) {
      expect(acceptance).not.toContain(`screenshots/${name}`);
      await expect(stat(path.join(root, 'docs/screenshots', name))).rejects.toThrow();
    }
  });
});
