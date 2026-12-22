<a href="https://margelo.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.png" />
    <img alt="nitro-ui-graph" src="./.github/assets/banner-light.png" />
  </picture>
</a>

# nitro-ui-graph

Line graphs for [NitroUI](https://github.com/margelo/nitro-ui). It shares its path math with [`react-native-graph`](https://github.com/margelo/react-native-graph#readme).

`nitro-ui-graph` draws with TGFX through the [`nitro-ui-graph-tgfx`](https://www.npmjs.com/package/nitro-ui-graph-tgfx) adapter, which it re-exports. TGFX is the only renderer for NitroUI so far.

> [!NOTE]
> This package is in development. `TopAxisLabel` and `BottomAxisLabel` aren't supported: lay out NitroUI views above and below the graph instead. See [#154](https://github.com/margelo/react-native-graph/issues/154).

## Installation

Install `nitro-ui-graph` with `nitro-ui-tgfx` 0.5.0 or later, in a NitroUI app whose gestures report touch locations ([margelo/nitro-ui#1108](https://github.com/margelo/nitro-ui/pull/1108)). It ships TypeScript source, which NitroUI's bundler compiles. Its version matches `react-native-graph`.

## Usage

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

`curve="linear"` connects every point with straight segments, as in `react-native-graph`. Unlike there, it also works with `animated` and the pan gesture.

### Scrubbing

`enablePanGesture` lets the user scrub the graph, with the same props as `react-native-graph`: `onPointSelected`, `onGestureStart`, `onGestureEnd`, `panGestureDelay`, `panGestureHorizontalSlop`, `persistSelectedDot`, `SelectionDot` and `selectionDotShadowColor`. While the user scrubs, a dot follows the line under the finger and the line after it dims. `enableIndicator` and `indicatorPulsating` draw the dot at the end of the line, and `enableFadeInMask` fades the line in.

```tsx
<LineGraph
  points={points}
  width={360}
  height={300}
  color="#4484B2"
  animated
  enablePanGesture
  enableIndicator
  onPointSelected={(point) => setSelectedPoint(point)}
/>
```

These work on static graphs too. A few behave differently from `react-native-graph`:

- `panGestureHorizontalSlop` starts the gesture on a drag that is more horizontal than vertical, leaving vertical drags to a parent scroll view. NitroUI starts drags at the platform's own distance, so the number doesn't change how far the finger has to move.
- A custom `SelectionDot` gets plain values instead of shared values, and draws around (0, 0) because the graph moves it. Its `isActive` is `true` while the dot shows.
- The graph pads the line by `lineThickness` on each side, or by the indicator's size with `enableIndicator`. Set `horizontalPadding` and `verticalPadding` to change it.

`lineColors` draws the line as a horizontal gradient, `gridLines` draws grid lines behind the line, and `tickMarks` draws a tick at the bottom edge for each date, as in `react-native-graph`.

`getYForValue` returns where the graph places a value, measured from the top of the canvas, as in `react-native-graph`. Pass the graph's `height` as `canvasHeight` and its `verticalPadding`, which defaults to `lineThickness`.

`MultiLineGraph` draws several static lines on one shared scale, like `react-native-graph`'s. It takes `series`, `range`, `lineThickness` and `checkExactPoints`, and the same `width`, `height` and `layout` as `LineGraph`:

```tsx
import { MultiLineGraph } from 'nitro-ui-graph'

<MultiLineGraph
  series={[
    { points: actual, color: '#4484B2' },
    { points: forecast, color: '#DA8051', lineThickness: 2 },
  ]}
  width={360}
  height={300}
/>
```

NitroUI has no layout callback yet, so the graph can't measure itself. Pass its `width` and `height` in points: the path is drawn at that size, and the graph throws without them. The `layout` prop applies over them, and numeric `width` and `height` there override the props, clamped by numeric min and max sizes, so the path and the canvas match. Sizes the parent computes, such as percentages, `flex`, `flexGrow`, `flexShrink`, and `aspectRatio`, still size the canvas as before, but the path can't follow them until NitroUI reports a view's measured size. With those, keep `width` and `height` equal to the size the canvas ends up at, or the line is stretched short or cut off.

To follow screen size changes, such as a rotation, read the root view's size with `ViewController.addOnSizeChangedListener` and `View.getFrame()`, and subtract any horizontal margins around the graph. The example's [`useRootSize`](https://github.com/margelo/react-native-graph/blob/v2/examples/nitro-ui/src/useRootSize.ts) does this and keeps its snapshot while the size stays the same. The graph rebuilds its path only when `width` or `height` changes.

See [`examples/nitro-ui`](https://github.com/margelo/react-native-graph/tree/v2/examples/nitro-ui) for a runnable app, and the [documentation](https://graph.margelo.com/docs/2.0-alpha/nitro-ui) for installation, a first graph and sizing.
