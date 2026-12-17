import assert from 'node:assert/strict';
import test from 'node:test';
import { getGradientFill } from '../getGradientFill.ts';

test('draws no fill without stops', () => {
  assert.equal(getGradientFill(undefined), undefined);
  assert.equal(getGradientFill([]), undefined);
});

test('draws a solid fill for one stop', () => {
  assert.deepEqual(getGradientFill(['#4484B25D']), {
    kind: 'solid',
    color: '#4484B25D',
  });
});

test('draws a gradient for two or more stops', () => {
  const colors = ['#4484B25D', '#4484B200'];

  assert.deepEqual(getGradientFill(colors), { kind: 'gradient', colors });
});
