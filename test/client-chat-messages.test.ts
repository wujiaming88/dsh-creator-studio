import { describe, expect, it } from 'vitest';
import { chatMessages } from '../src/client/chat-messages';

const event = (type: string, data: any, seq?: number) => ({ type: 'event', event: { type, data, ...(seq === undefined ? {} : { seq }) } });

describe('chat event projection', () => {
  it('keeps visible user and assistant text while dropping host-internal and malformed entries', () => {
    expect(chatMessages([
      null, 42, [], { type: 'notice' }, { type: 'event', event: null }, { type: 'event', event: [] },
      event('user/message', { source: { kind: 'user' }, content: [{ type: 'text', text: '你好' }] }, 1),
      event('user/message', { source: { kind: 'creator-studio' }, content: [{ type: 'text', text: '第二条' }] }, 2),
      event('user/message', { source: { kind: 'system' }, content: [{ type: 'text', text: '隐藏通知' }] }, 3),
      event('user/message', { source: { kind: 'user' }, content: [{ type: 'text', text: '[用户已确认任务书，开始执行]\n读取文件' }] }, 4),
      event('user/message', { content: [{ type: 'text', text: '没有 source 也能显示' }] }, 5),
      event('user/message', { source: { kind: 'user' }, content: [{ type: 'text', text: '   ' }] }, 6),
      event('user/message', { source: { kind: 'user' }, content: 'not-blocks' }, 7),
      event('assistant/message', { message: { content: [{ type: 'reasoning', text: '思考' }, { type: 'text', text: '第一段' }, { type: 'text', text: '继续' }] } }),
      event('assistant/message', { message: { content: [] } }, 9),
      event('assistant/message', { message: null }, 10),
    ])).toEqual([
      { key: 'user-1', role: 'user', text: '你好', attachments: [] },
      { key: 'user-2', role: 'user', text: '第二条', attachments: [] },
      { key: 'user-5', role: 'user', text: '没有 source 也能显示', attachments: [] },
      { key: 'assistant-3', role: 'assistant', text: '第一段\n继续', attachments: [] },
    ]);
  });

  it('extracts image and file attachments with readable name fallbacks', () => {
    const entries = [
      event('user/message', {
        source: { kind: 'user' },
        content: [
          { type: 'text', text: '带附件' },
          { type: 'image', attachment: { name: '  参考图.png  ' } },
          { type: 'file', attachment: { name: '  资料.pdf ' } },
          { type: 'image', attachment: { name: '   ' } },
          { type: 'file', attachment: {} },
          { type: 'image' },
          { type: 'reasoning', text: '忽略' },
          { type: 'text', text: 42 },
        ],
      }, 11),
      event('user/message', { source: { kind: 'user' }, content: [{ type: 'file', attachment: { name: 1 } }, { type: 'text', text: '无附件名' }] }, 12),
      event('assistant/message', { message: { content: [{ type: 'image', attachment: { name: 'assistant 图' } }, { type: 'text', text: '回复' }] } }, 13),
    ];
    expect(chatMessages(entries)).toEqual([
      {
        key: 'user-11', role: 'user', text: '带附件',
        attachments: [
          { name: '参考图.png', kind: 'image' },
          { name: '资料.pdf', kind: 'file' },
          { name: '图片', kind: 'image' },
          { name: '附件', kind: 'file' },
          { name: '图片', kind: 'image' },
        ],
      },
      { key: 'user-12', role: 'user', text: '无附件名', attachments: [{ name: '附件', kind: 'file' }] },
      { key: 'assistant-13', role: 'assistant', text: '回复', attachments: [{ name: 'assistant 图', kind: 'image' }] },
    ]);
    expect(chatMessages([])).toEqual([]);
  });

  it('keeps assistant image attachments and extracts only safe image URLs', () => {
    const entries = [
      event('assistant/message', {
        message: {
          content: [
            { type: 'text', text: '图在这里' },
            { type: 'image', attachment: { name: '结果.png' }, url: 'https://example.com/result.png' },
            { type: 'image', attachment: { name: '坏图.png' }, url: 'javascript:alert(1)' },
            { type: 'image', attachment: { name: '相对图.png' }, src: '/local/a.png' },
            { type: 'file', attachment: { name: '资料.pdf' }, url: 'https://example.com/a.pdf' },
          ],
        },
      }, 21),
    ];
    expect(chatMessages(entries)).toEqual([
      {
        key: 'assistant-21', role: 'assistant', text: '图在这里',
        attachments: [
          { name: '结果.png', kind: 'image', src: 'https://example.com/result.png' },
          { name: '坏图.png', kind: 'image' },
          { name: '相对图.png', kind: 'image' },
          { name: '资料.pdf', kind: 'file' },
        ],
      },
    ]);
  });
});
