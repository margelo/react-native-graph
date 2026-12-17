import { Canvas, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { getSixDigitHex } from './utils/getSixDigitHex';
import React, { useCallback, useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import {
  createGraphPath,
  createGraphPathWithGradient,
  getGraphPathRange,
  getPointsInRange,
} from './CreateGraphPath';
import type { GraphPathRange } from './CreateGraphPath';
import type { StaticLineGraphProps } from './LineGraphProps';

export function StaticLineGraph({
  points: allPoints,
  range,
  color,
  gradientFillColors,
  lineThickness = 3,
  enableFadeInMask,
  style,
  checkExactPoints = true,
  onLayout,
  ...props
}: StaticLineGraphProps): React.ReactElement {
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      setWidth(Math.round(event.nativeEvent.layout.width));
      setHeight(Math.round(event.nativeEvent.layout.height));
      onLayout?.(event);
    },
    [onLayout]
  );

  const pathRange: GraphPathRange = useMemo(
    () => getGraphPathRange(allPoints, range),
    [allPoints, range]
  );

  const pointsInRange = useMemo(
    () => getPointsInRange(allPoints, pathRange),
    [allPoints, pathRange]
  );

  // Without points, createGraphPathWithGradient returns a bare path.
  const shouldFillGradient =
    gradientFillColors != null && pointsInRange.length > 0;

  const { path, gradientPath } = useMemo(() => {
    const config = {
      pointsInRange: pointsInRange,
      range: pathRange,
      canvasHeight: height,
      canvasWidth: width,
      horizontalPadding: lineThickness,
      verticalPadding: lineThickness,
      checkExactPoints,
    };
    if (shouldFillGradient) return createGraphPathWithGradient(config);
    return { path: createGraphPath(config), gradientPath: undefined };
  }, [
    checkExactPoints,
    height,
    lineThickness,
    pathRange,
    pointsInRange,
    shouldFillGradient,
    width,
  ]);

  const gradientColors = useMemo(
    () => [`${getSixDigitHex(color)}00`, `${getSixDigitHex(color)}ff`],
    [color]
  );
  const gradientFrom = useMemo(() => vec(0, 0), []);
  const gradientTo = useMemo(() => vec(width * 0.15, 0), [width]);
  const fillGradientTo = useMemo(() => vec(0, height), [height]);

  return (
    <View {...props} style={style} onLayout={handleLayout}>
      <Canvas style={styles.svg}>
        {gradientPath != null && gradientFillColors != null && (
          <Path path={gradientPath}>
            <LinearGradient
              start={gradientFrom}
              end={fillGradientTo}
              colors={gradientFillColors}
            />
          </Path>
        )}
        <Path
          path={path}
          strokeWidth={lineThickness}
          color={enableFadeInMask ? undefined : color}
          style="stroke"
          strokeJoin="round"
          strokeCap="round"
        >
          {enableFadeInMask && (
            <LinearGradient
              start={gradientFrom}
              end={gradientTo}
              colors={gradientColors}
            />
          )}
        </Path>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  svg: {
    flex: 1,
  },
});
