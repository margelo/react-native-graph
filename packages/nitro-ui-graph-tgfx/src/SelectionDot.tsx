import React from 'react';
import { Circle, DropShadow, Group } from 'nitro-ui-tgfx';
import { CIRCLE_RADIUS, CIRCLE_RADIUS_MULTIPLIER } from './core/SelectionDot';

/**
 * Props of the dot that marks the selected point while the user scrubs the
 * graph. The graph moves the dot to the selected point through a `<Group>`
 * transform, without a React render, so draw it centered on (0, 0).
 */
export interface SelectionDotProps {
  /** Whether the user is scrubbing the graph. */
  isActive: boolean;
  /** Color of the graph line. */
  color: string;
  /** Width of the graph line. */
  lineThickness: number;
}

export function SelectionDot({
  isActive,
  color,
}: SelectionDotProps): React.ReactElement {
  return (
    <Group visible={isActive}>
      <Circle
        opacity={0.05}
        cx={0}
        cy={0}
        r={CIRCLE_RADIUS * CIRCLE_RADIUS_MULTIPLIER}
        color="#333333"
      />
      <Circle cx={0} cy={0} r={CIRCLE_RADIUS} color={color}>
        <DropShadow dx={0} dy={0} color="rgba(0,0,0,0.5)" blur={4} />
      </Circle>
    </Group>
  );
}
