<a href="https://margelo.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./.github/assets/banner-light.png" />
    <img alt="graph" src="./.github/assets/banner-light.png" />
  </picture>
</a>

<br />

Beautiful, high-performance Graphs/Charts for React Native and NitroUI.

<img src="./img/demo.gif" alt="An animated line graph" width="400" />

## About

**graph** is a Line Graph implementation for [React Native](https://reactnative.dev) and [NitroUI](https://github.com/margelo/nitro-ui), drawn with the high performance 2D graphics rendering engines Skia and TGFX.

| Package | Platform | Renderer |
| --- | --- | --- |
| [`react-native-graph`](./packages/react-native-graph/) | React Native | Skia |
| [`react-native-graph-tgfx`](./packages/react-native-graph-tgfx/) | React Native | TGFX |
| [`nitro-ui-graph`](./packages/nitro-ui-graph/) | NitroUI | TGFX |

- 🏎️ Faster and smoother than react-native-svg graphs
- ⚡️ Native path interpolation in Skia
- 🐎 Up to 120 FPS animations
- 📈 Cubic bezier rendering for smoother edges
- 👍 Smooth pan/scrubbing gesture
- 💰 Made for crypto apps and Wallets
- ❌ Does not block navigation, press or scroll animations

## Documentation

Read the documentation at [graph.margelo.com](https://graph.margelo.com). It covers installation, a first graph, guides for each feature, and an API reference.

| Version | Documentation |
| --- | --- |
| 2.0, the latest stable release | [graph.margelo.com/docs](https://graph.margelo.com/docs) |

## Installation

The React Native steps come first. For a NitroUI app, go to [NitroUI](#nitroui).

### React Native

<pre>
yarn add <b>react-native-graph</b>
yarn add <a href="https://github.com/wcandillon/react-native-skia">@shopify/react-native-skia</a>
yarn add <a href="https://github.com/software-mansion/react-native-gesture-handler">react-native-gesture-handler</a>
yarn add <a href="https://github.com/software-mansion/react-native-reanimated">react-native-reanimated</a>
</pre>

`react-native-graph` needs these peer dependencies:

| Package                        | Supported versions   |
| ------------------------------ | -------------------- |
| `@shopify/react-native-skia`   | 0.1.233 to 2.14      |
| `react-native-gesture-handler` | 2.5.0 or later       |
| `react-native-reanimated`      | 3 or 4               |

`react-native-graph` imports `@shopify/react-native-skia`. Skia 2.15 and later is published under the new name `react-native-skia`, which this version does not import, so install `@shopify/react-native-skia`. Its last release is 2.14.

### Reanimated 3 or 4

- **Reanimated 4** requires the New Architecture and [react-native-worklets](https://github.com/software-mansion/react-native-reanimated/tree/main/packages/react-native-worklets). Install the Worklets version that your Reanimated version lists, and add `react-native-worklets/plugin` to your Babel config.
- **Reanimated 3** does not use react-native-worklets. Add `react-native-reanimated/plugin` to your Babel config.

`react-native-graph` does not import react-native-worklets itself. Pick a Reanimated version that your Skia version supports, and follow the [Reanimated installation guide](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started) for the rest of the setup.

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

The [Expo example](./examples/react-native/) also draws with the tgfx renderer, a native module that Expo Go doesn't include, so it runs as a development build: start it with `expo run:ios` or `expo run:android` from `examples/react-native`.

### Choosing a renderer

`react-native-graph` draws with [Skia](https://github.com/wcandillon/react-native-skia) through the [`react-native-graph-skia`](https://www.npmjs.com/package/react-native-graph-skia) adapter, which it re-exports. [`react-native-graph-tgfx`](https://www.npmjs.com/package/react-native-graph-tgfx) draws the same graph with [react-native-tgfx](https://github.com/margelo/react-native-tgfx) instead, with the same props:

```tsx
import { LineGraph } from 'react-native-graph-tgfx';
```

Pick tgfx if your app already ships react-native-tgfx, or Skia for Expo Go and web support. A custom `SelectionDot` draws with the renderer's own elements, Skia's or tgfx's.

### NitroUI

In an app on NitroUI 0.8.0 or later, add the graph and `nitro-ui-tgfx` 0.6.0 or later:

```sh
yarn add nitro-ui-graph nitro-ui-tgfx
```

`nitro-ui-tgfx` contains native code, so rebuild the app after you add it. [`nitro-ui-graph`](https://www.npmjs.com/package/nitro-ui-graph) draws with TGFX through the [`nitro-ui-graph-tgfx`](https://www.npmjs.com/package/nitro-ui-graph-tgfx) adapter, which it re-exports.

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

On NitroUI, import the graph from `nitro-ui-graph` and give it a `height`:

```tsx
import { LineGraph } from 'nitro-ui-graph';

<LineGraph points={priceHistory} height={200} color="#4484B2" />;
```

The graph does not fetch data or provide a `usePriceHistory` hook. Create the `GraphPoint[]` from your own API, state, or local data. Each point uses a `Date` for its horizontal position and a `number` for its vertical value; keep the points ordered from oldest to newest. Categorical string values are not supported on the x-axis.

The sections below describe the React Native packages. For the props, scrubbing and sizing on NitroUI, read the [`nitro-ui-graph` README](./packages/nitro-ui-graph/README.md) and the [NitroUI documentation](https://graph.margelo.com/docs/nitro-ui).

## Configuration

`LineGraph` accepts the following props. It also accepts React Native [`ViewProps`](https://reactnative.dev/docs/view#props), which are forwarded to the root view.

| Prop                      | Type                                       | Default                                            | Availability      | Description                                                                                                                            |
| ------------------------- | ------------------------------------------ | -------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `animated`                | `boolean`                                  | `false`                                            | Always            | Uses the animated renderer when `true` and the lightweight static renderer when `false`.                                               |
| `points`                  | `GraphPoint[]`                             | None. Required.                                    | Always            | The points to draw. Each point contains a numeric `value` and a `Date`. The graph scales to fit them unless `range` overrides an axis. |
| `color`                   | `string`                                   | None. Required.                                    | Always            | The graph line color.                                                                                                                  |
| `checkExactPoints`        | `boolean`                                  | `true`                                             | Always            | Samples points to limit path density. Set to `false` to use every point at its date-derived horizontal position. Large datasets create larger paths. |
| `curve`                   | `'bezier' \| 'linear'`                     | `'bezier'`                                         | Always            | Connects points with smooth Bézier curves or straight segments. `'linear'` draws every point in order and ignores `checkExactPoints`. |
| `tickMarks`               | `Date[]`                                   | `undefined`. No tick marks are drawn.              | Always            | Draws a short tick at the bottom edge of the graph for each date, on the same padded time axis as the line. Dates outside the x range are skipped. |
| `range`                   | `GraphRange`                               | `undefined`. Both axes are inferred from `points`. | Always            | Overrides all or part of the visible x-axis and y-axis ranges.                                                                         |
| `lineColors`              | `Color[]`                                  | `undefined`. The line uses `color`.                | Always            | Colors for a horizontal gradient along the graph line. The selection dot and indicator keep `color`.                                   |
| `gridLines`               | `GraphGridLines`                           | `undefined`. No grid lines are drawn.              | Always            | Draws evenly spaced grid lines behind the graph line, inside the plot area after padding. |
| `gradientFillColors`      | `Color[]`                                  | `undefined`. No area fill is drawn.                | Always            | Colors for the vertical gradient below the graph line.                                                                                 |
| `lineThickness`           | `number`                                   | `3`                                                | Always            | The graph line width in points.                                                                                                        |
| `enableFadeInMask`        | `boolean`                                  | `false`                                            | Always            | Fades in the start of the graph line.                                                                                                  |
| `fadeInLength`            | `number`                                   | `0.15`                                             | Always            | How much of the graph's width the fade-in covers, from `0` to `1`. Requires `enableFadeInMask`.                                        |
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

<img src="./img/change.gif" align="right" height="250" />

Whether to animate between data changes. Defaults to `false` when omitted.

Animations run using the [Skia animation system](https://wcandillon.github.io/react-native-skia/docs/animations/animations/), with path interpolation handled on the UI thread.

If `animated` is `false`, the graph uses a lightweight static renderer. This is useful when displaying many graphs in a list.

Example:

```jsx
<LineGraph points={priceHistory} animated={true} color="#4484B2" />
```

---

### `curve`

<img src="./img/curve.png" alt="A smooth curve next to straight segments" width="500" />

How the graph connects adjacent points. Defaults to `'bezier'`. Set it to `'linear'` to draw a straight segment between each point in order, without smoothing or sampling, so every measured value stays on the line.

```jsx
<LineGraph points={priceHistory} animated={true} curve="linear" color="#4484B2" />
```

---

### `enablePanGesture`

<img src="./img/pan.gif" align="right" height="250" />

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

<img src="./img/gradient.png" alt="A line with a color gradient" width="300" />

Draws the line as a horizontal gradient. `color` stays required for the selection dot and indicator. The fade-in mask, the pan gesture dimming and `gradientFillColors` keep working.

```jsx
<LineGraph
  points={priceHistory}
  color="#6a7ee7"
  lineColors={['#e7716a', '#6a7ee7', '#6ae7a8']}
/>
```

### `TopAxisLabel` / `BottomAxisLabel`

<img src="./img/label.png" align="right" height="250" />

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

#### Month labels from raw data

The graph doesn't create tick labels, but you can derive them from the same points. This recipe takes API rows of `[price string, Unix seconds]` in any order, shows the highest and lowest values above the graph, and places a label at the start of every month below it:

```tsx
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LineGraph, type GraphPoint } from 'react-native-graph';

type PriceRow = [price: string, unixSeconds: number];

const monthFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  timeZone: 'UTC',
});

function toGraphPoints(rows: PriceRow[]): GraphPoint[] {
  return rows
    .map(([price, seconds]) => ({
      value: Number.parseFloat(price),
      date: new Date(seconds * 1000),
    }))
    .filter(
      (point) =>
        Number.isFinite(point.value) && Number.isFinite(point.date.getTime())
    )
    .sort((a, b) => a.date.getTime() - b.date.getTime());
}

function getMonthStarts(min: Date, max: Date): Date[] {
  const months: Date[] = [];
  for (let month = min.getUTCMonth(); ; month++) {
    const start = new Date(Date.UTC(min.getUTCFullYear(), month, 1));
    if (start.getTime() > max.getTime()) return months;
    if (start.getTime() >= min.getTime()) months.push(start);
  }
}

function YearGraph({ rows }: { rows: PriceRow[] }) {
  const points = useMemo(() => toGraphPoints(rows), [rows]);
  if (points.length === 0) return <Text>No price data</Text>;

  // The graph's x range: the first and last point, or your `range.x`.
  const min = points[0]!.date;
  const max = points[points.length - 1]!.date;
  const span = max.getTime() - min.getTime();
  const values = points.map((point) => point.value);
  const high = values.reduce((a, b) => Math.max(a, b));
  const low = values.reduce((a, b) => Math.min(a, b));

  return (
    <LineGraph
      style={{ height: 200 }}
      points={points}
      animated={true}
      color="#4484B2"
      checkExactPoints={false}
      TopAxisLabel={() => (
        <Text>{`High ${high.toFixed(2)} · Low ${low.toFixed(2)}`}</Text>
      )}
      BottomAxisLabel={() => (
        <View style={styles.monthRow}>
          {span > 0 &&
            getMonthStarts(min, max).map((month) => {
              const share = (month.getTime() - min.getTime()) / span;
              return (
                <Text
                  key={month.getTime()}
                  style={[styles.month, { left: `${share * 100}%` }]}
                >
                  {monthFormat.format(month)}
                </Text>
              );
            })}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  monthRow: { flex: 1 },
  month: {
    position: 'absolute',
    width: 32,
    marginLeft: -16,
    textAlign: 'center',
    fontSize: 12,
  },
});
```

- Each label sits at its date's share of the x range, the same scale the line uses. Months without data still get a label in the right place, and the line runs straight across the gap.
- `checkExactPoints={false}` draws every point at its date. The default sampling skips points that sit less than 2 dp apart, so the highest or lowest point can be missing from the line.
- The recipe uses UTC months, so labels don't move with the device time zone. For local months, use `getFullYear()`, `getMonth()`, `new Date(year, month, 1)`, and drop `timeZone` from the formatter.
- Drop `* 1000` if your timestamps are already in milliseconds. Rows with unparseable prices or dates are skipped.
- A single point or a single timestamp has no time span, so no month labels are drawn.
- The recipe works the same with `react-native-graph-tgfx`: import `LineGraph` from there instead.
- If you set `horizontalPadding`, add the same `marginHorizontal` to `monthRow`. With `enableIndicator`, pass `horizontalPadding` yourself so you know the value. With `animated={false}`, render the row below the graph yourself with `marginHorizontal` set to `lineThickness`.

### `range`

<img src="./img/range.png" align="right" height="150" />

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

<img src="./img/grid.png" alt="Grid lines and tick marks" width="300" />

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

<img src="./img/selection-dot.jpeg" align="right" height="250" />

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

See this [example `<SelectionDot />` component](./examples/react-native/src/components/CustomSelectionDot.tsx).

## Multiple lines

<img src="./img/lines.png" alt="Two lines on one scale" width="300" />

`MultiLineGraph` draws several static lines on one canvas. Every series shares one scale that covers the dates and values of all series, so lines with different time or value ranges line up. Empty series draw nothing. `range` overrides the shared scale, like on `LineGraph`.

Each series takes its own `color`, and optionally its own `lineThickness` and `enableFadeInMask`. The graph's `lineThickness` is the default for series without their own. Its `checkExactPoints` and `fadeInLength` apply to every series.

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

## Community Discord

[Join the Margelo Community Discord](https://discord.gg/6CSHz2qAvA) to chat about graph or other Margelo libraries.

## Adopting at scale

graph was built at Margelo, an elite app development agency. For enterprise support or other business inquiries, contact us at <a href="mailto:hello@margelo.com?subject=Adopting graph at scale">hello@margelo.com</a>!

## Thanks

Special thanks to [William Candillon](https://github.com/wcandillon) and [Christian Falch](https://github.com/chrfalch) for their amazing help and support for React Native Skia ❤️
