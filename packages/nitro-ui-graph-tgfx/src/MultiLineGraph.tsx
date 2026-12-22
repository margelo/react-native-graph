import React, { useMemo } from 'react';
import {
  Blend,
  Canvas,
  ColorShader,
  LinearGradient,
  Path,
} from 'nitro-ui-tgfx';
import type { CanvasProps } from 'nitro-ui-tgfx';
import type { MultiGraphProps } from './core/GraphProps';
import { createMultiGraphPaths } from './core/MultiGraphPaths';
import { toSvgPath } from './core/ToSvgPath';
import { getCanvasLayout } from './getCanvasLayout';

/** Props of `MultiLineGraph`. */
export interface MultiLineGraphProps
  extends MultiGraphProps,
    Pick<CanvasProps, 'style' | 'composite'> {
  /** Layout of the canvas, applied over `width` and `height`, as on `LineGraph`. */
  layout?: CanvasProps['layout'];
  /** Width of the graph in points. NitroUI has no layout callback yet, so the graph can't measure itself. */
  width: number;
  /** Height of the graph in points. */
  height: number;
}

const GRADIENT_FROM = { x: 0, y: 0 };
// Alpha-only stops: `dstIn` keeps the line color and takes its alpha from them.
const FADE_IN_MASK = ['transparent', 'black'];

/**
 * A static graph that draws several lines on one canvas with a shared scale.
 */
export function MultiLineGraph({
  series,
  width,
  height,
  range,
  lineThickness = 3,
  checkExactPoints = true,
  // The graph has a transparent background, which Android's default 'layer' composite doesn't show.
  composite = 'texture',
  layout,
  style,
}: MultiLineGraphProps): React.ReactElement {
  const canvas = getCanvasLayout(layout, width, height);
  const lines = useMemo(
    () =>
      createMultiGraphPaths({
        series,
        range,
        lineThickness,
        checkExactPoints,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
      }).map((line) => ({ ...line, path: toSvgPath(line.path) })),
    [
      series,
      range,
      lineThickness,
      checkExactPoints,
      canvas.width,
      canvas.height,
    ]
  );
  const gradientTo = useMemo(
    () => ({ x: canvas.width * 0.15, y: 0 }),
    [canvas.width]
  );

  return (
    <Canvas layout={canvas.layout} style={style} composite={composite}>
      {lines.map((line, index) => (
        <Path
          key={index}
          path={line.path}
          color={line.series.enableFadeInMask ? undefined : line.series.color}
          style="stroke"
          strokeWidth={line.lineThickness}
          strokeJoin="round"
          strokeCap="round"
        >
          {line.series.enableFadeInMask && (
            <Blend mode="dstIn">
              <ColorShader color={line.series.color} />
              <LinearGradient
                start={GRADIENT_FROM}
                end={gradientTo}
                colors={FADE_IN_MASK}
              />
            </Blend>
          )}
        </Path>
      ))}
    </Canvas>
  );
}
