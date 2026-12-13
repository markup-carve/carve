import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { emit, matchRow, replayCalls, replayOptions, topFiles } from '../scripts/compat-01-runtime.mjs'

const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 16)
const call = (operation, input, output) =>
  ({ operation, input, inputKind: 'string', output, options: null, outputKind: 'string' })
const event = (file, testName, line, actual, calls) =>
  ({ file, test: testName, line, matcher: 'toBe', actual, actualKind: 'string', assertion: 1,
    calls, recent: calls })

test('selects the largest open files without counting ported rows', () => {
  const rows = [{ file: 'a', status: 'open' }, { file: 'a', status: 'ported' },
    { file: 'b', status: 'open' }, { file: 'b', status: 'open' }]
  assert.deepEqual(topFiles(rows, 1), ['b'])
})

test('does not infer an original input hash from a formatted string', () => {
  const original = 'a  b\n'
  const formatted = 'a b\n'
  const row = { file: 'test/generated.test.ts', test: 'dynamic: a b [line 1]', input: hash(original) }
  const found = matchRow(row, [event(row.file, 'dynamic: a b', 12, '<p>a b</p>',
    [call('carveToHtml', formatted, '<p>a b</p>')])])
  assert.equal(found.state, 'unmapped')
})

test('a matching hash cannot borrow an assertion from another test', () => {
  const row = { file: 'test/a.test.ts', test: 'reads HTML', input: hash('x') }
  const other = event(row.file, 'writes source', 1, '<p>x</p>', [call('carveToHtml', 'x', '<p>x</p>')])
  assert.equal(matchRow(row, [other]).state, 'unmapped')
})

test('a negated matcher identifies its own assertion', () => {
  const row = { file: 'test/a.test.ts', test: 'suite > case [line 9, .not.toContain]', input: null }
  const other = { ...event(row.file, 'suite > case', 8, 'x', [call('carveToHtml', 'x', 'x')]),
    matcher: 'toContain' }
  assert.equal(matchRow(row, [other]).state, 'unmapped')
  assert.equal(matchRow(row, [{ ...other, matcher: 'not.toContain' }]).state, 'mapped')
})

test('an adjacent public call does not stand in for the asserted value', () => {
  const row = { file: 'test/a.test.ts', test: 'suite > case [line 10, .toBe]', input: null }
  const astAssertion = event(row.file, 'suite > case', 9, '{"type":"document"}',
    [call('carveToHtml', 'x', '<p>x</p>')])
  assert.equal(matchRow(row, [astAssertion]).state, 'unmapped')
  const htmlAssertion = { ...astAssertion, actual: '<p>x</p>' }
  assert.equal(matchRow(row, [htmlAssertion]).state, 'mapped')
})

test('replays every captured call even when no ledger row maps to its assertion', () => {
  const file = 'test/a.test.ts'
  const events = [event(file, 'a', 1, 'other', [call('carveToHtml', 'x', '<p>x</p>'),
    call('htmlToCarve', '<p>x</p>', 'x')])]
  const results = replayCalls(events, (item) => {
    if (item.operation === 'htmlToCarve') throw new Error('removed mode option')
    return '<p>x</p>'
  })
  assert.deepEqual(results.map((result) => result.state), ['same', 'not-replayable'])
})

test('a tree argument cannot be replayed as source text', () => {
  const treeCall = { ...call('renderCarve', 'x', 'old'), inputKind: 'tree' }
  const found = replayCalls([event('test/a.test.ts', 'a', 1, 'old', [treeCall])], () => 'old')
  assert.equal(found[0].state, 'not-replayable')
})

test('translates legacy importer options to the public 0.2 names', () => {
  assert.deepEqual(replayOptions('htmlToCarve', { listTableForBlockCells: true }), { listTable: true })
  const dialect = { highlight: true, superscript: true, math: true, inlineFootnotes: true,
    abbreviations: false, fencedDivs: true, attributes: true }
  assert.deepEqual(replayOptions('migrateMarkdown', { dialect }), dialect)
  assert.throws(() => replayOptions('migrateMarkdown', { dialect: { other: true } }),
    /unsupported flag/)
  assert.deepEqual(replayOptions('migrateHtml', { mode: 'legacy' }), { mode: 'legacy' })
})

test('generated fixtures use the same translated options as replay', () => {
  const out = mkdtempSync(join(tmpdir(), 'compat01-'))
  const row = { file: 'test/a.test.ts', test: 'a', input: hash('<p>x</p>'), status: 'open', ref: 'unpinned' }
  const data = { repo: 'carve-js', tag: '0.1.17', baseline: { open: 1 }, rows: [row] }
  const old = { ...call('htmlToCarve', '<p>x</p>', 'x'), options: { listTableForBlockCells: true } }
  emit(out, data, [{ row, state: 'same', calls: [old] }])
  const fixture = JSON.parse(readFileSync(join(out, 'compat-01-recorder-fixtures.json')))[0].checks[0]
  assert.deepEqual(fixture.options, { listTable: true })
  assert.deepEqual(fixture.recordedOptions, { listTableForBlockCells: true })
})

test('generated imports resolve from a nested output directory', () => {
  const current = mkdtempSync(join(tmpdir(), 'compat01-source-'))
  const out = join(current, 'test', 'trial')
  mkdirSync(out, { recursive: true })
  const row = { file: 'test/a.test.ts', test: 'a', input: hash('x'), status: 'open', ref: 'unpinned' }
  const data = { repo: 'carve-js', tag: '0.1.17', baseline: { open: 1 }, rows: [row] }
  emit(out, data, [{ row, state: 'same', calls: [call('carveToHtml', 'x', '<p>x</p>')] }], current)
  const generated = readFileSync(join(out, 'compat-01-recorder.test.ts'), 'utf8')
  assert.match(generated, /from '\.\.\/\.\.\/public\/index\.ts'/)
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
  const patched = JSON.parse(readFileSync(join(out, 'carve-js.json')))
  assert.equal(patched.rows[0].status, 'ported')
  assert.ok(readFileSync(join(out, 'compat-01-recorder.test.ts'), 'utf8').includes(
    `it('${patched.rows[0].ref.split('::')[1]}'`))
  assert.equal(JSON.parse(readFileSync(join(out, 'compat-01-recorder-fixtures.json')))[0].checks[0].expected, '<p>x</p>')
})

test('a duplicate with a removed row cannot replace its ruling', () => {
  const out = mkdtempSync(join(tmpdir(), 'compat01-'))
  const row = { file: 'test/a.test.ts', test: 'a', input: hash('x'), status: 'open', ref: 'unpinned' }
  const removed = { ...row, status: 'removed', ref: 'carve:spec/0.2/UPGRADING.md#U-001' }
  const data = { repo: 'carve-js', tag: '0.1.17', baseline: { open: 1 }, rows: [row, removed] }
  const summary = emit(out, data, [{ row, state: 'same', calls: [call('carveToHtml', 'x', '<p>x</p>')] }])
  assert.equal(summary.ledgerCleared, 0)
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'carve-js.json'))).rows, data.rows)
})

test('an empty proposal still emits a runnable skipped test', () => {
  const out = mkdtempSync(join(tmpdir(), 'compat01-'))
  const data = { repo: 'carve-js', tag: '0.1.17', baseline: { open: 0 }, rows: [] }
  assert.equal(emit(out, data, []).fixtures, 0)
  assert.match(readFileSync(join(out, 'compat-01-recorder.test.ts'), 'utf8'), /it\.skip\(/)
})

test('the CLI starts from a checkout path containing a space', () => {
  const out = mkdtempSync(join(tmpdir(), 'compat 01 '))
  const cli = join(out, 'compat-01-runtime.mjs')
  copyFileSync(fileURLToPath(new URL('../scripts/compat-01-runtime.mjs', import.meta.url)), cli)
  copyFileSync(fileURLToPath(new URL('../scripts/compat-01.mjs', import.meta.url)), join(out, 'compat-01.mjs'))
  const run = spawnSync(process.execPath, [cli], { encoding: 'utf8' })
  assert.notEqual(run.status, 0)
  assert.match(run.stderr, /usage: --old/)
})
