# Contributing

Contributions are always welcome, no matter how large or small!

We want this community to be friendly and respectful to each other. Please follow it in all your interactions with the project. Before contributing, please read the [code of conduct](./CODE_OF_CONDUCT.md).

## Development workflow

This project is a monorepo managed using [Bun workspaces](https://bun.sh/docs/install/workspaces). It contains the following packages:

- `packages/react-native-graph-core`: the platform-independent core. It holds the path and point math that doesn't depend on React Native, NitroUI or a renderer.
- `packages/react-native-graph-skia`: the React Native library, rendered with Skia.
- `packages/react-native-graph-tgfx`: the same React Native library, rendered with [react-native-tgfx](https://github.com/margelo/react-native-tgfx).
- `packages/react-native-graph`: re-exports `react-native-graph-skia`, so apps that install `react-native-graph` keep working.
- `packages/nitro-ui-graph-tgfx`: the NitroUI library, rendered with TGFX.
- `packages/nitro-ui-graph`: re-exports `nitro-ui-graph-tgfx`, the main NitroUI package.
- `examples/react-native`: the React Native example app.
- `examples/nitro-ui`: the NitroUI example app. It has its own lockfile and isn't part of the root workspaces, so the root install doesn't download the NitroUI and TGFX native binaries.

The root install links every package in `packages/`. The `overrides` in the root `package.json` replace the NitroUI packages' peer dependencies with an empty package, so typecheck NitroUI code from `examples/nitro-ui`. Run `bun install --frozen-lockfile` there first, then `bun run typecheck`.

The npm packages keep their published names. Private packages are named `@margelo/graph` (the root) or `@margelo/graph-<name>`.

The core isn't published on its own. Each library copies `packages/react-native-graph-core/src` into its own `src/core`, which Git ignores. Edit the files in the core package, never the copy. To keep a library's copy in sync while the example app runs, start its watcher:

```sh
bun skia sync-core --watch
bun tgfx sync-core --watch
```

To get started, install Bun 1.3.1 and the version of [Node.js](https://nodejs.org/) specified in [`.nvmrc`](./.nvmrc).

Run `bun install` in the root directory to install the required dependencies for each package:

```sh
bun install
```

The [React Native example app](/examples/react-native/) demonstrates usage of the library. You need to run it to test any changes you make.

It is configured to use the local version of the library, so any changes you make to the library's source code will be reflected in the example app. Changes to the library's JavaScript code will be reflected in the example app without a rebuild, but native code changes will require a rebuild of the example app.

You can use various commands from the root directory to work with the project.

To start the packager:

```sh
bun example:react-native start
```

To run the example app on Android:

```sh
bun example:react-native android
```

To run the example app on iOS:

```sh
bun example:react-native ios
```

To confirm that the app is running with the new architecture, you can check the Metro logs for a message like this:

```sh
Running "GraphExample" with {"fabric":true,"initialProps":{"concurrentRoot":true},"rootTag":1}
```

Note the `"fabric":true` and `"concurrentRoot":true` properties.

To run the example app on Web:

```sh
bun example:react-native web
```

Make sure your code passes TypeScript:

```sh
bun typecheck
```

To check for linting errors, run the following:

```sh
bun lint
```

To fix formatting errors, run the following:

```sh
bun lint --fix
```

Remember to add tests for your change if possible. Run the unit tests by:

```sh
bun run test
```

### Documentation

The documentation site lives in [`docs/`](docs/), a Next.js and Fumadocs app in the root workspace. Its pages are MDX files in `docs/content/docs/`. Start the site locally with:

```sh
bun docs dev
```

CI typechecks and builds the site. Run the same checks locally with `bun docs typecheck` and `bun docs build`. See the [documentation README](docs/README.md) for editions and deployment.

### Publishing to npm

The [Release workflow](.github/workflows/release.yml) publishes new versions with [Release Please](https://github.com/googleapis/release-please). Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), which decide the next version and the changelog.

- Every push to `main` opens or refreshes a release pull request that bumps the versions and updates `CHANGELOG.md`. Merging it starts the release.
- To release on demand, run the Release workflow manually with `patch`, `minor`, `major`, `prerelease`, or an exact version such as `2.0.0-beta.0`. It creates the release pull request and merges it once its checks pass. The optional announcement appears above the generated changelog.

The workspace and every published package share one version. After the release checks pass on the merge commit, the workflow tags it and creates a draft GitHub release. It then builds every package in [`releasePackages`](scripts/release-registry.ts), checks their npm trusted publishers, and stages them all on npm. A maintainer approves the staged versions with two-factor authentication in the Staged Packages tab on npmjs.com. The workflow then publishes the GitHub release with the changelog and new contributors.

All packages publish to one npm channel. A prerelease publishes to a channel named after its prerelease identifiers without the trailing number, so `2.0.0-beta.1` publishes to `beta`. A version older than any package's `latest` publishes to `maintenance-MAJOR.MINOR`. A package without a stable release, or with only the 0.0.0 placeholder that reserved its name, publishes a prerelease to `latest` first, because npm shows a package page README only from that channel, and then gets the channel tag too. A release never moves a channel back to an older version.

Each published package needs a trusted publisher on npmjs.com for `margelo/graph`, workflow `release.yml`, with no environment. A package that publishes prereleases to `latest` first also needs "Allow npm dist-tag" on its trusted publisher. No npm token is needed.

If a run stops after the tag exists, for example because nobody approved a staged version in time, run the Release workflow again with `release_tag` set to that tag. The rerun skips packages already published from that commit, and refuses a version published from another commit. For a prerelease or maintenance version, it also adds published packages that are missing from the version's channel, which needs "Allow npm dist-tag" on their trusted publishers. If you start a newer release instead, first reject the stopped release's staged versions on npmjs.com, because approving them later would move their channel back.

To publish a new package from `packages/<name>`, add it to `releasePackages` after the packages it depends on, give it a `prepublishOnly` script if it needs a build, make sure CI typechecks it, and add its `$.version` and every internal dependency on a listed package to the `extra-files` in [`release-please-config.json`](release-please-config.json) and to `validateReleaseVersions` in [`scripts/release-plan.ts`](scripts/release-plan.ts). Then add its trusted publisher on npmjs.com.

### Scripts

The `package.json` file contains various scripts for common tasks:

- `bun install`: set up the project by installing dependencies.
- `bun typecheck`: type-check files with TypeScript.
- `bun lint`: lint files with [ESLint](https://eslint.org/).
- `bun run test`: run unit tests with [Jest](https://jestjs.io/).
- `bun example:react-native start`: start the Metro server for the example app.
- `bun example:react-native android`: run the example app on Android.
- `bun example:react-native ios`: run the example app on iOS.

### Sending a pull request

> **Working on your first pull request?** You can learn how from this _free_ series: [How to Contribute to an Open Source Project on GitHub](https://app.egghead.io/playlists/how-to-contribute-to-an-open-source-project-on-github).

When you're sending a pull request:

- Prefer small pull requests focused on one change.
- Verify that linters and tests are passing.
- Review the documentation to make sure it looks good.
- Follow the pull request template when opening a pull request.
- For pull requests that change the API or implementation, discuss with maintainers first by opening an issue.

### CodeRabbit reviews

CodeRabbit gives ready pull requests a first review, including PRs in a stack.
Link the issue in the PR description so the reviewer can check the change against
the reported behavior. Check each finding against the code and tests. If the
behavior is intentional, explain why in the review thread.

Comment `@coderabbitai review` to request an incremental review after a push or
to start a review on an existing PR. The repository's
[CodeRabbit configuration](./.coderabbit.yaml) lists the checks specific to graph.
