import React, { useEffect, useMemo } from 'react';
import {
  cancelAnimation,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Circle, DropShadow, Group } from 'react-native-tgfx';
import type { IndicatorStyleProps } from './core/GraphProps';
import {
  INDICATOR_BORDER_WIDTH,
  INDICATOR_PULSE_GROWTH,
  INDICATOR_PULSE_OPACITY,
  INDICATOR_RADIUS,
} from './core/Indicator';
import type { IndicatorProps } from './LineGraphProps';
import { getColorWithAlpha } from './utils/getColorWithAlpha';
import { toPixels } from './utils/toPixels';

const SPRING = { mass: 1, stiffness: 1000, damping: 50, velocity: 0 };

export function Indicator({
  isActive,
  isPulsating,
  color,
  circleX,
  circleY,
  radius = INDICATOR_RADIUS,
  borderColor = '#ffffff',
  borderWidth = INDICATOR_BORDER_WIDTH,
  shadowColor = 'rgba(0,0,0,0.2)',
  pulseColor,
}: IndicatorProps & IndicatorStyleProps): React.ReactElement {
  const outerRadius = radius + borderWidth;
  const defaultPulseColor = useMemo(
    () => getColorWithAlpha(color, INDICATOR_PULSE_OPACITY),
    [color]
  );

  // 1 while the indicator shows and 0 while it hides.
  const scale = useSharedValue(1);
  const dotRadius = useDerivedValue(
    () => radius * scale.value,
    [radius, scale]
  );
  const borderRadius = useDerivedValue(
    () => outerRadius * scale.value,
    [outerRadius, scale]
  );

  const pulse = useSharedValue(0);
  const pulseRadius = useDerivedValue(
    () =>
      isActive.value ? outerRadius + INDICATOR_PULSE_GROWTH * pulse.value : 0,
    [isActive, outerRadius, pulse]
  );
  const pulseOpacity = useDerivedValue(
    () => (isActive.value ? 1 - pulse.value : 0),
    [isActive, pulse]
  );

  useAnimatedReaction(
    () => isActive.value,
    (active, previous) => {
      const target = active ? 1 : 0;
      scale.value = previous == null ? target : withSpring(target, SPRING);
    },
    [isActive, scale]
  );

  useAnimatedReaction(
    () => isPulsating && isActive.value,
    (shouldPulsate) => {
      cancelAnimation(pulse);
      pulse.value = 0;
      if (!shouldPulsate) return;

      pulse.value = withRepeat(
        withDelay(
          1000,
          withSequence(
            withTiming(1, { duration: 1100 }),
            withTiming(0, { duration: 0 }), // revert to 0
            withTiming(0, { duration: 1200 }), // delay between pulses
            withTiming(1, { duration: 1100 }),
            withTiming(1, { duration: 2000 }) // delay after both pulses
          )
        ),
        -1
      );
    },
    [isActive, isPulsating, pulse]
  );

  useEffect(() => () => cancelAnimation(pulse), [pulse]);

  return (
    <Group>
      {isPulsating && (
        <Circle
          cx={circleX}
          cy={circleY}
          r={pulseRadius}
          opacity={pulseOpacity}
          color={pulseColor ?? defaultPulseColor}
        />
      )}
      <Circle cx={circleX} cy={circleY} r={borderRadius} color={borderColor}>
        <DropShadow
          dx={toPixels(2)}
          dy={toPixels(2)}
          color={shadowColor}
          blur={toPixels(4)}
        />
      </Circle>
      <Circle cx={circleX} cy={circleY} r={dotRadius} color={color} />
    </Group>
  );
}
