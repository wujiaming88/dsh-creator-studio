import { describe, expect, it } from 'vitest';
import {
  buildContent,
  charCount,
  clip,
  countErrors,
  countWarnings,
  evaluateProject,
  firstSentence,
  linesOf,
} from '../src/host/generator';
import { builtinChannels } from '../src/host/seed';
import type { ChannelPack, Project } from '../src/shared/types';

function makeIds() {
  let seq = 0;
  return (prefix: string) => `${prefix}_${++seq}`;
}

function validProject(channels = builtinChannels(), channelIds = ['xiaohongshu', 'x', 'bilibili']): Project {
  const now = '2026-01-02T03:04:05.000Z';
  const built = buildContent({
    title: '一篇可以执行的内容',
    brief: '从真实问题出发，讲清楚一个可以马上验证的方法。',
    angle: '先把场景写清楚，再谈工具。',
    channelIds,
    channels,
    now,
    makeId: makeIds(),
  });
  return {
    id: 'prj_test',
    title: '一篇可以执行的内容',
    brief: '从真实问题出发，讲清楚一个可以马上验证的方法。',
    angle: '先把场景写清楚，再谈工具。',
    channelIds,
    status: 'in_review',
    createdAt: now,
    updatedAt: now,
    master: built.master,
    variants: built.variants,
    review: null,
    approval: null,
  };
}

describe('text helpers', () => {
  it('counts unicode characters and clips safely', () => {
    expect(charCount('你好🙂')).toBe(3);
    expect(clip('你好🙂世界', 4)).toBe('你好🙂…');
    expect(clip('短句', 4)).toBe('短句');
    expect(clip('短句', 0)).toBe('');
    expect(firstSentence('第一句。第二句！第三句', 20)).toBe('第一句');
    expect(firstSentence('  ', 20)).toBe('');
    expect(firstSentence('没有标点的一整句话', 5)).toBe('没有标点…');
    expect(linesOf(' 第一段\n\n第二段 \n第三段 ')).toEqual(['第一段', '第二段', '第三段']);
  });
});

describe('buildContent', () => {
  it('builds all three channels with valid limits and source cards', () => {
    const channels = builtinChannels();
    const content = buildContent({
      title: '一篇可以执行的内容',
      brief: '从真实问题出发。第二个句子。',
      angle: '先把场景写清楚。',
      channelIds: ['xiaohongshu', 'x', 'bilibili'],
      channels,
      now: '2026-01-02T03:04:05.000Z',
      makeId: makeIds(),
    });
    expect(content.master.thesis).toContain('先把场景写清楚');
    expect(content.master.sources).toHaveLength(1);
    expect(content.master.sources[0].title).toBe('项目简报');
    expect(content.variants.map(item => item.channelId)).toEqual(['xiaohongshu', 'x', 'bilibili']);
    for (const variant of content.variants) {
      const channel = channels.find(item => item.id === variant.channelId)!;
      expect(charCount(variant.title)).toBeLessThanOrEqual(channel.maxTitle);
      expect(charCount(variant.body)).toBeGreaterThanOrEqual(channel.minBody);
      expect(charCount(variant.body)).toBeLessThanOrEqual(channel.maxBody);
      expect(variant.hashtags.length).toBeGreaterThanOrEqual(channel.minHashtags);
    }
    expect(content.variants[0].hashtags).toHaveLength(3);
    expect(content.variants[1].hashtags?.length).toBe(2);
    expect(content.variants[2].hashtags).toEqual([]);
  });

  it('falls back for empty input and handles unknown channels and url sources', () => {
    const channels = builtinChannels();
    const content = buildContent({
      title: '',
      brief: '参考 https://a.example/1 和 https://b.example/2 以及 https://c.example/3 还有 https://d.example/4',
      angle: '',
      channelIds: ['unknown', 'xiaohongshu'],
      channels,
      now: '2026-01-02T03:04:05.000Z',
      makeId: makeIds(),
    });
    expect(content.master.sources).toHaveLength(4);
    expect(content.master.sources.slice(0, 3).map(item => item.url)).toEqual([
      'https://a.example/1',
      'https://b.example/2',
      'https://c.example/3',
    ]);
    expect(content.variants[0].channelId).toBe('unknown');
    expect(content.variants[0].id).toMatch(/^var_/);
    expect(content.master.body).toContain('未命名选题');

    const empty = buildContent({
      title: '',
      brief: '',
      angle: '',
      channelIds: [],
      channels,
      now: '2026-01-02T03:04:05.000Z',
      makeId: makeIds(),
    });
    expect(empty.variants).toEqual([]);
    expect(empty.master.thesis).toContain('未命名选题');
    expect(empty.master.body).toContain('把核心判断');
    expect(empty.master.sources).toHaveLength(1);
  });

  it('pads and clips channels with custom limits', () => {
    const custom: ChannelPack[] = [
      {
        ...builtinChannels()[0],
        id: 'custom-pad',
        maxTitle: 4,
        minBody: 150,
        maxBody: 260,
        minHashtags: 2,
      },
      {
        ...builtinChannels()[0],
        id: 'custom-clip',
        maxTitle: 3,
        minBody: 0,
        maxBody: 20,
        minHashtags: 0,
      },
    ];
    const content = buildContent({
      title: '这是一个很长的标题内容',
      brief: '足够长的简报。',
      angle: '一个判断。',
      channelIds: ['custom-pad', 'custom-clip'],
      channels: custom,
      now: '2026-01-02T03:04:05.000Z',
      makeId: makeIds(),
    });
    expect(charCount(content.variants[0].title)).toBeLessThanOrEqual(4);
    expect(content.variants[0].hashtags).toEqual(['#话题1', '#话题2']);
    expect(charCount(content.variants[0].body)).toBeGreaterThanOrEqual(150);
    expect(charCount(content.variants[0].body)).toBeLessThanOrEqual(260);
    expect(charCount(content.variants[1].body)).toBeLessThanOrEqual(20);
  });

  it('falls back to default limits when channel metadata is missing', () => {
    const now = '2026-01-02T03:04:05.000Z';
    const content = buildContent({
      title: '默认限制测试',
      brief: '没有渠道定义时，也要生成可读的初稿。',
      angle: '',
      channelIds: ['xiaohongshu', 'x', 'bilibili', 'unknown-channel'],
      channels: [],
      now,
      makeId: makeIds(),
    });
    expect(content.variants).toHaveLength(4);
    expect(charCount(content.variants[0].title)).toBeLessThanOrEqual(20);
    expect(charCount(content.variants[1].title)).toBeLessThanOrEqual(80);
    expect(charCount(content.variants[1].body)).toBeLessThanOrEqual(280);
    expect(content.variants[2].title.startsWith('【深度拆解】')).toBe(true);
    expect(charCount(content.variants[2].title)).toBeLessThanOrEqual(80);
    expect(charCount(content.variants[3].title)).toBeLessThanOrEqual(60);
    expect(content.variants[3].title).toBe('默认限制测试');
  });
});

describe('evaluateProject', () => {
  const channels = builtinChannels();

  it('passes a clean project and counts issues with null safety', () => {
    const project = validProject(channels);
    const review = evaluateProject(project, channels, '2026-01-02T03:04:05.000Z');
    expect(review.issues).toEqual([]);
    expect(review.score).toBe(100);
    expect(review.summary).toContain('全部检查通过');
    expect(countErrors(review)).toBe(0);
    expect(countWarnings(review)).toBe(0);
    expect(countErrors(null)).toBe(0);
    expect(countWarnings(null)).toBe(0);
  });

  it('reports missing channels, thesis, body, variants and unknown channels', () => {
    const empty = validProject(channels, []);
    empty.master.thesis = '';
    empty.master.body = '';
    const review = evaluateProject(empty, channels, '2026-01-02T03:04:05.000Z');
    expect(review.issues.map(issue => issue.code)).toEqual(expect.arrayContaining(['missing_channels', 'missing_thesis', 'empty_master']));
    expect(review.score).toBeLessThan(100);

    const unknown = validProject(channels, ['unknown']);
    unknown.variants = [];
    expect(evaluateProject(unknown, channels, '2026-01-02T03:04:05.000Z').issues.map(issue => issue.code)).toContain('unknown_channel');

    const missing = validProject(channels, ['xiaohongshu']);
    missing.variants = [];
    expect(evaluateProject(missing, channels, '2026-01-02T03:04:05.000Z').issues.map(issue => issue.code)).toContain('missing_variant');
  });

  it('reports variant limits and missing content', () => {
    const project = validProject(channels, ['xiaohongshu']);
    const variant = project.variants[0];
    variant.title = '';
    variant.body = '';
    let review = evaluateProject(project, channels, '2026-01-02T03:04:05.000Z');
    expect(review.issues.map(issue => issue.code)).toEqual(expect.arrayContaining(['missing_title', 'empty_variant']));

    variant.title = '长'.repeat(25);
    variant.body = '短';
    variant.hashtags = [];
    review = evaluateProject(project, channels, '2026-01-02T03:04:05.000Z');
    expect(review.issues.map(issue => issue.code)).toEqual(expect.arrayContaining(['title_too_long', 'body_too_short', 'hashtag_too_few']));

    variant.title = '短标题';
    variant.body = '长'.repeat(1001);
    review = evaluateProject(project, channels, '2026-01-02T03:04:05.000Z');
    expect(review.issues.map(issue => issue.code)).toContain('body_too_long');
  });

  it('adds a warning for absolute claims and no sources without adding errors', () => {
    const project = validProject(channels, ['x']);
    const variant = project.variants[0];
    variant.body = `${variant.body} 这个方案绝对有效。`;
    project.master.sources = [];
    const review = evaluateProject(project, channels, '2026-01-02T03:04:05.000Z');
    expect(review.issues.filter(issue => issue.level === 'error')).toEqual([]);
    expect(review.issues.map(issue => issue.code)).toEqual(expect.arrayContaining(['absolute_claim', 'no_sources']));
    expect(review.summary).toContain('提醒');
    expect(review.score).toBe(90);
  });

  it('summarizes hard problems together with warnings', () => {
    const project = validProject(channels, ['xiaohongshu']);
    project.master.thesis = '';
    project.master.body = '';
    project.master.sources = [];
    project.variants[0].body = `${project.variants[0].body} 绝对有效。`;
    const review = evaluateProject(project, channels, '2026-01-02T03:04:05.000Z');
    expect(countErrors(review)).toBeGreaterThan(0);
    expect(countWarnings(review)).toBeGreaterThan(0);
    expect(review.summary).toMatch(/^发现 \d+ 个硬问题、\d+ 个提醒。修改后重新审稿。$/);
  });
});
