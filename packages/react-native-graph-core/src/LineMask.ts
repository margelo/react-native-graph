/**
 * Alpha-only gradient stops for a multicolor line. A `dstIn` blend keeps the
 * line colors and takes their alpha from these, so they match the stops of a
 * single-color line: the line after the finger stays at 0.2 alpha.
 */
const DIMMED = 'rgba(0, 0, 0, 0.2)';

/** The animated line's mask, for the positions `[0, fadeInEnd, pathEnd, pathEnd, 1]`. */
export const LINE_MASK = ['black', 'black', 'black', DIMMED, DIMMED];
/** {@link LINE_MASK} with the fade-in at the start of the line. */
export const FADE_IN_LINE_MASK = [
  'transparent',
  'black',
  'black',
  DIMMED,
  DIMMED,
];
/** How much of the graph's width the fade-in covers. */
export const DEFAULT_FADE_IN_LENGTH = 0.15;
/** The static line's fade-in, from transparent to opaque. */
export const FADE_IN_MASK = ['transparent', 'black'];
