import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative: string) => readFileSync(path.join(root, relative), 'utf8');

describe('v0.22 Bot 直聊与创作页 design contract', () => {
  it('ships v0.28.5 metadata and documents the direct-chat model as current behavior', () => {
    const pkg = JSON.parse(read('package.json'));
    expect(pkg.version).toBe('0.28.5');
    expect(pkg.description).toContain('Bot');
    expect(pkg.description).not.toMatch(/主 Bot|子 Bot/);
    expect(read('DESIGN.md')).toMatch(/^version: 0\.27\.0$/m);
    for (const file of ['README.md', 'DESIGN.md', 'AGENTS.md', 'docs/USAGE.md']) {
      expect(read(file), `${file} should name the current model`).toContain('Bot 直聊');
    }
    expect(existsSync(path.join(root, 'docs/MAIN-BOT.md'))).toBe(false);
    expect(existsSync(path.join(root, 'docs/MULTI-TASK.md'))).toBe(false);
  });

  it('keeps README and AGENTS as current-state docs and release history in CHANGELOG', () => {
    const pkg = JSON.parse(read('package.json'));
    const readme = read('README.md');
    const agents = read('AGENTS.md');
    const changelog = read('docs/CHANGELOG.md');
    expect(readme).toContain('Bot 直聊');
    expect(readme).toContain('docs/COMPONENTS.md');
    expect(readme).toContain('docs/CHANGELOG.md');
    expect(readme).not.toMatch(/^#{2,3} v\d+\.\d+/m);
    expect(readme).not.toContain('发展记录');
    expect(agents).toContain('Bot 直聊');
    expect(agents).toContain('docs/COMPONENTS.md');
    expect(agents).toContain('src/client/ui-kit.tsx');
    expect(agents).toContain('README.md 是产品入口文档，不是 release log');
    expect(agents).toContain('AGENTS.md 是稳定的当前工作指南，不是迭代记录');
    expect(agents).toContain('docs/CHANGELOG.md');
    expect(agents).not.toMatch(/^#{2,3} v\d+\.\d+/m);
    expect(agents).not.toMatch(/^\*\*v\d+\.\d+\.\d+/m);
    const headings = [...changelog.matchAll(/^## (v\d+\.\d+\.\d+)/gm)].map(match => match[1]);
    expect(headings[0]).toBe('v' + pkg.version);
    expect(changelog).toContain('[README](../README.md)');
  });

  it('uses SQLite schema v6 with the five direct-chat tables and legacy migrations', () => {
    const database = read('src/host/db/studio-db.ts');
    expect(database).toContain('export const STUDIO_SCHEMA_VERSION = 6');
    expect(database).toContain('migrateLegacy');
    expect(database).toContain("ADD COLUMN runtime TEXT");
    expect(database).toContain("ADD COLUMN runtime_config TEXT");
    const schema = read('src/host/db/schema.ts');
    for (const table of ['bots', 'skills', 'creations', 'conversations', 'pending_attachments']) {
      expect(schema).toContain(`sqliteTable('${table}'`);
    }
    for (const retired of ['main_bots', 'main_conversations', 'main_jobs', 'main_approvals', 'creation_drafts']) {
      expect(schema).not.toContain(`sqliteTable('${retired}'`);
    }
  });

  it('removes the retired Main/Sub Bot modules, types, actions and chat projection', () => {
    for (const file of ['src/host/main-tools.ts', 'src/client/pages-main.tsx', 'src/client/main-chat.ts']) {
      expect(existsSync(path.join(root, file)), `${file} should stay deleted`).toBe(false);
    }
    const types = read('src/shared/types.ts');
    expect(types).toMatch(/export interface Conversation \{[\s\S]*?botId: string \| null;[\s\S]*?sessionId: string;/);
    expect(types).toMatch(/export interface CreationRecord \{[\s\S]*?conversationId: string;[\s\S]*?brief: TaskBrief \| null;/);
    for (const retired of ['MainConversation', 'MainJob', 'MainApproval', 'CreationDraft', 'MainBot']) {
      expect(types).not.toMatch(new RegExp(`export (interface|type) ${retired}\\b`));
    }
    const actions = read('src/shared/action-schemas.ts');
    for (const action of [
      'conversation.create', 'conversation.select', 'conversation.bot.set', 'conversation.model.set', 'conversation.chat',
      'conversation.rename', 'conversation.archive', 'conversation.restore', 'conversation.delete',
      'brief.submit', 'creation.execute', 'execution.complete',
    ]) {
      expect(actions).toContain(`'${action}'`);
    }
    for (const retired of [
      'main.chat', 'main.conversation.create', 'main.approval.decide', 'main.task.start', 'main.task.revise',
      'creation.start', 'creation.draft.save', 'attachment.list', 'attachment.get',
    ]) {
      expect(actions).not.toContain(`'${retired}'`);
    }
    expect(actions).not.toMatch(/'main\./);
    const chat = read('src/client/chat-messages.ts');
    expect(chat).toContain('export function chatMessages');
    expect(chat).not.toContain('buildMainComposerMessage');
  });

  it('registers only Skill-save, brief-save, execution-complete and media tools', () => {
    const index = read('src/index.ts');
    const body = index.slice(index.indexOf('export function createCreatorStudioTools'), index.indexOf('/** True only'));
    for (const tool of ['createSkillSaveTool', 'createBriefSaveTool', 'createExecutionCompleteTool', '...createMediaTools']) {
      expect(body).toContain(tool);
    }
    expect(body).not.toMatch(/main|MainTool|createMain/);
    expect(index).not.toMatch(/creator_studio_main_/);
  });

  it('keeps one compact composer and the conversation-bound review / lifecycle affordances', () => {
    const page = read('src/client/pages-create.tsx');
    expect(page.match(/\bonSubmit=\{sendMessage\}/g)).toHaveLength(1);
    expect(page).toContain('aria-label="给 Bot 发消息"');
    expect(page).toContain('aria-label="选择 Bot"');
    expect(page).toContain('请先选择 Bot 再发送消息。');
    expect(page).toContain('aria-label="给 Bot 的消息输入"');
    expect(page).toContain('审阅并开始');
    expect(page).toContain('任务书标题');
    expect(page).toContain('归档对话：');
    expect(page).toContain('删除这段对话？');
    expect(page).toContain('DSH 原生会话和附件不会被删除');
    expect(page).toContain('一段对话固定一个 Bot');
    expect(page).toMatch(/<Drawer[\s\S]*对话状态/);
    expect(page).not.toMatch(/MainModelPicker|MainQuestionDialog|主 Bot|子 Bot|工作台/);
    expect(page).not.toContain('creationDraft');
    expect(page).toContain('ConversationModelPicker');
    expect(page).toContain('Bot 绑定的 Skill');
    const picker = read('src/client/composer-model-picker.tsx');
    expect(picker).toContain("'conversation.model.set'");
    expect(picker).toContain('本次会话模型');
    expect(picker).toContain('使用 Bot 默认');
  });

  it('puts title and context above the stream, moves tasks behind a header entry, and quiets assistant messages', () => {
    const page = read('src/client/pages-create.tsx');
    const css = read('src/client/styles.ts');
    const header = page.slice(page.indexOf('<header className="cs-createTop"'), page.indexOf('</header>'));
    expect(header).toContain('cs-createTitleRow');
    expect(header).toContain('cs-createEyebrow');
    expect(header).toContain('cs-createContext');
    expect(header).toContain('cs-botPicker');
    expect(header).toContain('ConversationModelPicker');
    expect(header).toContain('cs-contextSkillSummary');
    expect(header).toContain('cs-contextSkillPanel');
    expect(header).toContain('setTaskDrawerOpen(true)');
    expect(header).toContain('cs-taskEntryMeta');
    expect(page).not.toContain('cs-composerContext');
    const composer = page.slice(page.indexOf('<form\n              className={`cs-composer'), page.indexOf('</form>', page.indexOf('<form\n              className={`cs-composer')));
    expect(composer).not.toContain('ConversationModelPicker');
    expect(composer).not.toContain('cs-botPicker');
    expect(composer).not.toContain('cs-composerSkill');
    expect(composer).toContain('cs-composerInput');
    expect(composer).toContain('cs-composerActions');
    expect(composer).toContain('cs-composerStop');
    expect(page).toContain('stopVisible');
    expect(composer).toContain('primaryStop');
    expect(composer).toContain('secondaryStop');
    const logStart = page.indexOf('aria-label="Bot 消息"');
    const formStart = page.indexOf('onSubmit={sendMessage}', logStart);
    const mainStart = page.indexOf('className={`cs-mainChat');
    const taskDrawerStart = page.indexOf('<Drawer title="任务与交付"');
    const taskPanelStart = page.indexOf('<ConversationTaskPanel', taskDrawerStart);
    expect(formStart).toBeGreaterThan(logStart);
    expect(taskDrawerStart).toBeGreaterThan(mainStart);
    expect(taskPanelStart).toBeGreaterThan(taskDrawerStart);
    expect(page.slice(mainStart, taskDrawerStart)).not.toContain('<ConversationTaskPanel');
    const remoteCreate = read('src/client/remote/create-page.tsx');
    expect(remoteCreate).toContain('chatWindow.running === true');
    expect(remoteCreate).toContain('showQueueClear');
    expect(remoteCreate).toContain('cs-remoteQueueDock');
    expect(remoteCreate).not.toContain('>立即追加</Button>');
    expect(remoteCreate).not.toContain('>移除</Button>');
    expect(css).toContain('.cs-remoteQueueDock .cs-iconButton');
    expect(remoteCreate).toContain('updateQueueItem');
    expect(remoteCreate).toContain('立即追加');
    expect(remoteCreate).toContain('cs-composerAbandon');
    const remoteConfig = read('src/client/remote/config-page.tsx');
    expect(remoteConfig).toContain('cs-remoteTechInfo');
    expect(remoteConfig).not.toContain('cs-remoteConfigDetails');
    expect(read('src/client/remote/styles.ts')).toContain('.cs-remoteTechInfoCard');
    expect(css).toContain('cs-composerStop--primary');
    expect(css).toMatch(/\.cs-shell \.cs-chatMsg--assistant \.cs-chatBubble \{[^}]*border: 0/);
    expect(page).not.toContain('cs-chatMsg--continued');
    expect(css).not.toContain('cs-chatMsg--continued');
    expect(css).toMatch(/\.cs-shell \.cs-mainChatLog \{[^}]*overflow-x: hidden/);
    expect(css).toMatch(/\.cs-shell \.cs-taskPanel \{[^}]*flex: 0 0 auto/);
    expect(css).toMatch(/\.cs-shell \.cs-taskPanel \{[^}]*width: 100%/);
    expect(css).toMatch(/\.cs-shell \.cs-taskEntryMeta \{[^}]*color: var\(--cs-muted\)/);
    expect(css).toMatch(/\.cs-shell \.cs-createTitle \{[^}]*font-size: 24px/);
    expect(css).toContain('.cs-shell .cs-createHeading { display: contents; }');
    expect(css).toMatch(/\.cs-shell \.cs-createTitleRow \{[^}]*order: 1/);
    expect(css).toMatch(/\.cs-shell \.cs-createContext \{[^}]*order: 3/);
    expect(css).toMatch(/\.cs-shell \.cs-createContext \{[^}]*flex: 1 0 100%/);
    expect(css).toMatch(/\.cs-shell \.cs-createContext \{[^}]*flex-wrap: wrap/);
    expect(css).toMatch(/\.cs-shell \.cs-createContext \{[^}]*gap: 6px/);
    expect(css).not.toContain('@media (min-width: 1800px)');
    expect(css).toMatch(/\.cs-shell \.cs-createTopActions \{[^}]*order: 2/);
    expect(css).toMatch(/\.cs-shell \.cs-createContext \{[^}]*border: 0/);
    expect(css).toMatch(/\.cs-shell \.cs-createContext > \* \{[^}]*border: 1px solid/);
    expect(css).toMatch(/\.cs-shell \.cs-createContext > \* \{[^}]*border-radius: 999px/);
    expect(css).not.toContain('.cs-createContext > *:first-child');
    expect(read('src/client/work-location.tsx')).toContain('cs-workLocationTriggerLabel');
    expect(read('src/client/remote/create-page.tsx')).toContain('name="settings"');
    expect(css).toContain('.cs-taskEntryMeta--success');
    expect(css).toMatch(/\.cs-shell \.cs-deliverablesBody \{[^}]*max-height:[^}]*overflow-y: auto/);
    expect(css).toMatch(/\.cs-shell \.cs-drawerBody \.cs-taskCard--deliverablesOpen \.cs-deliverablesBody \{[^}]*max-height: none/);
    expect(css).toMatch(/\.cs-shell \.cs-chatComposer \.cs-composerInput \{[^}]*resize: none/);
    expect(css).toContain('.cs-shell .cs-deliverablesToggle');
  });

  it('pins the warm-paper rail and the Bot picker to shared design tokens and kit primitives', () => {
    const css = read('src/client/styles.ts');
    expect(css).toContain('--cs-chat-rail: 960px');
    expect(css).toMatch(/\.cs-shell \.cs-chatComposer \{[^}]*max-width: var\(--cs-chat-rail\)/);
    for (const selector of ['.cs-shell .cs-botPicker', '.cs-shell .cs-botSelect', '.cs-shell .cs-botSelect--missing', '.cs-shell .cs-botPrompt']) {
      expect(css).toContain(selector);
    }
    for (const selector of [
      '.cs-shell .cs-createContext', '.cs-shell .cs-contextSkillDetails', '.cs-shell .cs-contextSkillPanel',
      '.cs-shell .cs-composerModelPicker', '.cs-shell .cs-composerModelMenu',
    ]) {
      expect(css).toContain(selector);
    }
    const page = read('src/client/pages-create.tsx');
    expect(page).toMatch(/const \{[\s\S]*?Drawer, Modal,[\s\S]*?Select, SegmentedControl, InlineError, ConfirmDialog/);
    expect(page).toContain('<ConfirmDialog');
    expect(page).toContain('<Drawer');
    expect(page).toContain('<Modal');
    expect(page).toContain('<Markdown');
    const markdown = read('src/client/markdown.ts');
    expect(markdown).toContain('safeMarkdownImageUrl');
    expect(markdown).toContain('AUTOLINK_RE');
    expect(read('src/client/ui-kit.tsx')).toContain('cs-mdFigure');
    expect(read('src/client/ui-kit.tsx')).toContain('referrerPolicy="no-referrer"');
    expect(css).toContain('.cs-mdFigure');
    expect(css).toContain('.cs-chatImage');
  });
});
