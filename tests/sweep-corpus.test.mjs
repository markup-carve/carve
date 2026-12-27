import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { check, sample, loadCorpus, markdown, accept, allowDifferences, pruneAllow, fullReplayFiles } from '../scripts/sweep-corpus.mjs'

const cases = Array.from({ length: 50 }, (_, i) => ({ id: `format/case-${i}` }))

test('the sample is fixed and independent of corpus order', () => {
  const a = sample(cases, 10).map(c => c.id).sort()
  const b = sample([...cases].reverse(), 10).map(c => c.id).sort()
  assert.equal(a.length, 10)
  assert.deepEqual(a, b)
  assert.equal(sample(cases, Infinity).length, 50)
})

test('a difference off the allow list fails, an allowed one is known, a matching allowed one is stale', () => {
  const report = { failures: { php: { 'format/case-1': { status: 'fail', carve: 'x\n' }, 'format/case-2': { status: 'fail', carve: 'y\n' } } } }
  const allow = { php: { 'format/case-2': 'carve-php#1', 'format/case-3': 'carve-php#2' } }
  const result = check({ report, engine: 'php', allow, cases })
  assert.deepEqual(result.unexpected.map(r => r.id), ['format/case-1'])
  assert.deepEqual(result.known.map(r => r.id), ['format/case-2'])
  assert.deepEqual(result.stale, [{ id: 'format/case-3', ticket: 'carve-php#2' }])
  assert.match(markdown(result, true), /1 new difference/)
})

test('a pending allowance accepts both outputs while unknown differences still fail', () => {
  const allow = { js: { 'format/case-1': 'carve#1' } }
  const pending = { js: ['format/case-1'] }
  const oldOutput = check({ report: { failures: { js: {} } }, engine: 'js', allow, cases, pending })
  assert.deepEqual(oldOutput.stale, [])
  assert.deepEqual(pruneAllow({ allow, failures: {}, engine: 'js', corpus: cases, pending }).allow, allow)
  const newOutput = check({ report: { failures: { js: { 'format/case-1': { carve: 'new\n' } } } }, engine: 'js', allow, cases, pending })
  assert.deepEqual(newOutput.known.map(row => row.id), ['format/case-1'])
  const unrelated = check({ report: { failures: { js: { 'format/case-2': { carve: 'wrong\n' } } } }, engine: 'js', allow, cases, pending })
  assert.deepEqual(unrelated.unexpected.map(row => row.id), ['format/case-2'])
})

test('the committed corpus is valid and every allow entry names a corpus case and a ticket', () => {
  const corpus = loadCorpus()
  const ids = new Set(corpus.map(c => c.id))
  assert.equal(ids.size, corpus.length)
  for (const c of corpus) {
    assert.ok(['format', 'import', 'export'].includes(c.kind), c.id)
    assert.equal(typeof (c.kind === 'export' ? c.expected.output : c.expected.carve), 'string', c.id)
  }
  const allow = JSON.parse(readFileSync(new URL('../tests/sweep-corpus/allow.json', import.meta.url), 'utf8'))
  for (const [engine, rows] of Object.entries(allow)) for (const [id, ticket] of Object.entries(rows)) {
    assert.ok(ids.has(id), `${engine} allow entry ${id} is not a corpus case`)
    assert.match(ticket, /^carve(-js|-php|-rs)?#\d+$/)
  }
  const pending = JSON.parse(readFileSync(new URL('../tests/sweep-corpus/manifest.json', import.meta.url), 'utf8')).pending ?? {}
  for (const [engine, entries] of Object.entries(pending)) for (const id of entries) {
    assert.ok(allow[engine]?.[id], `${engine} pending entry ${id} is not allowed`)
  }
})

test('accept moves the expected output of the reported cases to the carve-js output', () => {
  const corpus = [
    { id: 'import/a', kind: 'import', expected: { carve: 'old\n' } },
    { id: 'export-plain/b', kind: 'export', expected: { output: 'old\n' } },
    { id: 'format/c', kind: 'format', expected: { carve: 'same\n' } },
  ]
  const failures = { 'import/a': { status: 'fail', carve: 'new\n' }, 'export-plain/b': { status: 'fail', output: 'new\n' } }
  const result = accept({ corpus, failures, ticket: 'carve#1' })
  assert.deepEqual(result.changed, ['import/a', 'export-plain/b'])
  assert.deepEqual(result.corpus.map(c => c.expected), [{ carve: 'new\n' }, { output: 'new\n' }, { carve: 'same\n' }])
  assert.throws(() => accept({ corpus, failures: { 'import/a': { status: 'fail', error: 'Boom' } }, ticket: 'carve#1' }), /not an expected output/)
  assert.throws(() => accept({ corpus, failures: { 'format/x': { status: 'fail', carve: '' } }, ticket: 'carve#1' }), /outside the corpus/)
})

test('allow adds only the differences not already allowed, under the given ticket', () => {
  const allow = { js: {}, php: {}, rs: { 'format/a': 'carve-rs#1' } }
  const failures = { 'format/a': { status: 'fail' }, 'import/b': { status: 'fail' } }
  const corpus = [{ id: 'format/a' }, { id: 'import/b' }]
  const result = allowDifferences({ allow, failures, engine: 'rs', ticket: 'carve#2', corpus })
  assert.deepEqual(result.added, ['import/b'])
  assert.deepEqual(result.allow.rs, { 'format/a': 'carve-rs#1', 'import/b': 'carve#2' })
  assert.throws(() => allowDifferences({ allow, failures: { 'format/x': {} }, engine: 'rs', ticket: 'carve#2', corpus }), /outside the corpus/)
})

test('prune drops only the allow entries of the engine whose cases match again', () => {
  const allow = { php: { 'format/case-1': 'carve-php#1', 'format/case-2': 'carve-php#2' }, rs: { 'format/case-2': 'carve-rs#3' } }
  const failures = { 'format/case-1': { status: 'fail', carve: 'x\n' } }
  const result = pruneAllow({ allow, failures, engine: 'php', corpus: cases })
  assert.deepEqual(result.allow, { php: { 'format/case-1': 'carve-php#1' }, rs: { 'format/case-2': 'carve-rs#3' } })
  assert.deepEqual(result.stale.map(r => r.id), ['format/case-2'])
})

test('writer, escape data and conformance changes need the full replay; other changes keep the sample', () => {
  assert.deepEqual(fullReplayFiles('carve', ['spec/0.2/writer.md', 'spec/0.2/data/escape-contexts.json', 'spec/0.2/conformance/clause-cases/C2-B-001.json', 'tests/sweep-corpus/allow.json', 'docs/conformance.md', 'spec/0.2/html.md', 'spec/0.2/data/limits.json']),
    ['tests/sweep-corpus/allow.json'])
  assert.deepEqual(fullReplayFiles('carve', ['spec/0.2/data/lint-rules.json', 'scripts/next2-readiness-match.mjs', 'scripts/sweep-corpus.mjs']).length, 3)
  assert.deepEqual(fullReplayFiles('js', ['src/write-blocks.ts', 'src/format.ts', 'spec', 'data/escape-contexts.json', 'src/html.ts', 'src/formatting.ts', 'data/limits.json', 'src/export/markdown.ts', 'src/exports.ts']),
    ['src/write-blocks.ts', 'src/format.ts', 'spec', 'data/escape-contexts.json', 'src/export/markdown.ts'])
  assert.deepEqual(fullReplayFiles('php', ['src/Writer/Blocks.php', 'spec/conformance/writer-escape-tables.json', 'src/Html/Escape.php', 'tests/WriterTest.php', 'src/Export/MarkdownExporter.php']),
    ['src/Writer/Blocks.php', 'spec/conformance/writer-escape-tables.json', 'src/Export/MarkdownExporter.php'])
  assert.deepEqual(fullReplayFiles('rs', ['src/write.rs', 'src/write/blocks.rs', 'spec-data/writer-repairs.json', 'src/writer_extra.rs', 'src/html/mod.rs', 'src/export/text.rs', 'src/exporter.rs']),
    ['src/write.rs', 'src/write/blocks.rs', 'spec-data/writer-repairs.json', 'src/export/text.rs'])
  assert.throws(() => fullReplayFiles('go', []), /--repo must be/)
})
