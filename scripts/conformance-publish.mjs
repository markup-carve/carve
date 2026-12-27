#!/usr/bin/env node
// Turn a readiness report into the published per-engine, per-area 0.2 conformance numbers.
//   --report=<file>   a next2-readiness.mjs JSON report (needs kindCounts)
//   --summary=<file>  an already published conformance.json (the deploy refreshes from the data branch)
//   --out=<dir>       also write conformance.json and badges/ there (the data branch worktree)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isMain } from './lib/is-main.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export const areas = ['render', 'import', 'export', 'format', 'write', 'parse', 'cli', 'lint', 'tree', 'examples', 'extensions', 'catalog', 'upgrade']
export const engines = { js: 'carve-js', php: 'carve-php', rs: 'carve-rs' }

// Clause case kinds by the area they are published under; every other runner area is its own area.
const clauseAreas = {
  render: 'render', view: 'render', import: 'import', export: 'export', format: 'format', write: 'write', cli: 'cli', lint: 'lint',
  parse: 'parse', layout: 'parse', position: 'parse', equivalent: 'parse',
  tree: 'tree', diff: 'tree', patch: 'tree', fingerprint: 'tree', migrate: 'tree', 'source-patch': 'tree', 'reversible-patch': 'tree',
}

export function areaOf(key) {
  const [area, kind] = key.split('/')
  if (area === 'clauses' && clauseAreas[kind]) return clauseAreas[kind]
  if (area === 'examples') return 'examples'
  if (area === 'trees') return 'tree'
  // A new kind must be placed on purpose, not dropped from the numbers.
  throw new Error(`conformance-publish: no published area for runner key ${key}`)
}

const rate = (pass, total) => total ? Number((pass / total * 100).toFixed(2)) : null
const row = ({ pass, fail, unsupported }) => ({ pass, fail, unsupported, total: pass + fail + unsupported, rate: rate(pass, pass + fail + unsupported) })

export function summarize(report) {
  if (!report.kindCounts) throw new Error('conformance-publish: the report has no kindCounts; run a current next2-readiness.mjs')
  const out = {}
  for (const [engine, name] of Object.entries(engines)) {
    const sums = Object.fromEntries(areas.map(area => [area, { pass: 0, fail: 0, unsupported: 0 }]))
    const add = (area, tally) => { for (const k of ['pass', 'fail', 'unsupported']) sums[area][k] += tally[k] }
    for (const [key, tally] of Object.entries(report.kindCounts[engine])) add(areaOf(key), tally)
    add('extensions', report.counts[engine].extensions)
    add('catalog', report.counts[engine].catalog)
    // The upgrade replay runs the carve-js upgrade tool only.
    const upgrade = report.counts[engine].upgrade
    if (upgrade) add('upgrade', upgrade)
    out[name] = Object.fromEntries(areas.map(area => [area, area === 'upgrade' && !upgrade ? null : row(sums[area])]))
  }
  const heads = Object.fromEntries(Object.entries(engines).map(([engine, name]) => [name, report.engineHeads[engine]]))
  return { schema: 1, generatedAt: report.generatedAt, engineHeads: heads, areas, engines: out }
}

const color = value => value === null ? 'lightgrey' : value === 100 ? 'brightgreen' : value >= 95 ? 'green' : value >= 80 ? 'yellowgreen' : value >= 50 ? 'yellow' : 'red'

export function badges(summary) {
  return Object.entries(summary.engines).flatMap(([name, byArea]) => summary.areas.map(area => {
    const value = byArea[area]?.rate ?? null
    return [`conformance-${name}-${area}.json`, { schemaVersion: 1, label: `0.2 ${area}`, message: value === null ? 'n/a' : `${value.toFixed(2)}%`, color: color(value) }]
  }))
}

export function table(summary) {
  const names = Object.keys(summary.engines)
  const cell = r => r === null ? 'not measured' : r.total === 0 ? 'no cases' : `${r.rate.toFixed(2)}% (${r.pass} / ${r.total})`
  const commits = names.map(name => `${name} [\`${summary.engineHeads[name].slice(0, 9)}\`](https://github.com/markup-carve/${name}/commit/${summary.engineHeads[name]})`)
  return [
    `Measured ${summary.generatedAt.slice(0, 10)} against the main heads of ${commits.join(', ')}.`,
    '',
    `| Area | ${names.join(' | ')} |`,
    `|---|${names.map(() => '---:').join('|')}|`,
    ...summary.areas.map(area => `| ${area} | ${names.map(name => cell(summary.engines[name][area])).join(' | ')} |`),
  ].join('\n')
}

const start = '<!-- conformance-table:start -->'
const end = '<!-- conformance-table:end -->'
export function replaceTable(page, text) {
  const from = page.indexOf(start)
  const to = page.indexOf(end)
  if (from < 0 || to < from) throw new Error('conformance-publish: docs/conformance.md has no conformance-table markers')
  return `${page.slice(0, from + start.length)}\n${text}\n${page.slice(to)}`
}

function write(path, value) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n')
}

export function publish(summary, { docs = resolve(root, 'docs'), out } = {}) {
  for (const dir of [resolve(docs, 'public'), out].filter(Boolean)) {
    write(resolve(dir, 'conformance.json'), summary)
    for (const [file, badge] of badges(summary)) write(resolve(dir, 'badges', file), badge)
  }
  const page = resolve(docs, 'conformance.md')
  write(page, replaceTable(readFileSync(page, 'utf8'), table(summary)))
}

if (isMain(import.meta.url)) {
  const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3)
  const report = option('report')
  const given = option('summary')
  if (!report === !given) throw new Error('usage: conformance-publish.mjs --report=<readiness.json> | --summary=<conformance.json> [--out=<dir>]')
  const summary = report ? summarize(JSON.parse(readFileSync(report, 'utf8'))) : JSON.parse(readFileSync(given, 'utf8'))
  publish(summary, { out: option('out') && resolve(option('out')) })
  console.log(table(summary))
}
