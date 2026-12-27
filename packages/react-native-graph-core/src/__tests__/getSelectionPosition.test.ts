import { createGraphPath, getGraphPathRange } from '../CreateGraphPath';
import type { GraphCurve } from '../GraphProps';
import { getSelectionPosition } from '../utils/getSelectionPosition';

const points = [
  { date: new Date(0), value: 0 },
  { date: new Date(1), value: 100 },
  { date: new Date(2), value: 40 },
];

function getCommands(curve: GraphCurve) {
  return createGraphPath({
    pointsInRange: points,
    range: getGraphPathRange(points),
    horizontalPadding: 10,
    verticalPadding: 0,
    canvasHeight: 100,
    canvasWidth: 120,
    curve,
  });
}

it.each<GraphCurve>(['bezier', 'linear'])(
  'keeps the %s selection on the line beyond its ends',
  (curve) => {
    const commands = getCommands(curve);

    expect(getSelectionPosition(commands, 0)).toEqual({ x: 10, y: 100 });
    expect(getSelectionPosition(commands, 120)?.x).toBe(110);
    expect(getSelectionPosition(commands, 120)?.y).toBeCloseTo(60);
  }
);

it('follows a linear line between its points', () => {
  expect(getSelectionPosition(getCommands('linear'), 35)?.y).toBeCloseTo(50);
});

it('has no selection without a line', () => {
  expect(getSelectionPosition([], 50)).toBeUndefined();
});
