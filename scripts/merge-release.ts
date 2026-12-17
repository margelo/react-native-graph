import { execFileSync } from 'node:child_process';
import {
  github,
  output,
  parseVersion,
  releaseChecksReady,
} from './release-plan.ts';

const {
  GH_TOKEN,
  GITHUB_REPOSITORY,
  GITHUB_REF_NAME,
  RELEASE_PR,
  RELEASE_VERSION,
} = process.env;
if (
  !GH_TOKEN ||
  !GITHUB_REPOSITORY ||
  !GITHUB_REF_NAME ||
  !RELEASE_PR ||
  !RELEASE_VERSION
) {
  throw new Error(
    'Release token, repository, branch, PR and version are required.'
  );
}
parseVersion(RELEASE_VERSION);
const expectedHead = prField('headRefOid');
for (let attempt = 0; ; attempt++) {
  if (prField('headRefOid') !== expectedHead)
    throw new Error(
      'Release PR changed while waiting. Start a new release run.'
    );
  const state = prField('state');
  if (state === 'CLOSED')
    throw new Error('Release PR was closed without merging.');
  if (state === 'MERGED') break;
  if (attempt >= 120)
    throw new Error(
      'Release PR still needs checks or required reviews. Complete them and rerun this job.'
    );
  // GitHub enforces required checks and reviews. Never use an admin override.
  const checks = github(
    'pr',
    'view',
    RELEASE_PR,
    '--repo',
    GITHUB_REPOSITORY,
    '--json',
    'statusCheckRollup',
    '--jq',
    '.statusCheckRollup'
  );
  if (releaseChecksReady(checks) && prField('mergeStateStatus') === 'CLEAN') {
    execFileSync(
      'gh',
      [
        'pr',
        'merge',
        RELEASE_PR,
        '--repo',
        GITHUB_REPOSITORY,
        '--squash',
        '--match-head-commit',
        expectedHead,
      ],
      { stdio: 'inherit' }
    );
  } else {
    console.log('Waiting for release PR checks and required reviews.');
    await new Promise((resolve) => setTimeout(resolve, 30_000));
  }
}
// The release checks run on this merge commit, then tag-release.ts tags it.
const mergeCommit = github(
  'pr',
  'view',
  RELEASE_PR,
  '--repo',
  GITHUB_REPOSITORY,
  '--json',
  'mergeCommit',
  '--jq',
  '.mergeCommit'
);
const mergeSha =
  mergeCommit && typeof mergeCommit === 'object' && 'oid' in mergeCommit
    ? mergeCommit.oid
    : undefined;
if (typeof mergeSha !== 'string' || !/^[0-9a-f]{40}$/.test(mergeSha))
  throw new Error('GitHub did not return the release merge commit.');
output('tag', `v${RELEASE_VERSION}`);
output('sha', mergeSha);

function prField(field: string): string {
  if (!RELEASE_PR || !GITHUB_REPOSITORY)
    throw new Error('Release PR and repository are required.');
  const metadata = github(
    'pr',
    'view',
    RELEASE_PR,
    '--repo',
    GITHUB_REPOSITORY,
    '--json',
    field
  );
  if (!metadata || typeof metadata !== 'object')
    throw new Error('Invalid PR metadata.');
  const value: unknown = Reflect.get(metadata, field);
  if (typeof value !== 'string') throw new Error(`Invalid PR field: ${field}`);
  return value;
}
