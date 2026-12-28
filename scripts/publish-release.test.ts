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
import { releasePackages } from './release-registry.ts';

const script = fileURLToPath(new URL('./publish-release.ts', import.meta.url));
const firstPackage = releasePackages[0] ?? '';
const lastPackage = releasePackages.at(-1) ?? '';
const stageCommand = (name: string, tag: string) =>
  `npm:${name}:stage publish --access public --provenance --tag ${tag} --workspaces=false --ignore-scripts`;

test('publishing builds all packages and checks publishers before publishing in dependency order', () => {
  const result = runPublication();
  assert.equal(result.status, 0, result.stderr);
  const publish = result.calls.findIndex((line) => line.startsWith('npm:'));
  assert.ok(publish > 0);
  const preflight = result.calls.slice(0, publish);
  for (const name of releasePackages) {
    assert.ok(preflight.includes(`bun:${name}:run prepublishOnly`), name);
    assert.ok(preflight.includes(`trusted:${name}`), name);
  }
  assert.deepEqual(
    result.calls.filter((line) => line.startsWith('npm:')),
    releasePackages.map((name) => stageCommand(name, 'latest'))
  );
});

test('every package is staged before the first verification', () => {
  const result = runPublication();
  assert.equal(result.status, 0, result.stderr);
  const firstVerification = result.calls.findIndex((line) =>
    line.startsWith('verified:')
  );
  assert.ok(firstVerification > 0);
  assert.equal(
    result.calls
      .slice(firstVerification)
      .some((line) => line.startsWith('npm:')),
    false
  );
  assert.deepEqual(
    result.calls.filter((line) => line.startsWith('verified:')),
    releasePackages.map((name) => `verified:${name}`)
  );
});

test('a package without a prepublish build is still published', () => {
  const result = runPublication({}, '1.0.0', undefined, lastPackage);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(!result.calls.includes(`bun:${lastPackage}:run prepublishOnly`));
  assert.ok(result.calls.includes(stageCommand(lastPackage, 'latest')));
});

test('a prerelease publishes every package to its channel tag', () => {
  const result = runPublication({}, '2.0.0-alpha.0');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    result.calls.filter((line) => line.startsWith('npm:')),
    releasePackages.map((name) => stageCommand(name, 'alpha'))
  );
});

test('a prerelease of packages without a stable release publishes to latest and then tags its channel', () => {
  const result = runPublication(
    { PUBLISH_TEST_PRERELEASE_ONLY: lastPackage },
    '2.0.0-alpha.1'
  );
  assert.equal(result.status, 0, result.stderr);
  const npm = result.calls.filter((line) => line.startsWith('npm:'));
  for (const name of releasePackages)
    assert.ok(
      npm.includes(
        stageCommand(name, name === lastPackage ? 'latest' : 'alpha')
      ),
      name
    );
  assert.deepEqual(
    npm.filter((line) => line.includes(':dist-tag ')),
    [
      `npm:${lastPackage}:dist-tag add ${lastPackage}@2.0.0-alpha.1 alpha --workspaces=false`,
    ]
  );
  // The channel moves only after every package is staged and verified.
  assert.ok(result.calls.at(-1)?.includes(':dist-tag '));
});

test('a prerelease treats the 0.0.0 name placeholder as no stable release', () => {
  const result = runPublication(
    { PUBLISH_TEST_PLACEHOLDER: lastPackage },
    '2.0.0-alpha.0'
  );
  assert.equal(result.status, 0, result.stderr);
  const npm = result.calls.filter((line) => line.startsWith('npm:'));
  assert.ok(npm.includes(stageCommand(lastPackage, 'latest')));
  assert.ok(npm.includes(stageCommand(firstPackage, 'alpha')));
  assert.ok(
    npm.includes(
      `npm:${lastPackage}:dist-tag add ${lastPackage}@2.0.0-alpha.0 alpha --workspaces=false`
    )
  );
});

test('an npm without staged publishing and trusted dist-tag support prevents every upload', () => {
  const result = runPublication({ PUBLISH_TEST_NPM_VERSION: '11.19.1' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /npm 11\.19\.1 cannot stage packages/);
  assert.equal(
    result.calls.some((line) => line.startsWith('npm:')),
    false
  );
});

test('a failed prepublish build prevents every npm upload', () => {
  const result = runPublication({ PUBLISH_TEST_FAIL_BUILD: lastPackage });
  assert.notEqual(result.status, 0);
  assert.ok(result.calls.includes(`bun:${lastPackage}:run prepublishOnly`));
  assert.equal(
    result.calls.some((line) => line.startsWith('npm:')),
    false
  );
});

test('a trusted publisher failure prevents publishing any package', () => {
  const result = runPublication({ PUBLISH_TEST_FAIL_OIDC: lastPackage });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /OIDC exchange failed/);
  assert.ok(result.calls.includes(`trusted:${lastPackage}`));
  assert.equal(
    result.calls.some((line) => line.startsWith('npm:')),
    false
  );
});

test('retry skips a package already published from the selected commit', () => {
  const result = runPublication({
    PUBLISH_TEST_EXISTING_PACKAGE: firstPackage,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    result.calls
      .filter((line) => line.startsWith('npm:'))
      .map((line) => line.split(':')[1]),
    releasePackages.slice(1)
  );
});

test('retry skips publication and the publisher check of a package already published from the selected commit', () => {
  const result = runPublication({
    PUBLISH_TEST_EXISTING_PACKAGE: lastPackage,
    PUBLISH_TEST_FAIL_OIDC: lastPackage,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.calls.some((line) => line.startsWith(`npm:${lastPackage}:`)),
    false
  );
  assert.equal(result.calls.includes(`trusted:${lastPackage}`), false);
});

test('a retry adds a published package that is missing from its maintenance channel', () => {
  // The first package went to latest before 2.0.0 superseded this release.
  const result = runPublication({
    PUBLISH_TEST_EXISTING_PACKAGE: firstPackage,
    PUBLISH_TEST_CHANNELS: JSON.stringify({
      [`${firstPackage}/latest`]: '2.0.0',
    }),
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    result.calls.filter((line) => line.startsWith('npm:')),
    [
      ...releasePackages
        .slice(1)
        .map((name) => stageCommand(name, 'maintenance-1.0')),
      `npm:${firstPackage}:dist-tag add ${firstPackage}@1.0.0 maintenance-1.0 --workspaces=false`,
    ]
  );
});

test('a retry leaves a channel that already serves this or a newer version', () => {
  for (const current of ['2.0.0-alpha.0', '2.0.0-alpha.1']) {
    const result = runPublication(
      {
        PUBLISH_TEST_EXISTING_PACKAGE: firstPackage,
        PUBLISH_TEST_CHANNELS: JSON.stringify({
          [`${firstPackage}/alpha`]: current,
        }),
      },
      '2.0.0-alpha.0'
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      result.calls.some((line) => line.includes(':dist-tag ')),
      false
    );
  }
});

test('a channel that serves a newer version prevents publishing any package', () => {
  const result = runPublication(
    {
      PUBLISH_TEST_CHANNELS: JSON.stringify({
        [`${lastPackage}/alpha`]: '2.0.0-alpha.1',
      }),
    },
    '2.0.0-alpha.0'
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /alpha already serves 2\.0\.0-alpha\.1/);
  assert.equal(
    result.calls.some((line) => line.startsWith('npm:')),
    false
  );
});

test('a version from a different commit prevents publishing any package', () => {
  const result = runPublication({
    PUBLISH_TEST_EXISTING_PACKAGE: lastPackage,
    PUBLISH_TEST_EXISTING_COMMIT: 'different-commit',
  });
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    new RegExp(`${lastPackage}@1\\.0\\.0 belongs to a different commit`)
  );
  assert.equal(
    result.calls.some((line) => line.startsWith('npm:')),
    false
  );
});

test('a retry continues when npm still processes a version from the same commit', () => {
  const result = runPublication({ PUBLISH_TEST_STAGED: firstPackage });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /previously staged version/);
  assert.deepEqual(
    result.calls
      .filter((line) => line.startsWith('npm:'))
      .map((line) => line.split(':')[1]),
    releasePackages
  );
});

test('every published package names this repository and its directory', () => {
  const original = process.cwd();
  try {
    process.chdir(fileURLToPath(new URL('..', import.meta.url)));
    validateRepositoryMetadata('margelo/graph');
  } finally {
    process.chdir(original);
  }
});

test('a package without repository metadata prevents publishing any package', () => {
  const result = runPublication({}, '1.0.0', lastPackage);
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    new RegExp(
      `Error: ${lastPackage}: repository must have url git\\+https://github\\.com/margelo/graph\\.git`
    )
  );
  assert.deepEqual(result.calls, []);
});

test('other npm publish failures stop before the next package', () => {
  const result = runPublication({ PUBLISH_TEST_NPM_FAILS: firstPackage });
  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    new RegExp(`${firstPackage}: npm stage publish failed`)
  );
  assert.equal(
    result.calls.filter((line) => line.startsWith('npm:')).length,
    1
  );
});

/** Run publication for the real releasePackages in a disposable repository with stubbed bun, npm and registry. */
function runPublication(
  extraEnv: Record<string, string> = {},
  version = '1.0.0',
  packageWithoutRepository?: string,
  packageWithoutScripts?: string
) {
  const directory = mkdtempSync(join(tmpdir(), 'graph-publish-test-'));
  const project = join(directory, 'project');
  const bin = join(directory, 'bin');
  const log = join(directory, 'calls.log');
  const preload = join(directory, 'network.mjs');
  try {
    mkdirSync(project);
    mkdirSync(bin);
    for (const [path, name] of [
      ['.', 'workspace'],
      ...releasePackages.map((listed) => [`packages/${listed}`, listed]),
    ]) {
      mkdirSync(join(project, path), { recursive: true });
      writeFileSync(
        join(project, path, 'package.json'),
        JSON.stringify({
          name,
          version,
          scripts:
            name === packageWithoutScripts ? {} : { prepublishOnly: 'build' },
          dependencies: Object.fromEntries(
            releasePackages.map((dependency) => [dependency, version])
          ),
          repository:
            name === packageWithoutRepository
              ? undefined
              : {
                  type: 'git',
                  url: 'git+https://github.com/margelo/graph.git',
                  directory: path,
                },
        })
      );
    }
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
          'package_name=$(node -p "require(process.cwd() + \'/package.json\').name")',
          `printf "%s:%s:%s\\n" "${command}" "$package_name" "$*" >> "$PUBLISH_TEST_LOG"`,
          `if [ "${command}" = "bun" ] && [ "$package_name" = "$PUBLISH_TEST_FAIL_BUILD" ] && [ "$*" = "run prepublishOnly" ]; then exit 1; fi`,
          `if [ "${command}" = "npm" ] && [ "$package_name" = "$PUBLISH_TEST_STAGED" ]; then echo 'npm error 409 Conflict - Cannot publish over previously staged version "${version}".' >&2; exit 1; fi`,
          `if [ "${command}" = "npm" ] && [ "$package_name" = "$PUBLISH_TEST_NPM_FAILS" ]; then echo "npm error 403 Forbidden" >&2; exit 1; fi`,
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
        "  const name = decodeURIComponent(url.split('/').at(url.includes('/token/exchange/') ? -1 : -2))",
        "  if (url.includes('/token/exchange/')) {",
        "    appendFileSync(process.env.PUBLISH_TEST_LOG, 'trusted:' + name + '\\n')",
        "    if (name === process.env.PUBLISH_TEST_FAIL_OIDC) return new Response('', { status: 403 })",
        "    return Response.json({ token: 'fixture-exchange' })",
        '  }',
        "  const listed = (variable) => (process.env[variable] ?? '').split(',').includes(name)",
        "  if (url.endsWith('/latest') && !process.env.PUBLISH_TEST_CHANNELS?.includes(name + '/latest')) return Response.json({ version: listed('PUBLISH_TEST_PRERELEASE_ONLY') ? '2.0.0-alpha.0' : listed('PUBLISH_TEST_PLACEHOLDER') ? '0.0.0' : '0.9.0' })",
        "  if (url.endsWith('/' + process.env.PUBLISH_TEST_VERSION)) {",
        "    const calls = existsSync(process.env.PUBLISH_TEST_LOG) ? readFileSync(process.env.PUBLISH_TEST_LOG, 'utf8') : ''",
        '    if (name === process.env.PUBLISH_TEST_EXISTING_PACKAGE) return Response.json({ gitHead: process.env.PUBLISH_TEST_EXISTING_COMMIT ?? process.env.PUBLISH_TEST_COMMIT })',
        "    if (calls.includes('npm:' + name + ':')) {",
        "      appendFileSync(process.env.PUBLISH_TEST_LOG, 'verified:' + name + '\\n')",
        '      return Response.json({ gitHead: process.env.PUBLISH_TEST_COMMIT })',
        '    }',
        "    return new Response('', { status: 404 })",
        '  }',
        "  const channels = JSON.parse(process.env.PUBLISH_TEST_CHANNELS ?? '{}')",
        "  const channel = channels[name + '/' + url.split('/').at(-1)]",
        "  return channel ? Response.json({ version: channel }) : new Response('', { status: 404 })",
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
          GITHUB_REPOSITORY: 'margelo/graph',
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
