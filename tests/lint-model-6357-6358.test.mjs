import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const model = JSON.parse(readFileSync(new URL('../spec/0.2/data/lint-model.json', import.meta.url), 'utf8'))
const catalog = JSON.parse(readFileSync(new URL('../spec/0.2/data/lint-rules.json', import.meta.url), 'utf8'))
const cases = JSON.parse(readFileSync(new URL('../spec/0.2/conformance/clause-cases.json', import.meta.url), 'utf8')).cases

test('legacy continuation notices exclude effective plus forms', () => {
  const row = catalog.rules.find(({ id }) => id === 'deprecated-continuation-marker')
  assert.equal(row.default, 'upgrade')
  assert.match(row.reports, /excludes effective plus forms/)
  assert.match(row.hand_written, /parser state/)
  assert.ok(!model.rules.some(({ id }) => id === row.id))
  assert.deepEqual(cases.find(({ id }) => id === 'CC-1615')?.expected.notReported, ['deprecated-continuation-marker'])
  for (const id of ['CC-3257', 'CC-3258']) {
    const expected = cases.find((entry) => entry.id === id)?.expected
    assert.equal(expected?.diagnosticsComplete, true)
    assert.equal(expected?.diagnostics?.[0]?.code, 'plus-refused')
  }
})

test('case-only message notes use the diagnostic phrase without quotes', () => {
  for (const id of ['broken-crossref', 'unresolved-reference-link']) {
    const row = catalog.rules.find((entry) => entry.id === id)
    const note = row.message_notes.find((entry) => entry.includes('`${caseOnlyPhrase}` is'))
    assert.match(note, /the id X differs only in case/)
    assert.doesNotMatch(note, /the id \\"X\\" differs only in case/)
  }
})
