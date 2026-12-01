import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ratchet, markdown, marker } from '../scripts/conformance-ratchet.mjs'

const run = (failures, extra = {}, catalog = { 'C2-LINT-1': { status: 'pass' } }) => ({
  engineHeads: { php: 'a'.repeat(40) },
  cases: { 'clauses/render/CC-1': 'f1', 'clauses/lint/CC-2': 'f2', 'trees/tree-fixture/T-1': 'f3', 'extensions/render/EXT-1': 'f4', ...extra },
  caseFailures: { php: failures },
  catalogRules: { php: catalog },
})

test('an unchanged case that stops passing is a drop in its area', () => {
  const result = ratchet(run({}), run({ 'clauses/lint/CC-2': 'fail' }), 'php')
  assert.deepEqual(result.drops.map(d => [d.key, d.area]), [['clauses/lint/CC-2', 'lint']])
  assert.equal(result.areas.find(a => a.area === 'lint').drops, 1)
  assert.match(markdown(result), /1 drop/)
  assert.ok(markdown(result).startsWith(marker('php')))
})

test('a new failing case is exempt and listed, not a drop', () => {
  const result = ratchet(run({}), run({ 'clauses/render/CC-9': 'fail' }, { 'clauses/render/CC-9': 'f9' }), 'php')
  assert.equal(result.drops.length, 0)
  assert.deepEqual(result.exempt.map(d => d.key), ['clauses/render/CC-9'])
  assert.match(markdown(result), /exempt until ported: `clauses\/render\/CC-9`/)
})

test('a case whose expectation changed is exempt', () => {
  const result = ratchet(run({}), run({ 'clauses/render/CC-1': 'fail' }, { 'clauses/render/CC-1': 'changed' }), 'php')
  assert.equal(result.drops.length, 0)
  assert.equal(result.exempt[0].reason, 'changed')
})

test('a catalog row drop is gated only while the case set is unchanged', () => {
  const failing = { 'C2-LINT-1': { status: 'fail' } }
  assert.deepEqual(ratchet(run({}), run({}, {}, failing), 'php').drops.map(d => d.key), ['catalog/C2-LINT-1'])
  assert.equal(ratchet(run({}), run({}, { 'clauses/lint/CC-3': 'f5' }, failing), 'php').drops.length, 0)
})

test('newly passing cases and pass to unsupported moves are reported', () => {
  const result = ratchet(run({ 'clauses/render/CC-1': 'fail' }), run({ 'trees/tree-fixture/T-1': 'unsupported' }), 'php')
  assert.deepEqual(result.improved.map(d => d.key), ['clauses/render/CC-1'])
  assert.deepEqual(result.drops.map(d => d.key), ['trees/tree-fixture/T-1'])
})

test('a replay without the engine is refused', () => {
  assert.throws(() => ratchet(run({}), { cases: {}, caseFailures: {} }, 'php'), /no php results/)
})
