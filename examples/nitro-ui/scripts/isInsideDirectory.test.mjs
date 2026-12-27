import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { isInsideDirectory } from './isInsideDirectory.mjs'

test('accepts a package inside node_modules on POSIX', () => {
  assert.equal(
    isInsideDirectory(
      '/app/node_modules',
      '/app/node_modules/nitro-ui-graph-tgfx',
      path.posix,
    ),
    true,
  )
})

test('accepts a package inside node_modules on Windows', () => {
  assert.equal(
    isInsideDirectory(
      'C:\\app\\node_modules',
      'C:\\app\\node_modules\\nitro-ui-graph-tgfx',
      path.win32,
    ),
    true,
  )
})

test('rejects node_modules itself, siblings, and other drives', () => {
  assert.equal(
    isInsideDirectory('/app/node_modules', '/app/node_modules', path.posix),
    false,
  )
  assert.equal(
    isInsideDirectory(
      '/app/node_modules',
      '/app/node_modules-old/nitro-ui-graph-tgfx',
      path.posix,
    ),
    false,
  )
  assert.equal(
    isInsideDirectory(
      'C:\\app\\node_modules',
      'D:\\app\\node_modules\\nitro-ui-graph-tgfx',
      path.win32,
    ),
    false,
  )
})
