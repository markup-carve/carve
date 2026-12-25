// The pure half of the 0.2 nightly fuzz: generators, agreement, reduction and the issue plan.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agreementPattern, DEEP, fence, formatComparisonKey, formatFindingOutput, lineOf, LONG, mutate, noise, randomDocument, reduce, rng, signature, writerLosses } from '../scripts/lib/fuzz-nightly-gen.mjs'
import { agreedSources } from '../scripts/lib/fuzz-nightly-backslashes.mjs'
import { findingsOf, issueBody, issueTitle, plan, SIGNATURE_MARKER, signaturesIn } from '../scripts/lib/fuzz-nightly-issues.mjs'

test('a seed gives the same inputs', () => {
  const run = seed => {
    const r = rng(seed)
    return [mutate('= H\n\n- a\n- b\n', r, ['> q\n']).source, randomDocument(r), noise('a\n  b\n', r)]
  }
  assert.deepEqual(run(7), run(7))
  assert.notDeepEqual(run(7), run(8))
})

test('mutants and generated shapes are well-formed strings', () => {
  const r = rng(3)
  for (let i = 0; i < 200; i++) assert.equal(mutate('a *b*\n', r, []).source.isWellFormed(), true)
  for (const make of Object.values(DEEP)) assert.equal(typeof make(5, r), 'string')
  for (const make of Object.values(LONG)) assert.ok(make(4).length > 0)
})

test('noise never splits a surrogate pair', () => {
  const r = rng(91124303)
  for (let i = 0; i < 2000; i++) assert.equal(noise('\u{1F600}\u{1F600}x\n', r).isWellFormed(), true)
})

test('a line of a finding ends at LF, never at a lone CR (C2-B-010)', () => {
  const lineAt = (source, needle) => lineOf(source, Buffer.byteLength(source.slice(0, source.indexOf(needle))))
  assert.equal(lineAt('a\rb\n\n[x][y]\n', '[x]'), 3)
  assert.equal(lineAt('a\r\nb\r\n[x][y]\r\n', '[x]'), 3)
  assert.equal(lineAt('\r\r\nb\n--', '--'), 3)
  assert.equal(lineAt('\u00e9\u{1F600}\r\n[x][y]\n', '[x]'), 2)
  assert.equal(lineOf('[x][y]\n', 0), 1)
})

test('agreement groups the participants by equal output', () => {
  assert.equal(agreementPattern({ js: 'a', php: 'a', rs: 'a' }), 'js,php,rs')
  assert.equal(agreementPattern({ js: 'a', php: 'b', rs: 'a' }), 'js,rs|php')
  assert.equal(agreementPattern({ js: 'a', php: undefined, rs: 'b' }), 'js|rs')
})

test('the two lone-CR reports agree by writer loss despite different nearest forms', () => {
  const cases = [
    { input: '\r%%\r^ Listing #: L\r', source: { js: '\r%%\r^ Listing #: L\r\n', php: '\r%%\r^ Listing #: L\r\n', rs: '\r\\%%\r^ Listing #: L\r\n' } },
    { input: '|b|\r', source: { js: '\\|b|\r\n', php: '\\|b\\|\r\n', rs: '\\|b|\r\n' } },
  ]
  for (const { input, source } of cases) {
    assert.ok(input.endsWith('\r'))
    const views = Object.fromEntries(Object.entries(source).map(([engine, fmt]) => [engine, {
      fmt, losses: writerLosses([{ code: 'field-unspellable', path: '/children/0/children/0/value' }]),
    }]))
    assert.notEqual(new Set(Object.values(source)).size, 1)
    assert.equal(agreementPattern(Object.fromEntries(Object.entries(views).map(([e, v]) => [e, formatComparisonKey(v)]))), 'js,php,rs')
  }
})

test('formatter comparison keeps losses distinct from success and from other losses', () => {
  const loss = writerLosses([
    { code: 'writer-refused', path: '/b' },
    { code: 'field-unspellable', path: '/a' },
    { code: 'unrelated', path: '/c' },
  ])
  assert.deepEqual(loss, [['field-unspellable', '/a'], ['writer-refused', '/b']])
  assert.equal(formatComparisonKey({ fmt: 'first', losses: loss }), formatComparisonKey({ fmt: 'second', losses: [...loss].reverse().sort((a, b) => a[0].localeCompare(b[0])) }))
  assert.notEqual(formatComparisonKey({ fmt: 'first', losses: loss }), formatComparisonKey({ fmt: 'first', losses: [] }))
  assert.notEqual(formatComparisonKey({ fmt: 'first', losses: loss }), formatComparisonKey({ fmt: 'first', losses: [['field-unspellable', '/other']] }))
  assert.notEqual(formatComparisonKey({ fmt: 'first', losses: [] }), formatComparisonKey({ fmt: 'second', losses: [] }))
  assert.equal(formatComparisonKey({ fmt: undefined, losses: [] }), undefined)
  assert.deepEqual(formatFindingOutput({ fmt: 'nearest', losses: loss }), { source: 'nearest', losses: loss })
})

test('reduction keeps the finding and drops what it does not need', () => {
  const keeps = candidates => candidates.findIndex(c => c.includes('*['))
  assert.equal(reduce('x\nyy *[ zz\nw\n', keeps).source, '*[')
})

test('signatures ignore words, not markup', () => {
  assert.equal(signature('html', 'js|php', '*abc*\n'), signature('html', 'js|php', '*xyz*\n'))
  assert.notEqual(signature('html', 'js|php', '*abc*\n'), signature('html', 'js|php', '_abc_\n'))
})

test('a fence is longer than every backtick run inside it', () => {
  assert.equal(fence('a ``` b', 'carve'), '````carve\na ``` b\n````')
})

test('the plan files crashes first, comments on open issues and skips closed ones', () => {
  const report = {
    crashes: [{ kind: 'hang', engine: 'rs', case: { kind: 'format', input: '%%\n' }, signature: 'c'.repeat(16), hits: 1 }],
    groups: [
      { target: 'html', pattern: 'js,rs|php', reduced: 'a\n', signature: 'a'.repeat(16), hits: 2 },
      { target: 'tree', pattern: 'js,php|rs', reduced: 'b\n', signature: 'b'.repeat(16), hits: 1 },
      { target: 'lint', pattern: 'js|php,rs', reduced: 'c\n', signature: 'd'.repeat(16), hits: 1 },
    ],
  }
  const findings = findingsOf(report)
  assert.deepEqual(findings.map(f => f.target), ['hang', 'html', 'tree'])
  const existing = signaturesIn([
    { number: 1, state: 'OPEN', body: `${SIGNATURE_MARKER} \`${'a'.repeat(16)}\`` },
    { number: 2, state: 'CLOSED', body: `${SIGNATURE_MARKER} \`${'b'.repeat(16)}\`` },
  ])
  const actions = plan(findings, existing, 5)
  assert.deepEqual(actions.map(a => [a.kind, a.finding.target]), [['create', 'hang'], ['comment', 'html'], ['known-closed', 'tree']])
  assert.deepEqual(plan(findings, new Map(), 1).map(a => a.kind), ['create', 'over-cap', 'over-cap'])
})

test('an issue carries the reduced input, the outputs and its signature', () => {
  const f = { target: 'html', pattern: 'js,rs|php', reduced: '*[\n', outputs: { js: '<p>a</p>', php: '<p>b</p>', rs: '<p>a</p>' }, signature: 'e'.repeat(16), hits: 1, origin: 'CC-1' }
  const body = issueBody(f, { seed: 7, engines: 'spec x' })
  assert.match(issueTitle(f), /^fuzz \(0\.2\): html js,rs\|php on/)
  assert.ok(body.includes('```carve\n*[\n```'))
  assert.ok(body.includes('**js, rs**'))
  assert.ok(body.includes(`${SIGNATURE_MARKER} \`${'e'.repeat(16)}\``))
})

test('an issue gives an input with a control character as JSON too', () => {
  const f = { target: 'fmt', pattern: 'js,rs|php', reduced: '[x]\r', outputs: { js: 'a', php: 'b', rs: 'a' }, signature: 'e'.repeat(16), hits: 1 }
  assert.ok(issueBody(f, { seed: 7, engines: 'spec x' }).includes('```json\n"[x]\\r"\n```'))
  assert.ok(!issueBody({ ...f, reduced: '[x]\n\ty\n' }, { seed: 7, engines: 'spec x' }).includes('As JSON'))
})

// C2-W-166. A stand-in engine, since the nightly job installs no engine at the root: `fmt` keeps every spelling, and
// a tree holds the text and whether a pair of stars or two brackets in a row stand in it without an escape.
const treeOf = input => ({ type: 'document', live: /(?<!\\)(?:\*[^*\\]+\*|\[\[)/.test(input), text: input.replace(/\\(?=[!-/:-@[-`{-~])/g, '') })
const stable = (_, cases) => cases.map(({ kind, input }) => kind === 'format' ? { carve: input } : { tree: treeOf(input) })
const importOf = (js, rs, entries = {}) => agreedSources({
  kind: 'import', engines: ['js', 'php', 'rs'], reference: 'js', ask: stable,
  records: { js: [{ carve: js, diagnostics: entries.js }], php: [{ carve: js, diagnostics: entries.js }], rs: [{ carve: rs, diagnostics: entries.rs }] },
})
const agrees = (js, rs, entries) => importOf(js, rs, entries).rs[0] === js

test('engines that place other backslashes in repaired text agree (carve#8786)', () => {
  assert.ok(agrees('^\\[`[\\[x]()\n', '^[`[\\[x]()\n'))
  assert.ok(agrees('\\[x [\\[y](/u)\n', '[x [\\[y](/u)\n'))
})

test('a needless backslash, other text, another tree and another report stay a split', () => {
  assert.ok(!agrees('a (b)\n', 'a \\(b)\n'))
  assert.ok(!agrees('a \\(b)\n', 'a (b)\n'))
  assert.ok(!agrees('\\*x*\n', '\\*y*\n'))
  assert.ok(!agrees('\\*x*\n', '*x*\n'))
  assert.ok(!agrees('\\*x*\n', '\\*x\\*\n', { js: [], rs: [{ code: 'import-attribute-dropped', path: '/a' }] }))
})

test('a reference that `fmt` changes or writes with a loss agrees with no other spelling', () => {
  const records = { js: [{ carve: '\\*x\\*\n' }], rs: [{ carve: '\\*x*\n' }] }
  const split = answer => agreedSources({
    kind: 'import', engines: ['js', 'rs'], reference: 'js', records,
    ask: (engine, cases) => engine === 'js' ? cases.map(() => answer) : stable(engine, cases),
  }).rs[0] === '\\*x*\n'
  assert.ok(split({ carve: '\\*x*\n' }))
  assert.ok(split({ carve: '\\*x\\*\n', diagnostics: [{ code: 'field-unspellable', path: '/a' }] }))
  assert.ok(!split({ carve: '\\*x\\*\n' }))
})

test('an engine without a written source stays as it is', () => {
  const records = { js: [{ carve: '\\*x*\n' }, { error: 'CarveParseError' }], rs: [{ crashed: 'hang' }, { carve: 'a\n' }] }
  assert.deepEqual(agreedSources({ kind: 'format', engines: ['js', 'rs'], reference: 'js', ask: stable, records }), {
    js: ['\\*x*\n', undefined], rs: [undefined, 'a\n'],
  })
})
