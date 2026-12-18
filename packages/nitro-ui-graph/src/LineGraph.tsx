import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { AnimationFrameScheduler } from 'nitro-ui-core';
import { Canvas, LinearGradient, Path, useNode } from 'nitro-ui-tgfx';
import type { CanvasProps } from 'nitro-ui-tgfx';
import {
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
  hasDrawableArea,
} from './core/CreateGraphPath';
import type { GraphProps } from './core/GraphProps';
import { createPathMorph } from './core/MorphPaths';
import type { PathMorph } from './core/MorphPaths';
import { toSvgPath } from './core/ToSvgPath';
import { getCanvasLayout } from './getCanvasLayout';
import { getGradientFill } from './getGradientFill';

export interface LineGraphProps
  extends GraphProps,
    Pick<CanvasProps, 'style' | 'composite'> {
  /**
   * Layout of the canvas, applied over `width` and `height`. The path uses numeric `width` and
   * `height` from here, clamped by numeric min and max sizes. Sizes the parent computes, such as
   * percentages, `flex`, and `aspectRatio`, still size the canvas, but NitroUI can't report the
   * result yet, so the path draws at the `width` and `height` props: keep them equal to that size.
   */
  layout?: CanvasProps['layout'];
  /**
   * Width of the graph in points. NitroUI has no layout callback yet, so the
   * graph can't measure itself. The path is rebuilt only when the width or height changes.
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
  /**
   * Colors of the fill gradient below the line, from top to bottom. One color fills solid, and
   * an empty list draws no fill.
   */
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
  const canvas = getCanvasLayout(layout, width, height);
  const { lineCommands, fillCommands } = useMemo(() => {
    const pathRange = getGraphPathRange(points, range);
    const config = {
      pointsInRange: getPointsInRange(points, pathRange),
      range: pathRange,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      horizontalPadding: lineThickness,
      verticalPadding: lineThickness,
      checkExactPoints,
    };
    // Padding that leaves no drawing area flips the line, so draw nothing instead.
    const { path, gradientPath } = createGraphPathWithGradient(
      hasDrawableArea(config) ? config : { ...config, pointsInRange: [] }
    );
    return { lineCommands: path, fillCommands: gradientPath };
  }, [
    points,
    range,
    canvas.width,
    canvas.height,
    lineThickness,
    checkExactPoints,
  ]);
  const linePath = useMemo(() => toSvgPath(lineCommands), [lineCommands]);
  const fillPath = useMemo(() => toSvgPath(fillCommands), [fillCommands]);
  const fillPaint = getGradientFill(gradientFillColors);
  const shouldFillGradient = fillPaint != null;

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
    <Canvas layout={canvas.layout} style={style} composite={composite}>
      <Path
        ref={animated ? lineNode : undefined}
        path={linePath}
        color={color}
        style="stroke"
        strokeWidth={lineThickness}
        strokeJoin="round"
        strokeCap="round"
      />
      {fillPaint != null && (
        <Path
          ref={animated ? fillNode : undefined}
          path={fillPath}
          color={fillPaint.kind === 'solid' ? fillPaint.color : undefined}
        >
          {fillPaint.kind === 'gradient' && (
            <LinearGradient
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: canvas.height }}
              colors={fillPaint.colors}
            />
          )}
        </Path>
      )}
    </Canvas>
  );
}
