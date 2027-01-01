// The gate of spec/0.2/conformance on copies of the corpus with one wrong value each.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readClauseCases } from '../scripts/clause-cases.mjs'
import { readerChecks } from '../scripts/lib/spec2-reader.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))

/** The gate's result on a copy of the corpus where `edit` changes the case `id` for each entry. */
function runGate(edits) {
  const copy = mkdtempSync(join(tmpdir(), 'carve-conformance-gate-'))
  try {
    for (const path of ['scripts', 'spec/0.2']) cpSync(join(root, path), join(copy, path), { recursive: true })
    symlinkSync(join(root, 'node_modules'), join(copy, 'node_modules'))
    writeFileSync(join(copy, 'package.json'), '{"type":"module"}')
    for (const [id, file, edit] of edits) {
      const path = join(copy, 'spec/0.2/conformance/clause-cases', file)
      const data = JSON.parse(readFileSync(path, 'utf8'))
      edit(data.cases.find(entry => entry.id === id))
      writeFileSync(path, JSON.stringify(data, null, 1) + '\n')
    }
    const run = spawnSync(process.execPath, ['scripts/spec2-conformance.mjs', '--check'], { cwd: copy, encoding: 'utf8' })
    return { status: run.status, stderr: run.stderr, failures: run.stderr.split('\n').filter(line => /clause case CC-/.test(line)).map(line => line.trim()) }
  } finally {
    rmSync(copy, { recursive: true, force: true })
  }
}
const social = readClauseCases().find(entry => entry.id === 'CC-310')

test('the gate refuses impossible expected trees and forbidden URL placeholders', () => {
  const { status, failures } = runGate([
    ['CC-8990', 'C2-B-184.json', entry => { entry.expected.children[0].children[0].children[0].children[0].rowspan = 2 }],
    ['CC-310', `${social.clauses[0]}.json`, entry => { entry.options.social.mentionUrl = '/u/{user}' }],
    ['CC-489', 'C2-A-044.json', entry => { entry.expected.tree = { astVersion: '3.0', document: entry.expected.tree } }],
    ['CC-2482', 'C2-A-013.json', entry => { entry.annotations.ranges[0].end.offset = 9 }],
    ['CC-2483', 'C2-A-013.json', entry => { entry.annotations.ranges = {} }],
  ])
  assert.equal(status, 1)
  assert.equal(failures.length, 5, failures.join('\n'))
  assert.match(failures[0], /^clause case CC-310: option social has a value/)
  assert.match(failures.at(-1), /^clause case CC-8990: a reader refuses the expected result at \/children\/0\/children\/0\/children\/0\/children\/0: a rowspan that reaches past its group \(C2-A-093\)$/)
  assert.ok(failures.some(line => /^clause case CC-489: the expected tree is no document/.test(line)))
  assert.ok(failures.some(line => /^clause case CC-2483: gives annotation ranges the schema refuses/.test(line)), failures.join('\n'))
  assert.ok(failures.some(line => /^clause case CC-2482: a reader refuses the expected result at .*\(C2-A-2(07|14)\)$/.test(line)), failures.join('\n'))
})

test('an export-only code stands in a case of its export alone, with its severity', () => {
  const code = 'markdown-abbreviation-dropped'
  const { failures } = runGate([
    ['CC-9611', 'C2-T-084.json', entry => { entry.expected.diagnostics[0].severity = 'hint' }],
    ['CC-9613', 'C2-T-084.json', entry => { entry.to = 'plain' }],
    ['CC-9614', 'C2-T-084.json', entry => { entry.expected.diagnostics[0].code = 'markdown-unknown-dropped' }],
    ['CC-2710', 'C2-H-201.json', entry => { entry.expected.diagnostics.push(code) }],
  ])
  assert.equal(failures.filter(line => line.includes('markdown-')).length, 4, failures.join('\n'))
  assert.ok(failures.some(line => line.startsWith(`clause case CC-9611: gives ${code} the severity hint`)), failures.join('\n'))
  for (const id of ['CC-9613', 'CC-9614', 'CC-2710']) assert.ok(failures.some(line => line.startsWith(`clause case ${id}: expects markdown-`)), id)
})

test('notReported may name an export-only code in a case of its export alone', () => {
  const code = 'markdown-abbreviation-dropped'
  const { failures } = runGate([
    ['CC-9610', 'C2-T-084.json', entry => { delete entry.expected.diagnostics; delete entry.expected.diagnosticsComplete; entry.expected.notReported = [code] }],
    ['CC-9612', 'C2-T-084.json', entry => { entry.to = 'plain'; delete entry.expected.diagnostics; delete entry.expected.diagnosticsComplete; entry.expected.notReported = [code] }],
  ])
  assert.ok(!failures.some(line => line.startsWith('clause case CC-9610:')), failures.join('\n'))
  assert.ok(failures.some(line => line.startsWith(`clause case CC-9612: notReported names ${code}`)), failures.join('\n'))
})

test('a command line names an export-only code only where it runs that export', () => {
  const code = 'markdown-metadata-dropped'
  const { failures } = runGate([
    ['CC-9615', 'C2-T-086.json', entry => { entry.expected.diagnostics[0].severity = 'hint' }],
    ['CC-9618', 'C2-T-086.json', entry => { entry.args[2] = 'plain' }],
  ])
  assert.equal(failures.length, 2, failures.join('\n'))
  assert.ok(failures[0].startsWith(`clause case CC-9615: gives ${code} the severity hint`), failures[0])
  assert.ok(failures[1].startsWith(`clause case CC-9618: expects the line of ${code}`), failures[1])
})

test('a command line names an export-only code by the export that counts', () => {
  const run = args => runGate([['CC-9618', 'C2-T-086.json', entry => { entry.args = args(entry.args) }]]).failures
  const files = args => args.filter(arg => arg.endsWith('.crv'))
  const flags = args => args.filter(arg => !arg.endsWith('.crv') && !['render', '--to', 'markdown'].includes(arg))
  assert.deepEqual(run(args => ['render', '--to=markdown', ...flags(args), ...files(args)]), [])
  assert.deepEqual(run(args => ['--to', 'markdown', ...flags(args), ...files(args)]), [])
  assert.deepEqual(run(args => ['render', '--to', 'markdown', '--output', '--to=plain', ...flags(args), ...files(args)]), [])
  assert.deepEqual(run(args => ['render', '--to', 'markdown', '-o', '--to=plain', ...flags(args), ...files(args)]), [])
  assert.equal(run(args => ['render', '--to', 'markdown', '--to', 'plain', ...flags(args), ...files(args)]).length, 1)
  assert.equal(run(args => ['render', ...flags(args), '--', '--to', 'markdown', ...files(args)]).length, 1)
  assert.equal(run(args => ['render', '--to', 'markdown', ...flags(args), '--to', '--', ...files(args)]).length, 1)
})

test('a command line passes an engine flag only where every engine offers it', () => {
  const { failures } = runGate([
    ['CC-9618', 'C2-T-086.json', entry => { entry.args.splice(3, 0, '--quote-locale=de') }],
  ])
  assert.equal(failures.length, 1, failures.join('\n'))
  assert.ok(failures[0].startsWith('clause case CC-9618: passes --quote-locale=de, which data/cli.json does not list for render'), failures[0])
})

test('the gate accepts a label of a qualified extension name', () => {
  const { status, stderr, failures } = runGate([
    ['CC-310', `${social.clauses[0]}.json`, entry => { entry.options.labels = { 'carve.spoilerBlock': 'Show' } }],
  ])
  assert.deepEqual(failures, [])
  assert.equal(status, 0, stderr)
})

test('a supplied rowspan agrees with the rowspan marks below its cell', () => {
  const readerProblems = readerChecks(join(root, 'spec/0.2'))
  const cell = (value, fields = {}) => ({ type: 'table_cell', children: [{ type: 'text', value }], ...fields })
  const mark = { type: 'table_cell', span: 'rowspan', children: [] }
  const table = rowspan => ({ type: 'document', astVersion: '3.0', children: [{ type: 'table', columns: [], children: [{ type: 'table_body', children: [
    { type: 'table_row', children: [cell('a'), cell('b', rowspan === undefined ? {} : { rowspan })] },
    { type: 'table_row', children: [cell('c'), mark] },
    { type: 'table_row', children: [cell('d'), mark] },
  ] }] }] })
  const problems = rowspan => readerProblems(table(rowspan)).map(({ path, clause }) => `${path} ${clause}`)
  assert.deepEqual(problems(undefined), [])
  assert.deepEqual(problems(3), [])
  for (const rowspan of [1, 2]) assert.deepEqual(problems(rowspan), ['/children/0/children/0/children/0/children/1 C2-A-093'])
})

test('a rowspan mark below a wider cell counts only with the exact run of colspan marks behind it', () => {
  const readerProblems = readerChecks(join(root, 'spec/0.2'))
  const cell = (fields = {}) => ({ type: 'table_cell', children: [{ type: 'cell_paragraph', children: [{ type: 'text', value: 'x' }] }], ...fields })
  const up = { type: 'table_cell', span: 'rowspan', children: [] }
  const left = { type: 'table_cell', span: 'colspan', children: [] }
  const problems = (...rows) => readerProblems({ type: 'document', astVersion: '3.0', children: [{ type: 'table', columns: [], children: [{ type: 'table_body', children: rows.map(children => ({ type: 'table_row', children })) }] }] }).map(({ path, clause }) => `${path.split('/').slice(6).join('/')} ${clause}`)
  const wide = rowspan => cell({ colspan: 2, rowspan })
  assert.deepEqual(problems([wide(2), left, cell()], [up, left, cell()]), [])
  assert.deepEqual(problems([wide(3), left, cell()], [up, left, cell()], [up, left, cell()]), [])
  assert.deepEqual(problems([wide(3), left, cell()], [up, left, cell()], [cell(), cell(), cell()]), ['0/children/0 C2-A-093'])
  assert.deepEqual(problems([wide(1), left, cell()], [up, left, cell()]), ['0/children/0 C2-A-093'])
  assert.deepEqual(problems([wide(1), left, cell()], [up, left, left]), [])
})

test('a table with imported counts is not judged by index', () => {
  const readerProblems = readerChecks(join(root, 'spec/0.2'))
  const cell = fields => ({ type: 'table_cell', children: [{ type: 'cell_paragraph', children: [{ type: 'text', value: 'x' }] }], ...fields })
  const up = { type: 'table_cell', span: 'rowspan', children: [] }
  const left = { type: 'table_cell', span: 'colspan', children: [] }
  const problems = (...rows) => readerProblems({ type: 'document', astVersion: '3.0', children: [{ type: 'table', columns: [], children: [{ type: 'table_body', children: rows.map(children => ({ type: 'table_row', children })) }] }] }).map(({ path, clause }) => `${path.split('/').slice(6).join('/')} ${clause}`)
  // Each valid: a count without marks moves the cells behind or below it away from their index.
  assert.deepEqual(problems([cell({ colspan: 2 }), cell({ rowspan: 2 }), cell({ rowspan: 1 })], [cell(), cell(), up, cell()]), [])
  assert.deepEqual(problems([cell({ rowspan: 2 }), cell({ rowspan: 1 }), cell({ rowspan: 2 })], [cell(), up]), [])
  assert.deepEqual(problems([cell({ rowspan: 2 }), left, cell({ rowspan: 1 }), cell({ rowspan: 2 })], [cell(), up]), [])
  // Marks for every count keep index and column equal.
  assert.deepEqual(problems([cell({ colspan: 2 }), left, cell({ rowspan: 1 })], [cell(), cell(), up]), ['0/children/2 C2-A-093'])
  assert.deepEqual(problems([cell({ rowspan: 3 }), cell()], [up, cell()], [cell(), cell()]), ['0/children/0 C2-A-093'])
})
