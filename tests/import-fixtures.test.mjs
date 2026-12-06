import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { checkImportFixtures } from '../scripts/import-fixtures-check.mjs'

test('shared import fixtures satisfy the schema and clause coverage contract', () => {
  const result = checkImportFixtures()
  assert.equal(result.rowsByFormat.html, 177)
  assert.equal(result.rowsByFormat.bbcode, 35)
  assert.ok(result.cases >= 177)
})

test('shared import fixtures hold the Djot, GFM and CommonMark formats with cause tables', () => {
  const result = checkImportFixtures()
  for (const format of ['html', 'djot', 'gfm', 'commonmark']) assert.ok(result.causes[format] > 0, `${format} has no cause table`)
})
