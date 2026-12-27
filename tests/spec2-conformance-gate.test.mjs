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
    return { status: run.status, failures: run.stderr.split('\n').filter(line => /clause case CC-/.test(line)).map(line => line.trim()) }
  } finally {
    rmSync(copy, { recursive: true, force: true })
  }
}
const social = readClauseCases().find(entry => entry.id === 'CC-310')

test('the gate refuses impossible expected trees and forbidden URL placeholders', () => {
  const { status, failures } = runGate([
    ['CC-8990', 'C2-B-184.json', entry => { entry.expected.children[0].children[0].children[0].children[0].rowspan = 2 }],
    ['CC-310', `${social.clauses[0]}.json`, entry => { entry.options.social.mentionUrl = '/u/{user}' }],
  ])
  assert.equal(status, 1)
  assert.equal(failures.length, 2, failures.join('\n'))
  assert.match(failures[0], /^clause case CC-310: option social has a value/)
  assert.match(failures[1], /^clause case CC-8990: a reader refuses the expected result at \/children\/0\/children\/0\/children\/0\/children\/0: a rowspan that reaches past its group \(C2-A-093\)$/)
})

test('the gate accepts a label of a qualified extension name', () => {
  const { failures } = runGate([
    ['CC-310', `${social.clauses[0]}.json`, entry => { entry.options.labels = { 'carve.spoilerBlock': 'Show' } }],
  ])
  assert.deepEqual(failures, [])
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
