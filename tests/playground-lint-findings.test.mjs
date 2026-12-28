import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fix } from '../docs/.vitepress/engine.js'
import { countFixable, fixEvery, fixOne, lintFindings } from '../docs/.vitepress/theme/editor/lint-findings.ts'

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
  assert.deepEqual(found.map(({ fixable }) => fixable), [true, false, false, false, true])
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
  assert.deepEqual(lintFindings(source, keepCase).map(({ fixable }) => fixable), [true])
  assert.ok(fixEvery(source, keepCase).text.includes('{#Alpha}'))
  const lower = { headingIds: 'lower' }
  assert.deepEqual(lintFindings(source, lower).map(({ fixable }) => fixable), [false])
  assert.equal(countFixable(source, lower, lintFindings(source, lower)), 1)
  assert.ok(fixEvery(source, lower).text.includes('{#alpha}'))
})

test('a heading without a safe ID offers no fix', () => {
  for (const heading of ['= {{ $ver }}', '= Alpha\n\n= Alpha {{ $ver }}', '> = {{ $ver }}']) {
    const source = `{$ver}: Beta\n\n${heading}\n`
    for (const headingIds of ['keep-case', 'lower']) {
      const found = lintFindings(source, { headingIds })
      assert.deepEqual(found.map(({ diagnostic, fixable }) => [diagnostic.code, fixable]), [['snippet-in-heading-id', false]], source)
      assert.equal(countFixable(source, { headingIds }, found), 0, source)
      assert.equal(fixEvery(source, { headingIds }).text, source)
    }
  }
})

test('Fix all counts a heading that only the mode of the option can fix', () => {
  const lower = { headingIds: 'lower' }
  const source = '{$ver}: Beta\n\n= Alpha {{ $ver }}\n\n= {{ $ver }}\n\n= Other\n\n[Go](#other) **b**\n'
  assert.equal(countFixable(source, lower, lintFindings(source, lower)), 2)
  assert.equal(fixEvery(source, lower).remaining, 1)
})

test('a heading whose ID is free only after another fix has no fix of its own', () => {
  const source = '{$ver}: Beta\n\n= Alpha {{ $ver }}\n\n= Alpha Beta {{ $ver }}\n'
  const found = lintFindings(source, keepCase)
  assert.deepEqual(found.map((finding) => [finding.fixable, fixOne(source, finding) !== null]), [[true, true], [false, false]])
  assert.equal(countFixable(source, keepCase, found), 2)
  assert.equal(fixEvery(source, keepCase).remaining, 0)
})

test('one fix and all fixes rewrite the source', () => {
  const source = 'A **b** and **c**.\n\n[x](#Nope)\n'
  assert.equal(fixOne(source, lintFindings(source, keepCase)[1]), 'A **b** and *c*.\n\n[x](#Nope)\n')
  assert.deepEqual(fixEvery(source, keepCase), { text: 'A *b* and *c*.\n\n[x](#Nope)\n', remaining: 1 })
  assert.equal(fixOne(source, lintFindings(source, keepCase)[2]), null)
})

test('a heading that holds nothing but its closing run offers no fix', () => {
  for (const heading of ['{.a}\n= ##\n', '> {.a}\n> = ##\n']) {
    const found = lintFindings(heading, keepCase)
    assert.deepEqual(found.map(({ diagnostic, fixable }) => [diagnostic.code, fixable]), [['heading-closing-hashes', false]], heading)
    assert.equal(countFixable(heading, keepCase, found), 0)
  }
  assert.deepEqual(lintFindings('= a ##\n\n= # ##\n', keepCase).map(({ fixable }) => fixable), [true, true])
})

test('many findings are judged like single ones', () => {
  const fences = ['```js showLineNumbers\nx\n```\n', '```qr wifi\nx\n```\n', '- ```js {1,3}\n  x\n  ```\n', '{.a}\n```js {2}\nx\n```\n']
  const headings = [0, 1, 2, 3, 4, 5].flatMap((n) => [`= Alpha${n} {{ $ver }}\n`, `= Alpha${n} Beta {{ $ver }}\n`, '= {{ $ver }}\n', `> = Gamma${n} {{ $ver }}\n`])
  const source = `{$ver}: Beta\n\n${[...headings, ...Array(6).fill(fences).flat()].join('\n')}`
  const numbered = '\n= Alpha0 {{ $ver }}-2\n\n= Alpha0 Beta-2 Beta\n'
  // Directly below the item text, a fence has a fix of its own, but fix() gives up on it.
  const tight = `- a\n  ${fences[0].replaceAll('\n', '\n  ').trimEnd()}\n\n`
  const distinct = Array.from({ length: 42 }, (_, n) => `= Test${n} {{ $ver }}\n`).join('\n')
  for (const document of [source, source + numbered, `${source}\n[x](#Missing)\n`, tight + source, `{$ver}: Beta\n\n${tight}${distinct}`, `{$ver}: Beta\n\n${distinct}\n${tight}`]) {
    const found = lintFindings(document, keepCase)
    assert.ok(found.length > 40)
    assert.deepEqual(found.map(({ fixable }) => fixable), found.map((finding) => fixOne(document, finding) !== null))
  }
})

test('many fences or headings do not cost a parse each', () => {
  const time = (run) => Math.min(...[1, 2].map(() => { const start = performance.now(); run(); return performance.now() - start }))
  for (const block of [() => '```js showLineNumbers\nx\n```\n', (n) => `= Alpha${n} {{ $ver }}\n`, () => '{.a}\n= ##\n']) {
    const source = `{$ver}: Beta\n\n${Array.from({ length: 500 }, (_, n) => block(n)).join('\n')}`
    const batch = time(() => fix(source, keepCase))
    const findings = time(() => lintFindings(source, keepCase))
    assert.ok(findings < batch * 12, `${findings} ms for the findings, ${batch} ms for fix()`)
  }
})
