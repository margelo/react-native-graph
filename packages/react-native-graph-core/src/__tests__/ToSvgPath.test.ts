import { createGraphPathWithGradient } from '../CreateGraphPath';
import { PathVerb } from '../PathCommand';
import { toSvgPath } from '../ToSvgPath';

it('writes move, cubic and line segments', () => {
  expect(
    toSvgPath([
      [PathVerb.Move, 0, 1.5],
      [PathVerb.Cubic, 1, 2, 3, 4, 5, 6],
      [PathVerb.Line, 7, 8],
    ])
  ).toBe('M0 1.5C1 2 3 4 5 6L7 8');
});

it('returns an empty string for an empty path', () => {
  expect(toSvgPath([])).toBe('');
});

it('rejects verbs the graph never emits', () => {
  expect(() =>
    toSvgPath([
      [PathVerb.Move, 0, 0],
      [2, 1, 1, 2, 2],
    ])
  ).toThrow('Unsupported path verb 2');
});

it('converts a full graph path', () => {
  const points = [
    { date: new Date(0), value: 0 },
    { date: new Date(10), value: 100 },
  ];
  const { gradientPath } = createGraphPathWithGradient({
    pointsInRange: points,
    range: {
      x: { min: new Date(0), max: new Date(10) },
      y: { min: 0, max: 100 },
    },
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
    checkExactPoints: false,
  });

  expect(toSvgPath(gradientPath)).toMatch(
    /^M[^MLC]+(C[^MLC]+)+L[^MLC]+L[^MLC]+$/
  );
});
