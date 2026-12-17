const mockPath = {
  copy: jest.fn(),
  cubicTo: jest.fn(),
  lineTo: jest.fn(),
  moveTo: jest.fn(),
};

jest.mock('@shopify/react-native-skia', () => ({
  Skia: {
    Path: {
      Make: () => mockPath,
    },
  },
}));

import {
  createGraphPath,
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
} from '../CreateGraphPath';
import { getClosestPointIndex } from '../utils/getClosestPointIndex';

beforeEach(() => jest.clearAllMocks());

it('creates a finite path when every graph point maps to the same pixel', () => {
  const points = [
    { date: new Date(2024, 1, 1), value: 10 },
    { date: new Date(2024, 2, 1), value: 100 },
  ];

  expect(() =>
    createGraphPath({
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
    })
  ).not.toThrow();

  expect(mockPath.moveTo).toHaveBeenCalledTimes(1);
  expect(mockPath.moveTo.mock.calls[0]?.every(Number.isFinite)).toBe(true);
});

it('creates a visible path when graph points share the same date', () => {
  const date = new Date('2023-01-01');
  const points = [
    { date, value: 1 },
    { date, value: 2 },
  ];
  const range = getGraphPathRange(points);
  const pointsInRange = getPointsInRange(points, range);

  createGraphPath({
    pointsInRange,
    range,
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 200,
    canvasWidth: 300,
  });

  expect(pointsInRange).toEqual(points);
  expect(mockPath.moveTo).toHaveBeenCalledTimes(1);
  expect(mockPath.cubicTo).toHaveBeenCalled();
  expect(
    [...mockPath.moveTo.mock.calls, ...mockPath.cubicTo.mock.calls]
      .flat()
      .every(Number.isFinite)
  ).toBe(true);
});

it('keeps a large same-date path bounded without losing its value range', () => {
  const date = new Date('2023-01-01');
  const points = Array.from({ length: 10_000 }, (_, index) => ({
    date,
    value: index === 2_500 ? 0 : index === 7_500 ? 100 : 50,
  }));
  const range = getGraphPathRange(points);

  createGraphPath({
    pointsInRange: getPointsInRange(points, range),
    range,
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 200,
    canvasWidth: 300,
  });

  expect(mockPath.moveTo).toHaveBeenCalledWith(150, 100);
  expect(mockPath.cubicTo).toHaveBeenCalledTimes(3);
  expect(mockPath.cubicTo).toHaveBeenNthCalledWith(
    1,
    150,
    200,
    150,
    200,
    150,
    200
  );
  expect(mockPath.cubicTo).toHaveBeenNthCalledWith(2, 150, 0, 150, 0, 150, 0);
  expect(mockPath.cubicTo).toHaveBeenNthCalledWith(
    3,
    150,
    100,
    150,
    100,
    150,
    100
  );
});

it('copies the line path for the gradient when Skia.PathBuilder is missing', () => {
  const gradientCopy = { lineTo: jest.fn() };
  mockPath.copy.mockReturnValueOnce(gradientCopy);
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

  expect(path).toBe(mockPath);
  expect(mockPath.lineTo).not.toHaveBeenCalled();
  expect(gradientPath).toBe(gradientCopy);
  expect(gradientCopy.lineTo).toHaveBeenNthCalledWith(1, 300, 200);
  expect(gradientCopy.lineTo).toHaveBeenNthCalledWith(2, 0, 200);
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

  createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 5,
    verticalPadding: 5,
    canvasHeight: 210,
    canvasWidth: 110,
    checkExactPoints: false,
  });

  expect(mockPath.moveTo).toHaveBeenCalledWith(5, 205);
  expect(mockPath.cubicTo).toHaveBeenCalledTimes(3);
  expect(mockPath.cubicTo).toHaveBeenNthCalledWith(
    2,
    35,
    415 / 3,
    65,
    215 / 3,
    490 / 6,
    430 / 6
  );
  expect(mockPath.cubicTo).toHaveBeenLastCalledWith(
    105,
    205,
    105,
    205,
    105,
    205
  );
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

  createGraphPath(config);
  const defaultCalls = [...mockPath.cubicTo.mock.calls];
  expect(defaultCalls).toHaveLength(3);
  expect(
    defaultCalls.every(
      (call) => call[1] === 100 && call[3] === 100 && call[5] === 100
    )
  ).toBe(true);

  jest.clearAllMocks();
  createGraphPath({ ...config, checkExactPoints: true });
  expect(mockPath.cubicTo.mock.calls).toEqual(defaultCalls);

  jest.clearAllMocks();
  createGraphPath({ ...config, checkExactPoints: false });
  expect(mockPath.cubicTo).toHaveBeenCalledTimes(points.length);
  expect(
    mockPath.cubicTo.mock.calls.some(
      (call) => call[1] < 100 || call[3] < 100 || call[5] < 100
    )
  ).toBe(true);
});

it('fills the same full-point path when a gradient is requested', () => {
  const points = [
    { date: new Date(0), value: 0 },
    { date: new Date(1), value: 100 },
    { date: new Date(10), value: 0 },
  ];
  const gradientPath = { lineTo: jest.fn() };
  mockPath.copy.mockReturnValue(gradientPath);
  const config = {
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 5,
    verticalPadding: 5,
    canvasHeight: 210,
    canvasWidth: 110,
    checkExactPoints: false,
  };

  createGraphPath(config);
  const lineCalls = [...mockPath.cubicTo.mock.calls];
  jest.clearAllMocks();

  const result = createGraphPathWithGradient(config);
  expect(result).toEqual({ path: mockPath, gradientPath });
  expect(mockPath.cubicTo.mock.calls).toEqual(lineCalls);
  expect(mockPath.copy).toHaveBeenCalledTimes(1);
  expect(gradientPath.lineTo).toHaveBeenNthCalledWith(1, 105, 215);
  expect(gradientPath.lineTo).toHaveBeenNthCalledWith(2, 5, 215);
});

it('uses every same-date point only when sampling is explicitly disabled', () => {
  const points = Array.from({ length: 20 }, (_, index) => ({
    date: new Date(0),
    value: index % 3,
  }));

  createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
    checkExactPoints: false,
  });

  expect(mockPath.moveTo).toHaveBeenCalledWith(50, 100);
  expect(mockPath.cubicTo).toHaveBeenCalledTimes(points.length - 1);
  expect(
    mockPath.cubicTo.mock.calls.every(
      (call) =>
        call[0] === 50 &&
        call[2] === 50 &&
        call[4] === 50 &&
        call.every(Number.isFinite)
    )
  ).toBe(true);
});

it('closes the gradient at the first plotted x when Skia.PathBuilder is missing', () => {
  const gradientCopy = { lineTo: jest.fn() };
  mockPath.copy.mockReturnValueOnce(gradientCopy);

  createGraphPathWithGradient({
    pointsInRange: [
      { date: new Date(3), value: 9 },
      { date: new Date(9), value: 5 },
    ],
    range: {
      x: { min: new Date(0), max: new Date(10) },
      y: { min: 0, max: 10 },
    },
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
  });

  expect(gradientCopy.lineTo).toHaveBeenNthCalledWith(1, 90, 100);
  expect(gradientCopy.lineTo).toHaveBeenNthCalledWith(2, 30, 100);
});

it('returns empty line and gradient paths when Skia.PathBuilder is missing', () => {
  const result = createGraphPathWithGradient({
    pointsInRange: [],
    range: {
      x: { min: new Date(0), max: new Date(10) },
      y: { min: 0, max: 10 },
    },
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
  });

  expect(result).toEqual({ path: mockPath, gradientPath: mockPath });
  expect(mockPath.moveTo).not.toHaveBeenCalled();
  expect(mockPath.lineTo).not.toHaveBeenCalled();
});

it('centers a constant series vertically', () => {
  const points = [
    { date: new Date(0), value: 5 },
    { date: new Date(10), value: 5 },
  ];

  createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
  });

  expect(mockPath.moveTo).toHaveBeenCalledWith(0, 50);
  expect(mockPath.cubicTo).toHaveBeenLastCalledWith(100, 50, 100, 50, 100, 50);
});

it('keeps a constant series at its value inside a nonzero explicit y range', () => {
  const points = [
    { date: new Date(0), value: 5 },
    { date: new Date(10), value: 5 },
  ];

  createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points, { y: { min: 0, max: 100 } }),
    horizontalPadding: 0,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 100,
  });

  expect(mockPath.moveTo).toHaveBeenCalledWith(0, 95);
  expect(mockPath.cubicTo).toHaveBeenLastCalledWith(100, 95, 100, 95, 100, 95);
});

it.each([true, false])(
  'draws a single point as a visible dot at its position (checkExactPoints: %s)',
  (checkExactPoints) => {
    const points = [{ date: new Date('2024-01-01'), value: 7 }];
    const range = getGraphPathRange(points);

    createGraphPath({
      pointsInRange: getPointsInRange(points, range),
      range,
      horizontalPadding: 3,
      verticalPadding: 3,
      canvasHeight: 106,
      canvasWidth: 106,
      checkExactPoints,
    });

    expect(range.x.min).toEqual(range.x.max);
    expect(mockPath.moveTo).toHaveBeenCalledWith(53, 53);
    expect(mockPath.cubicTo).toHaveBeenCalledTimes(1);
    expect(mockPath.cubicTo).toHaveBeenCalledWith(53, 53, 53, 53, 53, 53);
  }
);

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
  jest.clearAllMocks();
  createGraphPath(config);
  return [
    mockPath.moveTo.mock.calls[0]![1],
    ...mockPath.cubicTo.mock.calls.flatMap((call) => [
      call[1],
      call[3],
      call[5],
    ]),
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

    createGraphPath({
      pointsInRange: points,
      range: getGraphPathRange(points),
      horizontalPadding,
      verticalPadding: 0,
      canvasHeight: 100,
      canvasWidth: 100,
    });

    const peakX = Math.floor((100 - 2 * horizontalPadding) / 10);
    expect(mockPath.cubicTo).toHaveBeenCalledTimes(3);
    expect(mockPath.cubicTo).toHaveBeenNthCalledWith(
      2,
      horizontalPadding + peakX / 3,
      200 / 3,
      horizontalPadding + (2 * peakX) / 3,
      100 / 3,
      expect.any(Number),
      200 / 6
    );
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
    expect(mockPath.cubicTo).toHaveBeenCalledTimes(issue42Points.length);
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
  expect(mockPath.cubicTo.mock.calls.length).toBeLessThanOrEqual(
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
