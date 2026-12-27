import { PathVerb } from './PathCommand';
import type { PathCommand } from './PathCommand';

// Bounds the path size when a count prop is huge or invalid.
export const MAX_GRID_LINES = 100;
export const DEFAULT_GRID_LINE_COLOR = 'rgba(128, 128, 128, 0.3)';
export const DEFAULT_GRID_LINE_THICKNESS = 1;

interface GridLinesPathConfig {
  horizontalCount: number;
  verticalCount: number;
  canvasWidth: number;
  canvasHeight: number;
  horizontalPadding: number;
  verticalPadding: number;
}

/**
 * Builds one path with evenly spaced grid lines inside the plot area (the
 * canvas minus its padding). `count` lines split an axis into `count + 1`
 * equal sections. Returns no commands when there is nothing to draw.
 */
export function createGridLinesPath({
  horizontalCount,
  verticalCount,
  canvasWidth,
  canvasHeight,
  horizontalPadding,
  verticalPadding,
}: GridLinesPathConfig): PathCommand[] {
  const horizontalLines = getLineCount(horizontalCount);
  const verticalLines = getLineCount(verticalCount);
  const left = horizontalPadding;
  const right = canvasWidth - horizontalPadding;
  const top = verticalPadding;
  const bottom = canvasHeight - verticalPadding;
  const hasPlotArea = right > left && bottom > top;

  if (!hasPlotArea) return [];

  const path: PathCommand[] = [];
  const rowHeight = (bottom - top) / (horizontalLines + 1);
  for (let i = 1; i <= horizontalLines; i++) {
    const y = top + i * rowHeight;
    path.push([PathVerb.Move, left, y], [PathVerb.Line, right, y]);
  }
  const columnWidth = (right - left) / (verticalLines + 1);
  for (let i = 1; i <= verticalLines; i++) {
    const x = left + i * columnWidth;
    path.push([PathVerb.Move, x, top], [PathVerb.Line, x, bottom]);
  }
  return path;
}

function getLineCount(count: number): number {
  if (!Number.isFinite(count) || count < 1) return 0;
  return Math.min(Math.floor(count), MAX_GRID_LINES);
}
