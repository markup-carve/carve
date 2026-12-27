import assert from 'node:assert/strict'
import { test } from 'node:test'
import { JSDOM } from 'jsdom'
import { render } from '../docs/.vitepress/engine.js'
import { isCarveMath } from '../docs/.vitepress/render-math.js'

const mathOf = (source) => [...new JSDOM(render(source)).window.document.querySelectorAll('.math')].map(isCarveMath)

test('inline and display math of the engine is typeset', () => {
  assert.deepEqual(mathOf('$`x^2` and $$`y`\n'), [true, true])
  assert.deepEqual(mathOf('$`x`{role=img} $$`y`{.big}\n'), [true, true])
  assert.deepEqual(mathOf('$`a\\)`\n'), [true])
})

test('content of an author with a math class stays as it is', () => {
  assert.deepEqual(mathOf('{.math}\nRead [the guide](/guide) now.\n'), [false])
  assert.deepEqual(mathOf('`\\(x\\)`{.math .inline}\n'), [false])
  assert.deepEqual(mathOf('[plain words]{.math .inline}\n'), [false])
  assert.deepEqual(mathOf('{.math role=math}\nplain words\n'), [false])
})
