import type { GraphPoint } from 'nitro-ui-graph-tgfx';

const DAY = 24 * 60 * 60 * 1000;

export function generateRandomGraphData(length: number): GraphPoint[] {
  let value = 100;
  return Array.from({ length }, (_, index) => {
    value = Math.max(0, value + (Math.random() - 0.48) * 10);
    return { date: new Date(Date.UTC(2000, 0, 1) + index * DAY), value };
  });
}
