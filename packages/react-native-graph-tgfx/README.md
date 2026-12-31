<a href="https://margelo.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.png" />
    <img alt="react-native-graph-tgfx" src="./.github/assets/banner-light.png" />
  </picture>
</a>

# react-native-graph-tgfx

The [`react-native-graph`](https://www.npmjs.com/package/react-native-graph) line graph, drawn with [react-native-tgfx](https://github.com/margelo/react-native-tgfx) instead of [Skia](https://www.npmjs.com/package/react-native-graph-skia). It takes the same props as `react-native-graph`.

<img src="https://raw.githubusercontent.com/margelo/graph/main/img/tgfx.gif" alt="A line graph drawn with TGFX, morphing between time ranges" width="360" />

The [documentation](https://graph.margelo.com/docs/react-native#install-with-tgfx) covers what the renderer needs and how it differs from Skia.

## Installation

<pre>
yarn add react-native-tgfx react-native-nitro-modules
yarn add react-native-reanimated react-native-worklets
yarn add react-native-gesture-handler
yarn add <b>react-native-graph-tgfx</b>
</pre>

react-native-tgfx is a [Nitro module](https://nitro.margelo.com): it needs the New Architecture and a native build, so it doesn't run in Expo Go or on the web. See its README for the React Native and platform versions it supports.

## Usage

```tsx
import { LineGraph } from 'react-native-graph-tgfx';

<LineGraph points={priceHistory} animated={true} color="#4484B2" />;
```

See the [react-native-graph README](https://github.com/margelo/graph#readme) for every prop.

## Differences from the Skia renderer

- A custom `SelectionDot` renders inside the graph's tgfx `<Canvas>`, so draw it with react-native-tgfx elements such as `Circle`. It receives the same `SelectionDotProps`.
- `gradientFillColors` takes react-native-tgfx colors: CSS color strings, `0xAARRGGBB` numbers or `[r, g, b, a]` components.
