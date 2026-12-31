// Every example the playground offers is canonical 0.2 source and lints clean.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { format, lint, render } from '../docs/.vitepress/engine.js'
import { JS_EXTENSIONS } from '../docs/.vitepress/playground-render-options.js'
import { SNIPPETS } from '../docs/.vitepress/examples/snippets.js'

test('the picker offers six to twelve examples with unique ids', () => {
  assert.ok(SNIPPETS.length >= 6 && SNIPPETS.length <= 12)
  assert.equal(new Set(SNIPPETS.map((s) => s.id)).size, SNIPPETS.length)
})

for (const snippet of SNIPPETS) {
  test(`${snippet.id}: format leaves it unchanged and lint finds nothing`, () => {
    assert.equal(format(snippet.source), snippet.source)
    assert.deepEqual(lint(snippet.source), [])
  })
}

test('the snippets example expands its uses in the playground engine', () => {
  const snippet = SNIPPETS.find((s) => s.id === 'snippets')
  const html = render(snippet.source)
  assert.match(html, /<section id="release">\s*<h1>New in Carve 0\.2<\/h1>/)
  assert.match(html, /Upgrade to 0\.2<\/li>/)
  assert.match(html, /<span class="badge"><a href="https:\/\/github\.com\/markup-carve\/carve">release notes<\/a><\/span>/)
})

test('the chart example draws its table and keeps it', () => {
  const html = render(SNIPPETS.find((s) => s.id === 'chart').source, JS_EXTENSIONS)
  assert.match(html, /<figure id="sales" class="chart-figure">/)
  assert.match(html, /<div class="chart"[^>]*><script type="application\/json">\{"type":"bar"/)
  assert.match(html, /<table chart="bar">/)
})
