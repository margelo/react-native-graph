import {
  LineGraph as SkiaLineGraph,
  MultiLineGraph as SkiaMultiLineGraph,
} from 'react-native-graph';
import {
  LineGraph as TgfxLineGraph,
  MultiLineGraph as TgfxMultiLineGraph,
} from 'react-native-graph-tgfx';
import { SelectionDot as SkiaSelectionDot } from './components/CustomSelectionDot';
import { SelectionDot as TgfxSelectionDot } from './components/CustomTgfxSelectionDot';

/** Each graph renderer with the custom selection dot drawn for its canvas. */
export const RENDERERS = {
  Skia: {
    LineGraph: SkiaLineGraph,
    MultiLineGraph: SkiaMultiLineGraph,
    SelectionDot: SkiaSelectionDot,
  },
  tgfx: {
    LineGraph: TgfxLineGraph,
    MultiLineGraph: TgfxMultiLineGraph,
    SelectionDot: TgfxSelectionDot,
  },
};
