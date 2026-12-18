import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import type { AnimatedLineGraphProps, GraphPoint } from '../LineGraphProps';

const mockPan = {
  x: { value: 0 },
  isActive: { value: false },
};
const mockPulse = { starts: 0, isRunning: false };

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
    cancelAnimation: (sharedValue: { value: unknown }) => {
      if (sharedValue.value === pulse) mockPulse.isRunning = false;
    },
    withSpring: passValue,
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
  const makePath = () => ({
    toCmds: () => [],
    isInterpolatable: () => true,
    interpolate(): unknown {
      return this;
    },
  });
  const makeBuilder = () => {
    const builder = {
      moveTo: () => builder,
      lineTo: () => builder,
      cubicTo: () => builder,
      build: makePath,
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
});

describe('AnimatedLineGraph', () => {
  it('shows the indicator when enabled after layout without a gesture', () => {
    const onGestureEnd = jest.fn();
    const render = (enableIndicator: boolean) =>
      renderAnimatedGraph({
        enableIndicator,
        enablePanGesture: false,
        onGestureEnd,
      });
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(render(false));
    });
    layout(renderer, 200, 100);
    expect(renderer.root.findAllByType('Circle' as never)).toHaveLength(0);

    act(() => {
      renderer.update(render(true));
    });
    const circles = renderer.root.findAllByType('Circle' as never);
    expect(circles).toHaveLength(2);
    for (const circle of circles)
      expect(circle.props.r.value).toBeGreaterThan(0);
    expect(onGestureEnd).not.toHaveBeenCalled();
  });

  it('draws the whole line in full color from the first layout until a scrub', () => {
    const render = () => renderAnimatedGraph({});
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(render());
    });
    layout(renderer, 200, 100);
    // Only the line gradients take positions; the fill gradients have none.
    const getLinePositions = () =>
      renderer.root
        .findAllByType('LinearGradient' as never)
        .filter((node) => node.props.positions != null)
        .map((node) => node.props.positions.value);
    const FULL_COLOR = [0, 0.15, 1, 1, 1];
    expect(getLinePositions()).toEqual([FULL_COLOR]);

    // Gestures move pathEnd after a render, so a second render reads it.
    const rerender = () => {
      for (let i = 0; i < 2; i++) {
        act(() => {
          renderer.update(render());
        });
      }
    };

    mockPan.isActive.value = true;
    mockPan.x.value = 50;
    rerender();
    expect(getLinePositions()[0]).toEqual([0, 0.15, 0.25, 0.25, 1]);

    mockPan.isActive.value = false;
    rerender();
    expect(getLinePositions()).toEqual([FULL_COLOR]);
  });

  it.each([
    { indicatorPulsating: false, pulseStarts: 0 },
    { indicatorPulsating: true, pulseStarts: 1 },
  ])(
    'fires gesture callbacks only on transitions and pulses only when on (indicatorPulsating: $indicatorPulsating)',
    ({ indicatorPulsating, pulseStarts }) => {
      const onGestureStart = jest.fn();
      const onGestureEnd = jest.fn();
      const render = () =>
        renderAnimatedGraph({
          indicatorPulsating,
          onGestureStart,
          onGestureEnd,
        });
      let renderer!: ReactTestRenderer;
      act(() => {
        renderer = create(render());
      });
      layout(renderer, 200, 100);

      expect(onGestureEnd).not.toHaveBeenCalled();
      expect(mockPulse).toEqual({
        starts: pulseStarts,
        isRunning: indicatorPulsating,
      });

      mockPan.isActive.value = true;
      act(() => {
        renderer.update(render());
      });
      expect(onGestureStart).toHaveBeenCalledTimes(1);
      expect(mockPulse.isRunning).toBe(false);

      mockPan.isActive.value = false;
      act(() => {
        renderer.update(render());
      });
      expect(onGestureStart).toHaveBeenCalledTimes(1);
      expect(onGestureEnd).toHaveBeenCalledTimes(1);
      expect(mockPulse).toEqual({
        starts: 2 * pulseStarts,
        isRunning: indicatorPulsating,
      });
    }
  );

  it('stops the pulse when the graph empties and on unmount', () => {
    const render = (points: GraphPoint[]) =>
      renderAnimatedGraph({ points, indicatorPulsating: true });
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(render(POINTS));
    });
    layout(renderer, 200, 100);
    expect(mockPulse.isRunning).toBe(true);

    act(() => {
      renderer.update(render([]));
    });
    expect(mockPulse.isRunning).toBe(false);

    act(() => {
      renderer.update(render(POINTS));
    });
    expect(mockPulse).toEqual({ starts: 2, isRunning: true });

    act(() => {
      renderer.unmount();
    });
    expect(mockPulse.isRunning).toBe(false);
  });
});
