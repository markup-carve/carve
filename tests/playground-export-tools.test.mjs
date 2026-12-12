import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { parse } from '../docs/.vitepress/engine.js'

test('the lazy Playground bundle exports Markdown, plain text, and ANSI writers', async () => {
  const previousDocument = globalThis.document
  globalThis.document = new JSDOM('').window.document
  try {
    const { toMarkdown, toPlainText, toAnsi } = await import('../docs/.vitepress/engine-tools.js')
    const tree = parse('= Heading\n\nHello.\n')
    assert.equal(toMarkdown(tree).output, '# Heading\n\nHello.\n')
    assert.equal(toPlainText(tree).output, 'Heading\n\nHello.\n')
    assert.match(toAnsi(tree).output, /Hello\.\n$/)
  } finally {
    globalThis.document = previousDocument
  }
})
