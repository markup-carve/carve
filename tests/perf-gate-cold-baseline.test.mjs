import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import {
  comparedInstructions, comparisonLimit, growthCounts, releaseVerdict, roundGrowthCounts, verdict, workInstructions,
} from '../scripts/perf-gate.mjs'

test('below-baseline calls retain their raw difference for ratio and growth', () => {
  assert.equal(workInstructions(100, 120), -20)
  assert.equal(workInstructions(120, 120), 0)
  assert.equal(workInstructions(130, 120), 10)
  const raw = comparedInstructions(
    { instructions: -100, rawInstructions: 100 },
    { instructions: -180, rawInstructions: 20 },
    'php',
  )
  assert.deepEqual(raw, { main: 100, release: 20, accounting: 'raw' })
  assert.match(releaseVerdict(raw.main, raw.release, 1.1), /main\/release = 5\.00/)
  assert.deepEqual(comparedInstructions(
    { instructions: -5, rawInstructions: 100 },
    { instructions: 20, rawInstructions: 120 },
    'php',
  ), { main: 100, release: 120, accounting: 'raw' })
  assert.deepEqual(verdict({ 2048: 20, 8192: 40, 32768: 250 }), ['32k/8k = 6.25 > 4.8'])
})

test('positive adjusted calls and the JavaScript warm counter keep their existing readings', () => {
  const main = { instructions: 30, rawInstructions: 130 }
  const release = { instructions: 20, rawInstructions: 120 }
  assert.deepEqual(comparedInstructions(main, release, 'php'), { main: 30, release: 20, accounting: 'adjusted' })
  assert.deepEqual(comparedInstructions(main, release, 'js'), { main: 30, release: 20, accounting: 'adjusted' })
})

test('a raw 2k release cell does not mask adjusted 8k to 32k growth', () => {
  const adjusted = { 2048: 1, 8192: 100_000, 32768: 600_000 }
  const raw = { 2048: 900_000, 8192: 1_100_000, 32768: 1_600_000 }
  assert.equal(growthCounts(adjusted, raw), adjusted)
  assert.deepEqual(verdict(growthCounts(adjusted, raw)), ['32k/8k = 6.00 > 4.8'])
  const round = Object.fromEntries([2048, 8192, 32768].map(size => [size, {
    mainAdjusted: adjusted[size], mainRaw: raw[size],
  }]))
  assert.deepEqual(roundGrowthCounts(round), adjusted)
  assert.deepEqual(growthCounts({ ...adjusted, 2048: -1 }, raw), { ...adjusted, 2048: raw[2048] })
  assert.deepEqual(verdict(growthCounts({ ...adjusted, 2048: -1 }, raw)), ['32k/8k = 6.00 > 4.8'])
})

test('each confirmation round uses the limit for its own accounting mode', () => {
  const policy = { limits: { ratio: 1.1 } }
  const benchmarkLimit = () => 1.35
  assert.equal(comparisonLimit(policy, 'php', 20, 10, 'raw', benchmarkLimit), 1.1)
  assert.equal(comparisonLimit(policy, 'php', 20, 10, 'adjusted', benchmarkLimit), 1.35)
})
