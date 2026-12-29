import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isMain } from '../scripts/compat-01.mjs'
import { applyStringTransform, classify, diagnosticView, emit, makeReplayer, matchRow, replayCalls, replayOptions, topFiles } from '../scripts/compat-01-runtime.mjs'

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

test('report-backed string calls use the corresponding public 0.2 output', async () => {
  const current = mkdtempSync(join(tmpdir(), 'compat01-report-'))
  const dist = join(current, 'dist')
  mkdirSync(dist)
  writeFileSync(join(current, 'package.json'), '{"type":"module"}')
  writeFileSync(join(dist, 'index.js'),
    'export const render = (text) => `html:${text}`; export const format = (text) => `fmt:${text}`; export const parse = (text) => text;')
  writeFileSync(join(dist, 'import.js'), 'export const importDocument = () => ({ source: "" });')
  writeFileSync(join(dist, 'export.js'),
    'export const toMarkdown = (text) => ({ output: `md:${text}` }); export const toPlainText = (text) => ({ output: `plain:${text}` }); export const toAnsi = (text) => ({ output: `ansi:${text}` });')
  const replay = await makeReplayer(current)
  for (const [operation, expected] of [
    ['carveToHtmlWithReport', 'html:x'], ['renderHtmlWithReport', 'html:x'],
    ['carveToCarveWithReport', 'fmt:x'], ['renderCarveWithReport', 'fmt:x'],
    ['carveToMarkdownWithReport', 'md:x'], ['renderMarkdownWithReport', 'md:x'],
    ['carveToPlainTextWithReport', 'plain:x'], ['renderPlainTextWithReport', 'plain:x'],
    ['carveToAnsiWithReport', 'ansi:x'], ['renderAnsiWithReport', 'ansi:x'],
  ]) {
    assert.equal(replay({ operation, input: 'x', inputKind: 'string', options: null }), expected)
  }
})

test('keeps diagnostic assertions and ambiguous outputs open', () => {
  const row = { file: 'test/a.test.ts', test: 'suite > case [line 9, .toBe]', input: null }
  const diagnostic = { ...event(row.file, 'suite > case', 8, null, []), actualKind: 'array' }
  assert.equal(matchRow(row, [diagnostic]).reason, 'non-output assertion: array')
  const a = event(row.file, 'suite > case', 8, 'a', [call('carveToCarve', 'x', 'a')])
  const b = event(row.file, 'suite > case', 8, 'b', [call('carveToCarve', 'x', 'b')])
  assert.equal(matchRow(row, [a, b]).reason, 'ambiguous calls')
})

test('binds a structured diagnostic assertion to its exact public result object', async () => {
  const file = 'test/a.test.ts'
  const row = { file, test: 'suite > case [line 9, .toEqual]', input: null, status: 'open' }
  const diagnostics = [{ code: 'duplicate-heading-id', message: 'same id', range: null }]
  const recorded = { ...call('migrateDjot', 'x', 'x'), index: 3,
    result: { value: 'x', report: { diagnostics } } }
  const observed = { ...event(file, 'suite > case', 9, null, [recorded]), matcher: 'toEqual', actualKind: 'array',
    value: diagnostics, sourceCall: { index: 3, path: ['report', 'diagnostics'] } }
  assert.equal(matchRow(row, [{ ...observed, sourceCall: null }]).state, 'unmapped')
  assert.equal(matchRow(row, [observed]).state, 'mapped')
  const result = await classify([row], [observed], (_call, route, path) => {
    assert.equal(route, 'diagnostics')
    assert.deepEqual(path, ['report', 'diagnostics'])
    return { before: [{ code: 'duplicate-id', message: 'same id', range: null }],
      after: [{ code: 'duplicate-id', message: 'same id', range: null }] }
  })
  assert.equal(result[0].state, 'same')
  assert.equal(result[0].checks[0].route, 'diagnostics')
})

test('maps the 0.1 separator row codes by the shortest hyphen run of the row', () => {
  const code = (row, rule) => diagnosticView([{ rule, message: 'm', start: 6, end: 6 + row.length }], `| a |\n${row}\n`, true)[0].code
  for (const rule of ['gfm-delimiter-row', 'table-separator-near-miss']) {
    assert.equal(code('|---|:---:|', rule), 'markdown-table-separator-row')
    assert.equal(code('|---|--:|', rule), 'deprecated-separator-row')
    assert.equal(code('| - |', rule), 'deprecated-separator-row')
    assert.equal(code('|---|{t="a|-|b"}', rule), 'markdown-table-separator-row')
  }
})

test('replays a proven string normalization at the assertion site', async () => {
  const file = 'test/a.test.ts'
  const row = { file, test: 'suite > case', input: hash('x'), status: 'open' }
  const recorded = { ...call('carveToHtml', 'x', '<p>  x  </p>'), index: 1 }
  const transform = [{ method: 'replace', args: [{ regex: ' +', flags: 'g' }, ' '] }]
  const observed = { ...event(file, 'suite > case', 9, '<p> x </p>', [recorded]), transform }
  assert.equal(applyStringTransform(recorded.output, transform), observed.actual)
  const result = await classify([row], [observed], () => '<p>  x  </p>')
  assert.equal(result[0].state, 'same')
  assert.deepEqual(result[0].assertion, { test: 'suite > case', index: 1, line: 9,
    matcher: 'toBe', callIndex: 1 })
})

test('compares documented boolean and number region fields without guessing another call', async () => {
  const file = 'test/regions.test.ts'
  const row = { file, test: 'selects region [line 4, .toBe]', input: null, status: 'open' }
  const recorded = { ...call('selectIncludeRegion', '%% #region a\nx\n%% #endregion a\n', null),
    index: 1, args: ['a', 'carve'], result: { ok: true, start: 2, end: 2 } }
  const observed = { ...event(file, 'selects region', 4, null, [recorded]), actualKind: 'number',
    value: 2, scalarPath: ['start'] }
  assert.equal(matchRow(row, [observed]).state, 'mapped')
  assert.equal(matchRow(row, [{ ...observed, calls: [recorded, recorded] }]).state, 'unmapped')
  const result = await classify([row], [observed], (_call, route, path) => {
    assert.equal(route, 'region')
    assert.deepEqual(path, ['start'])
    return { before: 2, after: 2 }
  })
  assert.equal(result[0].state, 'same')
})

test('uses tree equality after the documented AST migration', async () => {
  const file = 'test/ast.test.ts'
  const row = { file, test: 'ast [line 3, .toEqual]', input: null, status: 'open' }
  const tree = { type: 'document', astVersion: '1.0', children: [] }
  const recorded = { ...call('carveToAstJson', 'x', null), index: 1, result: tree }
  const observed = { ...event(file, 'ast', 3, null, [recorded]), matcher: 'toEqual',
    actualKind: 'object', value: tree, sourceCall: { index: 1, path: [] } }
  const result = await classify([row], [observed], (_call, route) => {
    assert.equal(route, 'ast')
    return { before: { type: 'document' }, after: { type: 'document', stages: [] }, equal: true }
  })
  assert.equal(result[0].state, 'same')
})

test('binds a two-call formatter and renderer chain to the original input hash', async () => {
  const file = 'test/chain.test.ts'
  const row = { file, test: 'writer fixed point', input: hash('x  y'), status: 'open' }
  const first = { ...call('carveToCarve', 'x  y', 'x y\n'), index: 1 }
  const second = { ...call('carveToHtml', 'x y\n', '<p>x y</p>\n'), index: 2 }
  const transform = [{ method: 'trim' }]
  const observed = { ...event(file, 'writer fixed point', 3, '<p>x y</p>', [first, second]), transform }
  assert.deepEqual(matchRow(row, [observed]).chain, [first, second])
  const result = await classify([row], [observed], (item) => item.operation === 'carveToCarve' ?
    'x y\n' : '<p>x y</p>\n')
  assert.equal(result[0].state, 'same')
  const out = mkdtempSync(join(tmpdir(), 'compat01-'))
  emit(out, { repo: 'carve-js', tag: '0.1.17', baseline: { open: 1 }, rows: [row] }, result)
  const check = JSON.parse(readFileSync(join(out, 'compat-01-recorder-fixtures.json')))[0].checks[0]
  assert.equal(check.input, 'x  y')
  assert.deepEqual(check.pipeline.map((stage) => stage.operation), ['carveToCarve', 'carveToHtml'])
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
  mkdirSync(join(out, 'lib'))
  copyFileSync(fileURLToPath(new URL('../scripts/lib/is-main.mjs', import.meta.url)), join(out, 'lib/is-main.mjs'))
  const run = spawnSync(process.execPath, [cli], { encoding: 'utf8' })
  assert.notEqual(run.status, 0)
  assert.match(run.stderr, /usage: --old/)
})

test('the compat-01 CLIs start through a symlinked directory', () => {
  const link = join(mkdtempSync(join(tmpdir(), 'compat01-link-')), 'checkout')
  symlinkSync(fileURLToPath(new URL('..', import.meta.url)), link, 'dir')
  for (const [name, args, output] of [
    ['compat-01.mjs', ['--no-engines'], /open rows: \d+/],
    ['compat-01-runtime.mjs', [], /usage: --old/],
    ['compat-01-explain.mjs', [], /--results and --current are required/],
  ]) {
    const run = spawnSync(process.execPath, [join(link, 'scripts', name), ...args], { encoding: 'utf8' })
    assert.match(run.stdout + run.stderr, output, name)
  }
})

test('the entry check compares real paths and accepts a missing entry', () => {
  const dir = mkdtempSync(join(tmpdir(), 'compat01-entry-'))
  const file = join(dir, 'cli.mjs')
  const other = join(dir, 'other.mjs')
  writeFileSync(file, '')
  writeFileSync(other, '')
  symlinkSync(file, join(dir, 'link.mjs'))
  const url = pathToFileURL(file).href
  assert.equal(isMain(url, file), true)
  assert.equal(isMain(url, join(dir, 'link.mjs')), true)
  assert.equal(isMain(url, other), false)
  assert.equal(isMain(url, join(dir, 'missing.mjs')), false)
  assert.equal(isMain(url, undefined), false)
})
