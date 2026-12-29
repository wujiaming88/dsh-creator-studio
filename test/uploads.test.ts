import { afterEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, readdir, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { Readable } from 'node:stream';
import { readUpload, saveUploadStream } from '../src/host/uploads';

const dirs: string[] = [];
afterEach(async () => { await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true }))); });
async function fixture(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'cs-uploads-'));
  dirs.push(dir);
  return dir;
}
const uploadId = (char: string) => `upload-${char.repeat(36)}`;

describe('streaming attachment upload store', () => {
  it('streams request bytes to a private temporary file and consumes it exactly once', async () => {
    const root = await fixture();
    const stored = await saveUploadStream(root, Readable.from([Buffer.from('hello '), Buffer.from('world')]), 1024);
    expect(stored.uploadId).toMatch(/^upload-[a-f0-9-]{36}$/);
    expect(stored.bytes).toBe(11);
    const uploads = join(root, 'uploads');
    const file = join(uploads, stored.uploadId + '.bin');
    expect((await stat(file)).mode & 0o777).toBe(0o600);
    expect(await readdir(uploads)).toEqual([stored.uploadId + '.bin']);
    expect(Buffer.from(await readUpload(root, stored.uploadId, 1024)).toString()).toBe('hello world');
    await expect(readUpload(root, stored.uploadId, 1024)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('rejects invalid identifiers and removes partial files when a stream exceeds the limit', async () => {
    const root = await fixture();
    await expect(readUpload(root, '../escape')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(readUpload(root, '')).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(readUpload(root, 42 as any)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(saveUploadStream(root, Readable.from([Buffer.alloc(6)]), 5)).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
    expect(await readdir(join(root, 'uploads'))).toEqual([]);
    await mkdir(join(root, 'uploads'), { recursive: true });
    const interrupted = new Readable({ read() { this.push('partial'); this.destroy(new Error('network cut')); } });
    await expect(saveUploadStream(root, interrupted)).rejects.toThrow('network cut');
    expect(await readdir(join(root, 'uploads'))).toEqual([]);
  });

  it('rejects oversized or non-file stored uploads and deletes them', async () => {
    const root = await fixture();
    const uploads = join(root, 'uploads');
    await mkdir(uploads, { recursive: true });
    const big = uploadId('a');
    await writeFile(join(uploads, big + '.bin'), Buffer.alloc(6));
    await expect(readUpload(root, big, 5)).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
    await expect(stat(join(uploads, big + '.bin'))).rejects.toMatchObject({ code: 'ENOENT' });
    const folder = uploadId('b');
    await mkdir(join(uploads, folder + '.bin'));
    await expect(readUpload(root, folder)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('best-effort removes stale upload files without touching unrelated files', async () => {
    const root = await fixture();
    const uploads = join(root, 'uploads');
    await mkdir(uploads, { recursive: true });
    const old = uploadId('c');
    const stalePart = uploadId('d') + '.part';
    const keep = uploadId('e') + '.bin';
    for (const name of [old + '.bin', stalePart, keep, 'unrelated.txt']) await writeFile(join(uploads, name), 'x');
    const past = new Date(Date.now() - 25 * 60 * 60 * 1000);
    for (const name of [old + '.bin', stalePart, 'unrelated.txt']) await utimes(join(uploads, name), past, past);
    const stored = await saveUploadStream(root, Readable.from(['new']));
    const names = await readdir(uploads);
    expect(names).not.toContain(basename(old + '.bin'));
    expect(names).not.toContain(stalePart);
    expect(names).toContain(keep);
    expect(names).toContain('unrelated.txt');
    expect(names).toContain(stored.uploadId + '.bin');
  });
});
