import { getMultiGraphPathRange } from '../CreateGraphPath';
import type { GraphPoint } from '../CreateGraphPath';
import { createMultiGraphPaths } from '../MultiGraphPaths';
import { PathVerb } from '../PathCommand';

const day = (index: number) => new Date(Date.UTC(2026, 0, 1 + index));

const prices: GraphPoint[] = [
  { date: day(0), value: 10 },
  { date: day(2), value: 20 },
];
const volumes: GraphPoint[] = [
  { date: day(1), value: 100 },
  { date: day(4), value: 200 },
];

describe('getMultiGraphPathRange', () => {
  it('covers the dates and values of every series', () => {
    expect(getMultiGraphPathRange([prices, volumes])).toEqual({
      x: { min: day(0), max: day(4) },
      y: { min: 10, max: 200 },
    });
  });

  it('ignores empty series', () => {
    expect(getMultiGraphPathRange([[], prices, []])).toEqual({
      x: { min: day(0), max: day(2) },
      y: { min: 10, max: 20 },
    });
  });

  it('lets an explicit range override the computed bounds', () => {
    expect(
      getMultiGraphPathRange([prices, volumes], {
        x: { min: day(-1), max: day(5) },
        y: { min: 0, max: 500 },
      })
    ).toEqual({
      x: { min: day(-1), max: day(5) },
      y: { min: 0, max: 500 },
    });
  });

  it('keeps computed bounds for the axis the range leaves out', () => {
    expect(
      getMultiGraphPathRange([prices, volumes], { y: { min: 0, max: 500 } })
    ).toEqual({
      x: { min: day(0), max: day(4) },
      y: { min: 0, max: 500 },
    });
  });

  it('falls back to the explicit range when every series is empty', () => {
    const range = {
      x: { min: day(0), max: day(1) },
      y: { min: 0, max: 1 },
    };

    expect(getMultiGraphPathRange([[], []], range)).toEqual(range);
    // Without points or range, both fall back to the current time.
    jest.useFakeTimers({ now: 0 });
    expect(getMultiGraphPathRange([])).toEqual(
      getMultiGraphPathRange([[]], undefined)
    );
    jest.useRealTimers();
  });
});

describe('createMultiGraphPaths', () => {
  const canvas = {
    canvasWidth: 400,
    canvasHeight: 190,
    checkExactPoints: false,
  };

  it('places every series on one scale', () => {
    const [pricesPath, volumesPath] = createMultiGraphPaths({
      ...canvas,
      series: [
        { points: prices, color: 'red', lineThickness: 0 },
        { points: volumes, color: 'blue', lineThickness: 0 },
      ],
      lineThickness: 3,
    });

    // day(0) is x=0 and value 10 is the bottom edge; day(1) is a quarter in.
    expect(pricesPath?.path[0]).toEqual([PathVerb.Move, 0, 190]);
    expect(volumesPath?.path[0]).toEqual([PathVerb.Move, 100, 100]);
    // Both series end at their own date and value on the shared scale.
    expect(pricesPath?.path.at(-1)).toEqual([
      PathVerb.Cubic,
      200,
      180,
      200,
      180,
      200,
      180,
    ]);
    expect(volumesPath?.path.at(-1)).toEqual([
      PathVerb.Cubic,
      400,
      0,
      400,
      0,
      400,
      0,
    ]);
  });

  it('gives each line its own thickness or the graph default', () => {
    const paths = createMultiGraphPaths({
      ...canvas,
      series: [
        { points: prices, color: 'red' },
        { points: volumes, color: 'blue', lineThickness: 5 },
      ],
      lineThickness: 3,
    });

    expect(paths.map(({ lineThickness }) => lineThickness)).toEqual([3, 5]);
    // The thickest line pads the shared canvas.
    expect(paths[0]?.path[0]).toEqual([PathVerb.Move, 5, 185]);
  });

  it.each([
    ['empty', []],
    ['outside the time range', [{ date: day(9), value: 5 }]],
  ])(
    'ignores a thick line that is %s when computing padding',
    (_, points: GraphPoint[]) => {
      const paths = createMultiGraphPaths({
        ...canvas,
        series: [
          { points, lineThickness: 100, color: 'blue' },
          { points: prices, color: 'red' },
        ],
        range: { x: { min: day(0), max: day(2) } },
        lineThickness: 3,
      });

      expect(paths.map(({ series }) => series.color)).toEqual(['red']);
      // The visible line's own thickness pads the canvas.
      expect(paths[0]?.path[0]?.slice(0, 2)).toEqual([PathVerb.Move, 3]);
    }
  );

  it('draws nothing before layout', () => {
    expect(
      createMultiGraphPaths({
        ...canvas,
        canvasWidth: 0,
        canvasHeight: 0,
        series: [{ points: prices, color: 'red' }],
        lineThickness: 3,
      })
    ).toEqual([]);
  });
});
