import type React from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { Color } from 'react-native-tgfx';
import type { GraphPoint, GraphRange } from './core/CreateGraphPath';
import type {
  AnimatedGraphProps,
  GraphCurve,
  GraphGridLines,
  GraphProps,
  LineGraphSeries,
  MultiGraphProps,
} from './core/GraphProps';

export type {
  GraphCurve,
  GraphGridLines,
  GraphPoint,
  GraphRange,
  LineGraphSeries,
};

/** Props that `LineGraph` passes to its `SelectionDot`. */
export interface SelectionDotProps {
  /**
   * Whether the dot shows: while the user scrubs, and after it with `persistSelectedDot`.
   */
  isActive: SharedValue<boolean>;
  /**
   * The graph's `color`
   */
  color: string;
  /**
   * The graph's `lineThickness`
   */
  lineThickness: number | undefined;
  /**
   * Horizontal position of the dot on the canvas
   */
  circleX: SharedValue<number>;
  /**
   * Vertical position of the dot on the canvas
   */
  circleY: SharedValue<number>;
  /**
   * Color of the halo around the selection dot, from `selectionDotShadowColor`.
   * `undefined` when the graph has no `selectionDotShadowColor`.
   */
  shadowColor?: string;
}

interface BaseLineGraphProps extends ViewProps, GraphProps {
  /**
   * Colors for the fill gradient below the graph line
   */
  gradientFillColors?: Color[];
  /**
   * Colors for a horizontal gradient along the graph line. Overrides
   * `color` for the line only; the selection dot and indicator keep `color`.
   */
  lineColors?: Color[];
  /**
   * Enable the Fade-In Gradient Effect at the beginning of the Graph
   *
   * @default false
   */
  enableFadeInMask?: boolean;
}

/** Props of `LineGraph` without `animated`. It also takes the props of a React Native `View`. */
export interface StaticLineGraphProps extends BaseLineGraphProps {}

/** Props of `LineGraph` with `animated={true}`. It also takes the props of a React Native `View`. */
export interface AnimatedLineGraphProps
  extends BaseLineGraphProps,
    AnimatedGraphProps {
  /**
   * The element that renders the selection dot. It renders inside the
   * graph's tgfx `<Canvas>`, so draw it with react-native-tgfx elements.
   *
   * @default The built-in `SelectionDot`
   */
  SelectionDot?: React.ComponentType<SelectionDotProps> | null;

  /**
   * The element that gets rendered above the Graph (usually the "max" point/value of the Graph)
   */
  TopAxisLabel?: () => React.ReactElement | null;

  /**
   * The element that gets rendered below the Graph (usually the "min" point/value of the Graph)
   */
  BottomAxisLabel?: () => React.ReactElement | null;

  /**
   * Style of the rows around `TopAxisLabel` and `BottomAxisLabel`
   *
   * @default A `height` of 17, with a margin of 20 to the graph's edge
   */
  axisLabelStyle?: StyleProp<ViewStyle>;
}

/** Props of `MultiLineGraph`. It also takes the props of a React Native `View`. */
export interface MultiLineGraphProps extends ViewProps, MultiGraphProps {}

/**
 * Props of `LineGraph`. It also takes the props of a React Native `View`, such as `style`.
 * To type only one of the two graphs, use {@link StaticLineGraphProps} or {@link AnimatedLineGraphProps}.
 */
export type LineGraphProps =
  | ({ animated: true } & AnimatedLineGraphProps)
  | ({ animated?: false } & StaticLineGraphProps);
