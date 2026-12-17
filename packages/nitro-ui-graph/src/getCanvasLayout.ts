import type { CanvasProps } from 'nitro-ui-tgfx';

export type CanvasLayout = NonNullable<CanvasProps['layout']>;

export interface GraphCanvas {
  /** The canvas layout: `width` and `height`, overridden by every key in the `layout` prop. */
  layout: CanvasLayout;
  /** Width the path is built for. */
  width: number;
  /** Height the path is built for. */
  height: number;
}

/**
 * The size the graph draws at, and the canvas layout.
 *
 * The canvas gets `layout` as given, on top of the `width` and `height` props, so percentages,
 * `flex`, and `aspectRatio` still let the parent size the canvas. The path uses numeric `width`
 * and `height` from `layout` over the props, clamped by numeric min and max sizes the way Yoga
 * does. NitroUI has no per-view layout callback yet, so a size the parent computes can't reach
 * the path: it draws at the `width` and `height` props instead.
 */
export function getCanvasLayout(
  layout: CanvasLayout | undefined,
  width: number,
  height: number
): GraphCanvas {
  return {
    layout: { width, height, ...layout },
    width: clampSize(
      toNumber(layout?.width) ?? width,
      toNumber(layout?.minWidth),
      toNumber(layout?.maxWidth)
    ),
    height: clampSize(
      toNumber(layout?.height) ?? height,
      toNumber(layout?.minHeight),
      toNumber(layout?.maxHeight)
    ),
  };
}

/** Yoga applies the max size first, so a min size wins when the two conflict. */
function clampSize(
  size: number,
  minSize: number | undefined,
  maxSize: number | undefined
): number {
  return Math.max(minSize ?? -Infinity, Math.min(maxSize ?? Infinity, size));
}

function toNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}
