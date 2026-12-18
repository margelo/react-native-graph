import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import type { GraphPoint, GraphRange } from '../LineGraphProps';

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
  const makeBuilder = () => {
    let hasPoints = false;
    const builder = {
      moveTo: () => {
        hasPoints = true;
        return builder;
      },
      lineTo: () => builder,
      cubicTo: () => builder,
      build: () => makePath(hasPoints),
    };
    return builder;
  };
  return {
    Skia: { PathBuilder: { Make: makeBuilder, MakeFromPath: makeBuilder } },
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

const POINTS: GraphPoint[] = [
  { date: new Date(2024, 0, 1), value: 10 },
  { date: new Date(2024, 0, 2), value: 30 },
  { date: new Date(2024, 0, 3), value: 20 },
];
const DISJOINT_RANGE: GraphRange = {
  x: { min: new Date(2025, 0, 1), max: new Date(2025, 0, 3) },
};

function SelectionDot(): null {
  return null;
}

interface AnimatedGraphOptions {
  points: GraphPoint[];
  range?: GraphRange;
  onPointSelected?: (point: GraphPoint) => void;
}

function renderAnimatedGraph({
  points,
  range,
  onPointSelected,
}: AnimatedGraphOptions): React.ReactElement {
  return (
    <AnimatedLineGraph
      points={points}
      range={range}
      color="#ff0000"
      gradientFillColors={['#ff0000', '#00000000']}
      enablePanGesture
      enableIndicator
      SelectionDot={SelectionDot}
      onPointSelected={onPointSelected}
    />
  );
}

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

function getDrawing(renderer: ReactTestRenderer) {
  return {
    pathCount: renderer.root.findAllByType('Path' as never).length,
    circleCount: renderer.root.findAllByType('Circle' as never).length,
    selectionDotCount: renderer.root.findAllByType(SelectionDot).length,
    isPanEnabled: mockPan.isEnabled,
  };
}

const DRAWN_GRAPH = {
  pathCount: 2,
  circleCount: 2,
  selectionDotCount: 1,
  isPanEnabled: true,
};
const NOTHING_DRAWN = {
  pathCount: 0,
  circleCount: 0,
  selectionDotCount: 0,
  isPanEnabled: false,
};

beforeEach(() => {
  mockPan.isEnabled = false;
  mockPan.x.value = 0;
  mockPan.isActive.value = false;
});

describe('AnimatedLineGraph', () => {
  it.each([
    ['the points become empty', { points: [] }],
    ['the range no longer contains any point', { range: DISJOINT_RANGE }],
  ])(
    'stops drawing and panning when %s, then draws again',
    (_case, change: Partial<AnimatedGraphOptions>) => {
      let renderer!: ReactTestRenderer;
      act(() => {
        renderer = create(renderAnimatedGraph({ points: POINTS }));
      });
      layout(renderer, 200, 100);
      expect(getDrawing(renderer)).toEqual(DRAWN_GRAPH);

      act(() => {
        renderer.update(renderAnimatedGraph({ points: POINTS, ...change }));
      });
      expect(getDrawing(renderer)).toEqual(NOTHING_DRAWN);

      act(() => {
        renderer.update(renderAnimatedGraph({ points: POINTS }));
      });
      expect(getDrawing(renderer)).toEqual(DRAWN_GRAPH);
    }
  );

  it('ignores an active pan once the points become empty', () => {
    const onPointSelected = jest.fn();
    mockPan.isActive.value = true;
    mockPan.x.value = 50;
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(
        renderAnimatedGraph({ points: POINTS, onPointSelected })
      );
    });
    layout(renderer, 200, 100);
    onPointSelected.mockClear();

    mockPan.x.value = 150;
    act(() => {
      renderer.update(renderAnimatedGraph({ points: [], onPointSelected }));
    });

    expect(onPointSelected).not.toHaveBeenCalled();
    expect(getDrawing(renderer)).toEqual(NOTHING_DRAWN);
  });

  it('draws nothing before layout or without a drawable area', () => {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(renderAnimatedGraph({ points: POINTS }));
    });
    expect(getDrawing(renderer)).toEqual(NOTHING_DRAWN);

    // The indicator adds horizontal padding of 10 on each side.
    layout(renderer, 20, 100);
    expect(getDrawing(renderer)).toEqual(NOTHING_DRAWN);

    layout(renderer, 200, 100);
    expect(getDrawing(renderer)).toEqual(DRAWN_GRAPH);
  });
});

describe('StaticLineGraph', () => {
  function renderStaticGraph(points: GraphPoint[]): React.ReactElement {
    return (
      <StaticLineGraph points={points} color="#ff0000" lineThickness={3} />
    );
  }

  it('draws a path only with points and a drawable area', () => {
    const visiblePaths = () =>
      renderer.root
        .findAllByType('Path' as never)
        .filter((node) => node.props.path.toCmds().length > 0);
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(renderStaticGraph(POINTS));
    });
    expect(visiblePaths()).toHaveLength(0);

    layout(renderer, 6, 100);
    expect(visiblePaths()).toHaveLength(0);

    layout(renderer, 200, 100);
    expect(visiblePaths()).toHaveLength(1);

    act(() => {
      renderer.update(renderStaticGraph([]));
    });
    expect(visiblePaths()).toHaveLength(0);
  });
});
