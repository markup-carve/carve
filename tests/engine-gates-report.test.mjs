import { test } from 'node:test'
import assert from 'node:assert/strict'
import { verdict, block, fittedBlock, withBlock, failureLines, start, end } from '../scripts/engine-gates-report.mjs'

const ratchetMd = '<!-- conformance-ratchet:php -->\n## Conformance ratchet: 2 drops\n\nDrops (a case that passes on main and not here): `clauses/lint/CC-2` (pass -> fail), `clauses/render/CC-1` (pass -> fail).\n'
const sweepMd = '## Sweep corpus: 1 new difference\n\nCases that matched when frozen and differ now (format 1):\n\n- `format/x`: got "a"\n'
const clean = { ratchet: { md: '## Conformance ratchet: no drops\n', outcome: 'success' }, sweep: { md: '## Sweep corpus: no new differences\n', outcome: 'success' } }

test('the verdict reads the gate headings and outcomes', () => {
  assert.equal(verdict({ engine: 'php', isPr: true, ...clean }), 'passed for carve-php: ratchet no drops, sweep corpus no new differences')
  assert.equal(verdict({ engine: 'rs', isPr: true, ratchet: { md: ratchetMd, outcome: 'failure' }, sweep: { md: sweepMd, outcome: 'failure' } }), 'failed for carve-rs: ratchet 2 drops, sweep corpus 1 new difference')
  assert.equal(verdict({ engine: 'js', isPr: false, sweep: clean.sweep }), 'passed for carve-js: sweep corpus no new differences')
  assert.equal(verdict({ engine: 'js', isPr: true, sweep: clean.sweep }), 'failed for carve-js: ratchet did not run, sweep corpus no new differences')
})

test('the block is a collapsed details element between the markers', () => {
  const b = block('passed', '## Report\n')
  assert.ok(b.startsWith(`${start}\n<details><summary>Conformance gates: passed</summary>`))
  assert.ok(b.endsWith(`</details>\n${end}`))
})

test('the block replaces only the marked region and is appended when missing', () => {
  const first = withBlock('Closes #1\n', block('a', 'one'))
  assert.equal(first, `Closes #1\n\n${block('a', 'one')}\n`)
  const edited = first.replace('Closes #1', 'Closes #1, edited') + 'trailing note\n'
  const second = withBlock(edited, block('b', 'two'))
  assert.ok(second.startsWith('Closes #1, edited\n\n'))
  assert.ok(second.endsWith(`${block('b', 'two')}\ntrailing note\n`))
  assert.equal(second.split(start).length, 2)
  assert.equal(withBlock(null, block('a', 'x')), `${block('a', 'x')}\n`)
})

test('the failure log lists every drop and sweep difference', () => {
  const json = failureLines({
    ratchet: { json: { drops: [{ key: 'clauses/lint/CC-2', area: 'lint', old: 'pass', now: 'fail' }] } },
    sweep: { json: { unexpected: [{ id: 'format/x' }, { id: 'import/y', error: 'timeout' }] } },
  })
  assert.deepEqual(json, ['ratchet drop (lint): clauses/lint/CC-2 pass -> fail', 'sweep corpus difference: format/x', 'sweep corpus difference: import/y (error timeout)'])
})

test('without json the failure log falls back to the markdown lists', () => {
  assert.deepEqual(failureLines({ ratchet: { md: ratchetMd }, sweep: { md: `${sweepMd}- and 3 more in the job artifact\n` } }), [
    'ratchet drop: clauses/lint/CC-2 pass -> fail',
    'ratchet drop: clauses/render/CC-1 pass -> fail',
    'sweep corpus difference: `format/x`: got "a"',
    'sweep corpus difference: and 3 more in the job artifact',
  ])
})

test('the block is cut to fit the body limit next to the author text', () => {
  const body = 'x'.repeat(60000)
  const updated = withBlock(body, fittedBlock(body, 'passed', 'r'.repeat(30000)))
  assert.ok(updated.length <= 65536)
  assert.match(updated, /\(cut; the full report is in the job summary\)/)
  assert.ok(updated.startsWith(body))
  assert.equal(fittedBlock('short', 'passed', 'small'), block('passed', 'small'))
})
