import { PathVerb } from './PathCommand';
import type { PathCommand, Point } from './PathCommand';

// code from William Candillon

const SOLVER_TOLERANCE = 1e-8;

const round = (value: number, precision = 0): number => {
  'worklet';

  const factor = Math.pow(10, precision);
  return Math.round(value * factor) / factor;
};

// https://stackoverflow.com/questions/27176423/function-to-solve-cubic-equation-analytically
const cubeRoot = (x: number): number => {
  'worklet';

  const y = Math.pow(Math.abs(x), 1 / 3);
  return x < 0 ? -y : y;
};

const solveQuadratic = (a: number, b: number, c: number): number[] => {
  'worklet';

  if (Math.abs(a) < SOLVER_TOLERANCE) {
    if (Math.abs(b) < SOLVER_TOLERANCE) return [];
    return [-c / b];
  }

  const discriminant = b * b - 4 * a * c;
  if (Math.abs(discriminant) < SOLVER_TOLERANCE) return [-b / (2 * a)];
  if (discriminant > 0) {
    const squareRoot = Math.sqrt(discriminant);
    return [(-b + squareRoot) / (2 * a), (-b - squareRoot) / (2 * a)];
  }
  return [];
};

const solveReducedCubic = (p: number, q: number): number[] => {
  'worklet';

  if (Math.abs(p) < SOLVER_TOLERANCE) return [cubeRoot(-q)];
  if (Math.abs(q) < SOLVER_TOLERANCE) {
    if (p < 0) {
      const root = Math.sqrt(-p);
      return [0, root, -root];
    }
    return [0];
  }

  const discriminant = (q * q) / 4 + (p * p * p) / 27;
  if (Math.abs(discriminant) < SOLVER_TOLERANCE) {
    return [(-1.5 * q) / p, (3 * q) / p];
  }
  if (discriminant > 0) {
    const u = cubeRoot(-q / 2 - Math.sqrt(discriminant));
    return [u - p / (3 * u)];
  }

  const radius = 2 * Math.sqrt(-p / 3);
  const angle = Math.acos((3 * q) / p / radius) / 3;
  const step = (2 * Math.PI) / 3;
  return [
    radius * Math.cos(angle),
    radius * Math.cos(angle - step),
    radius * Math.cos(angle - 2 * step),
  ];
};

const solveCubic = (a: number, b: number, c: number, d: number): number[] => {
  'worklet';

  if (Math.abs(a) < SOLVER_TOLERANCE) return solveQuadratic(b, c, d);

  // Convert to depressed cubic t^3+pt+q = 0 (subst x = t - b/3a)
  const p = (3 * a * c - b * b) / (3 * a * a);
  const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
  const roots = solveReducedCubic(p, q);

  const offset = b / (3 * a);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i];
    if (root !== undefined) roots[i] = root - offset;
  }

  return roots;
};

const evaluateCubicBezier = (
  t: number,
  from: number,
  c1: number,
  c2: number,
  to: number
): number => {
  'worklet';

  const remaining = 1 - t;
  const a = remaining ** 3 * from;
  const b = 3 * remaining ** 2 * t * c1;
  const c = 3 * remaining * t ** 2 * c2;
  const d = t ** 3 * to;
  return a + b + c + d;
};

export const cubicBezierYForX = (
  x: number,
  a: Point,
  b: Point,
  c: Point,
  d: Point,
  precision = 2
): number => {
  'worklet';

  // A vertical curve has no single y for its x; use its end point.
  if (a.x === d.x) return d.y;

  const pa = -a.x + 3 * b.x - 3 * c.x + d.x;
  const pb = 3 * a.x - 6 * b.x + 3 * c.x;
  const pc = -3 * a.x + 3 * b.x;
  const pd = a.x - x;
  for (const root of solveCubic(pa, pb, pc, pd)) {
    const t = round(root, precision);
    if (t >= 0 && t <= 1) {
      return evaluateCubicBezier(t, a.y, b.y, c.y, d.y);
    }
  }
  return 0;
};

interface Cubic {
  from: Point;
  c1: Point;
  c2: Point;
  to: Point;
}

const mixPoints = (from: Point, to: Point, amount: number): Point => {
  'worklet';

  return {
    x: from.x + (to.x - from.x) * amount,
    y: from.y + (to.y - from.y) * amount,
  };
};

export const selectCurve = (
  cmds: PathCommand[],
  x: number
): Cubic | undefined => {
  'worklet';

  // The last curve of the first matching run wins, so a vertical run of
  // same-x points resolves to its latest point. Adjacent curves share their
  // endpoint, so elsewhere it makes no difference, and the scan stops there.
  let from: Point = { x: 0, y: 0 };
  let curve: Cubic | undefined;
  for (let i = 0; i < cmds.length; i++) {
    const cmd = cmds[i];
    if (cmd == null) return undefined;
    if (cmd[0] === PathVerb.Move) {
      from = { x: cmd[1] ?? 0, y: cmd[2] ?? 0 };
    } else if (cmd[0] === PathVerb.Cubic || cmd[0] === PathVerb.Line) {
      const isLine = cmd[0] === PathVerb.Line;
      const to = isLine
        ? { x: cmd[1] ?? 0, y: cmd[2] ?? 0 }
        : { x: cmd[5] ?? 0, y: cmd[6] ?? 0 };
      if (x >= from.x && x <= to.x) {
        // A line is the cubic whose control points split it in thirds.
        curve = isLine
          ? {
              from,
              c1: mixPoints(from, to, 1 / 3),
              c2: mixPoints(from, to, 2 / 3),
              to,
            }
          : {
              from,
              c1: { x: cmd[1] ?? 0, y: cmd[2] ?? 0 },
              c2: { x: cmd[3] ?? 0, y: cmd[4] ?? 0 },
              to,
            };
      } else if (curve != null) {
        break;
      }
      from = to;
    }
  }
  return curve;
};

export const getYForX = (
  cmds: PathCommand[],
  x: number,
  precision = 2
): number | undefined => {
  'worklet';

  const curve = selectCurve(cmds, x);
  if (curve == null) return undefined;

  return cubicBezierYForX(
    x,
    curve.from,
    curve.c1,
    curve.c2,
    curve.to,
    precision
  );
};
