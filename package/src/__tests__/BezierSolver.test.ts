jest.mock('@shopify/react-native-skia', () => ({
  PathVerb: { Move: 0, Cubic: 4 },
  vec: (x: number, y: number) => ({ x, y }),
}));

import type { PathCommand } from '@shopify/react-native-skia';
import { getYForX } from '../GetYForX';

it.each<[string, [number, number, number, number], number, number]>([
  ['a quadratic curve', [0, 0, 1 / 3, 1], 0.25, 1.5],
  ['a pure cubic curve', [0, 0, 0, 1], 0.125, 1.5],
  ['a cubic with one real root', [0, 1 / 3, 2 / 3, 2], 0.625, 1.5],
  ['a cubic with a repeated root', [0, 7 / 48, -1 / 8, 3 / 16], 3 / 64, 0.75],
  ['a curve below the solver tolerance', [0, 0, 0, 1e-10], 5e-11, 0],
])('resolves %s', (_name, [fromX, c1X, c2X, toX], x, expectedY) => {
  const commands: PathCommand[] = [
    [0, fromX, 0],
    [4, c1X, 1, c2X, 2, toX, 3],
  ];

  expect(getYForX(commands, x)).toBe(expectedY);
});

it('uses the first valid root when a cubic crosses x three times', () => {
  const commands: PathCommand[] = [
    [0, 0, 0],
    [4, 2, 1, -1, 2, 1, 3],
  ];

  expect(getYForX(commands, 0.5)).toBe(1.5);
  expect(getYForX(commands, 0.4)).toBe(2.55);
});

it('rounds roots before deciding whether they are on the curve', () => {
  const commands: PathCommand[] = [
    [0, 0, 0],
    [4, 2, 1, 2, 2, 1, 3],
  ];

  expect(getYForX(commands, 0.99)).toBe(3);
});
