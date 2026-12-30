import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import type {
  AnimatedLineGraphProps,
  GraphPoint,
  IndicatorProps,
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

import { LinearGradient } from '@shopify/react-native-skia';
import { AnimatedLineGraph } from '../AnimatedLineGraph';
import { Indicator } from '../Indicator';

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

describe('AnimatedLineGraph', () => {
  describe.each([true, false])(
    'selection bounds with checkExactPoints=%s',
    (checkExactPoints) => {
      function renderSelection(options: AnimatedGraphOptions) {
        const onPointSelected = jest.fn<void, [GraphPoint]>();
        const props = {
          points: [
            { date: new Date(3), value: 10 },
            { date: new Date(7), value: 90 },
          ],
          range: { x: { min: new Date(0), max: new Date(10) } },
          horizontalPadding: 0,
          verticalPadding: 4,
          checkExactPoints,
          onPointSelected,
          ...options,
        };
        let renderer!: ReactTestRenderer;
        act(() => {
          renderer = create(renderAnimatedGraph(props));
        });
        layout(renderer, 100, 100);

        function scrub(fingerX: number) {
          mockPan.isActive.value = true;
          mockPan.x.value = fingerX;
          return update();
        }

        function update(points?: GraphPoint[]) {
          if (points != null) props.points = points;
          act(() => renderer.update(renderAnimatedGraph(props)));
          const { circleX, circleY } =
            renderer.root.findByType(SelectionDot).props;
          // The fading and the current line share one gradient.
          const [gradient] = renderer.root.findAll(
            (node) =>
              node.type === LinearGradient && node.props.positions != null
          );
          return {
            x: circleX.value,
            y: circleY.value,
            fade: gradient!.props.positions.value[2],
          };
        }

        return {
          onPointSelected,
          scrub,
          update,
          unmount: () => act(() => renderer.unmount()),
        };
      }

      it.each`
        fingerX | initialX | halfwayX | interruptedX | finalX
        ${0}    | ${30}    | ${20}    | ${35}        | ${50}
        ${45}   | ${45}    | ${45}    | ${45}        | ${50}
        ${100}  | ${70}    | ${60}    | ${75}        | ${90}
      `(
        'tracks the visible curve at a stationary x=$fingerX through interrupted morphs',
        ({ fingerX, initialX, halfwayX, interruptedX, finalX }) => {
          const line = (start: number, end: number, value: number) => [
            { date: new Date(start), value },
            { date: new Date(end), value },
          ];
          const graph = renderSelection({
            points: line(3, 7, 25),
            range: {
              x: { min: new Date(0), max: new Date(10) },
              y: { min: 0, max: 100 },
            },
            verticalPadding: 0,
          });
          const position = (x: number, y: number) => ({
            x,
            y: expect.closeTo(y),
            fade: x / 100,
          });
          graph.scrub(50);
          expect(graph.scrub(fingerX)).toEqual(position(initialX, 75));
          mockJSDispatch.mockClear();
          graph.onPointSelected.mockClear();

          mockMorph.startProgress = 0;
          expect(graph.update(line(1, 5, 75))).toEqual(position(initialX, 75));
          mockMorph.progress = 0.5;
          expect(graph.update()).toEqual(position(halfwayX, 50));

          expect(graph.update(line(5, 9, 5))).toEqual(position(halfwayX, 50));
          mockMorph.progress = 0.5;
          expect(graph.update()).toEqual(position(interruptedX, 72.5));
          mockMorph.progress = 1;
          expect(graph.update()).toEqual(position(finalX, 95));
          expect(mockJSDispatch).not.toHaveBeenCalled();
          expect(graph.onPointSelected).not.toHaveBeenCalled();
          graph.unmount();
        }
      );

      it.each([
        { horizontalPadding: 0, firstX: 30, lastX: 70 },
        // A settled line reads the core's commands, not Skia's float copy.
        { horizontalPadding: 10.2, firstX: 23 + 10.2, lastX: 55 + 10.2 },
      ])(
        'keeps the dot and fade on the plotted line with padding $horizontalPadding',
        ({ horizontalPadding, firstX, lastX }) => {
          const graph = renderSelection({ horizontalPadding });

          const first = { x: firstX, y: 96, fade: firstX / 100 };
          const last = { x: lastX, y: 4, fade: lastX / 100 };
          expect(graph.scrub(12)).toEqual(first);
          const middle = graph.scrub(50);
          expect(middle.x).toBe(50);
          expect(middle.y).toBeGreaterThan(4);
          expect(middle.y).toBeLessThan(96);
          expect(middle.fade).toBe(0.5);
          expect(graph.scrub(90)).toEqual(last);
          expect(graph.scrub(0)).toEqual(first);
          expect(
            graph.onPointSelected.mock.calls.map(([point]) => point.value)
          ).toEqual([10, 90, 10]);
          graph.unmount();
        }
      );

      it.each([
        { horizontalPadding: 0, pointX: 50 },
        { horizontalPadding: 10.2, pointX: 39 + 10.2 },
      ])(
        'keeps a single point selected with padding $horizontalPadding',
        ({ horizontalPadding, pointX }) => {
          const point = { date: new Date(3), value: 42 };
          const graph = renderSelection({
            points: [point],
            range: undefined,
            horizontalPadding,
          });

          for (const fingerX of [12, 50, 90, 0]) {
            expect(graph.scrub(fingerX)).toEqual({
              x: pointX,
              y: 50,
              fade: pointX / 100,
            });
          }
          expect(graph.onPointSelected.mock.calls).toEqual([[point]]);
          graph.unmount();
        }
      );

      it('preserves same-date selection callbacks while bounding the visual dot', () => {
        const points = [
          { date: new Date(3), value: 10 },
          { date: new Date(3), value: 90 },
        ];
        const graph = renderSelection({ points });

        for (const fingerX of [12, 30, 90]) {
          expect(graph.scrub(fingerX)).toEqual({ x: 30, y: 4, fade: 0.3 });
        }
        expect(graph.onPointSelected.mock.calls).toEqual(
          checkExactPoints ? [[points[0]], [points[1]]] : [[points[0]]]
        );
        graph.unmount();
      });
    }
  );

  it('scrubs along straight segments and redraws when curve changes', () => {
    const points = [
      { date: new Date(0), value: 0 },
      { date: new Date(1), value: 100 },
      { date: new Date(2), value: 0 },
    ];
    const render = (curve?: AnimatedLineGraphProps['curve']) =>
      renderAnimatedGraph({
        points,
        horizontalPadding: 0,
        verticalPadding: 0,
        curve,
      });
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(render());
    });
    layout(renderer, 200, 100);
    mockPan.isActive.value = true;

    const getDotY = (
      fingerX: number,
      curve?: AnimatedLineGraphProps['curve']
    ) => {
      mockPan.x.value = fingerX;
      act(() => renderer.update(render(curve)));
      return renderer.root.findByType(SelectionDot).props.circleY.value;
    };

    // The smooth curve rounds the peak off, and straight segments reach it.
    expect(getDotY(100)).toBeGreaterThan(20);
    expect(getDotY(100, 'linear')).toBeCloseTo(0);
    expect(getDotY(50, 'linear')).toBeCloseTo(50);
    expect(getDotY(100, 'bezier')).toBeGreaterThan(20);
    act(() => renderer.unmount());
  });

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

  it('hides a custom Indicator at the last point while the user scrubs', () => {
    const CustomIndicator = (_props: IndicatorProps): null => null;
    const render = () =>
      renderAnimatedGraph({
        Indicator: CustomIndicator,
        indicatorPulsating: true,
      });
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(render());
    });
    layout(renderer, 200, 100);
    const getProps = () => renderer.root.findByType(CustomIndicator).props;
    expect(renderer.root.findAllByType('Circle' as never)).toHaveLength(0);
    expect(getProps()).toMatchObject({
      isPulsating: true,
      color: '#ff0000',
      lineThickness: 3,
    });
    // The graph pads 10 points per side for the indicator.
    expect(getProps().circleX.value).toBe(190);
    expect(getProps().circleY.value).toBeCloseTo(50);
    expect(getProps().isActive.value).toBe(true);

    mockPan.isActive.value = true;
    act(() => renderer.update(render()));
    expect(getProps().isActive.value).toBe(false);

    mockPan.isActive.value = false;
    act(() => renderer.update(render()));
    expect(getProps().isActive.value).toBe(true);
  });

  it('draws the built-in indicator in the style a wrapper sets', () => {
    const StyledIndicator = (props: IndicatorProps) => (
      <Indicator
        {...props}
        radius={4}
        borderColor="#000000"
        borderWidth={1}
        pulseColor="#00ff00"
      />
    );
    let renderer!: ReactTestRenderer;
    act(() => {
      renderer = create(
        renderAnimatedGraph({
          Indicator: StyledIndicator,
          indicatorPulsating: true,
        })
      );
    });
    layout(renderer, 200, 100);
    const [pulse, border, dot] = renderer.root
      .findAllByType('Circle' as never)
      .map(({ props }) => ({ color: props.color, r: props.r.value }));

    expect(pulse?.color).toBe('#00ff00');
    expect(border).toEqual({ color: '#000000', r: 5 });
    expect(dot).toEqual({ color: '#ff0000', r: 4 });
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
    // The line that fades out in a crossfade shares the current line's gradient.
    expect(getLinePositions()).toEqual([FULL_COLOR, FULL_COLOR]);

    mockPan.isActive.value = true;
    mockPan.x.value = 50;
    act(() => renderer.update(render()));
    expect(getLinePositions()[0]).toEqual([0, 0.15, 0.25, 0.25, 1]);

    mockPan.isActive.value = false;
    act(() => renderer.update(render()));
    expect(getLinePositions()).toEqual([FULL_COLOR, FULL_COLOR]);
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
      // Two renders: the gesture, then the indicator reading what it set.
      for (let i = 0; i < 2; i++) act(() => renderer.update(render()));
      expect(onGestureStart).toHaveBeenCalledTimes(1);
      expect(mockPulse.isRunning).toBe(false);

      mockPan.isActive.value = false;
      // Two renders: the gesture, then the indicator reading what it set.
      for (let i = 0; i < 2; i++) act(() => renderer.update(render()));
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
