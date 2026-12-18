/**
 * The custom SelectionDot from CustomSelectionDot.tsx, drawn with
 * react-native-tgfx for react-native-graph-tgfx's canvas.
 */
import React, { useCallback } from 'react';
import {
  runOnJS,
  useAnimatedReaction,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import { Circle } from 'react-native-tgfx';
import type { SelectionDotProps } from 'react-native-graph-tgfx';

export function SelectionDot({
  isActive,
  color,
  circleX,
  circleY,
}: SelectionDotProps): React.ReactElement {
  const circleRadius = useSharedValue(0);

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

  return <Circle cx={circleX} cy={circleY} r={circleRadius} color={color} />;
}
