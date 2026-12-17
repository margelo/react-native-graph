// Records the path as Skia commands: [verb, ...points], Move = 0, Cubic = 4.
const mockCommands: number[][] = [];

jest.mock('@shopify/react-native-skia', () => ({
  PathVerb: { Move: 0, Cubic: 4 },
  vec: (x: number, y: number) => ({ x, y }),
  Skia: {
    Path: {
      Make: () => ({
        moveTo: (...args: number[]) => mockCommands.push([0, ...args]),
        cubicTo: (...args: number[]) => mockCommands.push([4, ...args]),
      }),
    },
  },
}));

import type { PathCommand } from '@shopify/react-native-skia';
import { createGraphPath, getGraphPathRange } from '../CreateGraphPath';
import type { GraphPoint } from '../LineGraphProps';
import { getYForX } from '../GetYForX';

beforeEach(() => {
  mockCommands.length = 0;
});

function getCommands(points: GraphPoint[]): PathCommand[] {
  createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
  });
  return mockCommands;
}

it('resolves a vertical same-date path to its last point', () => {
  const date = new Date(0);
  const commands = getCommands([2, 9, 5].map((value) => ({ date, value })));

  expect(getYForX(commands, 50)).toBe(58);
});

it('resolves a single point to its position', () => {
  const commands = getCommands([{ date: new Date(0), value: 1 }]);

  expect(getYForX(commands, 50)).toBe(50);
});

it('resolves the end of a regular path to its last point', () => {
  const commands = getCommands([
    { date: new Date(0), value: 0 },
    { date: new Date(1), value: 100 },
    { date: new Date(2), value: 40 },
  ]);

  expect(getYForX(commands, 100)).toBeCloseTo(60);
});
