import React, { useMemo } from 'react';
import { Path } from '@shopify/react-native-skia';
import type { GraphXRange } from './core/CreateGraphPath';
import {
  createTickMarksPath,
  getTickMarkXs,
  TICK_MARK_OPACITY,
  TICK_MARK_THICKNESS,
} from './core/TickMarks';
import { toSkPath } from './utils/toSkPath';

interface TickMarksProps {
  dates: readonly Date[];
  xRange: GraphXRange;
  canvasWidth: number;
  canvasHeight: number;
  horizontalPadding: number;
  color: string;
}

export function TickMarks({
  dates,
  xRange,
  canvasWidth,
  canvasHeight,
  horizontalPadding,
  color,
}: TickMarksProps): React.ReactElement | null {
  const commands = useMemo(
    () =>
      createTickMarksPath(
        getTickMarkXs({ dates, xRange, canvasWidth, horizontalPadding }),
        canvasHeight
      ),
    [canvasHeight, canvasWidth, dates, horizontalPadding, xRange]
  );
  const path = useMemo(() => toSkPath(commands), [commands]);

  if (commands.length === 0) return null;

  return (
    <Path
      path={path}
      style="stroke"
      strokeWidth={TICK_MARK_THICKNESS}
      color={color}
      opacity={TICK_MARK_OPACITY}
    />
  );
}
