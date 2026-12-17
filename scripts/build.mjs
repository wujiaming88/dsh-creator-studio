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
  // Host plugins are loaded as ESM. Bundling yaml's CJS build would inject a
  // dynamic `require("process")` that the DSH ESM loader cannot satisfy, so the
  // declared runtime dependency stays external and is installed with the bundle.
  external: ['yaml'],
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
