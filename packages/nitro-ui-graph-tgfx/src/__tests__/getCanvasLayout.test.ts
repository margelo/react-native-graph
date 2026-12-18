import assert from 'node:assert/strict';
import test from 'node:test';
import { getCanvasLayout } from '../getCanvasLayout.ts';

const MARGIN_LAYOUT = { marginHorizontal: 16 };

test('sizes the canvas from the props and keeps other layout keys', () => {
  assert.deepEqual(getCanvasLayout(MARGIN_LAYOUT, 360, 300), {
    layout: { width: 360, height: 300, marginHorizontal: 16 },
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

test('clamps the drawing size with numeric min and max sizes, min first', () => {
  const layout = { maxWidth: 300, minHeight: 400, maxHeight: 50 };
  const canvas = getCanvasLayout(layout, 360, 300);

  assert.equal(canvas.width, 300);
  assert.equal(canvas.height, 400);
  assert.deepEqual(canvas.layout, { width: 360, height: 300, ...layout });
});

test('passes sizes the parent computes through to the canvas', () => {
  const layout = {
    width: '100%',
    minHeight: '10%',
    maxWidth: '90%',
    flex: 1,
    flexGrow: 2,
    flexShrink: 1,
    alignSelf: 'stretch',
    aspectRatio: 2,
    marginTop: 8,
  } as const;
  const canvas = getCanvasLayout(layout, 360, 300);

  assert.deepEqual(canvas.layout, { height: 300, ...layout });
  // NitroUI can't report the computed size yet, so the path falls back to the props.
  assert.equal(canvas.width, 360);
  assert.equal(canvas.height, 300);
});

test('lets an explicit undefined size in layout leave the canvas to the parent', () => {
  const canvas = getCanvasLayout({ width: undefined, flex: 1 }, 360, 300);

  assert.deepEqual(canvas.layout, { width: undefined, height: 300, flex: 1 });
  assert.equal(canvas.width, 360);
});

test('throws without a numeric width and height', () => {
  for (const [width, height] of [
    [undefined, 300],
    [360, Number.NaN],
    [-1, 300],
    [360, Infinity],
  ])
    assert.throws(
      () => getCanvasLayout(undefined, width as number, height as number),
      /LineGraph needs numeric width and height props/
    );
  assert.doesNotThrow(() => getCanvasLayout(undefined, 0, 0));
});
