import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isInsideDirectory } from './isInsideDirectory.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const require = createRequire(join(root, 'package.json'))
for (const [name, dependency] of Object.entries(manifest.dependencies)) {
  if (!dependency.startsWith('file:')) continue
  const source = resolve(root, dependency.slice('file:'.length))
  const { scripts } = JSON.parse(
    readFileSync(join(source, 'package.json'), 'utf8'),
  )
  if (scripts?.materialize != null) {
    const materialization = spawnSync(scripts.materialize, {
      cwd: source,
      shell: true,
      stdio: 'inherit',
    })
    if (materialization.status !== 0) throw new Error(`Cannot prepare ${name}`)
  }
  const installed = dirname(require.resolve(`${name}/package.json`))
  if (!isInsideDirectory(join(root, 'node_modules'), installed))
    throw new Error(
      'Install dependencies from examples/nitro-ui before preparing the app',
    )

  // Bun copies file dependencies at install time, so refresh the installed copy from the checkout.
  mirror(join(source, 'src'), join(installed, 'src'))
  for (const file of ['package.json', 'README.md'])
    if (existsSync(join(source, file)))
      copy(join(source, file), join(installed, file))
}

function mirror(from, to) {
  mkdirSync(to, { recursive: true })
  const entries = readdirSync(from, { withFileTypes: true })
  const names = new Set(entries.map((entry) => entry.name))
  for (const entry of entries) {
    if (entry.isDirectory())
      mirror(join(from, entry.name), join(to, entry.name))
    else copy(join(from, entry.name), join(to, entry.name))
  }
  for (const entry of readdirSync(to)) {
    if (!names.has(entry))
      rmSync(join(to, entry), { recursive: true, force: true })
  }
}
function copy(from, to) {
  const content = readFileSync(from)
  if (!existsSync(to) || !readFileSync(to).equals(content))
    writeFileSync(to, content)
}
