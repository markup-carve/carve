import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (name) => JSON.parse(readFileSync(new URL(`../spec/0.2/data/${name}`, import.meta.url), 'utf8'))
const row = read('line-shapes.json').refs.find(({ name }) => name === 'include_section')
const rules = new Map(read('lint-model.json').rules.map((rule) => [rule.id, rule]))

// The name as the row states it, one character after another.
const inRow = (char) => char.codePointAt(0) >= 0x80 ? row.non_ascii === 'any' : row.chars.some((entry) => entry.length === 3 ? entry[0] <= char && char <= entry[2] : entry === char)
const isName = (name) => [...name].length >= row.min && !row.not_first.includes(name[0]) && [...name].every(inRow)

test('a section name takes every character at or above U+0080 (C2-B-203)', () => {
  for (const name of ['intro', '2024-plan', '_x', 'Übersicht', '日本語、テスト', '🚀-Start', 'a\u0080', '\u{10FFFF}']) assert.equal(isName(name), true, name)
  for (const name of ['', '-a', '-ü', 'ü.b', 'ü b', 'ü@b', 'a\u007f']) assert.equal(isName(name), false, name)
})

test('the lint patterns of the section-only shape read the same name (C2-N-089)', () => {
  const reserved = new RegExp(rules.get('reserved-syntax').each.matches[1], 'u')
  const exempt = new RegExp(rules.get('empty-include-path').report[0].when.not.matches[1], 'u')
  for (const name of ['intro', 'Übersicht', '日本語、テスト', '🚀-Start', '-ü', 'ü.b']) {
    assert.equal(reserved.test(`{{ #${name} }}`), isName(name), name)
    assert.equal(exempt.test(`{{ #${name} }}`), isName(name), name)
  }
})
