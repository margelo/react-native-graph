<a href="https://margelo.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/bg-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/bg-light.png" />
    <img alt="Nitro Modules" src="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/bg-light.png" />
  </picture>
</a>

<div align="center">

  <h1>
    📈 <br/>
    react-native-graph <br/> <br/>
    <img src="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/demo.gif" align="center" height="130">
  </h1>

<b>Beautiful, high-performance Graphs/Charts for React Native.</b>

</div>

## About

**react-native-graph** is a Line Graph implementation based on the high performance 2D graphics rendering engine "Skia". It's used in the [Bamboo app](https://bambooassets.com) to power thousands of token graphs every day.

- 🏎️ Faster and smoother than react-native-svg graphs
- ⚡️ Native path interpolation in Skia
- 🐎 Up to 120 FPS animations
- 📈 Cubic bezier rendering for smoother edges
- 👍 Smooth pan/scrubbing gesture
- 💰 Made for crypto apps and Wallets
- ❌ Does not block navigation, press or scroll animations

## Installation

<pre>
yarn add <b>react-native-graph</b>
yarn add <a href="https://github.com/Shopify/react-native-skia">@shopify/react-native-skia</a>
yarn add <a href="https://github.com/software-mansion/react-native-gesture-handler">react-native-gesture-handler</a>
yarn add <a href="https://github.com/software-mansion/react-native-reanimated">react-native-reanimated</a>
</pre>

react-native-graph needs these peer dependencies:

| Package                        | Supported versions   |
| ------------------------------ | -------------------- |
| `@shopify/react-native-skia`   | 0.1.233 to 2.14      |
| `react-native-gesture-handler` | 2.5.0 or later       |
| `react-native-reanimated`      | 3 or 4               |

react-native-graph imports `@shopify/react-native-skia`. Skia 2.15 and later is published under the new name `react-native-skia`, which this version does not import, so install `@shopify/react-native-skia`. Its last release is 2.14.

### Reanimated 3 or 4

- **Reanimated 4** requires the New Architecture and [react-native-worklets](https://github.com/software-mansion/react-native-reanimated/tree/main/packages/react-native-worklets). Install the Worklets version that your Reanimated version lists, and add `react-native-worklets/plugin` to your Babel config.
- **Reanimated 3** does not use react-native-worklets. Add `react-native-reanimated/plugin` to your Babel config.

react-native-graph does not import react-native-worklets itself. Pick a Reanimated version that your Skia version supports, and follow the [Reanimated installation guide](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started) for the rest of the setup.

### Gesture Handler root view

The animated graph uses a Gesture Handler `GestureDetector`, which only receives touches inside a `GestureHandlerRootView`. Wrap your app's root in it once:

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* Your app */}
    </GestureHandlerRootView>
  );
}
```

### Expo

Let Expo pick the versions that match your SDK:

```sh
npx expo install react-native-graph @shopify/react-native-skia react-native-gesture-handler react-native-reanimated react-native-worklets
```

Leave out `react-native-worklets` on an SDK that ships Reanimated 3. Expo's Babel preset adds the Reanimated or Worklets plugin for you. `react-native-graph` works in Expo Go with Expo SDK 57.

The [Expo example](https://github.com/margelo/react-native-graph/tree/main/examples/react-native) also draws with the tgfx renderer, a native module that Expo Go doesn't include, so it runs as a development build: start it with `expo run:ios` or `expo run:android` from `examples/react-native`.

### Choosing a renderer

`react-native-graph` draws with [Skia](https://github.com/Shopify/react-native-skia) through the [`react-native-graph-skia`](https://www.npmjs.com/package/react-native-graph-skia) adapter, which it re-exports. [`react-native-graph-tgfx`](https://www.npmjs.com/package/react-native-graph-tgfx) draws the same graph with [react-native-tgfx](https://github.com/margelo/react-native-tgfx) instead, with the same props:

```tsx
import { LineGraph } from 'react-native-graph-tgfx';
```

Pick tgfx if your app already ships react-native-tgfx, or Skia for Expo Go and web support. A custom `SelectionDot` draws with the renderer's own elements, Skia's or tgfx's.

For [NitroUI](https://github.com/margelo/nitro-ui) apps, use [`nitro-ui-graph`](https://www.npmjs.com/package/nitro-ui-graph). It draws with TGFX through the [`nitro-ui-graph-tgfx`](https://www.npmjs.com/package/nitro-ui-graph-tgfx) adapter.

## Usage

```tsx
import { LineGraph, type GraphPoint } from 'react-native-graph';

const priceHistory: GraphPoint[] = [
  { date: new Date('2026-08-27T00:00:00Z'), value: 3.44 },
  { date: new Date('2026-08-28T00:00:00Z'), value: 3.51 },
  { date: new Date('2026-08-29T00:00:00Z'), value: 3.49 },
];

function App() {
  return (
    <LineGraph
      style={{ height: 200 }}
      points={priceHistory}
      animated={false}
      color="#4484B2"
    />
  );
}
```

`react-native-graph` does not fetch data or provide a `usePriceHistory` hook. Create the `GraphPoint[]` from your own API, state, or local data. Each point uses a `Date` for its horizontal position and a `number` for its vertical value; keep the points ordered from oldest to newest. Categorical string values are not supported on the x-axis.

## Configuration

`LineGraph` accepts the following props. It also accepts React Native [`ViewProps`](https://reactnative.dev/docs/view#props), which are forwarded to the root view.

| Prop                      | Type                                       | Default                                            | Availability      | Description                                                                                                                            |
| ------------------------- | ------------------------------------------ | -------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `animated`                | `boolean`                                  | `false`                                            | Always            | Uses the animated renderer when `true` and the lightweight static renderer when `false`.                                               |
| `points`                  | `GraphPoint[]`                             | None. Required.                                    | Always            | The points to draw. Each point contains a numeric `value` and a `Date`. The graph scales to fit them unless `range` overrides an axis. |
| `color`                   | `string`                                   | None. Required.                                    | Always            | The graph line color.                                                                                                                  |
| `checkExactPoints`        | `boolean`                                  | `true`                                             | Always            | Samples points to limit path density. Set to `false` to use every point at its date-derived horizontal position. Large datasets create larger paths. |
| `curve`                   | `'bezier' \| 'linear'`                     | `'bezier'`                                         | `animated={false}` | Connects points with smooth Bézier curves or straight segments. `'linear'` draws every point in order and ignores `checkExactPoints`. |
| `tickMarks`               | `Date[]`                                   | `undefined`. No tick marks are drawn.              | Always            | Draws a short tick at the bottom edge of the graph for each date, on the same padded time axis as the line. Dates outside the x range are skipped. |
| `range`                   | `GraphRange`                               | `undefined`. Both axes are inferred from `points`. | Always            | Overrides all or part of the visible x-axis and y-axis ranges.                                                                         |
| `lineColors`              | `Color[]`                                  | `undefined`. The line uses `color`.                | Always            | Colors for a horizontal gradient along the graph line. The selection dot and indicator keep `color`.                                   |
| `gridLines`               | `GraphGridLines`                           | `undefined`. No grid lines are drawn.              | Always            | Draws evenly spaced grid lines behind the graph line, inside the plot area after padding. |
| `gradientFillColors`      | `Color[]`                                  | `undefined`. No area fill is drawn.                | Always            | Colors for the vertical gradient below the graph line.                                                                                 |
| `lineThickness`           | `number`                                   | `3`                                                | Always            | The graph line width in points.                                                                                                        |
| `enableFadeInMask`        | `boolean`                                  | `false`                                            | Always            | Fades in the start of the graph line.                                                                                                  |
| `enablePanGesture`        | `boolean`                                  | `false`                                            | `animated={true}` | Lets the user press and scrub through graph points.                                                                                    |
| `panGestureDelay`         | `number`                                   | `300`                                              | `animated={true}` | Time in milliseconds that a press must be held before scrubbing starts. Set it to `0` to start immediately.                            |
| `panGestureHorizontalSlop` | `number`                                 | `undefined`. Scrubbing starts after `panGestureDelay`. | `animated={true}` | Starts scrubbing once the finger moves this many points sideways, and gives the touch to a parent vertical scroll view when it moves this far vertically first. Replaces `panGestureDelay` when set. |
| `onGestureStart`          | `() => void`                               | `undefined`. No callback runs.                     | `animated={true}` | Called when scrubbing starts.                                                                                                          |
| `onPointSelected`         | `(point: GraphPoint) => void`              | `undefined`. No callback runs.                     | `animated={true}` | Called when scrubbing reaches a different point.                                                                                       |
| `onGestureEnd`            | `() => void`                               | `undefined`. No callback runs.                     | `animated={true}` | Called when scrubbing ends.                                                                                                            |
| `SelectionDot`            | `ComponentType<SelectionDotProps> \| null` | Built-in `SelectionDot`                            | `animated={true}` | Renders the current scrub position. Pass `null` to hide it.                                                                            |
| `selectionDotShadowColor` | `string`                                   | `#333333`                                          | `animated={true}` | Colors the halo around the built-in selection dot. Custom `SelectionDot` components receive it as `shadowColor`.                       |
| `horizontalPadding`       | `number`                                   | `10` when the indicator is enabled, otherwise `0`  | `animated={true}` | Adds space to both horizontal edges of the drawing area.                                                                               |
| `verticalPadding`         | `number`                                   | The value of `lineThickness`                       | `animated={true}` | Adds space to both vertical edges of the drawing area.                                                                                 |
| `enableIndicator`         | `boolean`                                  | `false`                                            | `animated={true}` | Shows an indicator at the last graph point.                                                                                            |
| `indicatorPulsating`      | `boolean`                                  | `false`                                            | `animated={true}` | Pulses the indicator while the graph is idle. Requires `enableIndicator`.                                                              |
| `TopAxisLabel`            | `() => ReactElement \| null`               | `undefined`. Nothing is rendered.                  | `animated={true}` | Renders a label above the graph.                                                                                                       |
| `BottomAxisLabel`         | `() => ReactElement \| null`               | `undefined`. Nothing is rendered.                  | `animated={true}` | Renders a label below the graph.                                                                                                       |

### Data types

```ts
interface GraphPoint {
  value: number;
  date: Date;
}

interface GraphRange {
  x?: { min: Date; max: Date };
  y?: { min: number; max: number };
}
```

You can provide either axis in `range` and let the graph infer the other one from `points`.

```ts
interface GraphGridLines {
  horizontal?: number; // default 0, capped at 100
  vertical?: number; // default 0, capped at 100
  color?: string; // default 'rgba(128, 128, 128, 0.3)'
  thickness?: number; // default 1
}
```

`horizontal` and `vertical` lines split the plot area into `count + 1` equal sections, so lines never sit on the canvas edges. Grid lines don't change gestures or follow axis labels.

```jsx
<LineGraph
  points={priceHistory}
  color="#4484B2"
  gridLines={{ horizontal: 4, vertical: 5, color: '#88888855' }}
/>
```

## Prop examples

### `animated`

<img src="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/change.gif" align="right" height="250" />

Whether to animate between data changes. Defaults to `false` when omitted.

Animations run using the [Skia animation system](https://shopify.github.io/react-native-skia/docs/animations/animations), with path interpolation handled on the UI thread.

If `animated` is `false`, the graph uses a lightweight static renderer. This is useful when displaying many graphs in a list.

Example:

```jsx
<LineGraph points={priceHistory} animated={true} color="#4484B2" />
```

---

### `curve`

How the static graph connects adjacent points. Defaults to `'bezier'`. Set it to `'linear'` to draw a straight segment between each point in order, without smoothing or sampling, so every measured value stays on the line. Only available with `animated={false}`.

```jsx
<LineGraph points={priceHistory} animated={false} curve="linear" color="#4484B2" />
```

---

### `enablePanGesture`

<img src="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/pan.gif" align="right" height="250" />

Whether to enable the pan gesture. Defaults to `false`.

> Requires `animated` to be `true`.

There are three events fired when the user interacts with the graph:

1. `onGestureStart`: Fires once the user presses and holds the graph. The pan gesture activates.
2. `onPointSelected`: Fires for each point the user pans through. Use it to update a label or highlight the selected value.
3. `onGestureEnd`: Fires once the user releases the graph. The pan gesture deactivates.

The pan gesture can be configured using these props:

- `panGestureDelay` controls how long the user must hold before the gesture activates. It defaults to `300` milliseconds. Set it to `0` to start immediately.

- `panGestureHorizontalSlop` starts the gesture as soon as the finger moves this many points sideways, without a hold. If the finger moves this far vertically first, the gesture fails so a parent vertical `ScrollView` can scroll. When set, `panGestureDelay` is ignored.

- `persistSelectedDot` keeps the selection dot and the line fade at the last selected point after the user releases the graph, instead of jumping back to the end. The end indicator stays hidden while the dot is shown. `onGestureEnd` still fires on release, and `onPointSelected` fires only while panning, so keep the selected point's label when the gesture ends. When `points`, `range` or the layout change, the dot moves onto the same point, or clears once that point is no longer in the graph. Defaults to `false`.

Example:

```jsx
<LineGraph
  points={priceHistory}
  animated={true}
  color="#4484B2"
  enablePanGesture={true}
  onGestureStart={() => hapticFeedback('impactLight')}
  onPointSelected={(p) => updatePriceTitle(p)}
  onGestureEnd={() => resetPriceTitle()}
/>
```

---

### Horizontal scrolling

To show more points than fit on screen, make the graph wider than the screen and put it in a horizontal `ScrollView`:

```tsx
import { useWindowDimensions } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

function ScrollablePriceGraph() {
  const { width } = useWindowDimensions();
  return (
    <ScrollView
      horizontal={true}
      style={{ flexGrow: 0, flexShrink: 0 }}
      showsHorizontalScrollIndicator={false}
    >
      <LineGraph
        style={{ width: width * 3, height: 250 }}
        points={priceHistory}
        animated={true}
        color="#4484B2"
        enablePanGesture={true}
      />
    </ScrollView>
  );
}
```

Import `ScrollView` from `react-native-gesture-handler`. It renders the same native scroll view as React Native's, but lets Gesture Handler decide whether the scroll view or the graph's pan gesture gets a touch:

- A quick sideways swipe scrolls the graph. The finger moves before `panGestureDelay` ends, so the pan gesture fails and the scroll view takes the touch.
- A press held still for `panGestureDelay` starts scrubbing. The scroll view stops responding until the finger lifts.

A `ScrollView` grows and shrinks with its parent by default. `flexGrow: 0` and `flexShrink: 0` keep it at the graph's height, so a long sibling, such as a list of controls, can't squeeze the graph and clip its bottom. Give that sibling `flex: 1` or its own vertical `ScrollView` to use the remaining space. `useWindowDimensions` updates the width when the device rotates.

Keep `panGestureDelay` above `0`, and leave `panGestureHorizontalSlop` unset. Either one makes the pan gesture claim sideways drags, so the scroll view can no longer scroll. `panGestureHorizontalSlop` is for a parent vertical `ScrollView`, where vertical drags scroll and sideways drags scrub.

The example app shows this with the **Horizontal Scroll** toggle, with both renderers.

---

### `lineColors`

Draws the line as a horizontal gradient. `color` stays required for the selection dot and indicator. The fade-in mask, the pan gesture dimming and `gradientFillColors` keep working.

```jsx
<LineGraph
  points={priceHistory}
  color="#6a7ee7"
  lineColors={['#e7716a', '#6a7ee7', '#6ae7a8']}
/>
```

### `TopAxisLabel` / `BottomAxisLabel`

<img src="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/label.png" align="right" height="250" />

Renders labels above or below the graph. Both props default to `undefined`, so no labels are rendered.

> Requires `animated` to be `true`.

These labels usually show the maximum and minimum values. `AxisLabel` is not a component exported by this package: both props are callbacks that receive no arguments and render any React Native element you provide. The graph reserves a row above or below the canvas; positioning and styling inside that row belong to your label component.

Example:

```tsx
import { Text } from 'react-native';

function PriceGraph() {
  const values = priceHistory.map((point) => point.value);
  const maxValue = Math.max(...values);
  const minValue = Math.min(...values);

  return (
    <LineGraph
      points={priceHistory}
      animated={true}
      color="#4484B2"
      TopAxisLabel={() => <Text>{`Max: ${maxValue.toFixed(2)}`}</Text>}
      BottomAxisLabel={() => <Text>{`Min: ${minValue.toFixed(2)}`}</Text>}
    />
  );
}
```

### `range`

<img src="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/range.png" align="right" height="150" />

Defines the visible range of the graph canvas. It defaults to `undefined`, which infers both axes from `points`.

Use a custom range to show a fixed time frame or value scale, even when the data does not cover the whole range. Points outside the x-axis range are not drawn.

<br />
<br />

This example shows January 2000 and sets the y-axis range to 0 through 200:

```jsx
<LineGraph
  points={priceHistory}
  animated={true}
  color="#4484B2"
  enablePanGesture={true}
  range={{
    x: {
      min: new Date('2000-01-01T00:00:00.000Z'),
      max: new Date('2000-01-31T23:59:59.999Z'),
    },
    y: {
      min: 0,
      max: 200,
    },
  }}
/>
```

---

### `tickMarks`

Draws short tick marks along the bottom edge of the graph at the dates you pass. They use the graph's time axis and padding, so a tick lines up with the point at the same date. You choose the dates, for example one per week or month:

```jsx
<LineGraph
  points={priceHistory}
  animated={true}
  color="#4484B2"
  tickMarks={[
    new Date('2000-01-01T00:00:00.000Z'),
    new Date('2000-01-08T00:00:00.000Z'),
    new Date('2000-01-15T00:00:00.000Z'),
  ]}
/>
```

---

### `SelectionDot`

<img src="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/selection-dot.jpeg" align="right" height="250" />

Renders the selection dot. It defaults to the built-in `SelectionDot`. Pass `null` to hide it.

> Requires `animated` and `enablePanGesture` to be `true`.

A custom selection-dot component receives these props from `LineGraph`. All except `shadowColor` are required and have no defaults when you render `SelectionDot` directly.

| Prop            | Type                   | Default         | Description                                                 |
| --------------- | ---------------------- | --------------- | ----------------------------------------------------------- |
| `isActive`      | `SharedValue<boolean>` | None. Required. | Whether the pan gesture is active.                          |
| `color`         | `string`               | None. Required. | The graph line color.                                       |
| `lineThickness` | `number \| undefined`  | None. Required. | The resolved graph line width when supplied by `LineGraph`. |
| `circleX`       | `SharedValue<number>`  | None. Required. | The selected point's x-coordinate.                          |
| `circleY`       | `SharedValue<number>`  | None. Required. | The selected point's y-coordinate.                          |
| `shadowColor`   | `string \| undefined`  | `undefined`     | The `selectionDotShadowColor` passed to `LineGraph`.        |

Example:

```jsx
<LineGraph
  points={priceHistory}
  animated={true}
  color="#4484B2"
  enablePanGesture={true}
  SelectionDot={CustomSelectionDot}
/>
```

See this [example `<SelectionDot />` component](https://github.com/margelo/react-native-graph/blob/main/examples/react-native/src/components/CustomSelectionDot.tsx).

## Multiple lines

`MultiLineGraph` draws several static lines on one canvas. Every series shares one scale that covers the dates and values of all series, so lines with different time or value ranges line up. Empty series draw nothing. `range` overrides the shared scale, like on `LineGraph`.

Each series takes its own `color`, and optionally its own `lineThickness` and `enableFadeInMask`. The graph's `lineThickness` is the default for series without their own, and its `checkExactPoints` applies to every series.

`MultiLineGraph` is not animated and has no pan gesture or selection dot. `react-native-graph-tgfx` exports it with the same props.

```jsx
import { MultiLineGraph } from 'react-native-graph';

<MultiLineGraph
  style={{ width: '100%', aspectRatio: 1.4 }}
  series={[
    { points: priceHistory, color: '#4484B2' },
    { points: averageHistory, color: '#E7A36A', lineThickness: 2 },
  ]}
/>
```

## Placing views at a value

`getYForValue` returns the y coordinate of a value on the graph canvas, measured from its top edge. Use it to draw your own lines or labels at a value, such as the minimum and maximum:

```tsx
import { getYForValue, LineGraph } from 'react-native-graph';

const maxY = getYForValue({
  value: Math.max(...points.map((point) => point.value)),
  points,
  range,
  canvasHeight,
  verticalPadding: 3,
});
```

Pass the same `points` and `range` as the graph, the canvas height from `onLayout`, and the graph's `verticalPadding`, which defaults to `lineThickness`. The height is rounded to whole points, as the graph rounds the height it measures. For the point at an index, pass `points[index].value`. The canvas does not include the rows for `TopAxisLabel` and `BottomAxisLabel`.

The result is where the graph places the data point. The drawn line is smoothed, so it can pass slightly above or below that coordinate, especially at sharp peaks.

## Sponsor

<img src="https://raw.githubusercontent.com/margelo/react-native-graph/main/img/pinkpanda.png" align="right" height="50">

**react-native-graph** is sponsored by [Pink Panda](https://pinkpanda.io).

Download the Pink Panda mobile app to see react-native-graph in action!

## Community Discord

[Join the Margelo Community Discord](https://discord.gg/6CSHz2qAvA) to chat about react-native-graph or other Margelo libraries.

## Adopting at scale

react-native-graph was built at Margelo, an elite app development agency. For enterprise support or other business inquiries, contact us at <a href="mailto:hello@margelo.com?subject=Adopting react-native-graph at scale">hello@margelo.com</a>!

## Thanks

Special thanks to [William Candillon](https://github.com/wcandillon) and [Christian Falch](https://github.com/chrfalch) for their amazing help and support for React Native Skia ❤️
