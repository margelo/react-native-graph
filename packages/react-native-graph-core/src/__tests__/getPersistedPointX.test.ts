import { getPersistedPointX } from '../utils/getPersistedPointX';

const pointsInRange = [0, 50, 100].map((timestamp) => ({
  date: new Date(timestamp),
  value: timestamp,
}));
const xRange = { min: new Date(0), max: new Date(100) };

it('reprojects a point that is still in the graph by its date', () => {
  const x = getPersistedPointX({
    point: { date: new Date(50), value: 1 },
    pointsInRange,
    drawingWidth: 200,
    horizontalPadding: 10,
    xRange,
  });

  expect(x).toBe(110);
});

it('returns undefined once the point is no longer in the graph', () => {
  const x = getPersistedPointX({
    point: { date: new Date(75), value: 75 },
    pointsInRange,
    drawingWidth: 200,
    horizontalPadding: 10,
    xRange,
  });

  expect(x).toBeUndefined();
});
