// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { skillFilesFromFolder, skillFilesFromZip } from '../src/client/skill-upload';

const skillText = '---\nname: method-zip\ndescription: 从压缩包上传方法。\n---\n\n# 方法\n\n- 一步。\n';

function picked(name: string, content: string | Uint8Array, relative?: string): File {
  const file = new File([content as any], name, { type: 'text/plain' });
  if (relative !== undefined) Object.defineProperty(file, 'webkitRelativePath', { value: relative });
  return file;
}

function zipFile(entries: Record<string, Uint8Array>, name = 'skill.zip'): File {
  return new File([zipSync(entries) as any], name, { type: 'application/zip' });
}

describe('browser Skill upload readers', () => {
  it('reads a folder, normalizes paths, ignores OS metadata and rejects empty/non-text folders', async () => {
    const files = await skillFilesFromFolder([
      picked('SKILL.md', skillText, 'method-folder/SKILL.md'),
      picked('check.md', '检查。', './method-folder\\references\\check.md'),
      picked('.DS_Store', 'junk', 'method-folder/.DS_Store'),
      picked('Thumbs.db', 'junk', 'method-folder/Thumbs.db'),
      picked('desktop.ini', 'junk', 'desktop.ini'),
      picked('junk', 'junk', '__MACOSX/method-folder/._SKILL.md'),
      picked('dir', 'junk', 'method-folder/'),
    ]);
    expect(files).toEqual([
      { path: 'method-folder/SKILL.md', content: skillText },
      { path: 'method-folder/references/check.md', content: '检查。' },
    ]);
    await expect(skillFilesFromFolder([])).rejects.toThrow('没有可导入的 Skill 文本文件');
    await expect(skillFilesFromFolder([picked('binary.txt', new Uint8Array([0xff, 0xfe]))])).rejects.toThrow('不是有效的 UTF-8 文本');
    await expect(skillFilesFromFolder([picked('nul.txt', new Uint8Array([65, 0, 66]))])).rejects.toThrow('不是文本文件');

    const arrayBufferFile = {
      name: 'SKILL.md', webkitRelativePath: '', size: 3,
      arrayBuffer: async () => strToU8('abc').buffer,
    };
    expect(await skillFilesFromFolder([arrayBufferFile as any])).toEqual([{ path: 'SKILL.md', content: 'abc' }]);
  });

  it('reads a valid ZIP with a root folder, filters junk and reports malformed or empty archives', async () => {
    const files = await skillFilesFromZip(zipFile({
      'method-zip/SKILL.md': strToU8(skillText),
      './method-zip/references/a.md': strToU8('A'),
      'method-zip\\references\\b.md': strToU8('B'),
      '__MACOSX/._SKILL.md': strToU8('junk'),
      'method-zip/.DS_Store': strToU8('junk'),
    }));
    expect(files).toEqual(expect.arrayContaining([
      { path: 'method-zip/SKILL.md', content: skillText },
      { path: 'method-zip/references/a.md', content: 'A' },
      { path: 'method-zip/references/b.md', content: 'B' },
    ]));
    expect(files).toHaveLength(3);

    await expect(skillFilesFromZip(new File([new Uint8Array([1, 2, 3, 4])], 'bad.zip'))).rejects.toThrow('无法读取这个 ZIP');
    await expect(skillFilesFromZip(zipFile({}, 'empty.zip'))).rejects.toThrow('没有可导入的 Skill 文本文件');
    await expect(skillFilesFromZip(zipFile({ 'junk/.DS_Store': strToU8('x') }))).rejects.toThrow('没有可导入的 Skill 文本文件');
    await expect(skillFilesFromZip(zipFile({ 'bad.txt': new Uint8Array([0xff, 0xfe]) }))).rejects.toThrow('不是有效的 UTF-8 文本');
    await expect(skillFilesFromZip(zipFile({ 'nul.txt': new Uint8Array([65, 0, 66]) }))).rejects.toThrow('不是文本文件');
  });

  it('enforces ZIP size, entry count, per-entry and total unpacked limits', async () => {
    const oversized = new Blob([new Uint8Array([1])]);
    Object.defineProperty(oversized, 'size', { value: 3 * 1024 * 1024 + 1 });
    await expect(skillFilesFromZip(oversized)).rejects.toThrow('不能超过 3 MB');

    const tooMany: Record<string, Uint8Array> = {};
    for (let index = 0; index < 41; index += 1) tooMany[`e${index}.txt`] = strToU8('x');
    await expect(skillFilesFromZip(zipFile(tooMany))).rejects.toThrow('文件过多');

    await expect(skillFilesFromZip(zipFile({ 'big.txt': new Uint8Array(512 * 1024 + 1) }))).rejects.toThrow('内容过大');

    const unpacked: Record<string, Uint8Array> = {};
    for (let index = 0; index < 5; index += 1) unpacked[`big-${index}.txt`] = new Uint8Array(450 * 1024);
    await expect(skillFilesFromZip(zipFile(unpacked))).rejects.toThrow('内容过大');
  });
});
