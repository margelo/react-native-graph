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
import { StaticLineGraph } from '../StaticLineGraph';
import { TickMarks } from '../TickMarks';

const POINTS: GraphPoint[] = [
  { date: new Date(2024, 0, 1), value: 10 },
  { date: new Date(2024, 0, 3), value: 30 },
];
const TICK_MARKS = [
  new Date(2023, 11, 31),
  new Date(2024, 0, 1),
  new Date(2024, 0, 2),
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

describe.each([
  [
    'AnimatedLineGraph',
    <AnimatedLineGraph
      points={POINTS}
      color="#ff0000"
      enableIndicator
      tickMarks={TICK_MARKS}
    />,
    // The indicator pads 10 points per side.
    10,
  ],
  [
    'StaticLineGraph',
    <StaticLineGraph
      points={POINTS}
      color="#ff0000"
      lineThickness={4}
      tickMarks={TICK_MARKS}
    />,
    4,
  ],
])('%s', (_name, graph, horizontalPadding) => {
  it('draws a tick at each date in range on the padded time axis', () => {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(graph);
    });
    layout(renderer, 220, 100);

    expect(renderer.root.findByType(TickMarks).props).toMatchObject({
      dates: TICK_MARKS,
      canvasWidth: 220,
      canvasHeight: 100,
      horizontalPadding,
      color: '#ff0000',
    });
    const ticks = renderer.root
      .findAllByType('Path' as never)
      .filter((path) => path.props.opacity === 0.5);
    expect(ticks).toHaveLength(1);
    expect(ticks[0]?.props).toMatchObject({
      style: 'stroke',
      strokeWidth: 1,
      color: '#ff0000',
    });
  });
});

it('draws the ticks in the style of tickMarkStyle', () => {
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <TickMarks
        dates={TICK_MARKS}
        xRange={{ min: TICK_MARKS[1]!, max: TICK_MARKS[2]! }}
        canvasWidth={220}
        canvasHeight={100}
        horizontalPadding={0}
        color="#00ff00"
        length={12}
        thickness={2}
        opacity={1}
      />
    );
  });

  expect(renderer.root.findByType('Path' as never).props).toMatchObject({
    strokeWidth: 2,
    color: '#00ff00',
    opacity: 1,
  });
});

it.each([
  ['AnimatedLineGraph', AnimatedLineGraph],
  ['StaticLineGraph', StaticLineGraph],
])('%s passes tickMarkStyle to its ticks', (_name, Graph) => {
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <Graph
        points={POINTS}
        color="#ff0000"
        tickMarks={TICK_MARKS}
        tickMarkStyle={{ length: 12 }}
      />
    );
  });
  layout(renderer, 220, 100);

  // Without a color of their own, the ticks keep the graph's.
  expect(renderer.root.findByType(TickMarks).props).toMatchObject({
    length: 12,
    color: '#ff0000',
  });
});
