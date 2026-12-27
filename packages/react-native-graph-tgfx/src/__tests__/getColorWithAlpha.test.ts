import { Platform } from 'react-native';
import { getColorWithAlpha } from '../utils/getColorWithAlpha';

it.each([
  ['#abc', 'rgba(170, 187, 204, 1)'],
  ['#4484B2', 'rgba(68, 132, 178, 1)'],
  ['red', 'rgba(255, 0, 0, 1)'],
  ['rgb(10, 20, 30)', 'rgba(10, 20, 30, 1)'],
  ['hsl(0, 100%, 50%)', 'rgba(255, 0, 0, 1)'],
])('parses %s', (color, expected) => {
  expect(getColorWithAlpha(color, 1)).toBe(expected);
});

it('multiplies the color alpha with the given alpha', () => {
  expect(getColorWithAlpha('#4484B2', 0.4)).toBe('rgba(68, 132, 178, 0.4)');
  expect(getColorWithAlpha('#ff000080', 0.5)).toBe(
    `rgba(255, 0, 0, ${(0x80 / 255) * 0.5})`
  );
  expect(getColorWithAlpha('#f008', 1)).toBe(`rgba(255, 0, 0, ${0x88 / 255})`);
  expect(getColorWithAlpha('rgba(0, 0, 255, 0.5)', 0.4)).toBe(
    `rgba(0, 0, 255, ${(128 / 255) * 0.4})`
  );
  expect(getColorWithAlpha('transparent', 1)).toBe('rgba(0, 0, 0, 0)');
});

it('handles the signed colors processColor returns on Android', () => {
  const originalOS = Platform.OS;
  Platform.OS = 'android';
  try {
    expect(getColorWithAlpha('#ff0000', 0.2)).toBe('rgba(255, 0, 0, 0.2)');
  } finally {
    Platform.OS = originalOS;
  }
});

it.each(['not-a-color', '#zzzzzz', '', '#12345'])(
  'throws for the invalid color "%s"',
  (color) => {
    expect(() => getColorWithAlpha(color, 1)).toThrow(
      `react-native-graph: "${color}" is not a valid color!`
    );
  }
);
