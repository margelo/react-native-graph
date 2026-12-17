export type GradientFill =
  | { kind: 'solid'; color: string }
  | { kind: 'gradient'; colors: string[] };

/**
 * The paint for the fill below the line. TGFX needs two stops for a gradient and paints
 * fewer in its default black, so no stops draw no fill and one stop draws a solid fill.
 */
export function getGradientFill(
  colors: string[] | undefined
): GradientFill | undefined {
  const firstColor = colors?.[0];
  if (colors == null || firstColor == null) return undefined;
  return colors.length === 1
    ? { kind: 'solid', color: firstColor }
    : { kind: 'gradient', colors };
}
