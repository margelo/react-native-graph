import { useCallback, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  Button,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import type { LayoutChangeEvent } from 'react-native';
import { getYForValue } from 'react-native-graph';
// import StaticSafeAreaInsets from 'react-native-static-safe-area-insets'
import type {
  GraphPoint,
  GraphRange,
  LineGraphSeries,
} from 'react-native-graph';
import { Toggle } from '../components/Toggle';
import {
  generateRandomGraphData,
  generateShiftedGraphData,
  generateSinusGraphData,
} from '../data/GraphData';
import { useColors } from '../hooks/useColors';
import { RENDERERS } from '../Renderers';
import { hapticFeedback } from '../utils/HapticFeedback';

const POINT_COUNT = 70;
const POINTS = generateRandomGraphData(POINT_COUNT);
const COLOR = '#6a7ee7';
const SECOND_COLOR = '#e7a36a';
const GRADIENT_FILL_COLORS = ['#7476df5D', '#7476df4D', '#7476df00'];
const LINE_COLORS = ['#e7716a', '#6a7ee7', '#6ae7a8'];
const SMALL_POINTS = generateSinusGraphData(9);
const GRID_LINES = { horizontal: 4, vertical: 5 };
const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;
// The graph's default verticalPadding, which equals the default lineThickness.
const GRAPH_VERTICAL_PADDING = 3;

function getMinMaxPoints(points: GraphPoint[]): GraphPoint[] {
  const [first] = points;
  if (first == null) return [];

  let min = first;
  let max = first;
  for (const point of points) {
    if (point.value < min.value) min = point;
    if (point.value > max.value) max = point;
  }
  return [min, max];
}
const HAS_TGFX = 'tgfx' in RENDERERS;

export function GraphPage() {
  const colors = useColors();
  const { width: windowWidth } = useWindowDimensions();

  const [isAnimated, setIsAnimated] = useState(true);
  const [drawEveryPoint, setDrawEveryPoint] = useState(false);
  const [isLinearCurve, setIsLinearCurve] = useState(false);
  const [enablePanGesture, setEnablePanGesture] = useState(true);
  const [enableHorizontalPan, setEnableHorizontalPan] = useState(false);
  const [persistSelectedDot, setPersistSelectedDot] = useState(false);
  const [isScrollable, setIsScrollable] = useState(false);
  const [enableFadeInEffect, setEnableFadeInEffect] = useState(false);
  const [enableCustomSelectionDot, setEnableCustomSelectionDot] =
    useState(false);
  const [enableGradient, setEnableGradient] = useState(false);
  const [enableLineColors, setEnableLineColors] = useState(false);
  const [enableRange, setEnableRange] = useState(false);
  const [enableIndicator, setEnableIndicator] = useState(false);
  const [indicatorPulsating, setIndicatorPulsating] = useState(false);
  const [enableAxisLabels, setEnableAxisLabels] = useState(false);
  const [useTgfx, setUseTgfx] = useState(false);
  const [showMultipleLines, setShowMultipleLines] = useState(false);
  const [enableGridLines, setEnableGridLines] = useState(false);
  const [enableMinMaxLines, setEnableMinMaxLines] = useState(false);
  const [graphHeight, setGraphHeight] = useState(0);
  const [enableTickMarks, setEnableTickMarks] = useState(false);

  const { LineGraph, MultiLineGraph, SelectionDot } =
    useTgfx && 'tgfx' in RENDERERS ? RENDERERS.tgfx : RENDERERS.Skia;

  const [points, setPoints] = useState(POINTS);
  const [secondPoints, setSecondPoints] = useState(() =>
    generateShiftedGraphData(POINT_COUNT)
  );

  const refreshData = useCallback(() => {
    setPoints(generateRandomGraphData(POINT_COUNT));
    setSecondPoints(generateShiftedGraphData(POINT_COUNT));
    hapticFeedback();
  }, []);

  const series: LineGraphSeries[] = useMemo(
    () => [
      { points, color: COLOR, enableFadeInMask: enableFadeInEffect },
      {
        points: secondPoints,
        color: SECOND_COLOR,
        lineThickness: 2,
        enableFadeInMask: enableFadeInEffect,
      },
    ],
    [enableFadeInEffect, points, secondPoints]
  );

  const highestDate = useMemo(
    () =>
      points.length !== 0 && points[points.length - 1] != null
        ? points[points.length - 1]!.date
        : undefined,
    [points]
  );
  const range: GraphRange | undefined = useMemo(() => {
    // if range is disabled, default to infinite range (undefined)
    if (!enableRange) return undefined;

    if (points.length !== 0 && highestDate != null) {
      return {
        x: {
          min: points[0]!.date,
          max: new Date(highestDate.getTime() + 50 * 1000 * 60 * 60 * 24),
        },
        y: {
          min: -200,
          max: 200,
        },
      };
    } else {
      return {
        y: {
          min: -200,
          max: 200,
        },
      };
    }
  }, [enableRange, highestDate, points]);

  const tickMarks = useMemo(() => {
    const firstDate = points[0]?.date;
    const lastDate = range?.x?.max ?? highestDate;
    if (!enableTickMarks || firstDate == null || lastDate == null)
      return undefined;

    const dates: Date[] = [];
    for (
      let time = firstDate.getTime();
      time <= lastDate.getTime();
      time += WEEK_IN_MS
    ) {
      dates.push(new Date(time));
    }
    return dates;
  }, [enableTickMarks, highestDate, points, range]);

  const minMaxPoints = useMemo(() => getMinMaxPoints(points), [points]);
  const onGraphLayout = useCallback(
    ({ nativeEvent }: LayoutChangeEvent) =>
      setGraphHeight(nativeEvent.layout.height),
    []
  );
  // The axis label rows sit outside the canvas, so the guides would miss the line.
  const showMinMaxLines =
    enableMinMaxLines && !showMultipleLines && !enableAxisLabels;

  const TopAxisLabel = useCallback(
    () => (
      <Text style={[styles.axisLabel, { color: colors.foreground }]}>
        Max {Math.max(...points.map((p) => p.value)).toFixed(0)}
      </Text>
    ),
    [colors.foreground, points]
  );
  const BottomAxisLabel = useCallback(
    () => (
      <Text style={[styles.axisLabel, { color: colors.foreground }]}>
        Min {Math.min(...points.map((p) => p.value)).toFixed(0)}
      </Text>
    ),
    [colors.foreground, points]
  );

  const graph = (
    <View
      style={
        isScrollable
          ? { width: windowWidth * 3, height: windowWidth / 1.4 }
          : styles.graph
      }
      onLayout={onGraphLayout}
    >
      {showMultipleLines ? (
        <MultiLineGraph
          style={styles.fill}
          series={series}
          checkExactPoints={!drawEveryPoint}
          range={range}
        />
      ) : (
        <LineGraph
          style={styles.fill}
          animated={isAnimated}
          color={COLOR}
          points={points}
          checkExactPoints={!drawEveryPoint}
          // curve only applies to the static renderer.
          curve={!isAnimated && isLinearCurve ? 'linear' : undefined}
          lineColors={enableLineColors ? LINE_COLORS : undefined}
          gradientFillColors={enableGradient ? GRADIENT_FILL_COLORS : undefined}
          enablePanGesture={enablePanGesture}
          // Horizontal slop claims sideways drags, which a horizontal parent ScrollView needs to scroll.
          panGestureHorizontalSlop={
            enableHorizontalPan && !isScrollable ? 8 : undefined
          }
          persistSelectedDot={persistSelectedDot}
          enableFadeInMask={enableFadeInEffect}
          onGestureStart={hapticFeedback}
          SelectionDot={enableCustomSelectionDot ? SelectionDot : undefined}
          selectionDotShadowColor={COLOR}
          range={range}
          enableIndicator={enableIndicator}
          horizontalPadding={enableIndicator ? 15 : 0}
          indicatorPulsating={indicatorPulsating}
          TopAxisLabel={enableAxisLabels ? TopAxisLabel : undefined}
          BottomAxisLabel={enableAxisLabels ? BottomAxisLabel : undefined}
          gridLines={enableGridLines ? GRID_LINES : undefined}
          tickMarks={tickMarks}
        />
      )}
      {showMinMaxLines &&
        minMaxPoints.map((point, index) => (
          <View
            key={index}
            pointerEvents="none"
            style={[
              styles.guideLine,
              {
                borderColor: colors.foreground,
                top: getYForValue({
                  value: point.value,
                  points,
                  range,
                  canvasHeight: graphHeight,
                  verticalPadding: GRAPH_VERTICAL_PADDING,
                }),
              },
            ]}
          />
        ))}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.row}>
        <Text style={[styles.title, { color: colors.foreground }]}>
          react-native-graph
        </Text>
        <LineGraph
          style={styles.miniGraph}
          animated={false}
          color={colors.foreground}
          points={SMALL_POINTS}
        />
      </View>

      <View style={styles.spacer} />

      {isScrollable ? (
        <GestureScrollView
          horizontal={true}
          style={styles.graphScrollView}
          showsHorizontalScrollIndicator={false}
        >
          {graph}
        </GestureScrollView>
      ) : (
        graph
      )}

      <Button title="Refresh" onPress={refreshData} />

      <ScrollView
        style={styles.controlsScrollView}
        contentContainerStyle={styles.controlsScrollViewContent}
      >
        {HAS_TGFX && (
          <Toggle
            title="Render with tgfx:"
            isEnabled={useTgfx}
            setIsEnabled={setUseTgfx}
          />
        )}
        <Toggle
          title="Multiple lines:"
          isEnabled={showMultipleLines}
          setIsEnabled={setShowMultipleLines}
        />
        <Toggle
          title="Animated:"
          isEnabled={isAnimated}
          setIsEnabled={setIsAnimated}
        />
        <Toggle
          title="Draw every point:"
          isEnabled={drawEveryPoint}
          setIsEnabled={setDrawEveryPoint}
        />
        <Toggle
          title="Linear curve (static):"
          isEnabled={isLinearCurve}
          setIsEnabled={setIsLinearCurve}
        />
        <Toggle
          title="Enable Gesture:"
          isEnabled={enablePanGesture}
          setIsEnabled={setEnablePanGesture}
        />
        <Toggle
          title="Horizontal Pan:"
          isEnabled={enableHorizontalPan}
          setIsEnabled={setEnableHorizontalPan}
        />
        <Toggle
          title="Horizontal Scroll:"
          isEnabled={isScrollable}
          setIsEnabled={setIsScrollable}
        />
        <Toggle
          title="Persist Selected Dot:"
          isEnabled={persistSelectedDot}
          setIsEnabled={setPersistSelectedDot}
        />
        <Toggle
          title="Enable Fade-in effect:"
          isEnabled={enableFadeInEffect}
          setIsEnabled={setEnableFadeInEffect}
        />
        <Toggle
          title="Custom Selection Dot:"
          isEnabled={enableCustomSelectionDot}
          setIsEnabled={setEnableCustomSelectionDot}
        />
        <Toggle
          title="Enable Gradient:"
          isEnabled={enableGradient}
          setIsEnabled={setEnableGradient}
        />
        <Toggle
          title="Multicolor Line:"
          isEnabled={enableLineColors}
          setIsEnabled={setEnableLineColors}
        />
        <Toggle
          title="Enable Range:"
          isEnabled={enableRange}
          setIsEnabled={setEnableRange}
        />
        <Toggle
          title="Enable Indicator:"
          isEnabled={enableIndicator}
          setIsEnabled={setEnableIndicator}
        />
        <Toggle
          title="Indicator pulsating:"
          isEnabled={indicatorPulsating}
          setIsEnabled={setIndicatorPulsating}
        />
        <Toggle
          title="Axis Labels:"
          isEnabled={enableAxisLabels}
          setIsEnabled={setEnableAxisLabels}
        />
        <Toggle
          title="Grid lines:"
          isEnabled={enableGridLines}
          setIsEnabled={setEnableGridLines}
        />
        <Toggle
          title="Min/max lines:"
          isEnabled={enableMinMaxLines}
          setIsEnabled={setEnableMinMaxLines}
        />
        <Toggle
          title="Weekly tick marks:"
          isEnabled={enableTickMarks}
          setIsEnabled={setEnableTickMarks}
        />
      </ScrollView>

      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 42 + 15,
    paddingBottom: 42 + 15,
  },
  spacer: {
    flexGrow: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '700',
    paddingHorizontal: 15,
  },
  graph: {
    alignSelf: 'center',
    width: '100%',
    aspectRatio: 1.4,
    marginVertical: 20,
  },
  graphScrollView: {
    // ScrollView shrinks by default, which would clip the graph when the controls are long.
    flexGrow: 0,
    flexShrink: 0,
    marginVertical: 20,
  },
  fill: {
    flex: 1,
  },
  guideLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
  },
  axisLabel: {
    fontSize: 12,
    paddingHorizontal: 15,
  },
  miniGraph: {
    width: 40,
    height: 35,
    marginLeft: 5,
  },
  controlsScrollView: {
    flexGrow: 1,
    paddingHorizontal: 15,
  },
  controlsScrollViewContent: {
    justifyContent: 'center',
  },
});
