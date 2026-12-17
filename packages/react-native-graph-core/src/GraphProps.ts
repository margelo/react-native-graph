import type { GraphPoint, GraphRange } from './CreateGraphPath';

/** Props every graph takes, whatever renderer draws it. */
export interface GraphProps {
  /**
   * All points to be marked in the graph. Coordinate system will adjust to scale automatically.
   */
  points: GraphPoint[];
  /**
   * Range of the graph's x and y-axis. The range must be greater
   * than the range given by the points.
   */
  range?: GraphRange;
  /**
   * Color of the graph line (path)
   */
  color: string;
  /**
   * The width of the graph line (path)
   *
   * @default 3
   */
  lineThickness?: number;
  /**
   * Sample points to limit path density. Set to false to use every point at its
   * date-derived horizontal position. Large datasets create larger paths.
   *
   * @default true
   */
  checkExactPoints?: boolean;
}
