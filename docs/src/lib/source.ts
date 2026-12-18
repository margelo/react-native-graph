import { notFound, redirect } from 'next/navigation'
import { loader } from 'fumadocs-core/source'
import { lucideIconsPlugin } from 'fumadocs-core/source/lucide-icons'
import { apiReference, docs, releases } from '../../.source/server'
import {
  readVersionPath,
  sectionUrl,
  stableVersion,
  versions,
  workingVersion,
  type Section,
} from './versions'

const releasedFiles = releases.toFumadocsSource().files

const editions = versions.map((version) => ({
  version,
  docs: collection('docs', version),
  api: collection('api', version),
}))

function collection(section: Section, version: (typeof versions)[number]) {
  const prefix = `${version.id}/${section}/`
  const current = section === 'docs' ? docs : apiReference
  const files =
    version.id === workingVersion.id
      ? current.toFumadocsSource().files
      : releasedFiles
          .filter((file) => file.path.startsWith(prefix))
          .map((file) => ({
            ...file,
            path: file.path.slice(prefix.length),
          }))
  return loader({
    baseUrl: sectionUrl(section, version),
    source: { files },
    plugins: section === 'docs' ? [lucideIconsPlugin()] : [],
  })
}

function resolveSection(section: Section, path?: string[]) {
  const { version, slugs } = readVersionPath(path)
  const edition = editions.find((item) => item.version === version)
  if (!edition) throw new Error(`Missing documentation for ${version.id}`)
  return { version, slugs, source: edition[section], edition }
}

export function resolvePage(
  section: Section,
  path?: string[],
  format: 'html' | 'markdown' = 'html',
) {
  const resolved = resolveSection(section, path)
  const page = resolved.source.getPage(resolved.slugs)
  const prefix = format === 'markdown' ? '/markdown' : ''
  if (page) {
    if (path?.[0] === stableVersion.id) redirect(prefix + page.url)
    return { ...resolved, page }
  }

  // Keep incoming links to pages that were public before the prerelease got its own URLs.
  if (resolved.version === stableVersion && path?.[0] !== stableVersion.id) {
    const current = resolveSection(section, [workingVersion.id])
    const previouslyPublished = current.source.getPage(resolved.slugs)
    if (previouslyPublished) redirect(prefix + previouslyPublished.url)
  }
  notFound()
}

export function versionChoices(section: Section, slugs: string[] = []) {
  return editions.map(({ version, docs, api }) => {
    const source = section === 'docs' ? docs : api
    const page = source.getPage(slugs) ?? source.getPage([])
    return {
      version,
      url: page?.url ?? sectionUrl('docs', version),
    }
  })
}

export function allPages(section: Section) {
  return editions.flatMap((edition) => edition[section].getPages())
}

export function sectionParams(section: Section) {
  return editions.flatMap(({ version, [section]: source }) =>
    source.getPages().map(({ slugs }) => ({
      slug: version.id === stableVersion.id ? slugs : [version.id, ...slugs],
    })),
  )
}

export function guideSearchIndex() {
  return editions.flatMap(({ version, docs }) =>
    docs.getPages().map((page) => ({
      id: page.url,
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      tag: version.id,
      structuredData: page.data.structuredData,
    })),
  )
}
