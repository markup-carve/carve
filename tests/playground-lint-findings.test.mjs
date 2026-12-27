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

test('line options of a code fence have a fix, other text after the language has none', () => {
  const source = ['js showLineNumbers', 'qr wifi', 'c# showLineNumbers', 'sh npm run lint --fix', 'js showLineNumbers'].map(opener => '```' + opener + '\nx\n```\n').join('\n')
  const found = lintFindings(source, keepCase).filter(({ diagnostic }) => diagnostic.code === 'fence-title-syntax')
  assert.deepEqual(found.map(({ fixableAlone }) => fixableAlone), [true, false, false, false, true])
  assert.deepEqual(found.map((finding) => fixOne(source, finding) !== null), [true, false, false, false, true])
})

test('a fence in a container or below attributes is judged like the engine does', () => {
  for (const source of ['> ```js showLineNumbers\n> x\n> ```\n', '- ```js {1,3}\n  x\n  ```\n', '- [ ] ```js showLineNumbers\n  x\n  ```\n', '- a\n\n  ```js showLineNumbers\n  x\n  ```\n', '1. > ```js {2}\n   > x\n   > ```\n', '::: note\n```js showLineNumbers\nx\n```\n:::\n', '```c# showLineNumbers\nx\n```\n', ':: term\n: ```js showLineNumbers\n  x\n  ```\n', '\t- [ ] ```js showLineNumbers\n\t  x\n\t  ```\n', '{.a}\n```js showLineNumbers\nx\n```\n', '{.line-numbers}\n```js showLineNumbers\nx\n```\n', '```js showLineNumbers\nx']) {
    const found = lintFindings(source, keepCase).filter(({ diagnostic }) => diagnostic.code === 'fence-title-syntax')
    assert.equal(found.length, 1, source)
    assert.equal(found[0].fixable, fixOne(source, found[0]) !== null, source)
  }
})

test('a heading ID is fixed in the mode of the option', () => {
  const source = '{$ver}: Beta\n\n= Alpha {{ $ver }}\n'
  assert.deepEqual(lintFindings(source, keepCase).map(({ fixableAlone }) => fixableAlone), [true])
  assert.ok(fixEvery(source, keepCase).text.includes('{#Alpha}'))
  const lower = { headingIds: 'lower' }
  assert.deepEqual(lintFindings(source, lower).map(({ fixable, fixableAlone }) => [fixable, fixableAlone]), [[true, false]])
  assert.ok(fixEvery(source, lower).text.includes('{#alpha}'))
})

test('a heading without a safe ID offers no fix', () => {
  for (const heading of ['= {{ $ver }}', '= Alpha\n\n= Alpha {{ $ver }}', '> = {{ $ver }}']) {
    const source = `{$ver}: Beta\n\n${heading}\n`
    for (const headingIds of ['keep-case', 'lower']) {
      const found = lintFindings(source, { headingIds })
      assert.deepEqual(found.map(({ diagnostic, fixable, fixableAlone }) => [diagnostic.code, fixable, fixableAlone]), [['snippet-in-heading-id', false, false]], source)
      assert.equal(fixEvery(source, { headingIds }).text, source)
    }
  }
})

test('one fix and all fixes rewrite the source', () => {
  const source = 'A **b** and **c**.\n\n[x](#Nope)\n'
  assert.equal(fixOne(source, lintFindings(source, keepCase)[1]), 'A **b** and *c*.\n\n[x](#Nope)\n')
  assert.deepEqual(fixEvery(source, keepCase), { text: 'A *b* and *c*.\n\n[x](#Nope)\n', remaining: 1 })
  assert.equal(fixOne(source, lintFindings(source, keepCase)[2]), null)
})
