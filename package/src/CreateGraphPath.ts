import { Skia } from '@shopify/react-native-skia';
import type { SkPath, SkPoint } from '@shopify/react-native-skia';
import type { GraphPoint, GraphRange } from './LineGraphProps';

const PIXEL_RATIO = 2;

interface GraphPathBuilder {
  moveTo(x: number, y: number): unknown;
  lineTo(x: number, y: number): unknown;
  cubicTo(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number
  ): unknown;
  build(): SkPath;
}

// SkPath before Skia v3, where paths are mutated in place.
type MutableSkPath = SkPath & Omit<GraphPathBuilder, 'build'>;

// The Skia type has no PathBuilder before @shopify/react-native-skia 2.6.0,
// so it is declared optional here. Path keeps this from being a weak type.
type SkiaPathFactories = Pick<typeof Skia, 'Path'> & {
  readonly PathBuilder?: {
    Make(): GraphPathBuilder;
    MakeFromPath(path: SkPath): GraphPathBuilder;
  };
};

/**
 * Creates a path builder, optionally starting from an existing path.
 *
 * Skia v3 made SkPath immutable, so paths have to be built with
 * Skia.PathBuilder. @shopify/react-native-skia before 2.6.0 has no
 * Skia.PathBuilder, so we fall back to the mutable SkPath API there.
 */
export function makePathBuilder(from?: SkPath): GraphPathBuilder {
  const skia: SkiaPathFactories = Skia;
  if (skia.PathBuilder != null) {
    return from == null
      ? skia.PathBuilder.Make()
      : skia.PathBuilder.MakeFromPath(from);
  }

  const path = (from == null ? skia.Path.Make() : from.copy()) as MutableSkPath;
  return {
    moveTo: (x, y) => path.moveTo(x, y),
    lineTo: (x, y) => path.lineTo(x, y),
    cubicTo: (x1, y1, x2, y2, x3, y3) => path.cubicTo(x1, y1, x2, y2, x3, y3),
    build: () => path,
  };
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

export const getPointsInRange = (
  allPoints: GraphPoint[],
  range: GraphPathRange
) => {
  return allPoints.filter((point) => {
    const timeFraction = getXPositionInRange(point.date, range.x);
    return timeFraction <= 1 && timeFraction >= 0;
  });
};

type GraphPathWithGradient = { path: SkPath; gradientPath: SkPath };

function createGraphPathBase(
  props: GraphPathConfigWithGradient
): GraphPathWithGradient;
function createGraphPathBase(props: GraphPathConfigWithoutGradient): SkPath;

function createGraphPathBase({
  pointsInRange: graphData,
  range,
  horizontalPadding,
  verticalPadding,
  canvasHeight: height,
  canvasWidth: width,
  shouldFillGradient,
  checkExactPoints = true,
}: GraphPathConfigWithGradient | GraphPathConfigWithoutGradient):
  | SkPath
  | GraphPathWithGradient {
  const builder = makePathBuilder();

  const drawingWidth = width - 2 * horizontalPadding;
  const drawingHeight = height - 2 * verticalPadding;

  if (graphData[0] == null) {
    const emptyPath = builder.build();
    if (!shouldFillGradient) return emptyPath;
    return { path: emptyPath, gradientPath: makePathBuilder().build() };
  }

  const points: SkPoint[] = [];

  const startX =
    getXInRange(drawingWidth, graphData[0]!.date, range.x) + horizontalPadding;
  const endX =
    getXInRange(drawingWidth, graphData[graphData.length - 1]!.date, range.x) +
    horizontalPadding;

  const addPoint = (index: number, x: number) => {
    const value = graphData[index]!.value;
    const y =
      drawingHeight -
      getYInRange(drawingHeight, value, range.y) +
      verticalPadding;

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

  if (!checkExactPoints) {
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
      builder.moveTo(point.x, point.y);
      // A lone moveTo strokes nothing; a zero-length segment draws a round-capped dot.
      if (points.length === 1)
        builder.cubicTo(point.x, point.y, point.x, point.y, point.x, point.y);
      continue;
    }

    if (!allPointsShareDate) {
      const previous = points[i - 1]!;
      appendSmoothSegment(builder, points[i - 2] ?? previous, previous, point);
    }
    if (allPointsShareDate || i === points.length - 1) {
      appendCubicEndpoint(builder, point.x, point.y);
    }
  }

  const path = builder.build();
  if (!shouldFillGradient) return path;

  const gradientBuilder = makePathBuilder(path);
  gradientBuilder.lineTo(endX, height + verticalPadding);
  gradientBuilder.lineTo(startX, height + verticalPadding);
  const gradientPath = gradientBuilder.build();

  return { path, gradientPath };
}

export function createGraphPath(props: GraphPathConfig): SkPath {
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

function appendSmoothSegment(
  builder: GraphPathBuilder,
  first: SkPoint,
  middle: SkPoint,
  last: SkPoint
): void {
  builder.cubicTo(
    (2 * first.x + middle.x) / 3,
    (2 * first.y + middle.y) / 3,
    (first.x + 2 * middle.x) / 3,
    (first.y + 2 * middle.y) / 3,
    (first.x + 4 * middle.x + last.x) / 6,
    (first.y + 4 * middle.y + last.y) / 6
  );
}

function appendCubicEndpoint(
  builder: GraphPathBuilder,
  x: number,
  y: number
): void {
  builder.cubicTo(x, y, x, y, x, y);
}
