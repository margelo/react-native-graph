export const site = {
  name: 'graph',
  description: 'Line graphs for React Native, drawn with Skia or TGFX, and for NitroUI, drawn with TGFX. Maintained by Margelo.',
  url: 'https://graph.margelo.com',
  repositoryUrl: process.env.NEXT_PUBLIC_DOCS_REPOSITORY_URL ?? 'https://github.com/margelo/graph',
  gitRevision: process.env.NEXT_PUBLIC_DOCS_GIT_REVISION ?? 'main',
} as const

/** The link preview. A page that sets its own `openGraph` replaces the root one, so it needs the image too. */
export const previewImage = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: 'graph: line graphs for React Native and NitroUI',
}

export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString()
}

export function sourceUrl(path: string): string {
  return `${site.repositoryUrl}/blob/${site.gitRevision}/${path}`
}
