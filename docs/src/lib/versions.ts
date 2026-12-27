import { site } from './site'

export type Section = 'docs' | 'api'

export type DocsVersion = {
  id: string
  label: string
  channel?: string
  unsupported?: boolean
}

/** Keeps the ID it had in alpha, so links to its pages from then still work. */
export const workingVersion: DocsVersion = {
  id: '2.0-alpha',
  label: '2.0.x',
  channel: 'latest',
}
export const stableVersion = workingVersion

export const versions: DocsVersion[] = [
  workingVersion,
  ...['1.6.x', '1.5.x', '1.4.x', '1.3.x', '1.2.x', '1.1.x', '1.0.x'].map(
    (id) => ({
      id,
      label: id,
    }),
  ),
  { id: '0.x', label: '0.x.x', unsupported: true },
]

export function readVersionPath(slugs: string[] = []) {
  const explicit = versions.find((version) => version.id === slugs[0])
  return {
    version: explicit ?? stableVersion,
    slugs: explicit ? slugs.slice(1) : slugs,
  }
}

export function sectionUrl(section: Section, version: DocsVersion) {
  return version.id === stableVersion.id
    ? `/${section}`
    : `/${section}/${version.id}`
}

/** Markdown authors can link within a release with /docs and /api, or link across releases with an explicit version. */
export function versionedHref(href: string, version: DocsVersion) {
  const path = href.startsWith(`${site.url}/`)
    ? href.slice(site.url.length)
    : href
  const match = /^\/(docs|api)(?=\/|#|\?|$)/.exec(path)
  if (!match || version.id === stableVersion.id) return href

  const rest = path.slice(match[0].length)
  const first = rest.split(/[/?#]/)[1]
  if (versions.some((entry) => entry.id === first)) return href
  return sectionUrl(match[1] === 'docs' ? 'docs' : 'api', version) + rest
}
