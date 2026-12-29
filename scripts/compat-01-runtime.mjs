// Run tagged carve-js tests unchanged, replay string outputs, and prepare a dry-run ledger patch.
// node scripts/compat-01-runtime.mjs --old ../carve-js-01 --current ../carve-js --out _trial --top 20
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { DATA_DIR, isMain, serializeData } from './compat-01.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 16)
const KEY = (row) => JSON.stringify([row.file, row.test, row.input])

export function topFiles(rows, count) {
  const counts = new Map()
  for (const row of rows) if (row.status === 'open') counts.set(row.file, (counts.get(row.file) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, count).map(([file]) => file)
}

function args(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i += 2) out[argv[i]?.replace(/^--/, '')] = argv[i + 1]
  if (!out.old || !out.current || !out.out) throw new Error('usage: --old <0.1.17 worktree> --current <0.2.1 checkout> --out <directory> [--top 20]')
  const top = Number(out.top ?? 20)
  if (!Number.isSafeInteger(top) || top < 1) throw new Error('--top must be a positive integer')
  return { old: resolve(out.old), current: resolve(out.current), out: resolve(out.out), top,
    files: out.files ? resolve(out.files) : null }
}

// The matcher argument of each captured assertion, keyed by file, test and assertion index.
export function expectationFiles(out, files) {
  const found = new Map()
  for (const file of files.filter((name) => name.startsWith('expected-') && name.endsWith('.jsonl'))) {
    for (const line of readFileSync(join(out, file), 'utf8').trim().split('\n').filter(Boolean)) {
      const entry = JSON.parse(line)
      found.set(JSON.stringify([entry.file, entry.test, entry.assertion]), entry)
    }
  }
  return found
}

export function captureFiles(out, files) {
  return files.filter((file) => file.startsWith('capture-') && file.endsWith('.jsonl')).flatMap((file) =>
    readFileSync(join(out, file), 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line)))
}

function testStem(row) { return row.test.replace(/ \[line \d+(?:, \.[^\]]+)?\]$/, '') }
function rowLine(row) { return Number(/\[line (\d+)/.exec(row.test)?.[1] ?? 0) }
function rowMatcher(row) { return /\[line \d+, \.(not\.\w+|\w+)\]/.exec(row.test)?.[1] ?? null }
function nameMatches(row, event) {
  const stem = testStem(row)
  return stem === event.test || event.test.endsWith(` > ${stem}`) ||
    event.test.endsWith(`: ${stem.replace(/^fixture /, '')}`) ||
    (stem.startsWith('fixture ') && event.test.endsWith(stem.slice(8)))
}
function operationHint(row, call) {
  const name = row.test.toLowerCase()
  if (/html/.test(name)) return /html/i.test(call.operation)
  if (/format|\bfmt\b|idempoten|writer/.test(name)) return /^(carveToCarve|renderCarve)$/.test(call.operation)
  if (/markdown/.test(name)) return /markdown/i.test(call.operation)
  if (/djot/.test(name)) return /djot/i.test(call.operation)
  return true
}

const DIAGNOSTIC_CODES = new Map([
  ['continuation-marker-refused', 'deprecated-continuation-marker'],
  ['duplicate-heading-id', 'duplicate-id'],
  ['gfm-delimiter-row', 'markdown-table-separator-row'],
  ['include-duplicate-option', 'include-option-invalid'],
  ['include-id-rename', 'duplicate-id'],
  ['include-lines-invalid', 'include-option-invalid'],
  ['include-rows-invalid', 'include-option-invalid'],
  ['include-unknown-option', 'include-option-invalid'],
  ['list-item-body-detached', 'list-item-body-below-content-column'],
  ['markdown-italic-underline', 'deprecated-bare-underline'],
  ['ordered-list-split-by-indent', 'uneven-list-indent'],
  ['refused-continuation-marker', 'deprecated-continuation-marker'],
  ['table-separator-near-miss', 'markdown-table-separator-row'],
])

// 0.2 splits the two 0.1 separator row codes by the shortest hyphen run of the row.
const SEPARATOR_ROW_CODES = new Set(['gfm-delimiter-row', 'table-separator-near-miss'])
const SHORT_RUN = /^[ \t]*:?--?:?[ \t]*$/

function currentCode(code, source, start) {
  if (SEPARATOR_ROW_CODES.has(code) && source !== null && Number.isSafeInteger(start)) {
    const row = source.slice(source.lastIndexOf('\n', start - 1) + 1).split(/\r?\n/, 1)[0]
    if (row.replace(/\{.*/, '').split('|').some((cell) => SHORT_RUN.test(cell))) return 'deprecated-separator-row'
  }
  return DIAGNOSTIC_CODES.get(code) ?? code
}

function valueAt(value, path) {
  return path.reduce((part, key) => part?.[key], value)
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map((key) =>
    `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`
  return JSON.stringify(value)
}

function hasUnsupported(value) {
  if (!value || typeof value !== 'object') return false
  if (Object.hasOwn(value, '$unreplayable')) return true
  return Object.values(value).some(hasUnsupported)
}

export function applyStringTransform(input, steps) {
  let value = input
  for (const step of steps) {
    const args = (step.args ?? []).map((arg) => arg && typeof arg === 'object' && 'regex' in arg ?
      new RegExp(arg.regex, arg.flags) : arg)
    if (step.method === 'trim') value = value.trim()
    else if (step.method === 'split') value = value.split(...args)
    else if (step.method === 'join') value = value.join(...args)
    else if (step.method === 'replace') value = value.replace(...args)
    else if (step.method === 'replaceAll') value = value.replaceAll(...args)
    else if (step.method === 'mapTrim') value = value.map((part) => part.trim())
    else if (step.method === 'filterBoolean') value = value.filter(Boolean)
    else throw new Error(`unsupported string transform ${step.method}`)
  }
  if (typeof value !== 'string') throw new Error('string transform did not produce text')
  return value
}

function structuredRoute(call, path) {
  if (call.operation === 'selectIncludeRegion' &&
    (path.length === 0 || ['ok', 'start', 'end'].includes(path.join('.')))) return 'region'
  if (call.operation === 'carveToAstJson' && path.length === 0) return 'ast'
  if (call.operation === 'htmlToAst' && path.join('.') === 'value') return 'ast'
  if (call.operation === 'lintCarve' && path.length === 0) return 'diagnostics'
  if (path.join('.') === 'report.diagnostics' && /^(migrate|.*WithReport)/.test(call.operation)) {
    return 'diagnostics'
  }
  return null
}

export function diagnosticView(value, source = null, legacyLint = false) {
  if (!Array.isArray(value) || value.some((entry) => !entry || typeof entry !== 'object' ||
    typeof (legacyLint ? entry.rule : entry.code) !== 'string' || typeof entry.message !== 'string')) {
    throw new Error('diagnostics have no documented comparable shape')
  }
  const offset = (index) => new TextEncoder().encode(source.slice(0, index)).length
  return value.map((entry) => {
    const code = legacyLint ? entry.rule : entry.code
    const range = legacyLint && Number.isSafeInteger(entry.start) && Number.isSafeInteger(entry.end) ?
      { start: offset(entry.start), end: offset(entry.end) } : entry.range ?? null
    return { code: currentCode(code, source, entry.start), message: entry.message, range }
  })
}

function structuredChoice(row, event) {
  if (row.input !== null) return null
  const direct = event.calls.length === 1 && event.calls[0].operation === 'selectIncludeRegion' &&
    event.scalarPath ? { index: event.calls[0].index, path: event.scalarPath } : null
  const origin = event.sourceCall ?? direct
  if (!origin) return null
  const { index, path } = origin
  if (!Array.isArray(path)) return null
  const call = [...event.calls, ...event.recent].find((item) => item.index === index)
  const route = call && structuredRoute(call, path)
  if (!route || call.input === null || call.inputKind !== 'string') return null
  if (hasUnsupported(valueAt(call.result, path)) || hasUnsupported(event.value)) return null
  if (stableStringify(valueAt(call.result, path)) !== stableStringify(event.value)) return null
  return { event, call, path, route }
}

function chainChoices(row, event) {
  if (row.input === null || event.actualKind !== 'string') return []
  const found = []
  for (let i = 0; i < event.calls.length; i++) {
    const first = event.calls[i]
    if (first.inputKind !== 'string' || first.output === null || hash(first.input) !== row.input) continue
    for (const second of event.calls.slice(i + 1)) {
      if (second.input !== first.output || second.output === null) continue
      try {
        const output = event.transform ? applyStringTransform(second.output, event.transform) : second.output
        if (output === event.actual) found.push({ event, chain: [first, second] })
      } catch { /* A transform can apply to another call in the assertion. */ }
    }
  }
  return found
}

function resolveChoices(choices, structured, transformed, chains, nonOutputKinds) {
  // Repeated tests may exercise the same input. Only one distinct 0.1 output and operation is safe.
  const unique = new Map(choices.map((choice) => [JSON.stringify([choice.call.operation, choice.call.input,
    choice.call.options, choice.call.output]), choice]))
  if (unique.size === 0 && structured.length) {
    const distinct = new Map(structured.map((choice) => [JSON.stringify([choice.call.operation,
      choice.call.input, choice.call.options, choice.path, choice.event.assertion]), choice]))
    if (distinct.size === 1) {
      const found = [...distinct.values()][0]
      return { state: 'mapped', calls: [found.call], event: found.event, structured: found }
    }
    return { state: 'unmapped', reason: 'ambiguous structured assertions' }
  }
  if (unique.size === 0 && transformed.length) {
    const distinct = new Map(transformed.map((choice) => [JSON.stringify([choice.call.operation,
      choice.call.input, choice.call.options, choice.event.assertion]), choice]))
    if (distinct.size === 1) {
      const found = [...distinct.values()][0]
      return { state: 'mapped', calls: [found.call], event: found.event, transform: found.event.transform }
    }
    return { state: 'unmapped', reason: 'ambiguous transformed assertions' }
  }
  if (unique.size === 0 && chains.length) {
    const distinct = new Map(chains.map((choice) => [JSON.stringify(choice.chain.map((call) =>
      [call.index, call.operation, call.input, call.options])), choice]))
    if (distinct.size === 1) {
      const found = [...distinct.values()][0]
      return { state: 'mapped', calls: found.chain, chain: found.chain, event: found.event,
        transform: found.event.transform }
    }
    return { state: 'unmapped', reason: 'ambiguous call chains' }
  }
  if (unique.size === 0) return { state: 'unmapped', reason: nonOutputKinds.size ?
    `non-output assertion: ${[...nonOutputKinds].sort().join(', ')}` : 'no matching string assertion' }
  const found = [...unique.values()]
  if (new Set(found.map(({ call }) => JSON.stringify([call.input, call.output]))).size !== 1) {
    return { state: 'unmapped', reason: 'ambiguous calls' }
  }
  return { state: 'mapped', calls: found.map(({ call }) => call), event: found[0].event }
}

export function matchRow(row, events) {
  const choices = []
  const structured = []
  const transformed = []
  const nonOutputKinds = new Set()
  const chains = []
  for (const event of events) {
    if (event.file !== row.file || !nameMatches(row, event)) continue
    const line = rowLine(row)
    if (row.input === null && line && Math.abs(line - event.line) > 1) continue
    const matcher = rowMatcher(row)
    if (matcher && matcher !== event.matcher) continue
    if (event.actualKind !== 'string') {
      if (row.input === null) nonOutputKinds.add(event.actualKind)
      const choice = structuredChoice(row, event)
      if (choice) structured.push(choice)
      continue
    }
    chains.push(...chainChoices(row, event))
    const calls = event.calls.length ? event.calls : event.recent.filter((call) => call.output === event.actual)
    for (const call of calls) {
      if (call.output === null || call.input === null ||
        (row.input !== null && !operationHint(row, call))) continue
      if (row.input !== null && hash(call.input) !== row.input) continue
      if (call.output === event.actual) choices.push({ event, call })
      else if (event.transform && event.calls.includes(call)) {
        try {
          if (applyStringTransform(call.output, event.transform) === event.actual) transformed.push({ event, call })
        } catch { /* The descriptor may apply to another call in this assertion. */ }
      }
    }
  }
  return resolveChoices(choices, structured, transformed, chains, nonOutputKinds)
}

function plainOptions(options) {
  if (options === null) return {}
  if (typeof options !== 'object' || Array.isArray(options) || options.unreplayable) throw new Error('options cannot be replayed')
  return options
}

export function replayOptions(operation, recorded) {
  const options = plainOptions(recorded)
  if (operation === 'htmlToCarve' || operation === 'migrateHtml') {
    if (!Object.hasOwn(options, 'listTableForBlockCells')) return options
    const { listTableForBlockCells, ...rest } = options
    return { ...rest, listTable: listTableForBlockCells }
  }
  if (operation === 'markdownToCarve' || operation === 'migrateMarkdown') {
    if (!Object.hasOwn(options, 'dialect')) return options
    const { dialect, ...rest } = options
    if (dialect === undefined) return rest
    if (!dialect || typeof dialect !== 'object' || Array.isArray(dialect)) {
      throw new Error('0.1 Markdown dialect cannot be replayed')
    }
    const supported = new Set(['highlight', 'superscript', 'math', 'inlineFootnotes', 'abbreviations',
      'fencedDivs', 'attributes'])
    if (Object.keys(dialect).some((key) => !supported.has(key))) {
      throw new Error('0.1 Markdown dialect has an unsupported flag')
    }
    return { ...rest, ...dialect }
  }
  return options
}

function replayDiagnostics(call, core, imports, exports, options, path) {
  const { operation, input } = call
  const before = diagnosticView(valueAt(call.result, path), input, operation === 'lintCarve')
  if (operation === 'lintCarve') return { before, after: diagnosticView(core.lint(input, options)) }
  if (operation === 'migrateDjot') {
    return { before, after: diagnosticView(imports.importDocument(input, { from: 'djot', ...options }).diagnostics) }
  }
  if (operation === 'migrateMarkdown') {
    return { before, after: diagnosticView(imports.importDocument(input, { from: 'gfm', ...options }).diagnostics) }
  }
  if (operation === 'migrateHtml') {
    return { before, after: diagnosticView(imports.importDocument(input, { from: 'html', ...options }).diagnostics) }
  }
  if (operation === 'carveToHtmlWithReport' || operation === 'renderHtmlWithReport') {
    return { before, after: diagnosticView(core.renderWithDiagnostics(input, options).diagnostics) }
  }
  if (operation === 'carveToCarveWithReport') {
    return { before, after: diagnosticView(core.formatWithDiagnostics(input, options).diagnostics) }
  }
  if (operation === 'renderCarveWithReport') {
    return { before, after: diagnosticView(core.writeWithDiagnostics(input, options).diagnostics) }
  }
  if (/^(carveTo|render)(Markdown|PlainText|Ansi)WithReport$/.test(operation)) {
    const format = /Markdown/.test(operation) ? 'toMarkdown' : /PlainText/.test(operation) ? 'toPlainText' : 'toAnsi'
    return { before, after: diagnosticView(exports[format](core.parse(input), options).diagnostics) }
  }
  throw new Error(`no 0.2 diagnostic route for ${operation}`)
}

export async function makeReplayer(current) {
  const core = await import(pathToFileURL(join(current, 'dist/index.js')).href)
  const imports = await import(pathToFileURL(join(current, 'dist/import.js')).href)
  const exports = await import(pathToFileURL(join(current, 'dist/export.js')).href)
  return (call, route = 'string', path = []) => {
    const { operation, input } = call
    if (call.inputKind === 'tree') throw new Error('0.1 tree input has no equivalent source replay')
    const options = replayOptions(operation, call.options)
    if (route === 'ast') {
      const before = core.migrateTree(valueAt(call.result, path)).tree
      if (operation === 'carveToAstJson') {
        const after = core.parse(input, options)
        return { before, after, equal: core.treesEqual(before, after) }
      }
      if (operation === 'htmlToAst') {
        const after = imports.importDocument(input, { from: 'html', ...options }).tree
        return { before, after, equal: core.treesEqual(before, after) }
      }
      throw new Error(`no 0.2 AST route for ${operation}`)
    }
    if (route === 'region') {
      const old = call.result
      const current = core.includeRegion(input, call.args[0], { code: call.args[1] === 'code' })
      const view = (value) => value.ok ? { ok: true, start: value.start, end: value.end } : { ok: false }
      const before = path.length ? valueAt(view(old), path) : view(old)
      const after = path.length ? valueAt(view(current), path) : view(current)
      return { before, after }
    }
    if (route === 'diagnostics') return replayDiagnostics(call, core, imports, exports, options, path)
    switch (operation) {
      case 'carveToHtml': case 'renderHtml':
      case 'carveToHtmlWithReport': case 'renderHtmlWithReport': return core.render(input, options)
      case 'carveToCarve': case 'renderCarve':
      case 'carveToCarveWithReport': case 'renderCarveWithReport': return core.format(input, options)
      case 'djotToCarve': case 'migrateDjot': return imports.importDocument(input, { from: 'djot', ...options }).source
      case 'markdownToCarve': case 'migrateMarkdown': return imports.importDocument(input, { from: 'gfm', ...options }).source
      case 'htmlToCarve': case 'migrateHtml': return imports.importDocument(input, { from: 'html', ...options }).source
      case 'carveToMarkdown': case 'renderMarkdown':
      case 'carveToMarkdownWithReport': case 'renderMarkdownWithReport':
        return exports.toMarkdown(core.parse(input), options).output
      case 'carveToPlainText': case 'renderPlainText':
      case 'carveToPlainTextWithReport': case 'renderPlainTextWithReport':
        return exports.toPlainText(core.parse(input), options).output
      case 'carveToAnsi': case 'renderAnsi':
      case 'carveToAnsiWithReport': case 'renderAnsiWithReport':
        return exports.toAnsi(core.parse(input), options).output
      default: throw new Error(`no 0.2 public replay route for ${operation}`)
    }
  }
}

export function replayCalls(events, replay) {
  return events.flatMap((event) => event.calls.map((call) => {
    const identity = { file: event.file, test: event.test, assertion: event.assertion, line: event.line, call }
    if (call.inputKind === 'tree') {
      return { ...identity, state: 'not-replayable', reason: '0.1 tree input has no equivalent source replay' }
    }
    if ((call.output === null && call.operation !== 'selectIncludeRegion') || call.input === null) {
      return { ...identity, state: 'not-replayable', reason: 'no string input or output' }
    }
    try {
      if (call.operation === 'selectIncludeRegion') {
        const { before, after } = replay(call, 'region')
        return { ...identity, state: stableStringify(before) === stableStringify(after) ? 'same' : 'different', after }
      }
      const after = replay(call)
      return { ...identity, state: after === call.output ? 'same' : 'different', after }
    } catch (error) {
      return { ...identity, state: 'not-replayable', reason: String(error) }
    }
  }))
}

export async function classify(rows, events, replay, allRows = rows) {
  const identities = new Map()
  for (const row of allRows) identities.set(KEY(row), (identities.get(KEY(row)) ?? 0) + 1)
  const byFile = new Map()
  for (const event of events) {
    const list = byFile.get(event.file) ?? []
    list.push(event)
    byFile.set(event.file, list)
  }
  return rows.map((row) => {
    if (identities.get(KEY(row)) !== 1) return { row, state: 'unmapped', reason: 'duplicate ledger identity' }
    const match = matchRow(row, byFile.get(row.file) ?? [])
    if (match.state !== 'mapped') return { row, state: 'unmapped', reason: match.reason }
    if (match.structured) {
      const { call, route, path } = match.structured
      try {
        const { before, after, equal } = replay(call, route, path)
        return { row, state: (equal ?? stableStringify(before) === stableStringify(after)) ? 'same' : 'different',
          calls: [call], checks: [{ call, route, path, expected: before }], after: [after],
          assertion: { test: match.event.test, index: match.event.assertion, line: match.event.line,
            matcher: match.event.matcher, callIndex: call.index } }
      } catch (error) {
        return { row, state: 'not-replayable', reason: String(error), calls: [call] }
      }
    }
    if (match.chain) {
      try {
        const first = replay(match.chain[0])
        const output = replay({ ...match.chain[1], input: first })
        const after = match.transform ? applyStringTransform(output, match.transform) : output
        return { row, state: after === match.event.actual ? 'same' : 'different',
          calls: match.chain, checks: [{ call: match.chain[1], chain: match.chain,
            route: 'string', expected: match.event.actual, transform: match.transform ?? null }],
          after: [after], assertion: { test: match.event.test, index: match.event.assertion,
            line: match.event.line, matcher: match.event.matcher,
            callIndex: match.chain.map((call) => call.index) } }
      } catch (error) {
        return { row, state: 'not-replayable', reason: String(error), calls: match.chain }
      }
    }
    let after
    try { after = match.calls.map((call) => match.transform ?
      applyStringTransform(replay(call), match.transform) : replay(call)) } catch (error) {
      return { row, state: 'not-replayable', reason: String(error), calls: match.calls }
    }
    const expected = match.transform ? match.event.actual : null
    return { row, state: after.every((value, i) => value === (expected ?? match.calls[i].output)) ? 'same' : 'different',
      calls: match.calls, checks: match.calls.map((call) => ({ call, route: 'string',
        expected: expected ?? call.output, transform: match.transform ?? null })),
      after, assertion: { test: match.event.test, index: match.event.assertion,
        line: match.event.line, matcher: match.event.matcher,
        callIndex: match.calls.length === 1 ? match.calls[0].index : null } }
  })
}

export function emit(out, data, results, current = null) {
  const identities = new Map()
  for (const row of data.rows) identities.set(KEY(row), (identities.get(KEY(row)) ?? 0) + 1)
  const same = results.filter((result) => result.state === 'same' && result.row.status === 'open' &&
    identities.get(KEY(result.row)) === 1)
  const fixtures = same.map(({ calls, checks, row }) => ({ checks: (checks ?? calls.map((call) =>
    ({ call, route: 'string', expected: call.output }))).map(({ call, route, expected, transform, chain }) => ({
    operation: call.operation, route, input: chain ? chain[0].input : call.input, args: call.args ?? null,
    path: checks?.find((item) => item.call === call)?.path ?? null,
    options: replayOptions(call.operation, call.options), recordedOptions: call.options,
    pipeline: chain ? chain.map((step) => ({ operation: step.operation,
      options: replayOptions(step.operation, step.options) })) : null,
    transform: transform ?? null, expected })),
    source: { file: row.file, test: row.test, inputHash: row.input } }))
  writeFileSync(join(out, 'compat-01-recorder-fixtures.json'), `${JSON.stringify(fixtures, null, 2)}\n`)
  if (fixtures.length === 0) {
    writeFileSync(join(out, 'compat-01-recorder.test.ts'),
      "import { it } from 'vitest'\nit.skip('compat 0.1 recorder has no exact matches', () => {})\n")
  }
  const path = current ? relative(out, join(current, 'public')).replaceAll('\\', '/') : '../public'
  const source = path.startsWith('.') ? path : `./${path}`
  const prelude = readFileSync(join(root, 'scripts/compat-01-runtime/generated-test.ts'), 'utf8')
    .replaceAll('__PUBLIC_PATH__', source)
  const test = prelude + fixtures.map((_, index) =>
    `it('compat 0.1 recorder ${index}', () => check(fixtures[${index}]!))\n`).join('')
  if (fixtures.length) writeFileSync(join(out, 'compat-01-recorder.test.ts'), test)
  const marked = new Map(same.map((result, index) => [KEY(result.row), index]))
  const patched = { ...data, rows: data.rows.map((row) => row.status === 'open' && marked.has(KEY(row)) ?
    { ...row, status: 'ported', ref: `carve-js:test/compat-01-recorder.test.ts::compat 0.1 recorder ${marked.get(KEY(row))}` } : row) }
  patched.baseline = { ...data.baseline, open: patched.rows.filter((row) => row.status === 'open').length }
  writeFileSync(join(out, 'carve-js.json'), serializeData(patched))
  writeFileSync(join(out, 'results.json'), `${JSON.stringify(results, null, 2)}\n`)
  return { fixtures: fixtures.length, ledgerCleared: data.rows.filter((row, i) => row.status === 'open' && patched.rows[i].status === 'ported').length }
}

async function main() {
  const config = args(process.argv.slice(2))
  mkdirSync(config.out, { recursive: true })
  if (readdirSync(config.out).length) throw new Error('output directory must be empty to avoid stale recordings')
  const oldHead = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: config.old, encoding: 'utf8' })
  const oldTag = spawnSync('git', ['rev-parse', '0.1.17'], { cwd: config.old, encoding: 'utf8' })
  if (oldHead.status !== 0 || oldTag.status !== 0 || oldHead.stdout !== oldTag.stdout) {
    throw new Error('the old checkout must be at tag 0.1.17')
  }
  const tracked = spawnSync('git', ['status', '--porcelain', '--untracked-files=no', '--ignore-submodules=none'],
    { cwd: config.old, encoding: 'utf8' })
  const relevantUntracked = spawnSync('git', ['ls-files', '--others', '--exclude-standard', '--',
    'src', 'test', 'import', 'public', 'vitest.config.ts'], { cwd: config.old, encoding: 'utf8' })
  if (tracked.status !== 0 || relevantUntracked.status !== 0 || tracked.stdout || relevantUntracked.stdout) {
    throw new Error('the tagged 0.1.17 checkout has modified or untracked source, tests, or fixtures')
  }
  const data = JSON.parse(readFileSync(join(root, DATA_DIR, 'carve-js.json'), 'utf8'))
  const files = config.files ? JSON.parse(readFileSync(config.files, 'utf8')) : topFiles(data.rows, config.top)
  if (!Array.isArray(files) || files.length !== new Set(files).size ||
    files.some((file) => typeof file !== 'string' || !file.startsWith('test/') || !file.endsWith('.test.ts'))) {
    throw new Error('--files must be a JSON array of distinct test paths')
  }
  copyFileSync(join(root, 'scripts/compat-01-runtime/vitest-config.mjs'), join(config.old, '_compat01-config.mjs'))
  copyFileSync(join(root, 'scripts/compat-01-runtime/vitest-setup.ts'), join(config.old, '_compat01-setup.ts'))
  const start = performance.now()
  const run = spawnSync(join(config.old, 'node_modules/.bin/vitest'), ['run', '--config', '_compat01-config.mjs',
    '--maxWorkers=4', '--minWorkers=4', ...files], { cwd: config.old, stdio: 'inherit',
    env: { ...process.env, COMPAT01_CAPTURE: join(config.out, 'capture') } })
  const captureSeconds = (performance.now() - start) / 1000
  if (run.status !== 0) throw new Error(`0.1.17 test run failed (${run.status})`)
  const events = captureFiles(config.out, readdirSync(config.out))
  const replay = await makeReplayer(config.current)
  const replayStart = performance.now()
  const callResults = replayCalls(events, replay)
  const results = await classify(data.rows.filter((row) => row.status === 'open' && files.includes(row.file)), events,
    replay, data.rows)
  const replaySeconds = (performance.now() - replayStart) / 1000
  const emitted = emit(config.out, data, results, config.current)
  const expectations = expectationFiles(config.out, readdirSync(config.out))
  for (const result of results) {
    if (!result.assertion) continue
    result.expectation = expectations.get(JSON.stringify([result.row.file, result.assertion.test,
      result.assertion.index])) ?? null
  }
  writeFileSync(join(config.out, 'results.json'), `${JSON.stringify(results, null, 2)}\n`)
  const { makeEngine, propose } = await import('./compat-01-runtime/difference.mjs')
  const proposals = propose(results, await makeEngine(config.current), replayOptions)
  writeFileSync(join(config.out, 'removed-proposals.json'), `${JSON.stringify(proposals, null, 2)}\n`)
  emitted.removedProposals = proposals.filter((proposal) => proposal.ref).length
  const counts = Object.fromEntries(['same', 'different', 'not-replayable', 'unmapped'].map((state) =>
    [state, results.filter((result) => result.state === state).length]))
  const callCounts = Object.fromEntries(['same', 'different', 'not-replayable'].map((state) =>
    [state, callResults.filter((result) => result.state === state).length]))
  writeFileSync(join(config.out, 'call-results.json'), `${JSON.stringify(callResults, null, 2)}\n`)
  writeFileSync(join(config.out, 'summary.json'), `${JSON.stringify({ files, openRows: results.length,
    assertionsCaptured: events.length, callsRecorded: callResults.length, callCounts, counts, ...emitted,
    captureSeconds, replaySeconds }, null, 2)}\n`)
  console.log(JSON.stringify({ counts, callCounts, ...emitted, captureSeconds, replaySeconds }))
}

if (isMain(import.meta.url)) await main()
