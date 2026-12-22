import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const archiveDirectory = fileURLToPath(
  new URL('../api-archives/', import.meta.url),
)
const manifestPath = join(archiveDirectory, 'manifest.json')
const nodeModules = new URL('../../node_modules/', import.meta.url)
const generatorPackages = [
  'typedoc',
  'typedoc-plugin-markdown',
  'typedoc-plugin-frontmatter',
  'typescript',
]

export const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
assert.equal(manifest.format, 1, 'Unsupported API archive manifest')

/** main has no 2.0 packages yet, so it serves a snapshot of their reference. */
export const hasWorkingPackages = existsSync(
  new URL('../../packages/react-native-graph/package.json', import.meta.url),
)

export function readArchive({ version }) {
  return readFileSync(join(archiveDirectory, `${version}.json.gz`))
}

/** Writes the snapshot of an edition and its checksum. Commit both together. */
export function writeArchive(release, files) {
  const generator = Object.fromEntries(
    generatorPackages.map((name) => {
      const path = new URL(`${name}/package.json`, nodeModules)
      return [name, JSON.parse(readFileSync(path, 'utf8')).version]
    }),
  )
  const compressed = gzipSync(
    JSON.stringify({
      format: 1,
      version: release.version,
      tag: release.tag,
      commit: release.commit,
      generator,
      files,
    }),
    { level: 9 },
  )
  // zlib writes the host's OS into the gzip header, so pin it for the same bytes on macOS and Linux.
  compressed[9] = 255
  writeFileSync(
    join(archiveDirectory, `${release.version}.json.gz`),
    compressed,
  )
  release.sha256 = createHash('sha256').update(compressed).digest('hex')
  release.bytes = compressed.length
  release.files = Object.keys(files).length
  release.pages = Object.keys(files).filter((path) =>
    path.endsWith('.mdx'),
  ).length
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(
    `Archived ${release.version}: ${release.pages} pages, ${release.bytes} bytes`,
  )
}

export function readGeneratedFiles(directory, prefix = '') {
  return Object.fromEntries(
    readdirSync(join(directory, prefix), { withFileTypes: true })
      .sort((left, right) =>
        left.name < right.name ? -1 : left.name > right.name ? 1 : 0,
      )
      .flatMap((entry) => {
        const path = prefix ? `${prefix}/${entry.name}` : entry.name
        if (entry.isDirectory())
          return Object.entries(readGeneratedFiles(directory, path))
        assert.ok(
          entry.isFile() && /(?:\.mdx|(?:^|\/)meta\.json)$/.test(path),
          `Unexpected generated file: ${path}`,
        )
        return [[path, readFileSync(join(directory, path), 'utf8')]]
      }),
  )
}
