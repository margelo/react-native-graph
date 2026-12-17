import {
  createGraphPath,
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
} from '../CreateGraphPath';
import { PathVerb } from '../PathCommand';
import type { PathCommand } from '../PathCommand';

function getArguments(commands: PathCommand[], verb: number): number[][] {
  return commands
    .filter((command) => command[0] === verb)
    .map((command) => command.slice(1));
}

const getMoves = (commands: PathCommand[]) =>
  getArguments(commands, PathVerb.Move);
const getCubics = (commands: PathCommand[]) =>
  getArguments(commands, PathVerb.Cubic);

it('creates a finite path when every graph point maps to the same pixel', () => {
  const points = [
    { date: new Date(2024, 1, 1), value: 10 },
    { date: new Date(2024, 2, 1), value: 100 },
  ];

  let path: PathCommand[] = [];
  expect(() => {
    path = createGraphPath({
      pointsInRange: points,
      range: {
        x: {
          min: new Date(2024, 1, 1),
          max: new Date(2070, 2, 1),
        },
        y: { min: 0, max: 100 },
      },
      horizontalPadding: 0,
      verticalPadding: 0,
      canvasHeight: 200,
      canvasWidth: 300,
    });
  }).not.toThrow();

  expect(getMoves(path)).toHaveLength(1);
  expect(getMoves(path)[0]?.every(Number.isFinite)).toBe(true);
});

it('creates a visible path when graph points share the same date', () => {
  const date = new Date('2023-01-01');
  const points = [
    { date, value: 1 },
    { date, value: 2 },
  ];
  const range = getGraphPathRange(points);
  const pointsInRange = getPointsInRange(points, range);

  const path = createGraphPath({
    pointsInRange,
    range,
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 200,
    canvasWidth: 300,
  });

  expect(pointsInRange).toEqual(points);
  expect(getMoves(path)).toHaveLength(1);
  expect(getCubics(path).length).toBeGreaterThan(0);
  expect(path.flat().every(Number.isFinite)).toBe(true);
});

it('keeps a large same-date path bounded without losing its value range', () => {
  const date = new Date('2023-01-01');
  const points = Array.from({ length: 10_000 }, (_, index) => ({
    date,
    value: index === 2_500 ? 0 : index === 7_500 ? 100 : 50,
  }));
  const range = getGraphPathRange(points);

  const path = createGraphPath({
    pointsInRange: getPointsInRange(points, range),
    range,
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 200,
    canvasWidth: 300,
  });

  expect(getMoves(path)).toEqual([[150, 100]]);
  expect(getCubics(path)).toEqual([
    [150, 200, 150, 200, 150, 200],
    [150, 0, 150, 0, 150, 0],
    [150, 100, 150, 100, 150, 100],
  ]);
});

it('builds the gradient path from the line path without changing it', () => {
  const points = [
    { date: new Date('2024-01-01'), value: 10 },
    { date: new Date('2024-01-02'), value: 20 },
  ];
  const range = getGraphPathRange(points);

  const { path, gradientPath } = createGraphPathWithGradient({
    pointsInRange: getPointsInRange(points, range),
    range,
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 200,
    canvasWidth: 300,
  });

  expect(path.some((command) => command[0] === PathVerb.Line)).toBe(false);
  expect(gradientPath).toEqual([
    ...path,
    [PathVerb.Line, 300, 200],
    [PathVerb.Line, 0, 200],
  ]);
});

it('filters different dates from a zero-duration range', () => {
  const date = new Date('2023-01-01');
  const points = [
    { date: new Date('2022-12-31'), value: 1 },
    { date, value: 2 },
    { date: new Date('2023-01-02'), value: 3 },
  ];

  expect(
    getPointsInRange(points, {
      x: { min: date, max: date },
      y: { min: 1, max: 3 },
    })
  ).toEqual([points[1]]);
});

it('uses date-derived positions for every point when sampling is disabled', () => {
  const points = [
    { date: new Date(0), value: 0 },
    { date: new Date(9), value: 100 },
    { date: new Date(10), value: 0 },
  ];

  const path = createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 5,
    verticalPadding: 5,
    canvasHeight: 210,
    canvasWidth: 110,
    checkExactPoints: false,
  });

  const cubics = getCubics(path);
  expect(getMoves(path)).toEqual([[5, 205]]);
  expect(cubics).toHaveLength(3);
  expect(cubics[1]).toEqual([35, 415 / 3, 65, 215 / 3, 490 / 6, 430 / 6]);
  expect(cubics[2]).toEqual([105, 205, 105, 205, 105, 205]);
});

it('preserves a dense spike that the default sampling skips', () => {
  const points = Array.from({ length: 11 }, (_, index) => ({
    date: new Date(index),
    value: index === 1 ? 100 : 0,
  }));
  const config = {
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 4,
  };

  const defaultCalls = getCubics(createGraphPath(config));
  expect(defaultCalls).toHaveLength(3);
  expect(
    defaultCalls.every(
      (call) => call[1] === 100 && call[3] === 100 && call[5] === 100
    )
  ).toBe(true);

  expect(
    getCubics(createGraphPath({ ...config, checkExactPoints: true }))
  ).toEqual(defaultCalls);

  const fullPointCalls = getCubics(
    createGraphPath({ ...config, checkExactPoints: false })
  );
  expect(fullPointCalls).toHaveLength(points.length);
  expect(
    fullPointCalls.some(
      // Odd argument indices hold the y coordinates.
      (call) => call.some((value, index) => index % 2 === 1 && value < 100)
    )
  ).toBe(true);
});

it('fills the same full-point path when a gradient is requested', () => {
  const points = [
    { date: new Date(0), value: 0 },
    { date: new Date(1), value: 100 },
    { date: new Date(10), value: 0 },
  ];
  const config = {
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 5,
    verticalPadding: 5,
    canvasHeight: 210,
    canvasWidth: 110,
    checkExactPoints: false,
  };

  const linePath = createGraphPath(config);
  const { path, gradientPath } = createGraphPathWithGradient(config);

  expect(path).toEqual(linePath);
  expect(gradientPath).toEqual([
    ...linePath,
    [PathVerb.Line, 105, 215],
    [PathVerb.Line, 5, 215],
  ]);
});

it('uses every same-date point only when sampling is explicitly disabled', () => {
  const points = Array.from({ length: 20 }, (_, index) => ({
    date: new Date(0),
    value: index % 3,
  }));

  const path = createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
    checkExactPoints: false,
  });

  const cubics = getCubics(path);
  expect(getMoves(path)).toEqual([[50, 100]]);
  expect(cubics).toHaveLength(points.length - 1);
  expect(
    cubics.every(
      (call) =>
        call[0] === 50 &&
        call[2] === 50 &&
        call[4] === 50 &&
        call.every(Number.isFinite)
    )
  ).toBe(true);
});

it('returns empty paths when no point is in range', () => {
  const config = {
    pointsInRange: [],
    range: getGraphPathRange([]),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
  };

  expect(createGraphPath(config)).toEqual([]);
  expect(createGraphPathWithGradient(config)).toEqual({
    path: [],
    gradientPath: [],
  });
});

it('centers a constant series vertically', () => {
  const points = [
    { date: new Date(0), value: 5 },
    { date: new Date(10), value: 5 },
  ];

  const path = createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
  });

  expect(getMoves(path)).toEqual([[0, 50]]);
  expect(path.at(-1)).toEqual([PathVerb.Cubic, 100, 50, 100, 50, 100, 50]);
  expect(path.flat().every(Number.isFinite)).toBe(true);
});

it('keeps a constant series at its value inside a nonzero explicit y range', () => {
  const points = [
    { date: new Date(0), value: 5 },
    { date: new Date(10), value: 5 },
  ];

  const path = createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points, { y: { min: 0, max: 100 } }),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
  });

  expect(getMoves(path)).toEqual([[0, 95]]);
  expect(path.at(-1)).toEqual([PathVerb.Cubic, 100, 95, 100, 95, 100, 95]);
});

it.each([true, false])(
  'draws a single point as a visible dot at its position (checkExactPoints: %s)',
  (checkExactPoints) => {
    const points = [{ date: new Date('2024-01-01'), value: 7 }];
    const range = getGraphPathRange(points);

    const { path, gradientPath } = createGraphPathWithGradient({
      pointsInRange: getPointsInRange(points, range),
      range,
      horizontalPadding: 3,
      verticalPadding: 3,
      canvasHeight: 106,
      canvasWidth: 106,
      checkExactPoints,
    });

    expect(path).toEqual([
      [PathVerb.Move, 53, 53],
      [PathVerb.Cubic, 53, 53, 53, 53, 53, 53],
    ]);
    expect(gradientPath.flat().every(Number.isFinite)).toBe(true);
  }
);

it('closes the gradient at the first plotted x', () => {
  const points = [
    { date: new Date(50), value: 10 },
    { date: new Date(100), value: 20 },
  ];
  const range = getGraphPathRange(points, {
    x: { min: new Date(0), max: new Date(100) },
  });

  const { path, gradientPath } = createGraphPathWithGradient({
    pointsInRange: getPointsInRange(points, range),
    range,
    horizontalPadding: 5,
    verticalPadding: 5,
    canvasHeight: 210,
    canvasWidth: 210,
  });

  expect(getMoves(path)).toEqual([[105, 205]]);
  expect(gradientPath.slice(path.length)).toEqual([
    [PathVerb.Line, 205, 215],
    [PathVerb.Line, 105, 215],
  ]);
});
