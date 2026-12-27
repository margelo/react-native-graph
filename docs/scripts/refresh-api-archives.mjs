import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { helperTypes } from '../api-release-docs.mjs'
import { manifest, readGeneratedFiles, writeArchive } from './api-archive.mjs'

const repositoryDirectory = fileURLToPath(new URL('../..', import.meta.url))
const docsDirectory = join(repositoryDirectory, 'docs')
const requestedVersions = process.argv.slice(2)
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
  'api-reference-model.mjs',
  'api-release-docs.mjs',
]

for (const release of manifest.releases) {
  if (requestedVersions.length && !requestedVersions.includes(release.version))
    continue
  // npm has 1.0.2, but its release commit was never tagged.
  const revision = release.tag ?? release.commit
  const commit = execFileSync('git', ['rev-parse', `${revision}^{commit}`], {
    cwd: repositoryDirectory,
    encoding: 'utf8',
  }).trim()
  assert.equal(commit, release.commit, `Release tag moved: ${release.tag}`)
  const { version: releaseVersion } = JSON.parse(
    execFileSync(
      'git',
      ['show', `${commit}:${posix.join(release.package, 'package.json')}`],
      { cwd: repositoryDirectory, encoding: 'utf8' },
    ),
  )
  const temporaryDirectory = realpathSync(
    mkdtempSync(join(tmpdir(), 'graph-api-release-')),
  )
  // Up to 1.4, the package is the repository root and has no tsconfig.base.json.
  const isRootPackage = release.package === '.'
  try {
    const source = execFileSync(
      'git',
      [
        'archive',
        release.commit,
        ...(isRootPackage ? ['src'] : [release.package, 'tsconfig.base.json']),
      ],
      { cwd: repositoryDirectory, maxBuffer: 128 * 1024 * 1024 },
    )
    execFileSync('tar', ['-x', '-C', temporaryDirectory], { input: source })
    if (isRootPackage) {
      // TypeDoc would follow the workspaces in the release's own package.json.
      writeFileSync(
        join(temporaryDirectory, 'package.json'),
        JSON.stringify({ name: 'react-native-graph' }),
      )
      copyFileSync(
        join(repositoryDirectory, 'tsconfig.base.json'),
        join(temporaryDirectory, 'tsconfig.base.json'),
      )
    }
    prepareReleaseTypes(join(temporaryDirectory, release.package, 'src'))
    // TypeScript resolves the release's dependencies from this workspace's node_modules.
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
    // Releases from a root package were written for older dependencies and compiler options.
    options.packageOptions.skipErrorChecking = isRootPackage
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
          API_RELEASE: releaseVersion,
        },
        stdio: 'inherit',
      },
    )
    const files = readGeneratedFiles(join(toolingDirectory, 'content/api'))
    verifySourceLinks({ files, release, temporaryDirectory })
    writeArchive(release, files)
  } finally {
    rmSync(temporaryDirectory, { recursive: true, force: true })
  }
}

/** Edit the types in this copy only, so the pages of the public ones show every prop. */
function prepareReleaseTypes(sourceDirectory) {
  const typesPath = join(sourceDirectory, 'LineGraphProps.ts')
  let source = readFileSync(typesPath, 'utf8')
  // Write out the types that readers can't import. Each edit stays on its line, so source links stay right.
  const edits = [
    [
      'range?: GraphRange',
      'range?: { x?: { min: Date; max: Date }; y?: { min: number; max: number } }',
    ],
    ["color: BaseLineGraphProps['color']", 'color: string'],
    [
      "lineThickness: BaseLineGraphProps['lineThickness']",
      'lineThickness: number | undefined',
    ],
    // TypeDoc reads the props of LineGraphProps from this one, then leaves it out.
    ['interface BaseLineGraphProps', 'export interface BaseLineGraphProps'],
  ]
  for (const [original, replacement] of edits) {
    assert.ok(source.includes(original), `Missing in the release: ${original}`)
    source = source.replace(original, replacement)
  }
  writeFileSync(typesPath, source)
  appendFileSync(
    join(sourceDirectory, 'index.ts'),
    `export type { ${helperTypes.join(', ')} } from './LineGraphProps'\n`,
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
        sourcePath.startsWith(posix.join(release.package, 'src/')) &&
          existsSync(join(temporaryDirectory, sourcePath)),
        `Missing release source ${sourcePath} in ${path}`,
      )
      sourceLinks++
    }
  }
  assert.ok(sourceLinks > 0, `Missing source URLs for ${release.version}`)
}
