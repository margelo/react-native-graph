import { Blend, Canvas, LinearGradient, Path } from 'react-native-tgfx';
import { getColorWithAlpha } from './utils/getColorWithAlpha';
import React, { useCallback, useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import {
  createGraphPath,
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
} from './core/CreateGraphPath';
import type { GraphPathRange } from './core/CreateGraphPath';
import { toSvgPath } from './core/ToSvgPath';
import { getGradientColors } from './utils/getGradientColors';
import type { StaticLineGraphProps } from './LineGraphProps';
import { GridLines } from './GridLines';
import { TickMarks } from './TickMarks';
import { DEFAULT_FADE_IN_LENGTH, FADE_IN_MASK } from './core/LineMask';

const GRADIENT_FROM = { x: 0, y: 0 };

export function StaticLineGraph({
  points: allPoints,
  range,
  color,
  lineColors,
  lineThickness = 3,
  enableFadeInMask,
  fadeInLength = DEFAULT_FADE_IN_LENGTH,
  gradientFillColors,
  onLayout: onGraphLayout,
  style,
  checkExactPoints = true,
  curve = 'bezier',
  gridLines,
  tickMarks,
  ...props
}: StaticLineGraphProps): React.ReactElement {
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      setWidth(Math.round(event.nativeEvent.layout.width));
      setHeight(Math.round(event.nativeEvent.layout.height));
      onGraphLayout?.(event);
    },
    [onGraphLayout]
  );

  const pathRange: GraphPathRange = useMemo(
    () => getGraphPathRange(allPoints, range),
    [allPoints, range]
  );

  const pointsInRange = useMemo(() => {
    if (width <= 2 * lineThickness || height <= 2 * lineThickness) return [];
    return getPointsInRange(allPoints, pathRange);
  }, [allPoints, height, lineThickness, pathRange, width]);

  const fillColors = useMemo(
    () => getGradientColors(gradientFillColors),
    [gradientFillColors]
  );
  const shouldFillGradient = fillColors != null && pointsInRange.length > 0;

  const { path, gradientPath } = useMemo(() => {
    const config = {
      pointsInRange: pointsInRange,
      range: pathRange,
      canvasHeight: height,
      canvasWidth: width,
      horizontalPadding: lineThickness,
      verticalPadding: lineThickness,
      checkExactPoints,
      curve,
    };
    if (!shouldFillGradient) {
      return {
        path: toSvgPath(createGraphPath(config)),
        gradientPath: undefined,
      };
    }
    const paths = createGraphPathWithGradient(config);
    return {
      path: toSvgPath(paths.path),
      gradientPath: toSvgPath(paths.gradientPath),
    };
  }, [
    checkExactPoints,
    curve,
    height,
    lineThickness,
    pathRange,
    pointsInRange,
    shouldFillGradient,
    width,
  ]);

  const gradientColors = useMemo(
    () => [getColorWithAlpha(color, 0), getColorWithAlpha(color, 1)],
    [color]
  );
  const gradientTo = useMemo(
    () => ({ x: width * fadeInLength, y: 0 }),
    [fadeInLength, width]
  );
  const lineColorsTo = useMemo(() => ({ x: width, y: 0 }), [width]);
  const strokeColors = useMemo(
    () => getGradientColors(lineColors),
    [lineColors]
  );
  const isSolidLine = !enableFadeInMask && strokeColors == null;
  const gradientFillTo = useMemo(() => ({ x: 0, y: height }), [height]);

  return (
    <View {...props} style={style} onLayout={onLayout}>
      <Canvas style={styles.canvas} composite="texture">
        {gridLines != null && (
          <GridLines
            {...gridLines}
            canvasWidth={width}
            canvasHeight={height}
            horizontalPadding={lineThickness}
            verticalPadding={lineThickness}
          />
        )}
        {gradientPath != null && fillColors != null && (
          <Path path={gradientPath}>
            <LinearGradient
              start={GRADIENT_FROM}
              end={gradientFillTo}
              colors={fillColors}
            />
          </Path>
        )}
        <Path
          path={path}
          strokeWidth={lineThickness}
          color={isSolidLine ? color : undefined}
          style="stroke"
          strokeJoin="round"
          strokeCap="round"
        >
          {strokeColors != null && enableFadeInMask && (
            // dstIn keeps the line colors and takes alpha from the fade mask.
            <Blend mode="dstIn">
              <LinearGradient
                start={GRADIENT_FROM}
                end={lineColorsTo}
                colors={strokeColors}
              />
              <LinearGradient
                start={GRADIENT_FROM}
                end={gradientTo}
                colors={FADE_IN_MASK}
              />
            </Blend>
          )}
          {strokeColors != null && !enableFadeInMask && (
            <LinearGradient
              start={GRADIENT_FROM}
              end={lineColorsTo}
              colors={strokeColors}
            />
          )}
          {strokeColors == null && enableFadeInMask && (
            <LinearGradient
              start={GRADIENT_FROM}
              end={gradientTo}
              colors={gradientColors}
            />
          )}
        </Path>
        {tickMarks != null && (
          <TickMarks
            dates={tickMarks}
            xRange={pathRange.x}
            canvasWidth={width}
            canvasHeight={height}
            horizontalPadding={lineThickness}
            color={color}
          />
        )}
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
  },
});
