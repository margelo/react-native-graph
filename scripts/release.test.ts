import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { mock } from 'node:test';
import { GitHub, type ChangelogSection } from 'release-please';
import type { ExtraFile } from 'release-please/build/src/manifest.js';
import { Version } from 'release-please/build/src/version.js';
import { Node } from 'release-please/build/src/strategies/node.js';
import { TagName } from 'release-please/build/src/util/tag-name.js';
import { parseConventionalCommits } from 'release-please/build/src/commit.js';
import {
  releasePlan,
  validateReleaseVersions,
  parseVersion,
  compareVersions,
  releaseChecksReady,
} from './release-plan.ts';
import { versionChangelog } from './generate-release-notes.ts';
import {
  distributionTag,
  pendingPackages,
  checkTrustedPublishers,
  releasePackages,
  verifyPublication,
} from './release-registry.ts';

const releaseConfig: {
  packages: Record<
    string,
    {
      'changelog-sections': ChangelogSection[];
      'extra-files': Extract<ExtraFile, { type: 'json' }>[];
    }
  >;
} = JSON.parse(
  readFileSync(
    new URL('../release-please-config.json', import.meta.url),
    'utf8'
  )
);

test('patch/minor/major resolve from the selected maintenance branch', () => {
  fixture(() => {
    git('branch', 'maintenance');
    git('commit', '--allow-empty', '-m', 'feat: main-only change');
    git('tag', 'v1.2.0');
    git('switch', 'maintenance');
    git('commit', '--allow-empty', '-m', 'fix: maintenance fix');
    assert.equal(releasePlan('patch').version, '1.0.1');
    assert.equal(releasePlan('minor').version, '1.1.0');
    assert.equal(releasePlan('major').version, '2.0.0');
    assert.equal(releasePlan('1.5.0').previousTag, 'v1.0.0');
  });
});

test('sibling maintenance patches do not cause duplicate versions on main', () => {
  fixture(() => {
    git('switch', '-c', 'release/1.0');
    git('commit', '--allow-empty', '-m', 'fix: sibling maintenance fix');
    git('tag', 'v1.0.1');
    git('switch', 'main');
    git('commit', '--allow-empty', '-m', 'fix: main fix');
    assert.equal(releasePlan('patch').version, '1.0.2');
    assert.equal(releasePlan('patch').previousTag, 'v1.0.0');
    assert.throws(() => releasePlan('1.0.1'), /increase|already exists/);
  });
});

test('prerelease lines on sibling branches stay separate', () => {
  fixture(() => {
    git('switch', '-c', 'release/next');
    for (const version of ['11.0.0-next.0', '11.0.0-next.1', '11.0.0-next.2'])
      release(version);
    git('switch', 'main');
    release('11.0.0-alpha.0');
    for (const increment of ['11.0.0-alpha.1', 'prerelease']) {
      const plan = releasePlan(increment);
      assert.equal(plan.version, '11.0.0-alpha.1');
      assert.equal(plan.baseline, '11.0.0-alpha.0');
      assert.equal(plan.previousTag, 'v11.0.0-alpha.0');
    }
    // An exact version also counts the tags of its own channel.
    assert.throws(() => releasePlan('11.0.0-next.1'), /increase/);
    git('switch', 'release/next');
    const plan = releasePlan('prerelease');
    assert.equal(plan.version, '11.0.0-next.3');
    assert.equal(plan.previousTag, 'v11.0.0-next.2');
  });
});

test('increments from a prerelease with nonzero minor or patch follow semver', () => {
  fixture(() => {
    release('11.2.3-alpha.0');
    assert.equal(releasePlan('patch').version, '11.2.3');
    assert.equal(releasePlan('minor').version, '11.3.0');
    assert.equal(releasePlan('major').version, '12.0.0');
  });
});

test('rejects reused tags, non-increasing versions and malformed input', () => {
  fixture(() => {
    assert.throws(() => releasePlan('1.0.0'), /increase/);
    assert.throws(() => releasePlan('preminor'), /exact release/);
    assert.throws(() => releasePlan('01.0.1'), /exact release/);
    git('commit', '--allow-empty', '-m', 'feat: new major');
    git('tag', 'v2.0.0');
    assert.throws(() => releasePlan('major'), /already exists/);
  });
});

test('Release Please bumps the version of every listed package', () => {
  const extraFiles = releaseConfig.packages['.']?.['extra-files'] ?? [];
  for (const name of releasePackages)
    assert.ok(
      extraFiles.some(
        ({ path, jsonpath }) =>
          path === `packages/${name}/package.json` && jsonpath === '$.version'
      ),
      name
    );
});

test('every version and internal pin Release Please bumps must match the release version', () => {
  for (const { path, jsonpath } of [
    { path: 'package.json', jsonpath: '$.version' },
    ...(releaseConfig.packages['.']?.['extra-files'] ?? []),
  ]) {
    const [, field, dependency] =
      /^\$\.(\w+)(?:\['(.+)'\])?$/.exec(jsonpath) ?? [];
    assert.ok(field, jsonpath);
    fixture((directory) => {
      validateReleaseVersions('1.0.0');
      const manifestPath = join(directory, path);
      const metadata = JSON.parse(readFileSync(manifestPath, 'utf8'));
      if (dependency) metadata[field][dependency] = '0.9.0';
      else metadata[field] = '0.9.0';
      writeFileSync(manifestPath, JSON.stringify(metadata));
      assert.throws(
        () => validateReleaseVersions('1.0.0'),
        new RegExp(`${path}: .*does not match`)
      );
    });
  }
});

test('version parsing accepts prereleases and rejects build metadata and unsafe components', () => {
  assert.deepEqual(parseVersion('10.1.0'), [10, 1, 0]);
  assert.deepEqual(parseVersion('11.0.0-next.0'), [11, 0, 0]);
  for (const invalid of [
    'patch',
    'v10.0.0',
    '10.0.0+build',
    '10.0.0-',
    '10.0.0-01',
    '10.0.0-beta..1',
    '999999999999999999.0.0',
  ]) {
    assert.throws(() => parseVersion(invalid));
  }
});

test('prereleases rank below their stable version', () => {
  const ordered = [
    '10.3.0',
    '11.0.0-alpha',
    '11.0.0-alpha.1',
    '11.0.0-beta.2',
    '11.0.0-beta.10',
    '11.0.0-next.0',
    '11.0.0',
  ];
  for (const [index, version] of ordered.entries()) {
    const next = ordered[index + 1];
    if (next)
      assert.ok(compareVersions(version, next) < 0, `${version} < ${next}`);
  }
});

test('a prerelease lane starts from an exact version and continues with prerelease increments', () => {
  fixture(() => {
    assert.throws(() => releasePlan('prerelease'), /exact version/);
    git('switch', '-c', 'release/next');
    assert.equal(releasePlan('2.0.0-next.0').version, '2.0.0-next.0');
    setVersion('2.0.0-next.0');
    git('commit', '-am', 'chore: release 2.0.0-next.0');
    git('tag', 'v2.0.0-next.0');
    assert.equal(releasePlan('prerelease').version, '2.0.0-next.1');
    assert.equal(releasePlan('major').version, '2.0.0');
    assert.equal(releasePlan('patch').previousTag, 'v2.0.0-next.0');
    assert.throws(() => releasePlan('2.0.0-next.0'), /increase/);
    assert.throws(() => releasePlan('2.0.0-alpha.0'), /increase/);
  });
});

test('a release waits for every check and fails on unsuccessful CI', () => {
  const success = { status: 'COMPLETED', conclusion: 'SUCCESS' };
  assert.equal(
    releaseChecksReady([success, { status: 'IN_PROGRESS', conclusion: '' }]),
    false
  );
  assert.equal(releaseChecksReady([success, { state: 'PENDING' }]), false);
  assert.equal(releaseChecksReady([]), false);
  assert.equal(
    releaseChecksReady([
      success,
      { status: 'COMPLETED', conclusion: 'SKIPPED' },
      { state: 'SUCCESS' },
    ]),
    true
  );
  assert.throws(
    () => releaseChecksReady([{ status: 'COMPLETED', conclusion: 'FAILURE' }]),
    /failed/
  );
  assert.throws(() => releaseChecksReady([{ state: 'ERROR' }]), /failed/);
});

test('maintenance releases cannot move the latest npm channel backwards', async () => {
  const stub = mock.method(globalThis, 'fetch', async () =>
    Response.json({ version: '10.1.0' })
  );
  try {
    assert.equal(await distributionTag('9.8.4'), 'maintenance-9.8');
    assert.equal(await distributionTag('10.0.2'), 'maintenance-10.0');
    assert.equal(await distributionTag('10.1.1'), 'latest');
    assert.equal(await distributionTag('11.0.0'), 'latest');
  } finally {
    stub.mock.restore();
  }
});

test('prereleases publish to their named channel and never to latest', async () => {
  const stub = mock.method(globalThis, 'fetch', async () =>
    Response.json({ version: '10.3.0' })
  );
  try {
    assert.equal(await distributionTag('11.0.0-beta.0'), 'beta');
    assert.equal(await distributionTag('11.0.0-beta.12'), 'beta');
    assert.equal(await distributionTag('11.0.0-rc'), 'rc');
    await assert.rejects(distributionTag('11.0.0-0'), /channel name/);
    await assert.rejects(distributionTag('11.0.0-latest.1'), /channel name/);
  } finally {
    stub.mock.restore();
  }
});

test('partial publication retries skip only packages from the same release commit', async () => {
  const published = new Set<string>();
  const stub = mock.method(
    globalThis,
    'fetch',
    async (input: string | URL | Request) =>
      published.has(String(input).split('/').at(-2) ?? '')
        ? Response.json({ gitHead: 'release-commit' })
        : new Response('', { status: 404 })
  );
  try {
    assert.deepEqual(
      await pendingPackages('10.1.0', 'release-commit'),
      releasePackages
    );
    const [first = ''] = releasePackages;
    published.add(first);
    assert.deepEqual(
      await pendingPackages('10.1.0', 'release-commit'),
      releasePackages.slice(1)
    );
    await verifyPublication(first, '10.1.0', 'release-commit');
    await assert.rejects(
      pendingPackages('10.1.0', 'another-commit'),
      /different commit/
    );
  } finally {
    stub.mock.restore();
  }
});

test('registry errors fail preflight rather than treating a version as unpublished', async () => {
  const stub = mock.method(
    globalThis,
    'fetch',
    async () => new Response('', { status: 503 })
  );
  try {
    await assert.rejects(pendingPackages('10.1.0', 'release-commit'), /503/);
  } finally {
    stub.mock.restore();
  }
});

test('every trusted publisher must pass before publication can start', async () => {
  const oldUrl = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const oldToken = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  process.env.ACTIONS_ID_TOKEN_REQUEST_URL =
    'https://oidc.example.invalid/token';
  process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN = 'fixture';
  const requests: string[] = [];
  const stub = mock.method(
    globalThis,
    'fetch',
    async (input: string | URL | Request) => {
      const url = String(input);
      requests.push(url);
      if (url.startsWith('https://oidc.example.invalid/'))
        return Response.json({ value: 'fixture-identity' });
      if (url.endsWith('/package/react-native-graph-next'))
        return new Response('', { status: 403 });
      return Response.json({ token: 'fixture-exchange' });
    }
  );
  try {
    await assert.rejects(
      checkTrustedPublishers(['react-native-graph', 'react-native-graph-next']),
      /react-native-graph-next: npm OIDC exchange failed/
    );
    assert.equal(requests.length, 4);
    assert.ok(requests[0]?.includes('audience=npm%3Aregistry.npmjs.org'));
    assert.ok(requests[1]?.endsWith('/package/react-native-graph'));
  } finally {
    stub.mock.restore();
    if (oldUrl === undefined) delete process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
    else process.env.ACTIONS_ID_TOKEN_REQUEST_URL = oldUrl;
    if (oldToken === undefined)
      delete process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
    else process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN = oldToken;
  }
});

test('Release Please updates every public version and keeps the configured changelog groups', async () => {
  const options = releaseConfig.packages['.'];
  assert.ok(options);
  const client = await GitHub.create({
    owner: 'margelo',
    repo: 'react-native-graph',
    token: 'fixture',
    defaultBranch: 'maintenance',
  });
  const manifest = readFileSync(
    new URL('../package.json', import.meta.url),
    'utf8'
  );
  const stub = mock.method(
    client,
    'getFileContentsOnBranch',
    async (path: string, branch: string) => {
      assert.equal(path, 'package.json');
      assert.equal(branch, 'maintenance');
      return {
        content: Buffer.from(manifest).toString('base64'),
        parsedContent: manifest,
        sha: 'fixture',
      };
    }
  );
  try {
    for (const version of ['2.0.0', '2.0.0-next.0', '11.0.0-alpha.0']) {
      const strategy = new Node({
        github: client,
        targetBranch: 'maintenance',
        releaseAs: version,
        includeComponentInTag: false,
        changelogSections: options['changelog-sections'],
        extraFiles: options['extra-files'],
      });
      const messages = [
        'feat!: add new graph mode',
        'perf: improve path drawing',
        'fix: fix selection dot position',
        'refactor: simplify gestures',
        'chore: update build flow',
        'chore(deps): bump Skia',
        'docs: explain ranges',
      ];
      const pr = await strategy.buildReleasePullRequest(
        parseConventionalCommits(
          messages.map((message, index) => ({
            message,
            sha: String(index + 1).repeat(40),
          }))
        ),
        {
          tag: new TagName(Version.parse('1.0.0')),
          sha: 'baseline',
          notes: '',
        }
      );
      assert.ok(pr);
      const changelog = pr.updates
        .find((update) => update.path === 'CHANGELOG.md')
        ?.updater.updateContent(undefined);
      assert.ok(changelog);
      assert.match(versionChangelog(changelog, version), /BREAKING CHANGES/);
      for (const section of [
        'Features',
        'Performance Improvements',
        'Bug Fixes',
        'Code Refactoring',
        'Project configuration and build flow',
        'Dependency Upgrades',
        'Documentation',
        'BREAKING CHANGES',
      ]) {
        assert.ok(changelog.includes(section), section);
      }
      const contents = new Map<string, string>();
      for (const update of pr.updates) {
        // The Node strategy also proposes samples/package.json, which this repository does not have.
        if (
          !update.path.endsWith('package.json') ||
          update.path.startsWith('samples/')
        )
          continue;
        const original =
          contents.get(update.path) ??
          readFileSync(new URL('../' + update.path, import.meta.url), 'utf8');
        contents.set(update.path, update.updater.updateContent(original));
      }
      fixture((directory) => {
        for (const [path, content] of contents)
          writeFileSync(join(directory, path), content);
        validateReleaseVersions(version);
      });
    }
  } finally {
    stub.mock.restore();
  }
});

test('verification keeps polling through connection errors until npm shows the version', async () => {
  let requests = 0;
  const stub = mock.method(globalThis, 'fetch', async () => {
    requests++;
    if (requests === 1) throw new TypeError('fetch failed');
    if (requests === 2) return new Response('', { status: 404 });
    if (requests === 3) return new Response('', { status: 503 });
    return Response.json({ gitHead: 'release-commit' });
  });
  try {
    await verifyPublication(
      'react-native-graph',
      '11.0.0-next.0',
      'release-commit',
      1
    );
    assert.equal(requests, 4);
  } finally {
    stub.mock.restore();
  }
});

function fixture(run: (directory: string) => void): void {
  const directory = mkdtempSync(join(tmpdir(), 'graph-release-plan-'));
  const original = process.cwd();
  try {
    process.chdir(directory);
    git('init', '-b', 'main');
    git('config', 'user.name', 'Christoph Pader');
    git('config', 'user.email', 'release-test@example.invalid');
    // These disposable fixture commits are never pushed and do not need a CI signing key.
    git('config', 'commit.gpgsign', 'false');
    const pins = Object.fromEntries(
      releasePackages.map((name) => [name, '1.0.0'])
    );
    for (const path of [
      'package.json',
      ...releasePackages.map((name) => `packages/${name}/package.json`),
    ]) {
      mkdirSync(join(directory, path, '..'), { recursive: true });
      writeFileSync(
        path,
        JSON.stringify({
          version: '1.0.0',
          dependencies: pins,
          devDependencies: pins,
          peerDependencies: pins,
        })
      );
    }
    git('add', '.');
    git('commit', '-m', 'chore: initial release');
    git('tag', 'v1.0.0');
    run(directory);
  } finally {
    process.chdir(original);
    rmSync(directory, { recursive: true, force: true });
  }
}

function release(version: string): void {
  writeFileSync('package.json', JSON.stringify({ version }));
  git('commit', '-am', `chore: release ${version}`);
  git('tag', `v${version}`);
}

function git(...args: string[]): void {
  execFileSync('git', args, { stdio: 'pipe' });
}

function setVersion(version: string): void {
  const metadata = JSON.parse(readFileSync('package.json', 'utf8'));
  writeFileSync('package.json', JSON.stringify({ ...metadata, version }));
}

test('a release is tagged only after the full checks pass on its merge commit', () => {
  const workflow = readRepositoryFile('.github/workflows/release.yml');
  const preflight = workflowJob(workflow, 'preflight');
  assert.match(preflight, /needs: \[release-please, merge\]/);
  assert.match(
    preflight,
    /ref: \$\{\{ needs\.merge\.outputs\.sha \|\| needs\.release-please\.outputs\.sha \|\| inputs\.release_tag \}\}/
  );
  const tag = workflowJob(workflow, 'tag');
  assert.match(tag, /needs: \[preflight, release-please, merge\]/);
  assert.match(tag, /needs\.preflight\.result == 'success'/);
  assert.match(
    tag,
    /RELEASE_SHA: \$\{\{ needs\.merge\.outputs\.sha \|\| needs\.release-please\.outputs\.sha \}\}/
  );
  const publish = workflowJob(workflow, 'publish');
  assert.match(publish, /needs: \[preflight, tag\]/);
  assert.match(publish, /needs\.preflight\.result == 'success'/);
  assert.match(
    publish,
    /RELEASE_TAG: \$\{\{ needs\.tag\.outputs\.tag \|\| inputs\.release_tag \}\}/
  );
  assert.match(workflowJob(workflow, 'prepare'), /needs: release-please\n/);
});

test('only the post-check tag job creates releases', () => {
  for (const script of ['release-on-push.ts', 'merge-release.ts']) {
    assert.doesNotMatch(
      readRepositoryFile(`scripts/${script}`),
      /createReleases/,
      script
    );
  }
  assert.match(readRepositoryFile('scripts/tag-release.ts'), /createReleases/);
});

test('only resumed tags without the web smoke test use the original export', () => {
  const releaseWorkflow = readRepositoryFile('.github/workflows/release.yml');
  const ci = readRepositoryFile('.github/workflows/ci.yml');
  assert.match(
    workflowJob(releaseWorkflow, 'preflight'),
    /resume: \$\{\{ inputs\.release_tag != '' \}\}/
  );
  const web = workflowJob(ci, 'build-web');
  assert.match(
    web,
    /inputs\.resume && hashFiles\('examples\/react-native\/scripts\/smoke-web\.mjs'\) == '' \}\}\s+run: bun example expo export --platform web/
  );
  assert.match(
    web,
    /!inputs\.resume \|\| hashFiles\('examples\/react-native\/scripts\/smoke-web\.mjs'\) != '' \}\}\s+run: \|\s+bun example:react-native export:web\s+bun example:react-native test:web/
  );
});

test('release checks build the requested commit', () => {
  const ci = readRepositoryFile('.github/workflows/ci.yml');
  for (const job of ['checks', 'build-library', 'build-web']) {
    assert.match(
      workflowJob(ci, job),
      /ref: \$\{\{ inputs\.ref \}\}/,
      `ci.yml ${job}`
    );
  }
});

test('only resumed tags without the new checks use the original release checks', () => {
  const releaseWorkflow = readRepositoryFile('.github/workflows/release.yml');
  const ci = readRepositoryFile('.github/workflows/ci.yml');
  assert.match(
    workflowJob(releaseWorkflow, 'preflight'),
    /resume: \$\{\{ inputs\.release_tag != '' \}\}/
  );
  assert.match(
    workflowJob(ci, 'checks'),
    /!inputs\.resume \|\| hashFiles\('compat\/package\.json'\) != '' \}\}\s+run: bun run typecheck:compat/
  );
});

function readRepositoryFile(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

function workflowJob(workflow: string, name: string): string {
  const job = workflow.match(
    new RegExp(`\\n  ${name}:\\n([\\s\\S]*?)(?=\\n  [a-z-]+:\\n|$)`)
  )?.[1];
  assert.ok(job, `missing job ${name}`);
  return job;
}
