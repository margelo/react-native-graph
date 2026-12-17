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
  checkTrustedPublisher,
  distributionTag,
  isPublished,
  packageDirectory,
  releasePackage,
  verifyPublication,
} from './release-registry.ts';

/** Build and validate the library before publishing it from the selected tag.
 * Checks versions, repository metadata, the lockfile, source cleanliness, an existing publication and the trusted publisher.
 * A retry skips publication when the registry records the same release commit.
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
  // The release checks already linted, typechecked and tested this commit, so only the build remains.
  execFileSync('bun', ['run', 'prepare'], {
    cwd: packageDirectory,
    stdio: 'inherit',
  });
  if (git('status', '--porcelain', '--untracked-files=no'))
    throw new Error(
      'The library build changed tracked files. Fix and commit them before publishing.'
    );
  if (await isPublished(version, commit)) return;
  await checkTrustedPublisher();
  const tag = await distributionTag(version);
  const npmVersion = execFileSync('npm', ['--version'], {
    encoding: 'utf8',
  }).trim();
  if (compareVersions(npmVersion, '11.21.0') < 0)
    throw new Error(
      `npm ${npmVersion} cannot stage packages with trusted publishing. Use npm 11.21.0 or newer.`
    );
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
      tag,
      '--workspaces=false',
      // The library was built above, before the first registry write.
      '--ignore-scripts',
    ],
    {
      cwd: packageDirectory,
      stdio: ['inherit', 'inherit', 'pipe'],
      encoding: 'utf8',
    }
  );
  const stderr = result.stderr ?? '';
  process.stderr.write(stderr);
  // npm rejects staging a version again until a maintainer approves or rejects the earlier one.
  const stagedByEarlierAttempt = /previously staged version/.test(stderr);
  if (result.status !== 0 && !stagedByEarlierAttempt)
    throw new Error(`${releasePackage}: npm stage publish failed.`, {
      cause: result.error,
    });
  console.log(
    `Approve the staged ${releasePackage}@${version} in npmjs.com's Staged Packages tab.`
  );
  await verifyPublication(version, commit);
}

/** Require the published manifest to name this repository and its own directory.
 * npm rejects a provenance bundle whose repository URL differs from the workflow's repository.
 * @param repository GitHub owner and name, such as margelo/react-native-graph.
 * @throws If the package's repository URL or directory differs.
 */
export function validateRepositoryMetadata(repository: string): void {
  const url = `git+https://github.com/${repository}.git`;
  const manifest: unknown = JSON.parse(
    readFileSync(`${packageDirectory}/package.json`, 'utf8')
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
    metadata.directory === packageDirectory;
  if (!isRepositoryValid)
    throw new Error(
      `${releasePackage}: repository must have url ${url} and directory ${packageDirectory}.`
    );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const version = process.argv[2];
  if (!version) throw new Error('Provide the release version.');
  await publishRelease(version);
}
