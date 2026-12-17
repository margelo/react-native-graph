import { GitHub, Manifest } from 'release-please';
import { output } from './release-plan.ts';

const { GH_TOKEN, GITHUB_REPOSITORY, GITHUB_REF_NAME } = process.env;
if (!GH_TOKEN || !GITHUB_REPOSITORY || !GITHUB_REF_NAME) {
  throw new Error('Release token, repository and branch are required.');
}
const [owner, repo] = GITHUB_REPOSITORY.split('/');
if (!owner || !repo) throw new Error('Invalid GitHub repository.');
const github = await GitHub.create({
  owner,
  repo,
  token: GH_TOKEN,
  defaultBranch: GITHUB_REF_NAME,
});
const manifest = () =>
  Manifest.fromManifest(
    github,
    GITHUB_REF_NAME,
    'release-please-config.json',
    '.release-please-manifest.json'
  );

// A merged release PR is tagged only after the release checks pass on its merge commit, in tag-release.ts.
// Later runs still pick up a merged PR whose run was cancelled or failed, because its label stays pending.
const [release] = await (await manifest()).buildReleases();
if (release) {
  output('release', release.tag.toString());
  output('sha', release.sha);
}

// Conventional commits since the last release decide the patch, minor or major bump.
const [pr] = (await (await manifest()).createPullRequests()).filter(
  (candidate) => candidate !== undefined
);
// Release Please returns nothing when the open PR is already current, but its lockfile may still need a commit.
const branch = pr?.headBranchName ?? (await openReleaseBranch(GITHUB_REF_NAME));
if (branch) output('branch', branch);

/** Find the branch of the open release PR, which Release Please labels as pending. */
async function openReleaseBranch(target: string): Promise<string | undefined> {
  for await (const open of github.pullRequestIterator(target, 'OPEN')) {
    if (open.labels.includes('autorelease: pending'))
      return open.headBranchName;
  }
}
