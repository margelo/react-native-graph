import React from 'react';
import type { LayoutChangeEvent, ViewProps } from 'react-native';
import { View } from 'react-native';

// Components are called as plain functions. useState keeps its values between
// calls, so a render after onLayout sees what the layout event stored.
const mockState: unknown[] = [];
let mockStateIndex = 0;
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: (initial: unknown) => {
    const index = mockStateIndex++;
    if (!(index in mockState)) mockState[index] = initial;
    const setState = (value: unknown) => {
      mockState[index] = value;
    };
    return [mockState[index], setState];
  },
  useMemo: (factory: () => unknown) => factory(),
  useCallback: (callback: unknown) => callback,
}));
jest.mock('@shopify/react-native-skia', () => ({
  Canvas: 'Canvas',
  LinearGradient: 'LinearGradient',
  Path: 'Path',
  vec: (x: number, y: number) => ({ x, y }),
}));
jest.mock('react-native-reanimated', () => ({}));
jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('../utils/toSkPath', () => ({
  toSkPath: (path: unknown) => path,
}));
jest.mock('../core/CreateGraphPath', () => ({
  ...jest.requireActual('../core/CreateGraphPath'),
  createGraphPath: jest.fn(() => 'linePath'),
  createGraphPathWithGradient: () => ({
    path: 'linePath',
    gradientPath: 'fillPath',
  }),
}));

import { createGraphPath } from '../core/CreateGraphPath';
import { AnimatedLineGraph } from '../AnimatedLineGraph';
import { LineGraph } from '../LineGraph';
import { StaticLineGraph } from '../StaticLineGraph';
import type { StaticLineGraphProps } from '../LineGraphProps';

const points = [
  { value: 1, date: new Date('2026-01-01T00:00:00.000Z') },
  { value: 2, date: new Date('2026-01-02T00:00:00.000Z') },
];

function renderStaticLineGraph(
  props: StaticLineGraphProps
): React.ReactElement<ViewProps> {
  mockStateIndex = 0;
  return StaticLineGraph(props) as React.ReactElement<ViewProps>;
}

function getLastCanvasSize(): { width: number; height: number } {
  const { canvasWidth, canvasHeight } = jest
    .mocked(createGraphPath)
    .mock.calls.at(-1)![0];
  return { width: canvasWidth, height: canvasHeight };
}

beforeEach(() => {
  mockState.length = 0;
  jest.clearAllMocks();
});

describe('StaticLineGraph', () => {
  it('draws at the measured size and calls the caller onLayout', () => {
    const onLayout = jest.fn();
    const props = { points, color: '#4484B2', onLayout };
    const event = {
      nativeEvent: { layout: { x: 0, y: 0, width: 100.4, height: 49.6 } },
    } as LayoutChangeEvent;

    const unmeasured = renderStaticLineGraph(props);
    expect(unmeasured.type).toBe(View);
    expect(getLastCanvasSize()).toEqual({ width: 0, height: 0 });

    unmeasured.props.onLayout?.(event);
    renderStaticLineGraph(props);

    expect(onLayout).toHaveBeenCalledTimes(1);
    expect(onLayout).toHaveBeenCalledWith(event);
    expect(getLastCanvasSize()).toEqual({ width: 100, height: 50 });
  });

  it('measures its layout without a caller onLayout', () => {
    const props = { points, color: '#4484B2' };
    const event = {
      nativeEvent: { layout: { x: 0, y: 0, width: 80, height: 40 } },
    } as LayoutChangeEvent;

    renderStaticLineGraph(props).props.onLayout?.(event);
    renderStaticLineGraph(props);

    expect(getLastCanvasSize()).toEqual({ width: 80, height: 40 });
  });

  it.each([undefined, 'linear'] as const)(
    'builds the path with curve=%s and does not forward it',
    (curve) => {
      const element = renderStaticLineGraph({
        points,
        color: '#4484B2',
        curve,
      });

      expect(jest.mocked(createGraphPath).mock.calls.at(-1)![0].curve).toBe(
        curve ?? 'bezier'
      );
      expect(element.props).not.toHaveProperty('curve');
    }
  );

  it('does not forward gradientFillColors to the view', () => {
    const element = renderStaticLineGraph({
      points,
      color: '#4484B2',
      gradientFillColors: ['#ff000088', '#ff000000'],
    });

    expect(element.props).not.toHaveProperty('gradientFillColors');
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
