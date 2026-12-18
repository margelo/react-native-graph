import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { View, StyleSheet } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Reanimated, {
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  useDerivedValue,
  cancelAnimation,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';

import {
  LinearGradient,
  Path,
  vec,
  Group,
  mix,
  Circle,
  Shadow,
  PathVerb,
} from '@shopify/react-native-skia';
import type { SkPath, PathCommand } from '@shopify/react-native-skia';

import type { AnimatedLineGraphProps } from './LineGraphProps';
import { SelectionDot as DefaultSelectionDot } from './SelectionDot';
import {
  createGraphPath,
  createGraphPathWithGradient,
  makePathBuilder,
  getGraphPathRange,
  getXInRange,
  getPointsInRange,
  hasDrawableArea,
} from './CreateGraphPath';
import { GraphCanvas } from './GraphCanvas';
import type { GraphPathRange } from './CreateGraphPath';
import { getColorWithAlpha } from './utils/getColorWithAlpha';
import { usePanGesture } from './hooks/usePanGesture';
import { getGradientColors } from './utils/getGradientColors';
import { getYForX } from './GetYForX';
import { getClosestPointIndex } from './utils/getClosestPointIndex';
import { isGestureTransition } from './utils/isGestureTransition';

const INDICATOR_RADIUS = 7;
const INDICATOR_BORDER_MULTIPLIER = 1.3;
const INDICATOR_PULSE_BLUR_RADIUS_SMALL =
  INDICATOR_RADIUS * INDICATOR_BORDER_MULTIPLIER;
const INDICATOR_PULSE_BLUR_RADIUS_BIG =
  INDICATOR_RADIUS * INDICATOR_BORDER_MULTIPLIER + 20;

export function AnimatedLineGraph({
  points: allPoints,
  color,
  gradientFillColors: fillColors,
  lineThickness = 3,
  range,
  enableFadeInMask,
  enablePanGesture = false,
  onPointSelected,
  onGestureStart,
  onGestureEnd,
  panGestureDelay = 300,
  panGestureHorizontalSlop,
  SelectionDot = DefaultSelectionDot,
  selectionDotShadowColor,
  enableIndicator = false,
  indicatorPulsating = false,
  horizontalPadding = enableIndicator
    ? Math.ceil(INDICATOR_RADIUS * INDICATOR_BORDER_MULTIPLIER)
    : 0,
  verticalPadding = lineThickness,
  TopAxisLabel,
  BottomAxisLabel,
  checkExactPoints = true,
  ...props
}: AnimatedLineGraphProps): React.ReactElement {
  const gradientFillColors = useMemo(
    () => getGradientColors(fillColors),
    [fillColors]
  );
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const interpolateProgress = useSharedValue(0);

  const pathRange: GraphPathRange = useMemo(
    () => getGraphPathRange(allPoints, range),
    [allPoints, range]
  );

  const pointsInRange = useMemo(
    () => getPointsInRange(allPoints, pathRange),
    [allPoints, pathRange]
  );

  const canDrawGraph =
    pointsInRange.length > 0 &&
    hasDrawableArea({
      canvasWidth: width,
      canvasHeight: height,
      horizontalPadding,
      verticalPadding,
    });

  const { gesture, isActive, x } = usePanGesture({
    enabled: enablePanGesture && canDrawGraph,
    holdDuration: panGestureDelay,
    horizontalSlop: panGestureHorizontalSlop,
  });
  const circleX = useSharedValue(0);
  const circleY = useSharedValue(0);
  const pathEnd = useSharedValue(1);
  const indicatorRadius = useSharedValue(INDICATOR_RADIUS);
  const indicatorBorderRadius = useDerivedValue(
    () => indicatorRadius.value * INDICATOR_BORDER_MULTIPLIER
  );

  const pulseTrigger = useDerivedValue(() => (isActive.value ? 1 : 0));
  const indicatorPulseAnimation = useSharedValue(0);
  const indicatorPulseRadius = useDerivedValue(() => {
    if (pulseTrigger.value === 0) {
      return mix(
        indicatorPulseAnimation.value,
        INDICATOR_PULSE_BLUR_RADIUS_SMALL,
        INDICATOR_PULSE_BLUR_RADIUS_BIG
      );
    }
    return 0;
  });
  const indicatorPulseOpacity = useDerivedValue(() => {
    if (pulseTrigger.value === 0) {
      return mix(indicatorPulseAnimation.value, 1, 0);
    }
    return 0;
  });

  const positions = useDerivedValue(() => [
    0,
    Math.min(0.15, pathEnd.value),
    pathEnd.value,
    pathEnd.value,
    1,
  ]);

  const onLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      setWidth(Math.round(layout.width));
      setHeight(Math.round(layout.height));
    },
    []
  );

  const straightLine = useMemo(() => {
    const builder = makePathBuilder();
    builder.moveTo(0, height / 2);
    for (let i = 0; i < width - 1; i += 2) {
      const x = i;
      const y = height / 2;
      builder.cubicTo(x, y, x, y, x, y);
    }

    return builder.build();
  }, [height, width]);

  const paths = useSharedValue<{ from?: SkPath; to?: SkPath }>({});
  const gradientPaths = useSharedValue<{ from?: SkPath; to?: SkPath }>({});
  const commands = useSharedValue<PathCommand[]>([]);
  const [commandsChanged, setCommandsChanged] = useState(0);
  const pointSelectedIndex = useRef<number | undefined>(undefined);

  const drawingWidth = useMemo(
    () => width - 2 * horizontalPadding,
    [horizontalPadding, width]
  );

  const lineWidth = useMemo(() => {
    const lastPoint = pointsInRange[pointsInRange.length - 1];

    if (lastPoint == null) return drawingWidth;

    return Math.max(getXInRange(drawingWidth, lastPoint.date, pathRange.x), 0);
  }, [drawingWidth, pathRange.x, pointsInRange]);

  const indicatorX = useDerivedValue(
    () => Math.floor(lineWidth) + horizontalPadding
  );
  const indicatorY = useDerivedValue(() =>
    enableIndicator ? getYForX(commands.value, indicatorX.value) || 0 : 0
  );

  const indicatorPulseColor = useMemo(
    () => getColorWithAlpha(color, 0.4),
    [color]
  );

  const shouldFillGradient = gradientFillColors != null;
  const indicatorVisible = enableIndicator && commandsChanged > 0;
  const shouldPulsate =
    indicatorVisible && indicatorPulsating && pointsInRange.length > 0;

  useEffect(() => {
    if (!canDrawGraph) {
      // Forget the previous graph, so a refill animates in like the first render.
      paths.value = {};
      gradientPaths.value = {};
      commands.value = [];
      pointSelectedIndex.current = undefined;
      setCommandsChanged(0);
      return;
    }

    let path;
    let gradientPath;

    const createGraphPathProps = {
      pointsInRange,
      range: pathRange,
      horizontalPadding,
      verticalPadding,
      canvasHeight: height,
      canvasWidth: width,
      checkExactPoints,
    };

    if (shouldFillGradient) {
      const { path: pathNew, gradientPath: gradientPathNew } =
        createGraphPathWithGradient(createGraphPathProps);

      path = pathNew;
      gradientPath = gradientPathNew;
    } else {
      path = createGraphPath(createGraphPathProps);
    }

    commands.value = path.toCmds();

    if (gradientPath != null) {
      const previous = gradientPaths.value;
      let from: SkPath = previous.to ?? straightLine;
      if (previous.from != null && interpolateProgress.value < 1)
        from =
          from.interpolate(previous.from, interpolateProgress.value) ?? from;

      if (gradientPath.isInterpolatable(from)) {
        gradientPaths.value = {
          from,
          to: gradientPath,
        };
      } else {
        gradientPaths.value = {
          from: gradientPath,
          to: gradientPath,
        };
      }
    }

    const previous = paths.value;
    let from: SkPath = previous.to ?? straightLine;
    if (previous.from != null && interpolateProgress.value < 1)
      from = from.interpolate(previous.from, interpolateProgress.value) ?? from;

    if (path.isInterpolatable(from)) {
      paths.value = {
        from,
        to: path,
      };
    } else {
      paths.value = {
        from: path,
        to: path,
      };
    }

    setCommandsChanged((c) => c + 1);

    // Replay morph on every path update: progress must go 0 → 1. If we only
    // withSpring(1) while already at 1, Reanimated/Skia show no transition.
    cancelAnimation(interpolateProgress);
    interpolateProgress.value = 0;
    interpolateProgress.value = withSpring(1, {
      mass: 1,
      stiffness: 500,
      damping: 400,
      velocity: 0,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    canDrawGraph,
    checkExactPoints,
    height,
    horizontalPadding,
    interpolateProgress,
    pathRange,
    paths,
    shouldFillGradient,
    gradientPaths,
    pointsInRange,
    range,
    straightLine,
    verticalPadding,
    width,
  ]);

  useEffect(() => {
    if (!shouldFillGradient) gradientPaths.value = {};
  }, [gradientPaths, shouldFillGradient]);

  const gradientColors = useMemo(() => {
    if (enableFadeInMask) {
      return [
        getColorWithAlpha(color, 0),
        getColorWithAlpha(color, 1),
        getColorWithAlpha(color, 1),
        getColorWithAlpha(color, 0.2),
        getColorWithAlpha(color, 0.2),
      ];
    }
    return [
      color,
      color,
      color,
      getColorWithAlpha(color, 0.2),
      getColorWithAlpha(color, 0.2),
    ];
  }, [color, enableFadeInMask]);

  const path = useDerivedValue(
    () => {
      const from = paths.value.from ?? straightLine;
      const to = paths.value.to ?? straightLine;

      return to.interpolate(from, interpolateProgress.value) ?? to ?? from;
    },
    // RN Skia deals with deps differently. They are actually the required SkiaValues that the derived value listens to, not react values.
    [interpolateProgress]
  );

  const gradientPath = useDerivedValue(
    () => {
      const from = gradientPaths.value.from ?? straightLine;
      const to = gradientPaths.value.to ?? straightLine;

      return to.interpolate(from, interpolateProgress.value) ?? to ?? from;
    },
    // RN Skia deals with deps differently. They are actually the required SkiaValues that the derived value listens to, not react values.
    [interpolateProgress]
  );

  const stopPulsating = useCallback(() => {
    cancelAnimation(indicatorPulseAnimation);
    indicatorPulseAnimation.value = 0;
  }, [indicatorPulseAnimation]);

  const startPulsating = useCallback(() => {
    indicatorPulseAnimation.value = withRepeat(
      withDelay(
        1000,
        withSequence(
          withTiming(1, { duration: 1100 }),
          withTiming(0, { duration: 0 }), // revert to 0
          withTiming(0, { duration: 1200 }), // delay between pulses
          withTiming(1, { duration: 1100 }),
          withTiming(1, { duration: 2000 }) // delay after both pulses
        )
      ),
      -1
    );
  }, [indicatorPulseAnimation]);

  const setFingerPoint = useCallback(
    (fingerX: number) => {
      if (drawingWidth <= 0) return;

      const pointIndex = getClosestPointIndex(
        pointsInRange,
        fingerX - horizontalPadding,
        drawingWidth,
        pathRange.x,
        checkExactPoints
      );
      if (pointIndex == null) return;

      if (pointSelectedIndex.current !== pointIndex) {
        const dataPoint = pointsInRange[pointIndex];
        pointSelectedIndex.current = pointIndex;

        if (dataPoint != null && isActive.value) {
          onPointSelected?.(dataPoint);
        }
      }
    },
    [
      checkExactPoints,
      drawingWidth,
      horizontalPadding,
      isActive,
      onPointSelected,
      pathRange.x,
      pointsInRange,
    ]
  );

  useAnimatedReaction(
    () => {
      if (!canDrawGraph || !isActive.value) return null;

      return {
        fingerX: x.value,
        morphingPath: interpolateProgress.value === 1 ? null : path.value,
      };
    },
    (selection) => {
      if (selection == null) return;

      const { fingerX, morphingPath } = selection;
      const pathCommands = morphingPath?.toCmds() ?? commands.value;
      const first = pathCommands[0];
      const last = pathCommands[pathCommands.length - 1];
      const startX = first?.[0] === PathVerb.Move ? first[1] : undefined;
      const endX = last?.[0] === PathVerb.Cubic ? last[5] : undefined;
      if (startX == null || endX == null) return;

      const selectionX = Math.max(startX, Math.min(fingerX, endX));
      const y = getYForX(pathCommands, selectionX);

      if (y != null) {
        circleX.value = selectionX;
        circleY.value = y;
      }

      pathEnd.value = selectionX / width;
    },
    [
      canDrawGraph,
      circleX,
      circleY,
      commands,
      interpolateProgress,
      isActive,
      path,
      pathEnd,
      width,
      x,
    ]
  );

  const setIsActive = useCallback(
    (active: boolean) => {
      indicatorRadius.value = withSpring(!active ? INDICATOR_RADIUS : 0, {
        mass: 1,
        stiffness: 1000,
        damping: 50,
        velocity: 0,
      });

      if (active) {
        onGestureStart?.();
        stopPulsating();
      } else {
        onGestureEnd?.();
        pointSelectedIndex.current = undefined;
        pathEnd.value = 1;
        if (shouldPulsate) startPulsating();
      }
    },
    [
      indicatorRadius,
      onGestureEnd,
      onGestureStart,
      pathEnd,
      shouldPulsate,
      startPulsating,
      stopPulsating,
    ]
  );

  useAnimatedReaction(
    () => x.value,
    (fingerX) => {
      if (canDrawGraph && (isActive.value || fingerX)) {
        runOnJS(setFingerPoint)(fingerX);
      }
    },
    [canDrawGraph, isActive, setFingerPoint, x]
  );

  useAnimatedReaction(
    () => isActive.value,
    (active, previous) => {
      if (!isGestureTransition(active, previous)) return;
      runOnJS(setIsActive)(active);
    },
    [isActive, setIsActive]
  );

  useEffect(() => {
    if (pointsInRange.length === 0) pathEnd.value = 1;
  }, [pathEnd, pointsInRange.length]);

  useEffect(() => {
    // A gesture in progress restarts the pulse from setIsActive when it ends.
    if (shouldPulsate && !isActive.value) startPulsating();
    return stopPulsating;
  }, [isActive, shouldPulsate, startPulsating, stopPulsating]);

  const axisLabelContainerStyle = {
    paddingTop: TopAxisLabel != null ? 20 : 0,
    paddingBottom: BottomAxisLabel != null ? 20 : 0,
  };

  return (
    <View {...props}>
      <GestureDetector gesture={gesture}>
        <Reanimated.View style={[styles.container, axisLabelContainerStyle]}>
          {/* Top Label (max price) */}
          {TopAxisLabel != null && (
            <View style={styles.axisRow}>
              <TopAxisLabel />
            </View>
          )}

          {/* Actual Skia Graph */}
          <View style={styles.container} onLayout={onLayout}>
            <GraphCanvas width={width} height={height}>
              <Group>
                {canDrawGraph && (
                  <>
                    <Path
                      path={path}
                      strokeWidth={lineThickness}
                      style="stroke"
                      strokeJoin="round"
                      strokeCap="round"
                    >
                      <LinearGradient
                        start={vec(0, 0)}
                        end={vec(width, 0)}
                        colors={gradientColors}
                        positions={positions}
                      />
                    </Path>

                    {shouldFillGradient && (
                      <Path path={gradientPath}>
                        <LinearGradient
                          start={vec(0, 0)}
                          end={vec(0, height)}
                          colors={gradientFillColors}
                        />
                      </Path>
                    )}
                  </>
                )}
              </Group>

              {canDrawGraph && SelectionDot != null && (
                <SelectionDot
                  isActive={isActive}
                  color={color}
                  lineThickness={lineThickness}
                  circleX={circleX}
                  circleY={circleY}
                  {...(SelectionDot === DefaultSelectionDot && {
                    shadowColor: selectionDotShadowColor,
                  })}
                />
              )}

              {canDrawGraph && indicatorVisible && (
                <Group>
                  {indicatorPulsating && (
                    <Circle
                      cx={indicatorX}
                      cy={indicatorY}
                      r={indicatorPulseRadius}
                      opacity={indicatorPulseOpacity}
                      color={indicatorPulseColor}
                      style="fill"
                    />
                  )}

                  <Circle
                    cx={indicatorX}
                    cy={indicatorY}
                    r={indicatorBorderRadius}
                    color="#ffffff"
                  >
                    <Shadow dx={2} dy={2} color="rgba(0,0,0,0.2)" blur={4} />
                  </Circle>
                  <Circle
                    cx={indicatorX}
                    cy={indicatorY}
                    r={indicatorRadius}
                    color={color}
                  />
                </Group>
              )}
            </GraphCanvas>
          </View>

          {/* Bottom Label (min price) */}
          {BottomAxisLabel != null && (
            <View style={styles.axisRow}>
              <BottomAxisLabel />
            </View>
          )}
        </Reanimated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  axisRow: {
    height: 17,
  },
});
