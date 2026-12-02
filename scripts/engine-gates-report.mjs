#!/usr/bin/env node
// Report of the engine conformance gates (.github/workflows/engine-gates.yml), read from $GATES:
// ratchet.md/.json (conformance-ratchet.mjs) and sweep.md/.json (sweep-corpus.mjs check).
//   summary   write report.md and append it to $GITHUB_STEP_SUMMARY
//   pr-body   replace the marked block at the end of the PR body (PR, REPO, GH_TOKEN); never posts a comment.
//             Runs in its own job on the downloaded artifact, so no engine build shares the write token.
//   failures  print every dropped ratchet case and new sweep difference, for the failure log
import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const start = '<!-- conformance-gates:start -->'
export const end = '<!-- conformance-gates:end -->'
// GitHub caps a PR body at 65,536 characters; the report gets what the author's text leaves.
const bodyLimit = 65536
const maxReport = 40000

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export function verdict({ engine, ratchet, sweep, isPr }) {
  const parts = []
  if (isPr) parts.push(ratchet ? (ratchet.drops.length ? plural(ratchet.drops.length, 'drop') : 'no drops') : 'ratchet did not run')
  parts.push(sweep ? (sweep.unexpected.length ? `${plural(sweep.unexpected.length, 'new sweep difference')}` : 'no new sweep differences') : 'sweep corpus did not run')
  const red = (isPr && (!ratchet || ratchet.drops.length)) || !sweep || sweep.unexpected.length
  return `${red ? 'failed' : 'passed'} for carve-${engine}: ${parts.join(', ')}`
}

export function block(line, report, budget = maxReport) {
  const cut = '\n\n(cut; the full report is in the job summary)'
  const limit = Math.max(0, Math.min(maxReport, budget))
  const text = report.length > limit ? `${report.slice(0, Math.max(0, limit - cut.length))}${cut}` : report
  return `${start}\n<details><summary>Conformance gates: ${line}</summary>\n\n${text.trim()}\n\n</details>\n${end}`
}

// The block sized to fit next to the body's text outside the markers.
export function fittedBlock(body, line, report) {
  const outside = withBlock(body, `${start}${end}`).length
  const frame = block(line, '', 0).length
  return block(line, report, bodyLimit - outside - frame - 100)
}

// Replace the block between the markers, or append it; text outside the markers is kept as it is.
export function withBlock(body, next) {
  const text = body ?? ''
  const i = text.indexOf(start)
  const j = i < 0 ? -1 : text.indexOf(end, i)
  if (i >= 0 && j >= 0) return text.slice(0, i) + next + text.slice(j + end.length)
  return text.trimEnd() ? `${text.trimEnd()}\n\n${next}\n` : `${next}\n`
}

export function failureLines({ ratchet, sweep }) {
  const lines = []
  for (const d of ratchet?.drops ?? []) lines.push(`ratchet drop (${d.area}): ${d.key} ${d.old} -> ${d.now ?? 'fail'}`)
  for (const row of sweep?.unexpected ?? []) lines.push(`sweep corpus difference: ${row.id}${row.error ? ` (error ${row.error})` : ''}`)
  return lines
}

const readJson = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
const readText = file => existsSync(file) ? readFileSync(file, 'utf8') : ''

function load(gates) {
  return {
    ratchet: readJson(resolve(gates, 'ratchet.json')),
    sweep: readJson(resolve(gates, 'sweep.json')),
    report: ['ratchet.md', 'sweep.md'].map(f => readText(resolve(gates, f))).filter(Boolean).join('\n'),
  }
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
  const engine = process.env.ENGINE
  const isPr = process.env.IS_PR === 'true'
  const { ratchet, sweep, report } = load(gates)
  const line = verdict({ engine, ratchet, sweep, isPr })
  if (command === 'summary') {
    const text = `## Conformance gates: ${line}\n\n${report}`
    writeFileSync(resolve(gates, 'report.md'), text)
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text)
    console.log(text)
  } else if (command === 'pr-body') {
    const { PR: pr, REPO: repo } = process.env
    if (!pr || !repo) throw new Error('engine-gates-report: PR and REPO are required')
    try {
      // Read the live body right before the write so edits made while the gates ran are kept.
      const { body } = await api(`/repos/${repo}/pulls/${pr}`)
      const updated = withBlock(body, fittedBlock(body, line, report))
      if (updated === body) return console.log('engine-gates-report: the PR body already holds this report')
      await api(`/repos/${repo}/pulls/${pr}`, { method: 'PATCH', body: JSON.stringify({ body: updated }) })
      console.log(`engine-gates-report: report written to the end of ${repo}#${pr}`)
    } catch (error) {
      // A fork PR gets a read-only token; the job summary still has the report.
      console.log(`::warning::conformance gates report not written to the PR body (${error.message}); see the job summary`)
    }
  } else if (command === 'failures') {
    const lines = failureLines({ ratchet, sweep })
    for (const l of lines) console.log(l)
    console.log(`::error::conformance gates ${line}`)
  } else throw new Error('usage: engine-gates-report.mjs summary | pr-body | failures')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main()
