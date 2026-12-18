import { PathVerb } from '../core/PathCommand';
import type { PathCommand } from '../core/PathCommand';
import {
  createStraightLine,
  getNextMorph,
  getShownPath,
} from '../utils/morphPath';

const lineA: PathCommand[] = [
  [PathVerb.Move, 0, 0],
  [PathVerb.Line, 10, 10],
];
const lineB: PathCommand[] = [
  [PathVerb.Move, 0, 10],
  [PathVerb.Line, 10, 20],
];
const curve: PathCommand[] = [
  [PathVerb.Move, 0, 0],
  [PathVerb.Cubic, 1, 1, 2, 2, 3, 3],
];

describe('createStraightLine', () => {
  it('draws a flat line through the vertical middle', () => {
    expect(createStraightLine(5, 10)).toEqual([
      [PathVerb.Move, 0, 5],
      [PathVerb.Cubic, 0, 5, 0, 5, 0, 5],
      [PathVerb.Cubic, 2, 5, 2, 5, 2, 5],
    ]);
  });
});

describe('getShownPath', () => {
  it('blends between from and to', () => {
    expect(getShownPath({ from: lineA, to: lineB }, 0.5, [])).toEqual([
      [PathVerb.Move, 0, 5],
      [PathVerb.Line, 10, 15],
    ]);
  });

  it('shows the target once the morph finishes', () => {
    expect(getShownPath({ from: lineA, to: lineB }, 1, [])).toBe(lineB);
  });

  it('shows the target when the paths cannot blend', () => {
    expect(getShownPath({ from: curve, to: lineB }, 0.5, [])).toBe(lineB);
  });

  it('shows the fallback before any path is set', () => {
    expect(getShownPath({}, 0, lineA)).toEqual(lineA);
  });
});

describe('getNextMorph', () => {
  it('morphs from the previous target when the last morph finished', () => {
    expect(getNextMorph({ from: lineA, to: lineA }, lineB, 1, [])).toEqual({
      from: lineA,
      to: lineB,
    });
  });

  it('continues an interrupted morph from the shape shown now', () => {
    expect(getNextMorph({ from: lineA, to: lineB }, lineA, 0.5, [])).toEqual({
      from: [
        [PathVerb.Move, 0, 5],
        [PathVerb.Line, 10, 15],
      ],
      to: lineA,
    });
  });

  it('jumps when the new path cannot blend with the shown one', () => {
    expect(getNextMorph({ from: lineA, to: lineA }, curve, 1, [])).toEqual({
      from: curve,
      to: curve,
    });
  });

  it('starts from the fallback before the first path', () => {
    expect(getNextMorph({}, lineB, 0, lineA)).toEqual({
      from: lineA,
      to: lineB,
    });
  });
});
