import { getXPositionInRange } from './CreateGraphPath';
import type { GraphXRange } from './CreateGraphPath';
import { PathVerb } from './PathCommand';
import type { PathCommand } from './PathCommand';

export const TICK_MARK_LENGTH = 6;
export const TICK_MARK_OPACITY = 0.5;
export const TICK_MARK_THICKNESS = 1;

/**
 * Returns the canvas x coordinate of every date inside the x range, using the
 * same padded drawing area as the graph path. Dates outside the range are skipped,
 * and so is every date when the padding leaves no drawing area.
 */
export function getTickMarkXs({
  dates,
  xRange,
  canvasWidth,
  horizontalPadding,
}: {
  dates: readonly Date[];
  xRange: GraphXRange;
  canvasWidth: number;
  horizontalPadding: number;
}): number[] {
  const drawingWidth = canvasWidth - 2 * horizontalPadding;
  if (drawingWidth <= 0) return [];

  const xs: number[] = [];

  for (const date of dates) {
    const position = getXPositionInRange(date, xRange);
    const isInRange = position >= 0 && position <= 1;
    if (!isInRange) continue;

    xs.push(Math.floor(drawingWidth * position) + horizontalPadding);
  }

  return xs;
}

/** One path with a short tick up from the bottom edge at each x. */
export function createTickMarksPath(
  xs: readonly number[],
  canvasHeight: number,
  length = TICK_MARK_LENGTH
): PathCommand[] {
  const path: PathCommand[] = [];
  for (const x of xs) {
    path.push(
      [PathVerb.Move, x, canvasHeight - length],
      [PathVerb.Line, x, canvasHeight]
    );
  }
  return path;
}
