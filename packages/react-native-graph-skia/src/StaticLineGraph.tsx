import {
  Blend,
  Canvas,
  LinearGradient,
  Path,
  vec,
} from '@shopify/react-native-skia';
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
import { getGradientColors } from './utils/getGradientColors';
import { toSkPath } from './utils/toSkPath';
import type { StaticLineGraphProps } from './LineGraphProps';
import { GridLines } from './GridLines';
import { TickMarks } from './TickMarks';
import { DEFAULT_FADE_IN_LENGTH, FADE_IN_MASK } from './core/LineMask';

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
        path: toSkPath(createGraphPath(config)),
        gradientPath: undefined,
      };
    }
    const paths = createGraphPathWithGradient(config);
    return {
      path: toSkPath(paths.path),
      gradientPath: toSkPath(paths.gradientPath),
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
  const gradientFrom = useMemo(() => vec(0, 0), []);
  const gradientTo = useMemo(
    () => vec(width * fadeInLength, 0),
    [fadeInLength, width]
  );
  const lineColorsTo = useMemo(() => vec(width, 0), [width]);
  const strokeColors = useMemo(
    () => getGradientColors(lineColors),
    [lineColors]
  );
  const isSolidLine = !enableFadeInMask && strokeColors == null;
  const gradientFillTo = useMemo(() => vec(0, height), [height]);

  if (width <= 0 || height <= 0) {
    return <View {...props} style={style} onLayout={onLayout} />;
  }

  return (
    <View {...props} style={style} onLayout={onLayout}>
      <Canvas style={styles.svg}>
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
              start={gradientFrom}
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
                start={gradientFrom}
                end={lineColorsTo}
                colors={strokeColors}
              />
              <LinearGradient
                start={gradientFrom}
                end={gradientTo}
                colors={FADE_IN_MASK}
              />
            </Blend>
          )}
          {strokeColors != null && !enableFadeInMask && (
            <LinearGradient
              start={gradientFrom}
              end={lineColorsTo}
              colors={strokeColors}
            />
          )}
          {strokeColors == null && enableFadeInMask && (
            <LinearGradient
              start={gradientFrom}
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
  svg: {
    flex: 1,
  },
});
