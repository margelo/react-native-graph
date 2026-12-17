import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { AnimationFrameScheduler } from 'nitro-ui-core';
import { Canvas, LinearGradient, Path, useNode } from 'nitro-ui-tgfx';
import type { CanvasProps } from 'nitro-ui-tgfx';
import {
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
} from './core/CreateGraphPath';
import type { GraphProps } from './core/GraphProps';
import { createPathMorph } from './core/MorphPaths';
import type { PathMorph } from './core/MorphPaths';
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
  /**
   * Morph the line and the gradient fill to new points with a spring.
   *
   * @default false
   */
  animated?: boolean;
  /** Colors of the fill gradient below the line, from top to bottom. */
  gradientFillColors?: string[];
}

export function LineGraph({
  points,
  width,
  height,
  color,
  range,
  animated = false,
  gradientFillColors,
  lineThickness = 3,
  checkExactPoints = true,
  // The graph has a transparent background, which Android's default 'layer' composite doesn't show.
  composite = 'texture',
  layout,
  style,
}: LineGraphProps): React.ReactElement {
  const { lineCommands, fillCommands } = useMemo(() => {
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
    return { lineCommands: path, fillCommands: gradientPath };
  }, [points, range, width, height, lineThickness, checkExactPoints]);
  const linePath = useMemo(() => toSvgPath(lineCommands), [lineCommands]);
  const fillPath = useMemo(() => toSvgPath(fillCommands), [fillCommands]);
  const shouldFillGradient = gradientFillColors != null;

  const lineNode = useNode();
  const fillNode = useNode();
  const morph = useRef<PathMorph | null>(null);
  useLayoutEffect(() => {
    if (!animated) return;
    const pathMorph = createPathMorph(
      new AnimationFrameScheduler(),
      ([line, fill]) => {
        if (line != null) lineNode.set({ path: toSvgPath(line) });
        if (fill != null) fillNode.set({ path: toSvgPath(fill) });
      }
    );
    morph.current = pathMorph;
    return () => {
      pathMorph.stop();
      morph.current = null;
    };
  }, [animated, lineNode, fillNode]);
  // A layout effect writes the morph's first frame in the same task as the commit that shows the new paths.
  useLayoutEffect(() => {
    morph.current?.start(
      shouldFillGradient ? [lineCommands, fillCommands] : [lineCommands]
    );
  }, [animated, lineCommands, fillCommands, shouldFillGradient]);

  return (
    <Canvas
      layout={{ width, height, ...layout }}
      style={style}
      composite={composite}
    >
      <Path
        ref={animated ? lineNode : undefined}
        path={linePath}
        color={color}
        style="stroke"
        strokeWidth={lineThickness}
        strokeJoin="round"
        strokeCap="round"
      />
      {gradientFillColors != null && (
        <Path ref={animated ? fillNode : undefined} path={fillPath}>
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
