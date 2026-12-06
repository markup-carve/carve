// Validate the shared importer fixtures without asking an engine to define their expected output.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Ajv2020 } from 'ajv/dist/2020.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const spec = join(root, 'spec/0.2')
const dir = join(spec, 'conformance/import')
const read = path => JSON.parse(readFileSync(path, 'utf8'))
const fail = message => { throw new Error(`import fixtures: ${message}`) }
const schema = read(join(dir, 'schema.json'))
const validate = new Ajv2020({ strict: true }).compile(schema)
const validateTree = new Ajv2020({ strict: true }).compile(read(join(spec, 'data/ast-schema.json')))
const manifest = read(join(dir, 'manifest.json'))
const ruleData = read(join(spec, 'data/import-html.json'))
const codes = new Set(read(join(spec, 'data/lint-rules.json')).rules.map(row => row.id))
const options = new Set(read(join(spec, 'data/options.json')).options.map(row => row.name))
const examples = new Set(read(join(spec, 'conformance/examples.json')).examples
  .filter(entry => entry.document === 'import-html.md').map(entry => entry.id))
const clauseText = ['import-html.md', 'html.md', 'ast.md', 'tooling.md', 'writer.md', 'syntax-blocks.md', 'syntax-inline.md']
  .map(file => readFileSync(join(spec, file), 'utf8')).join('\n')
const clauses = new Set([...clauseText.matchAll(/\bC2-[A-Z]-\d{3}\b/g)].map(match => match[0]))
const rows = new Set(Object.entries(ruleData).flatMap(([group, entries]) =>
  Array.isArray(entries) ? entries.map(row => `${group}/${row.name ?? row.id}`) : []))

function assertSchema(value, label) {
  if (!validate(value)) fail(`${label}: ${JSON.stringify(validate.errors?.[0])}`)
}
function assertCase(entry, format, ids, coveredRows, coveredExamples) {
  if (entry.format !== format) fail(`${entry.id}: format differs from its manifest directory`)
  if (ids.has(entry.id)) fail(`duplicate case id ${entry.id}`)
  ids.add(entry.id)
  for (const option of Object.keys(entry.options)) if (!options.has(option)) fail(`${entry.id}: unknown option ${option}`)
  for (const clause of entry.clauses) if (!clauses.has(clause)) fail(`${entry.id}: unknown clause ${clause}`)
  if (entry.origin.example) {
    if (!examples.has(entry.origin.example)) fail(`${entry.id}: unknown HTML example ${entry.origin.example}`)
    if (coveredExamples.has(entry.origin.example)) fail(`${entry.id}: duplicate example ${entry.origin.example}`)
    coveredExamples.add(entry.origin.example)
  }
  if (entry.origin.row) {
    if (!rows.has(entry.origin.row)) fail(`${entry.id}: unknown data row ${entry.origin.row}`)
    if (coveredRows.has(entry.origin.row)) fail(`${entry.id}: duplicate row ${entry.origin.row}`)
    coveredRows.add(entry.origin.row)
    const [group, name] = entry.origin.row.split('/')
    const row = ruleData[group].find(item => (item.name ?? item.id) === name)
    if (!entry.clauses.some(clause => row.clauses.includes(clause))) fail(`${entry.id}: no deciding clause from its data row`)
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
  if (entry.expected.tree && !validateTree(entry.expected.tree)) {
    fail(`${entry.id}: invalid 2.0 tree: ${JSON.stringify(validateTree.errors?.[0])}`)
  }
  const length = Buffer.byteLength(entry.input)
  for (const loss of entry.expected.losses) {
    if (!codes.has(loss.code)) fail(`${entry.id}: unknown loss code ${loss.code}`)
    if (loss.range && (loss.range.startOffset > loss.range.endOffset || loss.range.endOffset > length)) {
      fail(`${entry.id}: loss range is outside the input`)
    }
  }
}
function previousManifest() {
  const base = process.env.IMPORT_FIXTURES_BASE || 'origin/main'
  const path = 'spec/0.2/conformance/import/manifest.json'
  try {
    const json = execFileSync('git', ['show', `${base}:${path}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    return JSON.parse(json)
  } catch (error) {
    if (process.env.IMPORT_FIXTURES_BASE) {
      const entries = execFileSync('git', ['ls-tree', '-r', '--name-only', base, '--', path], { cwd: root, encoding: 'utf8' })
      if (entries.trim()) throw error
    }
    return null
  }
}
function assertRatchet(previous, current) {
  if (!previous) return
  for (const [format, old] of Object.entries(previous.formats)) {
    const next = current.formats[format]
    if (!next) fail(`removed format ${format}`)
    for (const engine of ['js', 'php', 'rs']) {
      const existing = new Set(old.expectedFails[engine])
      const added = next.expectedFails[engine].filter(id => !existing.has(id))
      if (added.length) fail(`${format}/${engine}: expected-fail ratchet added ${added.join(', ')}`)
    }
  }
}
export function checkImportFixtures() {
  assertSchema(manifest, 'manifest')
  const ids = new Set()
  const coveredRows = new Set()
  const coveredExamples = new Set()
  const sweepOrigins = new Set()
  let sweepCount = 0
  for (const [format, group] of Object.entries(manifest.formats)) {
    for (const path of group.files) {
      if (!path.startsWith(`${format}/`)) fail(`${path}: path is outside ${format}`)
      const file = read(join(dir, path))
      assertSchema(file, path)
      if (file.format !== format) fail(`${path}: wrong format`)
      for (const entry of file.cases) {
        assertCase(entry, format, ids, coveredRows, coveredExamples)
        if (entry.origin.sweep) {
          sweepCount++
          if (sweepOrigins.has(entry.origin.sweep)) fail(`${entry.id}: duplicate sweep input`)
          sweepOrigins.add(entry.origin.sweep)
        }
      }
    }
    for (const engine of ['js', 'php', 'rs']) for (const id of group.expectedFails[engine]) {
      if (!ids.has(id)) fail(`${format}/${engine}: unknown expected-fail ${id}`)
    }
  }
  for (const row of rows) if (!coveredRows.has(row)) fail(`missing HTML rule row ${row}`)
  for (const example of examples) if (!coveredExamples.has(example)) fail(`missing HTML example ${example}`)
  if (sweepCount > 300) fail(`HTML sweep sample exceeds 300: ${sweepCount}`)
  assertRatchet(previousManifest(), manifest)
  return { cases: ids.size, rows: coveredRows.size, expectedFails: Object.fromEntries(['js', 'php', 'rs'].map(engine => [engine, manifest.formats.html.expectedFails[engine].length])) }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(checkImportFixtures()))
