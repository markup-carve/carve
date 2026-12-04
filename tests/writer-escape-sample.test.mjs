import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('writer escape sample cannot bypass a corpus replay baseline', () => {
  const run = spawnSync(process.execPath, ['scripts/next2-readiness.mjs', '--writer-escape-sample', '--corpus=unused.json'], {
    cwd: root,
    encoding: 'utf8',
  })
  assert.notEqual(run.status, 0)
  assert.match(run.stderr, /--writer-escape-sample cannot combine with another workload or baseline output flag/)
})
