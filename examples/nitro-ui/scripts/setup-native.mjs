import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { initializeAndroid } from 'nitro-ui-cli/init-android'
import { initializeIOS } from 'nitro-ui-cli/init-ios'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { name } = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8'))
const { applicationId } = JSON.parse(
  readFileSync(join(root, 'native-settings.json'), 'utf8'),
)

const isIOSMissing = !existsSync(join(root, 'ios'))
const isAndroidMissing = !existsSync(join(root, 'android'))
if (isIOSMissing || isAndroidMissing) {
  // Stage the starter projects so a failed initializer leaves no partial project.
  const stagingDirectory = join(root, '.nitro')
  mkdirSync(stagingDirectory, { recursive: true })
  const temporary = mkdtempSync(join(stagingDirectory, 'native-starter-'))
  try {
    if (isIOSMissing) {
      await initializeIOS({
        root: temporary,
        bundleIdentifier: applicationId,
        displayName: name,
      })
      renameSync(join(temporary, 'ios'), join(root, 'ios'))
    }
    if (isAndroidMissing) {
      await initializeAndroid({ root: temporary, applicationId, name })
      renameSync(join(temporary, 'android'), join(root, 'android'))
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true })
  }
}
