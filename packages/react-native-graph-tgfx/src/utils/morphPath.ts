import { interpolatePath, isInterpolatable } from '../core/InterpolatePath';
import { PathVerb } from '../core/PathCommand';
import type { PathCommand } from '../core/PathCommand';

/** The paths a morph blends between; unset before the first data arrives. */
export interface MorphPaths {
  from?: PathCommand[];
  to?: PathCommand[];
  /**
   * Paths with different verbs, such as another point count, can't blend, so
   * `from` fades out while `to` fades in instead.
   */
  isCrossfade?: boolean;
}

/** The flat line the graph shows before its first path, as the Skia graph draws it. */
export function createStraightLine(
  width: number,
  height: number
): PathCommand[] {
  const y = height / 2;
  const commands: PathCommand[] = [[PathVerb.Move, 0, y]];
  for (let x = 0; x < width - 1; x += 2) {
    commands.push([PathVerb.Cubic, x, y, x, y, x, y]);
  }
  return commands;
}

/** The path shown at `progress` of a morph, or `to` when the two can't blend. */
export function getShownPath(
  paths: MorphPaths,
  progress: number,
  fallback: PathCommand[]
): PathCommand[] {
  'worklet';

  const from = paths.from ?? fallback;
  const to = paths.to ?? fallback;
  if (progress >= 1 || paths.isCrossfade || !isInterpolatable(from, to)) {
    return to;
  }
  return interpolatePath(from, to, progress);
}

/**
 * Starts the next morph from the shape shown now, so an interrupted morph
 * continues without a jump. A path that can't blend with it crossfades instead.
 */
export function getNextMorph(
  previous: MorphPaths,
  next: PathCommand[],
  progress: number,
  fallback: PathCommand[]
): Required<MorphPaths> {
  const from = getVisiblePath(previous, progress) ?? fallback;
  return { from, to: next, isCrossfade: !isInterpolatable(from, next) };
}

/** The path that shows most at `progress`: the blend, or the more opaque side of a crossfade. */
function getVisiblePath(
  paths: MorphPaths,
  progress: number
): PathCommand[] | undefined {
  const { from, to, isCrossfade } = paths;
  if (to == null || from == null || progress >= 1) return to;
  if (isCrossfade) return progress < 0.5 ? from : to;
  return getShownPath(paths, progress, to);
}
