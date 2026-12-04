import { test } from 'node:test'
import assert from 'node:assert/strict'
import { measureWriterEscapeDivergence, checkWriterEscapeDivergence } from '../scripts/writer-escape-divergence.mjs'

const heads = { js: 'a', php: 'b', rs: 'c' }
const work = [{ id: 'one' }, { id: 'two' }]
const outputs = { js: [{ carve: 'x' }, { carve: 'z' }], php: [{ carve: 'x' }, { carve: 'y' }], rs: [{ carve: 'x' }, { carve: 'z' }] }

test('counts differing documents once and compares written bytes', () => {
  const report = measureWriterEscapeDivergence(work, outputs, heads)
  assert.equal(report.differingCount, 1)
  assert.deepEqual(report.differing.map(row => row.id), ['two'])
  assert.doesNotThrow(() => checkWriterEscapeDivergence(report, report))
  assert.throws(() => checkWriterEscapeDivergence(report, { ...report, differingCount: 0, differing: [] }), /divergence gate failed/)
  assert.throws(() => checkWriterEscapeDivergence(report, { ...report, engineHeads: { ...heads, js: 'old' } }), /expected pinned/)
  assert.throws(() => checkWriterEscapeDivergence(report, { ...report, documents: 1 }), /sample changed/)
  assert.throws(() => checkWriterEscapeDivergence(report, { ...report, sampleDigest: 'old' }), /sample content changed/)
  assert.throws(() => checkWriterEscapeDivergence({ ...report, differing: [{ id: 'one', written: report.differing[0].written }] }, report), /new differing documents: one/)
})

test('refuses missing writer output', () => {
  assert.throws(() => measureWriterEscapeDivergence(work, { ...outputs, rs: [{ carve: 'x' }, { unsupported: 'format' }] }, heads), /did not return written Carve/)
})
