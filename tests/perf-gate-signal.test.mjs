import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { JS_COLD_SIGNAL, needsControlledJsCount, workInstructions } from '../scripts/perf-gate.mjs'

test('small or negative cold CLI work uses the startup-free counter', () => {
  assert.equal(needsControlledJsCount(workInstructions(900_000_000, 904_000_000)), true)
  assert.equal(needsControlledJsCount(JS_COLD_SIGNAL - 1), true)
  assert.equal(needsControlledJsCount(JS_COLD_SIGNAL), false)
})
