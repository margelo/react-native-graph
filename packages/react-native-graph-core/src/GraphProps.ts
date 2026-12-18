import type { GraphPoint, GraphRange } from './CreateGraphPath';

/** Props every graph takes, whatever renderer draws it. */
export interface GraphProps {
  /**
   * All points to be marked in the graph. Coordinate system will adjust to scale automatically.
   */
  points: GraphPoint[];
  /**
   * Range of the graph's x and y-axis. The range must be greater
   * than the range given by the points.
   */
  range?: GraphRange;
  /**
   * Color of the graph line (path)
   */
  color: string;
  /**
   * The width of the graph line (path)
   *
   * @default 3
   */
  lineThickness?: number;
  /**
   * Sample points to limit path density. Set to false to use every point at its
   * date-derived horizontal position. Large datasets create larger paths.
   *
   * @default true
   */
  checkExactPoints?: boolean;
}

/** Props every animated graph takes, whatever renderer draws it. */
export interface AnimatedGraphProps {
  /**
   * Whether to enable Graph scrubbing/pan gesture.
   */
  enablePanGesture?: boolean;
  /**
   * Color of the built-in selection dot's halo while the user is panning the graph.
   * Custom `SelectionDot` components receive it as `shadowColor`.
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
}
