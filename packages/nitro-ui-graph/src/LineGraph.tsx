import React, { useMemo } from 'react';
import { Canvas, LinearGradient, Path } from 'nitro-ui-tgfx';
import type { CanvasProps } from 'nitro-ui-tgfx';
import {
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
} from './core/CreateGraphPath';
import type { GraphPoint, GraphRange } from './core/CreateGraphPath';
import { toSvgPath } from './core/ToSvgPath';

export interface LineGraphProps
  extends Pick<CanvasProps, 'layout' | 'style' | 'composite'> {
  /** All points to draw. The graph scales to fit them. */
  points: GraphPoint[];
  /**
   * Width of the graph in points. NitroUI has no layout callback yet, so the
   * graph can't measure itself.
   */
  width: number;
  /** Height of the graph in points. */
  height: number;
  /** Color of the graph line. */
  color: string;
  /** Range of the x and y axes. It must cover every point. */
  range?: GraphRange;
  /** Colors of the fill gradient below the line, from top to bottom. */
  gradientFillColors?: string[];
  /**
   * Width of the graph line.
   *
   * @default 3
   */
  lineThickness?: number;
  /**
   * Sample points to limit path density. Set to false to draw every point.
   *
   * @default true
   */
  checkExactPoints?: boolean;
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
