import { Canvas, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { getColorWithAlpha } from './utils/getColorWithAlpha';
import React, { useCallback, useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import {
  createGraphPath,
  getGraphPathRange,
  getPointsInRange,
} from './core/CreateGraphPath';
import type { GraphPathRange } from './core/CreateGraphPath';
import { toSkPath } from './utils/toSkPath';
import type { StaticLineGraphProps } from './LineGraphProps';

export function StaticLineGraph({
  points: allPoints,
  range,
  color,
  lineThickness = 3,
  enableFadeInMask,
  gradientFillColors: _gradientFillColors,
  onLayout: onGraphLayout,
  style,
  checkExactPoints = true,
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

  const path = useMemo(
    () =>
      toSkPath(
        createGraphPath({
          pointsInRange: pointsInRange,
          range: pathRange,
          canvasHeight: height,
          canvasWidth: width,
          horizontalPadding: lineThickness,
          verticalPadding: lineThickness,
          checkExactPoints,
        })
      ),
    [checkExactPoints, height, lineThickness, pathRange, pointsInRange, width]
  );

  const gradientColors = useMemo(
    () => [getColorWithAlpha(color, 0), getColorWithAlpha(color, 1)],
    [color]
  );
  const gradientFrom = useMemo(() => vec(0, 0), []);
  const gradientTo = useMemo(() => vec(width * 0.15, 0), [width]);

  if (width <= 0 || height <= 0) {
    return <View {...props} style={style} onLayout={onLayout} />;
  }

  return (
    <View {...props} style={style} onLayout={onLayout}>
      <Canvas style={styles.svg}>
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
