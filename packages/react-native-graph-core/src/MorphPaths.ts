import { interpolatePath, isInterpolatable } from './InterpolatePath';
import type { PathCommand } from './PathCommand';

/** A display-synced frame source, such as NitroUI's `AnimationFrameScheduler`. */
export interface FrameScheduler {
  requestAnimationFrame(callback: (timestamp: number) => void): number;
  cancelAnimationFrame(id: number): void;
}

/** How to draw one path on a frame of a transition. */
export interface MorphFrame {
  /** The path to show: a blend while it morphs, or the target while it crossfades. */
  path: PathCommand[];
  /** The path that fades out while `path` fades in, when the two can't morph. */
  fadingPath?: PathCommand[];
  /** Opacity of `path`. `fadingPath` shows at `1 - opacity`. */
  opacity: number;
}

export interface PathMorph {
  /**
   * Morphs every path from the shape it shows now to its new commands. A path
   * that can't morph, such as one with a different point count, crossfades.
   * A path with nothing shown before it, or an empty one, jumps.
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
 * runs only while a transition runs, and once more when a new set of paths
 * jumps over a running one: show the target paths yourself otherwise.
 */
export function createPathMorph(
  scheduler: FrameScheduler,
  draw: (frames: MorphFrame[]) => void
): PathMorph {
  let from: PathCommand[][] = [];
  let to: PathCommand[][] = [];
  let isCrossfade: boolean[] = [];
  let progress = 1;
  let elapsed = 0;
  let lastTimestamp: number | undefined;
  let frame: number | undefined;

  const getFrames = (): MorphFrame[] =>
    to.map((path, index) => {
      const start = from[index] ?? path;
      if (progress >= 1) return { path, opacity: 1 };
      if (isCrossfade[index]) {
        return { path, fadingPath: start, opacity: progress };
      }
      return { path: interpolatePath(start, path, progress), opacity: 1 };
    });

  // The path that shows most now: the blend, or the more opaque side of a crossfade.
  const getVisiblePath = ({ path, fadingPath, opacity }: MorphFrame) =>
    fadingPath != null && opacity < 0.5 ? fadingPath : path;

  const tick = (timestamp: number): void => {
    if (lastTimestamp != null)
      elapsed += Math.min(
        Math.max(timestamp - lastTimestamp, 0),
        MAX_FRAME_GAP
      );
    lastTimestamp = timestamp;
    progress = getMorphSpringProgress(elapsed);
    frame = progress < 1 ? scheduler.requestAnimationFrame(tick) : undefined;
    draw(getFrames());
  };

  const stop = (): void => {
    if (frame == null) return;
    scheduler.cancelAnimationFrame(frame);
    frame = undefined;
  };

  const start = (paths: PathCommand[][]): void => {
    const shownPaths = getFrames().map(getVisiblePath);
    const wasRunning = frame != null;
    stop();
    let isAnimating = false;
    from = [];
    isCrossfade = [];
    paths.forEach((path, index) => {
      const shownPath = shownPaths[index];
      const canAnimate =
        shownPath != null && shownPath.length > 0 && path.length > 0;
      from.push(canAnimate ? shownPath : path);
      isCrossfade.push(canAnimate && !isInterpolatable(shownPath, path));
      isAnimating ||= canAnimate;
    });
    to = paths;
    if (!isAnimating) {
      progress = 1;
      // Settle what the interrupted transition left on screen, such as a half-faded path.
      if (wasRunning) draw(getFrames());
      return;
    }
    progress = 0;
    elapsed = 0;
    lastTimestamp = undefined;
    frame = scheduler.requestAnimationFrame(tick);
    draw(getFrames());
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
