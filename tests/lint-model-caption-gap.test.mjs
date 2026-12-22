import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const model = JSON.parse(readFileSync(new URL('../spec/0.2/data/lint-model.json', import.meta.url), 'utf8'))
const source = JSON.stringify(model.rules.find(row => row.id === 'caption-looking-paragraph'))
const pattern = new RegExp(JSON.parse(source.match(/"(\^\(\?:\\\\\*\?[^"]+)"/)[0]), 'u')

test('only space and tab are a gap of a caption-looking line (#8452)', () => {
  for (const space of [' ', '\t', '\t ']) {
    for (const text of [`:${space}a`, `Table${space}:`, `*${space}Figure${space}1${space}:`]) assert.equal(pattern.test(text), true)
  }
  for (const other of ['\uFEFF', '\f', '\v', '\u0085', '\u00A0', '\u2003', '\u2028']) {
    for (const text of [`:${other}a`, `Table${other}:`, `*${other}Table:`, `Figure${other}1:`]) assert.equal(pattern.test(text), false)
    assert.equal(pattern.test(`:\t${other}`), true)
  }
  for (const text of [':', ': ', ':a', 'Table 1']) assert.equal(pattern.test(text), false)
})
