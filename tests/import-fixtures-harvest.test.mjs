import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { mintId, serialize } from '../scripts/import-fixtures-harvest.mjs'

const dir = join(import.meta.dirname, '../spec/0.2/conformance/import')
const formats = Object.keys(JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')).formats)
const tests = format => readFileSync(join(dir, format, 'tests.json'), 'utf8')

test('the harvest writes each committed tests.json byte for byte', () => {
  for (const format of formats) {
    const text = tests(format)
    assert.equal(serialize(format, JSON.parse(text).cases), text, format)
  }
})

test('the harvest mints the #7711 ids of the Djot, GFM and CommonMark tests.json cases', () => {
  for (const format of ['djot', 'gfm', 'commonmark']) {
    for (const entry of JSON.parse(tests(format)).cases) assert.equal(mintId(format, entry.input, entry.options), entry.id)
  }
})
