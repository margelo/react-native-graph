import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  GestureRecognizerState,
  LongPressGestureRecognizer,
  PanGestureRecognizer,
} from 'nitro-ui-renderer';
import type { ViewSpec } from 'nitro-ui-renderer';

export interface PanGestureHandlers {
  /** The finger's x in the view the gesture is attached to, once the gesture starts. */
  onStart: (x: number) => void;
  onMove: (x: number) => void;
  /** Runs when the gesture ends, is cancelled or fails, also when it never started. */
  onEnd: () => void;
}

interface Config {
  enabled: boolean;
  /** Milliseconds to hold before the gesture starts. */
  holdDuration: number;
  /** Starts on a mostly horizontal drag instead of a hold. */
  horizontalSlop: number | undefined;
}

/** The recognizer that scrubs the graph, for the view's `gestureRecognizers`, or undefined while disabled. */
export function usePanGesture(
  { enabled, holdDuration, horizontalSlop }: Config,
  handlers: PanGestureHandlers
): PanGestureRecognizer | LongPressGestureRecognizer | undefined {
  const handlersRef = useRef(handlers);
  useLayoutEffect(() => {
    handlersRef.current = handlers;
  });

  const recognizer = useMemo(() => {
    const report = (
      gesture: PanGestureRecognizer | LongPressGestureRecognizer,
      view: ViewSpec
    ): void => {
      const { onStart, onMove, onEnd } = handlersRef.current;
      switch (gesture.state) {
        case GestureRecognizerState.Began:
          onStart(gesture.location(view).x);
          break;
        case GestureRecognizerState.Changed:
          onMove(gesture.location(view).x);
          break;
        case GestureRecognizerState.Ended:
        case GestureRecognizerState.Cancelled:
        case GestureRecognizerState.Failed:
          onEnd();
          break;
      }
    };

    if (horizontalSlop == null) {
      // A long press keeps reporting the finger as it moves once it begins.
      const press = new LongPressGestureRecognizer();
      press.minimumPressDuration = holdDuration / 1000;
      press.onLongPress = report;
      return press;
    }

    // NitroUI starts a pan at the platform's touch slop. Taking only mostly horizontal drags
    // leaves vertical ones to a parent scroll view.
    const pan = new PanGestureRecognizer();
    pan.gestureRecognizerShouldBegin = (gesture, view) => {
      const { x, y } = gesture.translation(view);
      return Math.abs(x) > Math.abs(y);
    };
    pan.onPan = report;
    return pan;
  }, [holdDuration, horizontalSlop]);

  return enabled ? recognizer : undefined;
}
