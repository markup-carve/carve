import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { OUTPUT, buildLintPairs, serialize } from '../scripts/lint-pairs.mjs'
import { readClauseCases } from '../scripts/clause-cases.mjs'

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))

test('lint-pairs.json is current against the clause cases and the catalog (carve#8021)', () => {
  assert.equal(readFileSync(OUTPUT, 'utf8'), serialize(buildLintPairs()), 'run node scripts/lint-pairs.mjs')
})

test('every live lint-channel rule has one pair under shared options (C2-W-106)', () => {
  const live = read('../spec/0.2/data/lint-rules.json').rules
    .filter(({ channel, status }) => channel === 'lint' && status !== 'void' && status !== 'obsolete')
    .map(({ id }) => id)
  const { pairs } = read('../spec/0.2/conformance/lint-pairs.json')
  assert.deepEqual(pairs.map(({ rule }) => rule), live)
  const cases = new Map(readClauseCases().map((entry) => [entry.id, entry]))
  for (const { rule, options, trigger, nearMiss } of pairs) {
    assert.ok(trigger.findings.length > 0 && trigger.findings.every(({ code }) => code === rule), rule)
    assert.deepEqual(cases.get(trigger.case).options, options, rule)
    assert.deepEqual(cases.get(nearMiss.case).options, options, rule)
    assert.ok(cases.get(nearMiss.case).expected.notReported.includes(rule), rule)
  }
})

test('the generator refuses a rule without an equal-options pair', () => {
  const catalog = { rules: [{ id: 'x-rule', channel: 'lint', status: 'new' }] }
  const clauseCases = { cases: [
    { id: 'CC-1', kind: 'lint', input: 'a\n', options: { upgrade: true }, expected: { diagnostics: [{ code: 'x-rule' }] } },
    { id: 'CC-2', kind: 'lint', input: 'b\n', options: {}, expected: { notReported: ['x-rule'] } },
  ] }
  assert.throws(() => buildLintPairs(catalog, clauseCases), /x-rule/)
  clauseCases.cases.push({ id: 'CC-3', kind: 'lint', input: 'c\n', options: { upgrade: true }, expected: { notReported: ['x-rule'] } })
  assert.deepEqual(buildLintPairs(catalog, clauseCases).pairs[0].nearMiss, { case: 'CC-3', input: 'c\n' })
})
