import type { GraphPoint } from '../../../../packages/react-native-graph-skia/src/LineGraphProps';
import gaussian from 'gaussian';

function weightedRandom(mean: number, variance: number): number {
  var distribution = gaussian(mean, variance);
  // Take a random sample using inverse transform sampling method.
  return distribution.ppf(Math.random());
}

export function generateRandomGraphData(length: number): GraphPoint[] {
  return Array<number>(length)
    .fill(0)
    .map((_, index) => ({
      date: new Date(
        new Date(2000, 0, 1).getTime() + 1000 * 60 * 60 * 24 * index
      ),
      value: weightedRandom(10, Math.pow(index + 1, 2)),
    }));
}

export function generateSinusGraphData(length: number): GraphPoint[] {
  return Array<number>(length)
    .fill(0)
    .map((_, index) => ({
      date: new Date(index),
      value: Math.sin(index),
    }));
}

// Starts later, ends later and moves in a narrower, higher value band than
// generateRandomGraphData, to show series sharing one scale.
export function generateShiftedGraphData(length: number): GraphPoint[] {
  return Array<number>(length)
    .fill(0)
    .map((_, index) => ({
      date: new Date(
        new Date(2000, 0, 21).getTime() + 1000 * 60 * 60 * 24 * index
      ),
      value: 100 + weightedRandom(0, 400),
    }));
}
