import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { GROWTH_LIMIT, outputFingerprint, parsePerf, releaseVerdict, verdict } from '../scripts/perf-gate.mjs'

test('counter parser accepts perf CSV and rejects missing counts', () => {
  assert.equal(parsePerf('123456,,instructions:u,1000,100.00,,\n'), 123456)
  assert.throws(() => parsePerf('<not counted>,,instructions:u,1000,100.00,,\n'))
})

test('only a CLI presentation newline is ignored when comparing work', () => {
  assert.equal(outputFingerprint('<p>x</p>\n'), outputFingerprint('<p>x</p>'))
  assert.notEqual(outputFingerprint('<p>x</p>'), outputFingerprint('<p>y</p>'))
})

test('linear growth passes and a deliberate quadratic mutation fails', () => {
  const linear = { 2048: 1_000_000, 8192: 4_000_000, 32768: 16_000_000 }
  assert.deepEqual(verdict(linear), [])
  const mutated = { ...linear, 32768: linear[32768] * 2 }
  assert.match(verdict(mutated)[0], new RegExp(`> ${GROWTH_LIMIT}`))
})

test('release regression margin fails only material increases', () => {
  assert.equal(releaseVerdict(1_250_000, 1_000_000), null)
  assert.match(releaseVerdict(1_400_000, 1_000_000), /main\/release/)
  assert.match(releaseVerdict(0, 1_000_000), /invalid/)
})
