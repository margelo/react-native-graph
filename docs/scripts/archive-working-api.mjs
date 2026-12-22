import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { gitRevision, repositoryDirectory } from '../site-repository.mjs'
import { manifest, readGeneratedFiles, writeArchive } from './api-archive.mjs'

const changedSources = execFileSync(
  'git',
  ['status', '--porcelain', '--', 'packages'],
  { cwd: repositoryDirectory, encoding: 'utf8' },
)
assert.equal(changedSources, '', 'Commit the changes in packages/ first')

manifest.working.commit = gitRevision
writeArchive(
  manifest.working,
  readGeneratedFiles(fileURLToPath(new URL('../content/api', import.meta.url))),
)
