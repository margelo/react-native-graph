import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { AnimationFrameScheduler } from 'nitro-ui-core';
import { Canvas, LinearGradient, Path, useNode } from 'nitro-ui-tgfx';
import type { CanvasProps, NodeHandle } from 'nitro-ui-tgfx';
import {
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
  hasDrawableArea,
} from './core/CreateGraphPath';
import type { GraphProps, StaticGraphProps } from './core/GraphProps';
import {
  createGridLinesPath,
  DEFAULT_GRID_LINE_COLOR,
  DEFAULT_GRID_LINE_THICKNESS,
} from './core/GridLines';
import { createPathMorph } from './core/MorphPaths';
import {
  createTickMarksPath,
  getTickMarkXs,
  TICK_MARK_OPACITY,
  TICK_MARK_THICKNESS,
} from './core/TickMarks';
import type { MorphFrame, PathMorph } from './core/MorphPaths';
import { toSvgPath } from './core/ToSvgPath';
import { getCanvasLayout } from './getCanvasLayout';
import { getGradientFill } from './getGradientFill';

/** Props of `LineGraph`. */
export interface LineGraphProps
  extends GraphProps,
    StaticGraphProps,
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
   * Morph the line and the gradient fill to new points with a spring. Paths that can't morph,
   * such as ones with another point count, crossfade instead.
   *
   * @default false
   */
  animated?: boolean;
  /**
   * Colors of a horizontal gradient along the line, from left to right. They override `color`
   * for the line only. One color draws a solid line, and an empty list keeps `color`.
   */
  lineColors?: string[];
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
  lineColors,
  lineThickness = 3,
  checkExactPoints = true,
  curve = 'bezier',
  gridLines,
  tickMarks,
  // The graph has a transparent background, which Android's default 'layer' composite doesn't show.
  composite = 'texture',
  layout,
  style,
}: LineGraphProps): React.ReactElement {
  const canvas = getCanvasLayout(layout, width, height);
  const pathRange = useMemo(
    () => getGraphPathRange(points, range),
    [points, range]
  );
  const { lineCommands, fillCommands } = useMemo(() => {
    const config = {
      pointsInRange: getPointsInRange(points, pathRange),
      range: pathRange,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      horizontalPadding: lineThickness,
      verticalPadding: lineThickness,
      checkExactPoints,
      curve,
    };
    // Padding that leaves no drawing area flips the line, so draw nothing instead.
    const { path, gradientPath } = createGraphPathWithGradient(
      hasDrawableArea(config) ? config : { ...config, pointsInRange: [] }
    );
    return { lineCommands: path, fillCommands: gradientPath };
  }, [
    points,
    pathRange,
    canvas.width,
    canvas.height,
    lineThickness,
    checkExactPoints,
    curve,
  ]);
  const linePath = useMemo(() => toSvgPath(lineCommands), [lineCommands]);
  const gridPath = useMemo(() => {
    if (gridLines == null) return undefined;
    const commands = createGridLinesPath({
      horizontalCount: gridLines.horizontal ?? 0,
      verticalCount: gridLines.vertical ?? 0,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      horizontalPadding: lineThickness,
      verticalPadding: lineThickness,
    });
    return commands.length > 0 ? toSvgPath(commands) : undefined;
  }, [gridLines, canvas.width, canvas.height, lineThickness]);
  const fillPath = useMemo(() => toSvgPath(fillCommands), [fillCommands]);
  const tickPath = useMemo(() => {
    if (tickMarks == null) return undefined;
    const xs = getTickMarkXs({
      dates: tickMarks,
      xRange: pathRange.x,
      canvasWidth: canvas.width,
      horizontalPadding: lineThickness,
    });
    return xs.length > 0
      ? toSvgPath(createTickMarksPath(xs, canvas.height))
      : undefined;
  }, [tickMarks, pathRange.x, canvas.width, canvas.height, lineThickness]);
  const fillPaint = getGradientFill(gradientFillColors);
  const linePaint = getGradientFill(lineColors);
  let lineColor: string | undefined = color;
  if (linePaint?.kind === 'solid') lineColor = linePaint.color;
  if (linePaint?.kind === 'gradient') lineColor = undefined;
  const shouldFillGradient = fillPaint != null;

  const lineNode = useNode();
  const fillNode = useNode();
  const fadingLineNode = useNode();
  const fadingFillNode = useNode();
  const morph = useRef<PathMorph | null>(null);
  useLayoutEffect(() => {
    if (!animated) return;
    const pathMorph = createPathMorph(
      new AnimationFrameScheduler(),
      ([line, fill]) => {
        if (line != null) drawFrame(line, lineNode, fadingLineNode);
        if (fill != null) drawFrame(fill, fillNode, fadingFillNode);
      }
    );
    morph.current = pathMorph;
    return () => {
      pathMorph.stop();
      morph.current = null;
    };
  }, [animated, lineNode, fillNode, fadingLineNode, fadingFillNode]);
  // A layout effect writes the morph's first frame in the same task as the commit that shows the new paths.
  useLayoutEffect(() => {
    morph.current?.start(
      shouldFillGradient ? [lineCommands, fillCommands] : [lineCommands]
    );
  }, [animated, lineCommands, fillCommands, shouldFillGradient]);

  const lineProps = {
    color: lineColor,
    style: 'stroke',
    strokeWidth: lineThickness,
    strokeJoin: 'round',
    strokeCap: 'round',
    children: linePaint?.kind === 'gradient' && (
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: canvas.width, y: 0 }}
        colors={linePaint.colors}
      />
    ),
  } as const;
  const fillProps = {
    color: fillPaint?.kind === 'solid' ? fillPaint.color : undefined,
    children: fillPaint?.kind === 'gradient' && (
      <LinearGradient
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: canvas.height }}
        colors={fillPaint.colors}
      />
    ),
  };

  return (
    <Canvas layout={canvas.layout} style={style} composite={composite}>
      {gridPath != null && (
        <Path
          path={gridPath}
          color={gridLines?.color ?? DEFAULT_GRID_LINE_COLOR}
          style="stroke"
          strokeWidth={gridLines?.thickness ?? DEFAULT_GRID_LINE_THICKNESS}
        />
      )}
      {animated && (
        <Path ref={fadingLineNode} path="" opacity={0} {...lineProps} />
      )}
      <Path
        ref={animated ? lineNode : undefined}
        path={linePath}
        {...lineProps}
      />
      {shouldFillGradient && animated && (
        <Path ref={fadingFillNode} path="" opacity={0} {...fillProps} />
      )}
      {shouldFillGradient && (
        <Path
          ref={animated ? fillNode : undefined}
          path={fillPath}
          {...fillProps}
        />
      )}
      {tickPath != null && (
        <Path
          path={tickPath}
          color={color}
          opacity={TICK_MARK_OPACITY}
          style="stroke"
          strokeWidth={TICK_MARK_THICKNESS}
        />
      )}
    </Canvas>
  );
}

// A crossfade draws the path it replaces on a second node that fades out.
function drawFrame(
  { path, fadingPath, opacity }: MorphFrame,
  node: NodeHandle,
  fadingNode: NodeHandle
): void {
  node.set({ path: toSvgPath(path), opacity });
  fadingNode.set({
    path: fadingPath == null ? '' : toSvgPath(fadingPath),
    opacity: 1 - opacity,
  });
}
