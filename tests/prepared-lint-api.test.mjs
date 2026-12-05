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

test('included files are linted without expanding the prepared root document', () => {
  const source = '{{ part.crv }}\n'
  const options = { includes: { resolver: ({ path }) => ({ text: '[missing][]\n', id: path }) } }
  const prepared = prepareLint(source, options)
  assert.equal(prepared.document.children[0]?.type, 'include')
  assert.deepEqual(lint(prepared), lint(source, options))
})
