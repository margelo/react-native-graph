import {
  createGraphPath,
  getMultiGraphPathRange,
  getPointsInRange,
  hasDrawableArea,
} from './CreateGraphPath';
import type { LineGraphSeries, MultiGraphProps } from './GraphProps';
import type { PathCommand } from './PathCommand';

export interface MultiGraphPath {
  series: LineGraphSeries;
  /** The series' own width, or the graph's `lineThickness`. */
  lineThickness: number;
  path: PathCommand[];
}

type MultiGraphPathsConfig = Required<
  Pick<MultiGraphProps, 'lineThickness' | 'checkExactPoints'>
> &
  Pick<MultiGraphProps, 'series' | 'range'> & {
    canvasWidth: number;
    canvasHeight: number;
  };

/**
 * Builds the line of every series with points in range, on one shared scale.
 * The thickest visible line pads the canvas, so no line gets cut off. Series
 * without points in range draw nothing and don't add padding.
 */
export function createMultiGraphPaths({
  series,
  range,
  lineThickness,
  checkExactPoints,
  canvasWidth,
  canvasHeight,
}: MultiGraphPathsConfig): MultiGraphPath[] {
  const pathRange = getMultiGraphPathRange(
    series.map((line) => line.points),
    range
  );

  const visibleSeries = [];
  let padding = 0;
  for (const line of series) {
    const pointsInRange = getPointsInRange(line.points, pathRange);
    if (pointsInRange.length === 0) continue;

    const seriesThickness = line.lineThickness ?? lineThickness;
    padding = Math.max(padding, seriesThickness);
    visibleSeries.push({
      series: line,
      lineThickness: seriesThickness,
      pointsInRange,
    });
  }

  const canvas = {
    canvasWidth,
    canvasHeight,
    horizontalPadding: padding,
    verticalPadding: padding,
  };
  if (!hasDrawableArea(canvas)) return [];

  return visibleSeries.map(({ pointsInRange, ...line }) => ({
    ...line,
    path: createGraphPath({
      ...canvas,
      pointsInRange,
      range: pathRange,
      checkExactPoints,
    }),
  }));
}
