import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import { StyleSheet } from 'react-native';
import type { GraphPoint } from '../LineGraphProps';
import { PathVerb } from '../core/PathCommand';
import type { PathCommand } from '../core/PathCommand';
import { toSvgPath } from '../core/ToSvgPath';

// Paths only morph between the same verbs, so fills of equal length blend.
function mockMakeLine(points: GraphPoint[]): PathCommand[] {
  return points.map((point, index) => [
    index === 0 ? PathVerb.Move : PathVerb.Line,
    index,
    point.value,
  ]);
}

function mockMakeFill(points: GraphPoint[]): PathCommand[] {
  return [...mockMakeLine(points), [PathVerb.Line, 0, 0]];
}

let mockSpringValue = 1;

jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'Reanimated.View' },
  useSharedValue: <T,>(initial: T) =>
    jest.requireActual<typeof React>('react').useRef({ value: initial })
      .current,
  useDerivedValue: <T,>(compute: () => T) => ({
    get value() {
      return compute();
    },
  }),
  useAnimatedReaction: () => {},
  interpolate: () => 0,
  runOnJS: <T,>(callback: T) => callback,
  cancelAnimation: () => {},
  // The spring settles at once, unless a test freezes it on its first frame.
  withSpring: () => mockSpringValue,
  withTiming: () => 0,
  withRepeat: () => 0,
  withSequence: () => 0,
  withDelay: () => 0,
}));

jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: 'GestureDetector',
}));

jest.mock('react-native-tgfx', () => ({
  Canvas: 'Canvas',
  Circle: 'Circle',
  DropShadow: 'DropShadow',
  Group: 'Group',
  LinearGradient: 'LinearGradient',
  Path: 'Path',
}));

jest.mock('../hooks/usePanGesture', () => ({
  usePanGesture: () => ({
    gesture: {},
    isActive: { value: false },
    x: { value: 0 },
  }),
}));

jest.mock('../core/CreateGraphPath', () => ({
  ...jest.requireActual('../core/CreateGraphPath'),
  createGraphPath: ({ pointsInRange }: { pointsInRange: GraphPoint[] }) =>
    mockMakeLine(pointsInRange),
  createGraphPathWithGradient: ({
    pointsInRange,
  }: {
    pointsInRange: GraphPoint[];
  }) => ({
    path: mockMakeLine(pointsInRange),
    gradientPath: mockMakeFill(pointsInRange),
  }),
}));

import { Path } from 'react-native-tgfx';
import { AnimatedLineGraph } from '../AnimatedLineGraph';

const gradientFillColors = ['#ff000033', '#ff000000'];

function makePoints(...values: number[]): GraphPoint[] {
  return values.map((value, index) => ({
    value,
    date: new Date(2026, 0, index + 1),
  }));
}

function graph(points: GraphPoint[], withFill: boolean) {
  return (
    <AnimatedLineGraph
      points={points}
      color="#ff0000"
      gradientFillColors={withFill ? gradientFillColors : undefined}
    />
  );
}

it.each([
  ['the line stays visible', makePoints(1, 2)],
  ['the data also clears', []],
] as const)('forgets a removed fill when %s', (_, remainingPoints) => {
  const oldFill = toSvgPath(mockMakeFill(makePoints(1, 2)));
  const newFill = toSvgPath(mockMakeFill(makePoints(2, 3)));
  let renderer!: ReactTestRenderer;
  mockSpringValue = 1;
  act(() => {
    renderer = create(graph(makePoints(1, 2), true));
  });
  const [canvas] = renderer.root.findAll((node) => node.props.onLayout != null);
  act(() => {
    canvas!.props.onLayout({
      nativeEvent: { layout: { width: 300, height: 200 } },
    });
  });

  function fills() {
    return renderer.root
      .findAll((node) => node.type === Path && node.props.style !== 'stroke')
      .map((node) => (node.props.path as { value: string }).value);
  }

  expect(fills()).toContain(oldFill);
  act(() => renderer.update(graph([...remainingPoints], false)));
  expect(fills()).toEqual([]);
  mockSpringValue = 0;
  act(() => renderer.update(graph(makePoints(2, 3), true)));
  expect(fills()).not.toContain(oldFill);
  expect(fills()).toContain(newFill);
  act(() => renderer.unmount());
});

// On its first frame, a morph still shows the old line and a crossfade hides the new one.
it.each([
  [
    'morphs the line when the point count stays',
    makePoints(2, 3),
    { fadingOpacity: 0, current: makePoints(1, 2), currentOpacity: 1 },
  ],
  [
    'crossfades the line when the point count changes',
    makePoints(1, 2, 3),
    { fadingOpacity: 1, current: makePoints(1, 2, 3), currentOpacity: 0 },
  ],
] as const)('%s', (_, nextPoints, expected) => {
  let renderer!: ReactTestRenderer;
  mockSpringValue = 1;
  act(() => {
    renderer = create(graph(makePoints(1, 2), false));
  });
  const [canvas] = renderer.root.findAll((node) => node.props.onLayout != null);
  act(() => {
    canvas!.props.onLayout({
      nativeEvent: { layout: { width: 300, height: 200 } },
    });
  });

  // Freeze the next transition on its first frame.
  mockSpringValue = 0;
  act(() => renderer.update(graph([...nextPoints], false)));
  const strokes = renderer.root
    .findAll((node) => node.type === Path && node.props.style === 'stroke')
    .map((node) => ({
      path: (node.props.path as { value: string }).value,
      opacity: (node.props.opacity as { value: number }).value,
    }));

  // The fading path comes first, then the current one.
  expect(strokes).toEqual([
    {
      path: toSvgPath(mockMakeLine(makePoints(1, 2))),
      opacity: expected.fadingOpacity,
    },
    {
      path: toSvgPath(mockMakeLine([...expected.current])),
      opacity: expected.currentOpacity,
    },
  ]);
  act(() => renderer.unmount());
});

it('styles both axis label rows with axisLabelStyle over the defaults', () => {
  const TopAxisLabel = () => null;
  const BottomAxisLabel = () => null;
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <AnimatedLineGraph
        points={makePoints(1, 2)}
        color="#ff0000"
        TopAxisLabel={TopAxisLabel}
        BottomAxisLabel={BottomAxisLabel}
        axisLabelStyle={{ height: 30 }}
      />
    );
  });
  const getRowStyle = (Label: () => null) =>
    StyleSheet.flatten(renderer.root.findByType(Label).parent?.props.style);

  expect(getRowStyle(TopAxisLabel)).toEqual({ height: 30, marginTop: 20 });
  expect(getRowStyle(BottomAxisLabel)).toEqual({
    height: 30,
    marginBottom: 20,
  });
  act(() => renderer.unmount());
});
