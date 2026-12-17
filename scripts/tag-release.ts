import { GitHub, Manifest } from 'release-please';
import { output } from './release-plan.ts';

const {
  GH_TOKEN,
  GITHUB_REPOSITORY,
  GITHUB_REF_NAME,
  RELEASE_TAG,
  RELEASE_SHA,
} = process.env;
if (
  !GH_TOKEN ||
  !GITHUB_REPOSITORY ||
  !GITHUB_REF_NAME ||
  !RELEASE_TAG ||
  !RELEASE_SHA
) {
  throw new Error(
    'Release token, repository, branch, tag and tested commit are required.'
  );
}
const [owner, repo] = GITHUB_REPOSITORY.split('/');
if (!owner || !repo) throw new Error('Invalid GitHub repository.');
const github = await GitHub.create({
  owner,
  repo,
  token: GH_TOKEN,
  defaultBranch: GITHUB_REF_NAME,
});
// Runs only after the release checks pass, so a tag always marks a tested commit.
const manifest = await Manifest.fromManifest(github, GITHUB_REF_NAME);
const releases = (await manifest.createReleases()).filter(
  (release) => release?.tagName === RELEASE_TAG
);
const [release] = releases;
if (releases.length !== 1 || !release)
  throw new Error(
    `Release Please did not create the ${RELEASE_TAG} draft. If it already exists, resume publication with release_tag.`
  );
if (release.sha !== RELEASE_SHA)
  throw new Error(
    `${RELEASE_TAG} points to ${release.sha}, but the release checks tested ${RELEASE_SHA}. Delete the tag and draft, then start a new release.`
  );
output('tag', RELEASE_TAG);
