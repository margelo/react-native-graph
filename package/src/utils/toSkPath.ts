import { Skia } from '@shopify/react-native-skia';
import type { SkPath } from '@shopify/react-native-skia';
import type { PathCommand } from '../core/PathCommand';

export function toSkPath(commands: PathCommand[]): SkPath {
  const path = Skia.Path.MakeFromCmds(commands);
  // Skia returns null only for unknown verbs, which the core never emits.
  if (path == null)
    throw new Error(
      'react-native-graph: Skia rejected the graph path commands'
    );
  return path;
}
