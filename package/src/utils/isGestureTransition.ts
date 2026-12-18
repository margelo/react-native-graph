/**
 * `useAnimatedReaction` also runs once on registration (`previous` is `null`),
 * which is not a gesture start or end.
 */
export function isGestureTransition(
  active: boolean,
  previous: boolean | null
): boolean {
  'worklet';
  return previous != null && active !== previous;
}
