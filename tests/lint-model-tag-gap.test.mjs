import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const model = JSON.parse(readFileSync(new URL('../spec/0.2/data/lint-model.json', import.meta.url), 'utf8'))
const rule = model.rules.find(row => row.id === 'bare-html-tag')
const pattern = new RegExp(rule.when.all.at(-1).matches[1], 'u')

test('only space and tab introduce attributes on the same line (#8448)', () => {
  for (const name of ['a', '/a', 'x-y:tag_2']) {
    for (const gap of ['\uFEFF', '\f', '\u0085', '\u00A0', '\r']) {
      const text = `<${name}${gap}>`
      assert.equal(pattern.test(text), false)
      assert.equal(pattern.exec(`${text} <b>`)?.groups.tag, '<b>')
    }
    for (const suffix of ['>', '/>', ' >', '\tclass=x>', ' class=\uFEFF>']) {
      const text = `<${name}${suffix}`
      assert.equal(pattern.exec(text)?.groups.tag, text)
    }
  }
})
