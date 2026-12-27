import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPulseProgress,
  getSpringProgress,
  runFrames,
  springRadius,
} from '../animation.ts';

test('the spring starts at rest, overshoots and settles', () => {
  assert.equal(getSpringProgress(0), 0);
  const samples = Array.from({ length: 30 }, (_, index) =>
    getSpringProgress(index * 10)
  );
  assert.ok(Math.max(...samples) > 1);
  assert.equal(getSpringProgress(1000), 1);
});

test('the first pulse cycle pulses twice', () => {
  assert.equal(getPulseProgress(500), 0);
  assert.equal(getPulseProgress(1550), 0.5);
  assert.equal(getPulseProgress(2500), 0);
  assert.equal(getPulseProgress(3850), 0.5);
  assert.equal(getPulseProgress(5000), 1);
});

test('later cycles pulse once', () => {
  const cycle = 6400;
  assert.equal(getPulseProgress(cycle + 500), 1);
  assert.equal(getPulseProgress(cycle + 1550), 1);
  assert.equal(getPulseProgress(cycle + 2500), 0);
  assert.equal(getPulseProgress(cycle + 3850), 0.5);
});

test('runs frames until the callback stops them', () => {
  const callbacks: ((timestamp: number) => void)[] = [];
  const scheduler = {
    requestAnimationFrame: (callback: (timestamp: number) => void) =>
      callbacks.push(callback),
    cancelAnimationFrame: () => {},
  };
  const elapsed: number[] = [];
  runFrames(scheduler, (time) => {
    elapsed.push(time);
    return time < 32;
  });

  for (const timestamp of [100, 116, 132, 148]) callbacks.shift()?.(timestamp);

  assert.deepEqual(elapsed, [0, 16, 32]);
  assert.equal(callbacks.length, 0);
});

test('springs a radius past its first overshoot to the exact target', () => {
  const frames: ((timestamp: number) => void)[] = [];
  const scheduler = {
    requestAnimationFrame: (callback: (timestamp: number) => void) =>
      frames.push(callback),
    cancelAnimationFrame: () => {},
  };
  const spring = (from: number, to: number): number[] => {
    const radii: number[] = [];
    springRadius(scheduler, from, to, (radius) => radii.push(radius));
    for (let time = 0; frames.length > 0; time += 8) frames.shift()?.(time);
    return radii;
  };

  const shown = spring(0, 7);
  assert.ok(Math.max(...shown) > 7);
  assert.equal(shown.at(-1), 7);

  const hidden = spring(7, 0);
  assert.ok(Math.min(...hidden) >= 0);
  assert.equal(hidden.at(-1), 0);
});
