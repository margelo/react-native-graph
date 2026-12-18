import { isGestureTransition } from '../utils/isGestureTransition';

it('ignores the initial reaction run', () => {
  expect(isGestureTransition(false, null)).toBe(false);
  expect(isGestureTransition(true, null)).toBe(false);
});

it('ignores runs where the gesture state did not change', () => {
  expect(isGestureTransition(false, false)).toBe(false);
  expect(isGestureTransition(true, true)).toBe(false);
});

it('reports a gesture start and a gesture end', () => {
  expect(isGestureTransition(true, false)).toBe(true);
  expect(isGestureTransition(false, true)).toBe(true);
});
