import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const repositoryDirectory = fileURLToPath(new URL('../..', import.meta.url))
const docsDirectory = join(repositoryDirectory, 'docs')
const archiveDirectory = join(docsDirectory, 'api-archives')
const manifestPath = join(archiveDirectory, 'manifest.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const requestedVersions = process.argv.slice(2)
assert.equal(manifest.format, 1)
for (const version of requestedVersions) {
  assert.ok(
    manifest.releases.some((release) => release.version === version),
    `Unknown version: ${version}`,
  )
}

// The release tags have no docs/ directory, so the current TypeDoc setup runs against the exported package.
const toolingFiles = [
  'typedoc.json',
  'typedoc.config.mjs',
  'typedoc-fumadocs.mjs',
  'site-repository.mjs',
  'api-package-intros.mjs',
]
const generatorPackages = [
  'typedoc',
  'typedoc-plugin-markdown',
  'typedoc-plugin-frontmatter',
  'typescript',
]

for (const release of manifest.releases) {
  if (requestedVersions.length && !requestedVersions.includes(release.version))
    continue
  const commit = execFileSync('git', ['rev-parse', `${release.tag}^{commit}`], {
    cwd: repositoryDirectory,
    encoding: 'utf8',
  }).trim()
  assert.equal(commit, release.commit, `Release tag moved: ${release.tag}`)
  const temporaryDirectory = realpathSync(
    mkdtempSync(join(tmpdir(), 'graph-api-release-')),
  )
  try {
    const source = execFileSync(
      'git',
      ['archive', release.commit, release.package, 'tsconfig.base.json'],
      { cwd: repositoryDirectory, maxBuffer: 128 * 1024 * 1024 },
    )
    execFileSync('tar', ['-x', '-C', temporaryDirectory], { input: source })
    // The release's dependencies match this workspace's, so TypeScript resolves them from its node_modules.
    symlinkSync(
      join(repositoryDirectory, 'node_modules'),
      join(temporaryDirectory, 'node_modules'),
      'dir',
    )
    const toolingDirectory = join(temporaryDirectory, 'docs')
    mkdirSync(toolingDirectory)
    for (const file of toolingFiles) {
      copyFileSync(join(docsDirectory, file), join(toolingDirectory, file))
    }
    const optionsPath = join(toolingDirectory, 'typedoc.json')
    const options = JSON.parse(readFileSync(optionsPath, 'utf8'))
    options.entryPoints = [`../${release.package}`]
    writeFileSync(optionsPath, JSON.stringify(options))
    writeFileSync(
      join(toolingDirectory, 'tsconfig.typedoc.json'),
      JSON.stringify({
        extends: '../tsconfig.base.json',
        compilerOptions: { noEmit: true, rootDir: '..' },
        files: [`../${release.package}/src/index.ts`],
      }),
    )
    execFileSync(
      process.execPath,
      [
        join(repositoryDirectory, 'node_modules/typedoc/bin/typedoc'),
        '--options',
        'typedoc.config.mjs',
      ],
      {
        cwd: toolingDirectory,
        env: {
          ...process.env,
          VERCEL_GIT_REPO_OWNER: 'margelo',
          VERCEL_GIT_REPO_SLUG: 'react-native-graph',
          VERCEL_GIT_COMMIT_SHA: release.commit,
          API_EDITION: release.version,
        },
        stdio: 'inherit',
      },
    )
    const files = readGeneratedFiles(join(toolingDirectory, 'content/api'))
    verifySourceLinks({ files, release, temporaryDirectory })
    const generator = Object.fromEntries(
      generatorPackages.map((name) => {
        const path = join(
          repositoryDirectory,
          'node_modules',
          name,
          'package.json',
        )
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
    mkdirSync(archiveDirectory, { recursive: true })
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
    console.log(
      `Archived ${release.tag}: ${release.pages} pages, ${release.bytes} bytes`,
    )
  } finally {
    rmSync(temporaryDirectory, { recursive: true, force: true })
  }
}
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)

function readGeneratedFiles(directory, prefix = '') {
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

function verifySourceLinks({ files, release, temporaryDirectory }) {
  let sourceLinks = 0
  for (const [path, contents] of Object.entries(files)) {
    assert.ok(!contents.includes(temporaryDirectory), `Local path in ${path}`)
    assert.ok(
      !contents.includes(repositoryDirectory),
      `Checkout path in ${path}`,
    )
    for (const [, revision, sourcePath] of contents.matchAll(
      /https:\/\/github\.com\/margelo\/react-native-graph\/blob\/([^/]+)\/([^\s)#]+)/g,
    )) {
      assert.equal(revision, release.commit, `Unpinned source URL in ${path}`)
      assert.ok(
        sourcePath.startsWith(`${release.package}/src/`) &&
          existsSync(join(temporaryDirectory, sourcePath)),
        `Missing release source ${sourcePath} in ${path}`,
      )
      sourceLinks++
    }
  }
  assert.ok(sourceLinks > 0, `Missing source URLs for ${release.tag}`)
}
