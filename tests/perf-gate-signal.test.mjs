import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { JS_COLD_SIGNAL, exposedJsCliPath, needsControlledJsCount, workInstructions } from '../scripts/perf-gate.mjs'

test('small or negative cold CLI work uses the startup-free counter', () => {
  assert.equal(needsControlledJsCount(workInstructions(900_000_000, 904_000_000)), true)
  assert.equal(needsControlledJsCount(JS_COLD_SIGNAL - 1), true)
  assert.equal(needsControlledJsCount(JS_COLD_SIGNAL), false)
})

test('the exposed CLI has a distinct path for JavaScript module extensions', () => {
  for (const cli of ['/tmp/cli.js', '/tmp/cli.mjs']) {
    assert.notEqual(exposedJsCliPath(cli), cli)
  }
})
