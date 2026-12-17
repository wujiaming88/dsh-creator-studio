import { describe, expect, it } from 'vitest';
import { relativeTime } from '../src/client/format';

describe('relativeTime', () => {
  const now = Date.parse('2026-03-10T12:00:00.000Z');
  it('formats recent times and day boundaries in Chinese', () => {
    expect(relativeTime('2026-03-10T11:59:40.000Z', now)).toBe('刚刚');
    expect(relativeTime('2026-03-10T11:55:00.000Z', now)).toBe('5 分钟前');
    expect(relativeTime('2026-03-10T09:00:00.000Z', now)).toBe('3 小时前');
    expect(relativeTime('2026-03-07T11:00:00.000Z', now)).toBe('3 天前');
    expect(relativeTime('2026-03-01T12:00:00.000Z', now)).toBe('3 月 1 日');
  });

  it('returns the input for invalid dates and clamps Future timestamps to just now', () => {
    expect(relativeTime('not-a-date', now)).toBe('not-a-date');
    expect(relativeTime('2026-03-11T00:00:00.000Z', now)).toBe('刚刚');
  });
});
