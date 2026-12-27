import { useMemo, useState } from 'react';
import {
  TapGestureRecognizer,
  Text,
  View,
  useColorScheme,
  useSafeAreaInsets,
} from 'nitro-ui-renderer';
import { LineGraph, MultiLineGraph } from 'nitro-ui-graph';
import type { GraphPoint } from 'nitro-ui-graph';
import { generateRandomGraphData } from './data';

const POINT_COUNT = 100;
const GRAPH_HEIGHT = 300;
const COLOR = '#4484B2';
const SECOND_COLOR = '#DA8051';
const GRID_LINES = { horizontal: 4, vertical: 5 };
const WEEK = 7 * 24 * 60 * 60 * 1000;
const LINE_COLORS = ['#e7716a', '#4484B2', '#6ae7a8'];
// The second line starts later, to show series sharing one time scale.
const SECOND_LINE_FIRST_DAY = 20;
const LIGHT_BACKGROUND = { background: '#ffffff' };
const DARK_BACKGROUND = { background: '#000000' };
const BUTTON_STYLE = {
  background: 'rgba(120, 120, 128, 0.16)',
  cornerRadius: 8,
};

export function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const [points, setPoints] = useState(() =>
    generateRandomGraphData(POINT_COUNT)
  );
  const [secondPoints, setSecondPoints] = useState(() =>
    generateRandomGraphData(POINT_COUNT, SECOND_LINE_FIRST_DAY)
  );
  const [isGradientEnabled, setIsGradientEnabled] = useState(true);
  const [showMultipleLines, setShowMultipleLines] = useState(false);
  const [isLinearCurve, setIsLinearCurve] = useState(false);
  const [isGridEnabled, setIsGridEnabled] = useState(false);
  const [areTicksEnabled, setAreTicksEnabled] = useState(false);
  const [isMulticolor, setIsMulticolor] = useState(false);
  const [persistSelectedDot, setPersistSelectedDot] = useState(false);
  const [isFadeInEnabled, setIsFadeInEnabled] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<GraphPoint>();
  const tickMarks = useMemo(() => {
    const first = points[0]?.date.getTime();
    const last = points[points.length - 1]?.date.getTime();
    if (!areTicksEnabled || first == null || last == null) return undefined;
    const dates: Date[] = [];
    for (let time = first; time <= last; time += WEEK)
      dates.push(new Date(time));
    return dates;
  }, [areTicksEnabled, points]);
  const series = useMemo(
    () => [
      { points, color: COLOR },
      { points: secondPoints, color: SECOND_COLOR, enableFadeInMask: true },
    ],
    [points, secondPoints]
  );
  // Refreshed points keep their dates, and so does a kept selection.
  const shownPoint = points.find(
    ({ date }) => date.getTime() === selectedPoint?.date.getTime()
  );
  const textColor = isDarkMode ? 'white' : 'black';

  return (
    <View
      layout={{ flex: 1, paddingTop: insets.top + 16 }}
      style={isDarkMode ? DARK_BACKGROUND : LIGHT_BACKGROUND}
    >
      <Text
        fontSize={28}
        fontWeight="bold"
        color={textColor}
        layout={{ marginHorizontal: 16, marginBottom: 24 }}
      >
        NitroUI Graph
      </Text>
      <Text
        fontSize={17}
        color={textColor}
        layout={{ marginHorizontal: 16, marginBottom: 8 }}
      >
        {formatPoint(shownPoint ?? points[points.length - 1])}
      </Text>
      {showMultipleLines ? (
        <MultiLineGraph series={series} height={GRAPH_HEIGHT} />
      ) : (
        <LineGraph
          points={points}
          height={GRAPH_HEIGHT}
          color={COLOR}
          animated
          enablePanGesture
          persistSelectedDot={persistSelectedDot}
          onPointSelected={setSelectedPoint}
          onGestureEnd={() => {
            if (!persistSelectedDot) setSelectedPoint(undefined);
          }}
          enableIndicator
          indicatorPulsating
          enableFadeInMask={isFadeInEnabled}
          curve={isLinearCurve ? 'linear' : 'bezier'}
          gridLines={isGridEnabled ? GRID_LINES : undefined}
          tickMarks={tickMarks}
          lineColors={isMulticolor ? LINE_COLORS : undefined}
          gradientFillColors={
            isGradientEnabled ? [`${COLOR}5D`, `${COLOR}00`] : undefined
          }
        />
      )}
      <View
        layout={{ flexDirection: 'row', flexWrap: 'wrap', margin: 16, gap: 12 }}
      >
        <Button
          label="Refresh"
          color={textColor}
          onTap={() => {
            setPoints(generateRandomGraphData(POINT_COUNT));
            setSecondPoints(
              generateRandomGraphData(POINT_COUNT, SECOND_LINE_FIRST_DAY)
            );
          }}
        />
        <Button
          label={isGradientEnabled ? 'Hide gradient' : 'Show gradient'}
          color={textColor}
          onTap={() => setIsGradientEnabled((enabled) => !enabled)}
        />
        <Button
          label={showMultipleLines ? 'Single line' : 'Multiple lines'}
          color={textColor}
          onTap={() => {
            setShowMultipleLines((enabled) => !enabled);
            setSelectedPoint(undefined);
          }}
        />
        <Button
          label={isLinearCurve ? 'Bezier curve' : 'Linear curve'}
          color={textColor}
          onTap={() => setIsLinearCurve((enabled) => !enabled)}
        />
        <Button
          label={isGridEnabled ? 'Hide grid' : 'Show grid'}
          color={textColor}
          onTap={() => setIsGridEnabled((enabled) => !enabled)}
        />
        <Button
          label={areTicksEnabled ? 'Hide ticks' : 'Show ticks'}
          color={textColor}
          onTap={() => setAreTicksEnabled((enabled) => !enabled)}
        />
        <Button
          label={isMulticolor ? 'Single color' : 'Multicolor'}
          color={textColor}
          onTap={() => setIsMulticolor((enabled) => !enabled)}
        />
        <Button
          label={persistSelectedDot ? 'Release selection' : 'Keep selection'}
          color={textColor}
          onTap={() => {
            setPersistSelectedDot((enabled) => !enabled);
            setSelectedPoint(undefined);
          }}
        />
        <Button
          label={isFadeInEnabled ? 'No fade-in' : 'Fade in'}
          color={textColor}
          onTap={() => setIsFadeInEnabled((enabled) => !enabled)}
        />
      </View>
    </View>
  );
}

function Button({
  label,
  color,
  onTap,
}: {
  label: string;
  color: string;
  onTap: () => void;
}) {
  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer();
    tap.onTap = onTap;
    return [tap];
  }, [onTap]);
  return (
    <Text
      color={color}
      layout={{ paddingHorizontal: 12, paddingVertical: 8 }}
      style={BUTTON_STYLE}
      gestureRecognizers={gestures}
    >
      {label}
    </Text>
  );
}

function formatPoint(point: GraphPoint | undefined): string {
  if (point == null) return ' ';
  return `${point.value.toFixed(2)} · ${point.date.toLocaleDateString()}`;
}
