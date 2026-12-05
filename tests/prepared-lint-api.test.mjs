import assert from 'node:assert/strict'
import test from 'node:test'
import { lint, parseWithDiagnostics, prepareLint } from '@markup-carve/carve'

test('a prepared lint handle reuses a parse and preserves the lint record', () => {
  const source = '= Alpha\n\nSee [missing][].\n\n|= Name |= Value |\n| a | b |\n'
  const options = { upgrade: true }
  const prepared = prepareLint(source, options)
  assert.deepEqual(prepared.document, parseWithDiagnostics(source).document)
  assert.deepEqual(lint(prepared), lint(source, options))
})
