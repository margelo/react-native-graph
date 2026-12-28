import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  compareVersions,
  git,
  validateReleaseVersions,
} from './release-plan.ts';
import {
  channelVersion,
  checkTrustedPublishers,
  distributionTag,
  hasStableRelease,
  pendingPackages,
  releasePackages,
  verifyPublication,
} from './release-registry.ts';

/** Build and validate all packages before publishing any package from the selected tag.
 * Checks internal versions, repository metadata, lockfiles, source cleanliness, existing publications and trusted publishers.
 * Never moves a channel back to an older version.
 * Retries skip packages whose registry metadata records the same release commit.
 * A version npm still processes from an earlier attempt counts as published once verification confirms its commit.
 * @param version Exact version already committed and tagged by Release Please.
 * @throws Before publication on failed validation, or after publication if registry verification fails.
 */
export async function publishRelease(version: string): Promise<void> {
  validateReleaseVersions(version);
  const repository = process.env.GITHUB_REPOSITORY;
  if (!repository) throw new Error('GITHUB_REPOSITORY is required.');
  validateRepositoryMetadata(repository);
  const commit = git('rev-parse', 'HEAD');
  if (git('rev-list', '-n', '1', `v${version}`) !== commit)
    throw new Error('Release tag does not match HEAD.');
  execFileSync('bun', ['run', 'check:lockfile'], { stdio: 'inherit' });
  // The release checks already linted, typechecked and tested this commit, so only the builds remain.
  for (const name of releasePackages) {
    const cwd = packageDirectory(name);
    if (hasScript(cwd, 'prepublishOnly'))
      execFileSync('bun', ['run', 'prepublishOnly'], { cwd, stdio: 'inherit' });
  }
  if (git('status', '--porcelain', '--untracked-files=no'))
    throw new Error(
      'Package builds changed tracked files. Fix and commit them before publishing.'
    );
  const pending = await pendingPackages(version, commit);
  await checkTrustedPublishers(pending);
  const tag = await distributionTag(version);
  for (const name of pending) {
    const current = await channelVersion(name, tag);
    if (current && compareVersions(current, version) > 0)
      throw new Error(
        `${name}: ${tag} already serves ${current}. Publishing ${version} would move it back.`
      );
  }
  // npm shows a package page README only from a version published to latest, so packages without a stable release publish prereleases there.
  const prereleaseOnly = new Set<string>();
  if (tag !== 'latest')
    for (const name of releasePackages)
      if (!(await hasStableRelease(name))) prereleaseOnly.add(name);
  const npmVersion = execFileSync('npm', ['--version'], {
    encoding: 'utf8',
  }).trim();
  if (compareVersions(npmVersion, '11.21.0') < 0)
    throw new Error(
      `npm ${npmVersion} cannot stage packages and move dist-tags with trusted publishing. Use npm 11.21.0 or newer.`
    );
  const stagedToChannel = new Set<string>();
  for (const name of pending) {
    // npm's CLI exchanges GitHub OIDC credentials and records provenance without a publishing token.
    // A staged version stays private until a maintainer approves it with 2FA on npmjs.com.
    const result = spawnSync(
      'npm',
      [
        'stage',
        'publish',
        '--access',
        'public',
        '--provenance',
        '--tag',
        prereleaseOnly.has(name) ? 'latest' : tag,
        '--workspaces=false',
        // Every package's prepublishOnly hook, if any, ran before the first registry write.
        '--ignore-scripts',
      ],
      {
        cwd: packageDirectory(name),
        stdio: ['inherit', 'inherit', 'pipe'],
        encoding: 'utf8',
      }
    );
    const stderr = result.stderr ?? '';
    process.stderr.write(stderr);
    // npm rejects staging a version again until a maintainer approves or rejects the earlier one.
    const stagedByEarlierAttempt = /previously staged version/.test(stderr);
    if (result.status !== 0 && !stagedByEarlierAttempt)
      throw new Error(`${name}: npm stage publish failed.`, {
        cause: result.error,
      });
    // An earlier attempt may have staged the version for another channel.
    if (!stagedByEarlierAttempt && !prereleaseOnly.has(name))
      stagedToChannel.add(name);
  }
  if (pending.length)
    console.log(
      `Approve the staged ${version} packages in npmjs.com's Staged Packages tab.`
    );
  // Verify after staging every package, so one approval covers them all.
  for (const name of pending) await verifyPublication(name, version, commit);
  // Staging sets latest itself, so stable releases stop here.
  if (tag === 'latest') return;
  // Retries repair the channel of already published versions too. Moving it needs "Allow npm dist-tag" on the trusted publisher.
  for (const name of releasePackages) {
    if (stagedToChannel.has(name)) continue;
    const current = await channelVersion(name, tag);
    if (current && compareVersions(current, version) >= 0) continue;
    const result = spawnSync(
      'npm',
      ['dist-tag', 'add', `${name}@${version}`, tag, '--workspaces=false'],
      { cwd: packageDirectory(name), stdio: 'inherit' }
    );
    if (result.status !== 0)
      throw new Error(`${name}: npm dist-tag ${tag} failed.`, {
        cause: result.error,
      });
  }
}

/** Require every published manifest to name this repository and its own directory.
 * npm rejects a provenance bundle whose repository URL differs from the workflow's repository.
 * @param repository GitHub owner and name, such as margelo/graph.
 * @throws If a package's repository URL or directory differs.
 */
export function validateRepositoryMetadata(repository: string): void {
  const url = `git+https://github.com/${repository}.git`;
  for (const name of releasePackages) {
    const directory = packageDirectory(name);
    const manifest: unknown = JSON.parse(
      readFileSync(`${directory}/package.json`, 'utf8')
    );
    const metadata =
      manifest && typeof manifest === 'object' && 'repository' in manifest
        ? manifest.repository
        : undefined;
    const isRepositoryValid =
      !!metadata &&
      typeof metadata === 'object' &&
      'url' in metadata &&
      metadata.url === url &&
      'directory' in metadata &&
      metadata.directory === directory;
    if (!isRepositoryValid)
      throw new Error(
        `${name}: repository must have url ${url} and directory ${directory}.`
      );
  }
}

function packageDirectory(name: string): string {
  return `packages/${name}`;
}

function hasScript(directory: string, script: string): boolean {
  const manifest: unknown = JSON.parse(
    readFileSync(`${directory}/package.json`, 'utf8')
  );
  if (!manifest || typeof manifest !== 'object' || !('scripts' in manifest))
    return false;
  const { scripts } = manifest;
  return !!scripts && typeof scripts === 'object' && script in scripts;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const version = process.argv[2];
  if (!version) throw new Error('Provide the release version.');
  await publishRelease(version);
}
