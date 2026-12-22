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
| `archive:api` | Save the API reference as the snapshot that `main` serves. Needs a checkout with `packages/`. |

Outside Vercel, the site reads the `origin` remote and the current commit to build its links to GitHub, so run it from a Git checkout with a GitHub `origin`.

## Documentation editions

The site documents 2.0, its only edition, at `/docs`. The header selector lists the editions and opens the same page in another edition when it exists.

Edit the 2.0 pages in `content/docs/`. Each MDX page has a `title` and a `description` in its frontmatter, and each directory's `meta.json` sets the sidebar order. Write links to other pages as `/docs/...`. The site points them at the reader's edition. To link to a different edition, include its ID in the URL, for example `/docs/2.0-alpha/...`.

Editions are listed in `src/lib/versions.ts`. `workingVersion` is the edition in `content/docs/`, and `stableVersion` is the edition served at `/docs`. To add a released edition, put its pages in `content/versions/<edition>/docs/`, add it to `versions`, and make it `stableVersion` if it replaces the edition at `/docs`. The other editions are served at `/docs/<edition>`.

## API reference

The site serves an API reference at `/api` for `react-native-graph`, `react-native-graph-skia`, `react-native-graph-tgfx` and `nitro-ui-graph`. TypeDoc generates it from each package's exports and TSDoc comments, so you change a page by changing the comments in `packages/`. To regenerate only the reference, run:

```sh
bun docs generate:api
```

The 2.0 packages live on the `v2` branch until 2.0 ships, so `main` has no `packages/` to generate from. There, the script restores the snapshot in `api-archives/2.0-alpha.json.gz` instead, and its source links point at the `v2` commit in `api-archives/manifest.json`. After the public API changes on `v2`, regenerate the snapshot in a `v2` checkout that has the current `docs/`, then commit it with the manifest to `main`:

```sh
bun docs archive:api
```

Where `packages/` exists, the script first copies the shared core sources into each package's `src/core`, as the packages do before they build. It writes the pages to `content/api/` and the TypeDoc output to `content/api-reflection.json`. Git ignores both. Then `scripts/check-api.mjs` checks the result. It fails when a package or one of its main types is missing, when a page links to a source file that isn't in the repository, or when a props page doesn't link the types it uses.

A generated source link points at the commit being built. A link to a file in a package's `src/core` points at the same file in `packages/react-native-graph-core/src`, because the copies aren't in Git. Each page ends with links to the types it uses and the symbols that use it. `typedoc-fumadocs.mjs` adds them.

The intro on each package page is in `api-package-intros.mjs`, and the overview at `/api` is in `typedoc-fumadocs.mjs`. The `nitro-ui-graph` pages document `nitro-ui-graph-tgfx`, which it re-exports. TypeDoc reads it through the `nitro-ui-api/` wrapper without type checking, because the workspace doesn't install `nitro-ui-tgfx` or `nitro-ui-core`. `nitro-ui-api/nitro-ui-tgfx.d.ts` declares the canvas props that the graph takes, so keep it in line with `CanvasProps` in `nitro-ui-tgfx`.

The reference lists what readers import, under **Props**, **Types**, **Functions** and **Constants**. `api-reference-model.mjs` picks the section, leaves out the components that their props types document, and merges the static and the animated props on the `LineGraphProps` page. A props table takes the default value from the `@default` tag in the source. Without a tag, an optional prop shows `undefined`, so add the tag when a component sets a default.

## Deployment

The site deploys to [Margelo's graph project](https://vercel.com/margelo/graph), set up like the nitro-sqlite project:

- It is connected to this repository, its root directory is `docs/`, and its framework preset is Next.js. `vercel.json` installs the dependencies from the repository root and skips a deployment when nothing under `docs/`, `packages/`, `package.json` or `bun.lock` changed.
- Production deployments follow `main`. Every pull request gets a preview deployment, and Vercel comments the link on the pull request.
- Vercel Authentication is off, so anyone with a preview link can open it.
- `graph.margelo.com` points at the production deployment.

These settings live in Vercel, not in this repository.

The domain is also set in `src/lib/site.ts` as `site.url`. Change it there if the site moves.
