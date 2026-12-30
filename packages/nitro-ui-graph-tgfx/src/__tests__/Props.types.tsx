// Type-level checks: compile with the NitroUI example's TypeScript setup.
import React from 'react';
import { Circle } from 'nitro-ui-tgfx';
import { getYForValue, Indicator, LineGraph, MultiLineGraph } from '../index';
import type {
  IndicatorProps,
  LineGraphProps,
  LineGraphSeries,
  SelectionDotProps,
} from '../index';

const points = [
  { value: 1, date: new Date('2026-01-01T00:00:00.000Z') },
  { value: 2, date: new Date('2026-01-02T00:00:00.000Z') },
];

const props: LineGraphProps = {
  points,
  range: {
    x: {
      min: new Date('2026-01-01T00:00:00.000Z'),
      max: new Date('2026-01-03T00:00:00.000Z'),
    },
    y: { min: 0, max: 3 },
  },
  color: '#4484B2',
  lineThickness: 2,
  checkExactPoints: false,
  width: 360,
  height: 300,
  gradientFillColors: ['#4484B25D', '#4484B200'],
};

export const graph = <LineGraph {...props} />;
export const animatedGraph = <LineGraph {...props} animated />;
export const linearGraph = <LineGraph {...props} curve="linear" />;
export const animatedLinearGraph = (
  <LineGraph {...props} animated curve="linear" />
);
export const gridGraph = (
  <LineGraph {...props} gridLines={{ horizontal: 4, vertical: 5 }} />
);
export const tickGraph = (
  <LineGraph {...props} tickMarks={[new Date('2026-01-02T00:00:00.000Z')]} />
);
export const multicolorGraph = (
  <LineGraph {...props} lineColors={['#e7716a', '#6a7ee7']} />
);
// @ts-expect-error
export const unknownCurve = <LineGraph {...props} curve="step" />;
// The layout type stays NitroUI's own; the path sizes itself from its numeric keys only.
export const laidOutGraph = (
  <LineGraph {...props} layout={{ width: '100%', marginHorizontal: 16 }} />
);

const series: LineGraphSeries[] = [
  { points, color: '#4484B2' },
  { points, color: '#DA8051', lineThickness: 2, enableFadeInMask: true },
];
export const multiGraph = (
  <MultiLineGraph series={series} width={360} height={300} />
);
export const measuredMultiGraph = (
  <MultiLineGraph series={series} layout={{ flex: 1 }} />
);

// The graph pads by its line thickness, so that is the vertical padding to pass.
export const maxY: number = getYForValue({
  value: 2,
  points,
  range: props.range,
  canvasHeight: 300,
  verticalPadding: 2,
});

function print(): void {}

export const panGraph = (
  <LineGraph
    {...props}
    animated
    enablePanGesture
    panGestureHorizontalSlop={20}
    persistSelectedDot
    onPointSelected={(point) => point.date.getTime()}
    onGestureStart={print}
    onGestureEnd={print}
    enableIndicator
    indicatorPulsating
    enableFadeInMask
    selectionDotShadowColor="#4484B2"
  />
);
export const dotGraph = <LineGraph {...props} SelectionDot={CustomDot} />;
export const dotlessGraph = <LineGraph {...props} SelectionDot={null} />;
export const indicatorGraph = (
  <LineGraph {...props} enableIndicator Indicator={StyledIndicator} />
);
export const sharedValueCallback = (
  <LineGraph
    {...props}
    // @ts-expect-error The graph reports plain points, not shared values.
    onPointSelected={(point: { value: { value: number } }) => point}
  />
);

// A custom dot gets plain values and draws around (0, 0).
export function CustomDot({
  isActive,
  color,
  lineThickness,
  shadowColor,
}: SelectionDotProps): React.ReactElement {
  return (
    <Circle
      cx={0}
      cy={0}
      r={lineThickness * 2}
      color={shadowColor ?? color}
      visible={isActive}
    />
  );
}

// A wrapper restyles the built-in indicator.
export function StyledIndicator(
  indicatorProps: IndicatorProps
): React.ReactElement {
  return (
    <Indicator
      {...indicatorProps}
      radius={4}
      borderColor="#000000"
      borderWidth={1}
      shadowColor="transparent"
      pulseColor="#4484B2"
    />
  );
}

export const sharedValueDot: SelectionDotProps = {
  // @ts-expect-error
  isActive: { value: true },
  color: '#4484B2',
  lineThickness: 3,
};

export const positionedDot: SelectionDotProps = {
  isActive: true,
  color: '#4484B2',
  lineThickness: 3,
  // @ts-expect-error The graph moves the dot, so it gets no position.
  circleX: 0,
};
