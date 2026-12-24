// carve#6297: the patterns of the link-gap-before-destination row must stay linear in a backtracking engine.
// The check counts matcher steps, never time, so machine load cannot change the verdict.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CountingRegExp, superlinear } from './lib/regex-steps.mjs'

const model = JSON.parse(readFileSync(new URL('../spec/0.2/data/lint-model.json', import.meta.url), 'utf8'))
const row = model.rules.find((rule) => rule.id === 'link-gap-before-destination')

const testPatterns = []
const walk = (node) => {
  if (Array.isArray(node)) node.forEach(walk)
  else if (node && typeof node === 'object') {
    if (Array.isArray(node.matches) && typeof node.matches[1] === 'string') testPatterns.push(new CountingRegExp(node.matches[1]))
    Object.values(node).forEach(walk)
  }
}
walk(row.report)
const each = new CountingRegExp(row.each.matches[1], 'gd')

// The row as a RegExp interpreter runs it: every match of `each`, every report test on the text it matched.
function runRow(text, counter) {
  let from = 0
  for (let match = each.exec(text, counter); match; match = each.exec(text, counter, from)) {
    const [matched] = match.values
    for (const pattern of testPatterns) pattern.exec(matched, counter)
    from = match.index + Math.max(matched.length, 1)
  }
}

const shapes = {
  'a run of [': (n) => '['.repeat(n),
  '[[[[a] ( repeated': (n) => '[[[[a] ( '.repeat(Math.ceil(n / 9)),
  '[a] ( repeated': (n) => '[a] ('.repeat(Math.ceil(n / 5)),
  '^[ repeated': (n) => '^['.repeat(Math.ceil(n / 2)),
  'a label of (': (n) => `[${'('.repeat(n)})] (x)`,
  'links with a gap': (n) => '[a] (x) '.repeat(Math.ceil(n / 8)),
}

test('link-gap-before-destination grows linearly on the fuzz shapes', () => {
  const sized = Object.entries(shapes).map(([name, make]) => [name, [make, 256, 2048]])
  assert.deepEqual(superlinear(Object.fromEntries(sized), runRow), [])
})
