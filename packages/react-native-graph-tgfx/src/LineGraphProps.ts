import type React from 'react';
import type { ViewProps } from 'react-native';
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
  StaticGraphProps,
} from './core/GraphProps';

export type {
  GraphCurve,
  GraphGridLines,
  GraphPoint,
  GraphRange,
  LineGraphSeries,
};

export interface SelectionDotProps {
  isActive: SharedValue<boolean>;
  color: BaseLineGraphProps['color'];
  lineThickness: BaseLineGraphProps['lineThickness'];
  circleX: SharedValue<number>;
  circleY: SharedValue<number>;
  /**
   * Color of the halo around the selection dot, from `selectionDotShadowColor`.
   * `undefined` when the graph has no `selectionDotShadowColor`.
   */
  shadowColor?: AnimatedGraphProps['selectionDotShadowColor'];
}

interface BaseLineGraphProps extends ViewProps, GraphProps {
  /**
   * (Optional) Colors for the fill gradient below the graph line
   */
  gradientFillColors?: Color[];
  /**
   * (Optional) Colors for a horizontal gradient along the graph line. Overrides
   * `color` for the line only; the selection dot and indicator keep `color`.
   */
  lineColors?: Color[];
  /**
   * Enable the Fade-In Gradient Effect at the beginning of the Graph
   */
  enableFadeInMask?: boolean;
}

export type StaticLineGraphProps = BaseLineGraphProps & StaticGraphProps;
export type AnimatedLineGraphProps = BaseLineGraphProps &
  AnimatedGraphProps & {
    /**
     * The element that renders the selection dot. It renders inside the
     * graph's tgfx `<Canvas>`, so draw it with react-native-tgfx elements.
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
  };

export interface MultiLineGraphProps extends ViewProps, MultiGraphProps {}

export type LineGraphProps =
  | ({ animated: true } & AnimatedLineGraphProps)
  | ({ animated?: false } & StaticLineGraphProps);
