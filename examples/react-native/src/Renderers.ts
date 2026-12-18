import { LineGraph as SkiaLineGraph } from 'react-native-graph';
import { LineGraph as TgfxLineGraph } from 'react-native-graph-tgfx';
import { SelectionDot as SkiaSelectionDot } from './components/CustomSelectionDot';
import { SelectionDot as TgfxSelectionDot } from './components/CustomTgfxSelectionDot';

/** Each graph renderer with the custom selection dot drawn for its canvas. */
export const RENDERERS = {
  Skia: { LineGraph: SkiaLineGraph, SelectionDot: SkiaSelectionDot },
  tgfx: { LineGraph: TgfxLineGraph, SelectionDot: TgfxSelectionDot },
};
