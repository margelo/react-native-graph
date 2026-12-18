import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import type { GraphPoint } from '../LineGraphProps';

const mockPan = {
  isEnabled: false,
  x: { value: 0 },
  isActive: { value: false },
};

jest.mock('../hooks/usePanGesture', () => ({
  usePanGesture: ({ enabled }: { enabled: boolean }) => {
    mockPan.isEnabled = enabled;
    return {
      gesture: {},
      x: mockPan.x,
      y: { value: 0 },
      isActive: mockPan.isActive,
    };
  },
}));

jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
}));

// Shared values are plain objects and reactions run after each render when their input changed.
jest.mock('react-native-reanimated', () => {
  const { useEffect, useRef } = jest.requireActual<typeof React>('react');
  const unset = Symbol('unset');
  const passValue = (value: unknown) => value;
  return {
    __esModule: true,
    default: { View: jest.requireActual('react-native').View },
    useSharedValue: (initial: unknown) => useRef({ value: initial }).current,
    useDerivedValue: (compute: () => unknown) => ({ value: compute() }),
    useAnimatedReaction: (
      prepare: () => unknown,
      react: (next: unknown, previous: unknown) => void
    ) => {
      const previous = useRef<unknown>(unset);
      useEffect(() => {
        const next = prepare();
        if (Object.is(next, previous.current)) return;
        react(next, previous.current === unset ? null : previous.current);
        previous.current = next;
      });
    },
    runOnJS: passValue,
    cancelAnimation: () => {},
    withSpring: passValue,
    withTiming: passValue,
    withRepeat: passValue,
    withDelay: (_delay: number, value: unknown) => value,
    withSequence: (...values: unknown[]) => values[values.length - 1],
  };
});

jest.mock('@shopify/react-native-skia', () => {
  const makePath = (hasPoints: boolean) => ({
    toCmds: () => (hasPoints ? [[0, 0, 0]] : []),
    isInterpolatable: () => true,
    interpolate(): unknown {
      return this;
    },
  });
  return {
    Skia: {
      Path: {
        MakeFromCmds: (commands: unknown[]) => makePath(commands.length > 0),
      },
    },
    PathVerb: { Move: 0, Line: 1, Quad: 2, Conic: 3, Cubic: 4, Close: 5 },
    vec: (x: number, y: number) => ({ x, y }),
    mix: (value: number, from: number, to: number) =>
      from + (to - from) * value,
    Canvas: 'Canvas',
    Group: 'Group',
    Path: 'Path',
    Circle: 'Circle',
    LinearGradient: 'LinearGradient',
    Shadow: 'Shadow',
  };
});

import { AnimatedLineGraph } from '../AnimatedLineGraph';
import { GridLines } from '../GridLines';
import { StaticLineGraph } from '../StaticLineGraph';

const POINTS: GraphPoint[] = [
  { date: new Date(2024, 0, 1), value: 10 },
  { date: new Date(2024, 0, 2), value: 30 },
];
const GRID_LINES = { horizontal: 3, vertical: 1 };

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

function render(graph: React.ReactElement): ReactTestRenderer {
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(graph);
  });
  layout(renderer, 200, 100);
  return renderer;
}

describe.each([
  [
    'AnimatedLineGraph',
    (points: GraphPoint[]) => (
      <AnimatedLineGraph
        points={points}
        color="#ff0000"
        enableIndicator
        gridLines={GRID_LINES}
      />
    ),
    // The indicator pads 10 points per side, and the line thickness pads vertically.
    { horizontalPadding: 10, verticalPadding: 3 },
  ],
  [
    'StaticLineGraph',
    (points: GraphPoint[]) => (
      <StaticLineGraph
        points={points}
        color="#ff0000"
        lineThickness={4}
        gridLines={GRID_LINES}
      />
    ),
    { horizontalPadding: 4, verticalPadding: 4 },
  ],
])('%s', (_name, graph, padding) => {
  it('draws the grid behind the line, inside the padding', () => {
    const renderer = render(graph(POINTS));

    const grid = renderer.root.findByType(GridLines);
    expect(grid.props).toMatchObject({
      ...GRID_LINES,
      ...padding,
      canvasWidth: 200,
      canvasHeight: 100,
    });
    const [gridPath, linePath] = renderer.root.findAllByType('Path' as never);
    expect(gridPath?.props).toMatchObject({
      style: 'stroke',
      strokeWidth: 1,
      color: 'rgba(128, 128, 128, 0.3)',
    });
    expect(linePath).toBeDefined();
  });

  it('keeps the grid without points', () => {
    const renderer = render(graph([]));

    expect(renderer.root.findAllByType(GridLines)).toHaveLength(1);
  });
});
