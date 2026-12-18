import { useMemo, useState } from 'react';
import {
  TapGestureRecognizer,
  Text,
  View,
  useColorScheme,
  useSafeAreaInsets,
} from 'nitro-ui-renderer';
import { LineGraph } from 'nitro-ui-graph-tgfx';
import { generateRandomGraphData } from './data';
import { useRootSize } from './useRootSize';

const POINT_COUNT = 100;
const GRAPH_HEIGHT = 300;
const COLOR = '#4484B2';
const LIGHT_BACKGROUND = { background: '#ffffff' };
const DARK_BACKGROUND = { background: '#000000' };
const BUTTON_STYLE = {
  background: 'rgba(120, 120, 128, 0.16)',
  cornerRadius: 8,
};

export function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const { width } = useRootSize();
  const [points, setPoints] = useState(() =>
    generateRandomGraphData(POINT_COUNT)
  );
  const [isGradientEnabled, setIsGradientEnabled] = useState(true);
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
      {width > 0 && (
        <LineGraph
          points={points}
          width={width}
          height={GRAPH_HEIGHT}
          color={COLOR}
          animated
          gradientFillColors={
            isGradientEnabled ? [`${COLOR}5D`, `${COLOR}00`] : undefined
          }
        />
      )}
      <View layout={{ flexDirection: 'row', margin: 16, gap: 12 }}>
        <Button
          label="Refresh"
          color={textColor}
          onTap={() => setPoints(generateRandomGraphData(POINT_COUNT))}
        />
        <Button
          label={isGradientEnabled ? 'Hide gradient' : 'Show gradient'}
          color={textColor}
          onTap={() => setIsGradientEnabled((enabled) => !enabled)}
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
