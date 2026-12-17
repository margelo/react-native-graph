import { PathVerb } from './PathCommand';
import type { PathCommand, Point } from './PathCommand';

const PIXEL_RATIO = 2;

export interface GraphPoint {
  value: number;
  date: Date;
}

export type GraphRange = Partial<GraphPathRange>;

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

export function getGraphPathRange(
  points: GraphPoint[],
  range?: GraphRange
): GraphPathRange {
  const minValueX = range?.x?.min ?? points[0]?.date ?? new Date();
  const maxValueX =
    range?.x?.max ?? points[points.length - 1]?.date ?? new Date();

  const minValueY =
    range?.y?.min ??
    points.reduce(
      (prev, curr) => (curr.value < prev ? curr.value : prev),
      Number.MAX_SAFE_INTEGER
    );
  const maxValueY =
    range?.y?.max ??
    points.reduce(
      (prev, curr) => (curr.value > prev ? curr.value : prev),
      Number.MIN_SAFE_INTEGER
    );

  return {
    x: { min: minValueX, max: maxValueX },
    y: { min: minValueY, max: maxValueY },
  };
}

export const getXPositionInRange = (
  date: Date,
  xRange: GraphXRange
): number => {
  const diff = xRange.max.getTime() - xRange.min.getTime();
  const x = date.getTime();

  if (diff === 0) {
    return x === xRange.min.getTime() ? 0.5 : Number.NaN;
  }

  return (x - xRange.min.getTime()) / diff;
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
    const portionFactorX = getXPositionInRange(point.date, range.x);
    return portionFactorX <= 1 && portionFactorX >= 0;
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
}: GraphPathConfigWithGradient | GraphPathConfigWithoutGradient):
  | PathCommand[]
  | GraphPathWithGradient {
  const path: PathCommand[] = [];

  // Canvas width substracted by the horizontal padding => Actual drawing width
  const drawingWidth = width - 2 * horizontalPadding;
  // Canvas height substracted by the vertical padding => Actual drawing height
  const drawingHeight = height - 2 * verticalPadding;

  if (graphData[0] == null)
    return shouldFillGradient ? { path, gradientPath: [] } : path;

  const points: Point[] = [];

  const startX =
    getXInRange(drawingWidth, graphData[0]!.date, range.x) + horizontalPadding;
  const endX =
    getXInRange(drawingWidth, graphData[graphData.length - 1]!.date, range.x) +
    horizontalPadding;

  const getGraphDataIndex = (pixel: number) =>
    endX === startX
      ? 0
      : Math.round(
          ((pixel - startX) / (endX - startX)) * (graphData.length - 1)
        );

  const getNextPixelValue = (pixel: number) => {
    if (pixel === endX || pixel + PIXEL_RATIO < endX)
      return pixel + PIXEL_RATIO;
    return endX;
  };

  const addPoint = (index: number, x: number) => {
    const value = graphData[index]!.value;
    const y =
      drawingHeight -
      getYInRange(drawingHeight, value, range.y) +
      verticalPadding;

    points.push({ x, y });
  };

  let allPointsShareDate = false;
  let minValueIndex = 0;
  let maxValueIndex = 0;

  if (endX === startX) {
    const firstPointTime = graphData[0]!.date.getTime();
    let minValue = graphData[0]!.value;
    let maxValue = minValue;
    allPointsShareDate = true;

    for (let index = 1; index < graphData.length; index++) {
      const point = graphData[index]!;
      if (point.date.getTime() !== firstPointTime) {
        allPointsShareDate = false;
        break;
      }

      if (point.value < minValue) {
        minValue = point.value;
        minValueIndex = index;
      }
      if (point.value > maxValue) {
        maxValue = point.value;
        maxValueIndex = index;
      }
    }
  }

  if (!checkExactPoints) {
    graphData.forEach((point, index) =>
      addPoint(
        index,
        getXInRange(drawingWidth, point.date, range.x) + horizontalPadding
      )
    );
  } else if (allPointsShareDate) {
    const indices = [
      ...new Set([0, minValueIndex, maxValueIndex, graphData.length - 1]),
    ].sort((a, b) => a - b);
    indices.forEach((index) => addPoint(index, startX));
  } else {
    for (
      let pixel = startX;
      startX <= pixel && pixel <= endX;
      pixel = getNextPixelValue(pixel)
    ) {
      const index = getGraphDataIndex(pixel);

      // Draw first point only on the very first pixel
      if (index === 0 && pixel !== startX) continue;
      // Draw last point only on the very last pixel

      if (index === graphData.length - 1 && pixel !== endX) continue;

      if (index !== 0 && index !== graphData.length - 1) {
        // Only draw point, when the point is exact
        const exactPointX =
          getXInRange(drawingWidth, graphData[index]!.date, range.x) +
          horizontalPadding;

        const isExactPointInsidePixelRatio = Array(PIXEL_RATIO)
          .fill(0)
          .some((_value, additionalPixel) => {
            return pixel + additionalPixel === exactPointX;
          });

        if (!isExactPointInsidePixelRatio) continue;
      }

      addPoint(index, pixel);
    }
  }

  for (let i = 0; i < points.length; i++) {
    const point = points[i]!;

    // first point needs to start the path
    if (i === 0) {
      path.push([PathVerb.Move, point.x, point.y]);
      // A lone moveTo strokes nothing; a zero-length segment draws a round-capped dot.
      if (points.length === 1) path.push(createCubicTo(point));
      continue;
    }

    if (allPointsShareDate) {
      path.push(createCubicTo(point));
      continue;
    }

    const prev = points[i - 1];
    const prevPrev = points[i - 2];

    if (prev == null) continue;

    const p0 = prevPrev ?? prev;
    const p1 = prev;
    const cp1x = (2 * p0.x + p1.x) / 3;
    const cp1y = (2 * p0.y + p1.y) / 3;
    const cp2x = (p0.x + 2 * p1.x) / 3;
    const cp2y = (p0.y + 2 * p1.y) / 3;
    const cp3x = (p0.x + 4 * p1.x + point.x) / 6;
    const cp3y = (p0.y + 4 * p1.y + point.y) / 6;

    path.push([PathVerb.Cubic, cp1x, cp1y, cp2x, cp2y, cp3x, cp3y]);

    if (i === points.length - 1) {
      path.push(createCubicTo(point));
    }
  }

  if (!shouldFillGradient) return path;

  const gradientPath = [
    ...path,
    [PathVerb.Line, endX, height + verticalPadding],
    [PathVerb.Line, 0 + horizontalPadding, height + verticalPadding],
  ];

  return { path: path, gradientPath: gradientPath };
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

function createCubicTo({ x, y }: Point): PathCommand {
  return [PathVerb.Cubic, x, y, x, y, x, y];
}
