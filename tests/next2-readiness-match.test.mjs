import { test } from 'node:test'
import { equal, deepStrictEqual } from 'node:assert/strict'
import { diagnosticFields, diagnosticLinesMatch, fileSource, includeChainMatches, positionsAsExpected } from '../scripts/next2-readiness-match.mjs'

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

test('an include chain matches as a whole, each link placed in the file that holds the include', () => {
  const files = { 'b.crv': 'é\n\n é {{ c.crv }}\n' }
  const sourceOfFile = file => file === undefined ? 'a\n\n{{ b.crv }}\n' : files[file]
  const matches = (actual, expected) => includeChainMatches(actual, expected, sourceOfFile)
  const outer = { range: { startOffset: 3, endOffset: 14 } }
  const inner = { file: 'b.crv', range: { startOffset: 8, endOffset: 19 } }
  const expected = [{ line: 3, column: 1 }, { file: 'b.crv', line: 3, column: 4 }]
  equal(matches([outer, inner], expected), true)
  equal(matches([outer], [expected[0]]), true)

  equal(matches(undefined, expected), false, 'missing')
  equal(matches([], expected), false, 'empty')
  equal(matches([outer], expected), false, 'too short')
  equal(matches([outer, inner], [expected[0]]), false, 'too long')
  equal(matches([inner, outer], expected), false, 'wrong order')
  equal(matches([outer, { ...inner, range: { startOffset: 5, endOffset: 19 } }], expected), false, 'wrong column')
  equal(matches([{ range: { startOffset: 0, endOffset: 1 } }, inner], expected), false, 'wrong line')
  equal(matches([outer, { range: inner.range }], expected), false, 'link without its file')
  equal(matches([outer, { ...inner, file: 'c.crv' }], expected), false, 'wrong file')
  for (const range of [undefined, null, {}, { startOffset: -1 }, { startOffset: 99 }]) {
    equal(matches([outer, { file: 'b.crv', range }], expected), false, 'link without a usable range')
  }
  equal(matches([{ range: { startOffset: 99 } }], [{ line: 4, column: 1 }]), false, 'offset past the end')
})

test('each stated diagnostic needs a reported one of its own', () => {
  const matches = (entry, wanted) => Object.entries(wanted).every(([key, value]) => entry[key] === value)
  const stated = ['mapped', { code: 'mapped', line: 1 }]
  const complete = { diagnostics: stated, diagnosticsComplete: true }
  deepStrictEqual(diagnosticFields(complete, [{ code: 'mapped', line: 1 }, { code: 'mapped', line: 2 }], matches), [])
  deepStrictEqual(diagnosticFields(complete, [{ code: 'mapped', line: 1 }, { code: 'dropped' }], matches), ['diagnostic:mapped'])
  deepStrictEqual(diagnosticFields({ diagnostics: stated }, [{ code: 'mapped', line: 1 }], matches), ['diagnostic:mapped'])
  deepStrictEqual(diagnosticFields({ diagnostics: ['mapped'] }, [{ code: 'dropped' }, { code: 'mapped' }], matches), [])
  deepStrictEqual(diagnosticFields({ notReported: ['mapped'] }, [{ code: 'mapped' }], matches), ['notReported:mapped'])
  deepStrictEqual(diagnosticFields({ diagnostics: ['a', 'b'], diagnosticsOrdered: true }, [{ code: 'b' }, { code: 'a' }], matches), ['diagnosticsOrdered'])
  deepStrictEqual(diagnosticFields({}, [{ code: 'mapped' }], matches), [])
})
