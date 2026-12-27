import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { assertExample, checkImportFixtures } from '../scripts/import-fixtures-check.mjs'

test('shared import fixtures satisfy the schema and clause coverage contract', () => {
  const result = checkImportFixtures()
  assert.equal(result.rowsByFormat.html, 179)
  assert.equal(result.rowsByFormat.bbcode, 35)
  assert.ok(result.cases >= 177)
})

test('shared import fixtures hold the Djot, GFM and CommonMark formats with cause tables', () => {
  const result = checkImportFixtures()
  for (const format of ['html', 'djot', 'gfm', 'commonmark']) assert.ok(result.causes[format] > 0, `${format} has no cause table`)
})

test('a fixture of an HTML example copies its input, options and expected result', () => {
  const file = new URL('../spec/0.2/conformance/import/html/examples.json', import.meta.url)
  const entry = JSON.parse(readFileSync(file, 'utf8')).cases.find(item => item.origin.example === 'import-html-17')
  assert.doesNotThrow(() => assertExample(entry))
  const wrong = [
    [{ ...entry, input: '<p>x</p>' }, /another input than import-html-17/],
    [{ ...entry, options: { rawHtml: true } }, /other options than/],
    [{ ...entry, expected: { ...entry.expected, tree: { ...entry.expected.tree, children: [] } } }, /other expected children than/],
    [{ ...entry, expected: { ...entry.expected, carve: 'x\n' } }, /another expected source than/],
    [{ ...entry, origin: { example: 'import-html-0' } }, /unknown HTML example import-html-0/],
  ]
  for (const [item, message] of wrong) assert.throws(() => assertExample(item), message)
})
