# react-native-graph documentation

This directory contains the Next.js and Fumadocs site for react-native-graph. It is part of the repository's Bun workspace, so a full checkout installs its dependencies from the root lockfile.

## Local development

Use the Bun version pinned in the root `package.json` and the Node.js version in `.nvmrc`. Install the workspace dependencies from the repository root:

```sh
bun install
```

Then run the site's scripts from the repository root:

```sh
bun docs dev
bun docs build
```

| Script | Purpose |
| --- | --- |
| `dev` | Generate the API reference and the MDX source, then start the local development server. |
| `typecheck` | Generate the API reference, the MDX source and route types, then check TypeScript. |
| `build` | Generate the API reference and the MDX source, then build the production site. |
| `start` | Serve a completed production build. |
| `generate:api` | Generate and check the API reference only. |

Outside Vercel, the site reads the `origin` remote and the current commit to build its links to GitHub, so run it from a Git checkout with a GitHub `origin`.

## Documentation editions

The site documents 2.0, its only edition, at `/docs`. The header selector lists the editions and opens the same page in another edition when it exists.

Edit the 2.0 pages in `content/docs/`. Each MDX page has a `title` and a `description` in its frontmatter, and each directory's `meta.json` sets the sidebar order. Write links to other pages as `/docs/...`. The site points them at the reader's edition. To link to a different edition, include its ID in the URL, for example `/docs/2.0-next/...`.

Editions are listed in `src/lib/versions.ts`. `workingVersion` is the edition in `content/docs/`, and `stableVersion` is the edition served at `/docs`. To add a released edition, put its pages in `content/versions/<edition>/docs/`, add it to `versions`, and make it `stableVersion` if it replaces the edition at `/docs`. The other editions are served at `/docs/<edition>`.

## API reference

The site serves an API reference at `/api` for `react-native-graph`, `react-native-graph-skia`, `react-native-graph-tgfx` and `nitro-ui-graph`. TypeDoc generates it from each package's exports and TSDoc comments, so you change a page by changing the comments in `packages/`. To regenerate only the reference, run:

```sh
bun docs generate:api
```

The script first copies the shared core sources into each package's `src/core`, as the packages do before they build. It writes the pages to `content/api/` and the TypeDoc output to `content/api-reflection.json`. Git ignores both. Then `scripts/check-api.mjs` checks the result. It fails when a package or one of its main exports is missing, or when a page links to a source file that isn't in the repository.

Every source link points at the commit being built. A link to a file in a package's `src/core` points at the same file in `packages/react-native-graph-core/src`, because the copies aren't in Git.

The intro on each package page is in `api-package-intros.mjs`, and the overview at `/api` is in `typedoc-fumadocs.mjs`. TypeDoc reads `nitro-ui-graph` through the `nitro-ui-api/` wrapper without type checking, because the workspace doesn't install `nitro-ui-tgfx` or `nitro-ui-core`. Types from those two packages show as plain names or `any`.

## Deployment

The intended Vercel project is [Margelo's graph project](https://vercel.com/margelo/graph), set up like the nitro-sqlite project:

- It is connected to this repository, its root directory is `docs/`, and its framework preset is Next.js. `vercel.json` installs the dependencies from the repository root and skips a deployment when nothing under `docs/`, `packages/`, `package.json` or `bun.lock` changed.
- Production deployments follow `main`. Every pull request gets a preview deployment, and Vercel comments the link on the pull request.
- Vercel Authentication is off, so anyone with a preview link can open it.
- `graph.margelo.com` points at the production deployment.

Check those project settings in Vercel before relying on them. This repository does not set the domain or the branch policy.

The domain is also set in `src/lib/site.ts` as `site.url`. Change it there if the site moves.
