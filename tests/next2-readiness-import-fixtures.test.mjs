import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expectedFailureCases, lacksParser, meetsFixture, passingExpectedFailures } from '../scripts/next2-readiness-import-fixtures.mjs'

const dir = fileURLToPath(new URL('../spec/0.2/conformance/import', import.meta.url))
const tree = { type: 'document', astVersion: '3.0', children: [] }
const expected = { tree, carve: 'a\n', losses: [], lossesComplete: true }

test('a listed failure that passes is named, one that still fails is not', () => {
  const cases = [
    { id: 'a', format: 'html', engines: ['js', 'php'], expected },
    { id: 'b', format: 'gfm', engines: ['js'], expected },
  ]
  const good = { tree, carve: 'a\n', diagnostics: [] }
  const bad = { ...good, carve: 'b\n' }
  assert.deepEqual(passingExpectedFailures(cases, { js: [good, bad], php: [bad, good] }), ['js/html/a'])
})

test('positions, unlisted document fields and construct assessments are not compared', () => {
  const output = { tree: { ...tree, pos: [0, 1], srcByteLength: 1, data: {}, extensions: [] }, carve: 'a\n', diagnostics: [{ code: 'x', channel: 'import-assessment' }] }
  assert.ok(meetsFixture(expected, output))
  assert.ok(!meetsFixture({ ...expected, tree: { ...tree, data: { a: 1 } } }, output))
})

test('losses are a multiset, and the most specific one picks first', () => {
  const losses = [{ code: 'x' }, { code: 'x', path: '/children/0' }]
  const at = path => ({ code: 'x', path })
  const meets = (diagnostics, more = {}) => meetsFixture({ losses, ...more }, { diagnostics })
  assert.ok(meets([at('/children/0'), at('/children/1')]))
  assert.ok(!meets([at('/children/0')]))
  assert.ok(meets([at('/children/0'), at('/children/1'), at('/children/2')]))
  assert.ok(!meets([at('/children/0'), at('/children/1'), at('/children/2')], { lossesComplete: true }))
})

test('a refusal matches by category, and an error or unsupported call never passes', () => {
  const refusal = { refusal: 'import-input-invalid', losses: [] }
  assert.ok(meetsFixture(refusal, { error: 'MarkupCarve\\Carve\\Import\\ImportLimitError' }))
  assert.ok(meetsFixture(refusal, { error: 'BbcodeInputTooLargeError' }))
  assert.ok(!meetsFixture(refusal, { error: 'CarveOptionError' }))
  assert.ok(!meetsFixture(refusal, { carve: 'a\n', diagnostics: [] }))
  assert.ok(!meetsFixture({ losses: [] }, { error: 'TypeError' }))
  assert.ok(!meetsFixture({ losses: [] }, { unsupported: 'not offered' }))
})

test('a missing parser package does not pass as a refusal', () => {
  const output = { error: 'ImportInputError', message: 'djot import requires the php-collective/djot package: composer require php-collective/djot' }
  assert.ok(lacksParser(output))
  assert.ok(!meetsFixture({ refusal: 'import-input-invalid', losses: [] }, output))
})

test('every manifest entry is replayed, except those named as failures of older installs', () => {
  const { formats } = JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8'))
  const cases = expectedFailureCases(dir)
  for (const engine of ['js', 'php', 'rs']) {
    const listed = Object.values(formats).reduce((sum, group) => sum + group.expectedFails[engine].length, 0)
    assert.equal(listed - cases.filter(c => c.engines.includes(engine)).length, engine === 'php' ? 6 : 0, engine)
  }
})
