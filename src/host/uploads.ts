import { randomUUID } from 'node:crypto';
import { mkdir, open, readFile, readdir, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import { MAX_ATTACHMENT_BYTES } from '../shared/constants';

export interface StoredUpload { uploadId: string; bytes: number; }

const UPLOAD_ID_RE = /^upload-[a-f0-9-]{36}$/;
const UPLOAD_FILE_RE = /^upload-[a-f0-9-]{36}\.(bin|part)$/;
const MAX_UPLOAD_AGE_MS = 24 * 60 * 60 * 1000;

function uploadsDir(rootDir: string): string {
  return join(rootDir, 'uploads');
}

async function cleanupOldUploads(dir: string): Promise<void> {
  try {
    const cutoff = Date.now() - MAX_UPLOAD_AGE_MS;
    for (const name of await readdir(dir)) {
      if (!UPLOAD_FILE_RE.test(name)) continue;
      const file = join(dir, name);
      const info = await stat(file).catch(() => null);
      if (info && info.mtimeMs < cutoff) await rm(file, { force: true });
    }
  } catch { /* Best-effort cleanup; uploads still work if the directory is unavailable. */ }
}

/** Stream a raw request body to a private temporary file without buffering it in memory. */
export async function saveUploadStream(rootDir: string, stream: Readable, limit = MAX_ATTACHMENT_BYTES): Promise<StoredUpload> {
  const dir = uploadsDir(rootDir);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await cleanupOldUploads(dir);
  const uploadId = `upload-${randomUUID()}`;
  const part = join(dir, `${uploadId}.part`);
  const final = join(dir, `${uploadId}.bin`);
  let handle: Awaited<ReturnType<typeof open>> | undefined;
  let bytes = 0;
  try {
    handle = await open(part, 'w', 0o600);
    for await (const raw of stream) {
      const chunk = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
      bytes += chunk.length;
      if (bytes > limit) {
        throw Object.assign(new Error(`附件超过单个 ${Math.round(limit / (1024 * 1024))} MB 上限。`), { code: 'PAYLOAD_TOO_LARGE' });
      }
      let offset = 0;
      while (offset < chunk.length) {
        const { bytesWritten } = await handle.write(chunk, offset, chunk.length - offset);
        if (!bytesWritten) throw new Error('写入上传文件失败。');
        offset += bytesWritten;
      }
    }
    await handle.close();
    handle = undefined;
    await rename(part, final);
    return { uploadId, bytes };
  } catch (error) {
    try { await handle?.close(); } catch { /* ignore */ }
    await rm(part, { force: true });
    await rm(final, { force: true });
    throw error;
  }
}

/** Read one completed upload into memory for the DSH attachment bridge, then delete it. */
export async function readUpload(rootDir: string, uploadId: string, limit = MAX_ATTACHMENT_BYTES): Promise<Uint8Array> {
  const id = typeof uploadId === 'string' ? uploadId.trim() : '';
  if (!UPLOAD_ID_RE.test(id)) {
    throw Object.assign(new Error('上传标识无效，请重新上传附件。'), { code: 'VALIDATION_ERROR' });
  }
  const file = join(uploadsDir(rootDir), `${id}.bin`);
  const info = await stat(file).catch(() => null);
  if (!info || !info.isFile()) {
    throw Object.assign(new Error('上传内容已失效，请重新上传附件。'), { code: 'NOT_FOUND' });
  }
  if (info.size > limit) {
    await rm(file, { force: true });
    throw Object.assign(new Error(`附件超过单个 ${Math.round(limit / (1024 * 1024))} MB 上限。`), { code: 'PAYLOAD_TOO_LARGE' });
  }
  try {
    return new Uint8Array(await readFile(file));
  } finally {
    await rm(file, { force: true });
  }
}