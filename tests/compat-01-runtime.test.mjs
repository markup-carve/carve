import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { emit, matchRow, topFiles } from '../scripts/compat-01-runtime.mjs'

const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 16)
const call = (operation, input, output, originInput = input) =>
  ({ operation, input, originInput, output, options: null, outputKind: 'string' })
const event = (file, testName, line, actual, calls) =>
  ({ file, test: testName, line, matcher: 'toBe', actual, actualKind: 'string', assertion: 1,
    calls, recent: calls })

test('selects the largest open files without counting ported rows', () => {
  const rows = [{ file: 'a', status: 'open' }, { file: 'a', status: 'ported' },
    { file: 'b', status: 'open' }, { file: 'b', status: 'open' }]
  assert.deepEqual(topFiles(rows, 1), ['b'])
})

test('maps a generated source through its format result to the original input hash', () => {
  const original = 'a  b\n'
  const formatted = 'a b\n'
  const row = { file: 'test/generated.test.ts', test: 'keeps HTML [line 1]', input: hash(original) }
  const found = matchRow(row, [event(row.file, 'dynamic: a b', 12, '<p>a b</p>',
    [call('carveToHtml', formatted, '<p>a b</p>', original)])])
  assert.equal(found.state, 'mapped')
  assert.equal(found.calls[0].input, formatted)
})

test('keeps diagnostic assertions and ambiguous outputs open', () => {
  const row = { file: 'test/a.test.ts', test: 'suite > case [line 9, .toBe]', input: null }
  const diagnostic = { ...event(row.file, 'suite > case', 8, null, []), actualKind: 'array' }
  assert.equal(matchRow(row, [diagnostic]).reason, 'non-output assertion: array')
  const a = event(row.file, 'suite > case', 8, 'a', [call('carveToCarve', 'x', 'a')])
  const b = event(row.file, 'suite > case', 8, 'b', [call('carveToCarve', 'x', 'b')])
  assert.equal(matchRow(row, [a, b]).reason, 'ambiguous calls')
})

test('writes a dry-run fixture and ledger patch only in the output directory', () => {
  const out = mkdtempSync(join(tmpdir(), 'compat01-'))
  const row = { file: 'test/a.test.ts', test: 'a', input: hash('x'), status: 'open', ref: 'unpinned' }
  const data = { repo: 'carve-js', tag: '0.1.17', baseline: { open: 1 }, rows: [row] }
  const result = { row, state: 'same', calls: [call('carveToHtml', 'x', '<p>x</p>')] }
  const summary = emit(out, data, [result])
  assert.equal(summary.ledgerCleared, 1)
  assert.equal(JSON.parse(readFileSync(join(out, 'carve-js.json'))).rows[0].status, 'ported')
  assert.equal(JSON.parse(readFileSync(join(out, 'compat-01-recorder-fixtures.json')))[0].checks[0].expected, '<p>x</p>')
})
