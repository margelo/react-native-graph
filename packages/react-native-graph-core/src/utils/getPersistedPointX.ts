import { getXInRange } from '../CreateGraphPath';
import type { GraphPoint, GraphXRange } from '../CreateGraphPath';

interface PersistedPointOptions {
  point: GraphPoint;
  pointsInRange: GraphPoint[];
  drawingWidth: number;
  horizontalPadding: number;
  xRange: GraphXRange;
}

/** Returns the canvas x of a persisted point, or undefined once its date left the graph. */
export function getPersistedPointX({
  point,
  pointsInRange,
  drawingWidth,
  horizontalPadding,
  xRange,
}: PersistedPointOptions): number | undefined {
  const timestamp = point.date.getTime();
  const isPointInGraph = pointsInRange.some(
    ({ date }) => date.getTime() === timestamp
  );
  if (!isPointInGraph) return undefined;

  return getXInRange(drawingWidth, point.date, xRange) + horizontalPadding;
}
