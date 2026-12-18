import { site } from './site'

export type Section = 'docs' | 'api'

export type DocsVersion = {
  id: string
  label: string
  channel?: string
}

export const stableVersion: DocsVersion = {
  id: '1.5.x',
  label: '1.5.x',
  channel: 'latest',
}
export const workingVersion: DocsVersion = {
  id: '2.0-next',
  label: '2.0.0',
  channel: 'next',
}

export const versions: DocsVersion[] = [workingVersion, stableVersion]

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
