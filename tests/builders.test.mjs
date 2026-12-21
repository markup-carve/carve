import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BUILDERS_PATH, caseProblems, MODEL } from '../scripts/spec2-builders.mjs'

const file = JSON.parse(readFileSync(BUILDERS_PATH, 'utf8'))

test('table width follows the longest row even beyond the argument limit of a single call (C2-T-082)', () => {
  const rows = Array(150_000).fill(['x'])
  rows[rows.length - 1] = ['y', 'z']
  const table = MODEL.table(rows, { header: true })
  assert.equal(table.columns.length, 2)
  assert.equal(table.children[0].children.length, 1)
  assert.equal(table.children[1].children.length, rows.length - 1)
})

test('builders.json cases match the model of C2-T-082 and read back (C2-T-083)', () => {
  const failures = file.cases.flatMap((entry) => caseProblems(entry).map((problem) => `${entry.id}: ${problem}`))
  assert.deepEqual(failures, [])
})

test('builders.json uses every builder of the C2-T-082 table', () => {
  const tooling = readFileSync(new URL('../spec/0.2/tooling.md', import.meta.url), 'utf8')
  const table = tooling.slice(tooling.indexOf('| Builder |'))
  const names = [...table.slice(0, table.indexOf('\n\n')).matchAll(/^\| `(\w+)` \|/gm)].map((match) => match[1])
  assert.deepEqual(names.toSorted(), Object.keys(MODEL).toSorted())
  const used = new Set(JSON.stringify(file.cases).match(/"builder":"\w+"/g).map((token) => token.slice(11, -1)))
  assert.deepEqual([...used].toSorted(), names.toSorted())
})
