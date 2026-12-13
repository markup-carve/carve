// Run tagged carve-js tests unchanged, replay string outputs, and prepare a dry-run ledger patch.
// node scripts/compat-01-runtime.mjs --old ../carve-js-01 --current ../carve-js --out _trial --top 20
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { DATA_DIR, serializeData } from './compat-01.mjs'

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
  return { old: resolve(out.old), current: resolve(out.current), out: resolve(out.out), top }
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

export function matchRow(row, events) {
  let choices = []
  const nonOutputKinds = new Set()
  for (const event of events) {
    if (event.file !== row.file || !nameMatches(row, event)) continue
    const line = rowLine(row)
    if (row.input === null && line && Math.abs(line - event.line) > 1) continue
    const matcher = rowMatcher(row)
    if (matcher && matcher !== event.matcher) continue
    if (event.actualKind !== 'string') {
      if (row.input === null) nonOutputKinds.add(event.actualKind)
      continue
    }
    const calls = event.calls.length ? event.calls : event.recent.filter((call) => call.output === event.actual)
    for (const call of calls) {
      if (call.output === null || call.output !== event.actual || call.input === null ||
        (row.input !== null && !operationHint(row, call))) continue
      if (row.input !== null && hash(call.input) !== row.input) continue
      choices.push({ event, call })
    }
  }
  // Repeated tests may exercise the same input. Only one distinct 0.1 output and operation is safe.
  const unique = new Map(choices.map((choice) => [JSON.stringify([choice.call.operation, choice.call.input,
    choice.call.options, choice.call.output]), choice]))
  if (unique.size === 0) return { state: 'unmapped', reason: nonOutputKinds.size ?
    `non-output assertion: ${[...nonOutputKinds].sort().join(', ')}` : 'no matching string assertion' }
  const found = [...unique.values()]
  if (new Set(found.map(({ call }) => JSON.stringify([call.input, call.output]))).size !== 1) {
    return { state: 'unmapped', reason: 'ambiguous calls' }
  }
  return { state: 'mapped', calls: found.map(({ call }) => call), event: found[0].event }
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

export async function makeReplayer(current) {
  const core = await import(pathToFileURL(join(current, 'dist/index.js')).href)
  const imports = await import(pathToFileURL(join(current, 'dist/import.js')).href)
  const exports = await import(pathToFileURL(join(current, 'dist/export.js')).href)
  return (call) => {
    const { operation, input } = call
    if (call.inputKind === 'tree') throw new Error('0.1 tree input has no equivalent source replay')
    const options = replayOptions(operation, call.options)
    switch (operation) {
      case 'carveToHtml': case 'renderHtml': return core.render(input, options)
      case 'carveToCarve': case 'renderCarve': return core.format(input, options)
      case 'djotToCarve': case 'migrateDjot': return imports.importDocument(input, { from: 'djot', ...options }).source
      case 'markdownToCarve': case 'migrateMarkdown': return imports.importDocument(input, { from: 'gfm', ...options }).source
      case 'htmlToCarve': case 'migrateHtml': return imports.importDocument(input, { from: 'html', ...options }).source
      case 'carveToMarkdown': case 'renderMarkdown': return exports.toMarkdown(core.parse(input), options).output
      case 'carveToPlainText': case 'renderPlainText': return exports.toPlainText(core.parse(input), options).output
      case 'carveToAnsi': case 'renderAnsi': return exports.toAnsi(core.parse(input), options).output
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
    if (call.output === null || call.input === null) {
      return { ...identity, state: 'not-replayable', reason: 'no string input or output' }
    }
    try {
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
    let after
    try { after = match.calls.map(replay) } catch (error) {
      return { row, state: 'not-replayable', reason: String(error), calls: match.calls }
    }
    return { row, state: after.every((value, i) => value === match.calls[i].output) ? 'same' : 'different',
      calls: match.calls, after, assertion: { test: match.event.test, index: match.event.assertion,
        line: match.event.line, matcher: match.event.matcher } }
  })
}

const RECORDER_TEST_PRELUDE = `import { expect, it } from 'vitest'
import { render, format, parse } from '__PUBLIC_PATH__/index.ts'
import { importDocument } from '__PUBLIC_PATH__/formats.ts'
import { toMarkdown, toPlainText, toAnsi } from '__PUBLIC_PATH__/export.ts'
import fixtures from './compat-01-recorder-fixtures.json'

type RecorderCheck = (typeof fixtures)[number]['checks'][number]

function coreOutput(check: RecorderCheck): string | null {
  const options = check.options ?? {}
  switch (check.operation) {
    case 'carveToHtml': case 'renderHtml': return render(check.input, options as Parameters<typeof render>[1])
    case 'carveToCarve': case 'renderCarve': return format(check.input, options as Parameters<typeof format>[1])
    default: return null
  }
}

function importOutput(check: RecorderCheck): string | null {
  const options = check.options ?? {}
  switch (check.operation) {
    case 'djotToCarve': case 'migrateDjot':
      return importDocument(check.input, { from: 'djot', ...options } as Parameters<typeof importDocument>[1]).source
    case 'markdownToCarve': case 'migrateMarkdown':
      return importDocument(check.input, { from: 'gfm', ...options } as Parameters<typeof importDocument>[1]).source
    case 'htmlToCarve': case 'migrateHtml':
      return importDocument(check.input, { from: 'html', ...options } as Parameters<typeof importDocument>[1]).source
    default: return null
  }
}

function exportOutput(check: RecorderCheck): string {
  const options = check.options ?? {}
  switch (check.operation) {
    case 'carveToMarkdown': case 'renderMarkdown':
      return toMarkdown(parse(check.input), options as Parameters<typeof toMarkdown>[1]).output
    case 'carveToPlainText': case 'renderPlainText':
      return toPlainText(parse(check.input), options as Parameters<typeof toPlainText>[1]).output
    case 'carveToAnsi': case 'renderAnsi':
      return toAnsi(parse(check.input), options as Parameters<typeof toAnsi>[1]).output
    default: throw new Error('unreplayable ' + check.operation)
  }
}

function check(row: (typeof fixtures)[number]) {
  for (const item of row.checks) {
    expect(coreOutput(item) ?? importOutput(item) ?? exportOutput(item)).toBe(item.expected)
  }
}

`

export function emit(out, data, results, current = null) {
  const identities = new Map()
  for (const row of data.rows) identities.set(KEY(row), (identities.get(KEY(row)) ?? 0) + 1)
  const same = results.filter((result) => result.state === 'same' && result.row.status === 'open' &&
    identities.get(KEY(result.row)) === 1)
  const fixtures = same.map(({ calls, row }) => ({ checks: calls.map((call) => ({ operation: call.operation,
    input: call.input, options: replayOptions(call.operation, call.options), recordedOptions: call.options,
    expected: call.output })),
    source: { file: row.file, test: row.test, inputHash: row.input } }))
  writeFileSync(join(out, 'compat-01-recorder-fixtures.json'), `${JSON.stringify(fixtures, null, 2)}\n`)
  if (fixtures.length === 0) {
    writeFileSync(join(out, 'compat-01-recorder.test.ts'),
      "import { it } from 'vitest'\nit.skip('compat 0.1 recorder has no exact matches', () => {})\n")
  }
  const path = current ? relative(out, join(current, 'public')).replaceAll('\\', '/') : '../public'
  const source = path.startsWith('.') ? path : `./${path}`
  const prelude = RECORDER_TEST_PRELUDE.replaceAll('__PUBLIC_PATH__', source)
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
  const files = topFiles(data.rows, config.top)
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
