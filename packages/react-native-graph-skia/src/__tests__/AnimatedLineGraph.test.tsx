import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import { StyleSheet } from 'react-native';
import type { GraphPoint } from '../LineGraphProps';

// Skia only interpolates paths with the same verbs, which here is the point count.
interface MockPath {
  name: string;
  pointCount: number;
  isInterpolatable: (other: MockPath) => boolean;
  interpolate: (other: MockPath, progress: number) => MockPath;
  toCmds: () => number[][];
}

function mockMakePath(name: string, pointCount: number): MockPath {
  const path: MockPath = {
    name,
    pointCount,
    isInterpolatable: (other) => other.pointCount === pointCount,
    interpolate: (other, progress) => {
      if (progress <= 0) return other;
      if (progress >= 1) return path;
      return mockMakePath(`${name}~${other.name}@${progress}`, pointCount);
    },
    toCmds: () => [[0]],
  };
  return path;
}

const mockStraightLine = mockMakePath('straightLine', 1);

function mockMakeFill(points: GraphPoint[]): MockPath {
  return mockMakePath(
    `fill ${points.map((point) => point.value).join(',')}`,
    points.length + 2
  );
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

jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Circle: 'Circle',
  Group: 'Group',
  LinearGradient: 'LinearGradient',
  Path: 'Path',
  Shadow: 'Shadow',
  mix: (value: number, from: number, to: number) => from + (to - from) * value,
  vec: (x: number, y: number) => ({ x, y }),
}));

jest.mock('../hooks/usePanGesture', () => ({
  usePanGesture: () => ({
    gesture: {},
    isActive: { value: false },
    x: { value: 0 },
  }),
}));

// The straight line is the only path built from real commands.
jest.mock('../utils/toSkPath', () => ({
  toSkPath: (path: unknown) => (Array.isArray(path) ? mockStraightLine : path),
}));

jest.mock('../core/CreateGraphPath', () => ({
  ...jest.requireActual('../core/CreateGraphPath'),
  createGraphPath: ({ pointsInRange }: { pointsInRange: GraphPoint[] }) =>
    mockMakePath('line', pointsInRange.length),
  createGraphPathWithGradient: ({
    pointsInRange,
  }: {
    pointsInRange: GraphPoint[];
  }) => ({
    path: mockMakePath('line', pointsInRange.length),
    gradientPath: mockMakeFill(pointsInRange),
  }),
}));

import { Path } from '@shopify/react-native-skia';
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
      .map((node) => (node.props.path as { value: MockPath }).value.name);
  }

  expect(fills()).toContain('fill 1,2');
  act(() => renderer.update(graph([...remainingPoints], false)));
  expect(fills()).toEqual([]);
  mockSpringValue = 0;
  act(() => renderer.update(graph(makePoints(2, 3), true)));
  expect(fills()).not.toContain('fill 1,2');
  expect(fills()).toContain('fill 2,3');
  act(() => renderer.unmount());
});

it.each([
  ['morphs the line when the point count stays', makePoints(2, 3), [0, 1]],
  [
    'crossfades the line when the point count changes',
    makePoints(1, 2, 3),
    [1, 0],
  ],
] as const)('%s', (_, nextPoints, opacities) => {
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
      pointCount: (node.props.path as { value: MockPath }).value.pointCount,
      opacity: (node.props.opacity as { value: number }).value,
    }));

  // The fading path comes first, then the current one.
  expect(strokes).toEqual([
    { pointCount: 2, opacity: opacities[0] },
    { pointCount: nextPoints.length, opacity: opacities[1] },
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
