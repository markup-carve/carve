import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const model = JSON.parse(readFileSync(new URL('../spec/0.2/data/lint-model.json', import.meta.url), 'utf8'))
const [frontmatter, stamp] = model.rules.filter(row => row.id === 'carve-version-unsupported')
const trigger = row => new RegExp(row.when.all.at(-1).matches[1])
const declaration = trigger(frontmatter)
const fallback = trigger(stamp)
const declared = new RegExp(stamp.when.all[2].not.ge[0].lookup.key.all.at(-1).matches[1])

test('version tokens retain content outside the Carve separators (#8447)', () => {
  for (const char of ['\uFEFF', '\f', '\u0085', '\u00A0', '\r']) {
    for (const token of [char, `0.${char}2`, `9${char}`]) {
      const block = `---\r\ncarve-version:\t${token}\r\n---`
      const match = declaration.exec(block)
      assert.equal(match?.groups.v ?? match?.groups.cr, token)
      assert.ok(declared.test(block))
      assert.equal(fallback.exec(`%% carve-version: ${token}; generated-by: test`)?.groups.v, token)
    }
  }
})

test('line endings and horizontal padding stay outside a declaration', () => {
  for (const end of ['\n', '\r\n']) {
    const block = value => ['---', `carve:${value}`, '---'].join(end)
    for (const value of ['', ' \t', 'a b', 'a\tb']) {
      assert.ok(!declaration.test(block(value)))
      assert.ok(!declared.test(block(value)))
    }
    assert.ok(!declaration.test(block('0.2')))
    assert.ok(declared.test(block('0.2')))
    assert.equal(declaration.exec(block(' 9.9'))?.groups.v, '9.9')
    assert.equal(declaration.exec(block('next\t'))?.groups.v, 'next')
  }
})
