// carve#6305: the patterns of bare-html-tag, empty-reference-definition and the pair rows must stay linear in a
// backtracking engine. The checks count matcher steps, never time, so machine load cannot change the verdict.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CountingRegExp, superlinear } from './lib/regex-steps.mjs'

const model = JSON.parse(readFileSync(new URL('../spec/0.2/data/lint-model.json', import.meta.url), 'utf8'))
const rule = (id) => model.rules.find((row) => row.id === id)
const flags = (source) => (/\\[pu]\{/.test(source) ? 'du' : 'd')

// The patterns of `matches` tests anywhere in a node, with the subject they test.
function tests(node, found = []) {
  if (Array.isArray(node)) node.forEach((item) => tests(item, found))
  else if (node && typeof node === 'object') {
    if (Array.isArray(node.matches) && typeof node.matches[1] === 'string') found.push({ subject: node.matches[0], pattern: new RegExp(node.matches[1], flags(node.matches[1])), counting: new CountingRegExp(node.matches[1], flags(node.matches[1])) })
    Object.values(node).forEach((value) => tests(value, found))
  }
  return found
}

const repeat = (unit, n) => unit.repeat(Math.ceil(n / unit.length))

test('unmatched quoted attribute range does not backtrack on escaped text', () => {
  const [range] = tests(rule('inline-attribute-as-text').range)
  assert.ok(range)
  assert.equal(range.pattern.test(`{key="a}${'\\a'.repeat(25)}"`), false)
  assert.deepEqual(superlinear({
    'escaped text after a brace': [(n) => `{key="a}${repeat('\\a', n)}"`, 64, 512],
  }, (text, counter) => range.counting.exec(text, counter)), [])
})

test('bare-html-tag grows linearly', () => {
  const patterns = tests(rule('bare-html-tag').when).map((entry) => entry.counting)
  const run = (text, counter) => patterns.forEach((pattern) => pattern.exec(text, counter))
  // Comments without a tag were exponential before carve#6305, so that shape stays small enough to fail fast.
  assert.deepEqual(superlinear({
    'a run of <': [(n) => repeat('<', n), 512, 4096],
    'a run of < before a letter': [(n) => `${repeat('<', n)}a`, 512, 4096],
    'comments and no tag': [(n) => repeat('<!---->', n), 84, 189],
    'an open comment of dashes': [(n) => `<!--${repeat('-', n)}`, 512, 4096],
    '<!': [(n) => repeat('<!', n), 512, 4096],
    '<a and spaces': [(n) => `<a${repeat(' ', n)}`, 512, 4096],
    '<a/ repeated': [(n) => repeat('<a/', n), 512, 4096],
    'comments and no tag, long': [(n) => repeat('<!---->', n), 1024, 8192],
  }, run), [])
})

test('the separator row rules grow linearly', () => {
  for (const id of ['deprecated-separator-row', 'markdown-table-separator-row']) {
    const { let: bound, when } = rule(id)
    const patterns = [...tests(bound), ...tests(when)].map((entry) => entry.counting)
    assert.ok(patterns.length >= 3, id)
    const run = (text, counter) => patterns.forEach((pattern) => pattern.exec(text, counter))
    // A row of hyphens with one other cell was exponential before carve#8881, so that shape stays small enough to fail fast.
    assert.deepEqual(superlinear({
      'hyphen cells and one other cell': [(n) => `|${repeat('--|', n)}x|`, 48, 96],
      'one cell of hyphens and no pipe': [(n) => `|${repeat('-', n)}`, 512, 4096],
      'spaces and no pipe': [(n) => `|-${repeat(' ', n)}x`, 512, 4096],
      'spaces behind the row': [(n) => `|-|${repeat(' ', n)}x`, 512, 4096],
      'classes and no closer': [(n) => `|-|{${repeat('.a ', n)}`, 512, 4096],
      'glued blocks': [(n) => `|-|${repeat('{.a}', n)}x`, 512, 4096],
      'an open quoted value': [(n) => `|-|{a="${repeat('\\a', n)}`, 512, 4096],
      'one long key': [(n) => `|-|{${repeat('a', n)}`, 512, 4096],
      'one long unquoted value': [(n) => `|-|{a=${repeat('a', n)}`, 512, 4096],
      'hyphens in a tag': [(n) => `|-|{:${repeat('a-', n)}`, 512, 4096],
      'an empty continuation row': [(n) => `+${repeat(' |', n)}x`, 512, 4096],
      'spaces of a continuation row': [(n) => `+${repeat(' ', n)}x`, 512, 4096],
    }, run), [], id)
  }
})

test('empty-reference-definition grows linearly', () => {
  const patterns = tests(rule('empty-reference-definition').when).map((entry) => entry.counting)
  const run = (text, counter) => patterns.forEach((pattern) => pattern.exec(text, counter))
  assert.deepEqual(superlinear({
    '[! repeated': [(n) => repeat('[!', n), 512, 4096],
    'a label and no colon': [(n) => `[${repeat('a', n)}]`, 512, 4096],
    'a label of spaced words': [(n) => `[${repeat('a ', n)}]:x`, 512, 4096],
  }, run), [])
})

// C2-W-147, the scan without `strict`, as the rows run it.
function* pairs(text, mark) {
  let at = 0
  while (at < text.length) {
    const start = text.indexOf(mark, at)
    if (start < 0) return
    let end = text.indexOf(mark, start + mark.length + 1)
    const behind = (spot) => {
      let run = 0
      while (text[spot - 1 - run] === '\\') run++
      return run
    }
    while (end >= 0 && (/[\p{Zs}\t\n\r]/u.test(text[end - 1] ?? '') || behind(end) % 2 === 1)) end = text.indexOf(mark, end + mark.length)
    if (end < 0) return
    yield { open: [start, start + mark.length], backslashes: [start - behind(start), start] }
    at = end + mark.length
  }
}

// The value of a slice whose bounds are 0 or a group offset of the pair, relative to `start` 0.
const bound = (value, groups) => (typeof value === 'number' ? value : groups[value.sub[0].match][value.sub[0].at === 'end' ? 1 : 0])

const PAIR_ROWS = model.rules.filter((row) => row.each?.pairs !== undefined)

test('the escaped-opener test of every pair row grows linearly', () => {
  assert.ok(PAIR_ROWS.length >= 8)
  for (const row of PAIR_ROWS) {
    const mark = row.each.pairs[1]
    const escape = tests(row.report).find((entry) => entry.subject.slice?.[1] === 0 || entry.subject.slice?.[1]?.sub?.[0]?.match === 'backslashes')
    assert.ok(escape, `${row.id}: no escaped-opener test`)
    const run = (text, counter) => {
      for (const groups of pairs(text, mark)) {
        escape.counting.exec(text.slice(bound(escape.subject.slice[1], groups), bound(escape.subject.slice[2], groups)), counter)
      }
    }
    const pair = `${mark}a${mark} `
    assert.deepEqual(superlinear({
      'pairs': [(n) => repeat(pair, n), 512, 4096],
      'escaped pairs': [(n) => repeat(`\\${pair}`, n), 512, 4096],
      'backslashes before one pair': [(n) => `${repeat('\\', n)}${pair}`, 512, 4096],
    }, run), [], row.id)
  }
})

test('the escaped-opener test reads an odd run of backslashes before the opener', () => {
  for (const row of PAIR_ROWS) {
    const mark = row.each.pairs[1]
    const escape = tests(row.report).find((entry) => entry.subject.slice?.[1]?.sub?.[0]?.match === 'backslashes')
    assert.ok(escape, `${row.id}: the test does not read the group backslashes`)
    const escaped = (before) => {
      const text = `${before}${mark}a${mark}`
      const [groups] = pairs(text, mark)
      return escape.pattern.test(text.slice(bound(escape.subject.slice[1], groups), bound(escape.subject.slice[2], groups)))
    }
    assert.deepEqual(['', 'x', '\\', '\\\\', '\\\\\\', 'x\\', 'x\\\\'].map(escaped), [false, false, true, false, true, true, false], row.id)
  }
})

test('the step count finds the slow patterns of carve#6305 and the same steps on every run', () => {
  const run = (source) => {
    const pattern = new CountingRegExp(source, 'd')
    return (text, counter) => pattern.exec(text, counter)
  }
  const label = { 'a label and no colon': [(n) => `[${repeat('a', n)}]`, 128, 1024] }
  const quadratic = superlinear(label, run('^(?<def>\\[(?<label>[^\\]]*[^\\] \\t][^\\]]*)\\]:)$'))
  assert.equal(quadratic.length, 1)
  assert.match(quadratic[0], /^a label and no colon: more than \d+ steps for \d+ characters$/)
  assert.deepEqual(superlinear(label, run('^(?<def>\\[(?<label>[^\\]]*[^\\] \\t][^\\]]*)\\]:)$')), quadratic)

  const spaces = { 'spaces before no end': [(n) => `${repeat(' ', n)}x`, 256, 2048] }
  assert.equal(superlinear(spaces, run(' +$')).length, 1)
  assert.deepEqual(superlinear(spaces, run('^ +$')), [])
  assert.equal(superlinear({ 'nested repeats': [(n) => repeat('a', n), 30, 60] }, run('^(?:a+)+$|^(?:a+)+b')).length, 0)
  assert.equal(superlinear({ 'nested repeats': [(n) => repeat('a', n), 30, 60] }, run('^(?:a+)+b')).length, 1)
})

test('the step counter refuses syntax it does not model', () => {
  for (const source of ['(?=a)', '(?<!a)b', 'a{2}', '(a)\\1', '(a)*', '\\bword']) {
    assert.throws(() => new CountingRegExp(source), /unsupported syntax/, source)
  }
})

test('the step counter searches by code point with the u flag', () => {
  const counter = { steps: 0, limit: 100 }
  assert.equal(new CountingRegExp('[^\\p{L}]', 'u').exec('𝒜', counter), null)
  assert.equal(new CountingRegExp('[^\\p{L}]', 'u').exec('𝒜!', counter).index, 2)
})
