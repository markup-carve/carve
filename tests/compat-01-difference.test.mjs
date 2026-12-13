import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { applyProposals } from '../scripts/compat-01-explain.mjs'
import { ANCHORS, assertionKind, explainDifference, htmlShape } from '../scripts/compat-01-runtime/difference.mjs'

// A stand-in for the 0.2 engine: renders by table lookup, so each test states
// exactly the readings its rule depends on.
function engine({ html = {}, djot = {}, diagnostics = [] } = {}) {
  return {
    render: (source) => {
      if (!(source in html)) throw new Error(`no rendering for ${JSON.stringify(source)}`)
      return html[source]
    },
    format: (source) => source,
    importDocument: () => ({ diagnostics }),
    djotHtml: (source) => djot[source],
  }
}

const result = (operation, input, before, after, chain = null) => ({
  state: 'different',
  row: { file: 'test/x.test.ts', test: 'x', input: 'h', status: 'open', ref: 'unpinned' },
  checks: [{ call: { operation, input, inputKind: 'string', options: null }, expected: before,
    ...(chain ? { chain } : {}) }],
  after: [after],
  expectation: { matcher: 'toBe', expected: before, expectedFrom: null },
})

test('a writer output that differs only in its final line ending cites C2-W-022', () => {
  const html = { a: '<p>a</p>', 'a\n': '<p>a</p>' }
  assert.equal(explainDifference(result('carveToCarve', 'a', 'a', 'a\n'), engine({ html })), ANCHORS.finalLineEnding)
})

test('a Djot import that does not read as djot.js gets no anchor, even for a final line ending', () => {
  const html = { 'x\n': '<p>x</p>' }
  const misread = engine({ html, djot: { src: '<p><em>x</em></p>' } })
  assert.equal(explainDifference(result('migrateDjot', 'src', 'x', 'x\n'), misread), null)
})

test('a Djot comparison keeps link destinations', () => {
  assert.notEqual(htmlShape('<p><a href="/u">x</a></p>'), htmlShape('<p><a href="/v">x</a></p>'))
  assert.equal(htmlShape('<p><a href="/u_r`d">x</a></p>'), htmlShape('<p><a href="/u_r%60d">x</a></p>'))
  assert.notEqual(htmlShape('<p>x<a role="doc-noteref" href="#fn1">1</a></p>'), htmlShape('<p>x</p>'))
  assert.notEqual(htmlShape('<ol start="2"><li>a</li></ol>'), htmlShape('<ol><li>a</li></ol>'))
})

test('a blank line that moved inside a tight item cites C2-W-030', () => {
  const before = '- outer\n  - head\n    ```\n    a\n    ```\n'
  const after = '- outer\n  - head\n\n    ```\n    a\n    ```\n'
  const html = { [before]: '<ul>x</ul>', [after]: '<ul>x</ul>' }
  assert.equal(explainDifference(result('carveToCarve', before, before, after), engine({ html })),
    ANCHORS.tightListBlankLine)
})

test('a writer output that renders otherwise than its input gets no anchor', () => {
  const html = { a: '<p>a</p>', 'a\n\nb': '<p>a</p><p>b</p>' }
  assert.equal(explainDifference(result('carveToCarve', 'a', 'a', 'a\n\nb'), engine({ html })), null)
})

test('an escape-only change with the same 0.2 reading cites C2-W-088', () => {
  const html = { 'x': '<p>[a][a]</p>', '\\[a][a]': '<p>[a][a]</p>', '\\[a]\\[a]': '<p>[a][a]</p>' }
  assert.equal(explainDifference(result('carveToCarve', 'x', '\\[a][a]', '\\[a]\\[a]'), engine({ html })),
    ANCHORS.escapes)
})

test('a Djot import cites the Djot import entry only when it reads as the djot.js HTML', () => {
  const html = { '[x](/u)\n': '<p><a href="/u">x</a></p>' }
  const read = engine({ html, djot: { src: '<p><a href="/u">x</a></p>\n' } })
  assert.equal(explainDifference(result('migrateDjot', 'src', '[x][r]', '[x](/u)\n'), read), ANCHORS.djotImport)
  const misread = engine({ html, djot: { src: '<p>x</p>\n' } })
  assert.equal(explainDifference(result('migrateDjot', 'src', '[x][r]', '[x](/u)\n'), misread), null)
})

test('a Djot import the writer could not spell gets no anchor', () => {
  const html = { 'x\n': '<p>x</p>' }
  const refused = engine({ html, djot: { src: '<p>x</p>' }, diagnostics: [{ code: 'structure-unspellable' }] })
  assert.equal(explainDifference(result('migrateDjot', 'src', 'y', 'x\n'), refused), null)
})

test('a dropped trailing block attribute cites its UPGRADING entry', () => {
  const html = { 'next\n': '<p>next</p>' }
  const source = '::: box\n{.a}\n:::\n\nnext'
  const dropped = engine({ html, djot: { [source]: '<p class="a">next</p>' },
    diagnostics: [{ code: 'import-attribute-dropped', foreignType: 'block_attributes', sourceLine: 2 }] })
  assert.equal(explainDifference(result('migrateDjot', source, '{.a}\nnext', 'next\n'), dropped),
    ANCHORS.djotTrailingAttribute)
})

test('a block line that 0.2 reads as lazy paragraph text cites C2-B-024', () => {
  const source = '- > intro\n    # tail\n'
  const before = '<ul><li><blockquote><p>intro</p></blockquote><h1>tail</h1></li></ul>'
  const after = '<ul><li><blockquote><p>intro\n# tail</p></blockquote></li></ul>'
  assert.equal(explainDifference(result('carveToHtml', source, before, after), engine()), ANCHORS.lazyLine)
})

test('a table row that ends up as paragraph text gets no anchor: it interrupts', () => {
  const source = '> para\n| a |\n'
  const before = '<blockquote><p>para</p></blockquote><table><tr><td>a</td></tr></table>'
  const after = '<blockquote><p>para\n| a |</p></blockquote>'
  assert.equal(explainDifference(result('carveToHtml', source, before, after), engine()), null)
})

test('the same blocks under another owner cite C2-B-025', () => {
  const source = '- > intro\n ```\n tail\n ```\n'
  const before = '<ul><li><blockquote><p>intro</p></blockquote></li></ul><pre><code>tail</code></pre>'
  const after = '<ul><li><blockquote><p>intro</p></blockquote><pre><code>tail</code></pre></li></ul>'
  assert.equal(explainDifference(result('carveToHtml', source, before, after), engine()), ANCHORS.ownership)
})

test('an attribute order change is not an ownership change', () => {
  const before = '<p><span k="x" class="y">a</span></p>'
  const after = '<p><span class="y" k="x">a</span></p>'
  assert.equal(explainDifference(result('carveToHtml', 'src', before, after), engine()), null)
})

test('a hyphen run that 0.2 reads as text cites C2-B-160', () => {
  const source = ':: t\n: para\n ---\n'
  const before = '<dl><dt>t</dt><dd>para</dd></dl><hr>'
  const after = '<dl><dt>t</dt><dd>para\n—</dd></dl>'
  assert.equal(explainDifference(result('carveToHtml', source, before, after), engine()), ANCHORS.hyphenRun)
})

test('a chained render cites nothing when formatting changed the reading', () => {
  const source = 'a\n'
  const html = { 'a\n': '<p>a</p>', 'b\n': '<p>b</p>' }
  const changed = { ...engine({ html }), format: () => 'b\n' }
  const chain = [{ operation: 'carveToCarve', input: source, inputKind: 'string' },
    { operation: 'carveToHtml', input: 'x', inputKind: 'string' }]
  assert.equal(explainDifference(result('carveToHtml', source, '<p><p>a</p></p>', '<p>a</p>', chain), changed), null)
})

test('djot.js and Carve HTML compare by blocks, text and classes', () => {
  assert.equal(htmlShape('<p class="b a">x</p>\n<section role="doc-endnotes"><hr></section>'), '<p.a.b>x</p><hr>')
  assert.equal(htmlShape('<p>“a”&nbsp;b</p>'), htmlShape('<p>"a" b</p>'))
})

test('applies only open rows with a unique identity and lowers the baseline', () => {
  const row = (test, status = 'open') => ({ file: 'f', test, input: 'h', status, ref: 'unpinned' })
  const data = { repo: 'carve-js', tag: '0.1.17', baseline: { open: 4 },
    rows: [row('a'), row('b'), row('b'), row('c', 'ported'), row('d')] }
  const proposals = ['a', 'b', 'c', 'd'].map((name) => ({ row: row(name), ref: name === 'd' ? null : 'carve:x.md#C2-W-022' }))
  const { data: patched, applied } = applyProposals(data, proposals)
  assert.equal(applied, 1)
  assert.deepEqual(patched.rows.map((r) => r.status), ['removed', 'open', 'open', 'ported', 'open'])
  assert.equal(patched.baseline.open, 3)
})

test('a blank line between sibling blocks of a quote is not a list blank line', () => {
  const before = '> - ![*a*\n> ***\n> b](/u)'
  const after = '> - ![*a*\n>\n> ***\n>\n> b](/u)\n'
  const html = { [before]: '<x>', [after]: '<x>' }
  const read = engine({ html: { ...html, src: '<x>' }, djot: { src: '<x>' } })
  assert.equal(explainDifference(result('migrateDjot', 'src', before, after), read), ANCHORS.siblingBlankLine)
})

test('a tilde run that 0.2 reads as text cites U-116, not the lazy line it pulls in', () => {
  const source = '- head\n\n      ~~~\n      a\n  - second\n'
  const before = '<ul><li><p>head</p><pre><code>a\n- second\n</code></pre></li></ul>'
  const after = '<ul><li>head<p>~~~\na</p><ul><li>second</li></ul></li></ul>'
  assert.equal(explainDifference(result('carveToHtml', source, before, after), engine()), ANCHORS.tildeRun)
})

test('a block attribute dropped between blank lines cites the blank-line entry', () => {
  const html = { 'p\n\nword\n': '<p>p</p><p>word</p>' }
  const dropped = engine({ html, djot: { src: '<p>p</p><p class="x">word</p>' },
    diagnostics: [{ code: 'import-attribute-dropped', foreignType: 'block_attributes', sourceLine: 3 }] })
  const row = result('migrateDjot', 'src', 'p\n\n{.x}\n\nword', 'p\n\nword\n')
  row.checks[0].call.input = 'p\n\n{.x}\n\nword'
  assert.equal(explainDifference(row, { ...dropped, djotHtml: () => '<p>p</p><p class="x">word</p>' }),
    ANCHORS.djotDetachedAttribute)
})

test('only an equality with a literal is explained by its output', () => {
  const literal = result('carveToCarve', 'a', 'a', 'a\n')
  assert.equal(assertionKind(literal), 'literal')
  const idempotent = { ...literal, expectation: { matcher: 'toBe', expected: 'a', expectedFrom: { index: 1, operation: 'carveToCarve' } } }
  assert.equal(explainDifference(idempotent, engine()), null)
  const fragment = { ...literal, expectation: { matcher: 'toContain', expected: 'a', expectedFrom: null } }
  assert.equal(explainDifference(fragment, engine()), null)
  assert.equal(explainDifference({ ...literal, expectation: null }, engine()), null)
})

test('an equality of the two 0.1 Djot entry points cites their 0.2 replacement', () => {
  const row = { ...result('migrateDjot', 'src', 'x', 'y\n'),
    expectation: { matcher: 'toBe', expected: 'x', expectedFrom: { index: 2, operation: 'djotToCarve', input: 'src',
      options: null } } }
  assert.equal(explainDifference(row, engine()), ANCHORS.djotEntryPoints)
  const other = { ...row, expectation: { ...row.expectation, expectedFrom: { ...row.expectation.expectedFrom, input: 'b' } } }
  assert.equal(explainDifference(other, engine()), null)
})

test('a sibling reorder is not an ownership change', () => {
  assert.equal(explainDifference(result('carveToHtml', 'src', '<hr><p>x</p>', '<p>x</p><hr>'), engine()), null)
})

test('a Djot import that reports a dropped attribute never reads as the same', () => {
  const html = { 'para\n': '<p>para</p>' }
  const lost = engine({ html, djot: { src: '<p id="foo">para</p>' },
    diagnostics: [{ code: 'import-attribute-dropped', foreignType: 'id' }] })
  assert.equal(explainDifference(result('migrateDjot', 'src', '{#foo}\n\npara', 'para\n'), lost), null)
})

test('an image paragraph and a link title keep their attributes in the Djot comparison', () => {
  assert.equal(htmlShape('<p><img src="u" alt="x"></p>'), htmlShape('<img alt="x" src="u">'))
  assert.notEqual(htmlShape('<p><a href="/u" title="a">x</a></p>'), htmlShape('<p><a href="/u" title="b">x</a></p>'))
})
