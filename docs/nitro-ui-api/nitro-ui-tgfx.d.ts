// The docs build doesn't install NitroUI. These are the parts of nitro-ui-tgfx that the graph's props use.
declare module 'nitro-ui-tgfx' {
  interface LayoutStyleProps {}
  interface SharedStyleProps {}

  export interface CanvasProps {
    layout?: LayoutStyleProps
    /** NitroUI style of the canvas */
    style?: SharedStyleProps
    /**
     * How Android composites the canvas. `'texture'` keeps its background transparent, `'layer'` is faster.
     *
     * @default 'texture'
     */
    composite?: 'layer' | 'texture'
  }
}
