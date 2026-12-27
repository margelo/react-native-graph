import {
  createGraphPath,
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
} from '../CreateGraphPath';
import { PathVerb } from '../PathCommand';
import type { PathCommand } from '../PathCommand';
import { getClosestPointIndex } from '../utils/getClosestPointIndex';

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
  expect(getCubics(path).at(-1)).toEqual([100, 50, 100, 50, 100, 50]);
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
  expect(getCubics(path).at(-1)).toEqual([100, 95, 100, 95, 100, 95]);
});

it.each([true, false])(
  'draws a single point as a visible dot at its position (checkExactPoints: %s)',
  (checkExactPoints) => {
    const points = [{ date: new Date('2024-01-01'), value: 7 }];
    const range = getGraphPathRange(points);

    const path = createGraphPath({
      pointsInRange: getPointsInRange(points, range),
      range,
      horizontalPadding: 3,
      verticalPadding: 3,
      canvasHeight: 106,
      canvasWidth: 106,
      checkExactPoints,
    });

    expect(range.x.min).toEqual(range.x.max);
    expect(getMoves(path)).toEqual([[53, 53]]);
    expect(getCubics(path)).toEqual([[53, 53, 53, 53, 53, 53]]);
  }
);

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

it.each([
  [0, 90, 30],
  [5, 95, 35],
])(
  'closes the gradient at the first plotted x with horizontal padding %i',
  (horizontalPadding, endX, startX) => {
    const { gradientPath } = createGraphPathWithGradient({
      pointsInRange: [
        { date: new Date(3), value: 9 },
        { date: new Date(9), value: 5 },
      ],
      range: {
        x: { min: new Date(0), max: new Date(10) },
        y: { min: 0, max: 10 },
      },
      horizontalPadding,
      verticalPadding: 0,
      canvasHeight: 100,
      canvasWidth: 100 + 2 * horizontalPadding,
    });

    expect(getArguments(gradientPath, PathVerb.Line)).toEqual([
      [endX, 100],
      [startX, 100],
    ]);
  }
);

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

// Second dataset from issue #42: daily closes with weekend and holiday gaps.
const issue42Points = (
  [
    ['2022-08-08', 164.87],
    ['2022-08-09', 164.92],
    ['2022-08-10', 169.24],
    ['2022-08-11', 168.49],
    ['2022-08-12', 172.1],
    ['2022-08-15', 173.19],
    ['2022-08-16', 173.03],
    ['2022-08-17', 174.55],
    ['2022-08-18', 174.15],
    ['2022-08-19', 171.52],
    ['2022-08-22', 167.57],
    ['2022-08-23', 167.23],
    ['2022-08-24', 167.53],
    ['2022-08-25', 170.03],
    ['2022-08-26', 163.62],
    ['2022-08-29', 161.38],
    ['2022-08-30', 158.91],
    ['2022-08-31', 157.22],
    ['2022-09-01', 157.96],
    ['2022-09-02', 155.81],
    ['2022-09-06', 154.53],
    ['2022-09-07', 155.96],
    ['2022-09-08', 154.46],
  ] as const
).map(([day, value]) => ({ date: new Date(`${day}T04:00:00.000Z`), value }));

// Static graphs pad by lineThickness and animated graphs by 0, both 3 tall.
const STATIC_PADDING = 3;
const ANIMATED_PADDING = 0;

function getDrawnYValues(
  config: Parameters<typeof createGraphPath>[0]
): number[] {
  const path = createGraphPath(config);
  return [
    getMoves(path)[0]![1]!,
    ...getCubics(path).flatMap((cubic) => [cubic[1]!, cubic[3]!, cubic[5]!]),
  ];
}

it.each([STATIC_PADDING, ANIMATED_PADDING])(
  'keeps an irregularly spaced peak with horizontal padding %i',
  (horizontalPadding) => {
    const points = [
      { date: new Date(0), value: 0 },
      { date: new Date(1), value: 100 },
      { date: new Date(10), value: 0 },
    ];

    const cubics = getCubics(
      createGraphPath({
        pointsInRange: points,
        range: getGraphPathRange(points),
        horizontalPadding,
        verticalPadding: 0,
        canvasHeight: 100,
        canvasWidth: 100,
      })
    );

    const peakX = Math.floor((100 - 2 * horizontalPadding) / 10);
    expect(cubics).toHaveLength(3);
    expect(cubics[1]).toEqual([
      horizontalPadding + peakX / 3,
      200 / 3,
      horizontalPadding + (2 * peakX) / 3,
      100 / 3,
      expect.any(Number),
      200 / 6,
    ]);
  }
);

it.each([260, 375])(
  'draws the same issue #42 points for static and animated padding at width %i',
  (canvasWidth) => {
    const config = {
      pointsInRange: issue42Points,
      range: getGraphPathRange(issue42Points),
      verticalPadding: 3,
      canvasHeight: 200,
      canvasWidth,
    };

    const animatedYValues = getDrawnYValues({
      ...config,
      horizontalPadding: ANIMATED_PADDING,
    });
    // One y for the move, then three per cubic.
    expect(animatedYValues).toHaveLength(1 + 3 * issue42Points.length);
    expect(
      getDrawnYValues({ ...config, horizontalPadding: STATIC_PADDING })
    ).toEqual(animatedYValues);
  }
);

it('samples dense irregular data to the same bounded subset for any padding', () => {
  const canvasWidth = 100;
  const points = Array.from({ length: 10_000 }, (_, index) => ({
    date: new Date(index ** 1.5),
    value: index % 7,
  }));
  const config = {
    pointsInRange: points,
    range: getGraphPathRange(points),
    verticalPadding: 3,
    canvasHeight: 200,
    canvasWidth,
  };

  const animatedYValues = getDrawnYValues({
    ...config,
    horizontalPadding: ANIMATED_PADDING,
  });
  // One point every two pixels, plus the boundary points and closing curve.
  expect((animatedYValues.length - 1) / 3).toBeLessThanOrEqual(
    canvasWidth / 2 + 2
  );
  expect(
    getDrawnYValues({ ...config, horizontalPadding: STATIC_PADDING })
  ).toEqual(animatedYValues);
});

it.each([
  [0, 0],
  [50, 0],
  [55, 0],
  [65, 1],
  [90, 2],
  [100, 2],
])(
  'selects by date at x %s when the x-range starts before the first point',
  (x, index) => {
    const xRange = { min: new Date(0), max: new Date(10) };
    const points = [5, 6, 10].map((timestamp) => ({
      date: new Date(timestamp),
      value: timestamp,
    }));

    expect(getClosestPointIndex(points, x, 100, xRange, true)).toBe(index);
  }
);

it('selects points at the same floored x coordinates used to draw them', () => {
  const xRange = { min: new Date(0), max: new Date(10000) };
  const points = [0, 999, 1002].map((time, index) => ({
    date: new Date(time),
    value: index === 2 ? 100 : 0,
  }));
  const select = (x: number) =>
    getClosestPointIndex(points, x, 100, xRange, true);
  expect(select(9)).toBe(1);
  expect(select(10)).toBe(2);
  expect(getClosestPointIndex(points, 10, 100, xRange, false)).toBe(2);
});

it('scrubs across the indices up to a shared date at the center', () => {
  const date = new Date(123);
  const xRange = { min: date, max: date };
  const points = [2, 9, 5].map((value) => ({ date, value }));
  const select = (x: number) =>
    getClosestPointIndex(points, x, 100, xRange, true);
  expect([-5, 0, 25, 50, 100].map(select)).toEqual([0, 0, 1, 2, 2]);
  expect(getClosestPointIndex(points, 50, 100, xRange, false)).toBe(0);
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

const getLines = (commands: PathCommand[]) =>
  getArguments(commands, PathVerb.Line);

it('connects every point in order with straight segments when curve is linear', () => {
  const points = [
    { date: new Date(0), value: 10 },
    { date: new Date(1_000), value: 20 },
    { date: new Date(10_000), value: 15 },
  ];

  const path = createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
    curve: 'linear',
  });

  expect(getMoves(path)).toEqual([[0, 100]]);
  expect(getLines(path)).toEqual([
    [10, 0],
    [100, 50],
  ]);
  expect(getCubics(path)).toEqual([]);
});

it('keeps a dense spike and same-date points when curve is linear', () => {
  const spike = Array.from({ length: 11 }, (_, index) => ({
    date: new Date(index),
    value: index === 1 ? 100 : 0,
  }));
  const config = {
    pointsInRange: spike,
    range: getGraphPathRange(spike),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 4,
    curve: 'linear' as const,
  };

  const spikeLines = getLines(createGraphPath(config));
  expect(spikeLines).toHaveLength(spike.length - 1);
  expect(spikeLines.some((line) => line[1] === 0)).toBe(true);

  const date = new Date(0);
  const sameDate = [1, 3, 2].map((value) => ({ date, value }));
  const sameDatePath = createGraphPath({
    ...config,
    pointsInRange: sameDate,
    range: getGraphPathRange(sameDate),
  });
  expect(getMoves(sameDatePath)).toEqual([[2, 100]]);
  expect(getLines(sameDatePath)).toEqual([
    [2, 0],
    [2, 50],
  ]);
});

it('fills below the linear path when a gradient is requested', () => {
  const points = [
    { date: new Date(0), value: 0 },
    { date: new Date(10), value: 100 },
  ];

  const { path, gradientPath } = createGraphPathWithGradient({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 5,
    verticalPadding: 5,
    canvasHeight: 210,
    canvasWidth: 110,
    curve: 'linear',
  });

  expect(getLines(path)).toEqual([[105, 5]]);
  expect(gradientPath).toEqual([
    ...path,
    [PathVerb.Line, 105, 215],
    [PathVerb.Line, 5, 215],
  ]);
});
