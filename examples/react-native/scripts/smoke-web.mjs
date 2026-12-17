// Starts the exported web app (dist/) in jsdom and fails if it throws or renders nothing.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

const distDirectory = fileURLToPath(new URL('../dist/', import.meta.url));
const contentTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
};
const timeoutMs = 60_000;
const settleMs = 2_000;

const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const filePath = join(
    distDirectory,
    normalize(pathname === '/' ? '/index.html' : pathname)
  );
  try {
    const body = await readFile(filePath);
    response.writeHead(200, {
      'Content-Type':
        contentTypes[extname(filePath)] ?? 'application/octet-stream',
    });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

const errors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on('error', (...messages) => errors.push(messages.join(' ')));
virtualConsole.on('jsdomError', (error) =>
  errors.push(error.stack ?? error.message)
);
process.on('unhandledRejection', (error) =>
  errors.push(error?.stack ?? String(error))
);

const { port } = server.address();
const surfaceSizes = [];
const dom = await JSDOM.fromURL(`http://127.0.0.1:${port}/`, {
  // Browser APIs jsdom lacks: CanvasKit fetches its WASM and React Native Web reads the color scheme.
  beforeParse: (window) => {
    window.fetch = (input, init) =>
      fetch(new URL(input, window.location.href), init);
    window.matchMedia = (media) => ({
      matches: false,
      media,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    });
    simulateLayout(window);
    rasterizeWithoutWebGL(window, surfaceSizes);
  },
  pretendToBeVisual: true,
  resources: 'usable',
  runScripts: 'dangerously',
  virtualConsole,
});

// The graphs mount their Skia <canvas> only after a non-zero layout, and Skia creates a surface
// on the canvas layout. The settle time catches errors thrown by their effects.
const findCanvas = () => dom.window.document.querySelector('#root canvas');
const deadline = Date.now() + timeoutMs;
while (findCanvas() == null && errors.length === 0 && Date.now() < deadline) {
  await new Promise((resolve) => setTimeout(resolve, 100));
}
await new Promise((resolve) => setTimeout(resolve, settleMs));
const hasCanvas = findCanvas() != null;

dom.window.close();
server.close();

if (errors.length > 0) {
  console.error(`Web app failed to start:\n${errors.join('\n')}`);
  process.exit(1);
}
if (!hasCanvas) {
  console.error(
    `Web app rendered no graph canvas within ${timeoutMs / 1000}s.`
  );
  process.exit(1);
}
if (!surfaceSizes.some(({ width, height }) => width > 0 && height > 0)) {
  console.error('Skia created no non-empty surface for the graph canvas.');
  process.exit(1);
}
console.log(
  `Web app started, mounted the graph canvas, and created ${surfaceSizes.length} CanvasKit raster surfaces.`
);

// jsdom does no layout, so React Native Web's onLayout would never fire and the graphs would never
// mount their canvas. Every element gets the viewport size, which React Native Web's UIManager reads
// from offsetWidth and offsetHeight, and Skia from clientWidth, clientHeight and contentRect.
function simulateLayout(window) {
  const { HTMLElement } = window;
  for (const [property, dimension] of [
    ['offsetWidth', 'innerWidth'],
    ['offsetHeight', 'innerHeight'],
    ['clientWidth', 'innerWidth'],
    ['clientHeight', 'innerHeight'],
  ]) {
    Object.defineProperty(HTMLElement.prototype, property, {
      configurable: true,
      get: () => window[dimension],
    });
  }
  window.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback;
    }
    observe(target) {
      // Like a browser, report the first size of every observed element asynchronously.
      const contentRect = new window.DOMRectReadOnly(
        0,
        0,
        window.innerWidth,
        window.innerHeight
      );
      window.setTimeout(() => this.callback([{ target, contentRect }], this));
    }
    unobserve() {}
    disconnect() {}
  };
}

// jsdom has no WebGL, so Skia's WebGL surface would fail. Skia gets a raster surface of the
// canvas size from the real CanvasKit instead. It draws into memory, not into the <canvas>.
function rasterizeWithoutWebGL(window, sizes) {
  window.HTMLCanvasElement.prototype.getContext = () => null;
  let canvasKit;
  Object.defineProperty(window, 'CanvasKit', {
    configurable: true,
    get: () => canvasKit,
    set: (value) => {
      canvasKit = value;
      canvasKit.MakeWebGLCanvasSurface = (canvas) => {
        sizes.push({ width: canvas.width, height: canvas.height });
        return canvasKit.MakeSurface(canvas.width, canvas.height);
      };
    },
  });
}
