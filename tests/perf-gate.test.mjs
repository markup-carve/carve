import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { GROWTH_LIMIT, growthConfirmed, growthTally, median, outputFingerprint, parsePerf, releaseGrowsAlike, releaseLargeCount, releaseLimit, releaseVerdict, sourceRenderLimit, verdict } from '../scripts/perf-gate.mjs'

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

test('source render sends measured counts and operation to the benchmark gate', () => {
  const policy = { limits: { ratio: 1.1, ratioByEngineOperation: { php: { parse: 1.6 } } } }
  const calls = []
  const benchmarkLimit = (...args) => { calls.push(args); return 1.27 }
  const limit = sourceRenderLimit(policy, 'php', 10_000_000, 5_000_000, benchmarkLimit)
  assert.equal(limit, 1.27)
  assert.deepEqual(calls, [[policy.limits, 'php', 'render', 10_000_000, 5_000_000, 'instructions']])
  assert.equal(releaseVerdict(13_600_000, 10_000_000, limit), 'main/release = 1.36 > 1.27')
})

test('a growth failure stands unless the next step is within the limit', () => {
  const linear = size => 700 * size
  const mixed = size => 700 * size + size * size / 40
  assert.equal(growthConfirmed(linear(32768), linear(131072)), false)
  assert.equal(growthConfirmed(mixed(32768), mixed(131072)), true)
  assert.equal(growthConfirmed(32768 ** 2, 131072 ** 2), true)
  assert.equal(growthConfirmed(100, null), true)
  assert.equal(growthConfirmed(0, 100), true)
})

test('a confirmed growth passes only when the release grows as fast', () => {
  const grown = (large, far, output = 'x') => ({ large, far, output })
  assert.equal(releaseGrowsAlike(grown(100, 583), grown(100, 576)), true)
  assert.equal(releaseGrowsAlike(grown(100, 1600), grown(100, 576)), false)
  assert.equal(releaseGrowsAlike(grown(100, 640), grown(100, 576)), false)
  assert.equal(releaseGrowsAlike(grown(100, 583), grown(100, 576, 'y')), false)
  for (const release of [grown(100, null), grown(null, 576), grown(0, 576), { large: 100, far: 576 }, null]) {
    assert.equal(releaseGrowsAlike(grown(100, 583), release), false)
  }
  assert.equal(releaseGrowsAlike(grown(100, null), grown(100, 576)), false)
})

test('the release count needs every round measured on the same output', () => {
  const round = (release, sameOutput = true) => ({ 32768: { release, sameOutput } })
  assert.equal(releaseLargeCount([round(100), round(300), round(200)]), 200)
  assert.equal(releaseLargeCount([round(null), round(100), round(200)]), null)
  assert.equal(releaseLargeCount([round(0), round(100), round(200)]), null)
  assert.equal(releaseLargeCount([round(100), round(100, false), round(200)]), null)
})

test('an invalid retry is counted apart from a growth failure', () => {
  const round = (small, medium, large) => Object.fromEntries([[2048, small], [8192, medium], [32768, large]]
    .map(([size, count]) => [size, { mainAdjusted: count, mainRaw: count }]))
  assert.deepEqual(growthTally([round(1, 10, 50), round(0, 10, 50), round(1, 0, 50)]), { growthVotes: 1, invalid: 2 })
  assert.deepEqual(growthTally([round(1, 10, 50), round(1, 10, 50), round(1, 10, 40)]), { growthVotes: 2, invalid: 0 })
})

test('the order of the rounds does not change the median', () => {
  assert.equal(median([53, 50, 50]), 50)
  assert.equal(median([50, 50, 53]), 50)
})
