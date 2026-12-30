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
   *
   * @default Inferred from `points`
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
  /**
   * How adjacent points are connected. `'linear'` draws straight segments
   * through every point in order and ignores `checkExactPoints`.
   *
   * @default 'bezier'
   */
  curve?: GraphCurve;
  /**
   * Draws grid lines behind the graph line, aligned to the plot area after
   * padding. Nothing is drawn when omitted.
   */
  gridLines?: GraphGridLines;
  /**
   * Dates at which to draw small tick marks along the bottom edge of the graph.
   * They are placed on the graph's time axis, so they line up with the points.
   * Dates outside the x range are skipped.
   */
  tickMarks?: Date[];
}

/** Grid lines behind the graph line. */
export interface GraphGridLines {
  /**
   * Number of horizontal lines, evenly spaced inside the plot area.
   * Values above 100 are capped at 100.
   *
   * @default 0
   */
  horizontal?: number;
  /**
   * Number of vertical lines, evenly spaced inside the plot area.
   * Values above 100 are capped at 100.
   *
   * @default 0
   */
  vertical?: number;
  /**
   * Color of every grid line
   *
   * @default 'rgba(128, 128, 128, 0.3)'
   */
  color?: string;
  /**
   * Width of every grid line
   *
   * @default 1
   */
  thickness?: number;
}

/** Props that restyle the built-in `Indicator`. Set them in a component you pass to `LineGraph`. */
export interface IndicatorStyleProps {
  /**
   * Radius of the dot, without its border
   *
   * @default 7
   */
  radius?: number;
  /**
   * Color of the border around the dot
   *
   * @default '#ffffff'
   */
  borderColor?: string;
  /**
   * Width of the border around the dot
   *
   * @default 2.1
   */
  borderWidth?: number;
  /**
   * Color of the drop shadow
   *
   * @default 'rgba(0,0,0,0.2)'
   */
  shadowColor?: string;
  /**
   * Color of the ring that pulses out from the dot
   *
   * @default `color` at 40% opacity
   */
  pulseColor?: string;
}

/** How a graph connects its points. */
export type GraphCurve = 'bezier' | 'linear';

/** One line of a `MultiLineGraph`. */
export interface LineGraphSeries {
  /**
   * Points of this line. Every series shares the graph's x and y scale.
   */
  points: GraphPoint[];
  /**
   * Color of this line
   */
  color: string;
  /**
   * The width of this line
   *
   * @default The graph's `lineThickness`
   */
  lineThickness?: number;
  /**
   * Enable the Fade-In Gradient Effect at the beginning of this line
   *
   * @default false
   */
  enableFadeInMask?: boolean;
}

/** Props every multi-line graph takes, whatever renderer draws it. */
export interface MultiGraphProps {
  /**
   * Lines to draw, from bottom to top. All series share one coordinate system
   * that covers every series' dates and values.
   */
  series: LineGraphSeries[];
  /**
   * Range of the graph's x and y-axis, shared by every series. Overrides the
   * bounds computed from the series.
   *
   * @default Inferred from `series`
   */
  range?: GraphRange;
  /**
   * The width of every line without its own `lineThickness`
   *
   * @default 3
   */
  lineThickness?: number;
  /**
   * Sample points to limit path density. Set to false to use every point at its
   * date-derived horizontal position.
   *
   * @default true
   */
  checkExactPoints?: boolean;
}

/** Props every animated graph takes, whatever renderer draws it. */
export interface AnimatedGraphProps {
  /**
   * Whether to enable Graph scrubbing/pan gesture.
   *
   * @default false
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
   *
   * @default `10` with `enableIndicator`, otherwise `0`
   */
  horizontalPadding?: number;
  /**
   * Vertical padding applied to graph, so the pan gesture dot doesn't get cut off vertically
   *
   * @default The value of `lineThickness`
   */
  verticalPadding?: number;
  /**
   * Enables an indicator which is displayed at the end of the graph.
   * Pass `Indicator` to draw your own.
   *
   * @default false
   */
  enableIndicator?: boolean;
  /**
   * Lets the indicator pulsate
   *
   * @default false
   */
  indicatorPulsating?: boolean;
  /**
   * Delay in milliseconds after which the pan gesture starts
   *
   * @default 300
   */
  panGestureDelay?: number;
  /**
   * Starts the pan gesture once the finger moves this many points sideways,
   * and fails it once the finger moves this many points vertically first, so a
   * parent vertical ScrollView can scroll. Replaces `panGestureDelay` when set.
   */
  panGestureHorizontalSlop?: number;
  /**
   * Keeps the selection dot and the line fade at the last selected point after
   * the pan gesture ends, instead of returning to the end of the graph. The end
   * indicator stays hidden while the dot is shown. When the points or layout
   * change, the dot moves onto the same point, or clears once that point is no
   * longer in the graph. A custom `SelectionDot` sees `isActive` stay `true`
   * while the dot is shown.
   *
   * @default false
   */
  persistSelectedDot?: boolean;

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
