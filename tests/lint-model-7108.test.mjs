import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readClauseCases } from '../scripts/clause-cases.mjs'

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))

test('unused footnote lint selects the first definition of a key (carve#7108)', () => {
  const model = read('../spec/0.2/data/lint-model.json')
  const rule = model.rules.find(({ id }) => id === 'unused-footnote-definition')
  assert.deepEqual(rule.when.all[0], {
    eq: [{ f: 'start' }, { lookup: { over: 'block', types: ['footnote'],
      key: { f: 'item.node.key' }, value: { f: 'node.key' }, field: 'start' } }],
  })
  const cases = readClauseCases()
  const entry = cases.find(({ id }) => id === 'CC-2602')
  assert.equal(entry.input, '- a\n\n[^f]: t\n[^f]: a\n')
  assert.deepEqual(entry.expected.diagnostics.map(({ code, line }) => [code, line]), [
    ['unused-footnote-definition', 3], ['duplicate-footnote-definition', 4],
  ])
})
