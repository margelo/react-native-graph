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
const dom = await JSDOM.fromURL(`http://127.0.0.1:${port}/`, {
  // Browser APIs jsdom lacks: CanvasKit fetches its WASM, React Native Web reads the color scheme
  // and observes layout. They are stubbed as inert, since jsdom does no layout.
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
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  },
  pretendToBeVisual: true,
  resources: 'usable',
  runScripts: 'dangerously',
  virtualConsole,
});

// The graph renders into a Skia <canvas>; the settle time catches errors thrown by its effects.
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
console.log('Web app started and rendered the graph canvas.');
