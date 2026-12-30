import { LinearGradient, Path, vec } from '@shopify/react-native-skia';
import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { DEFAULT_FADE_IN_LENGTH } from './core/LineMask';
import { createMultiGraphPaths } from './core/MultiGraphPaths';
import { GraphCanvas } from './GraphCanvas';
import type { MultiLineGraphProps } from './LineGraphProps';
import { getColorWithAlpha } from './utils/getColorWithAlpha';
import { toSkPath } from './utils/toSkPath';

function MultiLineGraphImpl({
  series,
  range,
  lineThickness = 3,
  checkExactPoints = true,
  fadeInLength = DEFAULT_FADE_IN_LENGTH,
  onLayout,
  ...props
}: MultiLineGraphProps): React.ReactElement {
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

  const lines = useMemo(
    () =>
      createMultiGraphPaths({
        series,
        range,
        lineThickness,
        checkExactPoints,
        canvasWidth: width,
        canvasHeight: height,
      }).map((line) => ({ ...line, path: toSkPath(line.path) })),
    [checkExactPoints, height, lineThickness, range, series, width]
  );

  const gradientFrom = useMemo(() => vec(0, 0), []);
  const gradientTo = useMemo(
    () => vec(width * fadeInLength, 0),
    [fadeInLength, width]
  );

  return (
    <View {...props} onLayout={handleLayout}>
      <GraphCanvas width={width} height={height}>
        {lines.map((line, index) => (
          <Path
            key={index}
            path={line.path}
            strokeWidth={line.lineThickness}
            color={line.series.enableFadeInMask ? undefined : line.series.color}
            style="stroke"
            strokeJoin="round"
            strokeCap="round"
          >
            {line.series.enableFadeInMask && (
              <LinearGradient
                start={gradientFrom}
                end={gradientTo}
                colors={[
                  getColorWithAlpha(line.series.color, 0),
                  getColorWithAlpha(line.series.color, 1),
                ]}
              />
            )}
          </Path>
        ))}
      </GraphCanvas>
    </View>
  );
}

/**
 * A static graph that draws several lines on one canvas with a shared scale.
 */
export const MultiLineGraph = React.memo(MultiLineGraphImpl);
