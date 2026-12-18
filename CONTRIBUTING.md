# Contributing

Contributions are always welcome, no matter how large or small!

We want this community to be friendly and respectful to each other. Please follow it in all your interactions with the project. Before contributing, please read the [code of conduct](./CODE_OF_CONDUCT.md).

## Development workflow

This project is a monorepo managed using [Bun workspaces](https://bun.sh/docs/install/workspaces). It contains the following packages:

- `packages/react-native-graph-core`: the platform-independent core. It holds the path and point math that doesn't depend on React Native or Skia.
- `packages/react-native-graph`: the React Native library, rendered with Skia.
- `examples/react-native`: the React Native example app.

The core isn't published on its own. The React Native library copies `packages/react-native-graph-core/src` into its own `src/core`, which Git ignores. Edit the files in the core package, never the copy. To keep the React Native library's copy in sync while the example app runs, start the watcher:

```sh
bun graph sync-core --watch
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



### Publishing to npm

The [Release workflow](.github/workflows/release.yml) publishes new versions with [Release Please](https://github.com/googleapis/release-please). Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), which decide the next version and the changelog.

- Every push to `main` opens or refreshes a release pull request that bumps the versions and updates `CHANGELOG.md`. Merging it starts the release.
- To release on demand, run the Release workflow manually with `patch`, `minor`, `major`, `prerelease`, or an exact version such as `2.0.0-beta.0`. It creates the release pull request and merges it once its checks pass. The optional announcement appears above the generated changelog.

After the release checks pass on the merge commit, the workflow tags it, creates a draft GitHub release and stages the package on npm with trusted publishing. A maintainer approves the staged version with two-factor authentication in the Staged Packages tab on npmjs.com. The workflow then publishes the GitHub release with the changelog and new contributors.

If a run stops after the tag exists, for example because nobody approved the staged version in time, run the Release workflow again with `release_tag` set to that tag.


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
[CodeRabbit configuration](./.coderabbit.yaml) lists the checks specific to react-native-graph.
