// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { createClientPlugin } from '../src/client/factory';
import { parseMarkdown, parseMarkdownInline, safeMarkdownImageUrl, safeMarkdownUrl } from '../src/client/markdown';

const ui = createClientPlugin(React);
const C = ui.__components;
afterEach(cleanup);

describe('main-chat Markdown parser', () => {
  it('parses headings, paragraphs, inline emphasis, code spans and links', () => {
    const blocks = parseMarkdown('# 标题\n\n这里有 **加粗**、*斜体*、~~删除~~、`code` 和 [链接](https://example.com/a)。\n第二行');
    expect(blocks[0]).toMatchObject({ type: 'heading', level: 1 });
    expect(blocks[1]).toMatchObject({ type: 'paragraph' });
    const inlines = (blocks[1] as any).inlines;
    expect(inlines.some((node: any) => node.type === 'strong')).toBe(true);
    expect(inlines.some((node: any) => node.type === 'em')).toBe(true);
    expect(inlines.some((node: any) => node.type === 'del')).toBe(true);
    expect(inlines.some((node: any) => node.type === 'code')).toBe(true);
    const link = inlines.find((node: any) => node.type === 'link');
    expect(link).toMatchObject({ href: 'https://example.com/a' });
    const tail = inlines[inlines.length - 1];
    expect(tail.type).toBe('text');
    expect(tail.text).toContain('第二行');
  });

  it('parses lists, ordered starts, task checkboxes, quotes, tables, code fences and rules', () => {
    const blocks = parseMarkdown([
      '- 一项',
      '- [x] 已完成',
      '- [ ] 待办',
      '',
      '1. 第一',
      '2. 第二',
      '',
      '> 引用第一行',
      '> 引用 **第二行**',
      '',
      '| 名称 | 分数 |',
      '| :--- | ---: |',
      '| 甲 | 10 |',
      '| 乙 | 8 |',
      '',
      '```ts',
      'const x = 1;',
      '```',
      '',
      '---',
    ].join('\n'));
    const list = blocks[0] as any;
    expect(list).toMatchObject({ type: 'list', ordered: false });
    expect(list.items.map((item: any) => item.checked)).toEqual([null, true, false]);
    expect(blocks[1]).toMatchObject({ type: 'list', ordered: true, start: 1 });
    expect(blocks[2]).toMatchObject({ type: 'blockquote' });
    const table = blocks[3] as any;
    expect(table).toMatchObject({ type: 'table', align: ['left', 'right'] });
    expect(table.rows).toHaveLength(2);
    expect(blocks[4]).toMatchObject({ type: 'code', lang: 'ts', code: 'const x = 1;' });
    expect(blocks[5]).toEqual({ type: 'rule' });
  });

  it('keeps unclosed fences and literal markers readable instead of dropping content', () => {
    const blocks = parseMarkdown('```\n没有闭合的代码');
    expect(blocks).toEqual([{ type: 'code', lang: '', code: '没有闭合的代码' }]);
    const inlines = parseMarkdownInline('**未闭合 和 *半截');
    expect(inlines.map(node => node.type)).toEqual(['text']);
    expect(inlines[0]).toEqual({ type: 'text', text: '**未闭合 和 *半截' });
  });

  it('only allows explicit http(s) and mailto links', () => {
    expect(safeMarkdownUrl('https://example.com/x')).toBe('https://example.com/x');
    expect(safeMarkdownUrl('http://example.com')).toBe('http://example.com');
    expect(safeMarkdownUrl('mailto:a@example.com')).toBe('mailto:a@example.com');
    for (const unsafe of ['javascript:alert(1)', 'data:text/html,x', 'file:///etc/passwd', 'example.com', '//evil.test', 'java\tscript:alert(1)']) {
      expect(safeMarkdownUrl(unsafe)).toBeNull();
    }
    expect(safeMarkdownImageUrl('https://example.com/a.png')).toBe('https://example.com/a.png');
    expect(safeMarkdownImageUrl('http://example.com/a.png')).toBe('http://example.com/a.png');
    for (const unsafe of ['', 'https://example.com/a\n.png', 'javascript:alert(1)', 'data:image/png;base64,AAAA', 'file:///tmp/a.png', 'mailto:a@example.com', '/local/a.png', '//evil.test/a.png']) {
      expect(safeMarkdownImageUrl(unsafe)).toBeNull();
    }
  });

  it('parses underscore and triple emphasis while leaving intraword underscores literal', () => {
    expect(parseMarkdownInline('_斜体_')).toEqual([{ type: 'em', children: [{ type: 'text', text: '斜体' }] }]);
    expect(parseMarkdownInline('__加粗__')).toEqual([{ type: 'strong', children: [{ type: 'text', text: '加粗' }] }]);
    expect(parseMarkdownInline('***两者***')).toEqual([
      { type: 'strong', children: [{ type: 'em', children: [{ type: 'text', text: '两者' }] }] },
    ]);
    expect(parseMarkdownInline('___两者___')).toEqual([
      { type: 'strong', children: [{ type: 'em', children: [{ type: 'text', text: '两者' }] }] },
    ]);
    expect(parseMarkdownInline('foo_bar_baz')).toEqual([{ type: 'text', text: 'foo_bar_baz' }]);
    expect(parseMarkdownInline('__x__y')).toEqual([{ type: 'text', text: '__x__y' }]);
    const escaped = parseMarkdownInline('**a \\** b**');
    expect(escaped).toHaveLength(1);
    expect(escaped[0].type).toBe('strong');
    expect((escaped[0] as any).children[0].text).toBe('a ** b');
  });

  it('keeps unmatched or malformed markers as readable text', () => {
    expect(parseMarkdownInline('\\*literal\\*')).toEqual([{ type: 'text', text: '*literal*' }]);
    expect(parseMarkdownInline('`unclosed')).toEqual([{ type: 'text', text: '`unclosed' }]);
    expect(parseMarkdownInline('~~unclosed')).toEqual([{ type: 'text', text: '~~unclosed' }]);
    expect(parseMarkdownInline('***unclosed')).toEqual([{ type: 'text', text: '***unclosed' }]);
    expect(parseMarkdownInline('****')).toEqual([{ type: 'text', text: '****' }]);
    expect(parseMarkdownInline('[plain]')).toEqual([{ type: 'text', text: '[plain]' }]);
    expect(parseMarkdownInline('[x](unclosed')).toEqual([{ type: 'text', text: '[x](unclosed' }]);
    expect(parseMarkdownInline('before [x] mid')).toEqual([{ type: 'text', text: 'before [x] mid' }]);
  });

  it('handles empty link labels, images without alt text and escaped link targets', () => {
    const empty = parseMarkdownInline('[](https://example.com/blank) as any');
    expect(empty[0]).toMatchObject({ type: 'link', href: 'https://example.com/blank' });
    expect(empty[0]).toHaveProperty('children');
    const image = parseMarkdownInline('![](https://example.com/image.png)');
    expect(image[0]).toMatchObject({ type: 'image', src: 'https://example.com/image.png', href: 'https://example.com/image.png', alt: '' });
    const unsafeImage = parseMarkdownInline('![危险](javascript:alert(1))');
    expect(unsafeImage[0]).toMatchObject({ type: 'image', src: null, href: null, alt: '危险' });
    const escaped = parseMarkdownInline('[标题](https://example.com/a\\)b)');
    expect(escaped[0]).toMatchObject({ type: 'link', href: 'https://example.com/a\\)b' });
    const label = parseMarkdownInline('[a\\]b](https://example.com/x)');
    expect(label[0]).toMatchObject({ type: 'link', children: [{ type: 'text', text: 'a]b' }] });
  });

  it('parses bare and angle-bracket autolinks, and standalone images as image blocks', () => {
    const inlines = parseMarkdownInline('看 https://example.com/a，以及 <https://example.com/b>');
    expect((inlines.find((node: any) => node.type === 'link' && node.children?.[0]?.text === 'https://example.com/a') as any)?.href).toBe('https://example.com/a');
    expect((inlines.find((node: any) => node.type === 'link' && node.children?.[0]?.text === 'https://example.com/b') as any)?.href).toBe('https://example.com/b');
    expect(parseMarkdown('![架构图](https://example.com/a.png)')).toEqual([
      { type: 'image', src: 'https://example.com/a.png', href: 'https://example.com/a.png', alt: '架构图' },
    ]);
    expect(parseMarkdown('![](https://example.com/a.png)')).toEqual([
      { type: 'image', src: 'https://example.com/a.png', href: 'https://example.com/a.png', alt: '' },
    ]);
    expect(parseMarkdown('![邮件图](mailto:a@example.com)')).toEqual([
      { type: 'image', src: null, href: 'mailto:a@example.com', alt: '邮件图' },
    ]);
    expect(parseMarkdown('![危险](javascript:alert(1))')).toEqual([
      { type: 'image', src: null, href: null, alt: '危险' },
    ]);
    const withText = parseMarkdown('前文 ![小图](https://example.com/b.png) 后文');
    expect(withText[0]).toMatchObject({ type: 'paragraph' });
    expect(parseMarkdownInline('hello')).toEqual([{ type: 'text', text: 'hello' }]);
    expect(parseMarkdownInline('见 https://example.com/a(b) 和 https://example.com/c)')).toMatchObject([
      { type: 'text', text: '见 ' },
      { type: 'link', href: 'https://example.com/a(b)' },
      { type: 'text', text: ' 和 ' },
      { type: 'link', href: 'https://example.com/c' },
      { type: 'text', text: ')' },
    ]);
  });

  it('handles tables without outer pipes, escaped pipes and short rows', () => {
    const blocks = parseMarkdown([
      '左 | 中 | 右',
      ':--- | :---: | ---:',
      'a \\| b | c\\*d | e',
      '只有 | 两格',
      '尾 /* 注释 */ | x\\',
      '',
      'a | b',
      '--- | not-delimiter',
      '',
      'a | b',
    ].join('\n'));
    expect(blocks[0]).toMatchObject({ type: 'table', align: ['left', 'center', 'right'] });
    const table = blocks[0] as any;
    expect(table.rows).toHaveLength(3);
    expect(table.rows[0][0][0].text).toBe('a | b');
    expect(table.rows[0][1][0].text).toBe('c*d');
    expect(table.rows[1][2]).toEqual([]);
    expect(table.rows[2][1][0].text).toBe('x\\');
    expect(blocks[1]).toMatchObject({ type: 'paragraph' });
    expect(blocks[blocks.length - 1]).toMatchObject({ type: 'paragraph' });
  });

  it('handles mixed list kinds and indented continuation lines', () => {
    const blocks = parseMarkdown([
      '1. 第一项',
      '   继续段落',
      '   - 嵌套项',
      '- 后续无序项',
      '  续行内容',
      '- 最后一项',
    ].join('\n'));
    expect(blocks[0]).toMatchObject({ type: 'list', ordered: true, start: 1 });
    expect((blocks[0] as any).items[0].inlines[0].text).toBe('第一项\n继续段落');
    expect(blocks[1]).toMatchObject({ type: 'list', ordered: false });
    expect((blocks[1] as any).items[0].inlines[0].text).toBe('嵌套项');
    expect((blocks[1] as any).items[1].inlines[0].text).toBe('后续无序项\n续行内容');
    expect((blocks[1] as any).items).toHaveLength(3);
  });

  it('tolerates missing source and only-table-like incomplete blocks', () => {
    expect(parseMarkdown(undefined as any)).toEqual([]);
    expect(parseMarkdown('a | b')).toMatchObject([{ type: 'paragraph' }]);
    expect(parseMarkdown('a | b\n--- | ---\n\n')).toMatchObject([{ type: 'table' }]);
  });
});

describe('Markdown reply renderer', () => {
  it('renders headings, formatted text, links, lists, quotes, tables and code blocks as semantic elements', () => {
    const source = [
      '## 这一版怎么改',
      '',
      '先看 **重点** 和 `inline`，还有 [官网](https://example.com/a)。',
      '',
      '- 第一项',
      '- [x] 已完成',
      '',
      '> 一句引用',
      '',
      '| 指标 | 数值 |',
      '| :--- | ---: |',
      '| 速度 | 快 |',
      '',
      '```ts',
      'const answer = 42;',
      '```',
    ].join('\n');
    const { container } = render(<C.Markdown text={source} />);
    expect(screen.getByRole('heading', { level: 3, name: '这一版怎么改' })).toBeTruthy();
    expect(container.querySelector('strong')?.textContent).toBe('重点');
    expect(container.querySelector('code')?.textContent).toBe('inline');
    const link = screen.getByRole('link', { name: '官网' });
    expect(link.getAttribute('href')).toBe('https://example.com/a');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(container.querySelectorAll('ul li')).toHaveLength(2);
    expect(container.querySelector('blockquote')?.textContent).toContain('一句引用');
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: '指标' }).getAttribute('style')).toContain('text-align: left');
    expect(screen.getByRole('cell', { name: '快' }).getAttribute('style')).toContain('text-align: right');
    expect(screen.getByText('ts')).toBeTruthy();
    expect(screen.getByLabelText('ts 代码块').textContent).toBe('const answer = 42;');
  });

  it('never injects HTML or JavaScript links, while rendering explicit safe images without referrer', () => {
    const { container } = render(
      <C.Markdown text={'<script>window.__xss = 1</script>\n\n<img src=x onerror="window.__xss=2">\n\n[危险](javascript:alert(1))\n\n![示意图](https://example.com/a.png)'} />,
    );
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
    expect(container.textContent).toContain('<script>window.__xss = 1</script>');
    expect(container.textContent).toContain('<img src=x onerror="window.__xss=2">');
    expect(screen.getByText('危险')).toBeTruthy();
    const image = screen.getByRole('img', { name: '示意图' });
    expect(image.getAttribute('src')).toBe('https://example.com/a.png');
    expect(image.getAttribute('loading')).toBe('lazy');
    expect(image.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(container.querySelector('img')).toBe(image);
  });

  it('renders standalone images as figures with captions, inline images, and clickable autolinks', () => {
    const { container } = render(
      <C.Markdown text={'![架构图](https://example.com/a.png)\n\n看 https://example.com/b 和 <https://example.com/c>，前文 ![小图](https://example.com/d.png) 后文。'} />,
    );
    expect(container.querySelector('figure.cs-mdFigure figcaption')?.textContent).toBe('架构图');
    expect(screen.getByRole('img', { name: '架构图' }).getAttribute('src')).toBe('https://example.com/a.png');
    expect(screen.getByRole('link', { name: 'https://example.com/b' }).getAttribute('href')).toBe('https://example.com/b');
    expect(screen.getByRole('link', { name: 'https://example.com/c' }).getAttribute('href')).toBe('https://example.com/c');
    expect(container.querySelector('.cs-mdImageWrap img')?.getAttribute('src')).toBe('https://example.com/d.png');
    expect(container.querySelector('figure.cs-mdFigure')?.textContent).toContain('架构图');
    const unsafe = render(<C.Markdown text={'![危险](javascript:alert(1))'} />);
    expect(unsafe.container.querySelector('img')).toBeNull();
    expect(unsafe.container.textContent).toContain('危险');
  });

  it('renders image fallbacks and unlabeled images without leaking unsafe URLs', () => {
    const { container } = render(
      <C.Markdown text={'![](https://example.com/no-alt.png)\n\n![邮件图](mailto:a@example.com)\n\n![危险](javascript:alert(1))\n\n前文 ![内联邮件](mailto:b@example.com) 和 ![内联危险](javascript:alert(2)) 后文'} />,
    );
    expect(container.querySelectorAll('figure.cs-mdFigure')).toHaveLength(1);
    expect(container.querySelector('figure.cs-mdFigure figcaption')).toBeNull();
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(screen.getByRole('link', { name: '邮件图' }).getAttribute('href')).toBe('mailto:a@example.com');
    expect(screen.getByText('危险')).toBeTruthy();
    expect(screen.getByRole('link', { name: '内联邮件' }).getAttribute('href')).toBe('mailto:b@example.com');
    expect(screen.getByText('内联危险')).toBeTruthy();
  });

  it('keeps plain newlines and renders a fallback-friendly empty document', () => {
    const { container, rerender } = render(<C.Markdown text={'第一行\n第二行'} />);
    expect(container.querySelector('p')?.textContent).toBe('第一行\n第二行');
    rerender(<C.Markdown text="" />);
    expect(container.querySelector('.cs-md')).toBeTruthy();
    expect(container.textContent).toBe('');
  });
});
