import React, { useLayoutEffect, useRef } from 'react';
import { AnimationFrameScheduler } from 'nitro-ui-core';
import { Circle, DropShadow, Group, useNode } from 'nitro-ui-tgfx';
import { CIRCLE_RADIUS, CIRCLE_RADIUS_MULTIPLIER } from './core/SelectionDot';
import { getSpringProgress, runFrames } from './animation';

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
}: SelectionDotProps): React.ReactElement {
  const halo = useNode();
  const dot = useNode();
  const target = isActive ? CIRCLE_RADIUS : 0;
  // The radius drawn last, which the next spring starts from.
  const radius = useRef(target);

  // A layout effect writes the spring's first frame in the same task as the commit that draws the target.
  useLayoutEffect(() => {
    const from = radius.current;
    const draw = (progress: number): void => {
      radius.current = from + (target - from) * progress;
      dot.set({ r: radius.current });
      halo.set({ r: radius.current * CIRCLE_RADIUS_MULTIPLIER });
    };
    if (from === target) return;
    draw(0);
    return runFrames(new AnimationFrameScheduler(), (elapsed) => {
      const progress = getSpringProgress(elapsed);
      draw(progress);
      return progress < 1;
    });
  }, [dot, halo, target]);

  return (
    <Group>
      <Circle
        ref={halo}
        opacity={0.05}
        cx={0}
        cy={0}
        r={target * CIRCLE_RADIUS_MULTIPLIER}
        color={shadowColor}
      />
      <Circle ref={dot} cx={0} cy={0} r={target} color={color}>
        <DropShadow dx={0} dy={0} color="rgba(0,0,0,0.5)" blur={4} />
      </Circle>
    </Group>
  );
}
