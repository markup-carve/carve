import { test } from 'node:test'
import { equal, deepStrictEqual } from 'node:assert/strict'
import { diagnosticLinesMatch, fileSource, positionsAsExpected } from '../scripts/next2-readiness-match.mjs'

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

test('a finding in an included file is placed in every form a fixture gives the file', () => {
  for (const file of ['[x]\n', { text: '[x]\n' }, { bytes: '5b 78 5d 0a' }]) equal(String(fileSource(file)), '[x]\n')
  equal(fileSource({ error: 'not-found' }), undefined)
  equal(fileSource(undefined), undefined)
})
