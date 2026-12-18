jest.mock('@shopify/react-native-skia', () => ({}));

import { getClosestPointIndex } from '../utils/getClosestPointIndex';

const range = { min: new Date(0), max: new Date(10) };
const points = [0, 9, 10].map((timestamp) => ({
  date: new Date(timestamp),
  value: timestamp,
}));

it.each([
  [-1, 0],
  [0, 0],
  [4.5, 0],
  [8, 1],
  [9, 1],
  [9.75, 2],
  [10, 2],
  [11, 2],
])('selects the nearest date for timestamp %s', (timestamp, index) => {
  expect(getClosestPointIndex(points, timestamp, 10, range, true)).toBe(index);
});

it('handles empty, single-point and equal-date data', () => {
  expect(getClosestPointIndex([], 0, 10, range, true)).toBeUndefined();
  expect(getClosestPointIndex([points[1]!], 0, 10, range, true)).toBe(0);
  expect(
    getClosestPointIndex([points[1]!, points[1]!], 9, 10, range, false)
  ).toBe(0);
});
