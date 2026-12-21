import { afterEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  ARTIFACT_MANIFEST_DIR,
  ARTIFACT_MANIFEST_NAME,
  MAX_ARTIFACT_COUNT,
  classifyArtifact,
  collectCreationArtifacts,
  isPreviewableArtifact,
  normalizeArtifactPath,
  resolveDeclaredArtifacts,
  resolveListedArtifact,
  writeArtifactManifest,
} from '../src/host/artifacts';

const directories: string[] = [];
afterEach(async () => {
  await Promise.all(directories.splice(0).map(directory => rm(directory, { recursive: true, force: true })));
});

async function workspace(): Promise<string> {
  const directory = await mkdtemp(path.join(tmpdir(), 'creator-studio-artifacts-'));
  directories.push(directory);
  return directory;
}

async function put(root: string, relativePath: string, content = 'content'): Promise<void> {
  const target = path.join(root, ...relativePath.split('/'));
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content, 'utf8');
}

describe('artifact paths and classification', () => {
  it('normalizes only clean relative POSIX paths', () => {
    expect(normalizeArtifactPath('笔记定稿.md')).toBe('笔记定稿.md');
    expect(normalizeArtifactPath('./images/01-cover.png')).toBe('images/01-cover.png');
    for (const invalid of ['', ' ', '../outside.md', '/etc/passwd', 'images/../a.png', 'images//a.png', 'images\\a.png', 'dir/']) {
      expect(() => normalizeArtifactPath(invalid)).toThrow();
    }
  });

  it('classifies images, Markdown, text files and other downloads', () => {
    expect(classifyArtifact('images/01-cover.PNG')).toEqual({ kind: 'image', mediaType: 'image/png' });
    expect(classifyArtifact('笔记定稿.md')).toEqual({ kind: 'markdown', mediaType: 'text/markdown' });
    expect(classifyArtifact('exports/table.csv')).toEqual({ kind: 'text', mediaType: 'text/csv' });
    expect(classifyArtifact('outputs/report.pdf')).toEqual({ kind: 'other', mediaType: 'application/octet-stream' });
    expect(isPreviewableArtifact('image')).toBe(true);
    expect(isPreviewableArtifact('other')).toBe(false);
  });
});

describe('creation artifact discovery and manifest', () => {
  it('finds legacy root files and known output folders while excluding process files', async () => {
    const root = await workspace();
    await put(root, 'README.md', '# Readme');
    await put(root, '笔记定稿.txt', '定稿正文');
    await put(root, 'images/01-cover.png', 'cover');
    await put(root, 'images/nested/detail.webp', 'detail');
    await put(root, 'outputs/report.pdf', 'pdf');
    await put(root, 'exports/table.csv', 'a,b');
    await put(root, '.work/draft.md', 'draft');
    await put(root, '.dsh/config.json', '{}');
    await put(root, 'src/page.md', 'code');
    await put(root, 'node_modules/pkg/readme.md', 'dependency');
    await put(root, '.creator-studio/private.md', 'private');

    const artifacts = await collectCreationArtifacts(root);
    expect(artifacts).toBeTruthy();
    const paths = artifacts!.map(artifact => artifact.path);
    expect(paths).toEqual(expect.arrayContaining([
      'README.md', '笔记定稿.txt', 'images/01-cover.png', 'images/nested/detail.webp', 'outputs/report.pdf', 'exports/table.csv',
    ]));
    expect(paths).toHaveLength(6);
    expect(paths.some(item => /(^|\/)(\.work|\.dsh|src|node_modules|\.creator-studio)(\/|$)/.test(item))).toBe(false);
    expect(artifacts!.every(artifact => artifact.source === 'discovered')).toBe(true);
    expect(artifacts!.find(artifact => artifact.path === 'images/01-cover.png')).toMatchObject({
      name: '01-cover.png', kind: 'image', mediaType: 'image/png', bytes: 5,
    });
    expect(artifacts!.find(artifact => artifact.path === 'outputs/report.pdf')).toMatchObject({ kind: 'other' });
  });

  it('treats a valid manifest as authoritative, including explicit order and an empty list', async () => {
    const root = await workspace();
    await put(root, '笔记定稿.md', '# 定稿');
    await put(root, 'images/01-cover.png', 'cover');
    await put(root, 'README.md', 'extra');
    await writeArtifactManifest(root, ['images/01-cover.png', 'deleted-file.md', '笔记定稿.md'], '2026-12-21T00:00:00.000Z');
    let artifacts = await collectCreationArtifacts(root);
    expect(artifacts!.map(artifact => artifact.path)).toEqual(['images/01-cover.png', '笔记定稿.md']);
    expect(artifacts!.every(artifact => artifact.source === 'declared')).toBe(true);

    await writeArtifactManifest(root, [], '2026-12-21T00:00:00.000Z');
    artifacts = await collectCreationArtifacts(root);
    expect(artifacts).toEqual([]);
  });

  it('falls back to discovery for a broken manifest and returns undefined without a workspace', async () => {
    const root = await workspace();
    await put(root, 'note.md', 'hello');
    const manifest = path.join(root, ARTIFACT_MANIFEST_DIR, ARTIFACT_MANIFEST_NAME);
    await mkdir(path.dirname(manifest), { recursive: true });
    await writeFile(manifest, '{not json', 'utf8');
    const artifacts = await collectCreationArtifacts(root);
    expect(artifacts).toMatchObject([{ path: 'note.md', source: 'discovered' }]);
    expect(await collectCreationArtifacts(path.join(root, 'missing-session'))).toBeUndefined();
    // Defensive handling: a file in place of a workspace is not enumerable.
    expect(await collectCreationArtifacts(path.join(root, 'note.md'))).toEqual([]);
  });

  it('validates declared paths, deduplicates them and rejects symlink escapes', async () => {
    const root = await workspace();
    const outside = await workspace();
    await put(root, 'images/01-cover.png', 'cover');
    await put(root, '笔记定稿.md', '# 定稿');
    await put(outside, 'secret.txt', 'secret');
    await symlink(path.join(outside, 'secret.txt'), path.join(root, 'images', 'leak.txt'));

    await expect(resolveDeclaredArtifacts(root, ['./images/01-cover.png', '笔记定稿.md', 'images/01-cover.png']))
      .resolves.toEqual(['images/01-cover.png', '笔记定稿.md']);
    for (const paths of [['../outside.md'], ['/etc/passwd'], ['missing.md'], ['images'], ['images/leak.txt']]) {
      await expect(resolveDeclaredArtifacts(root, paths)).rejects.toThrow('无法登记交付文件');
    }
    const tooMany = Array.from({ length: MAX_ARTIFACT_COUNT + 1 }, (_, index) => `file-${index}.md`);
    await expect(resolveDeclaredArtifacts(root, tooMany)).rejects.toThrow(`最多登记 ${MAX_ARTIFACT_COUNT} 个交付文件`);
  });

  it('serves only files in the current index and rechecks the resolved path', async () => {
    const root = await workspace();
    await put(root, '笔记定稿.md', '# 定稿');
    await put(root, 'secret.md', 'not listed');
    await writeArtifactManifest(root, ['笔记定稿.md'], '2026-12-21T00:00:00.000Z');
    const resolved = await resolveListedArtifact(root, '笔记定稿.md');
    expect(resolved.artifact).toMatchObject({ path: '笔记定稿.md', bytes: 8 });
    expect(resolved.absolutePath.endsWith('笔记定稿.md')).toBe(true);
    await expect(resolveListedArtifact(root, 'secret.md')).rejects.toThrow('找不到这个交付文件');
    await expect(resolveListedArtifact(root, '../笔记定稿.md')).rejects.toThrow('相对路径');
  });

  it('caps legacy discovery at the declared file limit', async () => {
    const root = await workspace();
    for (let index = 0; index < MAX_ARTIFACT_COUNT + 5; index += 1) {
      await put(root, `images/${String(index).padStart(3, '0')}.png`, `file-${index}`);
    }
    const artifacts = await collectCreationArtifacts(root);
    expect(artifacts).toHaveLength(MAX_ARTIFACT_COUNT);
  });
});
