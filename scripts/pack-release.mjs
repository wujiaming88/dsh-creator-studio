#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function main() {
  const tag = process.argv[2];
  if (!tag || !/^v\d+\.\d+\.\d+$/.test(tag)) {
    throw new Error('用法: pnpm release:pack v<major>.<minor>.<patch>');
  }
  const root = git(['rev-parse', '--show-toplevel'], process.cwd());
  let commit;
  let kind;
  try {
    commit = git(['rev-list', '-n', '1', `refs/tags/${tag}`], root);
    kind = git(['cat-file', '-t', `refs/tags/${tag}`], root);
  } catch {
    throw new Error(`找不到 tag ${tag}；请先 git fetch origin --tags`);
  }
  if (kind !== 'tag') throw new Error(`${tag} 必须是 annotated tag`);
  const main = git(['rev-parse', 'refs/remotes/origin/main'], root);
  if (commit !== main) {
    throw new Error(`${tag} 不在 origin/main 当前 HEAD（${commit.slice(0, 7)} ≠ ${main.slice(0, 7)}）；请先合并 PR 并 fetch`);
  }
  const manifest = JSON.parse(git(['show', `${tag}:package.json`], root));
  if (`v${manifest.version}` !== tag) {
    throw new Error(`package.json 版本 ${manifest.version} 与 tag ${tag} 不一致`);
  }

  const outDir = path.join(root, '.releases', tag);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const tempParent = mkdtempSync(path.join(tmpdir(), 'creator-studio-release-'));
  const checkout = path.join(tempParent, 'checkout');
  let added = false;
  try {
    git(['worktree', 'add', '--detach', checkout, `${tag}^{commit}`], root);
    added = true;
    for (const file of ['dist/index.js', 'dist/client.js']) {
      if (!existsSync(path.join(checkout, file))) throw new Error(`tag 缺少 ${file}`);
    }
    execFileSync('pnpm', ['pack', '--pack-destination', outDir], {
      cwd: checkout,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const tarballs = readdirSync(outDir).filter(name => name.endsWith('.tgz'));
    if (tarballs.length !== 1) throw new Error('打包输出不是唯一的 .tgz，请检查 .releases');
    const tarball = path.join(outDir, tarballs[0]);
    console.log(tarball);
    console.log(`tag: ${tag}`);
    console.log(`commit: ${commit}`);
    console.log(`next: plugin_manager install_bundle target "file:${tarball}"`);
  } finally {
    if (added) {
      try { git(['worktree', 'remove', '--force', checkout], root); } catch { /* best-effort cleanup */ }
    }
    rmSync(tempParent, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error) {
  console.error(`release:pack: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
