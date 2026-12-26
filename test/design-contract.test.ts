import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relative: string) => readFileSync(path.join(root, relative), 'utf8');

describe('v0.20 Bot 直聊 design contract', () => {
  it('ships v0.20.0 metadata and documents the direct-chat model as current behavior', () => {
    const pkg = JSON.parse(read('package.json'));
    expect(pkg.version).toBe('0.20.0');
    expect(pkg.description).toContain('Bot');
    expect(pkg.description).not.toMatch(/主 Bot|子 Bot/);
    expect(read('DESIGN.md')).toMatch(/^version: 0\.20\.0$/m);
    for (const file of ['README.md', 'DESIGN.md', 'AGENTS.md', 'docs/USAGE.md']) {
      expect(read(file), `${file} should name the current model`).toContain('Bot 直聊');
    }
    expect(existsSync(path.join(root, 'docs/MAIN-BOT.md'))).toBe(false);
    expect(existsSync(path.join(root, 'docs/MULTI-TASK.md'))).toBe(false);
  });

  it('uses SQLite schema v5 with the five direct-chat tables and a v4 migration', () => {
    const database = read('src/host/db/studio-db.ts');
    expect(database).toContain('export const STUDIO_SCHEMA_VERSION = 5');
    expect(database).toContain('migrateV4ToV5');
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

  it('keeps one composer with the Bot picked there, and the conversation-bound review / lifecycle affordances', () => {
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

  it('pins the warm-paper rail and the Bot picker to shared design tokens and kit primitives', () => {
    const css = read('src/client/styles.ts');
    expect(css).toContain('--cs-chat-rail: 960px');
    expect(css).toMatch(/\.cs-shell \.cs-chatComposer \{[^}]*max-width: var\(--cs-chat-rail\)/);
    for (const selector of ['.cs-shell .cs-botPicker', '.cs-shell .cs-botSelect', '.cs-shell .cs-botSelect--missing', '.cs-shell .cs-botPrompt']) {
      expect(css).toContain(selector);
    }
    for (const selector of ['.cs-shell .cs-composerContext', '.cs-shell .cs-composerModelPicker', '.cs-shell .cs-composerModelMenu']) {
      expect(css).toContain(selector);
    }
    const page = read('src/client/pages-create.tsx');
    expect(page).toMatch(/const \{[\s\S]*?Drawer, Modal,[\s\S]*?Select, SegmentedControl, InlineError, ConfirmDialog/);
    expect(page).toContain('<ConfirmDialog');
    expect(page).toContain('<Drawer');
    expect(page).toContain('<Modal');
    expect(page).toContain('<Markdown');
  });
});
