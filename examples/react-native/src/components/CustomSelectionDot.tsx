/**
 * An example for a custom SelectionDot component.
 *
 * Usage:
 *
 * ```jsx
 * <LineGraph
 *   points={priceHistory}
 *   animated={true}
 *   enablePanGesture={true}
 *   SelectionDot={CustomSelectionDot}
 * />
 * ```
 *
 * This example draws a flat dot, with a halo in the graph's
 * `selectionDotShadowColor` when one is set.
 */
import React, { useCallback } from 'react';
import {
  runOnJS,
  useAnimatedReaction,
  withSpring,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { Circle, Group } from '@shopify/react-native-skia';
import type { SelectionDotProps } from 'react-native-graph';

export function SelectionDot({
  isActive,
  color,
  circleX,
  circleY,
  shadowColor,
}: SelectionDotProps): React.ReactElement {
  const circleRadius = useSharedValue(0);
  const haloRadius = useDerivedValue(() => circleRadius.value * 3);

  const setIsActive = useCallback(
    (active: boolean) => {
      circleRadius.value = withSpring(active ? 5 : 0, {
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
      {shadowColor != null && (
        <Circle
          cx={circleX}
          cy={circleY}
          r={haloRadius}
          color={shadowColor}
          opacity={0.2}
        />
      )}
      <Circle cx={circleX} cy={circleY} r={circleRadius} color={color} />
    </Group>
  );
}
