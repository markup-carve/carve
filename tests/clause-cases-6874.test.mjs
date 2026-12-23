import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readClauseCases } from '../scripts/clause-cases.mjs'

const cases = readClauseCases()
const byId = new Map(cases.map((entry) => [entry.id, entry]))

test('a body header list kept in attrs makes no body-rows beside it (carve#6874)', () => {
  assert.equal(byId.get('CC-2472').expected.carve, '{body-header-rows=1 header-rows=0}\n|= h |\n')
  assert.equal(byId.get('CC-2473').expected.carve, '{body-header-cols=1 header-rows=0}\n|= h |\n')
  assert.equal(byId.get('CC-2474').expected.carve, '{body-header-rows=1 header-rows=1 footer-rows=1}\n|= h | d |\n|= h | < |\n')
})
