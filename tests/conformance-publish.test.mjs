import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { areaOf, areas, summarize, badges, table, replaceTable } from '../scripts/conformance-publish.mjs'

const tally = (pass, fail = 0, unsupported = 0) => ({ pass, fail, unsupported, excluded: 0, engineLocal: 0 })
const report = {
  generatedAt: '2026-12-01T05:00:00.000Z',
  engineHeads: { js: 'a'.repeat(40), php: 'b'.repeat(40), rs: 'c'.repeat(40) },
  kindCounts: {
    js: { 'clauses/render': tally(3, 1), 'clauses/layout': tally(2), 'clauses/position': tally(1, 0, 1), 'clauses/patch': tally(1), 'trees/tree-fixture': tally(4), 'examples/render': tally(5), 'examples/import': tally(1) },
    php: { 'clauses/render': tally(4) },
    rs: { 'clauses/cli': tally(0, 0, 2) },
  },
  counts: {
    js: { extensions: tally(2), catalog: tally(9, 1), upgrade: tally(7, 3) },
    php: { extensions: tally(1, 1), catalog: tally(0) },
    rs: { extensions: tally(0), catalog: tally(0) },
  },
}

test('every runner area and clause case kind has a published area', () => {
  const kinds = new Set(JSON.parse(readFileSync(new URL('../spec/0.2/conformance/clause-cases.json', import.meta.url), 'utf8')).cases.map(c => c.kind ?? 'render'))
  for (const kind of kinds) assert.ok(areas.includes(areaOf(`clauses/${kind}`)), kind)
  assert.equal(areaOf('clauses/layout'), 'parse')
  assert.equal(areaOf('clauses/migrate'), 'tree')
  assert.equal(areaOf('trees/refused-tree'), 'tree')
  assert.equal(areaOf('examples/write-example'), 'examples')
  assert.throws(() => areaOf('clauses/new-kind'), /no published area/)
})

test('the summary groups kinds into areas and rates pass over pass, fail and unsupported', () => {
  const summary = summarize(report)
  assert.deepEqual(summary.areas, areas)
  assert.deepEqual(summary.engines['carve-js'].render, { pass: 3, fail: 1, unsupported: 0, total: 4, rate: 75 })
  assert.deepEqual(summary.engines['carve-js'].parse, { pass: 3, fail: 0, unsupported: 1, total: 4, rate: 75 })
  assert.deepEqual(summary.engines['carve-js'].tree, { pass: 5, fail: 0, unsupported: 0, total: 5, rate: 100 })
  assert.equal(summary.engines['carve-js'].examples.total, 6)
  assert.equal(summary.engines['carve-js'].upgrade.rate, 70)
  assert.equal(summary.engines['carve-php'].upgrade, null)
  assert.equal(summary.engines['carve-php'].import.rate, null)
  assert.equal(summary.engines['carve-rs'].cli.rate, 0)
  assert.equal(summary.engineHeads['carve-rs'], 'c'.repeat(40))
  assert.throws(() => summarize({ ...report, kindCounts: undefined }), /no kindCounts/)
})

test('badges carry two decimals and mark areas without cases as n/a', () => {
  const byFile = Object.fromEntries(badges(summarize(report)))
  assert.equal(Object.keys(byFile).length, 3 * areas.length)
  assert.deepEqual(byFile['conformance-carve-js-render.json'], { schemaVersion: 1, label: '0.2 render', message: '75.00%', color: 'yellow' })
  assert.deepEqual(byFile['conformance-carve-js-tree.json'], { schemaVersion: 1, label: '0.2 tree', message: '100.00%', color: 'brightgreen' })
  assert.deepEqual(byFile['conformance-carve-php-upgrade.json'], { schemaVersion: 1, label: '0.2 upgrade', message: 'n/a', color: 'lightgrey' })
  assert.equal(byFile['conformance-carve-js-catalog.json'].color, 'yellowgreen')
})

test('the docs table replaces only the text between the markers', () => {
  const text = table(summarize(report))
  assert.ok(text.includes('| render | 75.00% (3 / 4) | 100.00% (4 / 4) | no cases |'))
  assert.ok(text.includes('| upgrade | 70.00% (7 / 10) | not measured | not measured |'))
  const page = 'intro\n<!-- conformance-table:start -->\nold\n<!-- conformance-table:end -->\nrest\n'
  assert.equal(replaceTable(page, 'new'), 'intro\n<!-- conformance-table:start -->\nnew\n<!-- conformance-table:end -->\nrest\n')
  assert.throws(() => replaceTable('no markers', 'new'), /markers/)
})
