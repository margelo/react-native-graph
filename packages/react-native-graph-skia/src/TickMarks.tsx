import React, { useMemo } from 'react';
import { Path } from '@shopify/react-native-skia';
import type { GraphXRange } from './core/CreateGraphPath';
import type { GraphTickMarkStyle } from './core/GraphProps';
import {
  createTickMarksPath,
  getTickMarkXs,
  TICK_MARK_OPACITY,
  TICK_MARK_THICKNESS,
} from './core/TickMarks';
import { toSkPath } from './utils/toSkPath';

interface TickMarksProps extends GraphTickMarkStyle {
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
  length,
  thickness = TICK_MARK_THICKNESS,
  opacity = TICK_MARK_OPACITY,
}: TickMarksProps): React.ReactElement | null {
  const commands = useMemo(
    () =>
      createTickMarksPath(
        getTickMarkXs({ dates, xRange, canvasWidth, horizontalPadding }),
        canvasHeight,
        length
      ),
    [canvasHeight, canvasWidth, dates, horizontalPadding, length, xRange]
  );
  const path = useMemo(() => toSkPath(commands), [commands]);

  if (commands.length === 0) return null;

  return (
    <Path
      path={path}
      style="stroke"
      strokeWidth={thickness}
      color={color}
      opacity={opacity}
    />
  );
}
