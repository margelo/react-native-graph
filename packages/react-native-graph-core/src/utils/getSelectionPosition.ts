import { getYForX } from '../GetYForX';
import { PathVerb } from '../PathCommand';
import type { PathCommand, Point } from '../PathCommand';

/**
 * Where the selection dot sits on the drawn line for a finger at `x`: on the
 * line under the finger, or at the line's nearest end beyond it. Undefined
 * while there is no line.
 */
export function getSelectionPosition(
  commands: PathCommand[],
  x: number
): Point | undefined {
  'worklet';

  const first = commands[0];
  const last = commands[commands.length - 1];
  if (first?.[0] !== PathVerb.Move || last == null) return undefined;
  // Every verb ends with its end point, so the line's last x is second to last.
  const startX = first[1];
  const endX = last[last.length - 2];
  if (startX == null || endX == null) return undefined;

  const selectionX = Math.max(startX, Math.min(x, endX));
  const y = getYForX(commands, selectionX);
  return y == null ? undefined : { x: selectionX, y };
}
