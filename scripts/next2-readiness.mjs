#!/usr/bin/env node
// Replay the 0.2 corpus against the live engine main checkouts, including unsupported operations.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir, availableParallelism } from 'node:os'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawn, spawnSync } from 'node:child_process'
import { isDeepStrictEqual } from 'node:util'
import { caseKey, caseFingerprint, classify, settle, classifyUpgrade, groupDigests, listedGaps, isListed, upgradeClass, upgradeOrigins, upgradeClasses, upgradeClassCounts, upgradeBarFail } from './next2-readiness-classify.mjs'
import { catalogRole, forbiddenCatalogReports } from './next2-readiness-catalog.mjs'
import { verifyPreparedHeads } from './next2-readiness-heads.mjs'
import { extensionFailures, extensionGate, extensionReport } from './next2-readiness-extensions.mjs'
import { allowOtherBackslashes } from './next2-readiness-backslashes.mjs'
import { diagnosticLinesMatch, fileSource, includeChainMatches, point, positionsAsExpected } from './next2-readiness-match.mjs'
import { runWriterEscapeDivergence } from './writer-escape-divergence.mjs'
import { readClauseCases } from './clause-cases.mjs'
import { expectedFailureCases, lacksParser, passingExpectedFailures } from './next2-readiness-import-fixtures.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const spec = resolve(root, 'spec/0.2')
const args = new Set(process.argv.slice(2))
const limit = Number(process.argv.find(a => a.startsWith('--limit='))?.slice(8) ?? Infinity)
const jsonPath = resolve(root, process.argv.find(a => a.startsWith('--json='))?.slice(7) ?? '_readiness.json')
const mdPath = resolve(root, process.argv.find(a => a.startsWith('--markdown='))?.slice(11) ?? '_readiness.md')
const baselinePath = resolve(root, 'scripts/next2-readiness-baseline.json')
const baselineOut = process.argv.find(a => a.startsWith('--baseline-out='))?.slice(15)
// --engines=php replays one engine (the per-PR ratchet in engine CI); the upgrade replay needs js.
const engineList = (process.argv.find(a => a.startsWith('--engines='))?.slice(10) ?? 'js,php,rs').split(',').filter(Boolean)
if (!engineList.length || engineList.some(e => !['js', 'php', 'rs'].includes(e))) throw new Error(`--engines takes a list of js, php and rs, got ${engineList.join(',')}`)
const useJs = engineList.includes('js')
// --corpus=<file> replays a case list (the frozen sweep corpus, scripts/sweep-corpus.mjs) instead of the readiness corpus.
const corpusPath = process.argv.find(a => a.startsWith('--corpus='))?.slice(9)
const writerEscapeGate = args.has('--writer-escape-gate')
const writerEscapeMeasure = args.has('--writer-escape-measure')
const writerEscapeSample = args.has('--writer-escape-sample') || writerEscapeGate || writerEscapeMeasure
if (Number(writerEscapeGate) + Number(writerEscapeMeasure) + Number(args.has('--writer-escape-sample')) > 1) {
  throw new Error('choose one writer escape mode')
}
if (writerEscapeSample && (corpusPath || Number.isFinite(limit) || args.has('--extensions-only') || args.has('--write-baseline') || baselineOut)) {
  throw new Error('--writer-escape-sample cannot combine with another workload or baseline output flag')
}
const read = path => JSON.parse(readFileSync(resolve(spec, path), 'utf8'))
const clauses = readClauseCases()
const equivalent = read('conformance/equivalent.json').cases
const examples = read('conformance/examples.json').examples
const rules = read('data/lint-rules.json').rules
const ruleById = new Map(rules.map(r => [r.id, r]))
const treeFiles = readdirSync(resolve(spec, 'trees')).filter(name => name.endsWith('.json') && name.startsWith('examples-')).sort()
const cases = [
  ...clauses.map(c => ({ ...c, area: 'clauses', kind: c.kind ?? 'render' })),
  ...equivalent.map(c => ({ ...c, area: 'clauses', kind: 'equivalent', expected: { applies: true } })),
  ...examples.map(c => ({ ...c, area: 'examples', kind: c.kind === 'write' ? 'write-example' : c.kind })),
  ...read('conformance/examples/import/gfm-djot.json').cases.map(c => ({ ...c, area: 'examples', kind: 'import' })),
  ...treeFiles.flatMap(file => read(`trees/${file}`).trees.map(c => ({ ...c, area: 'trees', kind: 'tree-fixture', input: c.source, expected: { tree: c.tree, accepted: true } }))),
  ...read('trees/nodes.json').trees.map(c => ({ ...c, area: 'trees', kind: 'supplied-tree', expected: { accepted: true } })),
  ...read('trees/refused.json').trees.map(c => ({ ...c, area: 'trees', kind: 'refused-tree', expected: { accepted: false } })),
  ...read('trees/layouts.json').layouts.map(c => ({ ...c, area: 'trees', kind: 'layout-fixture', call: 'writeWithDiagnostics', expected: c.refused ? { accepted: false } : { layout: c.layout, accepted: true } })),
  ...JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-7244.json'), 'utf8')).cases
    .map(c => ({ ...c, area: 'clauses' })),
  ...JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-7246.json'), 'utf8')).cases
    .map(c => ({ ...c, area: 'clauses' })),
  ...JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-7248.json'), 'utf8')).cases
    .map(c => ({ ...c, area: 'clauses' })),
  ...JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-7249.json'), 'utf8')).cases
    .map(c => ({ ...c, area: 'clauses' })),
  ...JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-6030.json'), 'utf8')).cases
    .map(c => ({ ...c, area: 'clauses' })),
  ...JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-6398.json'), 'utf8')).cases
    .map(c => ({ ...c, area: 'clauses' })),
  ...JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-rs-markdown-io.json'), 'utf8')).cases
    .map(c => ({ ...c, area: 'clauses' })),
  ...JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-rs-djot-import.json'), 'utf8')).cases
    .map(c => ({ ...c, area: 'clauses' })),
]
// Extension cases share the core readiness gate and have their own report section.
const extensionCases = [
  ...read('conformance/extensions.json').cases,
  ...JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-6027.json'), 'utf8')).cases,
].map(c => ({ ...c, area: 'extensions', kind: c.kind ?? 'render' }))
const extensionsOnly = args.has('--extensions-only')
const isExtension = c => c.area === 'extensions'
const core = extensionsOnly ? [] : Number.isFinite(limit) ? cases.slice(0, limit) : cases
const escapeSample = writerEscapeSample ? read('conformance/writer-escape-sample.json') : null
const sampleIds = escapeSample?.case_ids
const byId = new Map(cases.map(c => [c.id, c]))
const sampleCases = sampleIds?.map(id => {
  const found = byId.get(id)
  if (!found || found.kind !== 'format') throw new Error(`writer escape sample: unknown format case ${id}`)
  return found
})
const sampleWork = sampleCases && [...sampleCases, ...escapeSample.divergences.map(c => ({ ...c, area: 'clauses' }))]
const work = corpusPath ? JSON.parse(readFileSync(resolve(corpusPath), 'utf8')) : sampleWork ?? [...core, ...extensionCases]
const expectedFields = new Set(['html', 'output', 'htmlIncludes', 'children', 'refusal', 'layout', 'layoutAbsent', 'carve', 'diagnostics', 'notReported', 'accepted', 'tree', 'diagnosticsComplete', 'diagnosticsOrdered', 'status', 'stdout', 'stderrCategory', 'stdoutJson', 'stdoutDiagnostics', 'stderrDiagnostics', 'filesAfter', 'suppressed', 'line', 'column', 'applies', 'patch', 'fingerprint'])
const normalize = value => {
  if (Array.isArray(value)) return value.map(normalize)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, normalize(v)]))
  return value
}
const same = (a, b) => isDeepStrictEqual(normalize(a), normalize(b))
const withoutSourcePositions = value => {
  if (Array.isArray(value)) return value.map(withoutSourcePositions)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !['pos', 'segments', 'srcByteLength'].includes(key))
    .map(([key, child]) => [key, withoutSourcePositions(child)]))
  return value
}
// C2-A-162: tree equality skips srcByteLength, so it is compared only where the case states it.
const noLength = value => value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).filter(([k]) => k !== 'srcByteLength')) : value
// C2-N-017 and C2-N-081: an include's expansion is a resolution result, not tree content.
const noIncludeResolution = value => {
  if (Array.isArray(value)) return value.map(noIncludeResolution)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
    .filter(([key]) => value.type !== 'include' || !['children', 'file'].includes(key))
    .map(([key, child]) => [key, noIncludeResolution(child)]))
  return value
}
const matchTree = (actual, expected) => {
  const expectedTree = noIncludeResolution(expected)
  const actualTree = noIncludeResolution(actual)
  const keepLength = JSON.stringify(expectedTree).includes('"srcByteLength"')
  const comparable = value => keepLength ? value : noLength(value)
  return same(comparable(positionsAsExpected(actualTree, expectedTree)), comparable(positionsAsExpected(expectedTree, expectedTree)))
}
function sourceOf(c) { return c.inputBytes ? Buffer.from(c.inputBytes.replaceAll(' ', ''), 'hex') : c.input ?? '' }
function resolver(files) {
  return request => {
    const file = files[request.path]
    return file ? file.error ? { error: file.error } : { text: fileSource(file), id: request.path } : { error: 'not-found' }
  }
}
function diagPlace(d, source) {
  if (d.range && source !== undefined) return { ...point(source, d.range.startOffset), endLine: point(source, d.range.endOffset).line, endColumn: point(source, d.range.endOffset).column }
  return d
}
function templateMatches(template, actual) {
  const escaped = template.split(/\$\{[^}]+\}/).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\S]*?')
  return new RegExp(`^${escaped}$`, 'u').test(actual) && !actual.includes('${')
}
function messageMatches(d, wanted) {
  const rule = ruleById.get(d.code)
  if (!rule) return false
  if (!rule.messages) return true
  const variants = rule.messages.filter(v => wanted.messageWhen === undefined || (typeof v === 'object' && v.when === wanted.messageWhen))
  return variants.some(v => templateMatches(typeof v === 'string' ? v : v.text, d.message ?? ''))
}
function diagMatches(d, wanted, c) {
  if (d.code !== wanted.code) return false
  for (const key of ['channel', 'severity', 'path', 'file']) if (wanted[key] !== undefined && d[key] !== wanted[key]) return false
  for (const key of ['foreignType', 'range']) if (wanted[key] !== undefined && !same(d[key], wanted[key])) return false
  const source = d.file ? fileSource(c.files?.[d.file]) : (c.html ?? sourceOf(c))
  const place = diagPlace(d, source)
  for (const key of ['line', 'column', 'endLine', 'endColumn']) if (wanted[key] !== undefined && place[key] !== wanted[key]) return false
  if (wanted.includedBy !== undefined && !includeChainMatches(d.includedBy, wanted.includedBy, file => file === undefined ? sourceOf(c) : fileSource(c.files?.[file]))) return false
  // The message is engine text (C2-T-020); a case compares it only through messageWhen.
  return wanted.messageWhen === undefined || messageMatches(d, wanted)
}
function compare(c, actual) {
  if (actual?.unsupported) return { status: 'unsupported', fields: [actual.unsupported] }
  const expected = c.expected ?? {}
  const unhandled = Object.keys(expected).filter(key => !expectedFields.has(key))
  if (unhandled.length) return { status: 'fail', fields: unhandled.map(key => `unhandledExpected:${key}`) }
  if (actual?.error && !expected.refusal && expected.accepted !== false) return { status: 'fail', fields: [`error:${actual.error}`] }
  const fields = []
  if (expected.refusal) {
    if (!actual?.error) fields.push('refusal')
    else {
      const short = String(actual.error).split('\\').at(-1)
      const contract = ['TreeError', 'OptionError', 'LayoutError', 'InputError', 'RenderError', 'WriteError', 'PatchError'].includes(short) ? `Carve${short}` : short
      if (contract !== expected.refusal.error) fields.push('refusalType')
    }
    // An empty pointer names the whole input (C2-T-045), so it is compared exactly.
    if (expected.refusal.path === '' ? actual.path !== '' : expected.refusal.path && !actual.path?.startsWith(expected.refusal.path)) fields.push('refusalPath')
    // The fields of data/errors.json a case states (C2-T-080); `codes` are the codes of the error's diagnostics.
    for (const key of ['reason', 'option', 'profile', 'limit', 'from']) if (expected.refusal[key] !== undefined && actual?.[key] !== expected.refusal[key]) fields.push(`refusal:${key}`)
    if (expected.refusal.codes !== undefined && !same((actual?.diagnostics ?? []).map(entry => entry.code), expected.refusal.codes)) fields.push('refusal:codes')
    return { status: fields.length ? 'fail' : 'pass', fields }
  }
  if (c.kind === 'cli') {
    if (actual.status !== expected.status) fields.push('status')
    if (expected.stdout !== undefined && actual.stdout !== expected.stdout) fields.push('stdout')
    if (expected.stdoutJson !== undefined && !same(actual.stdoutJson, expected.stdoutJson)) fields.push('stdoutJson')
    if (expected.stderrCategory !== undefined && actual.stderrCategory !== expected.stderrCategory) fields.push('stderrCategory')
    for (const key of ['stdoutDiagnostics', 'stderrDiagnostics']) if (expected[key] !== undefined && !diagnosticLinesMatch(actual[key], expected[key])) fields.push(key)
    for (const [name, value] of Object.entries(expected.filesAfter ?? {})) if (!same(actual.filesAfter?.[name], value)) fields.push(`filesAfter:${name}`)
    return { status: fields.length ? 'fail' : 'pass', fields }
  }
  if (expected.accepted !== undefined && actual.accepted !== expected.accepted) fields.push('accepted')
  if (expected.suppressed !== undefined && actual.suppressed !== expected.suppressed) fields.push('suppressed')
  for (const key of ['line', 'column']) if (expected[key] !== undefined && actual[key] !== expected[key]) fields.push(key)
  if (expected.applies && actual.applies !== true) fields.push('applies')
  if (expected.patch !== undefined && !same(actual.patch, expected.patch)) fields.push('patch')
  if (expected.fingerprint !== undefined && actual.fingerprint !== expected.fingerprint) fields.push('fingerprint')
  if (c.kind === 'refused-tree' && actual.accepted === false && !String(actual.error).includes('TreeError')) fields.push('refusalType')
  if (c.kind === 'layout-fixture' && c.refused && actual.accepted === false && !String(actual.error).includes('LayoutError')) fields.push('refusalType')
  if (expected.html !== undefined && actual.html !== expected.html) fields.push('html')
  if (expected.htmlIncludes !== undefined && !actual.html?.includes(expected.htmlIncludes)) fields.push('htmlIncludes')
  if (expected.carve !== undefined && actual.carve !== expected.carve) fields.push('carve')
  if (expected.output !== undefined && actual.output !== expected.output) fields.push('output')
  if (expected.children !== undefined && !matchTree(actual.tree?.children, expected.children)) fields.push('children')
  if (expected.tree !== undefined && !matchTree(actual.tree, expected.tree)) fields.push('tree')
  if (expected.layout !== undefined && !layoutMatches(actual.layout, expected.layout)) fields.push('layout')
  if (expected.layoutAbsent !== undefined) for (const [path, names] of Object.entries(expected.layoutAbsent)) {
    const node = actual.layout?.nodes?.find(n => n.path === path)
    if (names.some(name => node && name in node)) fields.push('layoutAbsent')
  }
  if (expected.diagnostics || expected.notReported || expected.diagnosticsComplete) {
    const diagnostics = actual.diagnostics ?? []
    for (const item of expected.diagnostics ?? []) {
      const wanted = typeof item === 'string' ? { code: item } : item
      if (!diagnostics.some(d => diagMatches(d, wanted, c))) fields.push(`diagnostic:${wanted.code}`)
    }
    for (const code of expected.notReported ?? []) if (diagnostics.some(d => d.code === code)) fields.push(`notReported:${code}`)
    if (expected.diagnosticsComplete && diagnostics.length !== (expected.diagnostics ?? []).length) fields.push('diagnosticsComplete')
    if (expected.diagnosticsOrdered && !(expected.diagnostics ?? []).every((item, i) => diagnostics[i] && diagMatches(diagnostics[i], typeof item === 'string' ? { code: item } : item, c))) fields.push('diagnosticsOrdered')
  }
  if (c.kind === 'lint' && c.area === 'examples') {
    const wanted = (expected.diagnostics ?? []).map(d => typeof d === 'string' ? d : d.code).sort()
    if (!same((actual.diagnostics ?? []).map(d => d.code).sort(), wanted)) fields.push('lintComplete')
  }
  return { status: fields.length ? 'fail' : 'pass', fields: [...new Set(fields)] }
}
function holdsFacts(actual, stated) {
  if (Array.isArray(stated)) return Array.isArray(actual) && stated.every((v, i) => holdsFacts(actual[i], v))
  if (stated && typeof stated === 'object') return actual && typeof actual === 'object' && Object.entries(stated).every(([k, v]) => holdsFacts(actual[k], v))
  return same(actual, stated)
}
function layoutMatches(actual, expected) {
  if (!actual || typeof actual !== 'object') return false
  for (const [key, value] of Object.entries(expected)) {
    if (key !== 'nodes') { if (!holdsFacts(actual[key], value)) return false; continue }
    if (!Array.isArray(actual.nodes)) return false
    for (const node of value) {
      const found = actual.nodes.find(entry => entry.path === node.path)
      if (!found || !holdsFacts(found, node)) return false
    }
  }
  return true
}
const jsDir = resolve(process.env.CARVE_JS_DIR ?? resolve(root, 'engines/carve-js'))
const phpDir = resolve(process.env.CARVE_PHP_DIR ?? resolve(root, 'engines/carve-php'))
const rsDir = resolve(process.env.CARVE_RS_DIR ?? resolve(root, 'engines/carve-rs'))
const revision = dir => {
  const result = spawnSync('git', ['-C', dir, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 30_000 })
  if (result.status !== 0) throw new Error(`Cannot read engine revision in ${dir}: ${result.stderr}`)
  return result.stdout.trim()
}
const engineDirs = { js: jsDir, php: phpDir, rs: rsDir }
const engineHeads = Object.fromEntries(engineList.map(engine => [engine, revision(engineDirs[engine])]))
if (args.has('--prepared') && !corpusPath) {
  const baselineHeads = JSON.parse(readFileSync(baselinePath, 'utf8')).engineHeads
  verifyPreparedHeads({ js: jsDir, php: phpDir, rs: rsDir }, engineHeads, baselineHeads)
}
// carve-js next2 moved the 0.2 engine from v2/ to the package root (carve-js#5064).
const jsV2 = existsSync(resolve(jsDir, 'v2/src/index.ts'))
const load = path => useJs && existsSync(path) ? import(pathToFileURL(path)) : null
const js = useJs ? await import(pathToFileURL(resolve(jsDir, jsV2 ? 'v2/src/index.ts' : 'src/index.ts'))) : {}
// The published `write` calls read a supplied sidecar before they write (C2-W-001); the internal ones take partial facts.
const jsPublic = await load(resolve(jsDir, 'public/index.ts'))
const layoutWriter = jsPublic?.writeWithDiagnostics ? jsPublic : js
const jsLimitHook = await load(resolve(jsDir, 'src/harness-limits.ts'))
const standard = useJs ? await import(pathToFileURL(resolve(jsDir, 'public/extensions.ts'))) : {}
// The published entry checks the loss options (C2-H-204, C2-H-205); the internal module does not.
const importer = await load(resolve(jsDir, 'public/formats.ts')) ?? await load(resolve(jsDir, 'import/src/index.ts'))
// diffTree, applyPatch and the fingerprints (C2-T-043 to C2-T-046) are not exported from src/index.ts.
const treePatch = await load(resolve(jsDir, 'src/tree-patch.ts'))
// applySourcePatch (C2-T-068) and applyReversibleTreePatch (C2-T-071).
const sourcePatch = await load(resolve(jsDir, 'src/source-patch.ts'))
const reversiblePatch = await load(resolve(jsDir, 'src/reversible-tree-patch.ts'))
// The Markdown, plain-text and ANSI exports (C2-T-003, C2-H-209).
const exporter = await load(resolve(jsDir, 'src/export/index.ts'))
const bundles = [standard.mermaid, standard.imgFence, standard.mathBlock, standard.codeGroup, standard.details,
  standard.spoiler].filter(Boolean).map(create => create())
// The details and spoiler bundles name the slot of the title `summary`; the catalog names it `title` (C2-X-065).
const disclosure = await load(resolve(jsDir, 'src/extensions/standard/details.ts'))
const standardDefinitions = new Map([
  js.tabExtension, js.tabsExtension, js.wikiExtension, js.citeExtension,
  ...bundles.flatMap(bundle => bundle.extensions), disclosure?.detailsExtension, ...disclosure?.spoilerExtensions ?? [],
].filter(Boolean).map(definition => [definition.name, definition]))
const standardRenderers = Object.assign({}, ...bundles.map(bundle => bundle.renderers))
// A renderer choice `{ standard: options }` builds the standard bundle with those host options.
const standardFactories = { 'carve.codeGroup': standard.codeGroup, 'carve.fencedRender.mermaid': standard.mermaid,
  'carve.mathBlock': standard.mathBlock, 'carve.details': standard.details, 'carve.spoiler': standard.spoiler, 'carve.spoilerBlock': standard.spoiler }
const optionRenderer = (name, choice) => standardFactories[name] && choice?.standard ? standardFactories[name](choice.standard).renderers[name] ?? choice : choice
// Standard extensions outside the catalog of data/extensions.json, by the name an engine selects them with. The
// bundle is registered whole; its renderers only where the case names it with `standard` in `renderers`.
const namedBundles = {
  'carve.listTable': standard.listTable, 'carve.semanticSpan': standard.semanticSpan, 'carve.codeCallouts': standard.codeCallouts,
  'carve.wiki': standard.wikilinks,
  'carve.fencedRender.d2': standard.d2, 'carve.fencedRender.graphviz': standard.graphviz, 'carve.fencedRender.dot': standard.graphviz,
  'carve.fencedRender.wavedrom': standard.wavedrom, 'carve.fencedRender.abc': standard.abc, 'carve.fencedRender.plantuml': standard.plantuml,
  'carve.fencedRender.puml': standard.plantuml, 'carve.fencedRender.vega-lite': standard.vegaLite, 'carve.fencedRender.chart': standard.chart,
  'carve.externalLinks': standard.externalLinks, 'carve.headingNumbers': standard.headingNumbers,
  'carve.cite': standard.citations,
  // carve-js 0.2.1 (#7839) returns a bundle from every factory; 0.2.0 returned the definition alone.
  'carve.toc': () => asBundle(standard.tableOfContents(), { 'carve.toc': standard.tocRenderers['carve.toc'] }),
  'carve.tocPlacement': () => asBundle(standard.tocPlacement(), { 'carve.tocPlacement': standard.tocRenderers['carve.tocPlacement'] }),
}
function asBundle(made, renderers) {
  return made.extensions ? made : { extensions: [made], renderers }
}
function namedBundleOptions(options) {
  const transforms = []
  const extensions = []
  const renderers = { ...(options.renderers ?? {}) }
  for (const name of options.extensions) {
    if (!namedBundles[name]) { extensions.push(name); continue }
    const made = namedBundles[name]()
    // A transform-only extension is one definition, not a bundle.
    const bundle = made.extensions ? made : { extensions: [made], renderers: {} }
    extensions.push(...bundle.extensions)
    if (renderers[name] === 'standard') { delete renderers[name]; Object.assign(renderers, bundle.renderers) }
    transforms.push(...(bundle.transforms ?? []))
  }
  return { ...options, extensions, renderers, transforms }
}
// Every other catalog name goes through the table of carve-js `--extensions` (C2-T-010), which registers
// each definition once, so `carve.glossary` with `carve.term` claims `term` once (C2-X-072).
const cliCatalogPath = resolve(jsDir, 'cli/standard-extensions.ts')
const cliCatalog = await load(cliCatalogPath)
const catalogNamed = name => typeof name === 'string' && !namedBundles[name] && !standardDefinitions.has(name) &&
  cliCatalog !== null && (() => { try { cliCatalog.extensionNames([name]); return true } catch { return false } })()
function catalogOptions(options) {
  const choices = options.renderers ?? {}
  const renderers = { ...choices }
  const seen = new Set(options.extensions.filter(name => !catalogNamed(name)).map(name => typeof name === 'string' ? name : name.name))
  const extensions = []
  const transforms = [...(options.transforms ?? [])]
  const listed = new Set()
  for (const name of options.extensions) {
    if (!catalogNamed(name)) { extensions.push(name); continue }
    if (listed.has(name)) continue
    listed.add(name)
    const choice = choices[name]
    // A fixed `{ output }` renderer stays the case's choice; jsOptions turns it into a renderer.
    if (renderers[name] === choice && choice?.output === undefined) delete renderers[name]
    const hostOptions = choice?.standard ?? {}
    const made = cliCatalog.registration([name], new Map([[name, hostOptions]]), true)
    for (const definition of made.extensions) if (!seen.has(definition.name)) { seen.add(definition.name); extensions.push(definition) }
    if (choice === 'standard' || choice?.standard) Object.assign(renderers, made.renderers)
    // carve-js 0.2.1 (#7839) carries transforms on the definitions and gives no transforms list.
    transforms.push(...(made.transforms ?? []))
  }
  return { ...options, extensions, renderers, transforms }
}
function jsOptions(c) {
  let options = { ...(c.options ?? {}) }
  if (c.files) options.includes = { ...(options.includes ?? {}), resolver: resolver(c.files) }
  if (options.extensions?.some(name => namedBundles[name])) options = namedBundleOptions(options)
  if (options.extensions?.some(catalogNamed)) options = catalogOptions(options)
  if (options.extensions) {
    const names = new Set(options.extensions)
    if (names.has('carve.tabs')) names.add('carve.tab')
    options.extensions = [...names].map(name => typeof name === 'string' ? standardDefinitions.get(name) ?? name : name)
  }
  if (options.renderers) options.renderers = Object.fromEntries(Object.entries(options.renderers).map(([name, choice]) => [
    name, choice?.output !== undefined ? fixedRenderer(c, name, choice) : name === 'carve.tabs' ? js.standardTabsRenderer
      ? js.standardTabsRenderer(choice === 'standard' ? {} : choice.standard)
      : choice === 'standard' ? js.tabsRenderer : choice :
      choice === 'standard' ? standardRenderers[name] ?? choice : optionRenderer(name, choice),
  ]))
  // The harness function of conformance/README.md ("Options").
  if (options.codeBlockRenderer) {
    const { syntax, result } = options.codeBlockRenderer
    options.codeBlockRenderer = (node, defaultHtml) => {
      if ((syntax !== undefined && node.syntax !== syntax) || result === null) return undefined
      return typeof result === 'string' ? result.replace(/\{default\}|\{syntax\}/g, token => token === '{default}' ? defaultHtml : node.syntax ?? '') : result
    }
  }
  return options
}
// conformance/README.md: `{ output, trustedRaw }` is a fixed renderer for both channels at the version of the node it renders.
function fixedRenderer(c, name, { output, trustedRaw }) {
  const render = () => structuredClone(output)
  return { version: nodeVersion(c.tree, name) ?? '1', render, buildTime: render, ...(trustedRaw === true ? { trustedRaw } : {}) }
}
function nodeVersion(value, name) {
  if (typeof value !== 'object' || value === null) return undefined
  if (!Array.isArray(value) && value.name === name && typeof value.type === 'string' && typeof value.version === 'string') return value.version
  for (const item of Object.values(value)) {
    const found = nodeVersion(item, name)
    if (found !== undefined) return found
  }
  return undefined
}
// conformance/schema.json `host.documentTransforms`: insert after a pointer, set a heading level or a value.
function hostTransforms(host) {
  return (host?.documentTransforms ?? []).map(({ name, after, insert, setLevel, setValue }) => ({ name, transform: view => {
    const steps = after.split('/').slice(1)
    const index = Number(steps.pop())
    const siblings = steps.reduce((node, step) => node[step], view)
    if (setLevel !== undefined) siblings[index].level = setLevel
    else if (setValue !== undefined) siblings[index].value = setValue
    else siblings.splice(index + 1, 0, structuredClone(insert))
    return view
  } }))
}
const parseOptions = options => Object.fromEntries(Object.entries(options).filter(([key]) => ['includes', 'extensions', 'headingIds', 'positions'].includes(key)))
const lintOptions = options => Object.fromEntries(Object.entries(options).filter(([key]) => ['includes', 'extensions', 'rules', 'platforms', 'headingIds'].includes(key)))
// A catalog extension adds `renderers` and `transforms` for rendering; parse and lint refuse both (C2-H-137) unless the case gave them.
const withoutBundleKeys = (options, given = {}) => Object.fromEntries(Object.entries(options)
  .filter(([key]) => !['renderers', 'transforms'].includes(key) || key in given))
function jsRun(c) {
  if (c.host?.limits && typeof jsLimitHook?.withSnippetLimits !== 'function') return { unsupported: 'host limits are not offered' }
  return jsLimitHook ? jsLimitHook.withSnippetLimits(c.host?.limits, () => jsRunCase(c)) : jsRunCase(c)
}
function jsRunCase(c) {
  if (!js.standardTabsRenderer && Object.values(c.options?.renderers ?? {}).some(renderer => renderer !== 'standard')) {
    return { unsupported: 'standard renderer host options are not offered' }
  }
  const input = sourceOf(c)
  const kind = c.kind
  let options
  try { options = jsOptions(c) } catch (e) { return { accepted: false, error: e.name, message: e.message, path: e.path, ...errorFields(e) } }
  try {
    if (kind === 'equivalent') return { applies: same(withoutSourcePositions(js.parse(input, parseOptions(options))), withoutSourcePositions(js.parse(c.equivalentInput, parseOptions(options)))) }
    if (kind === 'refused-tree' || kind === 'supplied-tree' || kind === 'tree') {
      const tree = js.decodeTree(c.json ?? JSON.stringify(c.tree), undefined, options.extensions, c.annotations)
      return { accepted: true, tree }
    }
    if (kind === 'layout-fixture') {
      // The writer is the call that reads a supplied sidecar (C2-W-001); it gets the tree of the sidecar's source.
      const source = c.input ? Buffer.from(c.input.replaceAll(' ', ''), 'hex') : c.layout.source
      const parsed = js.parseWithLayout(source)
      try { layoutWriter.writeWithDiagnostics(parsed.tree, { layout: c.layout }) }
      catch (e) { return { accepted: false, error: e.name, path: e.path } }
      return { accepted: true, layout: parsed.layout }
    }
    if (kind === 'cli') return { unsupported: 'CLI replay is measured separately from the library runner' }
    if (kind === 'export') {
      if (!exporter) return { unsupported: 'the exports are not offered' }
      const { includes, extensions, ...rest } = withoutBundleKeys(options, c.options)
      // The parse alone claims extensions and reads the files of the case.
      const parsing = { ...(extensions ? { extensions } : {}), ...(c.files ? { includes } : {}) }
      const r = exporter.exportTo(c.to, js.parse(input, parsing), c.files || includes === undefined ? rest : { includes, ...rest })
      return { output: r.output, diagnostics: r.diagnostics }
    }
    if (kind === 'migrate') { const r = js.migrateTree(c.tree, options); return { tree: (r.tree ?? r.document), diagnostics: r.diagnostics } }
    if (kind === 'import') { const r = importer.importDocument(c.input ?? c.html, { from: c.importFormat ?? 'html', ...options }); return { tree: (r.tree ?? r.document), carve: r.source, diagnostics: r.diagnostics, suppressed: r.suppressedDiagnostics } }
    if (kind === 'position') {
      if (typeof js.positionOf !== 'function') return { unsupported: 'positionOf is not offered' }
      const r = js.positionOf(input, c.offset)
      return { line: r.line, column: r.column }
    }
    if (kind === 'diff' || kind === 'patch' || kind === 'fingerprint') {
      if (!treePatch) return { unsupported: 'diffTree, applyPatch and the fingerprints are not offered' }
      const tree = source => js.parse(source, { positions: false })
      if (kind === 'fingerprint' && c.json !== undefined) return { fingerprint: treePatch.treeFingerprint(js.decodeTree(c.json)) }
      if (kind === 'fingerprint') return { fingerprint: c.of === 'tree' ? treePatch.treeFingerprint(tree(input)) : treePatch.sourceFingerprint(input) }
      if (kind === 'diff') {
        const patch = treePatch.diffTree(tree(input), tree(c.inputAfter))
        return { patch, applies: same(JSON.parse(js.encodeTree(treePatch.applyPatch(tree(input), patch))), JSON.parse(js.encodeTree(tree(c.inputAfter)))) }
      }
      const fingerprint = c.fingerprintOf === undefined ? undefined : treePatch.treeFingerprint(tree(c.fingerprintOf))
      return { tree: treePatch.applyPatch(tree(input), c.patch, { fingerprint }) }
    }
    if (kind === 'source-patch') {
      if (typeof sourcePatch?.applySourcePatch !== 'function') return { unsupported: 'applySourcePatch is not offered' }
      return { carve: sourcePatch.applySourcePatch(input, c.sourcePatch) }
    }
    if (kind === 'reversible-patch') {
      if (typeof reversiblePatch?.applyReversibleTreePatch !== 'function') return { unsupported: 'applyReversibleTreePatch is not offered' }
      return { tree: reversiblePatch.applyReversibleTreePatch(js.parse(input, { positions: false }), c.reversiblePatch, c.direction) }
    }
    if (kind === 'tree-fixture') return { tree: js.parse(input, parseOptions(options)), accepted: true }
    if (kind === 'write') {
      const writeOptions = { ...options, ...(c.layout ? { layout: c.layout } : {}) }
      const writer = c.layout ? layoutWriter : js
      if (c.expected?.refusal) return { carve: writer.write(c.tree, writeOptions) }
      const r = writer.writeWithDiagnostics(c.tree, writeOptions)
      return { carve: r.source, diagnostics: r.diagnostics }
    }
    if (kind === 'format' || kind === 'write-example') {
      const r = js.formatWithDiagnostics(typeof input === 'string' ? input : new TextDecoder().decode(input), options)
      return { carve: r.source, diagnostics: r.diagnostics, ...(kind === 'write-example' ? { ...(c.expected.html !== undefined ? { html: js.render(input, parseOptions(options)) } : {}), tree: js.parse(input, parseOptions(options)) } : {}) }
    }
    if (kind === 'layout') { const r = js.parseWithLayout(input, options); return { tree: (r.tree ?? r.document), layout: r.layout, diagnostics: r.diagnostics } }
    if (kind === 'parse') { const r = js.parseWithDiagnostics(input, withoutBundleKeys(options, c.options)); return { tree: (r.tree ?? r.document), diagnostics: r.diagnostics, suppressed: r.suppressedDiagnostics } }
    if (kind === 'view') {
      if (typeof js.renderView !== 'function') return { unsupported: 'renderView is not offered' }
      return { tree: js.renderView(c.tree ?? input, options) }
    }
    if (kind === 'lint') return { diagnostics: js.lint(typeof input === 'string' ? input : input.toString('utf8'), withoutBundleKeys(options, c.options)), ...(c.area === 'examples' ? { tree: js.parse(input, parseOptions(options)) } : {}) }
    if (kind === 'render' || kind === 'include') {
      if (c.host && typeof js.renderWithDocumentTransforms !== 'function') return { unsupported: 'renderWithDocumentTransforms is not offered' }
      const { transforms = [], ...renderOptions } = options
      const r = c.host || transforms.length
        ? js.renderWithDocumentTransforms(c.tree ?? input, [...transforms, ...hostTransforms(c.host)], renderOptions)
        : js.renderWithDiagnostics(c.tree ?? input, renderOptions)
      const diagnostics = c.area === 'examples' && c.expected?.diagnostics ? [...r.diagnostics, ...js.lint(input, lintOptions(options))] : r.diagnostics
      return { html: r.html, diagnostics, suppressed: r.suppressedDiagnostics, ...(c.tree ? {} : { tree: js.parse(input, parseOptions(options)) }) }
    }
    return { unsupported: `unknown kind ${kind}` }
  } catch (e) { return { accepted: false, error: e.name, message: e.message, path: e.path, diagnostics: e.diagnostics, ...errorFields(e) } }
}
// The fields of data/errors.json beside path and diagnostics (C2-T-080), as the error carries them.
function errorFields(e) {
  const fields = {}
  for (const key of ['reason', 'option', 'profile', 'limit', 'from']) if (e?.[key] !== undefined) fields[key] = e[key]
  return fields
}
async function cliRun(c, engine) {
  const dir = mkdtempSync(join(tmpdir(), `carve-next2-${engine}-`))
  for (const [name, content] of Object.entries(c.files ?? {})) {
    const path = resolve(dir, name)
    if (!path.startsWith(dir + '/')) throw new Error(`unsafe fixture path: ${name}`)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content.text ?? Buffer.from(content.bytes.replaceAll(' ', ''), 'hex'))
  }
  const commands = {
    js: [process.execPath, resolve(jsDir, jsV2 ? 'dist/cli2.js' : 'dist/cli.js')],
    php: ['php', resolve(phpDir, existsSync(resolve(phpDir, 'v2/bin/carve2')) ? 'v2/bin/carve2' : 'bin/carve')],
    rs: [resolve(process.env.CARVE_RS_BIN ?? resolve(root, 'target/debug/carve'))],
  }
  const [file, ...prefix] = commands[engine]
  if (!existsSync(file) && file !== 'php') return { unsupported: `${engine} 0.2 CLI is not built` }
  const invoke = input => spawnAsync(file, [...prefix, ...(c.args ?? [])], { cwd: dir, input, timeout: 15_000 })
  const run = await invoke(c.stdin ?? '')
  if (run.error) return { error: String(run.error) }
  // C2-T-019: an entry with `includedBy` ends its line with ` (included from SITES)`.
  const includedFrom = line => / \(included from (.+)\)$/.exec(line)?.[1] ?? null
  const diagnostics = stream => stream.split('\n').flatMap(line => {
    const match = /^(.+):(\d+):(\d+): (error|warning|hint) ([\w/-]+) /.exec(line)
    if (match) return [{ file: match[1], line: Number(match[2]), column: Number(match[3]), severity: match[4], code: match[5], includedFrom: includedFrom(line) }]
    const unplaced = /^(.+): (error|warning|hint) ([\w/-]+) /.exec(line)
    return unplaced ? [{ file: unplaced[1], severity: unplaced[2], code: unplaced[3], includedFrom: includedFrom(line) }] : []
  })
  const filesAfter = {}
  for (const name of Object.keys(c.expected?.filesAfter ?? {})) {
    const path = resolve(dir, name)
    if (!path.startsWith(dir + '/')) throw new Error(`unsafe fixture path: ${name}`)
    if (!existsSync(path)) filesAfter[name] = null
    else if (c.expected.filesAfter[name]?.json !== undefined) {
      try { filesAfter[name] = { json: JSON.parse(readFileSync(path, 'utf8')) } } catch { filesAfter[name] = { text: readFileSync(path, 'utf8') } }
    } else filesAfter[name] = { text: readFileSync(path, 'utf8') }
  }
  let stdoutJson
  try { stdoutJson = JSON.parse(run.stdout) } catch { /* a non-JSON command */ }
  return { status: run.status, stdout: run.stdout, stdoutJson, stderrCategory: run.stderr.match(/^carve\[([^\]]+)\]:/)?.[1] ?? null, stdoutDiagnostics: diagnostics(run.stdout), stderrDiagnostics: diagnostics(run.stderr), filesAfter }
}
// CLI cases are independent processes, so they run in parallel.
function spawnAsync(file, argv, { cwd, input, timeout }) {
  return new Promise(done => {
    const child = spawn(file, argv, { cwd })
    const out = [], err = []
    let error, bytes = 0
    const timer = setTimeout(() => { error ??= Object.assign(new Error(`${file} timed out`), { code: 'ETIMEDOUT' }); child.kill('SIGKILL') }, timeout)
    // The 20 MB cap spawnSync's maxBuffer gave: a runaway engine is a case failure, not an exhausted runner.
    const collect = into => chunk => {
      bytes += chunk.length
      if (bytes > 20 * 1024 * 1024) { error ??= Object.assign(new Error(`${file} output over 20 MB`), { code: 'ENOBUFS' }); child.kill('SIGKILL') } else into.push(chunk)
    }
    child.stdout.on('data', collect(out))
    child.stderr.on('data', collect(err))
    // A command can exit before reading input it never needed; its status and output still stand.
    child.stdin.on('error', e => { if (e.code !== 'EPIPE') error ??= e })
    child.on('error', e => { error ??= e })
    child.on('close', status => { clearTimeout(timer); done({ status, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8'), error }) })
    if (input) child.stdin.end(input)
    else child.stdin.end()
  })
}
function batch(command, cmdArgs, env, cases) {
  const run = spawnSync(command, cmdArgs, { input: JSON.stringify(cases), encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: 18 * 60_000, env: { ...process.env, ...env } })
  if (run.error || run.status !== 0) throw new Error(`${command} failed: ${run.error ?? run.stderr.slice(0, 3000)}`)
  const output = JSON.parse(run.stdout)
  if (!Array.isArray(output) || output.length !== cases.length) throw new Error(`${command}: expected ${cases.length} records, got ${output.length}`)
  return output
}
// Fingerprint before the replay: the JS run decorates supplied trees, and a fingerprint must not depend on which engines ran.
const currentCases = Object.fromEntries(work.map(c => [caseKey(c), caseFingerprint(c, ruleById)]))
const started = Date.now()
const runners = {
  js: cases => cases.map(jsRun),
  php: cases => batch('php', [resolve(root, 'scripts/next2-readiness-php.php')], { CARVE_PHP_DIR: phpDir }, cases),
  rs: cases => batch(resolve(process.env.CARVE_RS_READINESS_BIN ?? resolve(root, 'target/debug/carve-next2-readiness')), [], {}, cases),
}
const outputs = {}
for (const engine of ['js', 'php', 'rs']) if (engineList.includes(engine)) outputs[engine] = runners[engine](work)
// Older Rust hosts refuse the unrecognized hook at /host. Keep that as unsupported,
// while a host that accepts limits keeps its actual result for comparison.
if (outputs.rs) work.forEach((c, i) => {
  const actual = outputs.rs[i]
  if (c.host?.limits && actual?.error === 'CarveOptionError' && actual.path === '/host' && actual.message === 'option host: unknown field limits') {
    outputs.rs[i] = { unsupported: 'host limits are not offered' }
  }
})
if (writerEscapeGate || writerEscapeMeasure) {
  if (engineList.join(',') !== 'js,php,rs') throw new Error('writer escape divergence needs js,php,rs')
  const reportPath = process.argv.find(a => a.startsWith('--escape-report='))?.slice(16)
  runWriterEscapeDivergence(work, outputs, engineHeads, {
    baselinePath: resolve(root, 'scripts/writer-escape-divergence-baseline.json'),
    reportPath: reportPath ? resolve(root, reportPath) : null,
    measureOnly: writerEscapeMeasure,
  })
}
// Engine CI skips this: a pull request that fixes a listed case cannot edit the manifest in this repository.
const fixtureCases = corpusPath || writerEscapeSample || extensionsOnly || Number.isFinite(limit) || args.has('--skip-import-fixtures') ? []
  : expectedFailureCases(resolve(spec, 'conformance/import'))
const fixtureOutputs = fixtureCases.length ? Object.fromEntries(engineList.map(engine => [engine, runners[engine](fixtureCases)])) : {}
const staleFixtureFailures = passingExpectedFailures(fixtureCases, fixtureOutputs)
for (const [engine, records] of Object.entries(fixtureOutputs)) {
  const unmeasured = records.filter(lacksParser).length
  if (unmeasured) console.warn(`${engine}: ${unmeasured} import fixtures not measured, the Markdown or Djot parser package is not installed (scripts/install-carve-php.sh)`)
}
const cliJobs = Object.entries(outputs).flatMap(([engine, output]) => work.flatMap((c, i) => c.kind === 'cli' ? [{ engine, output, c, i }] : []))
let nextCli = 0
await Promise.all(Array.from({ length: availableParallelism() }, async () => {
  while (nextCli < cliJobs.length) { const { engine, output, c, i } = cliJobs[nextCli++]; output[i] = await cliRun(c, engine) }
}))
const forbiddenReports = forbiddenCatalogReports(work, outputs, rules)
const results = {}
const extensionResults = {}
for (const [engine, output] of Object.entries(outputs)) {
  const compared = allowOtherBackslashes({
    cases: work, outputs: output, compared: work.map((c, i) => compare(c, output[i])),
    matches: (d, wanted, c) => diagMatches(d, typeof wanted === 'string' ? { code: wanted } : wanted, c),
    ask: runners[engine],
  })
  const rows = work.map((c, i) => ({ area: c.area, kind: c.kind, id: c.id, extension: c.extension, ...settle(c, compared[i]) }))
  results[engine] = rows.filter(row => row.area !== 'extensions')
  // A failing extension case keeps the engine's HTML, so a ticket can quote it.
  extensionResults[engine] = rows.flatMap((row, i) => row.area !== 'extensions' ? []
    : [row.status === 'fail' ? { ...row, html: output[i]?.html, error: output[i]?.error, message: output[i]?.message } : row])
}
if (corpusPath) {
  // Raw per-case outcomes; scripts/sweep-corpus.mjs applies the allow list.
  const failures = Object.fromEntries(Object.entries(outputs).map(([engine, output]) => [engine, Object.fromEntries(results[engine]
    .flatMap((row, i) => row.status === 'pass' ? [] : [[row.id, { status: row.status, fields: row.fields, carve: output[i]?.carve, output: output[i]?.output, error: output[i]?.error ?? output[i]?.unsupported }]]))]))
  writeFileSync(jsonPath, JSON.stringify({ schema: 1, corpus: corpusPath, cases: work.length, engineHeads, durationSeconds: Math.round((Date.now() - started) / 1000), failures }) + '\n')
  console.log(`Corpus replay: ${work.length} cases, ${Object.entries(failures).map(([engine, rows]) => `${engine} ${Object.keys(rows).length} not passing`).join(', ')}.`)
  process.exit()
}
const extensionLines = extensionReport(extensionCases, extensionResults)
const failedExtensions = extensionFailures(extensionResults)
if (extensionsOnly) {
  console.log(extensionLines.join('\n'))
  writeFileSync(mdPath, extensionLines.join('\n') + '\n')
  writeFileSync(jsonPath, JSON.stringify({ engineHeads, extensions: extensionResults }, null, 2) + '\n')
  if (failedExtensions.length) {
    console.error(`Readiness extension failures:\n${failedExtensions.join('\n')}`)
    process.exitCode = 1
  }
  process.exit()
}

// Every catalog row is accounted for. Cases with no stated trigger are unsupported evidence, not a silent pass.
const catalog = {}
const lintAgreement = {}
for (const [engine, rows] of Object.entries(results)) catalog[engine] = rules.map(rule => {
  const uses = work.flatMap((c, i) => ((isExtension(c) ? undefined : c.expected)?.diagnostics ?? []).filter(d => (typeof d === 'string' ? d : d.code) === rule.id).map(d => ({ c, actual: outputs[engine][i], wanted: typeof d === 'string' ? { code: d } : d })))
  const unsupported = uses.filter(u => u.actual?.unsupported).length
  const failed = uses.filter(u => !u.actual?.unsupported && !u.actual?.diagnostics?.some(d => diagMatches(d, u.wanted, u.c))).length
  const percent = (passed, total) => total ? Number((passed / total * 100).toFixed(2)) : 0
  const rangeUses = uses.filter(u => ['line', 'column', 'endLine', 'endColumn'].some(k => u.wanted[k] !== undefined))
  const matchingRange = u => u.actual?.diagnostics?.some(d => {
    if (d.code !== u.wanted.code) return false
    const source = d.file ? fileSource(u.c.files?.[d.file]) : (u.c.html ?? sourceOf(u.c))
    const place = diagPlace(d, source)
    return ['line', 'column', 'endLine', 'endColumn'].every(k => u.wanted[k] === undefined || place[k] === u.wanted[k])
  })
  return {
    id: rule.id, catalogStatus: rule.status,
    status: catalogRole(rule.status) !== 'shared' ? catalogRole(rule.status) : uses.length === 0 || unsupported === uses.length ? 'unsupported' : failed > 0 ? 'fail' : 'pass',
    cases: uses.length, messageTemplate: !!rule.messages,
    idPercent: percent(uses.filter(u => u.actual?.diagnostics?.some(d => d.code === rule.id)).length, uses.length),
    rangePercent: percent(rangeUses.filter(matchingRange).length, rangeUses.length),
    messagePercent: rule.messages ? percent(uses.filter(u => u.actual?.diagnostics?.some(d => d.code === rule.id && messageMatches(d, u.wanted))).length, uses.length) : null,
    agreement: percent(uses.length - unsupported - failed, uses.length),
  }
})
for (const engine of Object.keys(outputs)) {
  const probes = work.flatMap((c, i) => ((isExtension(c) ? undefined : c.expected)?.diagnostics ?? []).map(d => ({ c, actual: outputs[engine][i], wanted: typeof d === 'string' ? { code: d } : d })))
  const ranges = probes.filter(p => ['line', 'column', 'endLine', 'endColumn'].some(k => p.wanted[k] !== undefined))
  const messages = probes.filter(p => ruleById.get(p.wanted.code)?.messages)
  const percent = (ok, total) => total ? Number((ok / total * 100).toFixed(2)) : 0
  lintAgreement[engine] = {
    idPercent: percent(probes.filter(p => p.actual?.diagnostics?.some(d => d.code === p.wanted.code)).length, probes.length),
    rangePercent: percent(ranges.filter(p => p.actual?.diagnostics?.some(d => {
      if (d.code !== p.wanted.code) return false
      const source = d.file ? fileSource(p.c.files?.[d.file]) : (p.c.html ?? sourceOf(p.c))
      const place = diagPlace(d, source)
      return ['line', 'column', 'endLine', 'endColumn'].every(k => p.wanted[k] === undefined || place[k] === p.wanted[k])
    })).length, ranges.length),
    messagePercent: percent(messages.filter(p => p.actual?.diagnostics?.some(d => d.code === p.wanted.code && messageMatches(d, p.wanted))).length, messages.length),
    probes: probes.length, rangeProbes: ranges.length, messageProbes: messages.length,
  }
}

async function replay() {
  const { upgrade, canWriteUpgrade } = await import(pathToFileURL(resolve(jsDir, 'upgrade/src/index.ts')))
  const { lintCarve } = await import(pathToFileURL(resolve(jsDir, 'build/engine-0.1/lint.js')))
  const kinds = new Map([...JSON.parse(readFileSync(resolve(jsDir, 'upgrade/data/entries.json'), 'utf8')).extensions, ...read('data/upgrade-map.json').source.map(row => ({ id: row.toolEntry ?? row.id, class: row.kind }))].map(row => [row.id, row.class]))
  const malformed = new Set(Object.keys(JSON.parse(readFileSync(resolve(root, 'scripts/next2-readiness-malformed.json'), 'utf8')).rules))
  const lintOf = source => { try { return lintCarve(source) } catch { return [] } }
  const sources = new Map()
  for (const name of readdirSync(resolve(root, 'tests/upgrade-replay/pack')).filter(n => n.endsWith('.json'))) {
    const rows = JSON.parse(readFileSync(resolve(root, 'tests/upgrade-replay/pack', name), 'utf8'))
    for (const row of rows) if (typeof row.source === 'string') sources.set(`pack/${name}/${row.id}`, row.source)
  }
  function exampleFiles(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) exampleFiles(path)
      else if (entry.name.endsWith('.md')) {
        const text = readFileSync(path, 'utf8')
        let n = 0
        for (const match of text.matchAll(/^```(?:carve|crv)\s*\n([\s\S]*?)^```\s*$/gm)) sources.set(`example/${path.slice(root.length + 1)}/${++n}`, match[1])
      }
    }
  }
  exampleFiles(resolve(root, 'tests/upgrade-replay/examples'))
  const all = [...sources]
  const selected = Number.isFinite(limit) ? all.slice(0, limit) : all
  const out = { total: selected.length, pass: 0, explained: 0, blocked: 0, mismatches: 0, noMappedRow: 0, blockedIds: [], noMappedIds: [], classes: { a: 0, b: 0, c: 0, d: 0 }, blockedClasses: {}, samples: [] }
  const block = (id, cls) => { out.blocked++; out.blockedIds.push(id); out.classes[cls]++; out.blockedClasses[id] = cls }
  out.sourceDigests = groupDigests(all)
  for (const [id, source] of selected) {
    try {
      const r = upgrade(source)
      if (r.check === 'pass' || r.check === 'explained') out[r.check]++
      if (r.check === 'mismatch') {
        out.mismatches++
        const noMapped = r.records.some(rec => rec.entry === 'upgrade-mismatch' && /no mapped row/i.test(rec.message ?? ''))
        if (noMapped) { out.noMappedRow++; out.noMappedIds.push(id) }
        if (out.samples.length < 15) out.samples.push({ id, records: r.records.filter(rec => rec.class === 'mismatch').slice(0, 2) })
      }
      if (!canWriteUpgrade(r)) block(id, upgradeClass({ records: r.records, lint: lintOf(source), kinds, malformed }))
    } catch (error) {
      out.mismatches++; block(id, upgradeClass({ error: String(error), kinds, malformed }))
      if (out.samples.length < 15) out.samples.push({ id, error: String(error) })
    }
  }
  out.noMappedShare = out.mismatches ? Number((out.noMappedRow / out.mismatches * 100).toFixed(2)) : 0
  out.originClasses = upgradeClassCounts(out.blockedClasses)
  out.originTotals = Object.fromEntries(upgradeOrigins.map(origin => [origin, selected.filter(([id]) => id.startsWith(`${origin}/`)).length]))
  return out
}
// The upgrade replay runs the carve-js upgrade tool; --skip-upgrade leaves it to the full readiness job.
const upgrade = useJs && !args.has('--skip-upgrade') ? await replay() : null
function tally(rows) { return { pass: rows.filter(x => x.status === 'pass').length, fail: rows.filter(x => x.status === 'fail').length, unsupported: rows.filter(x => x.status === 'unsupported').length, excluded: rows.filter(x => x.status === 'excluded').length, engineLocal: rows.filter(x => x.status === 'engine-local').length } }
const counts = {}
for (const engine of engineList) {
  counts[engine] = {}
  for (const area of ['clauses', 'examples', 'trees']) counts[engine][area] = tally(results[engine].filter(r => r.area === area))
  counts[engine].extensions = tally(extensionResults[engine])
  counts[engine].catalog = tally(catalog[engine])
}
if (upgrade) {
  const upgradeFail = upgradeBarFail(upgrade.originClasses)
  counts.js.upgrade = { pass: upgrade.originTotals.example - upgradeFail, fail: upgradeFail, unsupported: 0, excluded: 0, engineLocal: 0 }
}
const caseFailures = Object.fromEntries(Object.entries(results).map(([engine, rows]) => [engine, Object.fromEntries([...rows, ...extensionResults[engine]].filter(row => row.status !== 'pass' && row.status !== 'engine-local').map(row => [`${row.area}/${row.kind}/${row.id}`, row.status]))]))
const catalogRules = Object.fromEntries(Object.entries(catalog).map(([engine, rows]) => [engine, Object.fromEntries(rows.map(row => [row.id, { status: row.status, idPercent: row.idPercent, rangePercent: row.rangePercent, messagePercent: row.messagePercent }]))]))
// Per area/kind tallies feed the published per-area numbers (scripts/conformance-publish.mjs).
const kindCounts = Object.fromEntries(Object.entries(results).map(([engine, rows]) => {
  const keys = [...new Set(rows.map(row => `${row.area}/${row.kind}`))].sort()
  return [engine, Object.fromEntries(keys.map(key => [key, tally(rows.filter(row => `${row.area}/${row.kind}` === key))]))]
}))
const report = { schema: 1, generatedAt: new Date().toISOString(), durationSeconds: Math.round((Date.now() - started) / 1000), engineHeads, counts, kindCounts, lintAgreement, upgrade, failures: Object.fromEntries(Object.entries(results).map(([k,v]) => [k, v.filter(r => r.status !== 'pass')])), catalog }
const ready = (engine, areas) => Object.values(areas).every(row => row.fail + row.unsupported === 0) && !forbiddenReports.some(item => item.startsWith(`${engine}/`))
const lines = ['# Carve 0.2 engine readiness', '', ...Object.entries(engineHeads).map(([engine, head]) => `${engine} commit: \`${head}\``), '', '| Engine | Area | Pass | Fail | Unsupported | Excluded: obsolete/void | Engine-local | Agreement | Ready |', '|---|---|---:|---:|---:|---:|---:|---:|---|']
for (const [engine, areas] of Object.entries(counts)) for (const [area, row] of Object.entries(areas)) {
  const total = row.pass + row.fail + row.unsupported
  lines.push(`| ${engine} | ${area} | ${row.pass} | ${row.fail} | ${row.unsupported} | ${row.excluded} | ${row.engineLocal} | ${total ? (row.pass / total * 100).toFixed(1) : '0.0'}% | ${row.fail + row.unsupported === 0 && (area !== 'catalog' || !forbiddenReports.some(item => item.startsWith(`${engine}/`))) ? 'yes' : 'no'} |`)
}
lines.push('', `Engine ready (upgrade bar counts only real example (b) tool defects and (d) unmapped sources; all origins remain in the regression gate): ${Object.entries(counts).map(([engine, areas]) => `${engine} ${ready(engine, areas) ? 'yes' : 'no'}`).join(', ')}.`)
lines.push('', '| Engine | Unsupported kind | Cases |', '|---|---|---:|')
for (const [engine, rows] of Object.entries(results)) {
  const kinds = new Map()
  for (const row of rows.filter(r => r.status === 'unsupported')) kinds.set(row.kind, (kinds.get(row.kind) ?? 0) + 1)
  for (const [kind, count] of [...kinds].sort(([a], [b]) => a.localeCompare(b))) lines.push(`| ${engine} | ${kind} | ${count} |`)
}
if (upgrade) lines.push('', `Upgrade replay: ${upgrade.total} sources, ${upgrade.mismatches} mismatches, ${upgrade.noMappedRow} with no mapped row (${upgrade.noMappedShare}%), ${upgrade.blocked} blocked.`)
if (upgrade) lines.push('', 'Blocked upgrade sources by origin and class. Only real example sources in (b) tool defect or (d) unmapped count against Engine ready; generated-pack sources remain in the regression gate.', '', '| Origin | Sources | (a) Report row | (b) Tool defect | (c) Malformed 0.1 | (d) Unmapped | Counts against Engine ready |', '|---|---:|---:|---:|---:|---:|---|')
if (upgrade) for (const origin of upgradeOrigins) lines.push(`| ${origin} | ${upgrade.originTotals[origin]} | ${upgradeClasses.map(cls => upgrade.originClasses[origin][cls]).join(' | ')} | ${origin === 'example' ? '(b), (d)' : 'none'} |`)
lines.push('', `Runner wall time: ${report.durationSeconds} seconds.`)
lines.push('', '| Engine | Lint ID | Range | Message |', '|---|---:|---:|---:|')
for (const [engine, item] of Object.entries(lintAgreement)) lines.push(`| ${engine} | ${item.idPercent}% | ${item.rangePercent}% | ${item.messagePercent}% |`)

// Gate: compare every conformance case against the baseline. Rule percentages and lint agreement are reported only.
const sampled = Number.isFinite(limit) || writerEscapeSample
// --no-baseline: the engine CI ratchet compares two replays of its own (conformance-ratchet.mjs), not this file.
const stored = existsSync(baselinePath) && !args.has('--no-baseline') ? JSON.parse(readFileSync(baselinePath, 'utf8')) : null
if (stored && !stored.cases && !args.has('--write-baseline')) throw new Error('The readiness baseline has no per-case fingerprints (schema 1); regenerate it with --write-baseline')
const baseline = stored?.cases ? stored : null
const caseByKey = new Map(work.map(c => [caseKey(c), c]))
const statusIds = listedGaps(readFileSync(resolve(spec, 'STATUS.md'), 'utf8'))
const verdicts = {}
if (baseline) for (const engine of engineList) {
  verdicts[engine] = classify({ baselineCases: baseline.cases, baselineFailures: baseline.caseFailures[engine], currentCases, currentFailures: caseFailures[engine], listed: key => isListed(statusIds, caseByKey.get(key)) })
  if (sampled) verdicts[engine].regressions = []
}
const upgradeVerdict = upgrade && baseline && !sampled
  ? classifyUpgrade({ baselineDigests: baseline.upgrade.sourceDigests, currentDigests: upgrade.sourceDigests, baselineIds: baseline.upgrade.blockedIds, currentIds: upgrade.blockedIds, baselineClasses: baseline.upgrade.blockedClasses, currentClasses: upgrade.blockedClasses })
  : { regressions: [], gaps: [] }
const headMismatch = args.has('--baseline-heads') && baseline ? Object.keys(engineHeads).filter(engine => engineHeads[engine] !== baseline.engineHeads[engine]) : []
const regressions = [
  ...extensionGate(failedExtensions, Boolean(baseline) && !sampled),
  ...forbiddenReports.map(report => `excluded catalog diagnostic on clause case: ${report}`),
  ...headMismatch.map(engine => `${engine}: checked out ${engineHeads[engine]}, the baseline names ${baseline.engineHeads[engine]}`),
  ...Object.entries(verdicts).flatMap(([engine, v]) => v.regressions.map(r => `${engine}/${r.key}: ${r.old} became ${r.now}`)),
  ...upgradeVerdict.regressions.map(id => `upgrade: source ${id} is newly blocked or moved to a readiness class (${upgrade.blockedClasses[id]})`),
]
report.verdict = { regressions, forbiddenReports, engines: verdicts, upgrade: upgradeVerdict, listedIds: [...statusIds].sort() }
if (baseline) {
  const sample = (rows, n = 40) => rows.slice(0, n).map(r => '`' + r.key + '` (' + (r.reason ?? r.old) + (r.now ? ', ' + r.now : '') + ')').join(', ') + (rows.length > n ? `, and ${rows.length - n} more` : '')
  lines.push('', '## Baseline comparison', '', 'Regressions fail the job: a case whose input and expectation match the baseline and that now does worse. New cases and cases whose expectation changed are expected engine gaps. Listed gaps are named in the "Engine gaps" sections of `spec/0.2/STATUS.md`.', '')
  lines.push('| Engine | Regressions | Gaps listed | Gaps unlisted | Known failures | Newly passing | New cases | Changed cases |', '|---|---:|---:|---:|---:|---:|---:|---:|')
  for (const [engine, v] of Object.entries(verdicts)) lines.push(`| ${engine} | ${v.regressions.length} | ${v.gaps.listed.length} | ${v.gaps.unlisted.length} | ${v.known.length} | ${v.improved.length} | ${v.added} | ${v.changed} |`)
  lines.push('', `Upgrade replay: ${upgradeVerdict.regressions.length} regressions, ${upgradeVerdict.gaps.length} newly blocked sources in new or changed files.`)
  for (const [engine, v] of Object.entries(verdicts)) {
    if (v.regressions.length) lines.push('', `${engine} regressions: ${sample(v.regressions)}.`)
    if (v.gaps.listed.length) lines.push('', `${engine} listed gaps: ${sample(v.gaps.listed)}.`)
    if (v.gaps.unlisted.length) lines.push('', `${engine} unlisted gaps: ${sample(v.gaps.unlisted)}.`)
    if (v.improved.length) lines.push('', `${engine} newly passing: ${sample(v.improved)}.`)
  }
  if (headMismatch.length) lines.push('', `Engine checkout differs from the baseline heads: ${headMismatch.join(', ')}.`)
}
lines.push('', ...extensionLines)
report.extensions = extensionResults
writeFileSync(jsonPath, JSON.stringify(report, null, 2) + '\n')
writeFileSync(mdPath, lines.join('\n') + '\n')
console.log(lines.join('\n'))
const nextBaseline = () => JSON.stringify({ schema: 2, engineHeads, cases: currentCases, caseFailures, counts, lintAgreement, catalogRules, upgrade: upgrade && { total: upgrade.total, blocked: upgrade.blocked, mismatches: upgrade.mismatches, noMappedRow: upgrade.noMappedRow, blockedIds: upgrade.blockedIds, classes: upgrade.classes, blockedClasses: upgrade.blockedClasses, noMappedIds: upgrade.noMappedIds, sourceDigests: upgrade.sourceDigests } }, null, 2) + '\n'
if (sampled) console.log('Sampled run; baseline comparison skipped.')
else if (baselineOut) writeFileSync(resolve(root, baselineOut), nextBaseline())
if (regressions.length) console.error(`Readiness regressions:\n${regressions.join('\n')}`)
if (regressions.length && args.has('--report-only') && process.env.GITHUB_ACTIONS) for (const line of regressions) console.log(`::warning title=Readiness regression::${line}`)
if (forbiddenReports.length) process.exitCode = 1
if (staleFixtureFailures.length) {
  console.error(`Import fixtures listed in expectedFails that pass; remove them from spec/0.2/conformance/import/manifest.json:\n${staleFixtureFailures.join('\n')}`)
  process.exitCode = 1
}
if (args.has('--write-baseline') && engineList.length < 3) throw new Error('--write-baseline needs all three engines; drop --engines')
if (args.has('--write-baseline') && !upgrade) throw new Error('--write-baseline needs the upgrade replay; drop --skip-upgrade')
if (args.has('--write-baseline') && !sampled) {
  if (regressions.length && !args.has('--force')) throw new Error('Cannot write the readiness baseline over regressions; fix them, or pass --force and give the reason in the commit')
  writeFileSync(baselinePath, nextBaseline())
} else if (regressions.length && !args.has('--report-only')) process.exitCode = 1
