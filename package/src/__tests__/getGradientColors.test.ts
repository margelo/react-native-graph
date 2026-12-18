import { getGradientColors } from '../utils/getGradientColors';

it('draws no gradient without colors', () => {
  expect(getGradientColors(undefined)).toBeUndefined();
  expect(getGradientColors([])).toBeUndefined();
});

it('repeats a single color so the gradient is solid', () => {
  expect(getGradientColors(['red'])).toEqual(['red', 'red']);
});

it('keeps two or more colors as they are', () => {
  const colors = ['red', 'blue', 'green'];
  expect(getGradientColors(colors)).toBe(colors);
});
