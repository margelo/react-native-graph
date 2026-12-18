import { getXInRange } from '../CreateGraphPath';
import type { GraphXRange } from '../CreateGraphPath';
import type { GraphPoint } from '../LineGraphProps';

/** Binary search by the same date-based pixel positions as the rendered path. */
export function getClosestPointIndex(
  points: GraphPoint[],
  x: number,
  width: number,
  range: GraphXRange,
  checkExactPoints: boolean
): number | undefined {
  const first = points[0];
  const last = points[points.length - 1];
  if (first == null || last == null || width <= 0) return undefined;

  const end = getXInRange(width, last.date, range);
  if (first.date.getTime() === last.date.getTime()) {
    // With no time span, the default gesture scrubs by index up to the shared x.
    if (!checkExactPoints || end === 0) return 0;
    const progress = Math.min(1, Math.max(0, x / end));
    return Math.round(progress * (points.length - 1));
  }

  if (x >= end) return points.length - 1;
  let left = 0;
  let right = points.length - 1;
  while (left < right) {
    const middle = Math.floor((left + right) / 2);
    // The search bounds stay within the non-empty array.
    const point = points[middle]!;
    if (getXInRange(width, point.date, range) < x) {
      left = middle + 1;
    } else {
      right = middle;
    }
  }

  const previous = points[left - 1];
  const next = points[left];
  if (previous == null || next == null) return left;
  const previousX = getXInRange(width, previous.date, range);
  const nextX = getXInRange(width, next.date, range);
  return x - previousX <= nextX - x ? left - 1 : left;
}
