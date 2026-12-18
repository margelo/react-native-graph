import { interpolatePath, isInterpolatable } from '../InterpolatePath';
import { PathVerb } from '../PathCommand';

const from = [
  [PathVerb.Move, 0, 0],
  [PathVerb.Cubic, 0, 10, 20, 30, 40, 50],
];
const to = [
  [PathVerb.Move, 10, 20],
  [PathVerb.Cubic, 10, 30, 40, 50, 60, 70],
];

it('returns the start, middle and end of a morph', () => {
  expect(interpolatePath(from, to, 0)).toEqual(from);
  expect(interpolatePath(from, to, 0.5)).toEqual([
    [PathVerb.Move, 5, 10],
    [PathVerb.Cubic, 5, 20, 30, 40, 50, 60],
  ]);
  expect(interpolatePath(from, to, 1)).toEqual(to);
});

it('accepts only paths with the same verbs in the same order', () => {
  expect(isInterpolatable(from, to)).toBe(true);
  expect(isInterpolatable(from, to.slice(0, 1))).toBe(false);
  expect(
    isInterpolatable(from, [
      [PathVerb.Move, 0, 0],
      [PathVerb.Line, 1, 1],
    ])
  ).toBe(false);
});

it('leaves the input paths untouched', () => {
  const fromCopy = from.map((command) => [...command]);
  const toCopy = to.map((command) => [...command]);
  interpolatePath(from, to, 0.3);
  expect(from).toEqual(fromCopy);
  expect(to).toEqual(toCopy);
});

it('lands exactly on both endpoints and still extrapolates', () => {
  const start = [[PathVerb.Move, 200, -3]];
  const end = [[PathVerb.Move, 1 / 6, 0.1]];
  expect(interpolatePath(start, end, 0)).toEqual(start);
  expect(interpolatePath(start, end, 1)).toEqual(end);
  expect(interpolatePath(start, end, 1)).not.toBe(end);
  expect(interpolatePath(start, end, 1)[0]).not.toBe(end[0]);
  expect(interpolatePath(start, end, 2)[0]).toEqual([
    PathVerb.Move,
    1 / 3 - 200,
    3.2,
  ]);
});
