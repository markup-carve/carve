import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { judge, check, freeze, refusal, view } from '../scripts/editor-corpus.mjs'
import { generate } from '../scripts/editor-corpus-cases.mjs'

const text = (value, ...marks) => marks.length ? { type: 'text', text: value, marks: marks.map(type => ({ type })) } : { type: 'text', text: value }
const p = (...content) => ({ type: 'paragraph', content })
const doc = (...content) => ({ type: 'doc', content })
const cell = (type, value) => ({ type, attrs: { colspan: 1, rowspan: 1, colwidth: null }, content: [p(text(value))] })
const table = (...rows) => ({ type: 'table', content: rows.map(cells => ({ type: 'tableRow', content: cells })) })

const row = (input, saved, reloaded = input, saved2 = saved, ignored = []) => ({ id: 'c', saved, reloaded, saved2, ignored })

test('a reload that keeps the editor view and saves the same source passes', () => {
  const input = doc(p(text('a '), text('b', 'bold')))
  const reloaded = doc({ type: 'paragraph', attrs: { carve: { $index: 0 } }, content: [text('a '), { type: 'text', text: 'b', marks: [{ type: 'bold', attrs: { carve: { $id: 1, $depth: 0 } } }] }] })
  assert.deepEqual(judge({ doc: input }, row(input, 'a *b*\n', reloaded), null), [])
})

test('text a mapping drops is a failure', () => {
  const input = doc(p(text('Hello '), text('world')))
  const problems = judge({ doc: input }, row(input, 'Hello\n', doc(p(text('Hello ')))), null)
  assert.ok(problems.some(problem => problem.startsWith('text length: 11 saved, 6 reloaded')))
})

test('an emphasis lost inside a strong is a failure', () => {
  const input = doc(p({ type: 'text', text: 'x', marks: [{ type: 'bold' }, { type: 'italic' }] }))
  const problems = judge({ doc: input }, row(input, '*x*\n', doc(p(text('x', 'bold')))), null)
  assert.ok(problems.some(problem => problem.startsWith('marks:')))
})

test('a header row added on the way back is a failure', () => {
  const input = doc(table([cell('tableCell', 'a')], [cell('tableCell', 'b')]))
  const reloaded = doc(table([cell('tableHeader', 'a')], [cell('tableCell', 'b')]))
  const problems = judge({ doc: input }, row(input, '|= a |\n| b |\n', reloaded), null)
  assert.ok(problems.some(problem => problem.startsWith('editor view:')))
})

test('schema defaults, null attributes and ignored attributes are not part of the editor view', () => {
  const input = doc({ type: 'paragraph', attrs: { textAlign: 'center' }, content: [{ type: 'text', text: 'go', marks: [{ type: 'link', attrs: { href: '/a', target: '_blank', rel: 'noopener noreferrer nofollow', class: null } }] }] })
  const ignored = new Map([['/content/0', new Set(['textAlign'])]])
  assert.deepEqual(view(input, ignored), doc(p({ type: 'text', text: 'go', marks: [{ type: 'link', attrs: { href: '/a' } }] })))
  assert.deepEqual(view(doc(table([cell('tableCell', 'a')]))), view(doc(table([{ type: 'tableCell', content: [p(text('a'))] }]))))
})

test("a figure's image counts as the same in a paragraph and in a carveMedia", () => {
  const image = { type: 'image', attrs: { src: '/u', alt: 'a' } }
  const figure = type => doc({ type: 'carveCaptioned', content: [{ type, content: [image] }, { type: 'carveCaption', content: [p(text('C'))] }] })
  assert.deepEqual(view(figure('carveMedia')), view(figure('paragraph')))
  assert.notDeepEqual(view(doc({ type: 'carveMedia', content: [image] })), view(doc(p(image))))
})

test('a second save that differs from the first is a failure', () => {
  const input = doc(p(text('a')))
  assert.deepEqual(judge({ doc: input }, row(input, 'a\n', input, 'b\n'), null), ['second save: got "b\\n" after "a\\n"'])
})

test('freeze keeps the save or refusal every voting engine agrees on and leaves disagreement unsettled', () => {
  const input = doc(p(text('a')))
  const ids = ['same', 'refused', 'split', 'one-refuses', 'listed']
  const cases = ids.map(id => ({ id, doc: input }))
  const answer = (id, saved) => ({ id, saved, reloaded: input, saved2: saved, ignored: [] })
  const refuse = (id, error) => ({ id, stage: 'save', error })
  const runs = Object.fromEntries(['js', 'php', 'rs'].map((engine, index) => [engine, new Map([
    ['same', answer('same', 'a\n')],
    ['refused', refuse('refused', index === 2 ? 'writer carve: structure-unspellable at /x' : 'cannot (structure-unspellable)')],
    ['split', answer('split', index ? 'a\n' : 'b\n')],
    ['one-refuses', index ? answer('one-refuses', 'a\n') : refuse('one-refuses', 'cannot (field-unspellable)')],
    ['listed', index ? answer('listed', 'a\n') : refuse('listed', 'cannot (field-unspellable)')]
  ])]))
  const everywhere = { listed: 'o/r#1', kept: 'o/r#2' }
  cases.push({ id: 'kept', doc: input })
  for (const run of Object.values(runs)) run.set('kept', refuse('kept', 'boom'))
  const previous = { kept: { saved: 'k\n', textLength: 1, marks: {}, ignored: [] } }
  const { expected, unsettled } = freeze(cases, runs, { js: everywhere, php: { kept: 'o/r#2' }, rs: { kept: 'o/r#2' } }, previous)
  assert.deepEqual(expected.kept, previous.kept)
  assert.deepEqual(expected.same, { saved: 'a\n', textLength: 1, marks: {}, ignored: [] })
  assert.deepEqual(expected.refused, { refused: ['structure-unspellable'] })
  assert.deepEqual(expected.listed, { saved: 'a\n', textLength: 1, marks: {}, ignored: [] })
  assert.deepEqual(unsettled.map(entry => entry.id), ['split', 'one-refuses'])
})

test('only a refused first save matches a frozen refusal', () => {
  const input = { doc: doc(p(text('a'))) }
  const frozen = { refused: ['structure-unspellable'] }
  assert.deepEqual(judge(input, { stage: 'save', error: 'cannot (structure-unspellable)' }, frozen), [])
  assert.equal(judge(input, { stage: 'save2', error: 'cannot (structure-unspellable)' }, frozen).length, 1)
  assert.equal(refusal({ stage: 'save', error: 'some other failure' }), null)
})

test('a failure off the known list fails, a listed one is known, a listed passing one is stale', () => {
  const input = doc(p(text('a')))
  const cases = ['x', 'y', 'z'].map(id => ({ id, doc: input }))
  const expected = Object.fromEntries(cases.map(({ id }) => [id, { saved: 'a\n', textLength: 1, marks: {}, ignored: [] }]))
  const rows = [{ id: 'x', error: 'boom' }, { id: 'y', error: 'boom' }, { ...row(input, 'a\n'), id: 'z' }]
  const result = check({ cases, rows, expected, known: { js: { y: 'o/r#1', z: 'o/r#2' } }, engine: 'js' })
  assert.deepEqual(result.unexpected.map(entry => entry.id), ['x'])
  assert.deepEqual(result.known.map(entry => entry.id), ['y'])
  assert.deepEqual(result.stale, [{ id: 'z', ticket: 'o/r#2' }])
})

test('the committed corpus is what the generator writes, and every case has a frozen expectation', () => {
  const committed = JSON.parse(readFileSync(new URL('./editor-corpus/cases.json', import.meta.url), 'utf8'))
  assert.deepEqual(committed, generate())
  const expected = JSON.parse(readFileSync(new URL('./editor-corpus/expected.json', import.meta.url), 'utf8'))
  assert.deepEqual(Object.keys(expected).sort(), committed.map(c => c.id).sort())
  const known = JSON.parse(readFileSync(new URL('./editor-corpus/known.json', import.meta.url), 'utf8'))
  for (const entries of Object.values(known)) {
    for (const [id, ticket] of Object.entries(entries)) {
      assert.ok(expected[id], `known.json names ${id}, which is not in the corpus`)
      assert.match(ticket, /^[\w.-]+\/[\w.-]+#\d+$/)
    }
  }
})
