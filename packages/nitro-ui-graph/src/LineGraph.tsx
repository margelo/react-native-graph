import React, { useMemo } from 'react';
import { Canvas, LinearGradient, Path } from 'nitro-ui-tgfx';
import type { CanvasProps } from 'nitro-ui-tgfx';
import {
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
} from './core/CreateGraphPath';
import type { GraphProps } from './core/GraphProps';
import { toSvgPath } from './core/ToSvgPath';

export interface LineGraphProps
  extends GraphProps,
    Pick<CanvasProps, 'layout' | 'style' | 'composite'> {
  /**
   * Width of the graph in points. NitroUI has no layout callback yet, so the
   * graph can't measure itself.
   */
  width: number;
  /** Height of the graph in points. */
  height: number;
  /** Colors of the fill gradient below the line, from top to bottom. */
  gradientFillColors?: string[];
}

export function LineGraph({
  points,
  width,
  height,
  color,
  range,
  gradientFillColors,
  lineThickness = 3,
  checkExactPoints = true,
  // The graph has a transparent background, which Android's default 'layer' composite doesn't show.
  composite = 'texture',
  layout,
  style,
}: LineGraphProps): React.ReactElement {
  const { linePath, fillPath } = useMemo(() => {
    const pathRange = getGraphPathRange(points, range);
    const config = {
      pointsInRange: getPointsInRange(points, pathRange),
      range: pathRange,
      canvasWidth: width,
      canvasHeight: height,
      horizontalPadding: lineThickness,
      verticalPadding: lineThickness,
      checkExactPoints,
    };
    const { path, gradientPath } = createGraphPathWithGradient(config);
    return { linePath: toSvgPath(path), fillPath: toSvgPath(gradientPath) };
  }, [points, range, width, height, lineThickness, checkExactPoints]);

  return (
    <Canvas
      layout={{ width, height, ...layout }}
      style={style}
      composite={composite}
    >
      <Path
        path={linePath}
        color={color}
        style="stroke"
        strokeWidth={lineThickness}
        strokeJoin="round"
        strokeCap="round"
      />
      {gradientFillColors != null && (
        <Path path={fillPath}>
          <LinearGradient
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: height }}
            colors={gradientFillColors}
          />
        </Path>
      )}
    </Canvas>
  );
}
