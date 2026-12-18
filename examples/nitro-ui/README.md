# NitroUI Graph Example

This app draws a `nitro-ui-graph` line graph on iOS and Android. It uses the library from this checkout with NitroUI SDK 0.6.1, `nitro-ui-tgfx` 0.5.0, React 19.3.0, and Nitro Core `1.0.0-alpha.nightly.137.gd4793c40b8b8`. The React Native example lives in `examples/react-native`.

The app isn't part of the repository's root workspaces. It has its own lockfile, so the root install doesn't download the NitroUI and TGFX native binaries.

## Run the app

From the repository root, enter the example and install its dependencies. Installation copies the shared graph core into the local `nitro-ui-graph-tgfx` package, which `nitro-ui-graph` re-exports, and generates both native projects with the initializers from the pinned NitroUI starter.

```sh
cd examples/nitro-ui
bun install --frozen-lockfile
bun run start
```

From a second terminal in `examples/nitro-ui`, run the command for your device.

```sh
bun run ios --device <simulator-udid>
bun run android --device <emulator-serial>
```

After you change `packages/nitro-ui-graph`, `packages/nitro-ui-graph-tgfx` or the core, `bun run start` copies the changes into the app again.
