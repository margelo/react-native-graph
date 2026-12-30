<a href="https://margelo.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.png" />
    <img alt="nitro-ui-graph" src="./.github/assets/banner-light.png" />
  </picture>
</a>

# nitro-ui-graph

Line graphs for [NitroUI](https://github.com/margelo/nitro-ui). It shares its path math with [`react-native-graph`](https://github.com/margelo/graph#readme).

`nitro-ui-graph` draws with TGFX through the [`nitro-ui-graph-tgfx`](https://www.npmjs.com/package/nitro-ui-graph-tgfx) adapter, which it re-exports. TGFX is the only renderer for NitroUI so far.

<img src="https://raw.githubusercontent.com/margelo/graph/main/img/nitro-ui.gif" alt="Scrubbing through a price graph in a NitroUI app" width="360" />

> [!NOTE]
> This package is in development. `TopAxisLabel` and `BottomAxisLabel` aren't supported: lay out NitroUI views above and below the graph instead. See [#154](https://github.com/margelo/graph/issues/154).

## Installation

Install `nitro-ui-graph` with `nitro-ui-tgfx` 0.6.0 or later, in an app on NitroUI 0.8.0 or later. It ships TypeScript source, which NitroUI's bundler compiles. Its version matches `react-native-graph`.

## Usage

```tsx
import { LineGraph } from 'nitro-ui-graph'

<LineGraph
  points={points}
  height={300}
  color="#4484B2"
  animated
  gradientFillColors={['#4484B25D', '#4484B200']}
/>
```

`curve="linear"` connects every point with straight segments, with or without `animated`, and the pan gesture follows them.

### Scrubbing

`enablePanGesture` lets the user scrub the graph, with the same props as `react-native-graph`: `onPointSelected`, `onGestureStart`, `onGestureEnd`, `panGestureDelay`, `panGestureHorizontalSlop`, `persistSelectedDot`, `SelectionDot` and `selectionDotShadowColor`. While the user scrubs, a dot follows the line under the finger and the line after it dims. `enableIndicator` and `indicatorPulsating` draw the dot at the end of the line, and `enableFadeInMask` fades the line in.

```tsx
<LineGraph
  points={points}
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

`getYForValue` returns where the graph places a value, measured from the top of the canvas, as in `react-native-graph`. Pass the graph's height as `canvasHeight` and its `verticalPadding`, which defaults to `lineThickness`.

`MultiLineGraph` draws several static lines on one shared scale, like `react-native-graph`'s. It takes `series`, `range`, `lineThickness` and `checkExactPoints`, and the same `width`, `height` and `layout` as `LineGraph`:

```tsx
import { MultiLineGraph } from 'nitro-ui-graph'

<MultiLineGraph
  series={[
    { points: actual, color: '#4484B2' },
    { points: forecast, color: '#DA8051', lineThickness: 2 },
  ]}
  height={300}
/>
```

### Size

The graph fills the space its layout gives it and redraws the line when that changes, for example after a rotation. Give it a `height`, or a `layout` such as `{ flex: 1 }`, because a graph without a height draws nothing. The width follows the parent, unless you set `width`. `layout` applies over both props.

See [`examples/nitro-ui`](https://github.com/margelo/graph/tree/main/examples/nitro-ui) for a runnable app, and the [documentation](https://graph.margelo.com/docs/nitro-ui) for installation, a first graph and sizing.
