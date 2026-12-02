import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  carveToCarve, carveToHtml, carveToAstJson, lintCarve, carveToMarkdownWithReport,
  carveToPlainTextWithReport, carveToAnsiWithReport,
  migrateBbcode, migrateDjot, migrateHtml, migrateMarkdown,
} from '@markup-carve/carve'
import { SNIPPETS } from '../docs/.vitepress/examples/snippets.js'
import { carveExtensions } from '../docs/.vitepress/carve-extensions.js'
import { encodeShare, decodeShare } from '../docs/.vitepress/share-link.js'

test('every Carve 0.1 example renders and has no lint errors', () => {
  for (const snippet of SNIPPETS) {
    assert.match(carveToHtml(snippet.source, { extensions: carveExtensions(), allowRawHtml: false }), /<\w+/, snippet.id)
    assert.deepEqual(lintCarve(snippet.source).filter(finding => finding.severity === 'error'), [], snippet.id)
  }
})

test('the output tabs use the pinned 0.1 API', () => {
  const source = '# Title\n\nA paragraph.\n'
  assert.match(carveToHtml(source), /Title/)
  assert.ok(carveToAstJson(source))
  assert.deepEqual(lintCarve(source).filter(finding => finding.severity === 'error'), [])
  for (const render of [carveToMarkdownWithReport, carveToPlainTextWithReport, carveToAnsiWithReport]) {
    const result = render(source)
    assert.equal(typeof result.value, 'string')
    assert.equal(typeof result.totalLosses, 'number')
  }
})

test('new share fields round-trip and old 0.1 links still decode', async () => {
  const state = { source: '# Title\n', engine: 'rust', output: 'ansi', options: { headingIds: 'ascii', sections: false, rawHtml: true } }
  assert.deepEqual(await decodeShare(`#${await encodeShare(state)}`), state)
  const old = await encodeShare({ source: 'old', engine: 'rust' })
  assert.deepEqual(await decodeShare(`#${old}`), { source: 'old', engine: 'rust' })
})

test('every example is already in canonical form', () => {
  for (const snippet of SNIPPETS) assert.equal(carveToCarve(snippet.source, { alignTables: true }), snippet.source, snippet.id)
})

test('every import format returns Carve and diagnostics', () => {
  const inputs = {
    markdown: [migrateMarkdown, '# Hi\n\n| a | b |\n|---|---|\n| 1 | 2 |\n'],
    djot: [migrateDjot, '_hi_ *b*\n'],
    bbcode: [migrateBbcode, '[b]x[/b]\n'],
    html: [migrateHtml, '<p>Hi <b>x</b></p>'],
  }
  for (const [id, [importer, input]] of Object.entries(inputs)) {
    const result = importer(input)
    assert.equal(typeof result.value, 'string', id)
    assert.ok(Array.isArray(result.report.diagnostics), id)
  }
})
