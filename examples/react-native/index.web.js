import { registerRootComponent } from 'expo';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

// Skia's web API only exists once CanvasKit is loaded, so App must be imported after it.
LoadSkiaWeb({ locateFile: (file) => `/${file}` }).then(async () => {
  const { default: App } = await import('./src/App');
  registerRootComponent(App);
});
