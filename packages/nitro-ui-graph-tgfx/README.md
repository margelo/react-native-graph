<a href="https://margelo.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.png" />
    <img alt="nitro-ui-graph-tgfx" src="./.github/assets/banner-light.png" />
  </picture>
</a>

# nitro-ui-graph-tgfx

The TGFX renderer for [`nitro-ui-graph`](https://www.npmjs.com/package/nitro-ui-graph), drawn with [`nitro-ui-tgfx`](https://github.com/margelo/react-native-tgfx). `nitro-ui-graph` re-exports it, so most apps install `nitro-ui-graph` and never import this package directly.

Install it directly to pin the renderer:

```tsx
import { LineGraph } from 'nitro-ui-graph-tgfx'
```

It needs NitroUI 0.8.0 or later and `nitro-ui-tgfx` 0.5.0 or later. See the [`nitro-ui-graph` README](https://www.npmjs.com/package/nitro-ui-graph) for usage, sizing, and the features NitroUI doesn't support yet.
