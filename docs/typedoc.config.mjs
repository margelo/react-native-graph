import { fileURLToPath } from 'node:url'
import options from './typedoc.json' with { type: 'json' }

export default {
  ...options,
  packageOptions: {
    ...options.packageOptions,
    tsconfig: fileURLToPath(
      new URL('./tsconfig.typedoc.json', import.meta.url),
    ),
  },
}
