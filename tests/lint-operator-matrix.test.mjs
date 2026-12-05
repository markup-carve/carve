import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (name) => JSON.parse(readFileSync(new URL(`../spec/0.2/data/${name}`, import.meta.url), 'utf8'))
const model = read('lint-model.json')
const { cases } = read('lint-operator-matrix.json')

// The generator's value and test operators in carve-js/lint/generate-data-tables.ts are the contract of carve#7020.
const operators = new Set(`f v len add sub slice concat trim_end words if match text_from count lookup index_of nth column json_escape lower join nfc fold fold_space quoted_list plain_list find percent_decode run extend_left skip_right all any not has eq ne lt le gt ge in contains starts matches attribute_line some`.split(' '))

test('every expression operator has a pinned result', () => {
  const found = new Set(cases.map(({ expr }) => Object.keys(expr)[0]))
  assert.deepEqual(found, operators)
  assert.ok(cases.every(({ expected }) => expected !== null))
  assert.ok(cases.some(({ each }) => each?.matches), 'named match scan')
  assert.ok(cases.some(({ each }) => each?.pairs), 'pair scan')
  assert.ok(cases.some(({ expr, expected }) => expr.match && expr.at === 'end' && typeof expected === 'number'), 'named match end')
})

test('every field kind and record kind has a direct read', () => {
  const kinds = new Set(['line', 'block', 'inline', 'attribute'].flatMap((over) =>
    model[`${over}_fields`].map(({ type }) => type)))
  const readKinds = new Set(cases.filter(({ field_kind }) => field_kind).map(({ field_kind }) => field_kind))
  assert.deepEqual(readKinds, kinds)
  for (const { id, over, field_kind, expr, record } of cases.filter(({ field_kind }) => field_kind)) {
    const field = model[`${over}_fields`].find(({ name }) => name === expr.f)
    assert.equal(field?.type, field_kind, id)
    assert.deepEqual(record[expr.f], cases.find((row) => row.id === id).expected, id)
  }
  for (const over of ['line', 'block', 'inline', 'attribute']) {
    assert.ok(cases.some((row) => row.id === `missing-${over}` && row.over === over
      && row.expr.f === 'missing' && row.expected.absent === true), over)
  }
})
