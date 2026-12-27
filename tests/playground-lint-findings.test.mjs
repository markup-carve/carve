import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fixEvery, fixOne, lintFindings } from '../docs/.vitepress/theme/editor/lint-findings.ts'

const keepCase = { headingIds: 'keep-case' }

test('each finding has its place and says whether its rule has a fix', () => {
  const source = '[x](#Nope)\n\nÄ **word**.\n'
  assert.deepEqual(lintFindings(source, keepCase).map(({ diagnostic, line, column, from, to, fixable }) => [diagnostic.code, line, column, source.slice(from, to), fixable]), [
    ['broken-fragment-link', 1, 1, '[x](#Nope)', false],
    ['markdown-strong-double-star', 3, 3, '**word**', true],
  ])
})

test('the heading ID option of the preview decides which fragments exist', () => {
  const source = '= Alpha\n\n[Go](#alpha)\n'
  assert.deepEqual(lintFindings(source, keepCase).map(({ diagnostic }) => diagnostic.code), ['broken-fragment-link'])
  assert.deepEqual(lintFindings(source, { headingIds: 'lower' }), [])
  assert.equal(fixEvery(source, { headingIds: 'lower' }).remaining, 0)
})

test('one fix and all fixes rewrite the source', () => {
  const source = 'A **b** and **c**.\n\n[x](#Nope)\n'
  assert.equal(fixOne(source, lintFindings(source, keepCase)[1]), 'A **b** and *c*.\n\n[x](#Nope)\n')
  assert.deepEqual(fixEvery(source, keepCase), { text: 'A *b* and *c*.\n\n[x](#Nope)\n', remaining: 1 })
  assert.equal(fixOne(source, lintFindings(source, keepCase)[2]), null)
})
