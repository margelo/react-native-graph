import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPulseProgress,
  getSpringProgress,
  runFrames,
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
