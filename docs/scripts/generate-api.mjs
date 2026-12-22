import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { hasWorkingPackages } from './api-archive.mjs'

const docsDirectory = fileURLToPath(new URL('..', import.meta.url))

if (hasWorkingPackages) {
  run('bun', 'run', '--cwd', '../packages/react-native-graph-skia', 'sync-core')
  run('bun', 'run', '--cwd', '../packages/react-native-graph-tgfx', 'sync-core')
  run('bun', 'run', '--cwd', '../packages/nitro-ui-graph-tgfx', 'materialize')
  run('typedoc', '--options', 'typedoc.config.mjs')
  run('node', 'scripts/check-api.mjs')
}

function run(command, ...args) {
  execFileSync(command, args, { cwd: docsDirectory, stdio: 'inherit' })
}
