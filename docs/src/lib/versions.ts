import { site } from './site'

export type Section = 'docs' | 'api'

export type DocsVersion = {
  id: string
  label: string
  channel?: string
}

// 2.0 is the only edition, so it is also served at /docs. A stable edition added here takes /docs, and 2.0 moves to /docs/2.0-alpha.
export const workingVersion: DocsVersion = {
  id: '2.0-alpha',
  label: '2.0.0',
  channel: 'alpha',
}
export const stableVersion: DocsVersion = workingVersion

export const versions: DocsVersion[] = [workingVersion]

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
