import { PathVerb } from './PathCommand';
import type { PathCommand, Point } from './PathCommand';
import type { GraphCurve } from './GraphProps';

const PIXEL_RATIO = 2;

/** One point of the graph's line. */
export interface GraphPoint {
  /**
   * Sets the point's vertical position
   */
  value: number;
  /**
   * Sets the point's horizontal position. Order points from oldest to newest.
   */
  date: Date;
}

/** The part of the axes the graph shows. An axis you leave out fits the points. */
export interface GraphRange {
  /**
   * Dates at the left and right edges of the graph
   */
  x?: { min: Date; max: Date };
  /**
   * Values at the bottom and top edges of the graph
   */
  y?: { min: number; max: number };
}

export interface GraphXRange {
  min: Date;
  max: Date;
}

export interface GraphYRange {
  min: number;
  max: number;
}

export interface GraphPathRange {
  x: GraphXRange;
  y: GraphYRange;
}

type GraphPathConfig = {
  /**
   * Graph Points to use for the Path. Will be normalized and centered.
   */
  pointsInRange: GraphPoint[];
  /**
   * Optional Padding (left, right) for the Graph to correctly round the Path.
   */
  horizontalPadding: number;
  /**
   * Optional Padding (top, bottom) for the Graph to correctly round the Path.
   */
  verticalPadding: number;
  /**
   * Height of the Canvas (Measured with onLayout)
   */
  canvasHeight: number;
  /**
   * Width of the Canvas (Measured with onLayout)
   */
  canvasWidth: number;
  /**
   * Range of the graph's x and y-axis
   */
  range: GraphPathRange;
  /** Sample points by default. Set to false to use every point. */
  checkExactPoints?: boolean;
  /** Linear connects every point in order with straight segments. */
  curve?: GraphCurve;
};

type GraphPathConfigWithGradient = GraphPathConfig & {
  shouldFillGradient: true;
};
type GraphPathConfigWithoutGradient = GraphPathConfig & {
  shouldFillGradient: false;
};

function getValueRange(points: GraphPoint[], range?: GraphYRange): GraphYRange {
  if (range?.min != null && range.max != null) {
    return { min: range.min, max: range.max };
  }

  let min = Number.MAX_SAFE_INTEGER;
  let max = Number.MIN_SAFE_INTEGER;
  points.forEach(({ value }) => {
    if (value < min) min = value;
    if (value > max) max = value;
  });
  return { min: range?.min ?? min, max: range?.max ?? max };
}

export function getGraphPathRange(
  points: GraphPoint[],
  range?: GraphRange
): GraphPathRange {
  return {
    x: {
      min: range?.x?.min ?? points[0]?.date ?? new Date(),
      max: range?.x?.max ?? points[points.length - 1]?.date ?? new Date(),
    },
    y: getValueRange(points, range?.y),
  };
}

/**
 * Returns one range that covers every series, so all lines share the same
 * scale. Empty series are ignored. An explicit `range` overrides the computed
 * bounds, like in getGraphPathRange.
 */
export function getMultiGraphPathRange(
  allSeriesPoints: GraphPoint[][],
  range?: GraphRange
): GraphPathRange {
  let mergedRange: GraphPathRange | undefined;

  for (const points of allSeriesPoints) {
    if (points.length === 0) continue;

    const seriesRange = getGraphPathRange(points, range);
    if (mergedRange == null) {
      mergedRange = seriesRange;
      continue;
    }

    mergedRange = {
      x: {
        min:
          seriesRange.x.min < mergedRange.x.min
            ? seriesRange.x.min
            : mergedRange.x.min,
        max:
          seriesRange.x.max > mergedRange.x.max
            ? seriesRange.x.max
            : mergedRange.x.max,
      },
      y: {
        min: Math.min(seriesRange.y.min, mergedRange.y.min),
        max: Math.max(seriesRange.y.max, mergedRange.y.max),
      },
    };
  }

  return mergedRange ?? getGraphPathRange([], range);
}

/** Whether the canvas leaves a positive area to draw the graph in. */
export function hasDrawableArea({
  canvasWidth,
  canvasHeight,
  horizontalPadding,
  verticalPadding,
}: Pick<
  GraphPathConfig,
  'canvasWidth' | 'canvasHeight' | 'horizontalPadding' | 'verticalPadding'
>): boolean {
  return (
    canvasWidth - 2 * horizontalPadding > 0 &&
    canvasHeight - 2 * verticalPadding > 0
  );
}

export const getXPositionInRange = (
  date: Date,
  xRange: GraphXRange
): number => {
  const start = xRange.min.getTime();
  const duration = xRange.max.getTime() - start;
  const time = date.getTime();
  if (duration === 0) return time === start ? 0.5 : Number.NaN;
  return (time - start) / duration;
};

export const getXInRange = (
  width: number,
  date: Date,
  xRange: GraphXRange
): number => {
  return Math.floor(width * getXPositionInRange(date, xRange));
};

export const getYPositionInRange = (
  value: number,
  yRange: GraphYRange
): number => {
  const diff = yRange.max - yRange.min;
  const y = value;

  // A zero-height range (constant data or a single point) has no scale, so center it.
  if (diff === 0) return 0.5;

  return (y - yRange.min) / diff;
};

export const getYInRange = (
  height: number,
  value: number,
  yRange: GraphYRange
): number => {
  return Math.floor(height * getYPositionInRange(value, yRange));
};

/**
 * Returns the y coordinate of a value inside a canvas of `canvasHeight`,
 * with the same normalization and rounding the graph uses for its points.
 */
export const getYCoordinate = (
  canvasHeight: number,
  value: number,
  yRange: GraphYRange,
  verticalPadding: number
): number => {
  const drawingHeight = canvasHeight - 2 * verticalPadding;
  return (
    drawingHeight - getYInRange(drawingHeight, value, yRange) + verticalPadding
  );
};

export interface YForValueConfig {
  /** The value to place, such as `points[index].value`. */
  value: number;
  /** The `points` passed to the graph. They define the default y range. */
  points: GraphPoint[];
  /** The `range` passed to the graph, if any. */
  range?: GraphRange;
  /**
   * Height of the graph canvas, for example from `onLayout`. It is rounded to
   * whole points, as the graph rounds the height it measures.
   */
  canvasHeight: number;
  /** The graph's vertical padding. Defaults to `lineThickness` in the graph. */
  verticalPadding: number;
}

/**
 * Returns the y coordinate of a data value on the graph canvas, measured from
 * its top edge. This is where the graph places the data point. The drawn line
 * is smoothed, so it can pass slightly above or below this coordinate.
 */
export function getYForValue({
  value,
  points,
  range,
  canvasHeight,
  verticalPadding,
}: YForValueConfig): number {
  const yRange = getGraphPathRange(points, range).y;
  return getYCoordinate(
    Math.round(canvasHeight),
    value,
    yRange,
    verticalPadding
  );
}

export const getPointsInRange = (
  allPoints: GraphPoint[],
  range: GraphPathRange
) => {
  return allPoints.filter((point) => {
    const timeFraction = getXPositionInRange(point.date, range.x);
    return timeFraction <= 1 && timeFraction >= 0;
  });
};

type GraphPathWithGradient = {
  path: PathCommand[];
  gradientPath: PathCommand[];
};

function createGraphPathBase(
  props: GraphPathConfigWithGradient
): GraphPathWithGradient;
function createGraphPathBase(
  props: GraphPathConfigWithoutGradient
): PathCommand[];

function createGraphPathBase({
  pointsInRange: graphData,
  range,
  horizontalPadding,
  verticalPadding,
  canvasHeight: height,
  canvasWidth: width,
  shouldFillGradient,
  checkExactPoints = true,
  curve = 'bezier',
}: GraphPathConfigWithGradient | GraphPathConfigWithoutGradient):
  | PathCommand[]
  | GraphPathWithGradient {
  const path: PathCommand[] = [];

  const drawingWidth = width - 2 * horizontalPadding;

  if (graphData[0] == null)
    return shouldFillGradient ? { path, gradientPath: [] } : path;

  const points: Point[] = [];

  const startX =
    getXInRange(drawingWidth, graphData[0]!.date, range.x) + horizontalPadding;
  const endX =
    getXInRange(drawingWidth, graphData[graphData.length - 1]!.date, range.x) +
    horizontalPadding;

  const addPoint = (index: number, x: number) => {
    const y = getYCoordinate(
      height,
      graphData[index]!.value,
      range.y,
      verticalPadding
    );

    points.push({ x, y });
  };

  const addPointAtDate = (index: number) =>
    addPoint(
      index,
      getXInRange(drawingWidth, graphData[index]!.date, range.x) +
        horizontalPadding
    );

  let allPointsShareDate = false;
  let minValueIndex = 0;
  let maxValueIndex = 0;

  if (endX === startX) {
    const extrema = getSharedDateExtrema(graphData);
    if (extrema != null) {
      allPointsShareDate = true;
      minValueIndex = extrema.minIndex;
      maxValueIndex = extrema.maxIndex;
    }
  }

  const isLinear = curve === 'linear';

  if (isLinear || !checkExactPoints) {
    graphData.forEach((_point, index) => addPointAtDate(index));
  } else if (allPointsShareDate) {
    const indices = [
      ...new Set([0, minValueIndex, maxValueIndex, graphData.length - 1]),
    ].sort((a, b) => a - b);
    indices.forEach((index) => addPoint(index, startX));
  } else {
    // Sample by each date's position on the whole canvas, so graphs with the
    // same width keep the same points whatever their padding.
    // Adapted from huytdps13400's time-based sampling in #135.
    let lastSampledX = Number.NEGATIVE_INFINITY;
    const lastIndex = graphData.length - 1;
    graphData.forEach((point, index) => {
      const sampledX = getXPositionInRange(point.date, range.x) * width;
      const isBoundaryPoint = index === 0 || index === lastIndex;
      if (!isBoundaryPoint && sampledX - lastSampledX < PIXEL_RATIO) return;

      lastSampledX = sampledX;
      addPointAtDate(index);
    });
  }

  for (let i = 0; i < points.length; i++) {
    const point = points[i]!;

    if (i === 0) {
      path.push([PathVerb.Move, point.x, point.y]);
      // A lone moveTo strokes nothing; a zero-length segment draws a round-capped dot.
      if (points.length === 1) path.push(createCubicTo(point));
      continue;
    }

    if (isLinear) {
      path.push([PathVerb.Line, point.x, point.y]);
      continue;
    }

    if (!allPointsShareDate) {
      const previous = points[i - 1]!;
      path.push(
        createSmoothSegment(points[i - 2] ?? previous, previous, point)
      );
    }
    if (allPointsShareDate || i === points.length - 1) {
      path.push(createCubicTo(point));
    }
  }

  if (!shouldFillGradient) return path;

  const gradientPath: PathCommand[] = [
    ...path,
    [PathVerb.Line, endX, height + verticalPadding],
    [PathVerb.Line, startX, height + verticalPadding],
  ];

  return { path, gradientPath };
}

export function createGraphPath(props: GraphPathConfig): PathCommand[] {
  return createGraphPathBase({ ...props, shouldFillGradient: false });
}

export function createGraphPathWithGradient(
  props: GraphPathConfig
): GraphPathWithGradient {
  return createGraphPathBase({
    ...props,
    shouldFillGradient: true,
  });
}

function getSharedDateExtrema(
  points: GraphPoint[]
): { minIndex: number; maxIndex: number } | undefined {
  const first = points[0];
  if (first == null) return undefined;
  const time = first.date.getTime();
  let minValue = first.value;
  let maxValue = first.value;
  let minIndex = 0;
  let maxIndex = 0;
  for (let index = 1; index < points.length; index++) {
    const point = points[index];
    if (point == null || point.date.getTime() !== time) return undefined;
    if (point.value < minValue) {
      minValue = point.value;
      minIndex = index;
    }
    if (point.value > maxValue) {
      maxValue = point.value;
      maxIndex = index;
    }
  }

  return { minIndex, maxIndex };
}

function createSmoothSegment(
  first: Point,
  middle: Point,
  last: Point
): PathCommand {
  return [
    PathVerb.Cubic,
    (2 * first.x + middle.x) / 3,
    (2 * first.y + middle.y) / 3,
    (first.x + 2 * middle.x) / 3,
    (first.y + 2 * middle.y) / 3,
    (first.x + 4 * middle.x + last.x) / 6,
    (first.y + 4 * middle.y + last.y) / 6,
  ];
}

function createCubicTo({ x, y }: Point): PathCommand {
  return [PathVerb.Cubic, x, y, x, y, x, y];
}
