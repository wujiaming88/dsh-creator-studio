import { describe, expect, it } from 'vitest';
import { crc32 } from 'node:zlib';
import { buildZip } from '../src/host/publish-archive';

function entriesOf(bytes: Buffer) {
  const entries: Array<{ name: string; data: Buffer; crc: number; offset: number; date: number; time: number; flags: number }> = [];
  let offset = 0;
  while (bytes.readUInt32LE(offset) === 0x04034b50) {
    const flags = bytes.readUInt16LE(offset + 6);
    const time = bytes.readUInt16LE(offset + 10);
    const date = bytes.readUInt16LE(offset + 12);
    const checksum = bytes.readUInt32LE(offset + 14);
    const size = bytes.readUInt32LE(offset + 18);
    const nameLength = bytes.readUInt16LE(offset + 26);
    const extraLength = bytes.readUInt16LE(offset + 28);
    const name = bytes.subarray(offset + 30, offset + 30 + nameLength).toString('utf8');
    const start = offset + 30 + nameLength + extraLength;
    entries.push({ name, data: bytes.subarray(start, start + size), crc: checksum, offset, date, time, flags });
    offset = start + size;
  }
  return { entries, centralOffset: offset };
}

describe('publish archive ZIP writer', () => {
  it('writes stored UTF-8 entries with CRC, sizes, central directory and end record', () => {
    const bytes = buildZip([
      { name: 'export_test-manifest.txt', data: Buffer.from('发布清单\n素材：封面.png（图像）', 'utf8') },
      { name: 'export_test-xiaohongshu.txt', data: Buffer.from('【标题】\n测试', 'utf8') },
      { name: 'export_test-xiaohongshu-01-封面.png', data: Buffer.from([137, 80, 78, 71, 0, 255, 1]) },
    ], '2026-01-02T03:04:05.000Z');
    expect(bytes.readUInt32LE(0)).toBe(0x04034b50);
    const { entries, centralOffset } = entriesOf(bytes);
    expect(entries.map(item => item.name)).toEqual([
      'export_test-manifest.txt',
      'export_test-xiaohongshu.txt',
      'export_test-xiaohongshu-01-封面.png',
    ]);
    for (const entry of entries) {
      expect(entry.flags & 0x0800).toBe(0x0800);
      expect(entry.crc).toBe(crc32(entry.data) >>> 0);
    }
    expect(entries[2].data).toEqual(Buffer.from([137, 80, 78, 71, 0, 255, 1]));
    expect(bytes.readUInt32LE(centralOffset)).toBe(0x02014b50);
    expect(bytes.readUInt16LE(centralOffset + 8)).toBe(0x0800);
    expect(bytes.readUInt32LE(centralOffset + 42)).toBe(0);
    const secondCentral = centralOffset + 46 + Buffer.byteLength(entries[0].name, 'utf8');
    expect(bytes.readUInt32LE(secondCentral)).toBe(0x02014b50);
    expect(bytes.readUInt32LE(secondCentral + 42)).toBe(entries[1].offset);
    const end = bytes.length - 22;
    expect(bytes.readUInt32LE(end)).toBe(0x06054b50);
    expect(bytes.readUInt16LE(end + 8)).toBe(3);
    expect(bytes.readUInt16LE(end + 10)).toBe(3);
    expect(bytes.readUInt32LE(end + 16)).toBe(centralOffset);
    expect(bytes.readUInt16LE(end + 20)).toBe(0);
  });

  it('is deterministic for one timestamp and clamps unusable dates', () => {
    const entries = [{ name: 'a.txt', data: Buffer.from('a') }, { name: 'b.txt', data: Buffer.from('b') }];
    expect(buildZip(entries, '2026-01-02T03:04:05.000Z')).toEqual(buildZip(entries, '2026-01-02T03:04:05.000Z'));
    const invalid = entriesOf(buildZip([], 'not-a-date'));
    expect(invalid.entries).toEqual([]);
    const early = entriesOf(buildZip([{ name: 'early.txt', data: Buffer.from('x') }], '1970-01-01T00:00:00.000Z'));
    expect(early.entries[0].date).toBe((1980 - 1980) << 9 | 1 << 5 | 1);
    expect(early.entries[0].time).toBe(0);
  });

  it('rejects empty, unsafe and duplicate names', () => {
    for (const name of ['', '/absolute.txt', '../escape.txt', 'nested/../escape.txt', 'nested\\escape.txt']) {
      expect(() => buildZip([{ name, data: Buffer.from('x') }], '2026-01-02T03:04:05.000Z')).toThrow('不安全的归档路径');
    }
    expect(() => buildZip([
      { name: 'same.txt', data: Buffer.from('a') },
      { name: 'same.txt', data: Buffer.from('b') },
    ], '2026-01-02T03:04:05.000Z')).toThrow('归档内有重名文件');
  });
});
