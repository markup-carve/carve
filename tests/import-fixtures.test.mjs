import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { checkImportFixtures } from '../scripts/import-fixtures-check.mjs'

test('shared import fixtures satisfy the schema and clause coverage contract', () => {
  const result = checkImportFixtures()
  assert.equal(result.rows, 177)
  assert.ok(result.cases >= 177)
})
