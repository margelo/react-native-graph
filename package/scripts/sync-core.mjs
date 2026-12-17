import { cpSync, rmSync, watch } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const coreSource = resolve(packageDirectory, '../core/src');
const coreCopy = resolve(packageDirectory, 'src/core');

function syncCore() {
  rmSync(coreCopy, { recursive: true, force: true });
  cpSync(coreSource, coreCopy, {
    recursive: true,
    filter: (source) => !source.includes(`${sep}__tests__`),
  });
}

syncCore();

if (process.argv.includes('--watch')) {
  let pending;
  watch(coreSource, { recursive: true }, () => {
    clearTimeout(pending);
    pending = setTimeout(syncCore, 50);
  });
}
