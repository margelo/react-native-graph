// Mirrors react-native-skia v3, where SkPath is immutable: the graph must build
// paths from commands instead of calling moveTo, cubicTo or lineTo.
const mockMakeFromCmds = jest.fn();

jest.mock('@shopify/react-native-skia', () => ({
  Skia: {
    Path: {
      Make: () => {
        throw new Error('Skia.Path.Make() should not be used with v3');
      },
      MakeFromCmds: (commands: number[][]) => mockMakeFromCmds(commands),
    },
  },
}));

import { PathVerb } from '../core/PathCommand';
import { toSkPath } from '../utils/toSkPath';

beforeEach(() => mockMakeFromCmds.mockReset());

it('creates the SkPath from the graph commands', () => {
  const path = {};
  mockMakeFromCmds.mockReturnValue(path);
  const commands = [
    [PathVerb.Move, 0, 100],
    [PathVerb.Cubic, 1, 2, 3, 4, 5, 6],
  ];

  expect(toSkPath(commands)).toBe(path);
  expect(mockMakeFromCmds).toHaveBeenCalledWith(commands);
});

it('throws when Skia rejects the commands', () => {
  mockMakeFromCmds.mockReturnValue(null);

  expect(() => toSkPath([[PathVerb.Move, 0, 0]])).toThrow(
    'Skia rejected the graph path commands'
  );
});
