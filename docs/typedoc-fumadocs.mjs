import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { Application, Comment, Converter } from 'typedoc'
import {
  MarkdownPageEvent,
  MarkdownRendererEvent,
  MarkdownTheme,
  MemberRouter,
} from 'typedoc-plugin-markdown'
import { addPackageIntro } from './api-package-intros.mjs'
import { getSection, shapeApiReference } from './api-reference-model.mjs'
import {
  getRepositorySourceUrl,
  gitRevision,
  repositoryDirectory,
  repositoryUrl,
  resolveSourcePath,
} from './site-repository.mjs'

const overview = `This reference is generated from the TypeScript source of the graph packages.

On React Native:

- \`react-native-graph\` re-exports \`react-native-graph-skia\`, so both have the same exports.
- \`react-native-graph-skia\` draws the graph with Skia.
- \`react-native-graph-tgfx\` draws the graph with TGFX.

On NitroUI:

- \`nitro-ui-graph\` re-exports \`nitro-ui-graph-tgfx\`, which draws the graph with TGFX.

Start with [LineGraphProps](/api/react-native-graph/props/LineGraphProps) for the props of a graph, or read [Getting started](/docs) to set one up.

`

export function load(app) {
  app.renderer.defineTheme('graph-markdown', GraphMarkdownTheme)
  app.renderer.defineRouter('graph', GraphRouter)
  app.on(Application.EVENT_BOOTSTRAP_END, () => {
    app.options.setValue('theme', 'graph-markdown')
    app.options.setValue('router', 'graph')
    app.options.setValue('packageOptions', {
      ...app.options.getValue('packageOptions'),
      basePath: repositoryDirectory,
      sourceLinkTemplate: `${repositoryUrl}/blob/${gitRevision}/{path}#L{line}`,
    })
  })

  app.converter.on(
    Converter.EVENT_CREATE_DECLARATION,
    (context, reflection) => {
      if (!reflection.isReference() || reflection.comment) return

      // Follow barrel re-exports without inheriting the canonical declaration's docs.
      let symbol = context.getSymbolFromReflection(reflection)
      while (symbol?.flags & ts.SymbolFlags.Alias) {
        for (const declaration of symbol.declarations ?? []) {
          const comment = context.getNodeComment(declaration, false)
          if (comment) {
            reflection.comment = comment
            return
          }
        }
        symbol = context.checker.getImmediateAliasedSymbol(symbol)
      }
    },
    100, // Recover comments before TypeDoc processes their tags.
  )

  app.converter.on(
    Converter.EVENT_RESOLVE_END,
    (context) => shapeApiReference(context.project),
    100, // Before TypeDoc sorts and groups the symbols.
  )

  app.renderer.on(MarkdownPageEvent.BEGIN, (page) => {
    page.frontmatter = { ...page.frontmatter, title: page.model.name }

    if (page.model === page.project) {
      page.frontmatter.description =
        'Generated TypeScript reference for react-native-graph on React Native and nitro-ui-graph on NitroUI.'
    }
  })

  app.renderer.on(MarkdownPageEvent.END, (page) => {
    const contents =
      page.model === page.project
        ? page.contents.replace(
            /\*\*API Reference\*\*\n\n\*\*\*\n\n# API Reference\n\n/,
            overview,
          )
        : page.contents.replace(
            /\[\*\*API Reference\*\*\]\([^)]+\)\n\n\*\*\*\n\n/,
            '',
          )

    const withoutTypedocBreadcrumb = contents.replace(
      /^\[(?:\*\*)?API Reference(?:\*\*)?\]\([^\n]+\n\n/m,
      '',
    )
    const readable = hideInternalTypes(withoutTypedocBreadcrumb)
    const withIntro = addPackageIntro(page.model.name, readable)
    const withSourceHeader = addSourceHeader(page, withIntro)
    const withSignatures = styleSignatures(withSourceHeader)
    const withSourceLinks = addMissingSourceLinks(withSignatures)
    const withDefinitionSection = addDefinitionSection(withSourceLinks).replace(
      /https:\/\/github\.com\/[^/\s)]+\/[^/\s)]+\/blob\/[^/]+\/(packages\/[^\s)#]+)(?:#L(\d+))?/g,
      (_, path, line) => getRepositorySourceUrl(path, line),
    )

    page.contents = withDefinitionSection.replace(
      /\]\(([^)]+)\)/g,
      (link, href) => {
        if (
          href.startsWith('#') ||
          href.startsWith('/') ||
          /^[a-z][a-z\d+.-]*:/i.test(href)
        ) {
          return link
        }

        const url = new URL(href, `https://docs.example/api/${page.url}`)
        const pathname = url.pathname
          .replace(/\/index\.mdx$/, '')
          .replace(/\.mdx$/, '')
          .replace(/\/$/, '')

        return `](${pathname || '/api'}${url.search}${url.hash})`
      },
    )
  })

  app.renderer.on(MarkdownRendererEvent.END, (event) => {
    addRelatedTypes(event.outputDirectory)
    for (const child of event.project.children ?? []) {
      writeFileSync(
        join(event.outputDirectory, child.name, 'meta.json'),
        JSON.stringify(
          {
            title: child.name,
            pages: [
              'index',
              ...child.groups.map(({ title }) => title.toLowerCase()),
            ],
          },
          null,
          2,
        ),
      )
    }
  })
}

class GraphRouter extends MemberRouter {
  getReflectionDirectory(reflection) {
    const directory = super.getReflectionDirectory(reflection)
    return directory.replace(/[^/]+$/, getSection(reflection).toLowerCase())
  }
}

class GraphMarkdownTheme extends MarkdownTheme {
  getRenderContext(page) {
    const context = super.getRenderContext(page)
    const referenceMember = context.partials.referenceMember
    context.partials.referenceMember = (model) => {
      const contents = referenceMember(model)
      return model.comment
        ? `${contents}\n\n${context.partials.comment(model.comment)}`
        : contents
    }
    context.helpers.getPropertyDefaultValue = getDefault
    return context
  }
}

/** The Default column of a props table. */
function getDefault(prop) {
  const tag = prop.comment?.getTag('@default')
  if (tag)
    return Comment.combineDisplayParts(tag.content).replace(
      /^```ts\n([\s\S]*)\n```$/,
      '`$1`',
    )
  return prop.flags.isOptional ? '`undefined`' : 'Required'
}

/** Drop what readers can't use: the unexported interfaces that props come from, and TypeDoc's name for a destructured parameter. */
function hideInternalTypes(contents) {
  return contents
    .replace(/^#+ Inherited from\n\n`[^`\n]+`\n(?:\n\*\*\*\n)?\n?/gm, (block) =>
      block.includes('***') ? '***\n\n' : '',
    )
    .replace(/^## Extends\n\n(?:- [^\n]+\n)+\n/gm, '')
    .replace(/\\_\\_namedParameters|__namedParameters/g, 'props')
    // The type of the parent prop already shows its nested props, so only list the ones with a description.
    .replace(/^\| `[^`\n]+\.[^`\n]+` \|.*\| - \|\n/gm, '')
    .replace(/`React\.(\w+)`/g, '`$1`')
    // TypeDoc writes out the default type arguments of ReactElement.
    .replace(/`ReactElement`&lt;`unknown`, .+?`any`&gt;&gt;/g, '`ReactElement`')
}

/** End each symbol's page with links to the types it uses and the symbols that use it. */
function addRelatedTypes(outputDirectory) {
  const pages = new Map(
    readdirSync(outputDirectory, { recursive: true })
      .filter((path) => path.endsWith('.mdx') && !path.endsWith('index.mdx'))
      .map((path) => {
        const file = join(outputDirectory, path)
        const url = `/api/${path.replaceAll('\\', '/').slice(0, -'.mdx'.length)}`
        const contents = readFileSync(file, 'utf8')
        return [url, { file, contents, name: url.split('/').at(-1) }]
      }),
  )

  const uses = new Map(
    [...pages].map(([url, { contents, name }]) => {
      const links = [...contents.matchAll(/\]\((\/api\/[^)#]+)/g)].map(
        ([, href]) => href,
      )
      // A component's signature doesn't name its props type.
      const packageUrl = url.split('/').slice(0, -2).join('/')
      const props = [...pages.keys()].filter(
        (other) =>
          other.startsWith(`${packageUrl}/`) &&
          other.endsWith(`/${name}Props`),
      )
      const related = new Set([...links, ...props])
      related.delete(url)
      return [url, [...related].filter((other) => pages.has(other))]
    }),
  )

  for (const [url, { file, contents }] of pages) {
    const usedBy = [...pages.keys()].filter((other) =>
      uses.get(other).includes(url),
    )
    const lists = [
      ['Uses', uses.get(url)],
      ['Used by', usedBy],
    ].filter(([, urls]) => urls.length > 0)
    if (lists.length === 0) continue

    const related = lists.map(([title, urls]) => {
      const links = urls
        .map((other) => `[\`${pages.get(other).name}\`](${other})`)
        .sort()
      return `- **${title}:** ${links.join(', ')}`
    })
    writeFileSync(
      file,
      `${contents.trimEnd()}\n\n## Related\n\n${related.join('\n')}\n`,
    )
  }
}

function addDefinitionSection(contents) {
  if (/^## /m.test(contents)) return contents

  return contents.replace(
    '<div className="api-signature">',
    '## Definition\n\n<div className="api-signature">',
  )
}

function addSourceHeader(page, contents) {
  const source = page.model.sources?.[0]
  if (!source) return contents

  const extension = source.fileName.match(/\.(ts|tsx|js|jsx)$/)?.[1]
  const languages = {
    ts: 'TypeScript',
    tsx: 'TypeScript',
    js: 'JavaScript',
    jsx: 'JavaScript',
  }
  const language = languages[extension]
  if (!language) return contents

  const sourceUrl = getRepositorySourceUrl(source.fileName, source.line)
  return contents
    .replace(/^Defined in: [^\n]+\n*/m, '')
    .replace(
      /^# (.+?)(\n\n)/m,
      `<ApiSymbolHeader title="${page.model.name}" languages="${language}" />$2**Source files:** [${language}](${sourceUrl})\n\n`,
    )
}

function styleSignatures(contents) {
  return contents.replace(
    /^> ([^\n]+)$/gm,
    '<div className="api-signature">\n\n$1\n\n</div>',
  )
}

function addMissingSourceLinks(contents) {
  return contents.replace(
    /^Defined in: ([^\n:]+):(\d+)$/gm,
    (original, fileName, line) => {
      // Declarations inherited from dependencies have no source file in this repository.
      if (fileName.replaceAll('\\_', '_').split('/').includes('node_modules'))
        return original
      return `Defined in: [${resolveSourcePath(fileName)}:${line}](${getRepositorySourceUrl(fileName, line)})`
    },
  )
}
