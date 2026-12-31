import { PathVerb } from '../PathCommand';
import { createTickMarksPath, getTickMarkXs } from '../TickMarks';

it('places tick marks on the padded time axis and skips dates outside the range', () => {
  const xRange = {
    min: new Date('2024-01-01T00:00:00.000Z'),
    max: new Date('2024-01-11T00:00:00.000Z'),
  };

  expect(
    getTickMarkXs({
      dates: [
        new Date('2023-12-31T00:00:00.000Z'),
        new Date('2024-01-01T00:00:00.000Z'),
        new Date('2024-01-04T00:00:00.000Z'),
        new Date('2024-01-11T00:00:00.000Z'),
        new Date('2024-01-12T00:00:00.000Z'),
      ],
      xRange,
      canvasWidth: 120,
      horizontalPadding: 10,
    })
  ).toEqual([10, 40, 110]);
});

it('centers a tick mark on a single-date range like the graph point', () => {
  const date = new Date('2024-01-01T00:00:00.000Z');

  expect(
    getTickMarkXs({
      dates: [date, new Date('2024-01-02T00:00:00.000Z')],
      xRange: { min: date, max: date },
      canvasWidth: 100,
      horizontalPadding: 0,
    })
  ).toEqual([50]);
});

it('places no tick marks when the padding leaves no drawing area', () => {
  const xRange = {
    min: new Date('2024-01-01T00:00:00.000Z'),
    max: new Date('2024-01-11T00:00:00.000Z'),
  };

  expect(
    getTickMarkXs({
      dates: [xRange.min, xRange.max],
      xRange,
      canvasWidth: 40,
      horizontalPadding: 30,
    })
  ).toEqual([]);
});

it('draws each tick up from the bottom edge', () => {
  expect(createTickMarksPath([10, 40], 100)).toEqual([
    [PathVerb.Move, 10, 94],
    [PathVerb.Line, 10, 100],
    [PathVerb.Move, 40, 94],
    [PathVerb.Line, 40, 100],
  ]);
  expect(createTickMarksPath([], 100)).toEqual([]);
  expect(createTickMarksPath([10], 100, 12)).toEqual([
    [PathVerb.Move, 10, 88],
    [PathVerb.Line, 10, 100],
  ]);
});
