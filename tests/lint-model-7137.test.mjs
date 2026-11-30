import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const model = JSON.parse(readFileSync(new URL('../spec/0.2/data/lint-model.json', import.meta.url), 'utf8'))
const cases = JSON.parse(readFileSync(new URL('../spec/0.2/conformance/clause-cases.json', import.meta.url), 'utf8')).cases

test('carve#7137: owner.start_line is the marker line, not an attribute line above the owner', () => {
  const owner = model.block_fields.find(({ name }) => name === 'owner')
  assert.match(owner.means, /its start_line is the number of the line that holds its marker/)
  const found = Object.fromEntries(cases.filter(({ id }) => id === 'CC-2605' || id === 'CC-2606')
    .map(({ id, input, expected }) => [id, [input, expected.diagnostics.map(({ line, column }) => `${line}:${column}`), expected.notReported ?? []]]))
  assert.deepEqual(found, {
    'CC-2605': ['x[^f]\n\n{.c}\n[^f]: > x\n', [], ['block-opener-overindented']],
    'CC-2606': ['x[^f]\n\n{.c}\n[^f]: n\n\n      ***\n', ['6:7'], []],
  })
})
