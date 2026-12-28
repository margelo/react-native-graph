import type { SkPath } from '@shopify/react-native-skia';

export interface PathTransition {
  from?: SkPath;
  to?: SkPath;
  /**
   * Skia can only morph paths with the same verbs, so paths with a different
   * geometry (e.g. another point count) fade from `from` to `to` instead.
   */
  isCrossfade?: boolean;
}

/**
 * Starts the next transition from what is on screen at `progress`, morphing
 * when Skia can interpolate between both paths and crossfading otherwise.
 */
export function getPathTransition(
  previous: PathTransition,
  next: SkPath,
  progress: number,
  fallback: SkPath
): PathTransition {
  const from = getVisiblePath(previous, progress) ?? fallback;
  return { from, to: next, isCrossfade: !next.isInterpolatable(from) };
}

function getVisiblePath(
  { from, to, isCrossfade }: PathTransition,
  progress: number
): SkPath | undefined {
  if (to == null || from == null || progress >= 1) return to;
  if (isCrossfade) return progress < 0.5 ? from : to;
  return to.interpolate(from, progress) ?? to;
}
