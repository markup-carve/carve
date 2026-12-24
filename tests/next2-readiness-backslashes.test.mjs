// C2-W-166 against the published engine: which other backslashes a written source may hold.
import assert from 'node:assert/strict'
import test from 'node:test'
import { formatWithDiagnostics, parse } from '@markup-carve/carve'
import { allowOtherBackslashes } from '../scripts/next2-readiness-backslashes.mjs'

const matches = (entry, wanted) => entry.code === wanted.code && (wanted.path === undefined || entry.path === wanted.path)
// `fmt` keeps the backslashes under test, as an engine that writes them does.
const stable = ({ kind, input }) => kind === 'format' ? { carve: input } : { tree: parse(input) }
const published = ({ kind, input }) => kind === 'format' ? { carve: formatWithDiagnostics(input).source } : { tree: parse(input) }

function passes(expected, actual, { answer = stable, kind = 'format', stated, reported = [], fields = ['carve'] } = {}) {
  const [row] = allowOtherBackslashes({
    cases: [{ kind, expected: { carve: expected, ...(stated ? { diagnostics: stated } : {}) } }],
    outputs: [{ carve: actual, diagnostics: reported }],
    compared: [{ status: 'fail', fields }],
    ask: cases => cases.map(answer), matches,
  })
  return row.status === 'pass'
}

test('text that needs a repair takes other backslashes', () => {
  for (const kind of ['write', 'write-example', 'format', 'import']) assert.equal(passes('\\*x*\n', '\\*x\\*\n', { kind }), true, kind)
  assert.equal(passes('\\*x*\n', '*x\\*\n'), true)
  assert.equal(passes('[\\[x\\[^](u)\n', '[\\[x[^](u)\n'), true)
})

test('a kind that does not write Carve keeps its bytes', () => {
  assert.equal(passes('\\*x*\n', '\\*x\\*\n', { kind: 'cli' }), false)
})

test('a needless backslash fails', () => {
  assert.equal(passes('a (b)\n', 'a \\(b)\n'), false)
  assert.equal(passes('a `\\*` b!\n', 'a `\\*` b\\!\n'), false, 'beside a backslash in a code span')
  assert.equal(passes('a \\\\* b!\n', 'a \\\\* b\\!\n'), false, 'beside a literal backslash')
  assert.equal(passes('\\*x*\n\na (b)\n', '\\*x*\n\na \\(b)\n'), false, 'beside a paragraph that needs a repair')
  assert.equal(passes('- \\*x*\n- a (b)\n', '- \\*x*\n- a \\(b)\n'), false, 'beside a list item that needs a repair')
  assert.equal(passes('a (b)\n%% \\*\n', 'a \\(b)\n%% \\*\n'), false, 'above a comment line that holds a backslash')
})

test('an escape the case states where the bare text reads back stays', () => {
  assert.equal(passes('a \\(b)\n', 'a (b)\n'), false)
  assert.equal(passes('\\*x*\n\na \\(b)\n', '\\*x*\n\na (b)\n'), false)
})

test('another tree or other bytes fail', () => {
  assert.equal(passes('\\*x*\n', '*x*\n'), false)
  assert.equal(passes('\\*x*\n', '\\*x* \n'), false)
  assert.equal(passes('\\*x*\n', '\\*y\\*\n'), false)
})

test('a tree the engine refuses to give fails', () => {
  assert.equal(passes('\\*x*\n', '\\*x\\*\n', { answer: c => c.kind === 'parse' ? { error: 'CarveInputError' } : stable(c) }), false)
})

test('an output that a second fmt changes fails', () => {
  assert.equal(formatWithDiagnostics('\\*x\\*\n').source, '\\*x*\n')
  assert.equal(passes('\\*x*\n', '\\*x\\*\n', { answer: published }), false)
})

test('an output for which a second fmt reports a loss fails', () => {
  const answer = c => ({ ...stable(c), diagnostics: c.kind === 'format' ? [{ code: 'field-unspellable' }] : [] })
  assert.equal(passes('\\*x*\n', '\\*x\\*\n', { answer }), false)
})

test('backticks in two paragraphs are no code span', () => {
  assert.equal(passes('a ` *x\\*\n\nb `\n', 'a ` \\*x*\n\nb `\n'), true)
})

test('an escape outside the text does not count as a repair', () => {
  assert.equal(passes('[x](a\\)b) a \\(b)\n', '[x](a\\)b) a (b)\n'), false, 'link destination')
  assert.equal(passes('[x]{k="a\\"b"} a \\(b)\n', '[x]{k="a\\"b"} a (b)\n'), false, 'attribute value')
  assert.equal(passes('> \\*x*\n>\n> a \\(b)\n', '> \\*x*\n>\n> a (b)\n'), false, 'behind a blank line in a quote')
})

test('a parse warning is no loss', () => {
  const warned = [{ code: 'duplicate-id' }]
  const answer = c => ({ ...stable(c), diagnostics: warned })
  assert.equal(passes('\\*x*\n', '\\*x\\*\n', { answer, reported: warned }), true)
  assert.equal(passes('\\*x*\n', '\\*x\\*\n', { kind: 'import', reported: [{ code: 'html-unsupported' }] }), false, 'an import loss is')
})

test('a tree that differs only in a resolution result is the same', () => {
  const heading = id => ({ type: 'document', children: [{ type: 'heading', level: 1, generatedId: id, children: [] }] })
  const answer = c => c.kind === 'format' ? { carve: c.input } : { tree: c.input === '*x*\n' ? { type: 'document', children: [] } : heading(c.input) }
  assert.equal(passes('\\*x*\n', '\\*x\\*\n', { answer }), true)
})

test('a different loss fails', () => {
  const loss = { code: 'field-unspellable', path: '/children/0' }
  const run = (stated, reported) => passes('\\*x*\n', '\\*x\\*\n', { stated, reported })
  assert.equal(run([loss], [loss]), true)
  assert.equal(run([loss], []), false)
  assert.equal(run([loss], [loss, loss]), false)
  assert.equal(run([loss], [{ ...loss, path: '/children/1' }]), false)
  assert.equal(run([loss], [{ ...loss, code: 'structure-unspellable' }]), false)
  assert.equal(run(undefined, [loss]), false)
  const other = { ...loss, path: '/children/1' }
  for (const reported of [[loss, other], [other, loss]]) assert.equal(run([{ code: loss.code }, loss], reported), true, 'in either order')
  assert.equal(run([loss, loss], [loss, other]), false)
})

test('a case that fails on another field too keeps its failure', () => {
  assert.equal(passes('\\*x*\n', '\\*x\\*\n', { fields: ['carve', 'children'] }), false)
})

test('each case gets its own answers', () => {
  const rows = allowOtherBackslashes({
    cases: ['a (b)\n', '\\*x*\n', '\\*y*\n', '\\*z*\n'].map(carve => ({ kind: 'format', expected: { carve } })),
    outputs: ['a \\(b)\n', '\\*x\\*\n', '*y*\n', '*z\\*\n'].map(carve => ({ carve })),
    compared: Array.from({ length: 4 }, () => ({ status: 'fail', fields: ['carve'] })),
    ask: cases => cases.map(stable), matches,
  })
  assert.deepEqual(rows.map(row => row.status), ['fail', 'pass', 'fail', 'pass'])
})
