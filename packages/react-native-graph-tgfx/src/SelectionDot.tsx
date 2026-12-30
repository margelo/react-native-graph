import React, { useCallback } from 'react';
import {
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  withSpring,
  useDerivedValue,
} from 'react-native-reanimated';
import { Circle, DropShadow, Group } from 'react-native-tgfx';
import type { SelectionDotProps } from './LineGraphProps';
import { toPixels } from './utils/toPixels';
import type { SelectionDotStyleProps } from './core/GraphProps';
import {
  CIRCLE_RADIUS,
  CIRCLE_RADIUS_MULTIPLIER,
  DOT_SHADOW_COLOR,
  HALO_OPACITY,
} from './core/SelectionDot';

export { CIRCLE_RADIUS, CIRCLE_RADIUS_MULTIPLIER };

export function SelectionDot({
  isActive,
  color,
  circleX,
  circleY,
  shadowColor = '#333333',
  radius = CIRCLE_RADIUS,
  haloRadius = radius * CIRCLE_RADIUS_MULTIPLIER,
  haloOpacity = HALO_OPACITY,
  dotShadowColor = DOT_SHADOW_COLOR,
}: SelectionDotProps & SelectionDotStyleProps): React.ReactElement {
  // 0 while the dot hides and 1 while it shows.
  const scale = useSharedValue(0);
  const circleRadius = useDerivedValue(
    () => radius * scale.value,
    [radius, scale]
  );
  const circleStrokeRadius = useDerivedValue(
    () => haloRadius * scale.value,
    [haloRadius, scale]
  );

  const setIsActive = useCallback(
    (active: boolean) => {
      scale.value = withSpring(active ? 1 : 0, {
        mass: 1,
        stiffness: 1000,
        damping: 50,
        velocity: 0,
      });
    },
    [scale]
  );

  useAnimatedReaction(
    () => isActive.value,
    (active) => {
      runOnJS(setIsActive)(active);
    },
    [isActive, setIsActive]
  );

  return (
    <Group>
      <Circle
        opacity={haloOpacity}
        cx={circleX}
        cy={circleY}
        r={circleStrokeRadius}
        color={shadowColor}
      />
      <Circle cx={circleX} cy={circleY} r={circleRadius} color={color}>
        <DropShadow dx={0} dy={0} color={dotShadowColor} blur={toPixels(4)} />
      </Circle>
    </Group>
  );
}
