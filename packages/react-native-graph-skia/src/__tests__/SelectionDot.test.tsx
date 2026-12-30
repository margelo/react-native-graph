import React from 'react';
import type { SelectionDotProps } from '../LineGraphProps';

// Components are called as plain functions, so hooks only need to return their initial values.
// Numeric state starts at 100 so the graph renders as if already measured.
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: (initial: unknown) => [
    typeof initial === 'number' ? 100 : initial,
    jest.fn(),
  ],
  useMemo: (factory: () => unknown) => factory(),
  useCallback: (callback: unknown) => callback,
  useEffect: jest.fn(),
  useRef: (current: unknown) => ({ current }),
}));
jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  Circle: 'Circle',
  Group: 'Group',
  LinearGradient: 'LinearGradient',
  Path: 'Path',
  Shadow: 'Shadow',
  mix: jest.fn(),
  vec: (x: number, y: number) => ({ x, y }),
}));
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'Reanimated.View' },
  cancelAnimation: jest.fn(),
  runOnJS: (callback: unknown) => callback,
  // Runs once, so the dot renders in the state isActive has.
  useAnimatedReaction: (
    prepare: () => unknown,
    react: (value: unknown) => void
  ) => react(prepare()),
  useDerivedValue: (compute: () => unknown) => ({
    get value() {
      return compute();
    },
  }),
  useSharedValue: (value: unknown) => ({ value }),
  withDelay: jest.fn(),
  withRepeat: jest.fn(),
  withSequence: jest.fn(),
  withSpring: (value: unknown) => value,
  withTiming: jest.fn(),
}));
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: 'GestureDetector',
}));
jest.mock('../hooks/usePanGesture', () => ({
  usePanGesture: () => ({
    gesture: {},
    isActive: { value: false },
    x: { value: 0 },
  }),
}));
jest.mock('../utils/toSkPath', () => ({
  toSkPath: (path: unknown) => (Array.isArray(path) ? 'straightLine' : path),
}));
jest.mock('../core/CreateGraphPath', () => ({
  createGraphPath: () => 'linePath',
  createGraphPathWithGradient: () => ({
    path: 'linePath',
    gradientPath: 'fillPath',
  }),
  getGraphPathRange: () => ({}),
  getPointsInRange: (points: unknown) => points,
  getXInRange: () => 0,
  hasDrawableArea: () => true,
}));

import { AnimatedLineGraph } from '../AnimatedLineGraph';
import { SelectionDot } from '../SelectionDot';

type Element = React.ReactElement<Record<string, unknown>>;

const points = [
  { value: 1, date: new Date('2026-01-01T00:00:00.000Z') },
  { value: 2, date: new Date('2026-01-02T00:00:00.000Z') },
];
const dotProps = {
  isActive: { value: false },
  color: '#4484B2',
  lineThickness: 3,
  circleX: { value: 0 },
  circleY: { value: 0 },
} as unknown as SelectionDotProps; // Plain objects stand in for SharedValues.

function findElements(
  node: React.ReactNode,
  isMatch: (element: Element) => boolean
): Element[] {
  if (!React.isValidElement<Record<string, unknown>>(node)) return [];
  const matches = isMatch(node) ? [node] : [];
  const children = React.Children.toArray(
    node.props.children as React.ReactNode
  );
  return matches.concat(
    children.flatMap((child) => findElements(child, isMatch))
  );
}

function renderDot(
  Dot: React.ComponentType<SelectionDotProps>,
  selectionDotShadowColor?: string
): { graph: Element; dot: Element | undefined } {
  const graph = AnimatedLineGraph({
    points,
    color: '#4484B2',
    selectionDotShadowColor,
    SelectionDot: Dot,
  }) as Element;
  const dot = findElements(graph, (node) => node.type === Dot)[0];
  return { graph, dot };
}

function getCircleProps(
  props: React.ComponentProps<typeof SelectionDot>
): Record<string, unknown>[] {
  return findElements(
    SelectionDot(props),
    (node) => node.type === 'Circle'
  ).map((node) => node.props);
}

function getHaloColor(props: SelectionDotProps): unknown {
  const halo = findElements(
    SelectionDot(props),
    (node) => node.type === 'Circle'
  )[0];
  return halo?.props.color;
}

describe('selectionDotShadowColor', () => {
  it('reaches the built-in dot without being forwarded to the view', () => {
    const { graph, dot } = renderDot(SelectionDot, '#ff0000');

    expect(graph.props).not.toHaveProperty('selectionDotShadowColor');
    expect(dot?.props.shadowColor).toBe('#ff0000');
  });

  it('reaches a custom SelectionDot as shadowColor', () => {
    function CustomSelectionDot(_props: SelectionDotProps): null {
      return null;
    }
    const { dot } = renderDot(CustomSelectionDot, '#ff0000');

    expect(dot?.props.shadowColor).toBe('#ff0000');
  });

  it('colors the built-in halo', () => {
    const props = { ...dotProps, shadowColor: '#ff0000' };

    expect(getHaloColor(props)).toBe('#ff0000');
  });

  it('keeps the default halo color without it', () => {
    expect(getHaloColor(dotProps)).toBe('#333333');
  });
});

describe('built-in dot style', () => {
  const activeDot = {
    ...dotProps,
    isActive: { value: true },
  } as unknown as SelectionDotProps;

  it('keeps its size and halo without style props', () => {
    const [halo, dot] = getCircleProps(activeDot);

    expect(halo).toMatchObject({ opacity: 0.05, r: { value: 30 } });
    expect(dot).toMatchObject({ r: { value: 5 } });
  });

  it('scales the halo with the radius', () => {
    const [halo, dot] = getCircleProps({ ...activeDot, radius: 8 });

    expect(halo).toMatchObject({ r: { value: 48 } });
    expect(dot).toMatchObject({ r: { value: 8 } });
  });

  it('takes its own halo radius and opacity', () => {
    const [halo] = getCircleProps({
      ...activeDot,
      haloRadius: 12,
      haloOpacity: 0.3,
    });

    expect(halo).toMatchObject({ opacity: 0.3, r: { value: 12 } });
  });
});
