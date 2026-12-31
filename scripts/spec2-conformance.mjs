// The shared conformance corpus of spec/0.2/conformance.
//   node scripts/spec2-conformance.mjs --write   regenerates examples.json and refused-trees.json
//   node scripts/spec2-conformance.mjs --check   fails when either file is stale, and checks every file
//                                                 against schema.json and clause-cases/ against the documents
// examples.json and refused-trees.json are generated from the documents and the tree fixtures; clause-cases/
// is curated by hand. See spec/0.2/conformance/README.md.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { allExamples } from './lib/spec2-examples.mjs'
import { readerChecks, refusedNodePath } from './lib/spec2-reader.mjs'
import { caseFileProblems, readCaseFiles, readClauseCases } from './clause-cases.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const spec = join(root, 'spec/0.2')
const dir = join(spec, 'conformance')
const failures = []
const fail = (message) => failures.push(message)
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))

const rules = readJson(join(spec, 'data/lint-rules.json')).rules
const codes = new Set(rules.map(rule => rule.id))
const ruleChannel = new Map(rules.map(rule => [rule.id, rule.channel]))
const optionRows = new Map(readJson(join(spec, 'data/options.json')).options.map(row => [row.name, row]))
const extensionRows = readJson(join(spec, 'data/extensions.json')).extensions
const fixtureTrees = new Map()
for (const chapter of ['syntax-blocks', 'syntax-inline', 'html', 'writer', 'includes']) {
  for (const entry of readJson(join(spec, 'trees', `examples-${chapter}.json`)).trees) fixtureTrees.set(entry.id, entry.tree)
}

// The flags beside an example's status, as options. `null` marks a flag that names no option.
const FLAGS = [
  [/^--roundtrip$/, () => ({ roundtrip: true })],
  [/^--profile (\w+)$/, (m) => ({ profile: m[1] })],
  [/^--mode (\w+)$/, (m) => ({ mode: m[1] })],
  [/^profile set to (\w+)$/, (m) => ({ profile: m[1] })],
  [/^--no-raw-html$/, () => ({ rawHtml: false })],
  [/^--heading-ids (\S+)$/, (m) => ({ headingIds: m[1] })],
  [/^--align-tables$/, () => ({ alignTables: true })],
  [/^--social (\{.*\})$/, (m) => ({ social: JSON.parse(m[1]) })],
  [/^urlPolicy set to (\{.*\})$/, (m) => ({ urlPolicy: JSON.parse(m[1]) })],
  [/^sourceLines on$/, () => ({ sourceLines: true })],
  [/^with the depth limit lowered to (\d+)$/, (m) => ({ includes: { depth: Number(m[1]) } })],
  [/^import option rawHtml on$/, () => ({ rawHtml: true })],
  [/^import option adapter set to ([\w-]+)$/, (m) => ({ adapter: m[1] })],
]
function optionsOf(example) {
  const options = {}
  for (const flag of example.flags) {
    const rule = FLAGS.find(([pattern]) => pattern.test(flag))
    if (!rule) { fail(`${example.document}.md Example ${example.number}: unknown flag "${flag}"`); continue }
    Object.assign(options, rule[1](rule[0].exec(flag)))
  }
  return options
}

// What each document's conventions say a status means.
const GENERATED = {
  writer: 'the written source was produced by carve fmt of the 0.1 reference engine, because the 0.2 rule equals 0.1 behavior for that input (writer.md, conventions)',
  default: 'the HTML was produced by the 0.1 reference engine, because the 0.2 rule equals 0.1 behavior for that input (conventions of the document)',
}
const UNVERIFIED = {
  writer: 'the written source was written by hand from the clauses (writer.md, conventions)',
  includes: 'the fixture trees come from the reference engine, and the HTML is written by hand and not machine-checked (includes.md, conventions)',
  'import-html': 'the reference importer differs: the tree and the report were written by hand from the clauses, and the source was produced by the 0.2 writer from that tree (import-html.md, conventions)',
  default: 'the HTML was written by hand from the clauses and has not been run through any engine (conventions of the document)',
}
const VERIFIED = { 'import-html': 'the reference importer at carve-js next2 commit 0266e137 gives this tree and this source and reports the codes of the Reported line (import-html.md, conventions)' }

function statusOf(example) {
  if (example.status === 'generated') return { status: 'verified', reason: GENERATED[example.document] ?? GENERATED.default }
  if (example.status === 'verified') return { status: 'verified', reason: VERIFIED[example.document] }
  return { status: 'unverified', reason: UNVERIFIED[example.document] ?? UNVERIFIED.default }
}

// The codes of the example's `Reported:` line, in their order; no code is taken from other prose.
function diagnosticsOf(example) {
  const named = example.reported.flatMap(line => [...line.matchAll(/`([a-z0-9/-]+)`/g)].map(m => m[1]))
  for (const code of named) if (!codes.has(code)) fail(`${example.document}.md Example ${example.number}: the Reported line names ${code}, which data/lint-rules.json does not list`)
  return [...new Set(named)]
}

// A written source ends with one line ending (C2-W-022); a fence body holds no final line feed.
const sourceOf = (fence) => fence === undefined ? undefined : `${fence.body}\n`

// blocks Example 247 states its input in prose.
const DESCRIBED = { 'syntax-blocks-247': { input: `${'> '.repeat(201)}x`, htmlIncludes: '<p>&gt; x</p>', note: 'input and output stated in prose: 200 nested quotes, the innermost holds <p>&gt; x</p>' } }

function entryOf(example) {
  const id = `${example.document}-${example.number}`
  const entry = { id, document: `${example.document}.md`, number: example.number, section: example.section, clauses: example.clauses, clauseScope: example.clauseScope, kind: null }
  const options = optionsOf(example)
  const expected = {}
  const fences = example.fences
  const byLang = (lang) => fences.filter(fence => fence.lang === lang)
  if (example.document === 'import-html') {
    entry.kind = 'import'
    entry.html = byLang('html')[0]?.body
    expected.children = JSON.parse(byLang('json')[0]?.body ?? 'null')
    expected.carve = sourceOf(byLang('carve')[0])
  } else if (example.document === 'writer') {
    // An example with an input and no written source states only what lint reports (writer Example 8).
    entry.kind = fences[1] ? 'write' : 'lint'
    entry.input = fences[0]?.body
    if (fences[1]) expected.carve = sourceOf(fences[1])
  } else if (example.document === 'includes') {
    entry.kind = 'include'
    entry.files = Object.fromEntries(Object.entries(example.files).map(([name, file]) => [name, file.bytes ? { bytes: file.bytes } : { text: file.text }]))
    entry.input = byLang('carve')[0]?.body
    if (byLang('html')[0]) expected.html = byLang('html')[0].body
  } else {
    entry.kind = 'render'
    entry.input = byLang('carve')[0]?.body ?? DESCRIBED[id]?.input
    if (byLang('html')[0]) expected.html = byLang('html')[0].body
    if (DESCRIBED[id]?.htmlIncludes) expected.htmlIncludes = DESCRIBED[id].htmlIncludes
  }
  if (fixtureTrees.has(id)) expected.tree = fixtureTrees.get(id)
  const diagnostics = diagnosticsOf(example)
  if (diagnostics.length) expected.diagnostics = diagnostics
  entry.options = options
  entry.expected = expected
  Object.assign(entry, statusOf(example))
  if (DESCRIBED[id]) entry.note = DESCRIBED[id].note
  if (entry.input === undefined && entry.html === undefined) fail(`${id}: no input`)
  if (!Object.keys(expected).length) fail(`${id}: no expected result`)
  return entry
}

function build() {
  const examples = allExamples(spec).map(entryOf)
  const refused = readJson(join(spec, 'trees/refused.json')).trees.map(({ id, clauses, reason, refusedBy, path, tree }) => ({ id, clauses, reason, refusedBy, ...(path === undefined ? {} : { path }), tree }))
  return {
    'examples.json': { $schema: './schema.json', kind: 'examples', description: 'Every example of the ten 0.2 documents, generated by scripts/spec2-conformance.mjs. Do not edit. See README.md.', examples },
    'refused-trees.json': { $schema: './schema.json', kind: 'refused-trees', description: 'The trees a 2.0 reader refuses, from trees/refused.json, generated by scripts/spec2-conformance.mjs. Do not edit. See README.md.', trees: refused },
  }
}
const serialize = (value) => `${JSON.stringify(value, null, 1)}\n`

const built = build()
if (process.argv[2] === '--write') {
  if (failures.length) { console.error(failures.join('\n')); process.exit(1) }
  for (const [name, value] of Object.entries(built)) writeFileSync(join(dir, name), serialize(value))
  console.log(`conformance: ${built['examples.json'].examples.length} examples, ${built['refused-trees.json'].trees.length} refused trees written`)
  process.exit(0)
}

for (const [name, value] of Object.entries(built)) {
  const path = join(dir, name)
  if (!existsSync(path) || readFileSync(path, 'utf8') !== serialize(value)) fail(`${name}: stale; run node scripts/spec2-conformance.mjs --write`)
}

// Every file against the one schema.
const ajv = new Ajv2020({ strict: true, allErrors: false })
const validate = ajv.compile(readJson(join(dir, 'schema.json')))
if (existsSync(join(dir, 'clause-cases.json'))) fail('clause-cases.json: the clause cases live in clause-cases/, one file per lead clause; run node scripts/cc-merge.mjs during a rebase, or move the cases by hand')
const caseFiles = readCaseFiles(join(dir, 'clause-cases'))
for (const problem of caseFileProblems(caseFiles)) fail(`clause-cases/${problem}`)
const cases = { cases: readClauseCases(join(dir, 'clause-cases')) }
const equivalent = existsSync(join(dir, 'equivalent.json')) ? readJson(join(dir, 'equivalent.json')) : (fail('equivalent.json: missing'), { cases: [] })
for (const [name, value] of [...Object.entries(built), ...[...caseFiles].map(([name, text]) => [`clause-cases/${name}`, JSON.parse(text)]), ['equivalent.json', equivalent]]) {
  if (!validate(value)) fail(`${name}: the schema refuses it at ${validate.errors[0].instancePath || '/'}: ${validate.errors[0].message}`)
}

// The schema names every option of data/options.json, and each value is one the option takes.
const schemaOptions = Object.keys(readJson(join(dir, 'schema.json')).$defs.options.properties)
for (const name of optionRows.keys()) if (!schemaOptions.includes(name)) fail(`schema.json: options does not name ${name} of data/options.json`)
for (const name of schemaOptions) if (!optionRows.has(name)) fail(`schema.json: options names ${name}, which data/options.json does not list`)
const matchers = new Set(extensionRows.filter(row => row.matcher).map(row => row.name))
const extensionNames = new Set(extensionRows.map(row => row.name))
const rendererOptions = new Map(extensionRows.map(row => [row.name, row.rendererOptions ?? {}]))
/** A renderer option takes one of its values, or any string when it is open (C2-X-075). */
const rendererAccepts = (row, setting) => row !== undefined && (row.values.includes(setting) || (row.open === true && typeof setting === 'string'))
const QUALIFIED_NAME = /^[A-Za-z][A-Za-z0-9_-]*(\.[A-Za-z][A-Za-z0-9_-]*)+$/
/** `{name}` is the only placeholder of a mention or tag template (C2-H-126). */
const socialTemplate = (value) => typeof value === 'string' && (value.match(/\{[A-Za-z0-9_]+\}/g) ?? []).every(placeholder => placeholder === '{name}')
const OPTION_VALUE = {
  allowLosses: (value) => value.every(code => ruleChannel.get(code) === 'render-loss'),
  codeBlockRenderer: (value) => typeof value.result !== 'number' || Number.isFinite(value.result),
  extensions: (value) => value.every(name => matchers.has(name)),
  includes: (value) => (value.depth === undefined || (value.depth >= 0 && value.depth <= 16)) && (value.bytes === undefined || (value.bytes >= 0 && value.bytes <= 8388608)),
  maxLosses: (value) => Number.isInteger(value) && value >= 0,
  headingShift: (value) => Number.isInteger(value) && value >= 0 && value <= optionRows.get('headingShift').maximum,
  idPrefix: (value) => typeof value === 'string' && new RegExp(optionRows.get('idPrefix').pattern).test(value),
  // A core key or a qualified extension name (C2-H-125).
  labels: (value) => Object.keys(value).every(key => Object.hasOwn(optionRows.get('labels').default, key) || QUALIFIED_NAME.test(key)),
  platforms: (value) => value.every(name => optionRows.get('platforms').values.includes(name)),
  // `{ output }` is the fixed renderer of conformance/README.md ("Options"), for any qualified name (C2-X-083).
  renderers: (value) => Object.entries(value).every(([name, renderer]) => renderer?.output !== undefined ? QUALIFIED_NAME.test(name) :
    extensionNames.has(name) &&
    (renderer === 'standard' || Object.entries(renderer.standard).every(([key, setting]) => rendererAccepts(rendererOptions.get(name)?.[key], setting)))),
  rules: (value) => Object.keys(value).every(code => codes.has(code)),
  social: (value) => Object.entries(value).every(([key, setting]) => key === 'context' || (['mentionUrl', 'tagUrl'].includes(key) && socialTemplate(setting))),
  urlPolicy: (value) => Object.keys(value).every(key => ['allow', 'deny'].includes(key) && Array.isArray(value[key])) && !(value.allow && value.deny),
}
/** The option names of `options` whose value data/options.json does not allow. */
function badOptions(options) {
  return Object.entries(options).filter(([name, value]) => {
    const row = optionRows.get(name)
    if (!row) return true
    if (row.type === 'enum') return !row.values.includes(value)
    return OPTION_VALUE[name] ? !OPTION_VALUE[name](value) : false
  }).map(([name]) => name)
}
for (const entry of built['examples.json'].examples) for (const name of badOptions(entry.options)) fail(`examples.json ${entry.id}: option ${name} has a value data/options.json does not allow`)

// An expected entry names an active code of the catalog, its channel and severity where stated, and a start that
// lies in the text it is counted in: the file it names, or the input. Lines end at a line feed (C2-A-141).
const ruleOf = new Map(rules.map(rule => [rule.id, rule]))
// The export-only codes that a clause names, by export. They stay outside the catalog (C2-W-106), so no other kind of case may expect one.
const EXPORT_CODES = { markdown: new Map([
  ['markdown-abbreviation-dropped', { channel: 'render-loss', severity: 'warning' }], // C2-T-084
  ['markdown-metadata-dropped', { channel: 'render-loss', severity: 'warning' }], // C2-T-086
]) }
const textOf = (entry, file) => {
  const source = file === undefined ? entry.input ?? (entry.inputBytes ? Buffer.from(entry.inputBytes.replaceAll(' ', ''), 'hex').toString('utf8') : undefined) : entry.files?.[file]?.text
  return source
}
const ruleFor = (entry, code) => ruleOf.get(code) ?? (entry.kind === 'export' ? EXPORT_CODES[entry.to]?.get(code) : undefined)
function diagnosticProblems(entry) {
  const problems = []
  const listed = entry.expected.diagnostics ?? []
  for (const item of listed) {
    const diagnostic = typeof item === 'string' ? { code: item } : item
    const rule = ruleFor(entry, diagnostic.code)
    if (!rule) { problems.push(`expects ${diagnostic.code}, which data/lint-rules.json does not list`); continue }
    if (['obsolete', 'void'].includes(rule.status)) problems.push(`expects ${diagnostic.code}, which is ${rule.status}`)
    if (diagnostic.messageWhen !== undefined && !rule.messages?.some(message => typeof message === 'object' && message.when === diagnostic.messageWhen)) problems.push(`expects ${diagnostic.code} message condition ${diagnostic.messageWhen}, which the catalog does not list`)
    if (diagnostic.channel && rule.channel !== diagnostic.channel) problems.push(`gives ${diagnostic.code} the channel ${diagnostic.channel}, the catalog ${rule.channel}`)
    const severity = entry.options?.strictLosses && rule.channel === 'render-loss' ? 'error' : rule.severity ?? 'warning'
    if (diagnostic.severity && severity !== diagnostic.severity) problems.push(`gives ${diagnostic.code} the severity ${diagnostic.severity}, expected ${severity}`)
    if (diagnostic.file !== undefined && !entry.files?.[diagnostic.file]) problems.push(`names the file ${diagnostic.file}, which files does not hold`)
    const text = textOf(entry, diagnostic.file)
    for (const [line, column] of [[diagnostic.line, diagnostic.column], [diagnostic.endLine, diagnostic.endColumn]]) {
      if (line === undefined || text === undefined) continue
      const lines = text.split('\n')
      if (line > lines.length || column > [...lines[line - 1]].length + 1) problems.push(`places ${diagnostic.code} at ${line}:${column}, outside its text`)
    }
    for (const link of diagnostic.includedBy ?? []) {
      if (link.file !== undefined && !entry.files?.[link.file]) problems.push(`names the include file ${link.file}, which files does not hold`)
      const lines = textOf(entry, link.file)?.split('\n')
      if (lines && (link.line > lines.length || link.column > [...lines[link.line - 1]].length + 1)) problems.push(`places an include of ${diagnostic.code} at ${link.line}:${link.column}, outside its text`)
    }
  }
  for (const code of entry.expected.notReported ?? []) {
    if (!ruleFor(entry, code)) problems.push(`notReported names ${code}, which data/lint-rules.json does not list`)
    if (listed.some(item => (typeof item === 'string' ? item : item.code) === code)) problems.push(`both expects and excludes ${code}`)
  }
  if (entry.expected.diagnosticsComplete !== undefined && !entry.expected.diagnostics) problems.push('states diagnosticsComplete without diagnostics')
  if (entry.expected.diagnosticsOrdered !== undefined && entry.expected.diagnosticsComplete !== true) problems.push('states diagnosticsOrdered without diagnosticsComplete')
  return problems
}

// A refusal names an error the case's call can throw (C2-T-040), and nothing else is expected beside it but the
// diagnostics a writer error carries. A tree a case reads is valid, or refused by the schema or a reader check.
const readerProblems = readerChecks(spec)
const REFUSALS = {
  render: ['CarveInputError', 'CarveRenderError', 'CarveOptionError', 'CarveTreeError'],
  parse: ['CarveInputError', 'CarveOptionError'],
  cli: [],
  layout: ['CarveInputError', 'CarveOptionError'],
  lint: ['CarveOptionError'],
  format: ['CarveWriteError', 'CarveOptionError'],
  write: ['CarveWriteError', 'CarveLayoutError', 'CarveTreeError', 'CarveOptionError'],
  tree: ['CarveTreeError'],
  migrate: ['CarveTreeError'],
  import: ['ImportInputError', 'ImportLimitError', 'CarveRenderError', 'CarveOptionError'],
  position: ['CarveOptionError'],
  patch: ['CarvePatchError'],
  'source-patch': ['CarveSourcePatchError'],
  'reversible-patch': ['CarveReversiblePatchError', 'CarveTreeError', 'CarveOptionError'],
  diff: [],
  fingerprint: [],
  export: ['CarveOptionError'],
}
const CATEGORY_ERRORS = new Set(readJson(join(spec, 'data/cli.json')).categories.flatMap(row => row.errors))
// The refusal fields beside `error` and `path` and the field of data/errors.json each one states (C2-T-080).
const ERROR_ROWS = new Map(readJson(join(spec, 'data/errors.json')).errors.map(row => [row.name, row]))
const REFUSAL_FIELDS = { reason: 'reason', option: 'option', profile: 'profile', limit: 'limit', from: 'from', codes: 'diagnostics' }
function errorFieldProblems(refusal) {
  const row = ERROR_ROWS.get(refusal.error)
  if (!row) return [`refuses with ${refusal.error}, which data/errors.json has no row for`]
  const problems = []
  for (const [key, field] of Object.entries(REFUSAL_FIELDS)) {
    if (refusal[key] !== undefined && !row.fields.some(entry => entry.name === field)) problems.push(`expects ${key}, but ${refusal.error} has no field ${field}`)
  }
  if (refusal.path !== undefined && !row.fields.some(entry => entry.name === 'path')) problems.push(`expects a path, but ${refusal.error} has no field path`)
  if (refusal.reason !== undefined && !row.reasons?.some(entry => entry.code === refusal.reason)) problems.push(`expects the reason ${refusal.reason}, which is no code of ${refusal.error}`)
  return problems
}
function refusalProblems(entry) {
  const problems = []
  const kind = entry.kind ?? 'render'
  const refusal = entry.expected.refusal
  if (refusal) {
    if (!CATEGORY_ERRORS.has(refusal.error)) problems.push(`refuses with ${refusal.error}, which no category of data/cli.json names`)
    if (REFUSALS[kind] && !REFUSALS[kind].includes(refusal.error)) problems.push(`a ${kind} call does not refuse with ${refusal.error}`)
    problems.push(...errorFieldProblems(refusal))
    for (const field of Object.keys(entry.expected)) if (!['refusal', 'diagnostics', 'diagnosticsComplete', 'diagnosticsOrdered', 'notReported'].includes(field)) problems.push(`expects ${field} beside a refusal`)
  }
  if (entry.tree && kind !== 'migrate') {
    const isEnvelope = entry.tree.type === undefined && entry.tree.document !== undefined
    const schemaAccepts = validateTree(entry.tree)
    const checks = { annotations: entry.annotations, registered: entry.options?.extensions }
    const found = schemaAccepts ? (isEnvelope ? readerProblems(entry.tree.document, { envelope: entry.tree, ...checks }) : readerProblems(entry.tree, checks)) : []
    const refused = !schemaAccepts || found.length > 0
    if (refusal?.error === 'CarveTreeError') {
      if (!refused) problems.push('expects a tree refusal, but neither the schema nor a reader check of the gate refuses the tree')
      else if (schemaAccepts && refusal.path !== undefined && refusedNodePath(entry, readerProblems) !== refusal.path) problems.push(`refuses at ${refusal.path}, but the reader check that cites its clause refuses at ${refusedNodePath(entry, readerProblems)}`)
    } else if (refused) problems.push(`reads a tree the ${schemaAccepts ? `reader refuses at ${found[0].path} (${found[0].clause})` : `schema refuses at ${validateTree.errors[0].instancePath || '/'}`}`)
  }
  if (entry.json !== undefined && kind === 'tree' && !refusal && entry.expected.accepted === undefined && !entry.expected.tree) problems.push('decodes JSON text and expects neither a refusal nor a tree')
  return problems
}

// A sidecar a case gives or expects passes the layout schema (a supplied one unless the case expects its
// refusal); an expected one holds the input as its source, and its ranges lie inside it (C2-L-012).
const validateAnnotations = new Ajv2020({ strict: true, allErrors: false }).compile(readJson(join(spec, 'data/annotation-ranges.schema.json')))
const validateLayout = new Ajv2020({ strict: true, allErrors: false }).compile(readJson(join(spec, 'data/layout-schema.json')))
function layoutProblems(entry) {
  const problems = []
  if (entry.annotations && entry.kind !== 'tree') problems.push('gives annotation ranges to a call that reads none')
  if (entry.annotations && entry.expected.refusal?.error !== 'CarveTreeError' && !validateAnnotations(entry.annotations)) problems.push(`gives annotation ranges the schema refuses at ${validateAnnotations.errors[0].instancePath || '/'}`)
  if (entry.layout && entry.expected.refusal?.error !== 'CarveLayoutError' && !validateLayout(entry.layout)) problems.push(`gives a sidecar the layout schema refuses at ${validateLayout.errors[0].instancePath || '/'}: ${validateLayout.errors[0].message}`)
  if (entry.layout && entry.kind !== 'write') problems.push('gives a sidecar to a call that reads none')
  const expected = entry.expected.layout
  if (expected) {
    if (entry.kind !== 'layout') problems.push('expects a sidecar from a call that returns none')
    const bytes = entry.inputBytes !== undefined ? Buffer.from(entry.inputBytes.replaceAll(' ', ''), 'hex') : Buffer.from(entry.input ?? '', 'utf8')
    const complete = { version: 2, encoding: 'utf-8', source: '', lineEndings: 'none', bom: false, nodes: [], ...expected }
    if (!validateLayout(complete)) problems.push(`expects a sidecar the layout schema refuses at ${validateLayout.errors[0].instancePath || '/'}: ${validateLayout.errors[0].message}`)
    if (expected.source !== undefined && expected.source !== (expected.encoding === 'base64' ? bytes.toString('base64') : entry.input)) problems.push('expects a sidecar whose source is not the input')
    for (const node of expected.nodes ?? []) if (node.startOffset > node.endOffset || node.endOffset > bytes.length) problems.push(`expects ${node.path} at a range outside the input`)
  }
  for (const [path, facts] of Object.entries(entry.expected.layoutAbsent ?? {})) {
    const stated = expected?.nodes?.find(node => node.path === path)
    for (const fact of facts) if (stated && fact in stated) problems.push(`both expects and excludes ${fact} on ${path}`)
  }
  return problems
}

// A command line case runs a command of data/cli.json with flags that command lists, unless it expects the usage
// failure; a failure category has its status; only a command line case states what a command line writes.
const cli = readJson(join(spec, 'data/cli.json'))
// An engine flag that every engine offers, such as `--to` of `render`, runs the same in each of them (C2-T-003).
const sharedEngineFlags = cli.engine_flags.filter(row => ['carve-js', 'carve-php', 'carve-rs'].every(engine => row.engines.includes(engine)))
// The value that counts of the flag `name`: the last one in front of `--` (C2-T-008, C2-T-009). The value of another flag is none.
function lastValue(args, name) {
  const valued = new Set([...cli.flags, ...cli.engine_flags].filter(row => row.kind !== 'switch').map(row => row.name))
  let value
  for (let at = 0; at < args.length && args[at] !== '--'; at++) {
    const [, long, given] = /^--([^=]+)(?:=(.*))?$/s.exec(args[at]) ?? []
    const flag = long ?? cli.flags.find(row => row.short === args[at])?.name
    if (!valued.has(flag)) continue
    // A flag without its value is a usage error, and no export runs.
    if (given === undefined && (args[at + 1] ?? '--') === '--') return undefined
    const own = given ?? args[++at]
    if (flag === name) value = own
  }
  return value
}
const CLI_FIELDS = ['status', 'stdout', 'stdoutJson', 'stdoutDiagnostics', 'stderrCategory', 'stderrDiagnostics', 'filesAfter']
function commandProblems(entry) {
  const problems = []
  const fields = Object.keys(entry.expected).filter(field => CLI_FIELDS.includes(field))
  if (entry.kind !== 'cli') {
    if (fields.length) problems.push(`expects ${fields.join(', ')} from a call that is no command line`)
    if (entry.args || entry.stdin !== undefined) problems.push('gives arguments to a call that is no command line')
    return problems
  }
  if (entry.expected.status === undefined) problems.push('states no exit status')
  if (Object.keys(entry.options).length) problems.push('sets options, which a command line takes as flags')
  for (const field of Object.keys(entry.expected)) if (!CLI_FIELDS.includes(field)) problems.push(`expects ${field} from a command line`)
  const category = entry.expected.stderrCategory
  if (category) {
    const row = cli.categories.find(item => item.name === category)
    if (!row) problems.push(`expects the category ${category}, which data/cli.json does not list`)
    else if (row.status !== entry.expected.status) problems.push(`expects the category ${category} with status ${entry.expected.status}, data/cli.json gives ${row.status}`)
  }
  const commands = new Set(cli.commands.map(row => row.name))
  const command = commands.has(entry.args[0]) ? entry.args[0] : 'render'
  if (category !== 'usage') {
    for (const arg of entry.args.slice(commands.has(entry.args[0]) ? 1 : 0)) {
      if (arg === '--') break
      if (!arg.startsWith('-') || arg === '-') continue
      const name = cli.flags.find(row => row.short === arg)?.name ?? arg.replace(/^--(no-)?/, '').split('=')[0]
      const flag = cli.flags.find(row => row.name === name) ?? sharedEngineFlags.find(row => row.name === name)
      const flagsOf = cli.commands.find(row => row.name === command)?.flags_of ?? command
      if (!flag || !flag.commands.includes(flagsOf)) problems.push(`passes ${arg}, which data/cli.json does not list for ${command}`)
    }
  }
  const to = command === 'render' ? lastValue(entry.args, 'to') : undefined
  const exportCodes = command === 'render' ? EXPORT_CODES[to] : undefined
  for (const list of [entry.expected.stdoutDiagnostics ?? [], entry.expected.stderrDiagnostics ?? []]) {
    for (const item of list) if (typeof item === 'object' && item.channel) problems.push(`states the channel of the line of ${item.code}, which a diagnostic line does not carry (C2-T-019)`)
    for (const item of list) if (!codes.has(typeof item === 'string' ? item : item.code) && !exportCodes?.has(typeof item === 'string' ? item : item.code)) problems.push(`expects the line of ${typeof item === 'string' ? item : item.code}, which data/lint-rules.json does not list`)
  }
  return problems
}

// A position case gives an offset and expects a line and a column or a refusal (C2-T-041); only it states them.
function positionProblems(entry) {
  const problems = []
  const fields = ['line', 'column'].filter(field => entry.expected[field] !== undefined)
  if (entry.kind !== 'position') {
    if (fields.length) problems.push(`expects ${fields.join(', ')} from a call that is no positionOf`)
    if (entry.offset !== undefined) problems.push('gives an offset to a call that is no positionOf')
    return problems
  }
  if (Object.keys(entry.options).length) problems.push('sets options, which positionOf does not read')
  if (!entry.expected.refusal && fields.length !== 2) problems.push('expects neither a refusal nor a line and a column')
  for (const field of Object.keys(entry.expected)) if (!['line', 'column', 'refusal'].includes(field)) problems.push(`expects ${field} from positionOf`)
  return problems
}

// diff, patch, fingerprint, source-patch and reversible-patch cases (C2-T-043 to C2-T-046, C2-T-068, C2-T-071) state
// only their own fields and read no option.
const TREE_CALL_FIELDS = { diff: ['applies', 'patch'], patch: ['children', 'refusal'], fingerprint: ['fingerprint'], 'source-patch': ['refusal'], 'reversible-patch': ['refusal'] }
const TREE_CALL_INPUTS = { diff: ['inputAfter'], patch: ['patch', 'fingerprintOf'], fingerprint: ['of'], 'source-patch': ['sourcePatch'], 'reversible-patch': ['reversiblePatch', 'direction'] }
function treeCallProblems(entry) {
  const problems = []
  for (const [kind, inputs] of Object.entries(TREE_CALL_INPUTS)) for (const field of inputs) if (entry[field] !== undefined && entry.kind !== kind) problems.push(`gives ${field} to a call that is no ${kind}`)
  for (const [kind, fields] of Object.entries(TREE_CALL_FIELDS)) for (const field of fields) if (entry.expected[field] !== undefined && field !== 'children' && field !== 'refusal' && entry.kind !== kind) problems.push(`expects ${field} from a call that is no ${kind}`)
  const own = TREE_CALL_FIELDS[entry.kind]
  if (!own) return problems
  if (Object.keys(entry.options).length) problems.push(`sets options, which a ${entry.kind} case does not read`)
  for (const field of Object.keys(entry.expected)) if (!own.includes(field)) problems.push(`expects ${field} from a ${entry.kind} case`)
  if (entry.kind === 'patch' && !entry.expected.children === !entry.expected.refusal) problems.push('expects exactly one of children and refusal')
  if ((entry.kind === 'source-patch' || entry.kind === 'reversible-patch') && !entry.expected.refusal) problems.push(`expects no refusal from a ${entry.kind} case, which states only refusals`)
  if (entry.kind === 'diff' && entry.expected.patch !== undefined && entry.expected.patch.length !== 0) problems.push('pins a patch other than the empty one, which C2-T-043 does not fix')
  return problems
}

// An export case names its export and expects its output, its diagnostics or a refusal; only it does.
function exportProblems(entry) {
  const problems = []
  if (entry.kind !== 'export') {
    if (entry.to !== undefined) problems.push('names an export, but is no export case')
    if (entry.expected.output !== undefined) problems.push('expects output from a call that is no export')
    return problems
  }
  for (const field of Object.keys(entry.expected)) if (!['output', 'diagnostics', 'diagnosticsComplete', 'diagnosticsOrdered', 'notReported', 'refusal'].includes(field)) problems.push(`expects ${field} from an export`)
  return problems
}

// A clause case quotes the sentence that decides it, from a clause of the documents.
const clauseText = new Map()
for (const document of ['syntax-blocks', 'syntax-inline', 'ast', 'html', 'writer', 'source-layout', 'includes', 'extensions', 'import-html', 'tooling']) {
  const text = readFileSync(join(spec, `${document}.md`), 'utf8')
  for (const match of text.matchAll(/^\*\*(?:Exception )?(C2-[A-Z]-\d{3})\*\*(.*)$/gm)) clauseText.set(match[1], match[2])
}
const validateTree = new Ajv2020({ strict: true, allErrors: false }).compile(readJson(join(spec, 'data/ast-schema.json')))
const validateView = new Ajv2020({ strict: true, allErrors: false }).compile(readJson(join(spec, 'data/render-view-schema.json')))
// `expected.children` leaves out the root, so the checks against its declarations and resources cannot run.
const ROOT_CLAUSES = new Set(['C2-A-029', 'C2-A-123', 'C2-A-131'])
/** The reader checks of an expected result (C2-A-188). */
function expectedTreeProblems(entry) {
  if (entry.kind === 'view') return []
  const { children, tree } = entry.expected
  // A sidecar the schema refuses is reported with the other inputs of the case.
  const annotations = entry.annotations && validateAnnotations(entry.annotations) ? entry.annotations : undefined
  const checks = { annotations, registered: entry.options.extensions }
  const document = { type: 'document', astVersion: '3.0', children }
  // The schema takes an envelope as well, but a decode returns its document (C2-A-013).
  if (tree && tree.type !== 'document') return ['the expected tree is no document (C2-A-013)']
  if (tree && !validateTree(tree)) return [`the AST schema refuses the expected tree at ${validateTree.errors[0].instancePath || '/'}: ${validateTree.errors[0].message}`]
  const problems = [
    ...(children && validateTree(document) ? readerProblems(document, checks).filter(problem => !ROOT_CLAUSES.has(problem.clause)) : []),
    ...(tree ? readerProblems(tree, checks) : []),
  ]
  return problems.map(problem => `a reader refuses the expected result at ${problem.path}: ${problem.what} (${problem.clause})`)
}
const exampleInputs = new Set(built['examples.json'].examples.map(entry => JSON.stringify([entry.input, entry.options])))
// Staged: an engine without the limit of C2-W-145 does not finish these write cases.
const writerLimits = readJson(join(dir, 'writer-limits.json'))
if (writerLimits.status !== 'staged') fail('writer-limits.json: expected the status staged')
const ids = new Set()
for (const entry of equivalent.cases) {
  if (ids.has(entry.id)) fail(`equivalent.json ${entry.id}: duplicate id`)
  // An identical pair compares a parse with itself and cannot catch a wrong attachment.
  if (entry.input === entry.equivalentInput) fail(`equivalent.json ${entry.id}: input and equivalentInput are identical`)
  ids.add(entry.id)
  for (const clause of entry.clauses ?? []) if (!clauseText.has(clause)) fail(`equivalent.json ${entry.id}: cites ${clause}, which no document defines`)
  for (const name of badOptions(entry.options)) fail(`equivalent.json ${entry.id}: option ${name} has a value data/options.json does not allow`)
}
for (const entry of [...cases.cases, ...writerLimits.cases]) {
  if (ids.has(entry.id)) fail(`clause case ${entry.id}: duplicate id`)
  ids.add(entry.id)
  for (const clause of entry.clauses) if (!clauseText.has(clause)) fail(`clause case ${entry.id}: cites ${clause}, which no document defines`)
  // `why` quotes clauses and, when a catalog trigger decides the case, a fragment of its range or reports.
  const quotes = entry.why.split(/ (?=C2-[A-Z]-\d{3}: |Catalog [a-z0-9/-]+: )/)
  const norm = (text) => text.replaceAll(/\s+/g, ' ').trim()
  for (const part of quotes) {
    const clause = /^(C2-[A-Z]-\d{3}): (.+)$/.exec(part)
    const catalog = /^Catalog ([a-z0-9/-]+): (.+)$/.exec(part)
    if (clause) {
      if (!entry.clauses.includes(clause[1])) fail(`clause case ${entry.id}: why quotes ${clause[1]}, which clauses does not list`)
      else if (!clause[2].replace(/ \(hand-derived, verify with the reference engine\)$/, '').split(' ... ').map(norm).every(piece => norm(clauseText.get(clause[1]) ?? '').includes(piece))) fail(`clause case ${entry.id}: why is not text of ${clause[1]}`)
    } else if (catalog) {
      const report = [ruleOf.get(catalog[1])?.range, ruleOf.get(catalog[1])?.reports].filter(Boolean).join(' ')
      if (!catalog[2].split(' ... ').map(norm).every(piece => norm(report).includes(piece))) fail(`clause case ${entry.id}: why is not reports text of ${catalog[1]}`)
    } else fail(`clause case ${entry.id}: why does not start with a clause or Catalog id`)
  }
  if (entry.expected.children) {
    const validate = entry.kind === 'view' ? validateView : validateTree
    if (!validate({ type: 'document', astVersion: '3.0', children: entry.expected.children })) fail(`clause case ${entry.id}: the ${entry.kind === 'view' ? 'render view' : 'AST'} schema refuses the expected children at ${validate.errors[0].instancePath || '/'}: ${validate.errors[0].message}`)
  }
  for (const problem of expectedTreeProblems(entry)) fail(`clause case ${entry.id}: ${problem}`)
  if ((entry.kind ?? 'render') === 'render' && entry.input !== undefined && !entry.files && exampleInputs.has(JSON.stringify([entry.input, entry.options]))) fail(`clause case ${entry.id}: duplicates an example`)
  for (const problem of diagnosticProblems(entry)) fail(`clause case ${entry.id}: ${problem}`)
  for (const problem of refusalProblems(entry)) fail(`clause case ${entry.id}: ${problem}`)
  for (const problem of layoutProblems(entry)) fail(`clause case ${entry.id}: ${problem}`)
  for (const problem of commandProblems(entry)) fail(`clause case ${entry.id}: ${problem}`)
  for (const problem of positionProblems(entry)) fail(`clause case ${entry.id}: ${problem}`)
  for (const problem of treeCallProblems(entry)) fail(`clause case ${entry.id}: ${problem}`)
  for (const problem of exportProblems(entry)) fail(`clause case ${entry.id}: ${problem}`)
  const refusedOption = entry.expected.refusal?.error === 'CarveOptionError' ? entry.expected.refusal.path?.split('/')[1] : undefined
  for (const name of badOptions(entry.options)) if (name !== refusedOption) fail(`clause case ${entry.id}: option ${name} has a value data/options.json does not allow`)
}

// Staged merge and source-patch cases reserve their clause IDs without making
// currently released engines run calls their follow-up ports have not added.
const stagedRestore = readJson(join(dir, 'merge-source-patch.json'))
const stagedKinds = new Map([
  ['M', ['mergeTree', 19]], ['C', ['carve merge', 19]],
  ['S', ['createSourcePatch', 16]], ['A', ['applySourcePatch', 15]],
  ['F', ['formatSourcePatch', 12]],
])
if (stagedRestore.status !== 'staged' || stagedRestore.cases.length !== 81) fail('merge-source-patch.json: expected 81 staged cases')
const stagedIds = new Set()
for (const entry of stagedRestore.cases) {
  const match = /^([MCSAF])(\d{2})$/.exec(entry.draftId ?? '')
  if (!match || entry.kind !== stagedKinds.get(match[1])?.[0]) fail(`merge-source-patch.json ${entry.id}: invalid operation`)
  if (!/^CC-\d{4}$/.test(entry.id) || ids.has(entry.id) || stagedIds.has(entry.id)) fail(`merge-source-patch.json ${entry.id}: duplicate or invalid case id`)
  stagedIds.add(entry.id)
  if (entry.status !== 'staged' || !entry.scenario || !entry.expected || !entry.clauses?.length) fail(`merge-source-patch.json ${entry.id}: incomplete case`)
  for (const clause of entry.clauses ?? []) if (!clauseText.has(clause)) fail(`merge-source-patch.json ${entry.id}: unknown ${clause}`)
}
for (const [prefix, [, count]] of stagedKinds) if (stagedRestore.cases.filter(entry => entry.draftId?.startsWith(prefix)).length !== count) fail(`merge-source-patch.json: wrong ${prefix} count`)

const stagedCapabilities = readJson(join(dir, 'restore-capabilities.json'))
const capabilityKinds = new Map([
  ['R', ['reversible-tree-patch', 16]],
  ['P', ['table-preservation', 19]],
  ['B', ['bbcode-import', 22]],
])
if (stagedCapabilities.status !== 'staged' || stagedCapabilities.cases.length !== 57) fail('restore-capabilities.json: expected 57 staged cases')
for (const entry of stagedCapabilities.cases) {
  const match = /^([RPB])(\d{2})$/.exec(entry.draftId ?? '')
  if (!match || entry.kind !== capabilityKinds.get(match[1])?.[0]) fail(`restore-capabilities.json ${entry.id}: invalid operation`)
  if (!/^CC-\d{4}$/.test(entry.id) || ids.has(entry.id) || stagedIds.has(entry.id)) fail(`restore-capabilities.json ${entry.id}: duplicate or invalid case id`)
  stagedIds.add(entry.id)
  if (entry.status !== 'staged' || !entry.scenario || !entry.expected || !entry.clauses?.length) fail(`restore-capabilities.json ${entry.id}: incomplete case`)
  for (const clause of entry.clauses ?? []) if (!clauseText.has(clause)) fail(`restore-capabilities.json ${entry.id}: unknown ${clause}`)
}
for (const [prefix, [, count]] of capabilityKinds) if (stagedCapabilities.cases.filter(entry => entry.draftId?.startsWith(prefix)).length !== count) fail(`restore-capabilities.json: wrong ${prefix} count`)

if (failures.length) {
  console.error(`spec 0.2 conformance: ${failures.length} failures\n  ${failures.slice(0, 200).join('\n  ')}`)
  process.exit(1)
}
const examples = built['examples.json'].examples
const verified = examples.filter(entry => entry.status === 'verified').length
console.log(`spec 0.2 conformance: ${examples.length} examples (${verified} verified), ${cases.cases.length} clause cases, ${built['refused-trees.json'].trees.length} refused trees`)
