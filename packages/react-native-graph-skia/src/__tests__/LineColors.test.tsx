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
    Blend: 'Blend',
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
  { date: new Date(2024, 0, 3), value: 30 },
];
const LINE_COLORS = ['#ff0000', '#00ff00', '#0000ff'];

function render(graph: React.ReactElement): ReactTestRenderer {
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(graph);
  });
  const [measuredView] = renderer.root.findAll(
    (node) => node.props.onLayout != null
  );
  act(() => {
    measuredView!.props.onLayout({
      nativeEvent: { layout: { width: 200, height: 100 } },
    });
  });
  return renderer;
}

function getLineGradients(renderer: ReactTestRenderer) {
  const [line] = renderer.root
    .findAllByType('Path' as never)
    .filter((path) => path.props.style === 'stroke');
  return line!.findAllByType('LinearGradient' as never).map((gradient) => ({
    colors: gradient.props.colors,
    isMask: gradient.parent?.type === ('Blend' as never),
  }));
}

describe('AnimatedLineGraph', () => {
  it.each([
    [false, ['black', 'black', 'black']],
    [true, ['transparent', 'black', 'black']],
  ])(
    'masks the line colors with the selection fade (enableFadeInMask: %s)',
    (enableFadeInMask, maskStart) => {
      const renderer = render(
        <AnimatedLineGraph
          points={POINTS}
          color="#4484B2"
          lineColors={LINE_COLORS}
          enableFadeInMask={enableFadeInMask}
        />
      );

      const [colors, mask] = getLineGradients(renderer);
      expect(colors).toEqual({ colors: LINE_COLORS, isMask: true });
      expect(mask?.colors.slice(0, 3)).toEqual(maskStart);
      expect(mask?.colors.slice(3)).toEqual([
        'rgba(0, 0, 0, 0.2)',
        'rgba(0, 0, 0, 0.2)',
      ]);
    }
  );

  it.each([
    [LINE_COLORS, 'rgba(0, 0, 0, 0.6)'],
    [undefined, 'rgba(68, 132, 178, 0.6)'],
  ])(
    'dims the line after the selected point to unselectedLineOpacity (lineColors: %s)',
    (lineColors, dimmed) => {
      const renderer = render(
        <AnimatedLineGraph
          points={POINTS}
          color="#4484B2"
          lineColors={lineColors}
          unselectedLineOpacity={0.6}
        />
      );

      const stops = getLineGradients(renderer).pop();
      expect(stops?.colors.slice(3)).toEqual([dimmed, dimmed]);
    }
  );

  it('keeps the single-color stroke without lineColors', () => {
    const renderer = render(<AnimatedLineGraph points={POINTS} color="red" />);

    const gradients = getLineGradients(renderer);
    expect(gradients).toHaveLength(1);
    expect(gradients[0]?.isMask).toBe(false);
    expect(renderer.root.findAllByType('Blend' as never)).toHaveLength(0);
  });
});

describe('StaticLineGraph', () => {
  it('draws the line colors as a horizontal gradient', () => {
    const renderer = render(
      <StaticLineGraph points={POINTS} color="red" lineColors={LINE_COLORS} />
    );

    expect(getLineGradients(renderer)).toEqual([
      { colors: LINE_COLORS, isMask: false },
    ]);
  });

  it('fades the line colors in through a mask', () => {
    const renderer = render(
      <StaticLineGraph
        points={POINTS}
        color="red"
        lineColors={LINE_COLORS}
        enableFadeInMask
      />
    );

    expect(getLineGradients(renderer)).toEqual([
      { colors: LINE_COLORS, isMask: true },
      { colors: ['transparent', 'black'], isMask: true },
    ]);
  });

  it('repeats a single line color into a solid gradient', () => {
    const renderer = render(
      <StaticLineGraph points={POINTS} color="red" lineColors={['#00ff00']} />
    );

    expect(getLineGradients(renderer)).toEqual([
      { colors: ['#00ff00', '#00ff00'], isMask: false },
    ]);
  });
});
