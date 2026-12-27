import React, { useMemo } from 'react';
import { Path } from 'react-native-tgfx';
import type { GraphGridLines } from './core/GraphProps';
import {
  createGridLinesPath,
  DEFAULT_GRID_LINE_COLOR,
  DEFAULT_GRID_LINE_THICKNESS,
} from './core/GridLines';
import { toSvgPath } from './core/ToSvgPath';

interface GridLinesProps extends GraphGridLines {
  canvasWidth: number;
  canvasHeight: number;
  horizontalPadding: number;
  verticalPadding: number;
}

export function GridLines({
  horizontal = 0,
  vertical = 0,
  color = DEFAULT_GRID_LINE_COLOR,
  thickness = DEFAULT_GRID_LINE_THICKNESS,
  canvasWidth,
  canvasHeight,
  horizontalPadding,
  verticalPadding,
}: GridLinesProps): React.ReactElement | null {
  const commands = useMemo(
    () =>
      createGridLinesPath({
        horizontalCount: horizontal,
        verticalCount: vertical,
        canvasWidth,
        canvasHeight,
        horizontalPadding,
        verticalPadding,
      }),
    [
      canvasHeight,
      canvasWidth,
      horizontal,
      horizontalPadding,
      vertical,
      verticalPadding,
    ]
  );
  const path = useMemo(() => toSvgPath(commands), [commands]);

  if (commands.length === 0) return null;

  return (
    <Path path={path} style="stroke" strokeWidth={thickness} color={color} />
  );
}
