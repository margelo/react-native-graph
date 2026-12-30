import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import type { GraphPoint } from '../LineGraphProps';

jest.mock('@shopify/react-native-skia', () => ({
  Skia: {
    Path: { MakeFromCmds: (commands: number[][]) => ({ commands }) },
  },
  vec: (x: number, y: number) => ({ x, y }),
  Canvas: 'Canvas',
  Path: 'Path',
  LinearGradient: 'LinearGradient',
}));

import { MultiLineGraph } from '../MultiLineGraph';

const POINTS: GraphPoint[] = [
  { date: new Date(2024, 0, 1), value: 10 },
  { date: new Date(2024, 0, 2), value: 30 },
  { date: new Date(2024, 0, 3), value: 20 },
];

function layout(renderer: ReactTestRenderer, width: number, height: number) {
  const [measuredView] = renderer.root.findAll(
    (node) => node.props.onLayout != null
  );
  act(() => {
    measuredView!.props.onLayout({
      nativeEvent: { layout: { width, height } },
    });
  });
}

describe('MultiLineGraph', () => {
  it.each([
    ['empty', []],
    ['outside the time range', [{ date: new Date(2025, 0, 1), value: 5 }]],
  ] as const)(
    'ignores a thick line that is %s when computing padding',
    (_, points) => {
      let renderer!: ReactTestRenderer;
      act(() => {
        renderer = create(
          <MultiLineGraph
            range={{
              x: { min: new Date(2024, 0, 1), max: new Date(2024, 0, 3) },
            }}
            series={[
              { points: [...points], lineThickness: 100, color: 'blue' },
              { points: POINTS, color: 'red' },
            ]}
          />
        );
      });
      layout(renderer, 400, 190);
      const paths = renderer.root.findAllByType('Path' as never);
      expect(paths.map((path) => path.props.color)).toEqual(['red']);
      expect(paths[0]?.props.strokeWidth).toBe(3);
    }
  );

  it('fades in only the lines that ask for it', () => {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(
        <MultiLineGraph
          lineThickness={2}
          fadeInLength={0.4}
          series={[
            { points: POINTS, color: '#ff0000', enableFadeInMask: true },
            { points: POINTS, color: '#0000ff', lineThickness: 4 },
          ]}
        />
      );
    });
    layout(renderer, 400, 190);

    const [faded, solid] = renderer.root.findAllByType('Path' as never);
    expect(faded?.props.color).toBeUndefined();
    expect(faded?.findByType('LinearGradient' as never).props.colors).toEqual([
      'rgba(255, 0, 0, 0)',
      'rgba(255, 0, 0, 1)',
    ]);
    expect(faded?.findByType('LinearGradient' as never).props.end).toEqual({
      x: 160,
      y: 0,
    });
    expect(faded?.props.strokeWidth).toBe(2);
    expect(solid?.props.color).toBe('#0000ff');
    expect(solid?.props.strokeWidth).toBe(4);
  });

  it('draws no canvas before layout', () => {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(
        <MultiLineGraph series={[{ points: POINTS, color: 'red' }]} />
      );
    });

    expect(renderer.root.findAllByType('Canvas' as never)).toHaveLength(0);
  });
});
