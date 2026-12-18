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
| `dev` | Generate the MDX source and start the local development server. |
| `typecheck` | Generate the MDX source and route types, then check TypeScript. |
| `build` | Generate the MDX source and build the production site. |
| `start` | Serve a completed production build. |

Outside Vercel, the site reads the `origin` remote and the current commit to build its links to GitHub, so run it from a Git checkout with a GitHub `origin`.

## Documentation editions

The site documents 2.0, its only edition, at `/docs`. The header selector lists the editions and opens the same page in another edition when it exists.

Edit the 2.0 pages in `content/docs/`. Each MDX page has a `title` and a `description` in its frontmatter, and each directory's `meta.json` sets the sidebar order. Write links to other pages as `/docs/...`. The site points them at the reader's edition. To link to a different edition, include its ID in the URL, for example `/docs/2.0-next/...`.

Editions are listed in `src/lib/versions.ts`. `workingVersion` is the edition in `content/docs/`, and `stableVersion` is the edition served at `/docs`. To add a released edition, put its pages in `content/versions/<edition>/docs/`, add it to `versions`, and make it `stableVersion` if it replaces the edition at `/docs`. The other editions are served at `/docs/<edition>`.

## Deployment

The intended Vercel project is [Margelo's graph project](https://vercel.com/margelo/graph), set up like the nitro-sqlite project:

- It is connected to this repository, its root directory is `docs/`, and its framework preset is Next.js. `vercel.json` installs the dependencies from the repository root and skips a deployment when nothing under `docs/`, `packages/`, `package.json` or `bun.lock` changed.
- Production deployments follow `main`. Every pull request gets a preview deployment, and Vercel comments the link on the pull request.
- Vercel Authentication is off, so anyone with a preview link can open it.
- `graph.margelo.com` points at the production deployment.

Check those project settings in Vercel before relying on them. This repository does not set the domain or the branch policy.

The domain is also set in `src/lib/site.ts` as `site.url`. Change it there if the site moves.
