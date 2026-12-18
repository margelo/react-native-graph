import { createMDX } from 'fumadocs-mdx/next'
import { gitRevision, repositoryUrl } from './site-repository.mjs'

const withMDX = createMDX()

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_DOCS_REPOSITORY_URL: repositoryUrl,
    NEXT_PUBLIC_DOCS_GIT_REVISION: gitRevision,
  },
  turbopack: { root: process.cwd() },
}

export default withMDX(config)
