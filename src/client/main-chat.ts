/** Pure helpers that project DSH main-session events into the 雕龙阁 conversation view. */

export interface MainChatAttachmentView {
  name: string;
  kind: 'image' | 'file';
}

export interface MainChatMessage {
  key: string;
  role: 'user' | 'assistant';
  /** Plain text blocks only; reasoning and tool calls stay in the native DSH session. */
  text: string;
  attachments: MainChatAttachmentView[];
}

const INTERNAL_PROMPT_PREFIXES = ['[雕龙阁主 Bot 启动]', '[雕龙阁任务事件]'];
const VISIBLE_USER_SOURCES = new Set(['user', 'creator-studio']);

function record(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, any> : {};
}

function contentBlocks(value: unknown): any[] {
  return Array.isArray(value) ? value : [];
}

function textFromBlocks(blocks: unknown): string {
  return contentBlocks(blocks)
    .filter(block => record(block).type === 'text' && typeof record(block).text === 'string')
    .map(block => record(block).text as string)
    .join('\n')
    .trim();
}

function attachmentsFromBlocks(blocks: unknown): MainChatAttachmentView[] {
  const attachments: MainChatAttachmentView[] = [];
  for (const block of contentBlocks(blocks)) {
    const item = record(block);
    if (item.type !== 'image' && item.type !== 'file') continue;
    const attachment = record(item.attachment);
    const name = typeof attachment.name === 'string' && attachment.name.trim()
      ? attachment.name.trim()
      : item.type === 'image' ? '图片' : '附件';
    attachments.push({ name, kind: item.type });
  }
  return attachments;
}

/**
 * Keep only visible conversation messages. Host notices, the injected first
 * greeting and MemOS context are model-facing messages, not user bubbles.
 */
export function mainChatMessages(entries: readonly unknown[]): MainChatMessage[] {
  const messages: MainChatMessage[] = [];
  for (const entry of entries) {
    const item = record(entry);
    if (item.type !== 'event') continue;
    const event = record(item.event);
    const seq = typeof event.seq === 'number' ? event.seq : messages.length;
    const data = record(event.data);
    if (event.type === 'user/message') {
      const source = record(data.source);
      if (typeof source.kind === 'string' && !VISIBLE_USER_SOURCES.has(source.kind)) continue;
      const text = textFromBlocks(data.content);
      if (!text || INTERNAL_PROMPT_PREFIXES.some(prefix => text.startsWith(prefix))) continue;
      messages.push({
        key: `user-${seq}`,
        role: 'user',
        text,
        attachments: attachmentsFromBlocks(data.content),
      });
    } else if (event.type === 'assistant/message') {
      const content = record(data.message).content;
      const text = textFromBlocks(content);
      if (!text) continue;
      messages.push({
        key: `assistant-${seq}`,
        role: 'assistant',
        text,
        attachments: [],
      });
    }
  }
  return messages;
}

/**
 * Make the composer's optional Bot / platform choices explicit in the durable
 * user message so the main Bot can obey them without another UI state store.
 */
export function buildMainComposerMessage(
  rawText: string,
  options: { roleName?: string | null; channelNames?: readonly string[] } = {},
): string {
  const text = rawText.trim();
  const parts: string[] = [];
  if (options.roleName?.trim()) parts.push(`Bot：${options.roleName.trim()}`);
  const channels = (options.channelNames ?? []).map(name => name.trim()).filter(Boolean);
  if (channels.length) parts.push(`平台：${channels.join('、')}`);
  if (!parts.length) return text;
  return `【本次指定】${parts.join('；')}\n\n${text}`;
}
