import { unzipSync } from 'fflate';
import type { SkillFile } from '../shared/types';

const MAX_ZIP_BYTES = 3 * 1024 * 1024;
const MAX_ZIP_ENTRY_BYTES = 512 * 1024;
const MAX_ZIP_UNPACKED_BYTES = 2 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 40;

async function bytesOf(file: Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

function normalizePath(input: string): string {
  return input.replace(/\\/g, '/').replace(/^\.\//, '');
}

function ignoredFile(name: string): boolean {
  const normalized = normalizePath(name);
  if (!normalized || normalized.endsWith('/')) return true;
  const parts = normalized.split('/');
  return parts.includes('__MACOSX') || parts.some(part => part === '.DS_Store' || part === 'Thumbs.db' || part === 'desktop.ini');
}

function decodeText(bytes: Uint8Array, name: string): string {
  if (bytes.includes(0)) throw new Error(`Skill 只支持 UTF-8 文本，文件「${name}」不是文本文件。`);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`Skill 文件「${name}」不是有效的 UTF-8 文本。`);
  }
}

/**
 * Turn a browser folder selection into a Skill folder snapshot. OS metadata
 * files are ignored; the Host validation remains the authoritative gate.
 */
export async function skillFilesFromFolder(files: ArrayLike<File>): Promise<SkillFile[]> {
  const result: SkillFile[] = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const rawPath = String((file as any).webkitRelativePath || file.name || '');
    if (ignoredFile(rawPath)) continue;
    const path = normalizePath(rawPath);
    const bytes = await bytesOf(file);
    result.push({ path, content: decodeText(bytes, path) });
  }
  if (!result.length) throw new Error('所选文件夹里没有可导入的 Skill 文本文件。');
  return result;
}

/** Read a .zip Skill archive in the browser. Nested root folders are kept for Host validation. */
export async function skillFilesFromZip(file: Blob): Promise<SkillFile[]> {
  if (file.size > MAX_ZIP_BYTES) throw new Error('Skill 压缩包不能超过 3 MB。');
  const bytes = await bytesOf(file);
  let unpackedBytes = 0;
  let entries = 0;
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes, {
      filter: info => {
        const name = normalizePath(info.name);
        if (ignoredFile(name)) return false;
        entries += 1;
        unpackedBytes += info.originalSize;
        if (entries > MAX_ZIP_ENTRIES) throw new Error('Skill 压缩包里的文件过多。');
        if (info.originalSize > MAX_ZIP_ENTRY_BYTES || unpackedBytes > MAX_ZIP_UNPACKED_BYTES) {
          throw new Error('Skill 压缩包解压后的内容过大。');
        }
        return true;
      },
    });
  } catch (error) {
    if (error instanceof Error && /^(Skill |无法读取)/.test(error.message)) throw error;
    throw new Error('无法读取这个 ZIP，请确认它是有效的 Skill 压缩包。');
  }
  const result: SkillFile[] = [];
  for (const [rawName, content] of Object.entries(files)) {
    const path = normalizePath(rawName);
    result.push({ path, content: decodeText(content, path) });
  }
  if (!result.length) throw new Error('压缩包里没有可导入的 Skill 文本文件。');
  return result;
}
