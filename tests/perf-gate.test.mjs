import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { GROWTH_LIMIT, outputFingerprint, parsePerf, releaseLimit, releaseVerdict, sourceRenderLimit, verdict } from '../scripts/perf-gate.mjs'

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

test('release ratio comes from the benchmark operation policy', () => {
  const policy = { limits: { ratio: 1.1, ratioByEngineOperation: { php: { parse: 1.6 } } } }
  assert.equal(releaseLimit(policy, 'php', 'parse'), 1.6)
  assert.equal(releaseLimit(policy, 'php'), 1.1)
  assert.equal(releaseLimit(policy, 'js'), 1.1)
  assert.equal(releaseVerdict(1_090_000, 1_000_000, releaseLimit(policy, 'php')), null)
  assert.match(releaseVerdict(1_110_000, 1_000_000, releaseLimit(policy, 'php')), /main\/release/)
  assert.match(releaseVerdict(0, 1_000_000, releaseLimit(policy, 'php')), /invalid/)
  assert.throws(() => releaseLimit({ limits: {} }, 'php'))
})

test('source render charges the released parse and render shares separately', () => {
  const policy = { limits: { ratio: 1.1, ratioByEngineOperation: { php: { parse: 1.6 } } } }
  assert.equal(sourceRenderLimit(policy, 'php', 10_000_000, 5_000_000), 1.35)
  assert.equal(sourceRenderLimit(policy, 'php', 10_000_000, 2_000_000), 1.2)
  assert.equal(sourceRenderLimit(policy, 'php', 10_000_000, null), 1.1)
  assert.equal(sourceRenderLimit(policy, 'php', 10_000_000, 12_000_000), 1.1)
  assert.equal(sourceRenderLimit(policy, 'js', 10_000_000, 5_000_000), 1.1)
  assert.equal(releaseVerdict(13_600_000, 10_000_000, sourceRenderLimit(policy, 'php', 10_000_000, 5_000_000)), 'main/release = 1.36 > 1.35')
})
