/** Radius of the built-in indicator's dot, without its border. */
export const INDICATOR_RADIUS = 7;
export const INDICATOR_BORDER_WIDTH = 2.1;
/** How far the pulse ring grows past the border. */
export const INDICATOR_PULSE_GROWTH = 20;
/** Alpha of the graph color in the pulse ring. */
export const INDICATOR_PULSE_OPACITY = 0.4;
/** The padding that keeps the built-in indicator from being cut off at the sides. */
export const INDICATOR_PADDING = Math.ceil(
  INDICATOR_RADIUS + INDICATOR_BORDER_WIDTH
);
