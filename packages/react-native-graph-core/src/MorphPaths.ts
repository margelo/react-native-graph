import { interpolatePath, isInterpolatable } from './InterpolatePath';
import type { PathCommand } from './PathCommand';

/** A display-synced frame source, such as NitroUI's `AnimationFrameScheduler`. */
export interface FrameScheduler {
  requestAnimationFrame(callback: (timestamp: number) => void): number;
  cancelAnimationFrame(id: number): void;
}

export interface PathMorph {
  /**
   * Morphs every path from the shape it shows now to its new commands. A path
   * that can't morph, such as one with a different point count, jumps.
   */
  start(paths: PathCommand[][]): void;
  /** Cancels the running morph and leaves every path where it is. */
  stop(): void;
}

// AnimatedLineGraph morphs with Reanimated's withSpring(1, { mass: 1, stiffness: 500, damping: 400 }).
// Reanimated runs every spring with a damping ratio of 1 or more as critically damped.
const SPRING_FREQUENCY = Math.sqrt(500 / 1);
const SPRING_ENERGY_THRESHOLD = 6e-9;
// Reanimated advances a spring by at most 64 ms a frame, so a stalled frame slows it instead of skipping ahead.
const MAX_FRAME_GAP = 64;

/**
 * Morphs paths on a frame loop with the spring AnimatedLineGraph uses. `draw`
 * runs only while a morph runs: show the target paths yourself otherwise.
 */
export function createPathMorph(
  scheduler: FrameScheduler,
  draw: (paths: PathCommand[][]) => void
): PathMorph {
  let from: PathCommand[][] = [];
  let to: PathCommand[][] = [];
  let progress = 1;
  let elapsed = 0;
  let lastTimestamp: number | undefined;
  let frame: number | undefined;

  const getShownPaths = (): PathCommand[][] =>
    to.map((path, index) =>
      progress < 1 ? interpolatePath(from[index] ?? path, path, progress) : path
    );

  const tick = (timestamp: number): void => {
    if (lastTimestamp != null)
      elapsed += Math.min(
        Math.max(timestamp - lastTimestamp, 0),
        MAX_FRAME_GAP
      );
    lastTimestamp = timestamp;
    progress = getMorphSpringProgress(elapsed);
    frame = progress < 1 ? scheduler.requestAnimationFrame(tick) : undefined;
    draw(getShownPaths());
  };

  const stop = (): void => {
    if (frame == null) return;
    scheduler.cancelAnimationFrame(frame);
    frame = undefined;
  };

  const start = (paths: PathCommand[][]): void => {
    const shownPaths = getShownPaths();
    stop();
    let canMorph = false;
    from = paths.map((path, index) => {
      const shownPath = shownPaths[index];
      if (shownPath == null || path.length === 0) return path;
      if (!isInterpolatable(shownPath, path)) return path;
      canMorph = true;
      return shownPath;
    });
    to = paths;
    if (!canMorph) {
      progress = 1;
      return;
    }
    progress = 0;
    elapsed = 0;
    lastTimestamp = undefined;
    frame = scheduler.requestAnimationFrame(tick);
    draw(from);
  };

  return { start, stop };
}

/** The morph spring's progress `elapsed` ms after it starts at rest, or 1 once it settles. */
export function getMorphSpringProgress(elapsed: number): number {
  const time = (SPRING_FREQUENCY * elapsed) / 1000;
  const envelope = Math.exp(-time);
  const displacement = envelope * (1 + time);
  // The spring's energy relative to its start, with the velocity scaled by the frequency.
  const energy = displacement ** 2 + (envelope * time) ** 2;
  return energy <= SPRING_ENERGY_THRESHOLD ? 1 : 1 - displacement;
}
