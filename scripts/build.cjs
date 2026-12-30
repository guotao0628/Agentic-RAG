// Keep the existing Pages job's build command as the single deployment gate.
const { spawnSync, spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
function run(bin, args) {
  const result = spawnSync(bin, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(args.join(' ') + ' failed');
}
async function main() {
  run(process.execPath, [
    'node_modules/astro/bin/astro.mjs',
    'build',
    ...process.argv.slice(2),
  ]);
  if (process.env.GITHUB_ACTIONS !== 'true' && process.env.TEST_BUILD !== '1')
    return;
  if (process.env.GITHUB_ACTIONS === 'true') {
    const deps = path.join(process.env.RUNNER_TEMP, 'web-tests');
    run('npm', [
      'install',
      '--prefix',
      deps,
      '--no-audit',
      '--no-fund',
      'playwright@1.62.1',
    ]);
    process.env.NODE_PATH = path.join(deps, 'node_modules');
    process.env.BROWSER = 'chrome';
  }
  const root = fs.mkdtempSync(
    path.join(require('node:os').tmpdir(), 'rag-test-'),
  );
  const output = process.env.BUILD_DIR || 'dist';
  fs.cpSync(output, path.join(root, 'Agentic-RAG'), { recursive: true });
  const python = process.env.TEST_PYTHON || 'python3';
  run(python, ['-I', 'public/field_lab.py']);
  const server = spawn(
    python,
    [
      '-u',
      '-m',
      'http.server',
      '0',
      '--bind',
      '127.0.0.1',
      '--directory',
      root,
    ],
    { stdio: ['ignore', 'pipe', 'ignore'] },
  );
  try {
    const [line] = await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(() => {
        throw Error('Preview failed to start');
      }),
    ]);
    const match = String(line).match(/port (\d+)/);
    if (!match) throw Error('Preview port unavailable');
    process.env.TEST_URL = 'http://127.0.0.1:' + match[1] + '/Agentic-RAG/';
    for (const test of ['acceptance', 'regression', 'release', 'visual'])
      run(process.execPath, ['scripts/' + test + '.cjs']);
  } finally {
    server.kill();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
