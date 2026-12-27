import {
  LineGraph as SkiaLineGraph,
  MultiLineGraph as SkiaMultiLineGraph,
} from 'react-native-graph';
import { SelectionDot as SkiaSelectionDot } from './components/CustomSelectionDot';

// react-native-tgfx has no web support, so the web build draws with Skia only.
export const RENDERERS = {
  Skia: {
    LineGraph: SkiaLineGraph,
    MultiLineGraph: SkiaMultiLineGraph,
    SelectionDot: SkiaSelectionDot,
  },
};
