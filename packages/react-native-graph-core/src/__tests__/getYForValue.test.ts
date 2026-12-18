import {
  createGraphPath,
  getGraphPathRange,
  getYForValue,
} from '../CreateGraphPath';

const POINTS = [
  { date: new Date(2024, 0, 1), value: 10 },
  { date: new Date(2024, 0, 2), value: 37 },
  { date: new Date(2024, 0, 3), value: 50 },
];

it('places the highest value at the top padding and the lowest at the bottom padding', () => {
  const config = { points: POINTS, canvasHeight: 200, verticalPadding: 3 };

  expect(getYForValue({ ...config, value: 50 })).toBe(3);
  expect(getYForValue({ ...config, value: 10 })).toBe(197);
});

it('matches the y of the data points the graph draws, including rounding', () => {
  const canvasHeight = 101;
  const verticalPadding = 3;

  const path = createGraphPath({
    pointsInRange: POINTS,
    range: getGraphPathRange(POINTS),
    horizontalPadding: 0,
    verticalPadding,
    canvasHeight,
    canvasWidth: 300,
    checkExactPoints: false,
  });

  const firstY = path[0]?.[2];
  const lastY = path.at(-1)?.[6];
  const yForIndex = (index: number) =>
    getYForValue({
      value: POINTS[index]!.value,
      points: POINTS,
      canvasHeight,
      verticalPadding,
    });

  expect(firstY).toBe(yForIndex(0));
  expect(lastY).toBe(yForIndex(2));
  expect(Number.isInteger(yForIndex(1))).toBe(true);
});

it('rounds the canvas height like the measured graph', () => {
  const config = { points: POINTS, verticalPadding: 3, value: 10 };

  expect(getYForValue({ ...config, canvasHeight: 200.5 })).toBe(
    getYForValue({ ...config, canvasHeight: 201 })
  );
});

it('centers a value on a zero-height range', () => {
  const points = [{ date: new Date(2024, 0, 1), value: 10 }];

  expect(
    getYForValue({ value: 10, points, canvasHeight: 100, verticalPadding: 0 })
  ).toBe(50);
});

it('infers the y range from points when the range only sets the x-axis', () => {
  const range = {
    x: { min: new Date(2023, 0, 1), max: new Date(2025, 0, 1) },
  };

  expect(
    getYForValue({
      value: 50,
      points: POINTS,
      range,
      canvasHeight: 200,
      verticalPadding: 0,
    })
  ).toBe(0);
});

it('uses the y range from range, also for values outside of it', () => {
  const config = {
    points: POINTS,
    range: { y: { min: 0, max: 100 } },
    canvasHeight: 200,
    verticalPadding: 0,
  };

  expect(getYForValue({ ...config, value: 50 })).toBe(100);
  expect(getYForValue({ ...config, value: 150 })).toBe(-100);
  expect(getYForValue({ ...config, value: -50 })).toBe(300);
});
