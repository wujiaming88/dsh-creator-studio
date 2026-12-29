import { readFile, rm, writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outdir = path.join(root, 'dist');
const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const { name: PLUGIN_ID } = manifest;
// The remote runtime has its own compatibility version: local-only patches can
// ship a newer plugin without forcing every remote to upgrade. Keep this in
// sync with REMOTE_RUNTIME_VERSION and MANAGED_RUNTIME_VERSION.
const sharedSource = await readFile(path.join(root, 'src/shared/remote.ts'), 'utf8');
const runtimeVersion = sharedSource.match(/REMOTE_RUNTIME_VERSION\s*=\s*'([^']+)'/)?.[1];
if (!runtimeVersion) throw new Error('REMOTE_RUNTIME_VERSION not found');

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
  external: ['better-sqlite3', 'yaml', 'ws'],
  outfile: path.join(outdir, 'index.js'),
});

// Standalone MCP stdio server injected into ACP 2.0 sessions for the Studio
// task-brief / execution-complete tools. It has no dependency on DSH services.
await build({
  ...shared,
  entryPoints: [path.join(root, 'src/host/remote/mcp-server.ts')],
  format: 'esm',
  platform: 'node',
  target: ['node22'],
  outfile: path.join(outdir, 'remote-mcp-server.js'),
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

// Exact Host-only companion. No browser bundle and no SSH plugin dependency.
const temporary = await mkdtemp(path.join(tmpdir(), 'creator-studio-runtime-build-'));
const NL = String.fromCharCode(10);
try {
  const packageDir = path.join(temporary, 'package');
  await mkdir(packageDir);
  const host = await readFile(path.join(outdir, 'index.js'));
  const hostHash = createHash('sha256').update(host).digest('hex');
  const runtimeManifest = { version: runtimeVersion, protocol: 1, hostHash, nodeVersion: '24.22.3', dshVersion: '0.4.0-rc.1' };
  const runtimePackage = {
    name: '@wujiaming88/dsh-creator-studio-runtime', version: runtimeVersion, private: true, type: 'module', license: manifest.license,
    description: '雕龙阁独立远端 Host，无 Client；完整会话与状态在远端保存。',
    main: './index.js', exports: { '.': './index.js', './package.json': './package.json' },
    files: ['index.js', 'host.js', 'remote-mcp-server.js', 'runtime-manifest.json', 'cordis.patch.yml'],
    engines: { node: '^24.22.3 || >=26.13.1', dsh: '^0.4.0-rc.1' },
    dependencies: Object.fromEntries(['better-sqlite3', 'yaml', 'ws'].map(key => [key, manifest.dependencies[key]])),
    dsh: { bundle: { patch: './cordis.patch.yml' } },
  };
  await writeFile(path.join(packageDir, 'package.json'), JSON.stringify(runtimePackage, null, 2) + NL);
  await writeFile(path.join(packageDir, 'host.js'), host);
  await writeFile(path.join(packageDir, 'remote-mcp-server.js'), await readFile(path.join(outdir, 'remote-mcp-server.js')));
  await writeFile(path.join(packageDir, 'index.js'), [
    "import { apply as applyHost } from './host.js';",
    "export const name = 'creator-studio-runtime';",
    "export const inject = ['webServer', 'connection', 'connection:authentication', 'sessionController', 'agents', 'agentPresets'];",
    'export function apply(ctx, config = {}) { return applyHost(ctx, { ...config, runtimeOnly: true }); }',
    '',
  ].join(NL));
  await writeFile(path.join(packageDir, 'runtime-manifest.json'), JSON.stringify(runtimeManifest, null, 2) + NL);
  await writeFile(path.join(packageDir, 'cordis.patch.yml'), [
    '- insert:', '    - id: creator-studio-runtime',
    "      name: '@wujiaming88/dsh-creator-studio-runtime'",
    '      config:', '        runtimeOnly: true', '',
  ].join(NL));
  const archive = path.join(outdir, 'remote-runtime.tgz');
  await promisify(execFile)('tar', ['-czf', archive, '-C', temporary, 'package']);
  const archiveHash = createHash('sha256').update(await readFile(archive)).digest('hex');
  await writeFile(path.join(outdir, 'remote-runtime-manifest.json'), JSON.stringify({ ...runtimeManifest, archiveHash }, null, 2) + NL);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
console.log('Built Host, Client and exact remote-runtime.tgz');
