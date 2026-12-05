import { test } from 'node:test'
import { deepStrictEqual } from 'node:assert/strict'
import { diagnosticLinesMatch, positionsAsExpected } from '../scripts/next2-readiness-match.mjs'

test('geometry is compared only on nodes whose expected entry states pos', () => {
  const expected = [{ type: 'paragraph', children: [{ type: 'text', value: 'x', pos: { startOffset: 1 } }] }]
  const actual = [{ type: 'paragraph', pos: { startOffset: 0 }, segments: [{ startOffset: 0 }], children: [{ type: 'text', value: 'x', pos: { startOffset: 1 } }] }]
  deepStrictEqual(positionsAsExpected(actual, expected), expected)
})

test('segments without an expected pos are skipped on both sides', () => {
  const expected = { type: 'paragraph', segments: [{ startOffset: 0 }], children: [{ type: 'text', value: 'x' }] }
  const actual = { type: 'paragraph', segments: [{ startOffset: 2 }], children: [{ type: 'text', value: 'x' }] }
  deepStrictEqual(positionsAsExpected(actual, expected), positionsAsExpected(expected, expected))
})

test('other fields and geometry on positioned nodes remain exact', () => {
  const expected = { type: 'text', value: 'x', pos: { startOffset: 1 } }
  const actual = { type: 'text', value: 'y', pos: { startOffset: 2 }, segments: [{ startOffset: 2 }] }
  deepStrictEqual(positionsAsExpected(actual, expected), actual)
})

test('CLI diagnostic lists have exact length and order with partial field matching', () => {
  const a = { code: 'a', message: 'one' }
  const b = { code: 'b', message: 'two' }
  const wanted = [{ code: 'a' }, { code: 'b' }]
  deepStrictEqual(diagnosticLinesMatch([a, b], wanted), true)
  deepStrictEqual(diagnosticLinesMatch([a, b, a], wanted), false)
  deepStrictEqual(diagnosticLinesMatch([b, a], wanted), false)
  deepStrictEqual(diagnosticLinesMatch([a], [{ code: 'a' }, { code: 'a' }]), false)
  deepStrictEqual(diagnosticLinesMatch([a], []), false)
  deepStrictEqual(diagnosticLinesMatch([], []), true)
  deepStrictEqual(diagnosticLinesMatch(undefined, []), false)
  deepStrictEqual(diagnosticLinesMatch([a], [{ code: 'a', message: 'wrong' }]), false)
})
