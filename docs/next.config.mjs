import { createMDX } from 'fumadocs-mdx/next'
import { gitRevision, repositoryUrl } from './site-repository.mjs'

const withMDX = createMDX()

/** Pages that moved into another page. Published package READMEs link to some of them. */
const movedPages = {
  'react-native/first-graph': 'first-graph',
  'nitro-ui/first-graph': 'first-graph',
  'renderers': 'react-native#choose-skia-or-tgfx',
  'renderers/skia': 'react-native#install-with-skia',
  'renderers/tgfx': 'react-native#install-with-tgfx',
  'guides/nitro-ui-sizing': 'concepts/layout-and-sizing',
  'guides/nitro-ui-scrubbing': 'guides/pan-gesture',
}

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_DOCS_REPOSITORY_URL: repositoryUrl,
    NEXT_PUBLIC_DOCS_GIT_REVISION: gitRevision,
  },
  redirects: () =>
    Object.entries(movedPages).flatMap(([from, to]) =>
      ['/docs', '/markdown/docs'].map((section) => ({
        // The alpha docs served these pages under the stable edition's ID.
        source: `${section}/:edition(2\\.0-alpha)?/${from}`,
        destination: `${section}/${to}`,
        permanent: true,
      })),
    ),
}

export default withMDX(config)
