import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import {
  gitRevision,
  repositoryDirectory,
  repositoryUrl,
  resolveSourcePath,
} from '../site-repository.mjs'

const sourcePrefix = `${repositoryUrl}/blob/${gitRevision}/`

const api = JSON.parse(
  readFileSync(
    new URL('../content/api-reflection.json', import.meta.url),
    'utf8',
  ),
)

const reactNativeExports = [
  'SelectionDot',
  'Indicator',
  'GraphPoint',
  'GraphRange',
  'LineGraphProps',
  'StaticLineGraphProps',
  'AnimatedLineGraphProps',
  'MultiLineGraphProps',
  'SelectionDotProps',
  'IndicatorProps',
]

const requiredExports = {
  'react-native-graph': reactNativeExports,
  'react-native-graph-skia': reactNativeExports,
  'react-native-graph-tgfx': reactNativeExports,
  'nitro-ui-graph': [
    'SelectionDot',
    'Indicator',
    'LineGraphProps',
    'MultiLineGraphProps',
    'SelectionDotProps',
    'IndicatorProps',
    'GraphPoint',
    'GraphRange',
  ],
}

for (const [packageName, exports] of Object.entries(requiredExports)) {
  const packageReflection = api.children?.find(
    (child) => child.name === packageName,
  )
  assert.ok(packageReflection, `Missing API package: ${packageName}`)

  for (const name of exports) {
    assert.ok(
      packageReflection.children?.some((symbol) => symbol.name === name),
      `Missing API export: ${packageName}.${name}`,
    )
  }
}

const output = new URL('../content/api/', import.meta.url)
const pages = readdirSync(output, { recursive: true })
  .filter((path) => path.endsWith('.mdx'))
  .map((path) => path.replaceAll('\\', '/'))
assert.ok(pages.length > 0, 'No API MDX pages were generated')
const pagePaths = new Set(pages)

for (const page of pages) {
  const content = readFileSync(new URL(page, output), 'utf8')
  assert.match(
    content,
    /^---\ntitle: .+\n(?:description: .+\n)?---\n/,
    `Missing title frontmatter: ${page}`,
  )
  assert.doesNotMatch(
    content,
    /\]\([^)]*\.mdx(?:#[^)]*)?\)/,
    `Broken MDX link: ${page}`,
  )
  assert.doesNotMatch(
    content,
    /^\[API Reference\]\(\/api\) \/ /m,
    `Duplicate TypeDoc breadcrumb: ${page}`,
  )
  assert.ok(
    !content.includes(repositoryDirectory),
    `Local checkout path in ${page}`,
  )
  if (!page.endsWith('index.mdx')) {
    assert.match(
      content,
      /^<ApiSymbolHeader title=".+" languages="(?:TypeScript|JavaScript)" \/>$/m,
      `Missing language badges in heading: ${page}`,
    )
    assert.match(
      content,
      /\*\*Source files:\*\* \[(?:TypeScript|JavaScript)\]\(https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[^)]+\)/,
      `Missing language-labeled source link: ${page}`,
    )
    assert.match(
      content,
      /<div className="api-signature">|^\| Property \| Type \| Default value \| Description \|$/m,
      `Missing API signature or property table: ${page}`,
    )
    if (/Props|\/SelectionDot\.mdx$/.test(page))
      assert.match(content, /^## Related$/m, `Missing related types: ${page}`)
  }

  for (const [sourceLine] of content.matchAll(
    /^(?:\*\*Source files:\*\*|Defined in:).+$/gm,
  )) {
    for (const [, href] of sourceLine.matchAll(/\]\(([^)]+)\)/g)) {
      assert.ok(
        href.startsWith(sourcePrefix),
        `Source link uses another repository or revision in ${page}: ${href}`,
      )
    }
  }

  const route = page.endsWith('index.mdx')
    ? `/api/${page.slice(0, -'/index.mdx'.length)}`.replace(/\/$/, '')
    : `/api/${page.slice(0, -4)}`
  for (const [, href] of content.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (href.startsWith(sourcePrefix)) {
      const sourcePath = decodeURIComponent(
        href.slice(sourcePrefix.length).split('#')[0],
      )
      assert.equal(
        resolveSourcePath(sourcePath),
        sourcePath,
        `API source link points to materialized output: ${sourcePath}`,
      )
      assert.ok(
        existsSync(new URL(`../../${sourcePath}`, import.meta.url)),
        `Missing source file in ${page}: ${href}`,
      )
    }
    const link = new URL(href, `https://docs.example${route}`)
    if (link.origin !== 'https://docs.example') continue
    if (link.pathname !== '/api' && !link.pathname.startsWith('/api/')) continue

    const target = link.pathname.replace(/^\/api\/?/, '').replace(/\/$/, '')
    assert.ok(
      !target.endsWith('/index') && target !== 'index',
      `Broken index route in ${page}: ${href}`,
    )
    const targetPage = !target
      ? 'index.mdx'
      : pagePaths.has(`${target}/index.mdx`)
        ? `${target}/index.mdx`
        : `${target}.mdx`
    assert.ok(
      pagePaths.has(targetPage),
      `Missing API link target in ${page}: ${href}`,
    )

    if (link.hash) {
      const targetContent = readFileSync(new URL(targetPage, output), 'utf8')
      const headings = [...targetContent.matchAll(/^#{1,6}\s+(.+)$/gm)]
      const fragment = decodeURIComponent(link.hash.slice(1))
      assert.ok(
        headings.some(
          ([, heading]) =>
            heading
              .toLowerCase()
              .replace(/[^\p{L}\p{N}\s-]/gu, '')
              .replace(/\s+/g, '-') === fragment,
        ),
        `Missing API link heading in ${page}: ${href}`,
      )
    }
  }
}

console.log(
  `Checked ${Object.values(requiredExports).flat().length} exports and ${pages.length} API pages.`,
)
