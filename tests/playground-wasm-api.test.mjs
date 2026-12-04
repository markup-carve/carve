import { test } from 'node:test'
import assert from 'node:assert/strict'
import { wasmWriter } from '../docs/.vitepress/playground-format.js'

test('the 0.2 format operation takes precedence over the compatibility alias', () => {
  const format = () => '0.2'
  const toCarveWithOptions = () => 'old'
  assert.equal(wasmWriter({ format, toCarveWithOptions }), format)
})
