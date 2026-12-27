import type { SkPath } from '@shopify/react-native-skia';
import { getPathTransition } from '../utils/getPathTransition';

// Skia only interpolates paths with the same verbs, which here is the point count.
function makePath(name: string, pointCount: number): SkPath {
  const path = {
    name,
    pointCount,
    isInterpolatable: (other: { pointCount: number }) =>
      other.pointCount === pointCount,
    interpolate: (other: { name: string; pointCount: number }, t: number) =>
      other.pointCount === pointCount
        ? makePath(`${name}~${other.name}@${t}`, pointCount)
        : null,
  };
  // Only the members getPathTransition calls are faked.
  return path as unknown as SkPath;
}

const straightLine = makePath('straightLine', 3);

it('morphs between paths with the same geometry', () => {
  const previous = makePath('previous', 3);
  const next = makePath('next', 3);

  expect(
    getPathTransition(
      { from: straightLine, to: previous },
      next,
      1,
      straightLine
    )
  ).toEqual({ from: previous, to: next, isCrossfade: false });
});

it('crossfades from the visible path when the geometry changes', () => {
  const previous = makePath('previous', 3);
  const next = makePath('next', 5);

  expect(
    getPathTransition(
      { from: straightLine, to: previous },
      next,
      1,
      straightLine
    )
  ).toEqual({ from: previous, to: next, isCrossfade: true });
});

it('starts the first transition from the fallback path', () => {
  const next = makePath('next', 5);

  expect(getPathTransition({}, next, 0, straightLine)).toEqual({
    from: straightLine,
    to: next,
    isCrossfade: true,
  });
});

it('continues an interrupted morph from its current shape', () => {
  const from = makePath('from', 3);
  const to = makePath('to', 3);
  const next = makePath('next', 3);

  const transition = getPathTransition({ from, to }, next, 0.25, straightLine);

  expect(transition.isCrossfade).toBe(false);
  expect(transition.from).toMatchObject({ name: 'to~from@0.25' });
});

it.each([
  [0.25, 'from'],
  [0.75, 'to'],
])(
  'continues an interrupted crossfade at %s from the more opaque path',
  (progress, expected) => {
    const from = makePath('from', 3);
    const to = makePath('to', 5);
    const next = makePath('next', 7);

    const transition = getPathTransition(
      { from, to, isCrossfade: true },
      next,
      progress,
      straightLine
    );

    expect(transition).toMatchObject({
      from: { name: expected },
      to: next,
      isCrossfade: true,
    });
  }
);
