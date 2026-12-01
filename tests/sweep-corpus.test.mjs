import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { check, sample, loadCorpus, markdown } from '../scripts/sweep-corpus.mjs'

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
})
