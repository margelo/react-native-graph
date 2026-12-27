import type { PathCommand } from './PathCommand';

/** Whether two paths share the same verbs in the same order, as Skia's `isInterpolatable` requires. */
export function isInterpolatable(
  from: PathCommand[],
  to: PathCommand[]
): boolean {
  'worklet';

  if (from.length !== to.length) return false;
  for (let i = 0; i < to.length; i++) {
    const fromCommand = from[i];
    const toCommand = to[i];
    if (fromCommand == null || toCommand == null) return false;
    if (fromCommand[0] !== toCommand[0]) return false;
    if (fromCommand.length !== toCommand.length) return false;
  }
  return true;
}

/**
 * Blends each coordinate linearly: `progress` 0 returns `from`, 1 returns `to`,
 * matching Skia's `to.interpolate(from, progress)`. Check `isInterpolatable` first.
 */
export function interpolatePath(
  from: PathCommand[],
  to: PathCommand[],
  progress: number
): PathCommand[] {
  'worklet';

  const result: PathCommand[] = new Array(to.length);
  for (let i = 0; i < to.length; i++) {
    const fromCommand = from[i] ?? [];
    const toCommand = to[i] ?? [];
    const command: PathCommand = new Array(toCommand.length);
    command[0] = toCommand[0] ?? 0;
    for (let j = 1; j < toCommand.length; j++) {
      // Weighting both ends, unlike start + delta * progress, returns each endpoint exactly.
      command[j] =
        (fromCommand[j] ?? 0) * (1 - progress) + (toCommand[j] ?? 0) * progress;
    }
    result[i] = command;
  }
  return result;
}
