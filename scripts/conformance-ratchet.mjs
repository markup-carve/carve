#!/usr/bin/env node
// Per-PR conformance ratchet for one engine: compare two readiness replays (`next2-readiness.mjs --baseline-out`),
// the engine's main as base and the PR as head, per published area.
//   --base=<file> --head=<file> --engine=js|php|rs [--markdown=<file>] [--json=<file>]
// A case with the same key and fingerprint that passed on the base and does not pass on the head is a drop and fails
// the run. New and changed cases (a carve change between the two replays) are exempt and listed.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { classify, statusRank } from './next2-readiness-classify.mjs'
import { areaOf } from './conformance-publish.mjs'

export const ratchetAreas = ['render', 'import', 'export', 'format', 'write', 'parse', 'cli', 'lint', 'tree', 'examples', 'extensions', 'catalog']
export const marker = engine => `<!-- conformance-ratchet:${engine} -->`

const caseArea = key => key.startsWith('extensions/') ? 'extensions' : areaOf(key)

function tally(cases, failures) {
  const out = Object.fromEntries(ratchetAreas.map(area => [area, { pass: 0, total: 0 }]))
  for (const key of Object.keys(cases)) {
    const row = out[caseArea(key)]
    row.total++
    if (!failures[key]) row.pass++
  }
  return out
}

function catalogTally(rules = {}) {
  const shared = Object.values(rules).filter(rule => rule.status in statusRank)
  return { pass: shared.filter(rule => rule.status === 'pass').length, total: shared.length }
}

export function ratchet(base, head, engine) {
  for (const [name, run] of [['base', base], ['head', head]]) {
    if (!run.cases || !run.caseFailures?.[engine]) throw new Error(`conformance-ratchet: the ${name} replay has no ${engine} results; pass a --baseline-out file of a replay that included ${engine}`)
  }
  const verdict = classify({ baselineCases: base.cases, baselineFailures: base.caseFailures[engine], currentCases: head.cases, currentFailures: head.caseFailures[engine] })
  const before = tally(base.cases, base.caseFailures[engine])
  const after = tally(head.cases, head.caseFailures[engine])
  before.catalog = catalogTally(base.catalogRules?.[engine])
  after.catalog = catalogTally(head.catalogRules?.[engine])
  const drops = verdict.regressions.map(r => ({ ...r, area: caseArea(r.key) }))
  const exempt = [...verdict.gaps.listed, ...verdict.gaps.unlisted].map(r => ({ ...r, area: caseArea(r.key) }))
  // A catalog row aggregates the cases citing the rule, so it is only comparable while the case set is unchanged.
  const caseSetChanged = verdict.added + verdict.changed + verdict.removed > 0
  const catalogDrops = caseSetChanged ? [] : Object.entries(base.catalogRules?.[engine] ?? {})
    .filter(([id, rule]) => rule.status === 'pass' && head.catalogRules?.[engine]?.[id]?.status !== 'pass')
    .map(([id]) => ({ key: `catalog/${id}`, old: 'pass', now: head.catalogRules?.[engine]?.[id]?.status ?? 'missing', area: 'catalog' }))
  const areas = ratchetAreas.map(area => ({
    area, base: before[area], head: after[area],
    drops: [...drops, ...catalogDrops].filter(d => d.area === area).length,
    exempt: exempt.filter(d => d.area === area).length,
    improved: verdict.improved.filter(d => caseArea(d.key) === area).length,
  })).filter(row => row.base.total || row.head.total)
  return { engine, baseHeads: base.engineHeads, headHeads: head.engineHeads, areas, drops: [...drops, ...catalogDrops], exempt, improved: verdict.improved, added: verdict.added, changed: verdict.changed, removed: verdict.removed, caseSetChanged }
}

const rate = ({ pass, total }) => total ? `${(pass / total * 100).toFixed(2)}% (${pass} / ${total})` : 'no cases'
const signed = n => n > 0 ? `+${n}` : String(n)
const list = (rows, n = 30) => rows.slice(0, n).map(r => `\`${r.key}\` (${r.old ?? r.reason}${r.now ? ` -> ${r.now}` : ''})`).join(', ') + (rows.length > n ? `, and ${rows.length - n} more` : '')

export function markdown(result) {
  const { engine, areas, drops, exempt, improved } = result
  const lines = [marker(engine), `## Conformance ratchet: ${drops.length ? `${drops.length} drop${drops.length === 1 ? '' : 's'}` : 'no drops'}`, '']
  const sha = heads => heads?.[engine]?.slice(0, 9) ?? '?'
  lines.push(`carve-${engine} main \`${sha(result.baseHeads)}\` against this PR \`${sha(result.headHeads)}\`, replayed on the carve readiness corpus.`, '')
  lines.push('| Area | main | PR | Delta | Drops | New cases (exempt) |', '|---|---:|---:|---:|---:|---:|')
  for (const row of areas) lines.push(`| ${row.area} | ${rate(row.base)} | ${rate(row.head)} | ${signed(row.head.pass - row.base.pass)} | ${row.drops} | ${row.exempt} |`)
  if (drops.length) lines.push('', `Drops (a case that passes on main and not here): ${list(drops)}.`)
  if (improved.length) lines.push('', `Newly passing: ${list(improved)}.`)
  if (exempt.length) lines.push('', `New or changed carve cases that do not pass yet, exempt until ported: ${list(exempt)}.`)
  if (result.caseSetChanged) lines.push('', 'The case set differs between the two replays, so catalog rows are reported, not gated.')
  return lines.join('\n') + '\n'
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3)
  const [base, head, engine] = [option('base'), option('head'), option('engine')]
  if (!base || !head || !['js', 'php', 'rs'].includes(engine)) throw new Error('usage: conformance-ratchet.mjs --base=<file> --head=<file> --engine=js|php|rs [--markdown=<file>] [--json=<file>]')
  const result = ratchet(JSON.parse(readFileSync(resolve(base), 'utf8')), JSON.parse(readFileSync(resolve(head), 'utf8')), engine)
  const text = markdown(result)
  if (option('markdown')) writeFileSync(resolve(option('markdown')), text)
  if (option('json')) writeFileSync(resolve(option('json')), JSON.stringify(result, null, 2) + '\n')
  console.log(text)
  if (result.drops.length) process.exitCode = 1
}
