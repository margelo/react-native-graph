import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const packageDirectory = join(__dirname, '..', '..');
const sourceDirectory = join(packageDirectory, 'src');
const manifest = JSON.parse(
  readFileSync(join(packageDirectory, 'package.json'), 'utf8')
) as { peerDependencies: Record<string, string> };

describe('peerDependencies', () => {
  it('declares every package the published source imports', () => {
    const importedPackages = new Set(
      listSourceFiles(sourceDirectory).flatMap(readImportedPackages)
    );

    expect([...importedPackages].sort()).toEqual(
      Object.keys(manifest.peerDependencies).sort()
    );
  });
});

function listSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory())
      return entry.name === '__tests__' ? [] : listSourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

function readImportedPackages(file: string): string[] {
  const specifiers = readFileSync(file, 'utf8').matchAll(
    /from '([^'.][^']*)'/g
  );
  return [...specifiers].map(([, specifier = '']) =>
    specifier
      .split('/')
      .slice(0, specifier.startsWith('@') ? 2 : 1)
      .join('/')
  );
}
