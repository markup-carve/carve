import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createHighlighter } from 'shiki'
import { carveGrammar, carveLightTheme, carveDarkTheme, carvePalette } from '@markup-carve/carve-grammars/shiki'
import { HIGHLIGHT_LIMITS, editorTokens, editorTokenRanges } from '../docs/.vitepress/shiki-editor-source.js'

test('playground colors list markers after prose labels and keeps source offsets', async () => {
  const source = readFileSync(new URL('../docs/.vitepress/examples/demo.crv', import.meta.url), 'utf8')
  const highlighter = await createHighlighter({
    themes: [carveLightTheme, carveDarkTheme],
    langs: [carveGrammar],
  })
  try {
    const lines = editorTokens(highlighter, source)
    const ranges = editorTokenRanges(source, lines)
    for (const line of ['- apples', '  - clementines', '. clone the repo', '- [x] write the grammar']) {
      const start = source.indexOf(line)
      assert.notEqual(start, -1, `demo is missing: ${line}`)
      const marker = line.trimStart()[0]
      const at = start + line.indexOf(marker)
      const range = ranges.find(({ from, to }) => from === at && to === at + 1)
      assert.ok(range, `missing marker token: ${line}`)
      assert.equal(range.token.htmlStyle.color.toLowerCase(), carvePalette.light.list, line)
      assert.equal(range.token.htmlStyle['--shiki-dark'].toLowerCase(), carvePalette.dark.list, line)
    }
    assert.ok(ranges.every(({ from, to }) => from >= 0 && to <= source.length && from < to))

    const small = 'Tasks:\n\n- [x] done'
    const smallTokens = editorTokens(highlighter, small)
    const marker = editorTokenRanges(small, smallTokens).find(({ from, to }) => from === small.indexOf('-') && to === small.indexOf('-') + 1)
    assert.equal(marker?.token.htmlStyle.color.toLowerCase(), carvePalette.light.list)
  } finally {
    highlighter.dispose()
  }
})

test('playground colors do not depend on how fast the machine is', async (t) => {
  const highlighter = await createHighlighter({
    themes: [carveLightTheme, carveDarkTheme],
    langs: [carveGrammar],
  })
  try {
    // Every clock read is a second later, so any time limit cuts every line short.
    let now = 0
    t.mock.method(Date, 'now', () => (now += 1000))
    const source = '- apples\n- [x] done'
    const starts = editorTokenRanges(source, editorTokens(highlighter, source))
      .filter(({ from, to }) => to === from + 1 && source[from] === '-')
    assert.deepEqual(starts.map(({ token }) => token.htmlStyle.color.toLowerCase()), [carvePalette.light.list, carvePalette.light.list])
    const html = highlighter.codeToHtml('- apples', {
      lang: 'carve',
      themes: { light: 'github-light', dark: 'github-dark' },
      ...HIGHLIGHT_LIMITS,
    })
    assert.ok(html.toLowerCase().includes(`color:${carvePalette.light.list}`))
  } finally {
    highlighter.dispose()
  }
})
