#!/usr/bin/env node
// Editor JSON host corpus (tests/editor-corpus/): ProseMirror documents as a Tiptap host saves them, run through
// each engine's editor bridge: save to Carve, load the saved source back, save again (carve#8044).
//
//   generate                       write tests/editor-corpus/cases.json from the seeds and their variants
//   run   --engine=js|php|rs [--out=<file>]
//                                  the engine's save, load, save of every case (adapter output)
//   check --engine=js|php|rs [--report=<file>] [--markdown=<file>]
//                                  fail on a case whose save differs from the frozen one, whose second save differs
//                                  from the first, or whose reloaded editor view lost text, marks or attributes,
//                                  unless known.json lists it under its bug ticket; fail on a listed case that passes
//   known --engine=e --ticket=<owner/repo#N> [--report=<file>]
//                                  list every new failure of e under the ticket that states its Expected result
//   freeze --reports=<js>,<php>,<rs>
//                                  write expected.json: the save, or the writer refusal, all three engines agree on
//
// The JS bridge is the Tiptap kit of carve-grammars (CARVE_GRAMMARS_DIR, a checkout of its main) on carve-js
// (CARVE_JS_DIR); PHP and Rust use their own bridges (CARVE_PHP_DIR; CARVE_EDITOR_RS_BIN or the build of
// scripts/editor-corpus-rs under CARGO_TARGET_DIR).
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isMain } from './lib/is-main.mjs'
import { generate } from './editor-corpus-cases.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dir = resolve(root, 'tests/editor-corpus')
const casesFile = resolve(dir, 'cases.json')
const expectedFile = resolve(dir, 'expected.json')
const knownFile = resolve(dir, 'known.json')
const engines = ['js', 'php', 'rs']

const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 1)}\n`)

// ---- adapters: every one answers { id, saved, reloaded, saved2, ignored } or { id, stage, error } per case, where
// stage names the step that threw: save, load or save2 ----

async function runJs(cases) {
  const kitDir = resolve(process.env.CARVE_GRAMMARS_DIR ?? resolve(root, 'engines/carve-grammars'))
  const jsDir = resolve(process.env.CARVE_JS_DIR ?? resolve(root, 'engines/carve-js'))
  const kit = await import(pathToFileURL(resolve(kitDir, 'tiptap/source.js')).href)
  const tree = await import(pathToFileURL(resolve(kitDir, 'tiptap/tree.js')).href)
  const engine = await import(pathToFileURL(resolve(jsDir, 'dist/index.js')).href)
  return cases.map(({ id, doc, mapping }) => {
    let stage = 'save'
    try {
      const options = { engine, mapping }
      const saved = kit.serializeToCarve(doc, options)
      const { ignored } = tree.proseMirrorToTreeWithOrigins(doc, { mapping })
      stage = 'load'
      const reloaded = kit.carveToProseMirror(saved, options)
      stage = 'save2'
      return { id, saved, reloaded, saved2: kit.serializeToCarve(reloaded, options), ignored }
    } catch (error) {
      const codes = Array.isArray(error?.diagnostics) ? ` (${error.diagnostics.map(d => d.code).join(', ')})` : ''
      return { id, stage, error: `${error?.message ?? error}${codes}` }
    }
  })
}

function runPhp(cases) {
  const phpDir = resolve(process.env.CARVE_PHP_DIR ?? resolve(root, 'engines/carve-php'))
  const out = execFileSync('php', ['-d', 'memory_limit=1G', resolve(root, 'scripts/editor-corpus-php.php'), phpDir], {
    input: JSON.stringify(cases), maxBuffer: 1 << 30
  })
  return JSON.parse(out.toString('utf8'))
}

function runRs(cases) {
  const bin = process.env.CARVE_EDITOR_RS_BIN
    ?? resolve(process.env.CARGO_TARGET_DIR ?? resolve(root, 'scripts/editor-corpus-rs/target'), 'debug/carve-editor-corpus')
  if (!existsSync(bin)) throw new Error(`editor-corpus: no Rust adapter at ${bin}; build scripts/editor-corpus-rs first`)
  return JSON.parse(execFileSync(bin, [], { input: JSON.stringify(cases), maxBuffer: 1 << 30 }).toString('utf8'))
}

export async function run(engine, cases) {
  if (engine === 'js') return runJs(cases)
  if (engine === 'php') return runPhp(cases)
  if (engine === 'rs') return runRs(cases)
  throw new Error(`editor-corpus: --engine must be ${engines.join(', ')}, got ${engine}`)
}

// ---- the editor view: what a user of the editor sees, without the bridge's own `carve` bookkeeping ----

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value)

// The schema defaults of the stock Tiptap extensions: the editor fills them in on load, so a missing one is no loss.
const cellDefaults = { colspan: 1, rowspan: 1 }
const defaults = { tableCell: cellDefaults, tableHeader: cellDefaults, orderedList: { start: 1 }, link: { target: '_blank', rel: 'noopener noreferrer nofollow' } }

/** Attributes without `carve`, null values and schema defaults, minus the attributes the save ignored. */
function viewAttrs(type, attrs, drop) {
  if (!isObject(attrs)) return undefined
  const out = {}
  for (const key of Object.keys(attrs).sort()) {
    if (key === 'carve' || attrs[key] === null || drop.has(key) || defaults[type]?.[key] === attrs[key]) continue
    out[key] = attrs[key]
  }
  return Object.keys(out).length ? out : undefined
}

function viewMarks(marks, path, ignored) {
  return (marks ?? []).map((mark, index) => {
    const attrs = viewAttrs(mark.type, mark.attrs, ignored.get(`${path}/marks/${index}`) ?? new Set())
    return attrs ? { type: mark.type, attrs } : { type: mark.type }
  })
}

/** The editor view of a node. Adjacent text with the same marks is one run, as ProseMirror itself merges it. */
export function view(node, ignored = new Map(), path = '') {
  if (node.type === 'text') return { type: 'text', text: node.text ?? '', marks: viewMarks(node.marks, path, ignored) }
  const out = { type: node.type }
  const attrs = viewAttrs(node.type, node.attrs, ignored.get(path) ?? new Set())
  if (attrs) out.attrs = attrs
  const marks = viewMarks(node.marks, path, ignored)
  if (marks.length) out.marks = marks
  if (Array.isArray(node.content)) {
    const content = []
    node.content.forEach((child, index) => {
      const item = view(child, ignored, `${path}/content/${index}`)
      // A figure's image or formula stands in a `paragraph` or, from the newer Tiptap kit, in a `carveMedia`.
      if (node.type === 'carveCaptioned' && index === 0 && item.type === 'carveMedia') item.type = 'paragraph'
      const last = content[content.length - 1]
      if (item.type === 'text' && last?.type === 'text' && JSON.stringify(last.marks) === JSON.stringify(item.marks)) last.text += item.text
      else content.push(item)
    })
    // An empty textblock and one without `content` are the same document.
    if (content.length) out.content = content
  }
  return out
}

export function textLength(node) {
  if (node.type === 'text') return [...(node.text ?? '')].length
  return (node.content ?? []).reduce((sum, child) => sum + textLength(child), 0)
}

/** Every mark type with the number of characters it covers. */
export function markCounts(node, out = {}) {
  if (node.type === 'text') for (const mark of node.marks ?? []) out[mark.type] = (out[mark.type] ?? 0) + [...(node.text ?? '')].length
  for (const child of node.content ?? []) markCounts(child, out)
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)))
}

const ignoredMap = list => {
  const out = new Map()
  for (const { path, attribute } of list) {
    if (!out.has(path)) out.set(path, new Set())
    out.get(path).add(attribute)
  }
  return out
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const ignoredOf = row => (row.ignored ?? []).map(({ path, type, attribute }) => ({ path, type, attribute }))

/** The writer diagnostics a refused first save names, as each engine spells them in its error; null otherwise. */
export function refusal(row) {
  if (row.stage !== 'save') return null
  const codes = [...new Set(String(row.error ?? '').match(/\b[a-z]+-unspellable\b/g) ?? [])].sort()
  return codes.length ? codes : null
}

/** The differences of one case's adapter row from its frozen expectation and from the round trip invariant. */
export function judge(input, row, expected) {
  if (expected?.refused) {
    if (same(refusal(row), expected.refused)) return []
    return [`refusal: expected the save to be refused with ${expected.refused.join(', ')}, got ${row.error ? `error ${row.error}` : JSON.stringify(row.saved)}`]
  }
  if (row.error) return [`error: ${row.error}`]
  const problems = []
  if (expected && row.saved !== expected.saved) problems.push(`save: got ${JSON.stringify(row.saved)}, frozen ${JSON.stringify(expected.saved)}`)
  if (row.saved2 !== row.saved) problems.push(`second save: got ${JSON.stringify(row.saved2)} after ${JSON.stringify(row.saved)}`)
  const ignored = ignoredOf(row)
  if (expected && !same(ignored, expected.ignored)) problems.push(`ignored attributes: got ${JSON.stringify(ignored)}, frozen ${JSON.stringify(expected.ignored)}`)
  const before = view(input.reload ?? input.doc, ignoredMap(ignored))
  const after = view(row.reloaded)
  if (textLength(after) !== textLength(input.doc)) problems.push(`text length: ${textLength(input.doc)} saved, ${textLength(after)} reloaded`)
  if (!same(markCounts(after), markCounts(input.doc))) problems.push(`marks: ${JSON.stringify(markCounts(input.doc))} saved, ${JSON.stringify(markCounts(after))} reloaded`)
  if (!same(before, after)) problems.push(`editor view: saved ${JSON.stringify(before)}, reloaded ${JSON.stringify(after)}`)
  return problems
}

/** Failing cases split into those known.json lists under a ticket and new ones; a listed case that passes is stale. */
export function check({ cases, rows, expected, known = {}, engine }) {
  const byId = new Map(rows.map(row => [row.id, row]))
  const listed = known[engine] ?? {}
  const unexpected = [], failingKnown = [], stale = []
  for (const input of cases) {
    const row = byId.get(input.id) ?? { id: input.id, error: 'no adapter answer' }
    const problems = expected[input.id] ? judge(input, row, expected[input.id]) : ['no frozen expectation']
    if (problems.length) (listed[input.id] ? failingKnown : unexpected).push({ id: input.id, ticket: listed[input.id], problems })
    else if (listed[input.id]) stale.push({ id: input.id, ticket: listed[input.id] })
  }
  return { engine, cases: cases.length, unexpected, known: failingKnown, stale }
}

function markdown({ engine, cases, unexpected, known, stale }) {
  const lines = [`## Editor corpus: ${unexpected.length ? `${unexpected.length} failing case${unexpected.length === 1 ? '' : 's'}` : 'no new failures'}`, '']
  lines.push(`carve-${engine} saved, loaded and saved again ${cases} editor documents (\`tests/editor-corpus\` in carve); ${known.length} known failures under their tickets in \`known.json\`.`)
  for (const { id, problems } of unexpected.slice(0, 40)) lines.push(`- \`${id}\`: ${problems.map(p => p.length > 300 ? `${p.slice(0, 300)}...` : p).join('; ')}`)
  if (unexpected.length > 40) lines.push(`- and ${unexpected.length - 40} more`)
  if (stale.length) lines.push('', `Known failures that now pass; drop them from \`tests/editor-corpus/known.json\`: ${stale.map(row => `\`${row.id}\` (${row.ticket})`).join(', ')}.`)
  return `${lines.join('\n')}\n`
}

/**
 * The frozen expectation of each case from every engine's run: the save every engine agrees on, or the refusal every
 * engine agrees on. An engine whose case known.json lists under a ticket does not vote; the others must agree. A case
 * every engine lists keeps its previous expectation. Any other disagreement leaves the case unsettled.
 */
export function freeze(cases, runs, known = {}, previous = {}) {
  const expected = {}
  const unsettled = []
  for (const input of cases) {
    const rows = engines.filter(engine => !known[engine]?.[input.id]).map(engine => runs[engine].get(input.id) ?? { error: 'no adapter answer' })
    if (!rows.length && previous[input.id]) {
      expected[input.id] = previous[input.id]
      continue
    }
    const refusals = rows.map(refusal)
    const saves = [...new Set(rows.map(row => row.error ? undefined : row.saved))]
    if (rows.length && refusals.every(codes => codes !== null && same(codes, refusals[0]))) {
      expected[input.id] = { refused: refusals[0] }
    } else if (rows.length && saves.length === 1 && saves[0] !== undefined) {
      expected[input.id] = { saved: saves[0], textLength: textLength(input.doc), marks: markCounts(input.doc), ignored: ignoredOf(rows[0]) }
    } else {
      unsettled.push({ id: input.id, saves, errors: rows.map(row => row.error ?? null) })
    }
  }
  return { expected, unsettled }
}

function addKnown(known, result, ticket) {
  const entries = { ...known[result.engine] }
  for (const { id } of result.unexpected) entries[id] = ticket
  for (const { id } of result.stale) delete entries[id]
  return { ...known, [result.engine]: Object.fromEntries(Object.entries(entries).sort(([a], [b]) => a.localeCompare(b))) }
}

async function main() {
  const [command, ...rest] = process.argv.slice(2)
  const args = Object.fromEntries(rest.map(arg => { const m = /^--([^=]+)=(.*)$/.exec(arg); return m ? [m[1], m[2]] : [arg.replace(/^--/, ''), true] }))
  if (command === 'generate') {
    const cases = generate()
    // One case per line, so a diff of the corpus shows the cases that changed.
    writeFileSync(casesFile, `[\n${cases.map(c => JSON.stringify(c)).join(',\n')}\n]\n`)
    console.log(`editor-corpus: ${cases.length} cases`)
    return
  }
  const cases = readJson(casesFile)
  if (command === 'run') {
    const rows = await run(args.engine, cases)
    if (args.out) writeJson(args.out, rows)
    else console.log(JSON.stringify(rows))
    return
  }
  const expected = existsSync(expectedFile) ? readJson(expectedFile) : {}
  const known = existsSync(knownFile) ? readJson(knownFile) : {}
  if (command === 'check' || command === 'known') {
    const rows = args.report ? readJson(args.report) : await run(args.engine, cases)
    const result = check({ cases, rows, expected, known, engine: args.engine })
    if (command === 'known') {
      if (!/^[\w.-]+\/[\w.-]+#\d+$/.test(args.ticket ?? '')) throw new Error('editor-corpus: known needs --ticket=<owner/repo#N>, the bug ticket with the Expected result')
      writeJson(knownFile, addKnown(known, result, args.ticket))
      console.log(`editor-corpus: listed ${result.unexpected.length} ${args.engine} cases under ${args.ticket}, dropped ${result.stale.length} stale entries`)
      return
    }
    const text = markdown(result)
    if (args.markdown) writeFileSync(args.markdown, text)
    console.log(text)
    process.exitCode = result.unexpected.length || result.stale.length ? 1 : 0
    return
  }
  if (command === 'freeze') {
    const files = String(args.reports ?? '').split(',').filter(Boolean)
    if (files.length !== engines.length) throw new Error('editor-corpus: freeze needs --reports=<js run>,<php run>,<rs run>')
    const runs = Object.fromEntries(engines.map((engine, index) => [engine, new Map(readJson(files[index]).map(row => [row.id, row]))]))
    const { expected: frozen, unsettled } = freeze(cases, runs, known, expected)
    for (const { id, saves, errors } of unsettled) console.error(`unsettled ${id}: saves ${JSON.stringify(saves)}, errors ${JSON.stringify(errors)}`)
    if (unsettled.length) throw new Error(`editor-corpus: ${unsettled.length} cases unsettled; expected.json left as it was`)
    writeJson(expectedFile, frozen)
    console.log(`editor-corpus: froze ${Object.keys(frozen).length} cases`)
    return
  }
  throw new Error('editor-corpus: generate | run --engine=e | check --engine=e | known --engine=e --ticket=<t> | freeze --reports=<js>,<php>,<rs>')
}

if (isMain(import.meta.url)) await main()
