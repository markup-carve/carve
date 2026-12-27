#!/usr/bin/env node
// Report of the engine conformance gates (.github/workflows/engine-gates.yml), read from $GATES:
// ratchet.md (conformance-ratchet.mjs) and sweep.md (sweep-corpus.mjs check), plus their .json when written.
//   summary   write report.md and verdict.txt, append the report to $GITHUB_STEP_SUMMARY
//             (RATCHET_OUTCOME, SWEEP_OUTCOME: the step outcomes)
//   pr-body   replace the marked block at the end of the PR body (PR, REPO, GH_TOKEN); never posts a comment.
//             Runs in its own job on the downloaded artifact, so no engine build shares the write token.
//   failures  print every dropped ratchet case and new sweep difference, for the failure log
// The gates job checks carve out at the commit of the stored main replay, which can predate this script and the
// .json outputs, so the verdict reads the markdown headings and the failure list falls back to the markdown.
import { readFileSync, writeFileSync, appendFileSync, existsSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const start = '<!-- conformance-gates:start -->'
export const end = '<!-- conformance-gates:end -->'
// GitHub caps a PR body at 65,536 characters; the report gets what the author's text leaves.
const bodyLimit = 65536
const maxReport = 40000

const heading = (md, title) => md?.match(new RegExp(`^## ${title}: (.+)$`, 'm'))?.[1]

export function verdict({ engine, isPr, ratchet = {}, sweep = {} }) {
  const gates = [...(isPr ? [['ratchet', 'Conformance ratchet', ratchet]] : []), ['sweep corpus', 'Sweep corpus', sweep]]
  const parts = gates.map(([name, title, gate]) => {
    const text = heading(gate.md, title)
    return text ? `${name} ${text}` : `${name} did not run`
  })
  const red = gates.some(([, title, gate]) => gate.outcome === 'failure' || !heading(gate.md, title))
  return `${red ? 'failed' : 'passed'} for carve-${engine}: ${parts.join(', ')}`
}

export function block(line, report, budget = maxReport) {
  const cut = '\n\n(cut; the full report is in the job summary)'
  const limit = Math.max(0, Math.min(maxReport, budget))
  const text = report.length > limit ? `${report.slice(0, Math.max(0, limit - cut.length))}${cut}` : report
  return `${start}\n<details><summary>Conformance gates: ${line}</summary>\n\n${text.trim()}\n\n</details>\n${end}`
}

// Replace the block between the markers, or append it; text outside the markers is kept as it is.
export function withBlock(body, next) {
  const text = body ?? ''
  const i = text.indexOf(start)
  const j = i < 0 ? -1 : text.indexOf(end, i)
  if (i >= 0 && j >= 0) return text.slice(0, i) + next + text.slice(j + end.length)
  return text.trimEnd() ? `${text.trimEnd()}\n\n${next}\n` : `${next}\n`
}

// The block sized to fit next to the body's text outside the markers.
export function fittedBlock(body, line, report) {
  const outside = withBlock(body, `${start}${end}`).length
  const frame = block(line, '', 0).length
  return block(line, report, bodyLimit - outside - frame - 100)
}

export function failureLines({ ratchet = {}, sweep = {} }) {
  const lines = []
  if (ratchet.json) for (const d of ratchet.json.drops) lines.push(`ratchet drop (${d.area}): ${d.key} ${d.old} -> ${d.now ?? 'fail'}`)
  else {
    const row = ratchet.md?.split('\n').find(l => l.startsWith('Drops ('))
    for (const m of row?.matchAll(/`([^`]+)` \(([^)]+)\)/g) ?? []) lines.push(`ratchet drop: ${m[1]} ${m[2]}`)
    if (row && / and \d+ more\.$/.test(row)) lines.push(`ratchet: ${row.match(/and \d+ more/)[0]} in ratchet.md of the job artifact`)
  }
  if (sweep.json) for (const row of sweep.json.unexpected) lines.push(`sweep corpus difference: ${row.id}${row.error ? ` (error ${row.error})` : ''}`)
  // Without sweep.json (a stored replay's carve commit from before it) the markdown lists 25; the artifact has all.
  else for (const m of sweep.md?.matchAll(/^- (`[^`]+`.*|and \d+ more.*)$/gm) ?? []) lines.push(`sweep corpus difference: ${m[1]}`)
  return lines
}

const readJson = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
const readText = file => existsSync(file) ? readFileSync(file, 'utf8') : ''

function load(gates) {
  const gate = (name, outcome) => ({ md: readText(resolve(gates, `${name}.md`)), json: readJson(resolve(gates, `${name}.json`)), outcome })
  return { ratchet: gate('ratchet', process.env.RATCHET_OUTCOME), sweep: gate('sweep', process.env.SWEEP_OUTCOME) }
}

async function api(path, init = {}) {
  const res = await fetch(`${process.env.GITHUB_API_URL ?? 'https://api.github.com'}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json', 'content-type': 'application/json' },
  })
  if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path}: ${res.status} ${(await res.text()).slice(0, 300)}`)
  return res.json()
}

async function main() {
  const [command] = process.argv.slice(2)
  const gates = process.env.GATES
  if (!gates) throw new Error('engine-gates-report: GATES is not set')
  const { ratchet, sweep } = load(gates)
  if (command === 'summary') {
    const line = verdict({ engine: process.env.ENGINE, isPr: process.env.IS_PR === 'true', ratchet, sweep })
    const report = [ratchet.md, sweep.md].filter(Boolean).join('\n')
    writeFileSync(resolve(gates, 'verdict.txt'), `${line}\n`)
    writeFileSync(resolve(gates, 'report.md'), report)
    const text = `## Conformance gates: ${line}\n\n${report}`
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text)
    console.log(text)
  } else if (command === 'pr-body') {
    const { PR: pr, REPO: repo } = process.env
    if (!pr || !repo) throw new Error('engine-gates-report: PR and REPO are required')
    const line = readText(resolve(gates, 'verdict.txt')).trim() || `did not finish for carve-${process.env.ENGINE}; see the job log`
    const report = readText(resolve(gates, 'report.md')) || 'No report: the gates job stopped before it wrote one.'
    try {
      // Read the live body right before the write so edits made while the gates ran are kept.
      const { body, head } = await api(`/repos/${repo}/pulls/${pr}`)
      // A newer push has its own run; an older run finishing late must not overwrite that report.
      if (process.env.HEAD_SHA && head?.sha !== process.env.HEAD_SHA) return console.log(`engine-gates-report: ${repo}#${pr} moved to ${head?.sha}; this run's report stays in the job summary`)
      const updated = withBlock(body, fittedBlock(body, line, report))
      if (updated === body) return console.log('engine-gates-report: the PR body already holds this report')
      if (updated.length > bodyLimit) return console.log('::warning::the PR body leaves no room for the conformance gates report; see the job summary')
      await api(`/repos/${repo}/pulls/${pr}`, { method: 'PATCH', body: JSON.stringify({ body: updated }) })
      console.log(`engine-gates-report: report written to the end of ${repo}#${pr}`)
    } catch (error) {
      // A fork PR gets a read-only token; the job summary still has the report.
      console.log(`::warning::conformance gates report not written to the PR body (${error.message}); see the job summary`)
    }
  } else if (command === 'failures') {
    for (const l of failureLines({ ratchet, sweep })) console.log(l)
    console.log(`::error::conformance gates ${readText(resolve(gates, 'verdict.txt')).trim() || 'failed'}; full report in the job summary`)
  } else throw new Error('usage: engine-gates-report.mjs summary | pr-body | failures')
}

// The check of lib/is-main.mjs, repeated because engine-gates.yml checks out only this file.
const entry = process.argv[1]
if (entry && existsSync(entry) && realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url))) await main()
