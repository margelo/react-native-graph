import { PixelRatio } from 'react-native';

/** tgfx applies image filters such as `<DropShadow>` in device pixels, where Skia uses canvas points. */
export function toPixels(points: number): number {
  return points * PixelRatio.get();
}
