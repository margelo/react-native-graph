import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import type {
  AnimatedLineGraphProps,
  GraphPoint,
  GraphRange,
} from '../LineGraphProps';

const mockPan = {
  x: { value: 0 },
  isActive: { value: false },
};
const mockPulse = { starts: 0, isRunning: false };
const mockMorph = { progress: 1, startProgress: 1 };
const mockJSDispatch = jest.fn();
type MockSkPath = {
  toCmds(): number[][];
  isInterpolatable(path: MockSkPath): boolean;
  interpolate(path: MockSkPath, weight: number): MockSkPath | null;
};

jest.mock('../hooks/usePanGesture', () => ({
  usePanGesture: () => {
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
  // Only the indicator pulse uses withRepeat, so its result marks a running pulse.
  const pulse = {};
  const morph = {};
  return {
    __esModule: true,
    default: { View: jest.requireActual('react-native').View },
    useSharedValue: (initial: unknown) => {
      const stored = useRef(initial);
      return useRef({
        get value() {
          return stored.current === morph ? mockMorph.progress : stored.current;
        },
        set value(next: unknown) {
          stored.current = next;
          if (next === morph) mockMorph.progress = mockMorph.startProgress;
        },
      }).current;
    },
    useDerivedValue: (compute: () => unknown) => ({
      get value() {
        return compute();
      },
    }),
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
    runOnJS:
      (callback: (...args: unknown[]) => unknown) =>
      (...args: unknown[]) => {
        mockJSDispatch();
        return callback(...args);
      },
    cancelAnimation: (sharedValue: { value: unknown }) => {
      if (sharedValue.value === pulse) mockPulse.isRunning = false;
    },
    // Only the morph springs with this damping.
    withSpring: (value: unknown, { damping }: { damping: number }) =>
      damping === 400 ? morph : value,
    withTiming: passValue,
    withRepeat: () => {
      mockPulse.starts++;
      mockPulse.isRunning = true;
      return pulse;
    },
    withDelay: (_delay: number, value: unknown) => value,
    withSequence: (...values: unknown[]) => values[values.length - 1],
  };
});

jest.mock('@shopify/react-native-skia', () => {
  const PathVerb = { Move: 0, Line: 1, Quad: 2, Conic: 3, Cubic: 4, Close: 5 };
  const makePath = (commands: number[][]): MockSkPath => ({
    toCmds: () => commands,
    isInterpolatable: (path) => {
      const other = path.toCmds();
      return (
        commands.length === other.length &&
        commands.every((command, index) => command[0] === other[index]?.[0])
      );
    },
    interpolate(from, weight) {
      if (!this.isInterpolatable(from)) return null;
      const previous = from.toCmds();
      return makePath(
        commands.map((command, commandIndex) =>
          command.map((coordinate, index) => {
            if (index === 0) return coordinate;
            const start = previous[commandIndex]?.[index] ?? coordinate;
            return Math.fround(start + (coordinate - start) * weight);
          })
        )
      );
    },
  });
  // Skia stores path coordinates as floats, including fractional padding.
  const makePathFromCommands = (commands: number[][]) =>
    makePath(
      commands.map(([verb, ...coordinates]) => [
        verb!,
        ...coordinates.map(Math.fround),
      ])
    );
  return {
    Skia: { Path: { MakeFromCmds: makePathFromCommands } },
    PathVerb,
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

const POINTS: GraphPoint[] = [
  { date: new Date(2024, 0, 1), value: 10 },
  { date: new Date(2024, 0, 2), value: 30 },
  { date: new Date(2024, 0, 3), value: 20 },
];
function SelectionDot(): null {
  return null;
}

type AnimatedGraphOptions = Partial<AnimatedLineGraphProps>;

function renderAnimatedGraph(
  options: AnimatedGraphOptions
): React.ReactElement {
  return (
    <AnimatedLineGraph
      points={POINTS}
      color="#ff0000"
      gradientFillColors={['#ff0000', '#00000000']}
      enablePanGesture
      enableIndicator
      SelectionDot={SelectionDot}
      {...options}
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

beforeEach(() => {
  mockPan.x.value = 0;
  mockPan.isActive.value = false;
  mockPulse.starts = 0;
  mockPulse.isRunning = false;
  mockMorph.progress = 1;
  mockMorph.startProgress = 1;
  mockJSDispatch.mockClear();
});

describe('AnimatedLineGraph persistSelectedDot', () => {
  const isDotShown = (renderer: ReactTestRenderer): boolean | undefined =>
    renderer.root.findAllByType(SelectionDot)[0]?.props.isActive.value;
  // The pulse ring is the first circle; it has no radius while hidden.
  const getPulseRadius = (renderer: ReactTestRenderer): number | undefined =>
    renderer.root.findAllByType('Circle' as never)[0]?.props.r.value;
  // Skia animates the stop positions as one value, tgfx each stop on its own.
  const getFadePositions = (renderer: ReactTestRenderer): number[] => {
    const fade = renderer.root.findAllByType('LinearGradient' as never)[0];
    const positions = fade?.props.positions;
    return Array.isArray(positions)
      ? positions.map((position: number | { value: number }) =>
          typeof position === 'number' ? position : position.value
        )
      : positions.value;
  };

  function renderPersistingGraph(options: AnimatedGraphOptions = {}) {
    return renderAnimatedGraph({
      persistSelectedDot: true,
      indicatorPulsating: true,
      ...options,
    });
  }

  // Scrubs to POINTS[1] and releases. Without onPointSelected by default.
  function selectMiddlePoint(options: AnimatedGraphOptions = {}) {
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(renderPersistingGraph(options));
    });
    layout(renderer, 200, 100);

    // The indicator pads 10 px per side, so 100 px is the middle of 180 px.
    mockPan.isActive.value = true;
    mockPan.x.value = 100;
    act(() => {
      renderer.update(renderPersistingGraph(options));
    });
    mockPan.isActive.value = false;
    // Two renders: the release, then derived values reading what it set.
    for (let i = 0; i < 2; i++) {
      act(() => {
        renderer.update(renderPersistingGraph(options));
      });
    }
    return renderer;
  }

  it.each([
    { persistSelectedDot: true, isShown: true, isPulsing: false },
    { persistSelectedDot: false, isShown: false, isPulsing: true },
  ])(
    'keeps the dot after a pan without onPointSelected (persistSelectedDot: $persistSelectedDot)',
    ({ persistSelectedDot, isShown, isPulsing }) => {
      const renderer = selectMiddlePoint({ persistSelectedDot });

      expect(isDotShown(renderer)).toBe(isShown);
      expect(mockPulse.isRunning).toBe(isPulsing);
      expect(getPulseRadius(renderer) === 0).toBe(isShown);
    }
  );

  function expectPosition(
    renderer: ReactTestRenderer,
    x: number,
    y: number,
    width: number
  ) {
    const dot = renderer.root.findByType(SelectionDot);
    expect(dot.props.isActive.value).toBe(true);
    expect(dot.props.circleX.value).toBe(x);
    expect(dot.props.circleY.value).toBeCloseTo(y);
    expect(getFadePositions(renderer).slice(2, 4)).toEqual([
      x / width,
      x / width,
    ]);
  }

  it('moves the persisted dot and fade as values, range and width change', () => {
    const renderer = selectMiddlePoint({ verticalPadding: 0 });
    const points = POINTS.map(({ date }) => ({ date, value: 25 }));
    const y = { min: 0, max: 100 };
    const x = { min: new Date(2024, 0, 1), max: new Date(2024, 0, 5) };
    const render = (range: GraphRange) =>
      renderPersistingGraph({ points, range, verticalPadding: 0 });
    act(() => renderer.update(render({ y })));
    expectPosition(renderer, 100, 75, 200);
    act(() => renderer.update(render({ x, y })));
    expectPosition(renderer, 55, 75, 200);
    layout(renderer, 420, 100);
    expectPosition(renderer, 110, 75, 420);
  });

  it.each([true, false])(
    'tracks the selected date if data shifts during a pan (retained: %s)',
    (retained) => {
      const onPointSelected = jest.fn();
      const render = (points: GraphPoint[]) =>
        renderPersistingGraph({
          points,
          onPointSelected,
          verticalPadding: 0,
          range: { y: { min: 0, max: 84 } },
        });
      let renderer!: ReactTestRenderer;
      act(() => {
        renderer = create(render(POINTS));
      });
      layout(renderer, 200, 100);
      mockPan.isActive.value = true;
      mockPan.x.value = 100;
      act(() => renderer.update(render(POINTS)));
      const shifted = (retained ? [0, 1, 2] : [0, 1, 3]).map((day) => ({
        date: new Date(2024, 0, day),
        value: 42,
      }));
      act(() => renderer.update(render(shifted)));
      mockPan.isActive.value = false;
      act(() => renderer.update(render(shifted)));
      layout(renderer, 300, 100);
      expect(onPointSelected.mock.calls).toEqual([[POINTS[1]]]);
      if (retained) expectPosition(renderer, 290, 50, 300);
      else expect(isDotShown(renderer)).toBe(false);
    }
  );

  it('keeps the pulse off while the dot persists', () => {
    const renderer = selectMiddlePoint();

    for (const indicatorPulsating of [false, true]) {
      act(() => {
        renderer.update(renderPersistingGraph({ indicatorPulsating }));
      });
    }
    act(() => {
      renderer.update(
        renderPersistingGraph({
          points: POINTS.map((point) => ({ ...point, value: point.value + 1 })),
        })
      );
    });

    expect(isDotShown(renderer)).toBe(true);
    expect(mockPulse.isRunning).toBe(false);
  });

  it.each([
    ['the points become empty', []],
    ['its point leaves the data', [POINTS[0]!, POINTS[2]!]],
  ])('resets the selection when %s', (_case, points: GraphPoint[]) => {
    const renderer = selectMiddlePoint();

    act(() => {
      renderer.update(renderPersistingGraph({ points }));
    });
    act(() => {
      renderer.update(renderPersistingGraph());
    });

    expect(isDotShown(renderer)).toBe(false);
    expect(mockPulse.isRunning).toBe(true);
  });

  it('selects the point again when a new gesture stays at the same position', () => {
    const onPointSelected = jest.fn();
    const renderer = selectMiddlePoint({ onPointSelected });
    const update = () =>
      act(() => renderer.update(renderPersistingGraph({ onPointSelected })));

    mockPan.isActive.value = true;
    update();
    mockPan.isActive.value = false;
    for (let i = 0; i < 2; i++) update();

    expect(onPointSelected.mock.calls).toEqual([[POINTS[1]], [POINTS[1]]]);
    expect(isDotShown(renderer)).toBe(true);
  });

  it('clears the persisted dot when a new gesture starts and ends elsewhere', () => {
    const renderer = selectMiddlePoint({ persistSelectedDot: true });

    mockPan.isActive.value = true;
    mockPan.x.value = 10;
    act(() => renderer.update(renderPersistingGraph()));
    expect(isDotShown(renderer)).toBe(true);
    mockPan.isActive.value = false;
    for (let i = 0; i < 2; i++) {
      act(() => renderer.update(renderPersistingGraph()));
    }

    expect(isDotShown(renderer)).toBe(true);
    expect(renderer.root.findByType(SelectionDot).props.circleX.value).toBe(10);
  });
});
