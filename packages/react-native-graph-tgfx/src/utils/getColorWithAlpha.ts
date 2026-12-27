/* eslint-disable no-bitwise -- unpacks the 0xAARRGGBB number from processColor */
import { processColor } from 'react-native';

/**
 * Parses any React Native color string and returns it as `rgba()`, with its
 * own alpha multiplied by `alpha`.
 */
export function getColorWithAlpha(color: string, alpha: number): string {
  const processedColor = processColor(color);
  if (typeof processedColor !== 'number')
    throw new Error(`react-native-graph: "${color}" is not a valid color!`);

  // processColor returns 0xAARRGGBB, signed on Android.
  const argb = processedColor >>> 0;
  const red = (argb >>> 16) & 0xff;
  const green = (argb >>> 8) & 0xff;
  const blue = argb & 0xff;
  const colorAlpha = (argb >>> 24) / 255;
  return `rgba(${red}, ${green}, ${blue}, ${colorAlpha * alpha})`;
}
