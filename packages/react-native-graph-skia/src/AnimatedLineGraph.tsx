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
  Blend,
  LinearGradient,
  Path,
  vec,
  Group,
  mix,
  Circle,
  Shadow,
} from '@shopify/react-native-skia';
import type { SkPath } from '@shopify/react-native-skia';

import type { AnimatedLineGraphProps, GraphPoint } from './LineGraphProps';
import { getPersistedPointX } from './core/utils/getPersistedPointX';
import { SelectionDot as DefaultSelectionDot } from './SelectionDot';
import { GridLines } from './GridLines';
import { TickMarks } from './TickMarks';
import {
  createGraphPath,
  createGraphPathWithGradient,
  getGraphPathRange,
  getXInRange,
  getPointsInRange,
  hasDrawableArea,
} from './core/CreateGraphPath';
import { GraphCanvas } from './GraphCanvas';
import type { GraphPathRange } from './core/CreateGraphPath';
import { PathVerb } from './core/PathCommand';
import type { PathCommand } from './core/PathCommand';
import { getColorWithAlpha } from './utils/getColorWithAlpha';
import { usePanGesture } from './hooks/usePanGesture';
import { getGradientColors } from './utils/getGradientColors';
import { FADE_IN_LINE_MASK, LINE_MASK } from './core/LineMask';
import { getYForX } from './core/GetYForX';
import { getClosestPointIndex } from './core/utils/getClosestPointIndex';
import { isGestureTransition } from './utils/isGestureTransition';
import { toSkPath } from './utils/toSkPath';
import { getPathTransition } from './utils/getPathTransition';
import type { PathTransition } from './utils/getPathTransition';
import {
  INDICATOR_BORDER_MULTIPLIER,
  INDICATOR_PULSE_BLUR_RADIUS_BIG,
  INDICATOR_PULSE_BLUR_RADIUS_SMALL,
  INDICATOR_RADIUS,
} from './core/Indicator';

function interpolatePath(
  transition: PathTransition,
  progress: number,
  baseline: SkPath
): SkPath {
  'worklet';

  const from = transition.from ?? baseline;
  const to = transition.to ?? baseline;
  if (transition.isCrossfade) return to;
  return to.interpolate(from, progress) ?? to;
}

function createBaselinePath(width: number, height: number): SkPath {
  const centerY = height / 2;
  const commands: PathCommand[] = [[PathVerb.Move, 0, centerY]];
  for (let pixelX = 0; pixelX < width - 1; pixelX += 2) {
    commands.push([
      PathVerb.Cubic,
      pixelX,
      centerY,
      pixelX,
      centerY,
      pixelX,
      centerY,
    ]);
  }
  return toSkPath(commands);
}

const INDICATOR_SPRING = {
  mass: 1,
  stiffness: 1000,
  damping: 50,
  velocity: 0,
};

export function AnimatedLineGraph({
  points: allPoints,
  color,
  gradientFillColors: fillColors,
  lineColors,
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
  gridLines,
  tickMarks,
  persistSelectedDot = false,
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
  const isSelectionDotVisible = useSharedValue(false);
  // The canvas x of a dot kept after the gesture ended, or null without one.
  const persistedX = useSharedValue<number | null>(null);
  const indicatorRadius = useSharedValue(INDICATOR_RADIUS);
  const indicatorBorderRadius = useDerivedValue(
    () => indicatorRadius.value * INDICATOR_BORDER_MULTIPLIER
  );

  // A persisted dot hides the indicator, so it hides the pulse ring too.
  const pulseTrigger = useDerivedValue(() =>
    isSelectionDotVisible.value ? 1 : 0
  );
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

  const straightLine = useMemo(
    () => createBaselinePath(width, height),
    [height, width]
  );
  const paths = useSharedValue<PathTransition>({});
  const gradientPaths = useSharedValue<PathTransition>({});
  const commands = useSharedValue<PathCommand[]>([]);
  const [commandsChanged, setCommandsChanged] = useState(0);
  const pointSelectedIndex = useRef<number | undefined>(undefined);
  // The point last reported to onPointSelected, and the one a persisted dot shows.
  const selectedPoint = useRef<GraphPoint | undefined>(undefined);
  const persistedPoint = useRef<GraphPoint | undefined>(undefined);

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
      selectedPoint.current = undefined;
      setCommandsChanged(0);
      return;
    }

    let pathCommands;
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

      pathCommands = pathNew;
      gradientPath = toSkPath(gradientPathNew);
    } else {
      pathCommands = createGraphPath(createGraphPathProps);
    }

    const path = toSkPath(pathCommands);
    commands.value = pathCommands;

    if (gradientPath != null) {
      gradientPaths.value = getPathTransition(
        gradientPaths.value,
        gradientPath,
        interpolateProgress.value,
        straightLine
      );
    }
    paths.value = getPathTransition(
      paths.value,
      path,
      interpolateProgress.value,
      straightLine
    );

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

  const strokeColors = useMemo(
    () => getGradientColors(lineColors),
    [lineColors]
  );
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
    () => interpolatePath(paths.value, interpolateProgress.value, straightLine),
    [interpolateProgress]
  );
  const pathOpacity = useDerivedValue(() =>
    paths.value.isCrossfade ? interpolateProgress.value : 1
  );
  const previousPath = useDerivedValue(() => paths.value.from ?? straightLine);
  const previousPathOpacity = useDerivedValue(() =>
    paths.value.isCrossfade ? 1 - interpolateProgress.value : 0
  );

  const gradientPath = useDerivedValue(
    () =>
      interpolatePath(
        gradientPaths.value,
        interpolateProgress.value,
        straightLine
      ),
    [interpolateProgress]
  );
  const gradientPathOpacity = useDerivedValue(() =>
    gradientPaths.value.isCrossfade ? interpolateProgress.value : 1
  );
  const previousGradientPath = useDerivedValue(
    () => gradientPaths.value.from ?? straightLine
  );
  const previousGradientPathOpacity = useDerivedValue(() =>
    gradientPaths.value.isCrossfade ? 1 - interpolateProgress.value : 0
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
          selectedPoint.current = dataPoint;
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
      const selectionX = isActive.value ? x.value : persistedX.value;
      if (!canDrawGraph || selectionX == null) return null;

      return {
        fingerX: selectionX,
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
      persistedX,
      width,
      x,
    ]
  );

  const resetSelection = useCallback(() => {
    persistedPoint.current = undefined;
    persistedX.value = null;
    // A new gesture may already have shown the dot again on the UI thread.
    if (!isActive.value) isSelectionDotVisible.value = false;
    indicatorRadius.value = withSpring(INDICATOR_RADIUS, INDICATOR_SPRING);
    pathEnd.value = 1;
    if (shouldPulsate) startPulsating();
  }, [
    indicatorRadius,
    isActive,
    isSelectionDotVisible,
    pathEnd,
    persistedX,
    shouldPulsate,
    startPulsating,
  ]);

  const updatePersistedSelection = useCallback(() => {
    const point = persistedPoint.current;
    if (point == null) return;

    const pointX = persistSelectedDot
      ? getPersistedPointX({
          point,
          pointsInRange,
          drawingWidth,
          horizontalPadding,
          xRange: pathRange.x,
        })
      : undefined;
    if (pointX == null) {
      resetSelection();
      return;
    }

    persistedX.value = pointX;
  }, [
    drawingWidth,
    horizontalPadding,
    pathRange.x,
    persistSelectedDot,
    persistedX,
    pointsInRange,
    resetSelection,
  ]);

  const setIsActive = useCallback(
    (active: boolean) => {
      if (active) {
        persistedPoint.current = undefined;
        persistedX.value = null;
        indicatorRadius.value = withSpring(0, INDICATOR_SPRING);
        onGestureStart?.();
        stopPulsating();
        return;
      }

      onGestureEnd?.();
      pointSelectedIndex.current = undefined;
      // The data can shift during a pan. Keep the point reported to the caller.
      persistedPoint.current = persistSelectedDot
        ? selectedPoint.current
        : undefined;
      selectedPoint.current = undefined;
      if (persistedPoint.current == null) resetSelection();
      else updatePersistedSelection();
    },
    [
      indicatorRadius,
      onGestureEnd,
      onGestureStart,
      persistSelectedDot,
      persistedX,
      resetSelection,
      stopPulsating,
      updatePersistedSelection,
    ]
  );

  useAnimatedReaction(
    // Reading isActive selects the point again when a new gesture starts at the same x.
    () => (isActive.value ? x.value : null),
    (fingerX) => {
      if (canDrawGraph && fingerX != null) {
        runOnJS(setFingerPoint)(fingerX);
      }
    },
    [canDrawGraph, isActive, setFingerPoint, x]
  );

  useAnimatedReaction(
    () => isActive.value,
    (active, previous) => {
      if (!isGestureTransition(active, previous)) return;
      if (active || !persistSelectedDot) isSelectionDotVisible.value = active;
      runOnJS(setIsActive)(active);
    },
    [isActive, isSelectionDotVisible, persistSelectedDot, setIsActive]
  );

  useEffect(() => {
    if (pointsInRange.length === 0) pathEnd.value = 1;
  }, [pathEnd, pointsInRange.length]);

  useEffect(() => {
    updatePersistedSelection();
  }, [commandsChanged, updatePersistedSelection]);

  useEffect(() => {
    // setIsActive and resetSelection restart the pulse once a gesture or a persisted dot ends.
    if (shouldPulsate && !isActive.value && persistedPoint.current == null)
      startPulsating();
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
              {gridLines != null && (
                <GridLines
                  {...gridLines}
                  canvasWidth={width}
                  canvasHeight={height}
                  horizontalPadding={horizontalPadding}
                  verticalPadding={verticalPadding}
                />
              )}
              <Group>
                {canDrawGraph && (
                  <>
                    {[
                      {
                        key: 'previous',
                        path: previousPath,
                        opacity: previousPathOpacity,
                      },
                      { key: 'current', path, opacity: pathOpacity },
                    ].map(({ key, path: strokePath, opacity }) => (
                      <Path
                        key={key}
                        path={strokePath}
                        opacity={opacity}
                        strokeWidth={lineThickness}
                        style="stroke"
                        strokeJoin="round"
                        strokeCap="round"
                      >
                        {strokeColors != null ? (
                          // dstIn keeps the line colors and takes alpha from the fade/selection mask.
                          <Blend mode="dstIn">
                            <LinearGradient
                              start={vec(0, 0)}
                              end={vec(width, 0)}
                              colors={strokeColors}
                            />
                            <LinearGradient
                              start={vec(0, 0)}
                              end={vec(width, 0)}
                              colors={
                                enableFadeInMask ? FADE_IN_LINE_MASK : LINE_MASK
                              }
                              positions={positions}
                            />
                          </Blend>
                        ) : (
                          <LinearGradient
                            start={vec(0, 0)}
                            end={vec(width, 0)}
                            colors={gradientColors}
                            positions={positions}
                          />
                        )}
                      </Path>
                    ))}

                    {shouldFillGradient &&
                      [
                        {
                          key: 'previous',
                          path: previousGradientPath,
                          opacity: previousGradientPathOpacity,
                        },
                        {
                          key: 'current',
                          path: gradientPath,
                          opacity: gradientPathOpacity,
                        },
                      ].map(({ key, path: fillPath, opacity }) => (
                        <Path key={key} path={fillPath} opacity={opacity}>
                          <LinearGradient
                            start={vec(0, 0)}
                            end={vec(0, height)}
                            colors={gradientFillColors}
                          />
                        </Path>
                      ))}
                  </>
                )}
              </Group>

              {tickMarks != null && (
                <TickMarks
                  dates={tickMarks}
                  xRange={pathRange.x}
                  canvasWidth={width}
                  canvasHeight={height}
                  horizontalPadding={horizontalPadding}
                  color={color}
                />
              )}

              {canDrawGraph && SelectionDot != null && (
                <SelectionDot
                  isActive={isSelectionDotVisible}
                  color={color}
                  lineThickness={lineThickness}
                  circleX={circleX}
                  circleY={circleY}
                  shadowColor={selectionDotShadowColor}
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
