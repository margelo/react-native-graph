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
