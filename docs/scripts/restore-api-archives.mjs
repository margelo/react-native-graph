import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { hasWorkingPackages, manifest, readArchive } from './api-archive.mjs'

const docsDirectory = fileURLToPath(new URL('..', import.meta.url))
// generate-api.mjs builds the working edition where its packages exist.
const releases = hasWorkingPackages
  ? manifest.releases
  : [manifest.working, ...manifest.releases]

const archives = releases.map((release) => {
  assert.match(release.version, /^\d+(?:\.\d+)?(?:\.x|-[a-z][a-z0-9-]*)$/)
  assert.match(release.commit, /^[a-f0-9]{40}$/)
  const compressed = readArchive(release)
  assert.equal(
    createHash('sha256').update(compressed).digest('hex'),
    release.sha256,
    `API archive checksum mismatch: ${release.version}`,
  )
  const archive = JSON.parse(gunzipSync(compressed).toString('utf8'))
  assert.equal(archive.format, 1)
  assert.equal(archive.version, release.version)
  assert.equal(archive.tag, release.tag)
  assert.equal(archive.commit, release.commit)
  const entries = Object.entries(archive.files)
  assert.equal(entries.length, release.files)
  assert.equal(
    entries.filter(([path]) => path.endsWith('.mdx')).length,
    release.pages,
  )
  assert.ok(Object.hasOwn(archive.files, 'index.mdx'), 'Missing API index')
  for (const [path, content] of entries) {
    const hasSafePath =
      !posix.isAbsolute(path) &&
      posix.normalize(path) === path &&
      !path.split('/').includes('..') &&
      !/[\\:]/.test(path) &&
      /(?:\.mdx|(?:^|\/)meta\.json)$/.test(path)
    assert.ok(hasSafePath, `Invalid API archive path: ${path}`)
    assert.equal(typeof content, 'string', `Invalid API file: ${path}`)
    if (path.endsWith('.mdx')) checkPage(release, archive.files, path, content)
  }
  return { release, entries }
})

for (const { release, entries } of archives) {
  const segments =
    release === manifest.working
      ? ['content', 'api']
      : ['content', 'versions', release.version, 'api']
  let destination = docsDirectory
  for (const segment of segments) {
    destination = join(destination, segment)
    assert.ok(
      !existsSync(destination) || !lstatSync(destination).isSymbolicLink(),
      `Refusing to restore through a symlink: ${destination}`,
    )
  }
  rmSync(destination, { recursive: true, force: true })
  for (const [path, content] of entries) {
    const target = join(destination, path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
  console.log(
    `Restored ${release.version}: ${release.pages} API pages (${release.files} files)`,
  )
}

// Checks what scripts/check-api.mjs checks for the working edition, without the release's source files.
function checkPage(release, files, path, content) {
  const sources =
    release === manifest.working
      ? 'packages/'
      : posix.join(release.package, 'src/')
  assert.match(content, /^---\ntitle: .+\n/, `Missing title in ${path}`)
  for (const [, href] of content.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (href.startsWith('https://github.com/')) {
      assert.ok(
        // Archives from before the repository rename link to react-native-graph.
        ['graph', 'react-native-graph'].some((repository) =>
          href.startsWith(
            `https://github.com/margelo/${repository}/blob/${release.commit}/${sources}`,
          ),
        ),
        `Source link not pinned to ${release.commit} in ${path}: ${href}`,
      )
      continue
    }
    const route = /^\/api(?:\/([^#?]*))?(?:[#?].*)?$/.exec(href)
    if (!route) continue
    const target = route[1]?.replace(/\/$/, '')
    assert.ok(
      !target ||
        Object.hasOwn(files, `${target}.mdx`) ||
        Object.hasOwn(files, `${target}/index.mdx`),
      `Missing API link target in ${path}: ${href}`,
    )
  }
}
