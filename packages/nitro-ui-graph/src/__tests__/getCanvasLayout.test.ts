import assert from 'node:assert/strict';
import test from 'node:test';
import { getCanvasLayout } from '../getCanvasLayout.ts';

const MARGIN_LAYOUT = { marginHorizontal: 16 };

test('sizes the canvas from the props and keeps other layout keys', () => {
  assert.deepEqual(getCanvasLayout(MARGIN_LAYOUT, 360, 300), {
    layout: {
      marginHorizontal: 16,
      flex: undefined,
      flexGrow: undefined,
      flexShrink: undefined,
      minWidth: undefined,
      maxWidth: undefined,
      minHeight: undefined,
      maxHeight: undefined,
      aspectRatio: undefined,
      width: 360,
      height: 300,
    },
    width: 360,
    height: 300,
  });
});

test('resizes the canvas when the size changes', () => {
  const canvas = getCanvasLayout(MARGIN_LAYOUT, 780, 300);

  assert.equal(canvas.width, 780);
  assert.equal(canvas.layout.width, 780);
});

test('draws at numeric layout sizes so the path matches the canvas', () => {
  const canvas = getCanvasLayout({ width: 200, height: 120 }, 360, 300);

  assert.equal(canvas.width, 200);
  assert.equal(canvas.height, 120);
  assert.equal(canvas.layout.width, 200);
  assert.equal(canvas.layout.height, 120);
});

test('clamps the size with numeric min and max sizes, min first', () => {
  const canvas = getCanvasLayout(
    { maxWidth: 300, minHeight: 400, maxHeight: 50 },
    360,
    300
  );

  assert.equal(canvas.width, 300);
  assert.equal(canvas.height, 400);
  assert.equal(canvas.layout.maxWidth, undefined);
  assert.equal(canvas.layout.minHeight, undefined);
});

test('ignores sizes NitroUI would compute', () => {
  const canvas = getCanvasLayout(
    {
      width: '100%',
      minHeight: '10%',
      flex: 1,
      flexGrow: 2,
      flexShrink: 1,
      aspectRatio: 2,
      marginTop: 8,
    },
    360,
    300
  );

  assert.equal(canvas.width, 360);
  assert.equal(canvas.height, 300);
  assert.equal(canvas.layout.width, 360);
  assert.equal(canvas.layout.flex, undefined);
  assert.equal(canvas.layout.flexGrow, undefined);
  assert.equal(canvas.layout.flexShrink, undefined);
  assert.equal(canvas.layout.aspectRatio, undefined);
  assert.equal(canvas.layout.marginTop, 8);
});
