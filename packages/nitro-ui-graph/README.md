# nitro-ui-graph

Line graphs for [NitroUI](https://github.com/margelo/nitro-ui), drawn with [`nitro-ui-tgfx`](https://github.com/margelo/react-native-tgfx). It shares its path math with [`react-native-graph`](../react-native-graph).

> [!NOTE]
> This package is in development and not published yet. It draws a static graph, or morphs the line and the gradient fill to new points with `animated`. The other animations, the pan gesture, the selection dot, and the end indicator aren't supported yet. See [#154](https://github.com/margelo/react-native-graph/issues/154).
>
> `SelectionDot` and `SelectionDotProps` define the dot that will mark the selected point. A custom dot gets plain values and draws around (0, 0), because the graph moves it. The graph can't show it until NitroUI reports touch locations ([margelo/nitro-ui#1108](https://github.com/margelo/nitro-ui/pull/1108)).

```tsx
import { LineGraph } from 'nitro-ui-graph'

<LineGraph
  points={points}
  width={360}
  height={300}
  color="#4484B2"
  animated
  gradientFillColors={['#4484B25D', '#4484B200']}
/>
```

NitroUI has no layout callback yet, so the graph can't measure itself. Pass its `width` and `height` in points. Numeric `width` and `height` in the `layout` prop override the props, and numeric min and max sizes clamp them, so the path and the canvas always match. Until NitroUI reports a view's measured size, the graph ignores sizes NitroUI would compute: percentages, `flex`, `flexGrow`, `flexShrink`, and `aspectRatio`.

To follow screen size changes, such as a rotation, read the root view's size with `ViewController.addOnSizeChangedListener` and `View.getFrame()`, and subtract any horizontal margins around the graph. The example's [`useRootSize`](../../examples/nitro-ui/src/useRootSize.ts) does this and keeps its snapshot while the size stays the same. The graph rebuilds its path only when `width` or `height` changes.

See [`examples/nitro-ui`](../../examples/nitro-ui) for a runnable app.
