import type { Color } from 'react-native-tgfx';

/**
 * Returns colors a tgfx gradient can draw: undefined without colors, and a
 * single color twice, since a gradient needs at least two stops.
 */
export function getGradientColors(
  colors: Color[] | undefined
): Color[] | undefined {
  if (colors == null) return undefined;
  const [firstColor] = colors;
  if (firstColor == null) return undefined;
  return colors.length === 1 ? [firstColor, firstColor] : colors;
}
