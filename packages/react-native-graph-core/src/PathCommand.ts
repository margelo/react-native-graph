/** Verb ids match Skia's `PathVerb`, so commands pass straight to `Skia.Path.MakeFromCmds`. */
export const PathVerb = {
  Move: 0,
  Line: 1,
  Cubic: 4,
} as const;

/** A verb followed by its point coordinates, in Skia's `toCmds()` layout. */
export type PathCommand = number[];

export interface Point {
  x: number;
  y: number;
}
