import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { render } from '../docs/.vitepress/engine.js'
import { JS_EXTENSIONS, WASM_EXTENSIONS } from '../docs/.vitepress/playground-render-options.js'
import { SNIPPETS } from '../docs/.vitepress/examples/snippets.js'
import * as wasm from '../docs/.vitepress/carve-wasm/carve_wasm.js'

const options = {
  profile: 'full', headingIds: 'keep-case', headingShift: 0,
  sections: true, smartTypography: true, rawHtml: false,
}
const documents = [
  { id: 'demo', source: readFileSync(new URL('../docs/.vitepress/examples/demo.crv', import.meta.url), 'utf8') },
  { id: 'quick', source: readFileSync(new URL('../docs/.vitepress/examples/quick.crv', import.meta.url), 'utf8') },
  ...SNIPPETS,
]

test('the vendored Rust engine matches JavaScript on the Playground documents', () => {
  const binary = readFileSync(new URL('../docs/.vitepress/carve-wasm/carve_wasm_bg.wasm', import.meta.url))
  wasm.initSync({ module: binary })
  for (const { id, source } of documents) {
    assert.equal(wasm.toHtmlWithOptions(source, { ...options, ...WASM_EXTENSIONS }), render(source, { ...options, ...JS_EXTENSIONS }), id)
  }
})

test('Rust honors raw HTML off for received links', () => {
  const source = '```=html\n<b>probe</b>\n```\n'
  assert.doesNotMatch(wasm.toHtmlWithOptions(source, { rawHtml: false }), /<b>probe<\/b>/)
})
