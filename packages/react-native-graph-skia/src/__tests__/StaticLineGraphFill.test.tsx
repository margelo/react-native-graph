import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import { View } from 'react-native';
import type { Color } from '@shopify/react-native-skia';
import type { GraphPoint } from '../LineGraphProps';

jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  LinearGradient: 'LinearGradient',
  Path: 'Path',
  vec: (x: number, y: number) => ({ x, y }),
}));
jest.mock('../utils/toSkPath', () => ({
  toSkPath: (path: unknown) => path,
}));
jest.mock('../core/CreateGraphPath', () => ({
  ...jest.requireActual('../core/CreateGraphPath'),
  createGraphPath: () => 'linePath',
  createGraphPathWithGradient: () => ({
    path: 'linePath',
    gradientPath: 'fillPath',
  }),
}));

import { LinearGradient, Path } from '@shopify/react-native-skia';
import { StaticLineGraph } from '../StaticLineGraph';

const points: GraphPoint[] = [
  { value: 1, date: new Date('2026-01-01T00:00:00.000Z') },
  { value: 2, date: new Date('2026-01-02T00:00:00.000Z') },
];

function renderPaths(
  gradientFillColors: Color[] | undefined,
  graphPoints = points
) {
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <StaticLineGraph
        points={graphPoints}
        color="#4484B2"
        gradientFillColors={gradientFillColors}
      />
    );
  });
  act(() => {
    renderer.root.findByType(View).props.onLayout({
      nativeEvent: { layout: { width: 300, height: 200 } },
    });
  });
  const paths = renderer.root.findAllByType(Path).map((path) => ({
    path: path.props.path as unknown,
    colors: path.findAllByType(LinearGradient)[0]?.props.colors as unknown,
  }));
  act(() => renderer.unmount());
  return paths;
}

describe('StaticLineGraph gradientFillColors', () => {
  it('draws a gradient fill below the line', () => {
    const colors = ['#ff000088', '#ff000000'];
    const paths = renderPaths(colors);

    expect(paths.map(({ path }) => path)).toEqual(['fillPath', 'linePath']);
    expect(paths[0]?.colors).toBe(colors);
  });

  it('draws a solid fill with one color', () => {
    const paths = renderPaths(['#ff0000']);

    expect(paths.map(({ path }) => path)).toEqual(['fillPath', 'linePath']);
    expect(paths[0]?.colors).toEqual(['#ff0000', '#ff0000']);
  });

  it.each([
    ['without colors', undefined, points],
    ['with no colors', [], points],
    ['without points', ['#ff0000'], []],
  ])('draws no fill %s', (_, colors, graphPoints) => {
    const paths = renderPaths(colors, graphPoints);

    expect(paths.map(({ path }) => path)).toEqual(['linePath']);
  });
});
