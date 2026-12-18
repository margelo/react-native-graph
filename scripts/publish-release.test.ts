import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { validateRepositoryMetadata } from './publish-release.ts';

const script = fileURLToPath(new URL('./publish-release.ts', import.meta.url));
const stage =
  'npm:stage publish --access public --provenance --tag latest --workspaces=false --ignore-scripts';

test('publishing builds the library and checks its publisher before staging it', () => {
  const result = runPublication();
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.calls, [
    'bun:run check:lockfile',
    'bun:run prepare',
    'trusted:react-native-graph',
    stage,
  ]);
});

test('a prerelease stages to its channel tag', () => {
  const result = runPublication({}, '2.0.0-beta.0');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.calls.at(-1)?.includes(' --tag beta '));
});

test('an npm without staged publishing prevents the upload', () => {
  const result = runPublication({ PUBLISH_TEST_NPM_VERSION: '11.19.1' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /npm 11\.19\.1 cannot stage packages/);
  assert.equal(result.calls.includes(stage), false);
});

test('a failed library build prevents the upload', () => {
  const result = runPublication({ PUBLISH_TEST_FAIL_BUILD: '1' });
  assert.notEqual(result.status, 0);
  assert.ok(result.calls.includes('bun:run prepare'));
  assert.equal(result.calls.includes(stage), false);
});

test('a missing trusted publisher prevents the upload', () => {
  const result = runPublication({ PUBLISH_TEST_FAIL_OIDC: '1' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /OIDC exchange failed/);
  assert.equal(result.calls.includes(stage), false);
});

test('a retry skips a version already published from the selected commit', () => {
  const result = runPublication({ PUBLISH_TEST_EXISTING: '1' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.calls.includes(stage), false);
  assert.equal(result.calls.includes('trusted:react-native-graph'), false);
});

test('a version from a different commit prevents the upload', () => {
  const result = runPublication({
    PUBLISH_TEST_EXISTING: '1',
    PUBLISH_TEST_EXISTING_COMMIT: 'different-commit',
  });
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /react-native-graph@1.0.0 belongs to a different commit/
  );
  assert.equal(result.calls.includes(stage), false);
});

test('a retry continues when npm still processes a version from the same commit', () => {
  const result = runPublication({ PUBLISH_TEST_STAGED: '1' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /previously staged version/);
});

test('other npm publish failures fail the release', () => {
  const result = runPublication({ PUBLISH_TEST_NPM_FAILS: '1' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /react-native-graph: npm stage publish failed/);
});

test('the library names this repository and its directory', () => {
  const original = process.cwd();
  try {
    process.chdir(fileURLToPath(new URL('..', import.meta.url)));
    validateRepositoryMetadata('margelo/react-native-graph');
  } finally {
    process.chdir(original);
  }
});

test('a library without repository metadata prevents the upload', () => {
  const result = runPublication({}, '1.0.0', false);
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /Error: react-native-graph: repository must have url git\+https:\/\/github\.com\/margelo\/react-native-graph\.git/
  );
  assert.deepEqual(result.calls, []);
});

function runPublication(
  extraEnv: Record<string, string> = {},
  version = '1.0.0',
  hasRepository = true
) {
  const directory = mkdtempSync(join(tmpdir(), 'graph-publish-test-'));
  const project = join(directory, 'project');
  const bin = join(directory, 'bin');
  const log = join(directory, 'calls.log');
  const preload = join(directory, 'network.mjs');
  try {
    mkdirSync(join(project, 'packages/react-native-graph'), {
      recursive: true,
    });
    mkdirSync(bin);
    writeFileSync(
      join(project, 'package.json'),
      JSON.stringify({ name: 'workspace', version })
    );
    writeFileSync(
      join(project, 'packages/react-native-graph/package.json'),
      JSON.stringify({
        name: 'react-native-graph',
        version,
        repository: hasRepository
          ? {
              type: 'git',
              url: 'git+https://github.com/margelo/react-native-graph.git',
              directory: 'packages/react-native-graph',
            }
          : undefined,
      })
    );
    const git = (...args: string[]) =>
      execFileSync('git', args, { cwd: project, encoding: 'utf8' }).trim();
    git('init', '-b', 'main');
    git('config', 'user.name', 'Christoph Pader');
    git('config', 'user.email', 'release-test@example.invalid');
    // These disposable fixture commits are never pushed and do not need a CI signing key.
    git('config', 'commit.gpgsign', 'false');
    git('add', '.');
    git('commit', '-m', 'chore: create disposable publication fixture');
    git('tag', `v${version}`);
    for (const command of ['bun', 'npm']) {
      writeFileSync(
        join(bin, command),
        [
          '#!/bin/bash',
          'if [ "$*" = "--version" ]; then echo "${PUBLISH_TEST_NPM_VERSION:-11.21.3}"; exit 0; fi',
          `printf "%s:%s\\n" "${command}" "$*" >> "$PUBLISH_TEST_LOG"`,
          `if [ "${command}" = "bun" ] && [ "$*" = "run prepare" ] && [ -n "$PUBLISH_TEST_FAIL_BUILD" ]; then exit 1; fi`,
          `if [ "${command}" = "npm" ] && [ -n "$PUBLISH_TEST_STAGED" ]; then echo 'npm error 409 Conflict - Cannot publish over previously staged version "${version}".' >&2; exit 1; fi`,
          `if [ "${command}" = "npm" ] && [ -n "$PUBLISH_TEST_NPM_FAILS" ]; then echo "npm error 403 Forbidden" >&2; exit 1; fi`,
        ].join('\n'),
        { mode: 0o755 }
      );
    }
    writeFileSync(
      preload,
      [
        "import { appendFileSync, existsSync, readFileSync } from 'node:fs'",
        'globalThis.fetch = async (input) => {',
        '  const url = String(input)',
        "  if (url.startsWith('https://oidc.example.invalid')) return Response.json({ value: 'fixture-identity' })",
        "  if (url.includes('/token/exchange/')) {",
        "    appendFileSync(process.env.PUBLISH_TEST_LOG, 'trusted:' + decodeURIComponent(url.split('/').at(-1)) + '\\n')",
        "    if (process.env.PUBLISH_TEST_FAIL_OIDC) return new Response('', { status: 403 })",
        "    return Response.json({ token: 'fixture-exchange' })",
        '  }',
        "  if (url.endsWith('/latest')) return Response.json({ version: '0.9.0' })",
        "  if (url.endsWith('/' + process.env.PUBLISH_TEST_VERSION)) {",
        "    const calls = existsSync(process.env.PUBLISH_TEST_LOG) ? readFileSync(process.env.PUBLISH_TEST_LOG, 'utf8') : ''",
        '    if (process.env.PUBLISH_TEST_EXISTING) return Response.json({ gitHead: process.env.PUBLISH_TEST_EXISTING_COMMIT ?? process.env.PUBLISH_TEST_COMMIT })',
        "    if (calls.includes('npm:')) return Response.json({ gitHead: process.env.PUBLISH_TEST_COMMIT })",
        "    return new Response('', { status: 404 })",
        '  }',
        "  throw new Error('Unexpected network request: ' + url)",
        '}',
      ].join('\n')
    );
    const result = spawnSync(
      process.execPath,
      ['--import', preload, script, version],
      {
        cwd: project,
        encoding: 'utf8',
        env: {
          ...process.env,
          ...extraEnv,
          PATH: bin + ':' + process.env.PATH,
          GITHUB_REPOSITORY: 'margelo/react-native-graph',
          PUBLISH_TEST_LOG: log,
          PUBLISH_TEST_VERSION: version,
          PUBLISH_TEST_COMMIT: git('rev-parse', 'HEAD'),
          ACTIONS_ID_TOKEN_REQUEST_URL: 'https://oidc.example.invalid/token',
          ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'fixture-request',
        },
      }
    );
    return {
      status: result.status,
      stderr: result.stderr,
      calls: existsSync(log)
        ? readFileSync(log, 'utf8').trim().split('\n')
        : [],
    };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
