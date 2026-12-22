import { createGridLinesPath, MAX_GRID_LINES } from '../GridLines';
import { PathVerb } from '../PathCommand';

const plot = {
  canvasWidth: 120,
  canvasHeight: 90,
  horizontalPadding: 10,
  verticalPadding: 5,
};

it('spaces lines evenly inside the padded plot area', () => {
  expect(
    createGridLinesPath({ ...plot, horizontalCount: 3, verticalCount: 1 })
  ).toEqual([
    [PathVerb.Move, 10, 25],
    [PathVerb.Line, 110, 25],
    [PathVerb.Move, 10, 45],
    [PathVerb.Line, 110, 45],
    [PathVerb.Move, 10, 65],
    [PathVerb.Line, 110, 65],
    [PathVerb.Move, 60, 5],
    [PathVerb.Line, 60, 85],
  ]);
});

it('draws nothing without lines or before layout', () => {
  expect(
    createGridLinesPath({ ...plot, horizontalCount: 0, verticalCount: 0 })
  ).toEqual([]);
  expect(
    createGridLinesPath({
      ...plot,
      canvasWidth: 0,
      canvasHeight: 0,
      horizontalCount: 2,
      verticalCount: 2,
    })
  ).toEqual([]);
});

it('ignores invalid counts and caps huge ones', () => {
  expect(
    createGridLinesPath({ ...plot, horizontalCount: NaN, verticalCount: -4 })
  ).toEqual([]);
  expect(
    createGridLinesPath({
      ...plot,
      horizontalCount: Infinity,
      verticalCount: 0,
    })
  ).toEqual([]);

  const path = createGridLinesPath({
    ...plot,
    horizontalCount: 1e9,
    verticalCount: 2.7,
  });

  const moves = path.filter(([verb]) => verb === PathVerb.Move);
  expect(moves).toHaveLength(MAX_GRID_LINES + 2);
});
