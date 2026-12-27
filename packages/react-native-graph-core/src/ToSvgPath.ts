import { PathVerb } from './PathCommand';
import type { PathCommand } from './PathCommand';

/** Converts path commands to an SVG path string, such as tgfx's `<Path path>` prop takes. */
export function toSvgPath(commands: PathCommand[]): string {
  'worklet';

  let svg = '';
  for (const command of commands) {
    switch (command[0]) {
      case PathVerb.Move:
        svg += `M${command[1]} ${command[2]}`;
        break;
      case PathVerb.Line:
        svg += `L${command[1]} ${command[2]}`;
        break;
      case PathVerb.Cubic:
        svg += `C${command[1]} ${command[2]} ${command[3]} ${command[4]} ${command[5]} ${command[6]}`;
        break;
      default:
        throw new Error(
          `react-native-graph: Unsupported path verb ${command[0]}`
        );
    }
  }
  return svg;
}
