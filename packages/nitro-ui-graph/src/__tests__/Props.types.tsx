// Type-level checks: compile with the NitroUI example's TypeScript setup.
import React from 'react';
import { Circle } from 'nitro-ui-tgfx';
import { LineGraph } from '../index';
import type { LineGraphProps, SelectionDotProps } from '../index';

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
// The layout type stays NitroUI's own; the graph sizes itself from its numeric keys only.
export const laidOutGraph = (
  <LineGraph {...props} layout={{ width: '100%', marginHorizontal: 16 }} />
);

function print(): void {}

// Scrubbing needs touch locations from margelo/nitro-ui#1108, so the graph takes no props for it yet.
// @ts-expect-error
export const panGraph = <LineGraph {...props} enablePanGesture />;
// @ts-expect-error
export const dotGraph = <LineGraph {...props} SelectionDot={CustomDot} />;
// @ts-expect-error
export const callbackGraph = <LineGraph {...props} onGestureEnd={print} />;

// A custom dot gets plain values and draws around (0, 0).
export function CustomDot({
  isActive,
  color,
  lineThickness,
}: SelectionDotProps): React.ReactElement {
  return (
    <Circle
      cx={0}
      cy={0}
      r={lineThickness * 2}
      color={color}
      visible={isActive}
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
