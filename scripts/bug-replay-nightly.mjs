#!/usr/bin/env node
// Replay historical inputs against current 0.2 engine heads. This is independent of readiness.
import { spawnSync, execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (name, fallback) => process.argv.find(x => x.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback
const engines = arg('engine', 'js,php,rs').split(',')
const limit = Number(arg('limit', 'Infinity'))
const batchSize = Number(arg('batch', '25'))
const reportPath = arg('report', '')
const knownPath = resolve(root, 'tests/bug-replay/known-failures.json')
const known = JSON.parse(readFileSync(knownPath, 'utf8'))
if (!Array.isArray(known) || known.some(row => !['js', 'php', 'rs'].includes(row.engine)
  || typeof row.id !== 'string' || typeof row.check !== 'string' || !/^[\w-]+\/[\w-]+#\d+$/.test(row.ticket))) {
  throw Error('every known failure must name an engine, source ID, check, and cause ticket')
}
const knownKeys = new Set(known.map(row => `${row.engine}/${row.id}/${row.check}`))
if (knownKeys.size !== known.length) throw Error('duplicate known failure key')
if (!engines.length || engines.some(x => !['js', 'php', 'rs'].includes(x)) || batchSize < 1 || !Number.isInteger(batchSize)) throw Error('invalid engine or batch')

const jsDir = resolve(process.env.CARVE_JS_DIR ?? join(root, 'engines/carve-js'))
const phpDir = resolve(process.env.CARVE_PHP_DIR ?? join(root, 'engines/carve-php'))
const rsDir = resolve(process.env.CARVE_RS_DIR ?? join(root, 'engines/carve-rs'))
const rsBin = resolve(process.env.CARVE_RS_READINESS_BIN ?? join(root, '.cargo-next2-target/release/carve-next2-readiness'))
const commands = {
  js: ['node', [join(root, 'scripts/lib/fuzz-nightly-js.mjs')], { CARVE_JS_DIR: jsDir }],
  php: ['php', ['-d', 'memory_limit=4G', join(root, 'scripts/lib/fuzz-nightly-php.php')], { CARVE_PHP_DIR: phpDir }],
  rs: [rsBin, [], {}],
}
for (const engine of engines) {
  const needed = engine === 'js' ? join(jsDir, 'dist/index.js') : engine === 'php' ? join(phpDir, 'vendor/autoload.php') : rsBin
  if (!existsSync(needed)) throw Error(`${engine} is not built: ${needed}`)
}

function upgradeSources() {
  const out = []
  for (const name of readdirSync(join(root, 'tests/upgrade-replay/pack')).filter(n => n.endsWith('.json')).sort()) {
    for (const row of JSON.parse(readFileSync(join(root, 'tests/upgrade-replay/pack', name), 'utf8'))) {
      if (typeof row.source === 'string') out.push({ id: `pack/${name}/${row.id}`, text: row.source })
    }
  }
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.name.endsWith('.md')) {
        let n = 0
        for (const match of readFileSync(path, 'utf8').matchAll(/^```(?:carve|crv)\s*\n([\s\S]*?)^```\s*$/gm)) {
          out.push({ id: `example/${relative(root, path)}/${++n}`, text: match[1] })
        }
      }
    }
  }
  walk(join(root, 'tests/upgrade-replay/examples'))
  return out
}

const seeds = JSON.parse(readFileSync(join(root, 'tests/bug-replay/inputs.json'), 'utf8'))
const inputs = [...seeds.map(x => ({ id: `bug/${x.id}`, text: x.text, tickets: x.tickets })), ...upgradeSources()].slice(0, limit)
if (!inputs.length || new Set(inputs.map(x => x.id)).size !== inputs.length) throw Error('empty or duplicate source IDs')
const heads = Object.fromEntries([['carve', root], ['js', jsDir], ['php', phpDir], ['rs', rsDir]].map(([name, path]) => [name, execFileSync('git', ['-C', path, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()]))
const resultFields = new Map(Object.entries(JSON.parse(readFileSync(join(root, 'spec/0.2/data/ast-results.json'), 'utf8')).nodes)
  .map(([type, fields]) => [type, new Set(fields.map(x => x.field))]))
function semantic(value) {
  if (Array.isArray(value)) return value.map(semantic)
  if (!value || typeof value !== 'object') return value
  const skip = resultFields.get(value.type)
  return Object.fromEntries(Object.entries(value).filter(([k]) => !['pos', 'segments', 'srcByteLength'].includes(k) && !skip?.has(k))
    .sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, semantic(v)]))
}
function treeKey(tree) {
  if (typeof tree === 'string') {
    try { tree = JSON.parse(tree) } catch { return null }
  }
  if (!tree || typeof tree !== 'object') return null
  const copy = semantic(tree)
  // C2-W-002 exempts reconstructed frontmatter fields.
  if (copy.metadata) delete copy.metadata.fields
  return JSON.stringify(copy)
}
function stable(value) {
  if (Array.isArray(value)) return value.map(stable)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([k]) => k !== 'ms').sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, stable(v)]))
  return value
}
const failure = []
function add(engine, row, check, detail) {
  failure.push({ engine, id: row.id, check, ticket: row.tickets?.[0], detail: String(detail).slice(0, 300) })
}
function invoke(engine, cases, timeout) {
  const [cmd, args, env] = commands[engine]
  const run = spawnSync(cmd, args, { input: JSON.stringify(cases), encoding: 'utf8', timeout, killSignal: 'SIGKILL', maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, ...env } })
  if (run.status === 0) {
    try {
      const answer = JSON.parse(run.stdout)
      if (Array.isArray(answer) && answer.length === cases.length) return { answer }
    } catch { /* malformed worker output is a failure */ }
  }
  return { error: run.error?.code === 'ETIMEDOUT' ? 'timeout' : `worker ${run.status ?? run.signal}: ${String(run.stderr ?? run.error ?? '').slice(-200)}` }
}
function runCases(engine, cases) {
  if (!cases.length) return []
  const run = invoke(engine, cases, 60_000 + 200 * cases.length)
  if (run.answer) return run.answer
  if (cases.length === 1) {
    const again = invoke(engine, cases, 15_000)
    return again.answer ?? [{ replayFailure: again.error }]
  }
  const mid = Math.floor(cases.length / 2)
  return [...runCases(engine, cases.slice(0, mid)), ...runCases(engine, cases.slice(mid))]
}
const kinds = ['parse', 'render', 'format', 'lint']
const losses = new Set(['structure-unspellable', 'field-unspellable', 'writer-refused'])
function checkBatch(engine, rows) {
  const cases = rows.flatMap(row => kinds.map(kind => ({ kind, input: row.text })))
  const first = runCases(engine, cases)
  const second = runCases(engine, cases)
  if (process.env.BUG_REPLAY_MUTATE === '1' && engine === engines[0] && rows[0].id === inputs[0].id) {
    second[0] = { ...second[0], tree: { type: 'deliberately-mutated' } }
  }
  const formatted = []
  const formattedRows = []
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const a = first.slice(i * 4, i * 4 + 4)
    const b = second.slice(i * 4, i * 4 + 4)
    for (let k = 0; k < 4; k++) {
      if (a[k]?.replayFailure) add(engine, row, 'worker', `${kinds[k]}: ${a[k].replayFailure}`)
      else if (a[k]?.unsupported) add(engine, row, 'unsupported', kinds[k])
      else if (a[k]?.accepted === false || a[k]?.error) {
        const name = String(a[k].error)
        if (!(/^Carve\w*Error$/.test(name) || (engine === 'php' && name.startsWith('MarkupCarve\\')))) add(engine, row, 'throw', `${kinds[k]}: ${name}`)
      }
      if (JSON.stringify(stable(a[k])) !== JSON.stringify(stable(b[k]))) add(engine, row, 'determinism', kinds[k])
    }
    const [parse, , format] = a
    if (typeof format?.carve !== 'string' || !parse?.tree || format.diagnostics?.some(x => losses.has(x.code))) continue
    formattedRows.push({ row, parse, format })
    formatted.push({ kind: 'parse', input: format.carve }, { kind: 'format', input: format.carve })
  }
  const again = runCases(engine, formatted)
  for (let i = 0; i < formattedRows.length; i++) {
    const { row, parse, format } = formattedRows[i]
    const parsed = again[i * 2], reformatted = again[i * 2 + 1]
    if (parsed?.replayFailure || reformatted?.replayFailure) add(engine, row, 'worker', `formatted: ${parsed?.replayFailure ?? reformatted?.replayFailure}`)
    else {
      if (format.carve !== reformatted.carve) add(engine, row, 'fmt-idempotent', JSON.stringify([format.carve, reformatted.carve]).slice(0, 200))
      if (treeKey(parse.tree) !== treeKey(parsed.tree)) add(engine, row, 'fmt-roundtrip', 'semantic tree changed')
    }
  }
}

console.log(`Replay ${inputs.length} inputs (${seeds.length} bug seeds, ${inputs.length - Math.min(seeds.length, inputs.length)} upgrade sources); heads ${JSON.stringify(heads)}`)
for (const engine of engines) {
  for (let start = 0; start < inputs.length; start += batchSize) {
    checkBatch(engine, inputs.slice(start, start + batchSize))
    if ((start + batchSize) % 500 < batchSize || start + batchSize >= inputs.length) console.log(`${engine}: ${Math.min(start + batchSize, inputs.length)}/${inputs.length}, findings ${failure.length}`)
  }
}
const unexpected = failure.filter(row => !knownKeys.has(`${row.engine}/${row.id}/${row.check}`))
const missing = known.filter(row => engines.includes(row.engine) && inputs.some(x => x.id === row.id) && !failure.some(x => x.engine === row.engine && x.id === row.id && x.check === row.check))
const report = { heads, inputs: inputs.length, failures: failure, unexpected, resolvedKnown: missing }
if (reportPath) writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n')
console.log(`Replay: ${failure.length} known or new failures, ${unexpected.length} unexpected, ${missing.length} resolved known`)
for (const row of unexpected.slice(0, 30)) console.error(`${row.engine} ${row.id} ${row.check}: ${row.detail}`)
if (unexpected.length) process.exitCode = 1
