import type { CanvasProps } from 'nitro-ui-tgfx';

export type CanvasLayout = NonNullable<CanvasProps['layout']>;

export interface GraphCanvas {
  /** The canvas layout, sized exactly to `width` × `height`. */
  layout: CanvasLayout;
  /** Width the path is built for. */
  width: number;
  /** Height the path is built for. */
  height: number;
}

/** Layout keys that NitroUI would resolve to a size the graph can't measure yet. */
const UNMEASURABLE_SIZE_OVERRIDES = {
  flex: undefined,
  flexGrow: undefined,
  flexShrink: undefined,
  minWidth: undefined,
  maxWidth: undefined,
  minHeight: undefined,
  maxHeight: undefined,
  aspectRatio: undefined,
} satisfies Partial<Record<keyof CanvasLayout, undefined>>;

/**
 * The size the graph draws at, and a canvas layout that keeps the canvas at that size.
 *
 * Numeric `width` and `height` in `layout` win over the props, clamped by numeric min and max
 * sizes the way Yoga does, so the path and the canvas use the same size. NitroUI has no per-view
 * layout callback yet, so sizes it would compute (percentages, `flex`, `aspectRatio`) are cleared.
 */
export function getCanvasLayout(
  layout: CanvasLayout | undefined,
  width: number,
  height: number
): GraphCanvas {
  const canvasWidth = clampSize(
    toNumber(layout?.width) ?? width,
    toNumber(layout?.minWidth),
    toNumber(layout?.maxWidth)
  );
  const canvasHeight = clampSize(
    toNumber(layout?.height) ?? height,
    toNumber(layout?.minHeight),
    toNumber(layout?.maxHeight)
  );
  return {
    layout: {
      ...layout,
      ...UNMEASURABLE_SIZE_OVERRIDES,
      width: canvasWidth,
      height: canvasHeight,
    },
    width: canvasWidth,
    height: canvasHeight,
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
