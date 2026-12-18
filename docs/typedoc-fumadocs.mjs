import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { Application, Converter, ReflectionKind } from 'typedoc'
import {
  MarkdownPageEvent,
  MarkdownRendererEvent,
  MarkdownTheme,
} from 'typedoc-plugin-markdown'
import {
  addPackageIntro,
  description,
  overview,
} from './api-package-intros.mjs'
import {
  getRepositorySourceUrl,
  gitRevision,
  repositoryDirectory,
  repositoryUrl,
  resolveSourcePath,
} from './site-repository.mjs'

export function load(app) {
  app.renderer.defineTheme('graph-markdown', GraphMarkdownTheme)
  app.on(Application.EVENT_BOOTSTRAP_END, () => {
    app.options.setValue('theme', 'graph-markdown')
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

  // TypeDoc names a one-package project, such as 1.5, after its package. The overview and breadcrumb rewrites below expect the configured name.
  app.renderer.on(MarkdownRendererEvent.BEGIN, (event) => {
    event.project.name = app.options.getValue('name')
  })

  app.renderer.on(MarkdownPageEvent.BEGIN, (page) => {
    page.frontmatter = { ...page.frontmatter, title: page.model.name }

    if (page.model === page.project) {
      page.frontmatter.description = description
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
    const withIntro = addPackageIntro(page.model.name, withoutTypedocBreadcrumb)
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
    for (const child of event.project.children ?? []) {
      // A release with one package, such as 1.5, lists its exports at the top level.
      if (!child.kindOf(ReflectionKind.Module)) continue
      writeFileSync(
        join(event.outputDirectory, child.name, 'meta.json'),
        JSON.stringify(
          { title: child.name, pages: ['index', '...'] },
          null,
          2,
        ),
      )
    }
  })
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
    return context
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
    .replace(/^Defined in: [^\n]+\n\n/m, '')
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
