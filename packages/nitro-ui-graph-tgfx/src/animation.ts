import type { FrameScheduler } from './core/MorphPaths';

/**
 * Calls `onFrame` on every frame with the time since the first one, until it returns `false`.
 * Returns a function that stops it.
 */
export function runFrames(
  scheduler: FrameScheduler,
  onFrame: (elapsed: number) => boolean
): () => void {
  let start: number | undefined;
  let frame: number | undefined;
  const tick = (timestamp: number): void => {
    start ??= timestamp;
    frame = onFrame(timestamp - start)
      ? scheduler.requestAnimationFrame(tick)
      : undefined;
  };
  frame = scheduler.requestAnimationFrame(tick);
  return () => {
    if (frame != null) scheduler.cancelAnimationFrame(frame);
    frame = undefined;
  };
}

// The spring AnimatedLineGraph moves the selection dot and the indicator with: mass 1, stiffness 1000, damping 50.
const SPRING_FREQUENCY = Math.sqrt(1000);
const SPRING_DAMPING_RATIO = 50 / (2 * SPRING_FREQUENCY);
const SPRING_DECAY = SPRING_DAMPING_RATIO * SPRING_FREQUENCY;
const SPRING_DAMPED_FREQUENCY =
  SPRING_FREQUENCY * Math.sqrt(1 - SPRING_DAMPING_RATIO ** 2);
const SPRING_REST_ENVELOPE = 1e-3;

/** How far the spring is from its start to its target `elapsed` ms after it starts at rest, or 1 once it settles. */
export function getSpringProgress(elapsed: number): number {
  const time = elapsed / 1000;
  const envelope = Math.exp(-SPRING_DECAY * time);
  if (envelope <= SPRING_REST_ENVELOPE) return 1;
  const angle = SPRING_DAMPED_FREQUENCY * time;
  return (
    1 -
    envelope *
      (Math.cos(angle) +
        (SPRING_DECAY / SPRING_DAMPED_FREQUENCY) * Math.sin(angle))
  );
}

/** Springs a radius from `from` to `to`, and returns a function that stops it. */
export function springRadius(
  scheduler: FrameScheduler,
  from: number,
  to: number,
  onRadius: (radius: number) => void
): () => void {
  return runFrames(scheduler, (elapsed) => {
    const progress = getSpringProgress(elapsed);
    // The spring overshoots its target, which would make a hiding dot's radius negative.
    onRadius(Math.max(0, from + (to - from) * progress));
    return progress !== 1;
  });
}

const PULSE_DELAY = 1000;
const PULSE_RISE = 1100;
const PULSE_GAP = 1200;
const PULSE_HOLD = 2000;
const PULSE_CYCLE =
  PULSE_DELAY + PULSE_RISE + PULSE_GAP + PULSE_RISE + PULSE_HOLD;

/**
 * The indicator pulse's progress from 0 to 1 `elapsed` ms after it starts, as AnimatedLineGraph's
 * repeated timing sequence plays it: two pulses in the first cycle, then one per cycle, because
 * each repeat starts by rising from 1 to 1.
 */
export function getPulseProgress(elapsed: number): number {
  const time = elapsed % PULSE_CYCLE;
  const secondRise = PULSE_DELAY + PULSE_RISE + PULSE_GAP;
  if (time < PULSE_DELAY + PULSE_RISE) {
    if (elapsed >= PULSE_CYCLE) return 1;
    return time < PULSE_DELAY
      ? 0
      : easeInOutQuad((time - PULSE_DELAY) / PULSE_RISE);
  }
  if (time < secondRise) return 0;
  if (time < secondRise + PULSE_RISE) {
    return easeInOutQuad((time - secondRise) / PULSE_RISE);
  }
  return 1;
}

// Reanimated's default timing curve.
function easeInOutQuad(progress: number): number {
  return progress < 0.5
    ? 2 * progress * progress
    : 1 - (-2 * progress + 2) ** 2 / 2;
}
