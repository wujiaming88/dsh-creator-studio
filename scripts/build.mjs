import { readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outdir = path.join(root, 'dist');
const { name: PLUGIN_ID } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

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

// The DSH browser module table owns React and React DOM. Bundle our code as
// CommonJS with those modules external, then register a lazy factory through
// __ModuleLoader__. The factory's `require` is the host module table, so Radix
// and our components share the exact same React instance. Bundling React here
// produces a second copy and crashes every Radix Dialog / Switch at first hook.
const clientResult = await build({
  ...shared,
  entryPoints: [path.join(root, 'src/client/bootstrap.ts')],
  format: 'cjs',
  platform: 'browser',
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client'],
  write: false,
  outfile: path.join(outdir, 'client.cjs'),
});

const clientCjs = clientResult.outputFiles.find(file => file.path.endsWith('client.cjs'))?.text;
if (!clientCjs) throw new Error('esbuild did not produce a client bundle');

const indentedCjs = clientCjs
  .split('\n')
  .map(line => (line ? `      ${line}` : line))
  .join('\n');

const clientOutput = [
  '(() => {',
  '  const runtime = window;',
  '  runtime.__ModuleLoader__.load({',
  `    id: ${JSON.stringify(PLUGIN_ID)},`,
  '    factory(require) {',
  '      const module = { exports: {} };',
  '      const exports = module.exports;',
  '      (function (module, exports, require) {',
  indentedCjs,
  '      })(module, exports, require);',
  '      const loaded = module.exports;',
  "      if (typeof loaded.createPlugin !== 'function') throw new Error('client entry did not export createPlugin');",
  "      return loaded.createPlugin(require('react'));",
  '    },',
  '  });',
  '})();',
  '',
].join('\n');

await writeFile(path.join(outdir, 'client.js'), clientOutput);

console.log('Built dist/index.js and dist/client.js');
