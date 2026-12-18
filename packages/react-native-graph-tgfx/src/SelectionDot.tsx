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
import { CIRCLE_RADIUS, CIRCLE_RADIUS_MULTIPLIER } from './core/SelectionDot';

export { CIRCLE_RADIUS, CIRCLE_RADIUS_MULTIPLIER };

export function SelectionDot(props: SelectionDotProps): React.ReactElement {
  const {
    isActive,
    color,
    circleX,
    circleY,
    shadowColor = '#333333',
  }: SelectionDotProps & { shadowColor?: string } = props;
  const circleRadius = useSharedValue(0);
  const circleStrokeRadius = useDerivedValue(
    () => circleRadius.value * CIRCLE_RADIUS_MULTIPLIER,
    [circleRadius]
  );

  const setIsActive = useCallback(
    (active: boolean) => {
      circleRadius.value = withSpring(active ? CIRCLE_RADIUS : 0, {
        mass: 1,
        stiffness: 1000,
        damping: 50,
        velocity: 0,
      });
    },
    [circleRadius]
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
        opacity={0.05}
        cx={circleX}
        cy={circleY}
        r={circleStrokeRadius}
        color={shadowColor}
      />
      <Circle cx={circleX} cy={circleY} r={circleRadius} color={color}>
        <DropShadow dx={0} dy={0} color="rgba(0,0,0,0.5)" blur={toPixels(4)} />
      </Circle>
    </Group>
  );
}
