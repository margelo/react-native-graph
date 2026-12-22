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
 *
 * @throws If `width` or `height` isn't a finite number of points, zero or more.
 */
export function getCanvasLayout(
  layout: CanvasLayout | undefined,
  width: number,
  height: number
): GraphCanvas {
  // TODO: measure the canvas and make `width` and `height` optional once NitroUI has onLayout (margelo/nitro-ui#1330).
  if (!isSize(width) || !isSize(height))
    throw new Error(
      `nitro-ui-graph-tgfx: LineGraph needs numeric width and height props (got ${width} x ${height}). NitroUI can't report a view's size yet, so the graph can't measure itself.`
    );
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

function isSize(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function toNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}
