import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const read = (relative: string) => readFile(path.join(root, relative), 'utf8');

const colorContracts = [
  ['canvas', '#edece4', '--cs-bg: #edece4;'],
  ['surface', '#faf9f4', '--cs-surface: #faf9f4;'],
  ['surface-2', '#e7e6dc', '--cs-surface2: #e7e6dc;'],
  ['overlay', '#f9f8f2', '--cs-overlay: #f9f8f2;'],
  ['border', 'rgba(27, 31, 26, .13)', '--cs-border: rgba(27, 31, 26, .13);'],
  ['border-strong', 'rgba(27, 31, 26, .28)', '--cs-border-strong: rgba(27, 31, 26, .28);'],
  ['ink', '#1e221d', '--cs-text: #1e221d;'],
  ['ink-muted', '#6b6e63', '--cs-muted: #6b6e63;'],
  ['brand', '#294a39', '--cs-brand: #294a39;'],
  ['success', '#2f6048', '--cs-success: #2f6048;'],
  ['warn', '#8b5a22', '--cs-warn: #8b5a22;'],
  ['error', '#a44635', '--cs-error: #a44635;'],
  ['idle', '#7e8075', '--cs-idle: #7e8075;'],
  ['on-brand', '#f7f6ef', '--cs-on-brand: #f7f6ef;'],
  ['charcoal', '#1c211c', '--cs-ink: #1c211c;'],
  ['charcoal-raised', '#2b312a', '--cs-ink-surface: #2b312a;'],
  ['charcoal-hairline', 'rgba(236, 236, 226, .15)', '--cs-ink-border: rgba(236, 236, 226, .15);'],
  ['bone', '#ecece2', '--cs-ink-bone: #ecece2;'],
  ['bone-muted', '#b0b6a9', '--cs-ink-muted: #b0b6a9;'],
  ['sky', '#e2ece9', '--cs-sky: #e2ece9;'],
  ['send-blue', '#3e7c7c', '--cs-blue: #3e7c7c;'],
  ['clay', '#b36249', '--cs-accent: #b36249;'],
] as const;

/** Historical v0.6.1 real-window visual baseline, cropped to the 雕龙阁 region only. */
const pageScreenshots = [
  'v06-create.png',
  'v06-create-attachments.png',
  'v06-create-records.png',
  'v06-archived-records.png',
  'v06-brief-review.png',
  'v06-execution-started.png',
  'v06-roles.png',
  'v06-role-editor.png',
  'v06-skills.png',
  'v06-skill-reference.png',
  'v06-skill-upload.png',
  'v06-skill-uploaded.png',
  'v06-skill-compare.png',
  'v06-platforms.png',
  'v06-config.png',
  'v06-model-modal.png',
  'v06-platform-editor.png',
] as const;

/** v0.8.0 real-window additions; the v0.6.1 visual baseline above remains unchanged. */
const supplementalScreenshots = ['v08-skills.png'] as const;

/** v0.9.0 real-window screenshots retained as the historical baseline for Bot / Skill / 创作 / 平台. */
const v09Screenshots = [
  'v09-create.png',
  'v09-roles.png',
  'v09-role-editor.png',
  'v09-platforms.png',
  'v09-skills.png',
  'v09-skill-compare.png',
] as const;

/** v0.10.0 baseline plus v0.10.1 interaction-reliability evidence. */
const currentScreenshots = [
  'v010-main-empty.png',
  'v010-main-approval.png',
  'v010-main-executing.png',
  'v0101-main-model.png',
  'v0101-bot-editor.png',
  'v0101-skill-compare.png',
  'v0101-create-saved.png',
] as const;

/** v0.11.0 merged 创作 workspace: composer first plus the right-side 创作工作台 rail. */
const v011Screenshots = [
  'v011-create-composer.png',
  'v011-create-pending.png',
  'v011-create-approvals.png',
  'v011-create-brief-review.png',
  'v011-create-tasks.png',
  'v011-create-records.png',
  'v011-create-model.png',
] as const;

/** v0.12.0 唯一主 Bot 对话 composer：主区真实气泡、可选指定字段与待确认聚焦视图。 */
const v012Screenshots = [
  'v012-create-start.png',
  'v012-create-chat.png',
  'v012-create-choice.png',
  'v012-create-pending.png',
  'v012-create-approvals.png',
  'v012-create-brief-review.png',
  'v012-create-tasks.png',
  'v012-create-records.png',
  'v012-create-model.png',
] as const;

/** v0.12.1 UX fix: composer-led empty state, adaptive history log, unchanged unique composer. */
const v0121Screenshots = [
  'v0121-create-start.png',
  'v0121-create-chat.png',
  'v0121-create-pending.png',
  'v0121-create-model.png',
] as const;

/** v0.13.0 conversation-first redesign: full-height conversation, safe Markdown replies, workbench Drawer. */
const v013Screenshots = [
  'v013-create-start.png',
  'v013-create-chat.png',
  'v013-create-workbench.png',
  'v013-create-records.png',
  'v013-create-review.png',
  'v013-create-model.png',
] as const;

/** v0.13.1 composer input polish: Enter send, platform MultiSelect, clipboard attachments. */
const v0131Screenshots = [
  'v0131-create-start.png',
  'v0131-create-platforms.png',
  'v0131-create-pasted.png',
  'v0131-create-chat.png',
] as const;

/** v0.13.2 main Bot model slot in the composer: anchor menu, model/effort panes, real send. */
const v0132Screenshots = [
  'v0132-create-start.png',
  'v0132-create-model-pane.png',
  'v0132-create-model-root.png',
  'v0132-create-model-effort.png',
  'v0132-create-platforms.png',
  'v0132-create-pasted.png',
  'v0132-create-chat.png',
] as const;

/** v0.13.3 message role cards and on-demand ask_user_question dialog in real DSH windows. */
const v0133Screenshots = [
  'v0133-create-start.png',
  'v0133-create-ask.png',
  'v0133-create-chat.png',
  'v0133-create-ask-followup.png',
  'v0133-create-after-skip.png',
] as const;

/** v0.13.4 task brief preview and deliverable preview/download inside the main conversation. */
const v0134Screenshots = [
  'v0134-create-task-deliverables.png',
  'v0134-create-task-files.png',
  'v0134-create-brief-preview.png',
  'v0134-create-pending-brief.png',
  'v0134-create-markdown-preview.png',
  'v0134-create-image-preview.png',
] as const;

/** v0.13.6 main-chat task panel and composer share one 960px centered rail. */
const v0136Screenshots = [
  'v0136-create-task-rail.png',
  'v0136-create-task-composer.png',
] as const;

/** v0.13.7 scrollbar-compensated rail in a 1512×874 pt window. */
const v0137Screenshots = [
  'v0137-create-task-rail.png',
  'v0137-create-task-composer.png',
  'v0137-create-task-rail-wide.png',
  'v0137-create-task-composer-wide.png',
] as const;

/** v0.13.8 icon-first secondary actions at 1920×975. */
const v0138Screenshots = [
  'v0138-create-task-icons.png',
  'v0138-create-composer-icons.png',
] as const;

/** v0.14.0 multiple main Bot conversations: drawer, archived lifecycle, and switched context. */
const v014Screenshots = [
  'v014-create-conversations.png',
  'v014-create-conversation-archive.png',
  'v014-create-conversation-switch.png',
] as const;

/** v0.15.0 compact Bot editor / localized Agent selector / scalable searchable Skill library. */
const v015Screenshots = [
  'v015-bot-form.png',
  'v015-skill-library.png',
  'v015-skill-search.png',
] as const;

/** v0.16.0 Skill A/B folder diff: modified file, added file selection, preserved run view. */
const v016Screenshots = [
  'v016-skill-ab-files.png',
  'v016-skill-ab-added-file.png',
  'v016-skill-ab-run.png',
] as const;

/** v0.17.0 real-window behavior evidence for steering a supplement into a running execution. */
const v017Screenshots = [
  'v017-execution-supplement.png',
  'v017-execution-completed.png',
] as const;

/** v0.17.3 real-window evidence for the artifact preview footer actions. */
const v0173Screenshots = [
  'v0173-artifact-preview-actions.png',
] as const;

/** v0.18.1 real-window evidence for Platform removal: three nav entries and three optional format Skills. */
const v0181Screenshots = [
  'v0181-create.png',
  'v0181-skill-formats.png',
  'v0181-bots.png',
  'v0181-bot-format-skill.png',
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
  '.cs-roleGrid',
  '.cs-composerBar',
  '.cs-modelPicker',
  '.cs-modelTrigger',
  '.cs-modelMenu',
  '.cs-modelOption',
  '.cs-multiSelect',
  '.cs-multiSelectButton',
  '.cs-multiSelectMenu',
  '.cs-multiSelectOption',
  '.cs-inlineNotice',
  '.cs-sessionRow',
  '.cs-skillFolder',
  '.cs-skillTree',
  '.cs-skillFileButton',
  '.cs-skillFilePane',
  '.cs-createPage',
  '.cs-createTop',
  '.cs-createStage',
  '.cs-mainChat',
  '.cs-mainChat--empty',
  '.cs-mainChatLog',
  '.cs-mainChatLog--status',
  '.cs-mainChatOlder',
  '.cs-chatStream',
  '.cs-chatComposer--start',
  '.cs-chatMsg',
  '.cs-chatMeta',
  '.cs-chatAvatar',
  '.cs-chatAuthor',
  '.cs-chatBubble',
  '.cs-chatFiles',
  '.cs-askList',
  '.cs-askItem',
  '.cs-askMeta',
  '.cs-askHeader',
  '.cs-askMode',
  '.cs-askQuestion',
  '.cs-askOptions',
  '.cs-askOption',
  '.cs-askCheck',
  '.cs-askOptionText',
  '.cs-askOptionLabel',
  '.cs-askOptionDesc',
  '.cs-askCustomLabel',
  '.cs-chatComposer',
  '.cs-drawerBackdrop',
  '.cs-drawer',
  '.cs-drawerHead',
  '.cs-drawerBody',
  '.cs-drawerFoot',
  '.cs-workbenchPane',
  '.cs-workbenchMemory',
  '.cs-topCount',
  '.cs-md',
  '.cs-mdCode',
  '.cs-mdTableWrap',
  '.cs-mdTask',
  '.cs-mdLinkText',
  '.cs-briefHint',
  '.cs-roleModel',
  '.cs-taskPanel',
  '.cs-taskPanelHead',
  '.cs-taskCard',
  '.cs-taskTop',
  '.cs-taskActions',
  '.cs-deliverables',
  '.cs-deliverablesHead',
  '.cs-artifactImages',
  '.cs-artifactThumb',
  '.cs-artifactFiles',
  '.cs-artifactFile',
  '.cs-artifactDownload',
  '.cs-artifactPreviewDownload',
  '.cs-artifactEmpty',
  '.cs-artifactSource',
  '.cs-briefPreview',
  '.cs-artifactPreview',
  '.cs-artifactPreviewBody',
  '.cs-artifactPreviewImage',
  '.cs-artifactMarkdown',
  '.cs-artifactText',
  '.cs-conversationCurrentTitle',
  '.cs-conversationPanelHead',
  '.cs-conversationHint',
  '.cs-conversationList',
  '.cs-conversationRow',
  '.cs-conversationRow--current',
  '.cs-conversationOpen',
  '.cs-conversationName',
  '.cs-conversationMeta',
  '.cs-conversationRowActions',
  '.cs-conversationRename',
  '.cs-conversationRenameInput',
  '.cs-roleForm',
  '.cs-roleFormGrid',
  '.cs-roleAgentHint',
  '.cs-roleFormNotes',
  '.cs-roleInstructions',
  '.cs-roleSkillCount',
  '.cs-skillSidebar',
  '.cs-skillLibraryHead',
  '.cs-skillLibraryCount',
  '.cs-skillSearchInput',
  '.cs-skillSearchClear',
  '.cs-skillCategoryFilter',
  '.cs-skillListEmpty',
  '.cs-skillEmptyPane',
  '.cs-abViewTabs',
  '.cs-skillDiff',
  '.cs-skillDiffHead',
  '.cs-skillDiffLayout',
  '.cs-skillDiffFiles',
  '.cs-skillDiffFile',
  '.cs-skillDiffPane',
  '.cs-skillDiffScroll',
  '.cs-skillDiffTable',
  '.cs-skillDiffRow--add',
  '.cs-skillDiffRow--del',
] as const;

describe('DESIGN.md contract · v0.18.0', () => {
  it('defines the required design-system sections and structured tokens', async () => {
    const design = await read('DESIGN.md');
    expect(design.startsWith('---\n')).toBe(true);
    expect(design).toMatch(/version: 0\.18\.1/);
    for (const section of requiredSections) expect(design).toContain(section);
    for (const block of ['colors:', 'typography:', 'rounded:', 'spacing:', 'components:']) {
      expect(design).toMatch(new RegExp(`^${block}`, 'm'));
    }
    expect(design).toContain('docs/UI-ACCEPTANCE.md');
    expect(design).toContain('docs/screenshots/');
    expect(design).toContain('没有真实截图和判定记录的页面不算完成');
    expect(design).toContain('只跑过 vitest 或 jsdom、只看过代码、只有旧截图，都不算完成');
    // v0.3 removed the old content pipeline; v0.8.0 adds DSH-native media generation without restoring old library/pipeline models.
    expect(design).toContain('不要恢复旧版内容库、创作流、审稿、人工确认、导出 ZIP、素材库或独立媒体库');
    expect(design).toContain('四个内置生成 Skill 与 DSH 原生媒体工具');
    expect(design).toContain('不要在 UI 里给 Skill 名称 / 正文编辑表单');
    expect(design).toContain('agentskills.io/specification');
    expect(design).toContain('Skill 文件 {path}');
    expect(design).toContain('草稿待发布');
    expect(design).toContain('上传 Skill');
    expect(design).toContain('创作记录');
    expect(design).toContain('已归档');
    expect(design).toContain('跟随 DSH 默认模型');
    expect(design).toContain('Bot 推理等级');
    expect(design).toContain('推理等级');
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
    for (const breakpoint of ['1120px', '1040px', '860px', '620px']) {
      expect(design).toContain(breakpoint);
      expect(styles).toContain(`@media (max-width: ${breakpoint})`);
    }
    expect(design).toContain('220px');
    expect(styles).toContain('width: 220px;');
    for (const width of ['1180px', '1120px']) {
      expect(design).toContain(width);
      expect(styles).toContain(`max-width: ${width};`);
    }
    for (const width of ['1100px', '460px']) {
      expect(design).toContain(width);
      expect(styles).toContain(width);
    }
    expect(design).toContain('全宽全高');
    expect(styles).not.toContain('292px');
    expect(styles).not.toContain('.cs-createRail');
    expect(design).toContain('.cs-drawer');
    expect(design).toContain('fontWeight: 400');
    expect(design).toContain('clamp(30px, 3vw, 38px)');
    expect(styles).toContain('font-size: clamp(30px, 3vw, 38px);');
    expect(styles).toContain('font-family: var(--cs-font-display);');
    expect(design).toContain('color-mix');
    expect(design).toContain('暖炭');
    expect(design).toContain('骨白');
    expect(design).toContain('暖纸');
    expect(design).toContain('墨绿');
    expect(design).toContain('--cs-font-display');
    for (const cls of requiredRuntimeClasses) expect(styles).toContain(cls);
    expect(styles).not.toContain('.cs-channelPicker');
    expect(styles).not.toContain('.cs-channelPick');
    expect(styles).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('keeps the conversation stream, task panel and composer on one centered rail', async () => {
    const [design, styles] = await Promise.all([read('DESIGN.md'), read('src/client/styles.ts')]);
    expect(styles).toContain('--cs-chat-rail: 960px;');
    expect(styles).toContain('--cs-chat-scrollbar: 15px;');
    expect(styles).toMatch(/\.cs-shell \.cs-mainChatLog \{[^\n]*scrollbar-gutter: stable both-edges;/);
    for (const selector of ['cs-chatStream', 'cs-chatComposer', 'cs-waitingStrip', 'cs-taskPanel', 'cs-chatMsg--assistant']) {
      expect(styles).toMatch(new RegExp(`\\.cs-shell \\.${selector} \\{[^\\n]*max-width: var\\(--cs-chat-rail\\);`));
    }
    for (const inset of [64, 48, 32]) {
      expect(styles).toContain(`width: calc(100% - ${inset}px - 2 * var(--cs-chat-scrollbar));`);
    }
    expect(design).toContain('createStreamMaxWidth: 960px');
    expect(design).toContain('createScrollbarWidth: 15px');
    expect(design).toContain('任务面板、助手消息与 composer 同一 960px 居中内容轨道');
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
    expect(pkg).toContain('"version": "0.18.1"');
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
    expect(copy).toContain('主 Bot 想确认一下');
    expect(copy).toContain('提交选择');
    expect(copy).not.toContain('指定 Bot（可选）');
    expect(copy).toContain('新建 Bot');
    expect(copy).toContain('协作 Bot');
    expect(copy).toContain('草稿待发布');
    expect(copy).toContain('跟随 DSH 默认模型');
    expect(copy).toContain('这个 Bot 生成任务书和执行会话时都使用这里的模型与推理等级；修改从下次会话生效。');
    expect(copy).toContain('A/B 与 DSH 评审使用 DSH 默认模型与默认推理等级。');
    expect(copy).not.toContain('选择文本模型后才能开始。');
    expect(copy).not.toContain('选择文本模型后才能新建或迭代。');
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
    expect(design).toContain('模型与 Skill');
    expect(product).toContain('Bot（内部 `RoleProfile`）');
    expect(usage).toContain('ask_user_question');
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
    for (const file of supplementalScreenshots) {
      expect(acceptance).toContain(`screenshots/${file}`);
      const screenshotPath = path.join(root, 'docs/screenshots', file);
      const info = await stat(screenshotPath);
      expect(info.isFile()).toBe(true);
      expect(info.size).toBeGreaterThan(100_000);
      const bytes = await readFile(screenshotPath);
      expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    }
    for (const file of [...v09Screenshots, ...currentScreenshots, ...v011Screenshots, ...v012Screenshots, ...v0121Screenshots, ...v013Screenshots, ...v0131Screenshots, ...v0132Screenshots, ...v0133Screenshots, ...v0134Screenshots, ...v0136Screenshots, ...v0137Screenshots, ...v0138Screenshots, ...v014Screenshots, ...v015Screenshots, ...v016Screenshots, ...v0181Screenshots]) {
      expect(acceptance).toContain(`screenshots/${file}`);
      const screenshotPath = path.join(root, 'docs/screenshots', file);
      const info = await stat(screenshotPath);
      expect(info.isFile()).toBe(true);
      expect(info.size).toBeGreaterThan(100_000);
      const bytes = await readFile(screenshotPath);
      expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    }
    // The manifest is the evidence index: a filename can no longer silently point at an unrelated capture.
    // Its "reviewed" labels are filled by human inspection; hashes stop accidental replacement after review.
    const manifest = JSON.parse(await read('docs/screenshots/v06-manifest.json'));
    // v0.7.1 只补全真实执行 / 回退验证文档：客户端与样式未变，视觉证据仍是 v0.6.1 基线，不伪称重拍。
    expect(manifest.version).toBe('0.6.1');
    expect(manifest.screenshots.map((item: any) => item.file)).toEqual([...pageScreenshots]);
    for (const item of manifest.screenshots) {
      expect(item.reviewed).toBe(true);
      expect(item.width).toBe(2207);
      expect(item.height).toBe(1557);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.8.0 adds built-in generation Skills, so the default Skill list is re-captured in its own manifest.
    const supplemental = JSON.parse(await read('docs/screenshots/v08-manifest.json'));
    expect(supplemental.version).toBe('0.8.0');
    expect(supplemental.screenshots.map((item: any) => item.file)).toEqual([...supplementalScreenshots]);
    for (const item of supplemental.screenshots) {
      expect(item.reviewed).toBe(true);
      expect(item.width).toBe(2207);
      expect(item.height).toBe(1557);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.9.0 moves model settings into Bot and removes the global config page, so the changed pages and states
    // are captured in a current manifest; earlier baselines stay immutable.
    const previous = JSON.parse(await read('docs/screenshots/v09-manifest.json'));
    expect(previous.version).toBe('0.9.0');
    expect(previous.candidateSha256).toBe('e95c65b24ea99a1de3b53fa420bdfc9504a6e30e9ebaf415adec20cdcd49e1d0');
    expect(previous.screenshots.map((item: any) => item.file)).toEqual([...v09Screenshots]);
    for (const item of previous.screenshots) {
      expect(item.reviewed).toBe(true);
      expect(item.width).toBe(2207);
      expect(item.height).toBe(1557);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.10.1 keeps the v0.10.0 main Bot baseline and adds the fixed modal/feedback evidence.
    const current = JSON.parse(await read('docs/screenshots/v010-manifest.json'));
    expect(current.version).toBe('0.10.1');
    expect(current.candidateSha256).toBe('895a49525b4ba847c9c26629c1d221e7c33069517db8e5041f374c8b2318c995');
    expect(current.screenshots.map((item: any) => item.file)).toEqual([...currentScreenshots]);
    for (const item of current.screenshots) {
      expect(item.reviewed).toBe(true);
      expect(item.width).toBe(2207);
      expect(item.height).toBe(1557);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.11.0 merges main Bot into 创作; the real window is 1512×948 pt in this pass, so the cropped
    // 雕龙阁-only screenshots are 2105×1621 and recorded as such rather than stretched to old dimensions.
    const merged = JSON.parse(await read('docs/screenshots/v011-manifest.json'));
    expect(merged.version).toBe('0.11.0');
    expect(merged.candidateSha256).toBe('7a7cbb6a4554c8a79f7276a4b3c9896eeddac35e1d42d21ff48d254eca664d64');
    expect(merged.screenshots.map((item: any) => item.file)).toEqual([...v011Screenshots]);
    for (const item of merged.screenshots) {
      expect(item.reviewed).toBe(true);
      expect(item.width).toBe(2105);
      expect(item.height).toBe(1621);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.12.0 turns 创作 into the single main Bot conversation composer; current UI evidence is captured
    // in the same 1512×948 pt real window and cropped to 2105×1621 without stretching.
    const v012 = JSON.parse(await read('docs/screenshots/v012-manifest.json'));
    expect(v012.version).toBe('0.12.0');
    expect(typeof v012.candidateSha256).toBe('string');
    expect(v012.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v012.screenshots.map((item: any) => item.file)).toEqual([...v012Screenshots]);
    for (const item of v012.screenshots) {
      expect(item.reviewed).toBe(true);
      expect(item.width).toBe(2105);
      expect(item.height).toBe(1621);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.12.1 fixes the empty-state layout: no giant inert log card on first open, compact welcome
    // line plus a taller start composer; history log only appears once it has readable content.
    const v0121 = JSON.parse(await read('docs/screenshots/v0121-manifest.json'));
    expect(v0121.version).toBe('0.12.1');
    expect(typeof v0121.candidateSha256).toBe('string');
    expect(v0121.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0121.screenshots.map((item: any) => item.file)).toEqual([...v0121Screenshots]);
    for (const item of v0121.screenshots) {
      expect(item.reviewed).toBe(true);
      expect(item.width).toBe(2105);
      expect(item.height).toBe(1621);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.13.0 is the conversation-first redesign: full-height conversation, safe Markdown and
    // an on-demand workbench Drawer; captures stay at the cropped 2105×1621 real-window size.
    const v013 = JSON.parse(await read('docs/screenshots/v013-manifest.json'));
    expect(v013.version).toBe('0.13.0');
    expect(typeof v013.candidateSha256).toBe('string');
    expect(v013.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v013.screenshots.map((item: any) => item.file)).toEqual([...v013Screenshots]);
    for (const item of v013.screenshots) {
      expect(item.reviewed).toBe(true);
      expect(item.width).toBe(2105);
      expect(item.height).toBe(1621);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.13.1 composer input polish. The first three captures were taken in a 1920×975 pt
    // real window and cropped to 2453×1459; the final chat capture was taken after the same
    // window was restored to 1512×948 pt and cropped to 2105×1621. Keep each real size.
    const v0131 = JSON.parse(await read('docs/screenshots/v0131-manifest.json'));
    expect(v0131.version).toBe('0.13.1');
    expect(typeof v0131.candidateSha256).toBe('string');
    expect(v0131.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0131.screenshots.map((item: any) => item.file)).toEqual([...v0131Screenshots]);
    const v0131Sizes: Record<string, [number, number]> = {
      'v0131-create-start.png': [2453, 1459],
      'v0131-create-platforms.png': [2453, 1459],
      'v0131-create-pasted.png': [2453, 1459],
      'v0131-create-chat.png': [2105, 1621],
    };
    for (const item of v0131.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual(v0131Sizes[item.file]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.13.2 moves the main Bot model into the composer: the real window is
    // 1512×874 pt (CUA 2693×1557), cropped by the external DSH sidebar (486px)
    // to a 2207×1557 雕龙阁-only PNG without stretching.
    const v0132 = JSON.parse(await read('docs/screenshots/v0132-manifest.json'));
    expect(v0132.version).toBe('0.13.2');
    expect(typeof v0132.candidateSha256).toBe('string');
    expect(v0132.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0132.screenshots.map((item: any) => item.file)).toEqual([...v0132Screenshots]);
    for (const item of v0132.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2207, 1557]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.13.3 lives in the 1920×975 pt real window: raw CUA capture 2873×1459,
    // external DSH sidebar cropped at x=420, leaving 2453×1459 雕龙阁-only PNGs.
    const v0133 = JSON.parse(await read('docs/screenshots/v0133-manifest.json'));
    expect(v0133.version).toBe('0.13.3');
    expect(typeof v0133.candidateSha256).toBe('string');
    expect(v0133.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0133.officialTag).toBe('v0.13.3');
    expect(v0133.officialCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(v0133.officialSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0133.installedProfileDependency).toContain('/.releases/v0.13.3/');
    expect(v0133.screenshots.map((item: any) => item.file)).toEqual([...v0133Screenshots]);
    for (const item of v0133.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2453, 1459]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    // v0.13.4 task brief / deliverable previews use the same 1920×975 pt crop (2453×1459).
    const v0134 = JSON.parse(await read('docs/screenshots/v0134-manifest.json'));
    expect(v0134.version).toBe('0.13.4');
    expect(v0134.screenshots.map((item: any) => item.file)).toEqual([...v0134Screenshots]);
    expect(v0134.evidenceStage).toContain('official');
    expect(v0134.candidateTarball).toContain('.releases/_tmp/');
    expect(v0134.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0134.officialTag).toBe('v0.13.4');
    expect(v0134.officialCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(v0134.officialSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0134.installedProfileDependency).toContain('/.releases/v0.13.4/');
    for (const item of v0134.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2453, 1459]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }

    // v0.13.6 alignment evidence uses the same 1920×975 pt crop (2453×1459).
    const v0136 = JSON.parse(await read('docs/screenshots/v0136-manifest.json'));
    expect(v0136.version).toBe('0.13.6');
    expect(v0136.screenshots.map((item: any) => item.file)).toEqual([...v0136Screenshots]);
    expect(v0136.evidenceStage).toContain('official');
    expect(v0136.candidateTarball).toContain('.releases/_tmp/');
    expect(v0136.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0136.officialTag).toBe('v0.13.6');
    expect(v0136.officialCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(v0136.officialSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0136.installedProfileDependency).toContain('/.releases/v0.13.6/');
    for (const item of v0136.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2453, 1459]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }

    // v0.13.7 checks the rail at 1512×874 pt (candidate narrow crop) and
    // 1920×975 pt (official package wide crop).
    const v0137 = JSON.parse(await read('docs/screenshots/v0137-manifest.json'));
    expect(v0137.version).toBe('0.13.7');
    expect(v0137.screenshots.map((item: any) => item.file)).toEqual([...v0137Screenshots]);
    expect(v0137.evidenceStage).toContain('official');
    expect(v0137.evidenceStage).toContain('candidate');
    expect(v0137.candidateTarball).toContain('.releases/_tmp/');
    expect(v0137.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0137.officialTag).toBe('v0.13.7');
    expect(v0137.officialCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(v0137.officialSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0137.installedProfileDependency).toContain('/.releases/v0.13.7/');
    const expectedDimensions = [[2193, 1557], [2193, 1557], [2453, 1459], [2453, 1459]];
    for (const [index, item] of v0137.screenshots.entries()) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual(expectedDimensions[index]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }

    const v0138 = JSON.parse(await read('docs/screenshots/v0138-manifest.json'));
    expect(v0138.version).toBe('0.13.8');
    expect(v0138.screenshots.map((item: any) => item.file)).toEqual([...v0138Screenshots]);
    expect(v0138.evidenceStage).toContain('official');
    expect(v0138.candidateTarball).toContain('.releases/_tmp/');
    expect(v0138.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0138.officialTag).toBe('v0.13.8');
    expect(v0138.officialCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(v0138.officialSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v0138.installedProfileDependency).toContain('/.releases/v0.13.8/');
    for (const item of v0138.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2453, 1459]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }

    const v014 = JSON.parse(await read('docs/screenshots/v014-manifest.json'));
    expect(v014.version).toBe('0.14.0');
    expect(v014.screenshots.map((item: any) => item.file)).toEqual([...v014Screenshots]);
    expect(v014.evidenceStage).toContain('official');
    expect(v014.candidateTarball).toContain('.releases/_tmp/');
    expect(v014.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v014.officialTag).toBe('v0.14.0');
    expect(v014.officialCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(v014.officialSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v014.installedProfileDependency).toContain('/.releases/v0.14.0/');
    for (const item of v014.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2193, 1557]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }

    const v015 = JSON.parse(await read('docs/screenshots/v015-manifest.json'));
    expect(v015.version).toBe('0.15.0');
    expect(v015.screenshots.map((item: any) => item.file)).toEqual([...v015Screenshots]);
    expect(v015.evidenceStage).toContain('official');
    expect(v015.candidateTarball).toContain('.releases/_tmp/');
    expect(v015.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v015.officialTag).toBe('v0.15.0');
    expect(v015.officialCommit).toBe('77190eeca026f7232ce5d265464c47e3764f047c');
    expect(v015.officialSha256).toBe('c23da110a780fbd5954bd3ca431ea088822df79aa6c7c9374dc5290d55624c80');
    expect(v015.installedProfileDependency).toBe('file:/Users/bytedance/Workspace/dsh-creator-studio/.releases/v0.15.0/wujiaming88-dsh-creator-studio-0.15.0.tgz');
    for (const item of v015.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2453, 1459]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    expect(v015.supportingImages.map((item: any) => item.file)).toEqual(['v015-bot-agent-options.webp']);
    const agentOptions = v015.supportingImages[0];
    expect(agentOptions.reviewed).toBe(true);
    expect([agentOptions.width, agentOptions.height]).toEqual([790, 332]);
    expect(agentOptions.contentReview.length).toBeGreaterThan(8);
    expect(createHash('sha256').update(await readFile(path.join(root, 'docs/screenshots', agentOptions.file))).digest('hex')).toBe(agentOptions.sha256);

    const v016 = JSON.parse(await read('docs/screenshots/v016-manifest.json'));
    expect(v016.version).toBe('0.16.0');
    expect(v016.screenshots.map((item: any) => item.file)).toEqual([...v016Screenshots]);
    expect(v016.evidenceStage).toContain('official');
    expect(v016.candidateTarball).toContain('.releases/_tmp/');
    expect(v016.candidateSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v016.officialTag).toBe('v0.16.0');
    expect(v016.officialCommit).toBe('c59f1fb81976fe4e99a8b3a60aa036b66f956f1e');
    expect(v016.officialSha256).toBe('9fc9064d96df45fce25dc4fdae89ad31b4358e13607988b97dce955dbe2a1ae2');
    expect(v016.installedProfileDependency).toBe('file:/Users/bytedance/Workspace/dsh-creator-studio/.releases/v0.16.0/wujiaming88-dsh-creator-studio-0.16.0.tgz');
    for (const item of v016.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2453, 1459]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }

    const v017 = JSON.parse(await read('docs/screenshots/v017-manifest.json'));
    expect(v017.version).toBe('0.17.0');
    expect(v017.evidenceStage).toContain('official');
    expect(v017.officialTag).toBe('v0.17.0');
    expect(v017.officialCommit).toBe('04e3c7142d9226bc5bd6e79830d27c0edb2e0c5d');
    expect(v017.officialSha256).toBe('289f18a5a3c3b6d568159239049f44ddede6a28db03baa91396086d325daa990');
    expect(v017.installedProfileDependency).toBe('file:/Users/bytedance/Workspace/dsh-creator-studio/.releases/v0.17.0/wujiaming88-dsh-creator-studio-0.17.0.tgz');
    expect(v017.screenshots.map((item: any) => item.file)).toEqual([...v017Screenshots]);
    for (const [index, item] of v017.screenshots.entries()) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2453, 850 + index * 100]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }

    const v0173 = JSON.parse(await read('docs/screenshots/v0173-manifest.json'));
    expect(v0173.version).toBe('0.17.3');
    expect(v0173.evidenceStage).toContain('官方 v0.17.3 包真实窗口');
    expect(v0173.officialTag).toBe('v0.17.3');
    expect(v0173.officialCommit).toBe('3e1752b41acc27ff8ec19c576a6c3f3d86753f2c');
    expect(v0173.officialSha256).toBe('a947167b825263053a4a2478c32c6874578eadf2e8b61a54629594259cdebb0f');
    expect(v0173.installedProfileDependency).toBe('file:/Users/bytedance/Workspace/dsh-creator-studio/.releases/v0.17.3/wujiaming88-dsh-creator-studio-0.17.3.tgz');
    expect(v0173.screenshots.map((item: any) => item.file)).toEqual([...v0173Screenshots]);
    for (const item of v0173.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2453, 1459]);
      expect(item.page).toContain('图片预览弹窗');
      expect(item.state).toContain('下载文件');
      expect(item.state).toContain('关闭');
      expect(item.contentReview).toContain('未与「关闭」重叠或裁切');
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }

    const v0181 = JSON.parse(await read('docs/screenshots/v0181-manifest.json'));
    expect(v0181.version).toBe('0.18.1');
    expect(v0181.evidenceStage).toContain('官方 v0.18.1 包真实窗口');
    expect(v0181.officialTag).toBe('v0.18.1');
    expect(v0181.officialCommit).toBe('83a5f354de55438ba2ff996a06c0dc3a4b6ca571');
    expect(v0181.officialSha256).toBe('6a6c26519b9440cee12d72a3f22746f7f8232412e357ceb84111ba38435c9955');
    expect(v0181.installedProfileDependency).toBe('file:/Users/bytedance/Workspace/dsh-creator-studio/.releases/v0.18.1/wujiaming88-dsh-creator-studio-0.18.1.tgz');
    expect(v0181.screenshots.map((item: any) => item.file)).toEqual([...v0181Screenshots]);
    for (const item of v0181.screenshots) {
      expect(item.reviewed).toBe(true);
      expect([item.width, item.height]).toEqual([2193, 1557]);
      expect(typeof item.page).toBe('string');
      expect(typeof item.contentReview).toBe('string');
      expect(item.contentReview.length).toBeGreaterThan(8);
      const bytes = await readFile(path.join(root, 'docs/screenshots', item.file));
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.sha256);
    }
    expect(v0181.screenshots.find((item: any) => item.file === 'v0181-bot-format-skill.png').state).toContain('已选 6 / 13');
    expect(v0181.screenshots.find((item: any) => item.file === 'v0181-skill-formats.png').state).toContain('B 站视频策划');

    // No stale screenshots from earlier versions may remain in the screenshot folder.
    const files = (await readdir(path.join(root, 'docs/screenshots'))).filter(name => name.endsWith('.png'));
    expect(files.sort()).toEqual([...pageScreenshots, ...supplementalScreenshots, ...v09Screenshots, ...currentScreenshots, ...v011Screenshots, ...v012Screenshots, ...v0121Screenshots, ...v013Screenshots, ...v0131Screenshots, ...v0132Screenshots, ...v0133Screenshots, ...v0134Screenshots, ...v0136Screenshots, ...v0137Screenshots, ...v0138Screenshots, ...v014Screenshots, ...v015Screenshots, ...v016Screenshots, ...v017Screenshots, ...v0173Screenshots, ...v0181Screenshots].sort());
    for (const file of files.filter(name => name.startsWith('v06-'))) {
      expect(acceptance).not.toContain(`screenshots/${file.replace('v06-', 'v05-')}`);
    }
  });

  it('v0.13.8 keeps generic secondary actions icon-only with accessible names', async () => {
    const [design, icons, pages, styles] = await Promise.all([
      read('DESIGN.md'),
      read('src/client/icons.ts'),
      read('src/client/pages-create.tsx'),
      read('src/client/styles.ts'),
    ]);
    expect(design).toContain('图标与文字的使用边界（v0.13.8）');
    expect(design).toContain('通用次级动作优先图标');
    expect(design).toContain('主操作与有歧义的动作保留文字');
    for (const icon of ['eye:', 'external:', 'eraser:']) expect(icons).toContain(icon);
    for (const snippet of [
      'label="在 DSH 中打开"',
      'icon="external"',
      'icon="eraser"',
      'icon="eye"',
      'className="cs-taskPreviewAction"',
      'className="cs-artifactAction"',
      'className="cs-attachBtn cs-iconAction"',
      'className="cs-draftSave cs-iconAction"',
      'aria-label="从执行会话目录整理的交付文件"',
    ]) {
      expect(pages).toContain(snippet);
    }
    expect(pages).not.toContain('cs-taskPanelHint');
    expect(pages).not.toContain('在本对话中直接查看');
    expect(styles).not.toContain('.cs-taskPanelHint');
    expect(styles).toContain('.cs-taskPreviewAction');
    expect(styles).toContain('.cs-artifactAction');
    expect(styles).toContain('.cs-attachBtn.cs-iconAction');
    expect(styles).toContain('.cs-draftSave.cs-iconAction');
  });

  it('v0.14.0 exposes multi-conversation controls with accessible lifecycle names', async () => {
    const [design, pages, styles, types] = await Promise.all([
      read('DESIGN.md'),
      read('src/client/pages-create.tsx'),
      read('src/client/styles.ts'),
      read('src/shared/types.ts'),
    ]);
    expect(design).toContain('主 Bot 多对话与生命周期（v0.14.0）');
    expect(design).toContain('新对话');
    expect(design).toContain('对话管理 Drawer');
    expect(design).toContain('DSH 原生会话');
    for (const snippet of [
      'className="cs-conversationCurrentTitle"',
      'aria-label="主 Bot 对话列表"',
      'ariaLabel="主 Bot 对话状态"',
      'Drawer title="主 Bot 对话"',
      'aria-label="对话标题"',
      '删除这段对话？',
      '这段对话还有进行中的任务或待确认事项，处理后再归档。',
      'DSH 原生会话不会被删除',
      'className="cs-conversationOpen"',
      'name="new"',
    ]) {
      if (snippet === 'name="new"') {
        expect(pages).toContain("setConversationBusyId('new')");
      } else {
        expect(pages).toContain(snippet);
      }
    }
    for (const cls of ['.cs-conversationList', '.cs-conversationRow', '.cs-conversationRowActions', '.cs-conversationRename']) {
      expect(styles).toContain(cls);
      expect(design).toContain(cls);
    }
    expect(types).not.toContain('interface MainBotState');
    expect(types).not.toContain('mainBot:');
    expect(types).toContain('mainConversations: MainConversation[]');
    expect(types).toContain('activeMainConversationId: string | null');
  });

  it('v0.15.0 localizes built-in Agent names and turns Skills into a compact searchable library', async () => {
    const [design, pages, styles, execution] = await Promise.all([
      read('DESIGN.md'),
      read('src/client/pages-studio.tsx'),
      read('src/client/styles.ts'),
      read('src/host/execution.ts'),
    ]);
    expect(design).toContain('Bot 表单与 Skill 库布局（v0.15.0）');
    expect(design).toContain('标准模式、聊天模式、PTC 模式、极简模式、创造模式');
    expect(design).toContain('max-height: 164px');
    expect(design).toContain('max-height: min(760px, calc(100vh - 190px))');
    expect(design).toContain('aria-label="搜索 Skill"');
    expect(design).toContain('按分类筛选 Skill');
    expect(design).toContain('清除筛选');
    expect(design).toContain('自定义 preset 保留原文');

    for (const snippet of [
      'className="cs-roleForm"',
      'cs-roleFormGrid',
      'cs-roleAgentHint',
      'cs-roleFormNotes',
      'cs-roleInstructions',
      'cs-roleSkillCount',
      'className="cs-skillSidebar"',
      'cs-skillSearchBox',
      'cs-skillSearchInput',
      'cs-skillSearchClear',
      'cs-skillCategoryFilter',
      'cs-skillLibraryHead',
      'cs-skillLibraryCount',
      'cs-skillListEmpty',
      'cs-skillEmptyPane',
      'type="search"',
      'aria-label="搜索 Skill"',
      'aria-label="按分类筛选 Skill"',
      'label="清空 Skill 搜索"',
      '清空 Skill 搜索',
      '清除筛选',
      '没有匹配的 Skill',
    ]) {
      expect(pages).toContain(snippet);
    }
    expect(pages).not.toContain('<input type="search"');
    expect(pages).toContain('<TextInput');
    expect(pages).toContain('onChange={(event: any) => setSkillQuery(event.target.value)}');
    expect(pages).toContain('const visibleSkills = skills.filter(skill => {');
    expect(pages).toContain('if (skillCategory !== \'all\' && !skills.some(skill => skill.category === skillCategory)) setSkillCategory(\'all\');');
    expect(execution).toContain('BUILT_IN_AGENT_PRESET_COPY');
    expect(execution).toContain('name: publishedName ?? builtIn?.name ?? id');
    for (const copy of ['标准模式', '聊天模式', 'PTC 模式', '极简模式', '创造模式']) {
      expect(execution).toContain(`name: '${copy}'`);
      expect(design).toContain(copy);
    }
    for (const css of [
      '.cs-shell .cs-roleForm { display: flex; flex-direction: column; gap: 8px;',
      '.cs-shell .cs-roleInstructions { min-height: 100px; }',
      'max-height: 164px;',
      'max-height: min(760px, calc(100vh - 190px));',
      'position: sticky;',
      'scrollbar-gutter: stable;',
      '.cs-shell .cs-skillEmptyPane { display: flex; align-items: center; justify-content: center; min-height: 360px; }',
    ]) {
      expect(styles).toContain(css);
    }
  });

  it('v0.16.0 adds a local A/B folder diff without changing the run flow', async () => {
    const [design, pages, styles, diff, skillTests, diffTests] = await Promise.all([
      read('DESIGN.md'),
      read('src/client/pages-studio.tsx'),
      read('src/client/styles.ts'),
      read('src/client/skill-diff.ts'),
      read('test/client-skills.test.tsx'),
      read('test/skill-diff.test.ts'),
    ]);
    expect(design).toContain('Skill A/B 文件差异（v0.16.0）');
    expect(design).toContain('A → B');
    expect(design).toContain('A 行 / B 行');
    expect(design).toContain('查看差异 <path>（<状态>）');
    expect(design).toContain('⋯ 隐藏 N 行未变更内容');
    expect(design).toContain('这个文件没有可展示的文本行。');
    expect(design).toContain('196px 文件列表');
    expect(design).toContain('<=680px');
    for (const copy of [
      'A → B', '文件差异', '运行对比', '去运行对比', '查看差异', '文件内容完全相同',
      '两个版本都没有可展示的文件。', '这个文件没有可展示的文本行。',
    ]) {
      expect(pages).toContain(copy);
    }
    for (const snippet of [
      "import { diffSkillFiles } from './skill-diff';",
      'diffSkillFiles(filesFor(versionA), filesFor(versionB))',
      'ariaLabel="A/B 视图"',
      'aria-label="A/B 差异文件列表"',
      'aria-label={`${activeDiff.path} 文件差异`}',
      'aria-label={`查看差异 ${file.path}（${meta.label}）`}',
      'aria-label={`${activeDiff.path} 文件差异内容`}',
      'role="region"',
      'cs-skillDiffRow--${line.kind}',
      'cs-skillDiffBadge--${activeDiff.status}',
      'cs-skillDiffGlyph--${file.status}',
      'scope="col"',
      'aria-live="polite"',
      'setDiffPath(null)',
      '去运行对比',
      'if (view !== \'run\'',
    ]) {
      expect(pages).toContain(snippet);
    }
    expect(pages).toContain('<SegmentedControl');
    expect(pages).toContain('<table className="cs-skillDiffTable"');
    expect(pages).toContain('<nav className="cs-skillDiffFiles"');
    expect(pages).not.toContain('dangerouslySetInnerHTML');
    expect(diff).toContain('export function diffSkillFiles');
    expect(diff).toContain('SKILL_DIFF_CONTEXT = 3');
    expect(diff).toContain('SKILL_DIFF_LCS_LIMIT = 1_500_000');
    expect(diff).toContain("kind: 'gap'");
    expect(diff).toContain("kind: 'note'");
    expect(diff).toContain('文件末尾换行不同');
    for (const css of [
      '.cs-shell .cs-abViewTabs { margin-bottom: 0; }',
      '.cs-shell .cs-skillDiff { display: flex; flex-direction: column;',
      '.cs-shell .cs-skillDiffLayout { display: grid; grid-template-columns: 196px minmax(0, 1fr); height: 336px; min-height: 0; }',
      '.cs-shell .cs-skillDiffFiles { display: flex; flex-direction: column;',
      '.cs-shell .cs-skillDiffTable { width: max-content; min-width: 100%; border-collapse: collapse;',
      '.cs-shell .cs-skillDiffRow--add { background: color-mix(in srgb, var(--cs-success) 10%, transparent); }',
      '.cs-shell .cs-skillDiffRow--del { background: color-mix(in srgb, var(--cs-error) 8%, transparent); }',
      '.cs-shell .cs-skillDiffGap {',
      'grid-template-columns: 168px minmax(0, 1fr); height: 300px;',
      'grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); height: 430px;',
    ]) {
      expect(styles).toContain(css);
    }
    expect(skillTests).toContain('opens on the A → B file diff');
    expect(skillTests).toContain('查看差异 SKILL.md（修改）');
    expect(diffTests).toContain('Skill folder file diff');
    expect(diffTests).toContain('falls back to a whole-block replacement');
  });

  it('v0.17.0 keeps the post-execution supplement in the existing conversation surface', async () => {
    const [design, prompt, tools, studio, mainBotTests] = await Promise.all([
      read('DESIGN.md'),
      read('src/host/session-prompt.ts'),
      read('src/host/main-tools.ts'),
      read('src/host/studio.ts'),
      read('test/main-bot.test.ts'),
    ]);
    expect(design).toContain('执行中补充要求（v0.17.0，无新增视觉层）');
    expect(design).toContain('当前视觉证据仍为 `v016-manifest.json`');
    expect(design).toContain('不修改 `creation.brief`，不新建 job 或 approval');
    expect(prompt).toContain('作为中途引导追加到同一个执行会话');
    expect(tools).toContain('execution 任务为 running/waiting 时，Host 会把补充要求作为 steer');
    expect(studio).toContain('job.status !== \'running\' && job.status !== \'waiting\'');
    expect(mainBotTests).toContain('steers post-execution requirements into the same execution session');
  });

  it('v0.18.0 removes Platform as a first-class concept and keeps format presets as optional Skills', async () => {
    const [types, schemas, actionSchemas, dbSchema, db, studio, seed, prompt, factory, clientTypes, pagesCreate, pagesStudio, kit, styles, readme, agents, design] = await Promise.all([
      read('src/shared/types.ts'),
      read('src/shared/schemas.ts'),
      read('src/shared/action-schemas.ts'),
      read('src/host/db/schema.ts'),
      read('src/host/db/studio-db.ts'),
      read('src/host/studio.ts'),
      read('src/host/seed.ts'),
      read('src/host/session-prompt.ts'),
      read('src/client/factory.tsx'),
      read('src/client/types.ts'),
      read('src/client/pages-create.tsx'),
      read('src/client/pages-studio.tsx'),
      read('src/client/ui-kit.tsx'),
      read('src/client/styles.ts'),
      read('README.md'),
      read('AGENTS.md'),
      read('DESIGN.md'),
    ]);
    for (const [name, source] of Object.entries({ types, schemas, actionSchemas, dbSchema, db, studio, seed, prompt, factory, clientTypes, pagesCreate, pagesStudio, kit, styles })) {
      expect(source, `${name} should not retain Platform domain identifiers`).not.toMatch(/ChannelPack|channelIds|channelNames|channel\.save|channel\.delete|PlatformsPage|ChannelChip/);
    }
    expect(styles).not.toMatch(/\.cs-channel|\.cs-platformsPage/);
    expect(factory).toContain("const NAV_ITEMS");
    expect(factory).toContain("{ key: 'create', label: '创作'");
    expect(factory).toContain("{ key: 'roles', label: 'Bot'");
    expect(factory).toContain("{ key: 'skills', label: 'Skill'");
    expect(factory).not.toContain("key: 'platforms'");
    expect(clientTypes).not.toContain("'platforms'");
    expect(db).toContain('export const STUDIO_SCHEMA_VERSION = 3;');
    expect(dbSchema).not.toContain('channels');
    expect(studio).not.toMatch(/channel\.save|channel\.delete/);
    expect(seed).toContain("'xiaohongshu-note-format'");
    expect(seed).toContain("'x-thread-format'");
    expect(seed).toContain("'bilibili-video-plan'");
    expect(seed).not.toContain('builtinChannels');
    expect(prompt).not.toMatch(/平台|渠道/);
    expect(readme).toContain('v0.18.1');
    expect(agents).toContain('## 当前产品（v0.18.1）');
    expect(design).toContain('v0.18.1');
    expect(design).toContain('格式 Skill（v0.18.0 取代平台）');
    expect(design).toContain('全局三个入口：创作、Bot、Skill');
    const [pkg, zh, en, detailZh, detailEn] = await Promise.all([
      read('package.json'),
      read('locale/zh.json'),
      read('locale/en.json'),
      read('docs/DETAIL.zh.md'),
      read('docs/DETAIL.md'),
    ]);
    expect(pkg).toContain('"version": "0.18.1"');
    expect(pkg).not.toContain('平台');
    expect(`${zh}\n${en}\n${detailZh}\n${detailEn}`).not.toMatch(/平台|platform/i);
  });

  it('v0.17.3 keeps the artifact preview download on a full labeled button footprint', async () => {
    const [design, pages, styles, artifactsTests] = await Promise.all([
      read('DESIGN.md'),
      read('src/client/pages-create.tsx'),
      read('src/client/styles.ts'),
      read('test/client-conversation-artifacts.test.tsx'),
    ]);
    expect(design).toContain('文件预览弹窗动作对齐（v0.17.3）');
    expect(design).toContain('.cs-artifactPreviewDownload');
    expect(pages).toContain('<ButtonLink');
    expect(pages).toContain('className="cs-artifactPreviewDownload"');
    expect(pages).toContain('icon="download"');
    expect(pages).toContain('下载文件');
    expect(pages).not.toContain('cs-btn cs-artifactPreviewDownload');
    for (const css of [
      '.cs-shell .cs-artifactPreviewDownload { flex: 0 0 auto; }',
      '.cs-shell .cs-artifactDownload { display: inline-grid; flex: 0 0 auto; place-items: center; width: 30px; height: 30px;',
    ]) {
      expect(styles).toContain(css);
    }
    expect(artifactsTests).toContain("expect(link.classList.contains('cs-btn')).toBe(true);");
    expect(artifactsTests).toContain("expect(link.classList.contains('cs-artifactPreviewDownload')).toBe(true);");
    expect(artifactsTests).toContain("expect(link.classList.contains('cs-artifactDownload')).toBe(false);");
  });
});
