export const site = {
  name: 'react-native-graph',
  description: 'Line graphs for React Native, drawn with Skia or TGFX, and for NitroUI, drawn with TGFX. Maintained by Margelo.',
  url: 'https://graph.margelo.com',
  repositoryUrl: process.env.NEXT_PUBLIC_DOCS_REPOSITORY_URL ?? 'https://github.com/margelo/react-native-graph',
  gitRevision: process.env.NEXT_PUBLIC_DOCS_GIT_REVISION ?? 'main',
} as const

export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString()
}

export function sourceUrl(path: string): string {
  return `${site.repositoryUrl}/blob/${site.gitRevision}/${path}`
}
