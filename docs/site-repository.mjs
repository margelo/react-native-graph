import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const repositoryDirectory = fileURLToPath(new URL('..', import.meta.url))
const { VERCEL_GIT_REPO_OWNER, VERCEL_GIT_REPO_SLUG } = process.env
const repositorySlug =
  VERCEL_GIT_REPO_OWNER && VERCEL_GIT_REPO_SLUG
    ? `${VERCEL_GIT_REPO_OWNER}/${VERCEL_GIT_REPO_SLUG}`
    : getCheckoutSlug()
export const repositoryUrl = `https://github.com/${repositorySlug}`

function getCheckoutSlug() {
  const remote = execFileSync('git', ['remote', 'get-url', 'origin'], {
    cwd: repositoryDirectory,
    encoding: 'utf8',
  }).trim()
  const slug = remote.match(
    /(?:^|[@/])github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i,
  )?.[1]
  if (!slug)
    throw new Error(
      'Set a GitHub origin or supply the Vercel repository owner and name to build source links.',
    )
  return slug
}

export const gitRevision =
  process.env.VERCEL_GIT_COMMIT_SHA ??
  execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: repositoryDirectory,
    encoding: 'utf8',
  }).trim()
