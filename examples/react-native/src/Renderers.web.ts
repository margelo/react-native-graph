import { LineGraph as SkiaLineGraph } from 'react-native-graph';
import { SelectionDot as SkiaSelectionDot } from './components/CustomSelectionDot';

// react-native-tgfx has no web support, so the web build draws with Skia only.
export const RENDERERS = {
  Skia: { LineGraph: SkiaLineGraph, SelectionDot: SkiaSelectionDot },
};
