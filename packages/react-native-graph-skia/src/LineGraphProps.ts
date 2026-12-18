import type React from 'react';
import type { ViewProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import type { Color } from '@shopify/react-native-skia';
import type { GraphPoint, GraphRange } from './core/CreateGraphPath';
import type { GraphProps } from './core/GraphProps';

export type { GraphPoint, GraphRange };

export interface SelectionDotProps {
  isActive: SharedValue<boolean>;
  color: BaseLineGraphProps['color'];
  lineThickness: BaseLineGraphProps['lineThickness'];
  circleX: SharedValue<number>;
  circleY: SharedValue<number>;
}

interface BaseLineGraphProps extends ViewProps, GraphProps {
  /**
   * (Optional) Colors for the fill gradient below the graph line
   */
  gradientFillColors?: Color[];
  /**
   * Enable the Fade-In Gradient Effect at the beginning of the Graph
   */
  enableFadeInMask?: boolean;
}

export type StaticLineGraphProps = BaseLineGraphProps & {
  /* any static-only line graph props? */
};
export type AnimatedLineGraphProps = BaseLineGraphProps & {
  /**
   * Whether to enable Graph scrubbing/pan gesture.
   */
  enablePanGesture?: boolean;
  /**
   * Color of the built-in selection dot's halo while the user is panning the graph.
   * Custom `SelectionDot` components don't receive it.
   *
   * @default '#333333'
   */
  selectionDotShadowColor?: string;
  /**
   * Horizontal padding applied to graph, so the pan gesture dot doesn't get cut off horizontally
   */
  horizontalPadding?: number;
  /**
   * Vertical padding applied to graph, so the pan gesture dot doesn't get cut off vertically
   */
  verticalPadding?: number;
  /**
   * Enables an indicator which is displayed at the end of the graph
   */
  enableIndicator?: boolean;
  /**
   * Let's the indicator pulsate
   */
  indicatorPulsating?: boolean;
  /**
   * Delay after which the pan gesture starts
   */
  panGestureDelay?: number;
  /**
   * Starts the pan gesture once the finger moves this many points sideways,
   * and fails it once the finger moves this many points vertically first, so a
   * parent vertical ScrollView can scroll. Replaces `panGestureDelay` when set.
   */
  panGestureHorizontalSlop?: number;

  /**
   * Called for each point while the user is scrubbing/panning through the graph
   */
  onPointSelected?: (point: GraphPoint) => void;
  /**
   * Called once the user starts scrubbing/panning through the graph
   */
  onGestureStart?: () => void;
  /**
   * Called once the user stopped scrubbing/panning through the graph
   */
  onGestureEnd?: () => void;

  /**
   * The element that renders the selection dot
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

export type LineGraphProps =
  | ({ animated: true } & AnimatedLineGraphProps)
  | ({ animated?: false } & StaticLineGraphProps);
