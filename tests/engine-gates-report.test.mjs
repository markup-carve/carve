import { test } from 'node:test'
import assert from 'node:assert/strict'
import { verdict, block, fittedBlock, withBlock, failureLines, start, end } from '../scripts/engine-gates-report.mjs'

const ratchet = drops => ({ drops })
const sweep = unexpected => ({ unexpected })

test('the verdict names drops and sweep differences', () => {
  assert.equal(verdict({ engine: 'php', ratchet: ratchet([]), sweep: sweep([]), isPr: true }), 'passed for carve-php: no drops, no new sweep differences')
  assert.equal(verdict({ engine: 'rs', ratchet: ratchet([{}, {}]), sweep: sweep([{}]), isPr: true }), 'failed for carve-rs: 2 drops, 1 new sweep difference')
  assert.equal(verdict({ engine: 'js', ratchet: null, sweep: sweep([]), isPr: false }), 'passed for carve-js: no new sweep differences')
  assert.match(verdict({ engine: 'js', ratchet: null, sweep: null, isPr: true }), /^failed .*ratchet did not run, sweep corpus did not run/)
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
  const lines = failureLines({ ratchet: ratchet([{ key: 'clauses/lint/CC-2', area: 'lint', old: 'pass', now: 'fail' }]), sweep: sweep([{ id: 'format/x' }, { id: 'import/y', error: 'timeout' }]) })
  assert.deepEqual(lines, ['ratchet drop (lint): clauses/lint/CC-2 pass -> fail', 'sweep corpus difference: format/x', 'sweep corpus difference: import/y (error timeout)'])
})

test('the block is cut to fit the body limit next to the author text', () => {
  const body = 'x'.repeat(60000)
  const updated = withBlock(body, fittedBlock(body, 'passed', 'r'.repeat(30000)))
  assert.ok(updated.length <= 65536)
  assert.match(updated, /\(cut; the full report is in the job summary\)/)
  assert.ok(updated.startsWith(body))
  assert.equal(fittedBlock('short', 'passed', 'small'), block('passed', 'small'))
})
