import React, { useLayoutEffect, useRef } from 'react';
import { AnimationFrameScheduler } from 'nitro-ui-core';
import { Circle, DropShadow, Group, useNode } from 'nitro-ui-tgfx';
import type { SelectionDotStyleProps } from './core/GraphProps';
import {
  CIRCLE_RADIUS,
  CIRCLE_RADIUS_MULTIPLIER,
  DOT_SHADOW_COLOR,
  HALO_OPACITY,
} from './core/SelectionDot';
import { springRadius } from './animation';

/**
 * Props of the dot that marks the selected point while the user scrubs the
 * graph. The graph moves the dot to the selected point through a `<Group>`
 * transform, without a React render, so draw it centered on (0, 0).
 */
export interface SelectionDotProps {
  /**
   * Whether the dot shows: while the user scrubs the graph, and while
   * `persistSelectedDot` keeps it after the gesture.
   */
  isActive: boolean;
  /** Color of the graph line. */
  color: string;
  /** Width of the graph line. */
  lineThickness: number;
  /**
   * Color of the halo around the selection dot, from `selectionDotShadowColor`.
   * `undefined` when the graph has no `selectionDotShadowColor`.
   */
  shadowColor?: string;
}

export function SelectionDot({
  isActive,
  color,
  shadowColor = '#333333',
  radius = CIRCLE_RADIUS,
  haloRadius = radius * CIRCLE_RADIUS_MULTIPLIER,
  haloOpacity = HALO_OPACITY,
  dotShadowColor = DOT_SHADOW_COLOR,
}: SelectionDotProps & SelectionDotStyleProps): React.ReactElement {
  const halo = useNode();
  const dot = useNode();
  const target = isActive ? 1 : 0;
  // The scale drawn last, which the next spring starts from.
  const scale = useRef(target);

  // A layout effect writes the spring's first frame in the same task as the commit that draws the target.
  useLayoutEffect(() => {
    const from = scale.current;
    if (from === target) return;
    const draw = (value: number): void => {
      scale.current = value;
      dot.set({ r: radius * value });
      halo.set({ r: haloRadius * value });
    };
    draw(from);
    return springRadius(new AnimationFrameScheduler(), from, target, draw);
  }, [dot, halo, haloRadius, radius, target]);

  return (
    <Group>
      <Circle
        ref={halo}
        opacity={haloOpacity}
        cx={0}
        cy={0}
        r={haloRadius * target}
        color={shadowColor}
      />
      <Circle ref={dot} cx={0} cy={0} r={radius * scale.current} color={color}>
        <DropShadow dx={0} dy={0} color={dotShadowColor} blur={4} />
      </Circle>
    </Group>
  );
}
