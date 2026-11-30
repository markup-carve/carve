import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const model = JSON.parse(readFileSync(new URL('../spec/0.2/data/lint-model.json', import.meta.url), 'utf8'))
const cases = JSON.parse(readFileSync(new URL('../spec/0.2/conformance/clause-cases.json', import.meta.url), 'utf8')).cases

test('carve#7089 and #7090: the kept opener warning uses the 0.1 owner wording and footnote column', () => {
  const rule = model.rules.find(({ id }) => id === 'block-opener-overindented')
  assert.deepEqual(rule.let.warning_column, {
    if: [{ eq: [{ f: 'owner.type' }, 'footnote'] },
      { if: [{ eq: [{ f: 'line.number' }, { f: 'owner.start_line' }] }, { f: 'owner.content_column' }, { add: [{ f: 'owner.marker_column' }, 2] }] },
      { f: 'owner.content_column' }],
  })
  assert.match(JSON.stringify(rule.report[0].values.owner), /its footnote body/)
  assert.match(JSON.stringify(rule.report[0].values.owner), /the document/)
  assert.match(JSON.stringify(rule.report[0].values.owner), /definition_description/)
  assert.deepEqual(cases.filter(({ id }) => id === 'CC-2603' || id === 'CC-2604')
    .map(({ expected }) => expected.diagnostics[0].column), [3, 7])
})
