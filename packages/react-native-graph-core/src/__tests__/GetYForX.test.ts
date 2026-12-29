import { createGraphPath, getGraphPathRange } from '../CreateGraphPath';
import type { GraphPoint } from '../CreateGraphPath';
import { getYForX } from '../GetYForX';
import type { PathCommand } from '../PathCommand';

function getCommands(points: GraphPoint[]): PathCommand[] {
  return createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
  });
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

// A straight cubic from the previous end point to (x, y).
function line(fromX: number, fromY: number, x: number, y: number) {
  const dx = (x - fromX) / 3;
  const dy = (y - fromY) / 3;
  return [4, fromX + dx, fromY + dy, x - dx, y - dy, x, y];
}

it.each([
  [0, 0],
  [25, 5],
  [50, 90],
  [75, 70],
  [100, 50],
])('resolves x %d past a vertical run in the middle to y %d', (x, y) => {
  const commands = [
    [0, 0, 0],
    line(0, 0, 50, 10),
    line(50, 10, 50, 90),
    line(50, 90, 100, 50),
  ] as PathCommand[];

  expect(getYForX(commands, x)).toBeCloseTo(y);
});

it('resolves a vertical run at the end to its last point', () => {
  const commands = [
    [0, 0, 0],
    line(0, 0, 100, 10),
    line(100, 10, 100, 90),
  ] as PathCommand[];

  expect(getYForX(commands, 100)).toBe(90);
});

it('resolves the start of a regular path to its first point', () => {
  const commands = getCommands([
    { date: new Date(0), value: 0 },
    { date: new Date(1), value: 100 },
    { date: new Date(2), value: 40 },
  ]);

  expect(getYForX(commands, 0)).toBe(100);
});

it('stops scanning after the selected interval', () => {
  const commands = getCommands(
    [0, 100, 40, 70].map((value, i) => ({ date: new Date(i), value }))
  );
  Object.defineProperty(commands, commands.length - 1, {
    get: () => {
      throw new Error('scanned past the selected interval');
    },
  });

  expect(getYForX(commands, 0)).toBe(100);
});

it('resolves a linear path between its points', () => {
  const points = [
    { date: new Date(0), value: 0 },
    { date: new Date(1), value: 100 },
    { date: new Date(2), value: 40 },
  ];
  const commands = createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
    curve: 'linear',
  });

  expect(getYForX(commands, 25)).toBeCloseTo(50);
  expect(getYForX(commands, 75)).toBeCloseTo(30);
  expect(getYForX(commands, 100)).toBeCloseTo(60);
});

it.each([100, 101])('stays on a long straight segment at x %d', (x) => {
  const commands: PathCommand[] = [
    [0, 0, 400],
    [1, 300, 0],
  ];

  expect(getYForX(commands, x)).toBeCloseTo(400 - (400 * x) / 300);
});

it('resolves a vertical straight segment to its last point', () => {
  const commands: PathCommand[] = [
    [0, 50, 10],
    [1, 50, 90],
  ];

  expect(getYForX(commands, 50)).toBe(90);
});
