// Gives each differing compat:01 recorder row its own ledger anchor.
//
//   node scripts/compat-01-explain.mjs --results <out>/results.json --current ../carve-js
//                                      [--out <file>] [--write]
//
// Writes the proposals (default: removed-proposals.json beside the results).
// With --write it marks each proposed row `removed` with its anchor in the
// live carve-js ledger and lowers the open baseline. Rows no rule explains
// stay open.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DATA_DIR, serializeData } from './compat-01.mjs'
import { replayOptions } from './compat-01-runtime.mjs'
import { makeEngine, propose } from './compat-01-runtime/difference.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const KEY = (row) => JSON.stringify([row.file, row.test, row.input])

// Marks open rows with a unique identity; returns the patched ledger and the count.
export function applyProposals(data, proposals) {
  const counts = new Map()
  for (const row of data.rows) counts.set(KEY(row), (counts.get(KEY(row)) ?? 0) + 1)
  const refs = new Map(proposals.filter((p) => p.ref).map((p) => [KEY(p.row), p.ref]))
  let applied = 0
  const rows = data.rows.map((row) => {
    const ref = refs.get(KEY(row))
    if (!ref || row.status !== 'open' || counts.get(KEY(row)) !== 1) return row
    applied++
    return { ...row, status: 'removed', ref }
  })
  return { data: { ...data, baseline: { ...data.baseline, open: rows.filter((r) => r.status === 'open').length }, rows },
    applied }
}

function args(argv) {
  const config = { write: false }
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--write') config.write = true
    else if (['--results', '--current', '--out'].includes(argv[i])) config[argv[i].slice(2)] = argv[++i]
    else throw new Error(`unknown argument ${argv[i]}`)
  }
  if (!config.results || !config.current) throw new Error('--results and --current are required')
  return config
}

async function main() {
  const config = args(process.argv.slice(2))
  const results = JSON.parse(readFileSync(config.results, 'utf8'))
  const proposals = propose(results, await makeEngine(config.current), replayOptions)
  const out = config.out ?? join(dirname(config.results), 'removed-proposals.json')
  writeFileSync(out, `${JSON.stringify(proposals, null, 2)}\n`)
  const byRef = {}
  for (const { ref } of proposals) byRef[ref ?? 'open'] = (byRef[ref ?? 'open'] ?? 0) + 1
  let applied = null
  if (config.write) {
    const file = join(root, DATA_DIR, 'carve-js.json')
    const patched = applyProposals(JSON.parse(readFileSync(file, 'utf8')), proposals)
    writeFileSync(file, serializeData(patched.data))
    applied = patched.applied
  }
  console.log(JSON.stringify({ different: proposals.length, byRef, applied }, null, 2))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
