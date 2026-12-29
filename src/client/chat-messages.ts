/** Pure helpers that project DSH conversation events into the 雕龙阁 view. */

import { safeMarkdownImageUrl } from './markdown';

export interface ChatAttachmentView {
  name: string;
  kind: 'image' | 'file';
  /** Only explicit safe http(s) image URLs become previews; metadata-only images stay chips. */
  src?: string;
}

export interface ChatMessage {
  key: string;
  /** DSH message identity for user messages; used to reconcile pending steering. */
  id?: string;
  role: 'user' | 'assistant';
  /** Plain text blocks only; reasoning and tool calls stay in the native DSH session. */
  text: string;
  attachments: ChatAttachmentView[];
}

const INTERNAL_PROMPT_PREFIXES = ['[用户已确认任务书，开始执行]'];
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

function attachmentsFromBlocks(blocks: unknown): ChatAttachmentView[] {
  const attachments: ChatAttachmentView[] = [];
  for (const block of contentBlocks(blocks)) {
    const item = record(block);
    if (item.type !== 'image' && item.type !== 'file') continue;
    const attachment = record(item.attachment);
    const name = typeof attachment.name === 'string' && attachment.name.trim()
      ? attachment.name.trim()
      : item.type === 'image' ? '图片' : '附件';
    const rawSrc = item.url ?? item.src ?? attachment.url ?? attachment.src ?? attachment.previewUrl;
    const src = item.type === 'image' && typeof rawSrc === 'string' ? safeMarkdownImageUrl(rawSrc) : null;
    attachments.push({ name, kind: item.type, ...(src ? { src } : {}) });
  }
  return attachments;
}

/**
 * Keep only visible conversation messages. Host notices, the injected first
 * greeting and MemOS context are model-facing messages, not user bubbles.
 */
export function chatMessages(entries: readonly unknown[]): ChatMessage[] {
  const messages: ChatMessage[] = [];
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
        ...(typeof data.id === 'string' && data.id ? { id: data.id } : {}),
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
        attachments: attachmentsFromBlocks(content),
      });
    }
  }
  return messages;
}
