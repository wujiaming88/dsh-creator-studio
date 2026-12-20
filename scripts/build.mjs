import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outdir = path.join(root, 'dist');

await rm(outdir, { recursive: true, force: true });

const shared = {
  bundle: true,
  logLevel: 'info',
  legalComments: 'none',
  sourcemap: false,
  target: ['es2022'],
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
};

await build({
  ...shared,
  entryPoints: [path.join(root, 'src/index.ts')],
  format: 'esm',
  platform: 'node',
  // Host plugins are loaded as ESM. Runtime dependencies that ship native
  // binaries (better-sqlite3) or CJS helper requirements (yaml) stay external;
  // DSH installs them with the bundle from `dependencies`.
  external: ['better-sqlite3', 'yaml'],
  outfile: path.join(outdir, 'index.js'),
});

await build({
  ...shared,
  entryPoints: [path.join(root, 'src/client/bootstrap.ts')],
  format: 'iife',
  platform: 'browser',
  outfile: path.join(outdir, 'client.js'),
});

console.log('Built dist/index.js and dist/client.js');
