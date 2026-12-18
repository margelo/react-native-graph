import React from 'react';
import type { LayoutChangeEvent, ViewProps } from 'react-native';
import { View } from 'react-native';
import type { SelectionDotProps } from '../LineGraphProps';

// Components are called as plain functions, so hooks only need to return their initial values.
// Numeric state starts at 100 so the graphs render as if already measured.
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
  useAnimatedReaction: jest.fn(),
  useDerivedValue: () => ({ value: 0 }),
  useSharedValue: (value: unknown) => ({ value }),
  withDelay: jest.fn(),
  withRepeat: jest.fn(),
  withSequence: jest.fn(),
  withSpring: jest.fn(),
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
jest.mock('../CreateGraphPath', () => ({
  createGraphPath: () => 'linePath',
  createGraphPathWithGradient: () => ({
    path: 'linePath',
    gradientPath: 'fillPath',
  }),
  getGraphPathRange: () => ({}),
  getPointsInRange: (points: unknown) => points,
  getXInRange: () => 0,
  hasDrawableArea: () => true,
  makePathBuilder: () => ({
    moveTo: jest.fn(),
    cubicTo: jest.fn(),
    build: () => 'straightLine',
  }),
}));

import { AnimatedLineGraph } from '../AnimatedLineGraph';
import { LineGraph } from '../LineGraph';
import { SelectionDot } from '../SelectionDot';
import { StaticLineGraph } from '../StaticLineGraph';

const points = [
  { value: 1, date: new Date('2026-01-01T00:00:00.000Z') },
  { value: 2, date: new Date('2026-01-02T00:00:00.000Z') },
];
const fillColors = ['#ff000088', '#ff000000'];

function findElements(
  node: React.ReactNode,
  isMatch: (element: React.ReactElement<Record<string, unknown>>) => boolean
): React.ReactElement<Record<string, unknown>>[] {
  if (!React.isValidElement<Record<string, unknown>>(node)) return [];
  const matches = isMatch(node) ? [node] : [];
  const children = React.Children.toArray(
    node.props.children as React.ReactNode
  );
  return matches.concat(
    children.flatMap((child) => findElements(child, isMatch))
  );
}

describe('StaticLineGraph', () => {
  it('calls the caller onLayout', () => {
    const onLayout = jest.fn();
    const element = StaticLineGraph({
      points,
      color: '#4484B2',
      onLayout,
    }) as React.ReactElement<ViewProps>;
    const event = {
      nativeEvent: { layout: { x: 0, y: 0, width: 100, height: 50 } },
    } as LayoutChangeEvent;

    element.props.onLayout?.(event);

    expect(element.type).toBe(View);
    expect(onLayout).toHaveBeenCalledWith(event);
  });

  it('draws gradientFillColors without forwarding them to the view', () => {
    const element = StaticLineGraph({
      points,
      color: '#4484B2',
      gradientFillColors: fillColors,
    });
    const paths = findElements(element, (node) => node.type === 'Path');
    const fillGradient = findElements(
      paths[0],
      (node) => node.type === 'LinearGradient'
    )[0];

    expect(element.props).not.toHaveProperty('gradientFillColors');
    expect(paths.map((path) => path.props.path)).toEqual([
      'fillPath',
      'linePath',
    ]);
    expect(fillGradient?.props.colors).toBe(fillColors);
  });

  it('draws no fill without gradientFillColors or points', () => {
    const withoutColors = StaticLineGraph({ points, color: '#4484B2' });
    const withoutPoints = StaticLineGraph({
      points: [],
      color: '#4484B2',
      gradientFillColors: fillColors,
    });
    const getPaths = (element: React.ReactElement) =>
      findElements(element, (node) => node.type === 'Path').map(
        (path) => path.props.path
      );

    expect(getPaths(withoutColors)).toEqual(['linePath']);
    expect(getPaths(withoutPoints)).not.toContain('fillPath');
  });
});

describe('AnimatedLineGraph', () => {
  it('passes selectionDotShadowColor to the dot without forwarding it to the view', () => {
    function CustomSelectionDot(_props: SelectionDotProps): null {
      return null;
    }
    const element = AnimatedLineGraph({
      points,
      color: '#4484B2',
      selectionDotShadowColor: '#ff0000',
      SelectionDot: CustomSelectionDot,
    });
    const dot = findElements(
      element,
      (node) => node.type === CustomSelectionDot
    )[0];

    expect(element.props).not.toHaveProperty('selectionDotShadowColor');
    expect(dot?.props.shadowColor).toBe('#ff0000');
  });
});

describe('SelectionDot', () => {
  const dotProps = {
    isActive: { value: false },
    color: '#4484B2',
    lineThickness: 3,
    circleX: { value: 0 },
    circleY: { value: 0 },
  } as unknown as SelectionDotProps; // Plain objects stand in for SharedValues.

  function getHaloColor(props: SelectionDotProps): unknown {
    const halo = findElements(
      SelectionDot(props),
      (node) => node.type === 'Circle'
    )[0];
    return halo?.props.color;
  }

  it('colors the halo with shadowColor', () => {
    expect(getHaloColor({ ...dotProps, shadowColor: '#ff0000' })).toBe(
      '#ff0000'
    );
  });

  it('keeps the default halo color without shadowColor', () => {
    expect(getHaloColor(dotProps)).toBe('#333333');
  });
});

describe('LineGraph', () => {
  // React.memo keeps the wrapped function on `type`.
  const renderLineGraph = (
    LineGraph as unknown as {
      type: (
        props: React.ComponentProps<typeof LineGraph>
      ) => React.ReactElement;
    }
  ).type;

  it.each([true, false])('does not forward animated=%s', (animated) => {
    const element = renderLineGraph({ points, color: '#4484B2', animated });

    expect(element.type).toBe(animated ? AnimatedLineGraph : StaticLineGraph);
    expect(element.props).not.toHaveProperty('animated');
  });
});
