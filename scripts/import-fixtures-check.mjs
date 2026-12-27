// Validate the shared importer fixtures without asking an engine to define their expected output.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { isMain } from './lib/is-main.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const spec = join(root, 'spec/0.2')
const dir = join(spec, 'conformance/import')
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const fail = message => { throw new Error(`import fixtures: ${message}`) }
// A JSON value as text with object members in name order, so a reordered object reads as the same value.
const canonical = value => JSON.stringify(value, (key, member) => member && typeof member === 'object' && !Array.isArray(member)
  ? Object.fromEntries(Object.keys(member).sort().map(name => [name, member[name]])) : member)
const schema = read(join(dir, 'schema.json'))
const validate = new Ajv2020({ strict: true }).compile(schema)
const validateTree = new Ajv2020({ strict: true }).compile(read(join(spec, 'data/ast-schema.json')))
const manifest = read(join(dir, 'manifest.json'))
const ruleData = read(join(spec, 'data/import-html.json'))
const bbcodeData = read(join(spec, 'data/bbcode-import.json'))
const BBCODE_POLICIES = ['tagNames', 'inputByteLimit', 'unclosedKnownTag', 'strayCloser', 'unknownTag']
const clauseCaseKinds = { bbcode: 'bbcode-import' }
const clauseCaseEntries = new Map(read(join(spec, 'conformance/restore-capabilities.json')).cases.map(entry => [entry.id, entry]))
const codes = new Set(read(join(spec, 'data/lint-rules.json')).rules.map(row => row.id))
const options = new Set(read(join(spec, 'data/options.json')).options.map(row => row.name))
const examples = new Map(read(join(spec, 'conformance/examples.json')).examples
  .filter(entry => entry.document === 'import-html.md').map(entry => [entry.id, entry]))
const clauseText = ['import-html.md', 'html.md', 'ast.md', 'tooling.md', 'writer.md', 'syntax-blocks.md', 'syntax-inline.md']
  .map(file => readFileSync(join(spec, file), 'utf8')).join('\n')
const clauses = new Set([...clauseText.matchAll(/\bC2-[A-Z]-\d{3}\b/g)].map(match => match[0]))
const htmlRows = new Map(Object.entries(ruleData).flatMap(([group, entries]) =>
  Array.isArray(entries) ? entries.map(row => [`${group}/${row.name ?? row.id}`, row]) : []))
const bbcodeRows = new Map([
  ...bbcodeData.tags.map(row => [`tags/${row.tag}`, row]),
  ...BBCODE_POLICIES.map(key => [`policy/${key}`, { clauses: bbcodeData.clauses }]),
])
const rowsByFormat = { html: htmlRows, bbcode: bbcodeRows }
const caseInput = entry => entry.inputParts ? entry.inputParts.map(part => part.text.repeat(part.repeat)).join('') : entry.input

function assertSchema(value, label) {
  if (!validate(value)) fail(`${label}: ${JSON.stringify(validate.errors?.[0])}`)
}
function assertHtmlRow(entry, group, name) {
  if (group === 'elements') {
    const tag = name === '*' ? 'custom-element' : name
    if (!new RegExp(`<${tag}(?:\\s|>)`, 'i').test(entry.input)) fail(`${entry.id}: element row input omits ${tag}`)
  }
  const attributeToken = name === 'on' ? 'onclick=' : name === 'data-carve-' ? name : `${name}=`
  if (group === 'attributes' && name !== '*' && !entry.input.includes(attributeToken)) {
    fail(`${entry.id}: attribute row input omits ${name}`)
  }
  if (group === 'conventions' && !entry.input.includes(`class="${name === 'directive' ? 'toc' : name}`)) {
    fail(`${entry.id}: convention row input omits ${name}`)
  }
  if (group === 'adapters' && entry.options.adapter !== name) fail(`${entry.id}: adapter option differs from its row`)
  if (group === 'codes' && !entry.expected.losses.some(loss => loss.code === name)) fail(`${entry.id}: diagnostic code row is not exercised`)
}
function assertBbcodeRow(entry, group, name) {
  if (group === 'tags' && !entry.input.toLowerCase().includes(`[${name}${name === '*' ? ']' : ''}`)) {
    fail(`${entry.id}: tag row input omits [${name}]`)
  }
}
const fixtureClauseCases = new Map()
function assertClauseCase(entry, format) {
  fixtureClauseCases.set(entry.id, entry.origin.clauseCase)
  const staged = clauseCaseEntries.get(entry.origin.clauseCase)
  if (!staged || staged.kind !== clauseCaseKinds[format]) fail(`${entry.id}: unknown ${format} clause case ${entry.origin.clauseCase}`)
  if (!staged.expected?.fixtures?.includes(entry.id)) fail(`${entry.id}: ${entry.origin.clauseCase} does not name this fixture`)
  if (!entry.clauses.some(clause => staged.clauses.includes(clause))) fail(`${entry.id}: no deciding clause from ${entry.origin.clauseCase}`)
}
/** A fixture of an example copies it: the same input, options, expected children and source. */
export function assertExample(entry) {
  const example = examples.get(entry.origin.example)
  if (!example) fail(`${entry.id}: unknown HTML example ${entry.origin.example}`)
  const pairs = [
    ['another input', example.html, caseInput(entry)],
    ['other options', example.options, entry.options],
    ['other expected children', example.expected.children, entry.expected.tree?.children],
    ['another expected source', example.expected.carve, entry.expected.carve],
  ]
  for (const [what, wanted, actual] of pairs) if (canonical(wanted) !== canonical(actual)) fail(`${entry.id}: ${what} than ${entry.origin.example}`)
}
function assertCase(entry, format, group, ids, coveredRows, coveredExamples) {
  if (entry.format !== format) fail(`${entry.id}: format differs from its manifest directory`)
  if (ids.has(entry.id)) fail(`duplicate case id ${entry.id}`)
  ids.add(entry.id)
  const formatOptions = new Set(group.options ?? [])
  for (const option of Object.keys(entry.options)) {
    if (format !== 'html' && option === 'alignmentClasses') {
      fail(`${entry.id}: alignmentClasses is an HTML-only importer option (C2-M-121)`)
    }
    if (!options.has(option) && !formatOptions.has(option)) fail(`${entry.id}: unknown option ${option}`)
  }
  if (!entry.expected.tree && !entry.expected.refusal && !group.outsideSpec) fail(`${entry.id}: a specified format needs a tree or a refusal`)
  if (entry.origin.shared) assertShared(entry, format)
  for (const clause of entry.clauses) if (!clauses.has(clause)) fail(`${entry.id}: unknown clause ${clause}`)
  if (entry.inputParts && entry.input !== '') fail(`${entry.id}: input must be empty when inputParts is present`)
  if (entry.origin.clauseCase) assertClauseCase(entry, format)
  if (entry.origin.example) {
    if (format !== 'html') fail(`${entry.id}: HTML example origin in format ${format}`)
    assertExample(entry)
    if (coveredExamples.has(entry.origin.example)) fail(`${entry.id}: duplicate example ${entry.origin.example}`)
    coveredExamples.add(entry.origin.example)
  }
  if (entry.origin.row) {
    const row = rowsByFormat[format]?.get(entry.origin.row)
    if (!row) fail(`${entry.id}: unknown ${format} data row ${entry.origin.row}`)
    const key = `${format}:${entry.origin.row}`
    if (coveredRows.has(key)) fail(`${entry.id}: duplicate row ${entry.origin.row}`)
    coveredRows.add(key)
    if (!entry.clauses.some(clause => row.clauses.includes(clause))) fail(`${entry.id}: no deciding clause from its data row`)
    const [group, name] = entry.origin.row.split('/')
    if (format === 'html') assertHtmlRow(entry, group, name)
    else assertBbcodeRow(entry, group, name)
  }
  if (entry.expected.tree && !validateTree(entry.expected.tree)) {
    fail(`${entry.id}: invalid 3.0 tree: ${JSON.stringify(validateTree.errors?.[0])}`)
  }
  const length = Buffer.byteLength(caseInput(entry))
  for (const loss of entry.expected.losses) {
    if (!codes.has(loss.code)) fail(`${entry.id}: unknown loss code ${loss.code}`)
    if (loss.range && (loss.range.startOffset > loss.range.endOffset || loss.range.endOffset > length)) {
      fail(`${entry.id}: loss range is outside the input`)
    }
  }
}
// A staged clause case either names its fixtures or keeps a standalone description, never both.
function assertClauseCaseFixtures(ids) {
  for (const entry of clauseCaseEntries.values()) {
    const fixtures = entry.expected?.fixtures
    if (!fixtures) continue
    if (entry.input !== undefined) fail(`${entry.id}: a clause case with fixtures keeps no input of its own`)
    for (const id of fixtures) {
      if (!ids.has(id)) fail(`${entry.id}: unknown fixture ${id}`)
      if (fixtureClauseCases.get(id) !== entry.id) fail(`${entry.id}: fixture ${id} names another origin`)
    }
  }
}
const sharedCache = new Map()
const sharedFormats = { markdown: 'commonmark' }
// A shared case copies its example: the same format, input, options and expected source.
function assertShared(entry, format) {
  const [file, id] = entry.origin.shared.split('#')
  if (!sharedCache.has(file)) sharedCache.set(file, new Map(read(join(spec, 'conformance', file)).cases.map(item => [item.id, item])))
  const example = sharedCache.get(file).get(id)
  if (!example) fail(`${entry.id}: unknown shared example ${entry.origin.shared}`)
  if ((sharedFormats[example.importFormat] ?? example.importFormat) !== format) fail(`${entry.id}: format differs from ${entry.origin.shared}`)
  if (example.input !== entry.input) fail(`${entry.id}: input differs from ${entry.origin.shared}`)
  if (JSON.stringify(example.options) !== JSON.stringify(entry.options)) fail(`${entry.id}: options differ from ${entry.origin.shared}`)
  if (example.expected.carve !== entry.expected.carve) fail(`${entry.id}: expected source differs from ${entry.origin.shared}`)
}
function gitShow(base, path) {
  return execFileSync('git', ['show', `${base}:${path}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 28 })
}
// Every expected failure of a format with a cause table belongs to exactly the causes that count it.
function assertCauses(format, group, formatIds) {
  if (!group.causes) return
  const seen = new Set()
  const caused = new Set()
  for (const cause of group.causes) {
    if (seen.has(cause.id)) fail(`${format}: duplicate cause ${cause.id}`)
    seen.add(cause.id)
    for (const id of cause.cases) {
      if (!formatIds.has(id)) fail(`${format}/${cause.id}: unknown case ${id}`)
      if (caused.has(id)) fail(`${format}/${cause.id}: case ${id} is in another cause`)
      caused.add(id)
    }
    for (const engine of ['js', 'php', 'rs']) {
      const failing = new Set(group.expectedFails[engine])
      const count = cause.cases.filter(id => failing.has(id)).length
      if (count !== cause.fails[engine]) fail(`${format}/${cause.id}: ${engine} fails ${count}, the table says ${cause.fails[engine]}`)
    }
  }
  for (const engine of ['js', 'php', 'rs']) for (const id of group.expectedFails[engine]) {
    if (!caused.has(id)) fail(`${format}/${engine}: expected failure ${id} has no cause`)
  }
}
function assertLocalTests(ids) {
  const local = read(join(dir, 'local-tests.json'))
  for (const [engine, lists] of Object.entries(local.engines)) for (const kind of ['covered', 'partial']) {
    for (const entry of lists[kind]) for (const id of entry.cases) {
      if (!ids.has(id)) fail(`local-tests ${engine}/${kind}: unknown case ${id} for ${entry.file}`)
    }
  }
}
function previousManifest() {
  const base = process.env.IMPORT_FIXTURES_BASE || 'origin/main'
  const path = 'spec/0.2/conformance/import/manifest.json'
  try {
    const previous = JSON.parse(gitShow(base, path))
    previous.caseIds = new Set()
    previous.expected = new Map()
    for (const group of Object.values(previous.formats)) for (const file of group.files) {
      try {
        for (const entry of JSON.parse(gitShow(base, `spec/0.2/conformance/import/${file}`)).cases) {
          previous.caseIds.add(entry.id)
          previous.expected.set(entry.id, canonical(entry.expected))
        }
      } catch { /* a file added later holds no earlier case */ }
    }
    return previous
  } catch (error) {
    if (process.env.IMPORT_FIXTURES_BASE) {
      const entries = execFileSync('git', ['ls-tree', '-r', '--name-only', base, '--', path], { cwd: root, encoding: 'utf8' })
      if (entries.trim()) throw error
    }
    return null
  }
}
function assertRatchet(previous, current, expected) {
  if (!previous) return
  for (const [format, old] of Object.entries(previous.formats)) {
    const next = current.formats[format]
    if (!next) fail(`removed format ${format}`)
    if (old.verifiedBaseline?.rs && !next.verifiedBaseline?.rs) fail(`${format}/rs: removed verified baseline marker`)
    for (const engine of ['js', 'php', 'rs']) {
      const existing = new Set(old.expectedFails[engine])
      // A case new in this change brings its own baseline, and so does a case whose expected result it replaces;
      // an unchanged case never gains an entry.
      const added = next.expectedFails[engine].filter(id => !existing.has(id) && previous.caseIds.has(id)
        && previous.expected.get(id) === expected.get(id))
      // A format's first measured Rust run may replace its provisional baseline once.
      const firstVerifiedRsRun = engine === 'rs' && format === 'bbcode' && !old.verifiedBaseline?.rs && next.verifiedBaseline?.rs
      if (added.length && !firstVerifiedRsRun) fail(`${format}/${engine}: expected-fail ratchet added ${added.join(', ')}`)
    }
  }
}
export function checkImportFixtures() {
  assertSchema(manifest, 'manifest')
  for (const [format, group] of Object.entries(manifest.formats)) {
    if (format !== 'html' && group.options?.includes('alignmentClasses')) {
      fail(`${format}: alignmentClasses is an HTML-only importer option (C2-M-121)`)
    }
  }
  const ids = new Set()
  const coveredRows = new Set()
  const coveredExamples = new Set()
  const sweepOrigins = new Set()
  const expected = new Map()
  for (const [format, group] of Object.entries(manifest.formats)) {
    const formatIds = new Set()
    let sweepCount = 0
    for (const path of group.files) {
      if (!path.startsWith(`${format}/`)) fail(`${path}: path is outside ${format}`)
      const file = read(join(dir, path))
      assertSchema(file, path)
      if (file.format !== format) fail(`${path}: wrong format`)
      for (const entry of file.cases) {
        assertCase(entry, format, group, ids, coveredRows, coveredExamples)
        formatIds.add(entry.id)
        expected.set(entry.id, canonical(entry.expected))
        if (entry.origin.sweep) {
          sweepCount++
          if (sweepOrigins.has(entry.origin.sweep)) fail(`${entry.id}: duplicate sweep input`)
          sweepOrigins.add(entry.origin.sweep)
        }
      }
    }
    if (sweepCount > 300) fail(`${format} sweep sample exceeds 300: ${sweepCount}`)
    for (const engine of ['js', 'php', 'rs']) for (const id of group.expectedFails[engine]) {
      if (!formatIds.has(id)) fail(`${format}/${engine}: unknown expected-fail ${id}`)
    }
    assertCauses(format, group, formatIds)
  }
  for (const [format, rows] of Object.entries(rowsByFormat)) {
    if (!manifest.formats[format]) continue
    for (const row of rows.keys()) if (!coveredRows.has(`${format}:${row}`)) fail(`missing ${format} rule row ${row}`)
  }
  assertClauseCaseFixtures(ids)
  for (const example of examples.keys()) if (!coveredExamples.has(example)) fail(`missing HTML example ${example}`)
  assertLocalTests(ids)
  assertRatchet(previousManifest(), manifest, expected)
  return {
    cases: ids.size,
    rows: coveredRows.size,
    rowsByFormat: Object.fromEntries(Object.keys(manifest.formats).map(format =>
      [format, [...coveredRows].filter(key => key.startsWith(`${format}:`)).length])),
    expectedFails: Object.fromEntries(Object.entries(manifest.formats).map(([format, group]) =>
      [format, Object.fromEntries(['js', 'php', 'rs'].map(engine => [engine, group.expectedFails[engine].length]))])),
    causes: Object.fromEntries(Object.entries(manifest.formats).map(([format, group]) => [format, group.causes?.length ?? 0])),
  }
}
if (isMain(import.meta.url)) console.log(JSON.stringify(checkImportFixtures()))
