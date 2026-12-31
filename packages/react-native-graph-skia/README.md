<a href="https://margelo.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.png" />
    <img alt="react-native-graph-skia" src="./.github/assets/banner-light.png" />
  </picture>
</a>

# react-native-graph-skia

The Skia renderer for [`react-native-graph`](https://www.npmjs.com/package/react-native-graph), drawn with [`@shopify/react-native-skia`](https://github.com/wcandillon/react-native-skia). `react-native-graph` re-exports it, so most apps install `react-native-graph` and never import this package directly.

Install it directly to pin the renderer:

```tsx
import { LineGraph } from 'react-native-graph-skia';
```

It needs the same peer dependencies as `react-native-graph`: `@shopify/react-native-skia` 0.1.233 to 2.14, `react-native-gesture-handler` 2.5.0 or later, and `react-native-reanimated` 3 or 4. It runs in Expo Go and on the web.

See the [`react-native-graph` README](https://www.npmjs.com/package/react-native-graph) for installation and every prop, and the [documentation](https://graph.margelo.com/docs/react-native#install-with-skia) for what the Skia renderer needs. To draw with react-native-tgfx instead, use [`react-native-graph-tgfx`](https://www.npmjs.com/package/react-native-graph-tgfx).
