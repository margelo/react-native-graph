import React, { useLayoutEffect, useRef } from 'react';
import { AnimationFrameScheduler } from 'nitro-ui-core';
import { Circle, DropShadow, Group, useNode } from 'nitro-ui-tgfx';
import { getPulseProgress, runFrames, springRadius } from './animation';
import type { IndicatorStyleProps } from './core/GraphProps';
import {
  INDICATOR_BORDER_WIDTH,
  INDICATOR_PULSE_GROWTH,
  INDICATOR_PULSE_OPACITY,
  INDICATOR_RADIUS,
} from './core/Indicator';

/**
 * Props of the indicator at the last point. The graph moves it to the point
 * through a `<Group>` transform, so draw it centered on (0, 0).
 */
export interface IndicatorProps {
  /**
   * Whether the indicator shows. `false` while the selection dot shows: while the
   * user scrubs the graph, and while `persistSelectedDot` keeps the dot.
   */
  isActive: boolean;
  /** The graph's `indicatorPulsating`. */
  isPulsating: boolean;
  /** Color of the graph line. */
  color: string;
  /** Width of the graph line. */
  lineThickness: number;
}

export function Indicator({
  isActive,
  isPulsating,
  color,
  radius = INDICATOR_RADIUS,
  borderColor = '#ffffff',
  borderWidth = INDICATOR_BORDER_WIDTH,
  shadowColor = 'rgba(0,0,0,0.2)',
  pulseColor,
}: IndicatorProps & IndicatorStyleProps): React.ReactElement {
  const pulseNode = useNode();
  const borderNode = useNode();
  const dotNode = useNode();
  const outerRadius = radius + borderWidth;
  const pulseOpacity = pulseColor == null ? INDICATOR_PULSE_OPACITY : 1;
  const target = isActive ? 1 : 0;
  // The values drawn last. Each render draws them too, because a React commit overrides the
  // nodes' written values.
  const scale = useRef(target);
  const pulse = useRef(0);

  const getPulse = (): { r: number; opacity: number } => {
    if (!isActive) return { r: 0, opacity: 0 };
    return {
      r: outerRadius + INDICATOR_PULSE_GROWTH * pulse.current,
      opacity: pulseOpacity * (1 - pulse.current),
    };
  };
  // The pulse calls the latest render's function, so a new style doesn't restart it.
  const latestGetPulse = useRef(getPulse);
  useLayoutEffect(() => {
    latestGetPulse.current = getPulse;
  });

  useLayoutEffect(() => {
    const from = scale.current;
    if (from === target) return;
    return springRadius(
      new AnimationFrameScheduler(),
      from,
      target,
      (value) => {
        scale.current = value;
        dotNode.set({ r: radius * value });
        borderNode.set({ r: outerRadius * value });
      }
    );
  }, [borderNode, dotNode, outerRadius, radius, target]);

  useLayoutEffect(() => {
    if (!isActive || !isPulsating) return;
    const stop = runFrames(new AnimationFrameScheduler(), (elapsed) => {
      pulse.current = getPulseProgress(elapsed);
      pulseNode.set(latestGetPulse.current());
      return true;
    });
    return () => {
      stop();
      pulse.current = 0;
    };
  }, [isActive, isPulsating, pulseNode]);

  return (
    <Group>
      {isPulsating && (
        <Circle
          ref={pulseNode}
          cx={0}
          cy={0}
          color={pulseColor ?? color}
          {...getPulse()}
        />
      )}
      <Circle
        ref={borderNode}
        cx={0}
        cy={0}
        r={outerRadius * scale.current}
        color={borderColor}
      >
        <DropShadow dx={2} dy={2} color={shadowColor} blur={4} />
      </Circle>
      <Circle
        ref={dotNode}
        cx={0}
        cy={0}
        r={radius * scale.current}
        color={color}
      />
    </Group>
  );
}
