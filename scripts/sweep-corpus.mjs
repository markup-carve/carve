#!/usr/bin/env node
// Frozen sweep corpus (tests/sweep-corpus/): format, import and export cases from the discovery round A bundles,
// replayed through the readiness adapters (next2-readiness.mjs --corpus=<file>).
//
//   cases  [--sample=N] --out=<file> [--parts=N]  write the corpus (or its fixed sample) as readiness cases, split
//                                                 into <file>-0.json ... with --parts
//   check  --report=<file>[,<file>...] --engine=e [--sample=N] [--markdown=<file>]
//                                                 fail on a case that is not allowed to differ; list stale allow entries
//   candidates --fmt=<dir> --import=<dir> --export=<dir> --out=<file>
//                                                 every bundle case, expected = the bundle's carve-js output
//   freeze --candidates=<file> --report=<file> --fmt=<dir> --import=<dir> --export=<dir>
//                                                 keep cases the three engine mains agree on, or where one engine differs
//                                                 under a ticket the bundle names; write corpus, allow list and manifest
//   accept --report=<file>[,<file>...] --ticket=<repo#N>
//                                                 a ruled change carve-js main implements: the carve-js output of every
//                                                 case the carve-js report lists becomes its expected output
//   allow  --report=<file>[,<file>...] --engine=e --ticket=<repo#N>
//                                                 every unallowed difference in the report goes on the allow list
//   prune  --report=<file>[,<file>...] --engine=e
//                                                 drop the allow entries of cases the full replay of e now matches
//   scope  --repo=carve|js|php|rs --base=<ref> [--dir=<checkout>]
//                                                 print `all` when the changes since <ref> touch the writer, its
//                                                 escape data or the conformance expectations, else `sample`
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { resolve, dirname, basename } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { isMain } from './lib/is-main.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dir = resolve(root, 'tests/sweep-corpus')
const corpusFile = resolve(dir, 'corpus.jsonl.gz')
const allowFile = resolve(dir, 'allow.json')
const manifestFile = resolve(dir, 'manifest.json')
export const engines = ['js', 'php', 'rs']
export const defaultSample = 2000
// Larger sources are left to the bench and the readiness corpus; they would dominate the per-PR replay.
const maxInputBytes = 32 * 1024

// Each engine keeps its copy of the writer spec data under its own prefixes.
const engineSpecData = (conformance, data, trees) => [
  new RegExp(`^${conformance}writer-escape-`),
  new RegExp(`^${data}(schemas/)?(escape-contexts|writer-repairs)\\.`),
  new RegExp(`^${trees}examples-writer\\.json$`)
]
// Pull requests that change these paths replay the whole corpus, not the sample (docs/conformance.md).
export const fullReplayPaths = {
  // A carve pull request replays each engine's main, which holds its own copy of the spec: only what the replay itself
  // reads can move the result. Clauses and conformance cases take effect in the engine pull request that ports them.
  carve: [
    /^spec\/0\.2\/data\/lint-rules\.json$/,
    /^tests\/sweep-corpus\//,
    /^scripts\/(sweep-corpus\.mjs|engine-gates\.sh|clause-cases\.mjs|writer-escape-divergence\.mjs|next2-readiness[^/]*)$/,
    /^scripts\/next2-readiness-rs\//,
    /^\.github\/workflows\/(sweep-corpus|engine-gates)\.yml$/
  ],
  // carve-js pins the spec as a submodule; its data/ copies are generated from it.
  js: [/^src\/(write[-.]|format\.ts$|export\/)/, /^scripts\/generate-writer-tables\.ts$/, /^spec$/, ...engineSpecData('data/conformance/', 'data/', 'data/trees/')],
  php: [/^src\/(Writer|Export)\//, /^src\/Output\/CarveWriter\.php$/, /^src\/Generated\/WriterTables\.php$/, /^scripts\/(WriterTableGenerator|writer-gates)\.php$/, ...engineSpecData('spec/conformance/', 'spec/data/', 'spec/trees/')],
  rs: [/^src\/(write(\/|\.rs$)|export\/)/, /^src\/api\/(writer|writing)\.rs$/, /^src\/canonical_speller\.rs$/, ...engineSpecData('spec-conformance/', 'spec-data/', 'spec-trees/')]
}
export function fullReplayFiles(repo, files) {
  const paths = fullReplayPaths[repo]
  if (!paths) throw new Error(`sweep-corpus: --repo must be ${Object.keys(fullReplayPaths).join(', ')}, got ${repo}`)
  return files.filter(file => paths.some(re => re.test(file)))
}

const jsonl = path => readFileSync(path, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line))
const byId = rows => new Map(rows.map(row => [row.id, row]))

export function loadCorpus(file = corpusFile) {
  return gunzipSync(readFileSync(file)).toString('utf8').split('\n').filter(Boolean).map(line => JSON.parse(line))
}

// A fixed sample: the cases with the lowest id hash. The same ids every run, spread over every surface.
const rank = id => createHash('sha256').update(id).digest('hex')
export function sample(cases, n) {
  if (!Number.isFinite(n) || n >= cases.length) return cases
  const keep = new Set(cases.map(c => c.id).sort((a, b) => rank(a).localeCompare(rank(b))).slice(0, n))
  return cases.filter(c => keep.has(c.id))
}

const surfaceOf = id => id.split('/')[0]

export function check({ report, engine, allow, cases, pending = {} }) {
  const failing = report.failures?.[engine]
  if (!failing) throw new Error(`sweep-corpus: the report has no ${engine} results`)
  const allowed = allow[engine] ?? {}
  const pendingIds = new Set(pending[engine] ?? [])
  const ids = new Set(cases.map(c => c.id))
  const unexpected = [], known = [], stale = []
  for (const [id, row] of Object.entries(failing)) (allowed[id] ? known : unexpected).push({ id, ticket: allowed[id], ...row })
  for (const [id, ticket] of Object.entries(allowed)) if (ids.has(id) && !failing[id] && !pendingIds.has(id)) stale.push({ id, ticket })
  return { engine, cases: cases.length, unexpected, known, stale }
}

const preview = value => value === undefined ? '(none)' : JSON.stringify(value.length > 160 ? `${value.slice(0, 160)}...` : value)
export function markdown(result, sampled) {
  const { engine, unexpected, known, stale } = result
  const lines = [`## Sweep corpus: ${unexpected.length ? `${unexpected.length} new difference${unexpected.length === 1 ? '' : 's'}` : 'no new differences'}`, '']
  lines.push(`carve-${engine} replayed ${result.cases} ${sampled ? 'sampled ' : ''}frozen sweep cases (\`tests/sweep-corpus\` in carve); ${known.length} known differences on the allow list.`)
  const bySurface = rows => Object.entries(Object.groupBy(rows, row => surfaceOf(row.id))).map(([s, list]) => `${s} ${list.length}`).join(', ')
  if (unexpected.length) {
    lines.push('', `Cases that matched when frozen and differ now (${bySurface(unexpected)}):`, '')
    for (const row of unexpected.slice(0, 25)) lines.push(`- \`${row.id}\`: ${row.error ? `error ${row.error}` : `got ${preview(row.carve ?? row.output)}`}`)
    if (unexpected.length > 25) lines.push(`- and ${unexpected.length - 25} more in the job artifact`)
  }
  if (stale.length) lines.push('', `Allowed differences that now match; drop them from \`tests/sweep-corpus/allow.json\`: ${stale.map(row => `\`${row.id}\` (${row.ticket})`).join(', ')}.`)
  return lines.join('\n') + '\n'
}

// ---- building the corpus from the round A bundles ----

function candidates({ fmt, import: imp, export: exp }) {
  const out = []
  const add = c => { if (Buffer.byteLength(c.input) <= maxInputBytes) out.push(c) }
  const fmtJs = byId(jsonl(resolve(fmt, 'results/js02.jsonl')))
  for (const row of jsonl(resolve(fmt, 'expected.jsonl'))) {
    const js = fmtJs.get(row.id)
    if (typeof row.carve === 'string' && typeof js?.output === 'string') add({ id: `format/${row.id}`, kind: 'format', input: row.carve, expected: { carve: js.output } })
  }
  const importJs = new Map([...jsonl(resolve(imp, 'js02.jsonl')), ...jsonl(resolve(imp, 'shared-html-js02.jsonl'))].map(row => [row.id, row]))
  const importCases = [...jsonl(resolve(imp, 'cases.jsonl')).filter(row => ['generated', 'shared-bench-native'].includes(row.group)), ...jsonl(resolve(imp, 'shared-html.jsonl'))]
  for (const row of importCases) {
    const js = importJs.get(row.id)
    if (typeof js?.output !== 'string') continue
    add({ id: `import/${row.id}`, kind: 'import', importFormat: row.format, input: row.source, options: row.adapter ? { adapter: row.adapter } : {}, expected: { carve: js.output } })
  }
  for (const file of ['expected.jsonl', 'shared-expected.jsonl']) for (const row of jsonl(resolve(exp, file))) {
    for (const [to, output] of Object.entries(row.expected ?? {})) {
      if (typeof output === 'string' && typeof row.carve === 'string') add({ id: `export-${to}/${row.id}`, kind: 'export', to, input: row.carve, options: {}, expected: { output } })
    }
  }
  return out
}

const ticketPattern = /\bcarve(?:-js|-php|-rs)?#\d+\b/g
const engineOf = name => name.startsWith('js') ? 'js' : name.startsWith('php') ? 'php' : name.startsWith('rs') ? 'rs' : null

// (surface/id, engine) -> ticket named by the bundle's cause indexes for a 0.2 difference of that engine.
function bundleTickets({ fmt, import: imp, export: exp }) {
  const tickets = new Map()
  const note = (id, engine, text) => {
    // Only a ticket of the engine's own repository or of carve explains that engine's difference.
    const found = (String(text ?? '').match(ticketPattern) ?? []).find(t => t.startsWith(`carve-${engine}#`) || t.startsWith('carve#'))
    if (found && engine && !tickets.has(`${id}|${engine}`)) tickets.set(`${id}|${engine}`, found)
  }
  for (const row of jsonl(resolve(fmt, 'expected.jsonl'))) {
    const found = String(row.expected_status ?? '').match(ticketPattern)
    if (found) for (const engine of ['php', 'rs']) if (found[0].startsWith(`carve-${engine}#`) || found[0].startsWith('carve#')) note(`format/${row.id}`, engine, found[0])
  }
  for (const row of jsonl(resolve(imp, 'primary-difference-index.jsonl'))) {
    const [a, b] = String(row.pair).split('/')
    if (engineOf(a) === 'js' && !/01$/.test(b)) note(`import/${row.id}`, engineOf(b), row.causes)
  }
  for (const row of jsonl(resolve(imp, 'shared-html-cause-index.jsonl'))) {
    for (const [name, cause] of Object.entries(typeof row.causes === 'object' ? row.causes : {})) note(`import/${row.id}`, engineOf(name), cause)
  }
  for (const file of ['differences.jsonl', 'shared-differences.jsonl']) for (const row of jsonl(resolve(exp, file))) {
    const [a, b] = String(row.pair).split(':')
    if (engineOf(a) === 'js' && /02/.test(b)) note(`export-${row.to}/${row.id}`, engineOf(b), row.cause)
  }
  return tickets
}

function freeze({ candidates: file, report: reportFile, ...bundles }) {
  const cases = JSON.parse(readFileSync(file, 'utf8'))
  const report = JSON.parse(readFileSync(reportFile, 'utf8'))
  const tickets = bundleTickets(bundles)
  const actual = (engine, c) => {
    const row = report.failures[engine][c.id]
    if (!row) return { value: c.expected.carve ?? c.expected.output }
    return row.error !== undefined ? { error: row.error } : { value: row.carve ?? row.output }
  }
  const corpus = [], allow = { js: {}, php: {}, rs: {} }
  const excluded = { error: 0, jsDiffers: 0, noTicket: 0, split: 0 }
  for (const c of cases) {
    const got = Object.fromEntries(engines.map(engine => [engine, actual(engine, c)]))
    if (got.js.error !== undefined || typeof got.js.value !== 'string') { excluded.error++; continue }
    const differs = ['php', 'rs'].filter(engine => got[engine].value !== got.js.value)
    const expected = c.kind === 'export' ? { output: got.js.value } : { carve: got.js.value }
    if (differs.length === 0) { corpus.push({ ...c, expected }); continue }
    if (differs.length === 2) { excluded[got.php.value === got.rs.value && got.php.value !== undefined ? 'jsDiffers' : 'split']++; continue }
    const ticket = tickets.get(`${c.id}|${differs[0]}`)
    if (!ticket) { excluded.noTicket++; continue }
    corpus.push({ ...c, expected })
    allow[differs[0]][c.id] = ticket
  }
  corpus.sort((a, b) => a.id.split('/').slice(1).join('/').localeCompare(b.id.split('/').slice(1).join('/')) || a.id.localeCompare(b.id))
  mkdirSync(dir, { recursive: true })
  writeCorpus(corpus)
  writeAllow(allow)
  const surfaces = Object.fromEntries(Object.entries(Object.groupBy(corpus, c => surfaceOf(c.id))).map(([s, rows]) => [s, rows.length]))
  const manifest = { frozen: new Date().toISOString().slice(0, 10), bundles: ['sweep-fmt-2026-12-01', 'sweep-import-2026-12-01', 'sweep-export-2026-12-01'], engineHeads: report.engineHeads, maxInputBytes, candidates: cases.length, cases: corpus.length, surfaces, excluded, allowed: Object.fromEntries(Object.entries(allow).map(([e, rows]) => [e, Object.keys(rows).length])), sample: defaultSample }
  writeFileSync(resolve(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  return manifest
}

function writeCorpus(corpus) {
  writeFileSync(corpusFile, gzipSync(corpus.map(c => JSON.stringify(c)).join('\n') + '\n', { level: 9 }))
}
function writeAllow(allow) {
  const sorted = Object.fromEntries(Object.entries(allow).map(([engine, rows]) => [engine, Object.fromEntries(Object.entries(rows).sort(([a], [b]) => a.localeCompare(b)))]))
  writeFileSync(allowFile, JSON.stringify(sorted, null, 2) + '\n')
}
const readFailures = (files, engine) => {
  const reports = files.split(',').map(file => JSON.parse(readFileSync(resolve(file), 'utf8')))
  if (reports.some(r => !r.failures?.[engine])) throw new Error(`sweep-corpus: a report has no ${engine} results`)
  return { failures: Object.assign({}, ...reports.map(r => r.failures[engine])), cases: reports.reduce((n, r) => n + (r.cases ?? 0), 0) }
}
const ticketOption = ticket => {
  if (!/^carve(?:-js|-php|-rs)?#\d+$/.test(ticket ?? '')) throw new Error('sweep-corpus: --ticket=<carve|carve-js|carve-php|carve-rs>#N is required')
  return ticket
}
const updateManifest = change => {
  const file = resolve(dir, 'manifest.json')
  const manifest = JSON.parse(readFileSync(file, 'utf8'))
  writeFileSync(file, JSON.stringify(change(manifest), null, 2) + '\n')
}

// The frozen expected output moves only with a ruled change carve-js main already implements.
export function accept({ corpus, failures, ticket }) {
  const changed = []
  const next = corpus.map(c => {
    const row = failures[c.id]
    if (!row) return c
    if (row.error !== undefined) throw new Error(`sweep-corpus: ${c.id} fails with ${row.error}; an error is not an expected output`)
    const value = c.kind === 'export' ? row.output : row.carve
    if (typeof value !== 'string') throw new Error(`sweep-corpus: ${c.id} has no output in the report`)
    changed.push(c.id)
    return { ...c, expected: c.kind === 'export' ? { output: value } : { carve: value } }
  })
  const ids = new Set(corpus.map(c => c.id))
  const unknown = Object.keys(failures).filter(id => !ids.has(id))
  if (unknown.length) throw new Error(`sweep-corpus: the report names cases outside the corpus: ${unknown.slice(0, 5).join(', ')}`)
  return { corpus: next, changed, ticket }
}

export function allowDifferences({ allow, failures, engine, ticket, corpus }) {
  const ids = new Set(corpus.map(c => c.id))
  const unknown = Object.keys(failures).filter(id => !ids.has(id))
  if (unknown.length) throw new Error(`sweep-corpus: the report names cases outside the corpus: ${unknown.slice(0, 5).join(', ')}`)
  const added = Object.keys(failures).filter(id => !allow[engine]?.[id])
  return { allow: { ...allow, [engine]: { ...allow[engine], ...Object.fromEntries(added.map(id => [id, ticket])) } }, added }
}

export function pruneAllow({ allow, failures, engine, corpus, pending = {} }) {
  const { stale } = check({ report: { failures: { [engine]: failures } }, engine, allow, cases: corpus, pending })
  const dropped = new Set(stale.map(row => row.id))
  const rows = Object.fromEntries(Object.entries(allow[engine] ?? {}).filter(([id]) => !dropped.has(id)))
  return { allow: { ...allow, [engine]: rows }, stale }
}

if (isMain(import.meta.url)) {
  const [command] = process.argv.slice(2)
  const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3)
  const n = option('sample') === undefined ? Infinity : Number(option('sample') || defaultSample)
  const bundles = { fmt: option('fmt'), import: option('import'), export: option('export') }
  if (command === 'cases') {
    const picked = sample(loadCorpus(), n).map(c => ({ ...c, area: 'sweep' }))
    const parts = Number(option('parts') ?? 0)
    if (parts > 0) {
      const size = Math.ceil(picked.length / parts)
      for (let i = 0; i < parts; i++) writeFileSync(resolve(`${option('out')}-${i}.json`), JSON.stringify(picked.slice(i * size, (i + 1) * size)))
    } else writeFileSync(resolve(option('out')), JSON.stringify(picked))
    console.log(`sweep-corpus: ${picked.length} cases written to ${option('out')}${parts ? ` in ${parts} parts` : ''}`)
  } else if (command === 'scope') {
    const base = option('base')
    if (!base) throw new Error('sweep-corpus: scope needs --base=<ref>')
    const files = execFileSync('git', ['-C', resolve(option('dir') ?? '.'), 'diff', '--name-only', base, 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean)
    const hits = fullReplayFiles(option('repo'), files)
    for (const file of hits.slice(0, 20)) console.error(`sweep-corpus: ${file} needs the full replay`)
    console.log(hits.length ? 'all' : 'sample')
  } else if (command === 'check') {
    const engine = option('engine')
    const cases = sample(loadCorpus(), n)
    const reports = option('report').split(',').map(file => JSON.parse(readFileSync(resolve(file), 'utf8')))
    const report = { failures: { [engine]: Object.assign({}, ...reports.map(r => r.failures?.[engine] ?? {})) } }
    if (reports.some(r => !r.failures?.[engine])) throw new Error(`sweep-corpus: a report has no ${engine} results`)
    const pending = JSON.parse(readFileSync(manifestFile, 'utf8')).pending ?? {}
    const result = check({ report, engine, allow: JSON.parse(readFileSync(allowFile, 'utf8')), cases, pending })
    const text = markdown(result, Number.isFinite(n))
    if (option('markdown')) writeFileSync(resolve(option('markdown')), text)
    if (option('json')) writeFileSync(resolve(option('json')), JSON.stringify(result, null, 2) + '\n')
    console.log(text)
    if (result.unexpected.length) process.exitCode = 1
  } else if (command === 'candidates') {
    const out = candidates(bundles)
    writeFileSync(resolve(option('out')), JSON.stringify(out.map(c => ({ ...c, area: 'sweep' }))))
    console.log(`sweep-corpus: ${out.length} candidates`)
  } else if (command === 'accept') {
    const ticket = ticketOption(option('ticket'))
    const corpus = loadCorpus()
    const { failures, cases } = readFailures(option('report'), 'js')
    // A sampled replay would leave the other changed cases on the old output.
    if (cases !== corpus.length) throw new Error(`sweep-corpus: accept needs a full replay (${corpus.length} cases), the reports cover ${cases}`)
    const result = accept({ corpus, failures, ticket })
    if (!result.changed.length) throw new Error('sweep-corpus: the carve-js replay matches the corpus; nothing to accept')
    writeCorpus(result.corpus)
    // The carve-js entries that let the implementing pull request through are settled now.
    const allow = JSON.parse(readFileSync(allowFile, 'utf8'))
    for (const id of result.changed) delete allow.js?.[id]
    writeAllow(allow)
    const changed = new Set(result.changed)
    updateManifest(m => ({
      ...m,
      accepted: [...(m.accepted ?? []), { ticket, cases: result.changed.length }],
      allowed: { ...m.allowed, js: Object.keys(allow.js ?? {}).length },
      pending: Object.fromEntries(Object.entries(m.pending ?? {}).map(([engine, ids]) => [engine, ids.filter(id => !changed.has(id))]))
    }))
    console.log(`sweep-corpus: ${result.changed.length} expected outputs moved to the carve-js output under ${ticket}`)
  } else if (command === 'allow') {
    const engine = option('engine')
    if (!engines.includes(engine)) throw new Error('sweep-corpus: --engine=js|php|rs is required')
    const ticket = ticketOption(option('ticket'))
    const result = allowDifferences({ allow: JSON.parse(readFileSync(allowFile, 'utf8')), failures: readFailures(option('report'), engine).failures, engine, ticket, corpus: loadCorpus() })
    writeAllow(result.allow)
    updateManifest(m => ({ ...m, allowed: { ...m.allowed, [engine]: Object.keys(result.allow[engine]).length } }))
    console.log(`sweep-corpus: ${result.added.length} ${engine} differences allowed under ${ticket}`)
  } else if (command === 'prune') {
    const engine = option('engine')
    if (!engines.includes(engine)) throw new Error('sweep-corpus: --engine=js|php|rs is required')
    const corpus = loadCorpus()
    const files = option('report').split(',')
    const { failures } = readFailures(files.join(','), engine)
    // A case the replay skipped looks fixed; every corpus case has to be in a replayed case file.
    // A downloaded artifact keeps the case files beside the reports, not at the runner's path.
    const caseFile = file => {
      const recorded = JSON.parse(readFileSync(resolve(file), 'utf8')).corpus
      const beside = resolve(dirname(resolve(file)), basename(recorded))
      return existsSync(beside) ? beside : recorded
    }
    // A case replayed against an older input or expected output (before an accept) proves nothing now.
    const key = ({ area, ...c }) => JSON.stringify(c)
    const replayed = new Map(files.flatMap(file => JSON.parse(readFileSync(caseFile(file), 'utf8')).map(c => [c.id, key(c)])))
    const missing = corpus.filter(c => replayed.get(c.id) !== key(c))
    if (missing.length) throw new Error(`sweep-corpus: prune needs a full replay of the current corpus, the reports skip or predate ${missing.length} cases (${missing[0].id}, ...)`)
    const pending = JSON.parse(readFileSync(manifestFile, 'utf8')).pending ?? {}
    const { allow, stale } = pruneAllow({ allow: JSON.parse(readFileSync(allowFile, 'utf8')), failures, engine, corpus, pending })
    writeAllow(allow)
    updateManifest(m => ({ ...m, allowed: { ...m.allowed, [engine]: Object.keys(allow[engine]).length } }))
    const byTicket = Object.entries(Object.groupBy(stale, row => row.ticket)).map(([t, rows]) => `${t} ${rows.length}`).join(', ')
    console.log(`sweep-corpus: ${stale.length} ${engine} allow entries dropped${byTicket ? ` (${byTicket})` : ''}`)
  } else if (command === 'freeze') {
    console.log(JSON.stringify(freeze({ candidates: option('candidates'), report: option('report'), ...bundles }), null, 2))
  } else throw new Error('usage: sweep-corpus.mjs cases|check|accept|allow|prune|candidates|freeze (see the header)')
}
