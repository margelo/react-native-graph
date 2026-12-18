import { useMemo } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

// Gesture Handler 3 exports `PanGesture` as its hook type and renames the
// builder to `LegacyPanGesture`, so infer the builder type for both majors.
export type PanGesture = ReturnType<typeof Gesture.Pan>;

interface Config {
  enabled: boolean;
  holdDuration: number;
  horizontalSlop?: number;
}

interface Result {
  x: SharedValue<number>;
  y: SharedValue<number>;
  isActive: SharedValue<boolean>;
  gesture: PanGesture;
}

export function usePanGesture({
  enabled,
  holdDuration = 300,
  horizontalSlop,
}: Config): Result {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const isPanGestureActive = useSharedValue(false);

  const panGesture = useMemo(
    () =>
      activatePanGesture(
        // Keep the callbacks chained on Gesture.Pan() so the worklets Babel
        // plugin turns them into UI-thread worklets.
        Gesture.Pan()
          .enabled(enabled)
          .onChange((e) => {
            x.value = e.x;
            y.value = e.y;
          })
          .onStart((e) => {
            x.value = e.x;
            y.value = e.y;
            isPanGestureActive.value = true;
          })
          .onEnd(() => {
            isPanGestureActive.value = false;
          })
          // `onEnd` does not fire when the gesture is cancelled or interrupted
          // (e.g. a parent ScrollView/FlatList takes over the pan). `onFinalize`
          // always runs, so reset here too — otherwise `isActive` stays `true` and
          // the selection dot / scrub stays stuck visible after the finger lifts.
          .onFinalize(() => {
            isPanGestureActive.value = false;
          }),
        { holdDuration, horizontalSlop }
      ),
    [enabled, holdDuration, horizontalSlop, isPanGestureActive, x, y]
  );

  return useMemo(
    () => ({
      gesture: panGesture,
      isActive: isPanGestureActive,
      x: x,
      y: y,
    }),
    [isPanGestureActive, panGesture, x, y]
  );
}

export function activatePanGesture(
  gesture: PanGesture,
  { holdDuration, horizontalSlop }: Omit<Config, 'enabled'>
): PanGesture {
  if (horizontalSlop == null)
    return gesture.activateAfterLongPress(holdDuration);

  // Failing on vertical movement first lets a parent vertical ScrollView take over.
  return gesture
    .activeOffsetX([-horizontalSlop, horizontalSlop])
    .failOffsetY([-horizontalSlop, horizontalSlop]);
}
