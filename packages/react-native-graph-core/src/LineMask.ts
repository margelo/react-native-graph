/** Alpha of the line after the selected point. */
export const DEFAULT_UNSELECTED_LINE_OPACITY = 0.2;

/**
 * Alpha-only gradient stops for the animated line, for the positions
 * `[0, fadeInEnd, pathEnd, pathEnd, 1]`. A `dstIn` blend keeps the line colors
 * and takes their alpha from these.
 */
export function getLineMask(
  hasFadeIn: boolean,
  unselectedLineOpacity: number
): string[] {
  const dimmed = `rgba(0, 0, 0, ${unselectedLineOpacity})`;
  return [
    hasFadeIn ? 'transparent' : 'black',
    'black',
    'black',
    dimmed,
    dimmed,
  ];
}

/** The static line's fade-in, from transparent to opaque over its first 15%. */
export const FADE_IN_MASK = ['transparent', 'black'];
