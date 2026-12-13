import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { parse } from '../docs/.vitepress/engine.js'

test('the released lazy tools load and process Playground input', async () => {
  const previousDocument = globalThis.document
  globalThis.document = new JSDOM('').window.document
  try {
    const [{ upgrade }, { importDocument }, { toMarkdown, toPlainText, toAnsi }] = await Promise.all([
      import('@markup-carve/carve/upgrade'),
      import('@markup-carve/carve/import'),
      import('@markup-carve/carve/export'),
    ])
    const tree = parse('= Heading\n\nHello.\n')
    assert.equal(toMarkdown(tree).output, '# Heading\n\nHello.\n')
    assert.equal(toPlainText(tree).output, 'Heading\n\nHello.\n')
    assert.match(toAnsi(tree).output, /Hello\.\n$/)
    assert.match(importDocument('# Heading\n', { from: 'gfm' }).source, /Heading/)
    assert.equal(typeof upgrade('= Heading\n').output, 'string')
  } finally {
    globalThis.document = previousDocument
  }
})
