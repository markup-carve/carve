#!/usr/bin/env node
// Regenerate the shared import fixtures' tests.json files from the import calls of the three engines' test suites.
// Usage and rules: spec/0.2/conformance/import/README.md ("Regenerating tests.json").
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const hooks = join(root, 'scripts/import-fixtures-harvest')
const dir = join(root, 'spec/0.2/conformance/import')
const ENGINES = ['js', 'php', 'rs']
const MAX_INPUTS_PER_TEST = 20
const MAX_INPUT_BYTES = 4000

let args
let checkout
let work

function configure() {
  args = parseArgs({
    options: {
      js: { type: 'string', default: join(root, '../carve-js') },
      php: { type: 'string', default: join(root, '../carve-php') },
      rs: { type: 'string', default: join(root, '../carve-rs') },
      work: { type: 'string', default: join(root, '_harvest') },
      'reuse-calls': { type: 'boolean', default: false },
      capture: { type: 'string' },
      prepare: { type: 'boolean', default: false },
      check: { type: 'boolean', default: false },
      'allow-failures': { type: 'boolean', default: false },
    },
  }).values
  checkout = Object.fromEntries(ENGINES.map(engine => [engine, resolve(args[engine])]))
  // carve-js runs in place and carve-rs and carve-php clone HEAD, so local edits would mix two revisions.
  for (const engine of ENGINES) {
    if (git(checkout[engine], 'status', '--porcelain', '--untracked-files=no') !== '') {
      throw new Error(`harvest: ${checkout[engine]} has local changes; commit or stash them first`)
    }
  }
  work = resolve(args.work)
  mkdirSync(work, { recursive: true })
}

const read = path => JSON.parse(readFileSync(path, 'utf8'))
const log = message => process.stderr.write(`harvest: ${message}\n`)
const run = (command, argv, options = {}) => {
  const result = spawnSync(command, argv, { encoding: 'utf8', maxBuffer: 1 << 30, ...options })
  if (result.error) throw result.error
  return result
}
/** A failing suite leaves a partial call log, which would read as tests that no longer make their calls. */
function captured(label, result) {
  log(`${label}: exit ${result.status}`)
  if (result.status === 0) return
  const tail = (result.stdout + result.stderr).split('\n').filter(line => /FAIL|✗|×|^Tests:|^error|panicked/.test(line)).slice(0, 20)
  log(tail.join('\n'))
  if (!args['allow-failures']) throw new Error(`harvest: ${label} failed; fix the suite or pass --allow-failures`)
}
const git = (cwd, ...argv) => execFileSync('git', argv, { cwd, encoding: 'utf8' }).trim()

const manifest = read(join(dir, 'manifest.json'))
const catalog = new Set(read(join(root, 'spec/0.2/data/lint-rules.json')).rules.map(row => row.id))
const specOptions = new Set(read(join(root, 'spec/0.2/data/options.json')).options.map(row => row.name))
const formatOf = new Map(Object.entries(manifest.formats).map(([format, group]) => [group.from ?? format, format]))

// --- Capture -------------------------------------------------------------------------------------------------

/** A clone of the checkout at its HEAD that the harvest may patch; the checkout itself stays untouched. */
function scratchClone(engine) {
  const head = git(checkout[engine], 'rev-parse', 'HEAD')
  const clone = join(work, `${engine}-${head.slice(0, 12)}`)
  if (!existsSync(clone)) {
    run('git', ['clone', '-q', '--shared', '--no-checkout', checkout[engine], clone])
    git(clone, 'checkout', '-q', '--detach', head)
  }
  return clone
}

/** Restores a file of a scratch clone from git, then applies the hook; edit returns the text unchanged when it cannot. */
function patch(clone, file, marker, edit) {
  git(clone, 'checkout', '-q', '--', file)
  const text = readFileSync(join(clone, file), 'utf8')
  const patched = edit(text)
  if (patched === text || !patched.includes(marker)) throw new Error(`harvest: cannot patch ${file}; its importDocument signature moved`)
  writeFileSync(join(clone, file), patched)
}

const grepFiles = (base, sub, pattern, suffix) => {
  const out = []
  const walk = path => {
    for (const name of readdirSync(path)) {
      const full = join(path, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (name.endsWith(suffix) && pattern.test(readFileSync(full, 'utf8'))) out.push(relative(base, full))
    }
  }
  walk(join(base, sub))
  return out.sort()
}

function captureJs(target) {
  const js = checkout.js
  const env = { ...process.env, HARVEST_LOG: target, HARVEST_JS_ROOT: js, HARVEST_JS_INDEX: join(js, 'import/src/index.ts'),
    HARVEST_JS_PUBLIC: join(js, 'public/import.ts') }
  const suites = [
    { config: 'vitest.config.ts', base: js, files: grepFiles(js, 'test', /importDocument|public\/import|import\/src/, '.test.ts') },
    { config: 'import/vitest.config.ts', base: join(js, 'import'), files: [] },
  ]
  // The importer's boundary tests run in a Vitest process of their own with extra environment (test:boundary).
  const boundary = read(join(js, 'import/package.json')).scripts?.['test:boundary']
  if (boundary) {
    suites.push({
      config: 'import/vitest.config.ts',
      base: join(js, 'import'),
      files: [...boundary.matchAll(/\S+\.test\.ts/g)].map(match => join('import', match[0])),
      env: Object.fromEntries([...boundary.matchAll(/\b([A-Z_]+)=(\S+)/g)].map(match => [match[1], match[2]])),
    })
    suites[1].exclude = suites[2].files.map(file => relative(suites[1].base, join(js, file)))
  }
  for (const [index, suite] of suites.entries()) {
    const config = join(work, `js-capture-${index}.config.mjs`)
    writeFileSync(config, `import base from ${JSON.stringify(join(js, suite.config))}\n`
      + `export default { ...base, root: ${JSON.stringify(suite.base)}, test: { ...base.test, setupFiles: [${JSON.stringify(join(hooks, 'js-capture.setup.ts'))}] } }\n`)
    const filters = suite.files.map(file => relative(suite.base, join(js, file)))
    const exclude = (suite.exclude ?? []).flatMap(file => ['--exclude', file])
    const result = run('npx', ['vitest', 'run', '--config', config, '--maxWorkers=4', ...exclude, ...filters], { cwd: suite.base, env: { ...env, ...suite.env } })
    captured(`carve-js ${suite.config}${suite.env ? ' (test:boundary)' : ''}`, result)
  }
}

// The record hook of carve-php 0.2.0, whose importDocument took an options array.
function harvestArrayImport(text) {
  const signature = 'public static function importDocument(string $input, array $options = []): ImportResult\n    {\n'
  return text.replace(signature, signature
    // Tests that import in a child process load only the autoloader, so the hook may be missing; a nested call
    // (the GFM hub importing its HTML) is not a test call, so only the outermost one is recorded.
    + '        static $depth = 0;\n'
    + '        $record = $depth === 0 && function_exists(\'carve_harvest_record\') ? \'carve_harvest_record\' : static fn () => null;\n'
    + '        $depth++;\n'
    + '        try {\n            $result = self::harvestImportDocument($input, $options);\n'
    + '        } catch (\\Throwable $error) {\n            $record($input, $options, $error instanceof OptionError);\n\n            throw $error;\n'
    + '        } finally {\n            $depth--;\n        }\n'
    + '        $record($input, $options, false);\n\n        return $result;\n    }\n\n'
    + '    private static function harvestImportDocument(string $input, array $options = []): ImportResult\n    {\n')
}

const TYPED_IMPORT = 'public static function importDocument(string $input, ?TypedOptions $options = null, ?PhpImport $host = null): ImportResult\n    {\n'

// The typed API (carve-php#7195): the hook records the options the test selected, plus the PhpImport switches, in
// the array form the fixtures keep.
function harvestTypedImport(text) {
  return text.replace(TYPED_IMPORT, TYPED_IMPORT
    + '        static $depth = 0;\n'
    + '        $record = $depth === 0 && function_exists(\'carve_harvest_record\') ? \'carve_harvest_record\' : static fn () => null;\n'
    + '        $depth++;\n'
    + '        try {\n            $result = self::harvestImportDocument($input, $options, $host);\n'
    + '        } catch (\\Throwable $error) {\n'
    + '            $record($input, self::harvestOptions($options, $host), $error instanceof CarveOptionError);\n\n            throw $error;\n'
    + '        } finally {\n            $depth--;\n        }\n'
    + '        $record($input, self::harvestOptions($options, $host), false);\n\n        return $result;\n    }\n\n'
    + '    private static function harvestOptions(?TypedOptions $options, ?PhpImport $host): array\n    {\n'
    + '        return (new \\MarkupCarve\\Carve\\Generated\\OptionsConverter($options))->toSelectedArray()\n'
    + '            + ($host === null ? [] : (new \\MarkupCarve\\Carve\\Generated\\OptionArrays())->phpImport($host));\n    }\n\n'
    + TYPED_IMPORT.replace('public static function importDocument', 'private static function harvestImportDocument'))
}

function capturePhp(target) {
  const clone = scratchClone('php')
  if (!existsSync(join(clone, 'vendor/autoload.php'))) run('composer', ['install', '-q', '--no-interaction'], { cwd: clone, stdio: 'inherit' })
  patch(clone, 'src/Carve.php', 'harvestImportDocument', text => text.includes(TYPED_IMPORT) ? harvestTypedImport(text) : harvestArrayImport(text))
  const files = grepFiles(clone, 'tests', /importDocument/, 'Test.php')
  const config = join(clone, 'phpunit.harvest.xml')
  writeFileSync(config, `<?xml version="1.0"?>\n<phpunit bootstrap=${JSON.stringify(join(hooks, 'php-capture.php'))} cacheResult="false">\n`
    + `<testsuites><testsuite name="harvest">\n${files.map(file => `<file>${file}</file>`).join('\n')}\n</testsuite></testsuites>\n</phpunit>\n`)
  const result = run('php', ['-d', 'memory_limit=1G', 'vendor/bin/phpunit', '-c', config, '--no-progress'],
    { cwd: clone, env: { ...process.env, HARVEST_LOG: target, HARVEST_PHP_ROOT: clone } })
  captured(`carve-php (${files.length} test files)`, result)
}

/** Wraps a method of src/api/import.rs: the original body moves to harvest_<name>, the wrapper records the call. */
function wrapRust(text, name, params, args, record) {
  const signature = params.length === 2
    ? `    pub fn ${name}(&self, ${params.join(', ')}) -> Result<Imported, Error> {\n`
    : `    pub fn ${name}(\n        &self,\n${params.map(p => `        ${p},\n`).join('')}    ) -> Result<Imported, Error> {\n`
  if (!text.includes(signature)) return text
  return text.replace(signature, `${signature}        let outer = harvest_enter();\n`
    + `        let result = self.harvest_${name}(${args});\n        harvest_leave();\n`
    + `        if outer {\n            harvest_record(${record}, &result);\n        }\n        result\n    }\n\n`
    + signature.replace(`pub fn ${name}`, `fn harvest_${name}`))
}

function rustClone() {
  const clone = scratchClone('rs')
  patch(clone, 'src/api/import.rs', 'fn harvest_record(', text => {
    const format = ['input: &str', 'format: super::ImportFormat', 'opts: &ImportOptions', 'limits: &LossOptions']
    let out = wrapRust(text, 'import_document', ['html: &str', 'opts: &ImportOptions'], 'html, opts', 'html, opts, opts.from, None, None')
    out = wrapRust(out, 'import_from', format, 'input, format, opts, limits', 'input, opts, format, Some(limits), None')
    out = wrapRust(out, 'import_from_with_heading_ids', [...format, 'ids: &[String]'], 'input, format, opts, limits, ids',
      'input, opts, format, Some(limits), Some(ids)')
    return (out.match(/harvest_record\(/g) ?? []).length === 3 ? out + readFileSync(join(hooks, 'rs-capture.rs'), 'utf8') : text
  })
  return clone
}

const cargoEnv = () => ({
  ...process.env,
  CARGO_TARGET_DIR: process.env.CARGO_TARGET_DIR ?? '/var/tmp/cargo-shared/carve-rs',
  CARGO_BUILD_JOBS: process.env.CARGO_BUILD_JOBS ?? '4',
})

function captureRs(target) {
  const clone = rustClone()
  const tests = join(clone, 'tests')
  const pattern = /import_document|import_from_with_heading_ids|importDocument|ImportOptions/
  const targets = readdirSync(tests).filter(name => {
    const full = join(tests, name)
    if (statSync(full).isDirectory()) return existsSync(join(full, 'main.rs')) && grepFiles(tests, name, pattern, '.rs').length > 0
    return name.endsWith('.rs') && pattern.test(readFileSync(full, 'utf8'))
  }).map(name => name.replace(/\.rs$/, '')).sort()
  const result = run('cargo', ['test', '-q', ...targets.flatMap(name => ['--test', name]), '--', '--test-threads=4'],
    { cwd: clone, env: { ...cargoEnv(), HARVEST_LOG: target } })
  captured(`carve-rs (${targets.length} test targets)`, result)
}

const capture = { js: captureJs, php: capturePhp, rs: captureRs }

/** Engine-relative test file of a call; carve-rs logs the test binary, which names the target, and the module path. */
function testFile(call) {
  if (call.engine !== 'rs') return call.file
  const match = /^(.+)-[0-9a-f]{16}$/.exec(call.file ?? '')
  // The thread name is the test path; a thread a test names itself ("shared import fixtures") is not a test.
  if (!match || !/^[A-Za-z_][\w:]*$/.test(call.test)) return null
  return call.test.includes('::') ? `tests/${match[1]}/${call.test.split('::')[0]}` : `tests/${match[1]}`
}

/** Test files that run the shared fixtures themselves: their calls are the fixtures, not engine tests. */
function runsSharedFixtures(engine, file) {
  const path = join(checkout[engine], engine === 'rs' && !file.endsWith('.rs') ? `${file}.rs` : file)
  return existsSync(path) && readFileSync(path, 'utf8').includes('conformance/import')
}

function loadCalls() {
  const calls = []
  const runners = new Map()
  let shared = 0
  for (const engine of ENGINES) {
    const target = join(work, `calls-${engine}.jsonl`)
    if (!args['reuse-calls'] || !existsSync(target)) {
      writeFileSync(target, '')
      capture[engine](target)
    }
    const lines = readFileSync(target, 'utf8').split('\n').filter(Boolean)
    if (lines.length === 0) throw new Error(`harvest: no import calls captured from carve-${engine}`)
    for (const line of lines) {
      const call = JSON.parse(line)
      const file = call.test ? testFile(call) : null
      if (file && !runners.has(`${engine}\0${file}`)) runners.set(`${engine}\0${file}`, runsSharedFixtures(engine, file))
      if (file && runners.get(`${engine}\0${file}`)) { shared += 1; continue }
      calls.push({ ...call, file })
    }
  }
  log(`${shared} calls of the engines' shared fixture runners skipped`)
  return calls
}

// --- Filter --------------------------------------------------------------------------------------------------

const sortKeys = value => Array.isArray(value) ? value.map(sortKeys)
  : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sortKeys(value[key])])) : value
const optionKey = options => JSON.stringify(sortKeys(options))
const caseKey = (format, input, options) => `${format}\0${input}\0${optionKey(options)}`

/** Python's json.dumps(value, sort_keys=True) with default separators, the hash input #7711 used. */
function pyJson(value) {
  if (Array.isArray(value)) return `[${value.map(pyJson).join(', ')}]`
  if (value && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${pyJson(key)}: ${pyJson(value[key])}`).join(', ')}}`
  if (typeof value === 'string') return JSON.stringify(value).replace(/[\u0080-\uffff]/g, ch => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`)
  return JSON.stringify(value)
}
export const mintId = (format, input, options) =>
  `test-${format}-${createHash('sha1').update(`${format}\0${input}\0${pyJson(options)}`).digest('hex').slice(0, 10)}`

function candidates(calls) {
  const stats = {}
  const count = reason => { stats[reason] = (stats[reason] ?? 0) + 1 }
  const inputsPerTest = new Map()
  for (const call of calls) {
    if (!call.file || !call.test) continue
    const key = `${call.engine}\0${call.file}\0${call.test}`
    if (!inputsPerTest.has(key)) inputsPerTest.set(key, new Set())
    inputsPerTest.get(key).add(`${call.from}\0${call.input}\0${optionKey(call.options)}`)
  }
  const pinned = new Map()
  for (const [format, group] of Object.entries(manifest.formats)) {
    for (const file of group.files) {
      if (file.endsWith('/tests.json')) continue
      for (const entry of read(join(dir, file)).cases) pinned.set(caseKey(format, entry.input, entry.options), entry.id)
    }
  }
  const kept = new Map()
  for (const call of calls) {
    const format = formatOf.get(call.from)
    if (!format) { count('format outside the manifest'); continue }
    if (!call.file || !call.test) { count('call outside a test'); continue }
    if (inputsPerTest.get(`${call.engine}\0${call.file}\0${call.test}`).size > MAX_INPUTS_PER_TEST) { count(`test with more than ${MAX_INPUTS_PER_TEST} distinct calls`); continue }
    if (Buffer.byteLength(call.input) > MAX_INPUT_BYTES) { count(`input over ${MAX_INPUT_BYTES} bytes`); continue }
    if (call.optionError) { count('OptionError'); continue }
    const allowed = new Set([...specOptions, ...(manifest.formats[format].options ?? [])])
    if (Object.keys(call.options).some(name => !allowed.has(name))) { count('option outside data/options.json'); continue }
    const key = caseKey(format, call.input, call.options)
    if (pinned.has(key)) { count('pinned by another fixture file'); continue }
    if (!kept.has(key)) kept.set(key, { format, input: call.input, options: sortKeys(call.options), tests: [] })
    const tests = kept.get(key).tests
    if (!tests.some(t => t.engine === call.engine && t.file === call.file && t.test === call.test)) {
      tests.push({ engine: call.engine, file: call.file, test: call.test })
    }
  }
  for (const entry of kept.values()) {
    entry.tests.sort((a, b) => ENGINES.indexOf(a.engine) - ENGINES.indexOf(b.engine) || cmp(a.file, b.file) || cmp(a.test, b.test))
  }
  return { list: [...kept.values()], stats }
}
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

// --- Expected and agreement ----------------------------------------------------------------------------------

function jsExpected(list) {
  const input = join(work, 'js-calls.json')
  writeFileSync(input, JSON.stringify(list.map(entry => ({
    from: manifest.formats[entry.format].from ?? entry.format,
    input: entry.input,
    options: entry.options,
    complete: !manifest.formats[entry.format].outsideSpec,
  }))))
  const result = run('node', [join(hooks, 'js-expect.ts'), input, checkout.js], { cwd: checkout.js })
  if (result.status !== 0) throw new Error(`harvest: carve-js driver failed\n${result.stderr}`)
  return JSON.parse(result.stdout)
}

/** Ids of the cases carve-php fails with its own fixture comparison. */
function phpFails(cases) {
  if (cases.length === 0) return new Set()
  const file = join(work, 'agree-php.json')
  writeFileSync(file, JSON.stringify(cases.map(entry => ({ ...entry, from: manifest.formats[entry.format].from ?? entry.format }))))
  const result = run('php', ['-d', 'memory_limit=1G', join(hooks, 'php-agree.php'), checkout.php, file])
  if (result.status !== 0) throw new Error(`harvest: carve-php comparison failed\n${result.stderr}`)
  return new Set(result.stdout.split('\n').filter(Boolean))
}

/** Ids of the cases carve-rs fails with its own shared fixture runner, run in the scratch clone. */
function rsFails(cases) {
  if (cases.length === 0) return new Set()
  const clone = rustClone()
  const fixtures = join(clone, 'spec-conformance/import')
  const pinnedVersion = read(join(fixtures, 'html/tests.json')).cases[0].expected.tree?.astVersion
  const fails = new Set()
  // The runner stops at the first format with a failure, so each format gets a run of its own.
  for (const format of new Set(cases.map(entry => entry.format))) {
    const file = `${format}/harvest.json`
    const own = cases.filter(entry => entry.format === format).map(entry => entry.expected.tree && pinnedVersion
      ? { ...entry, expected: { ...entry.expected, tree: { ...entry.expected.tree, astVersion: pinnedVersion } } } : entry)
    writeFileSync(join(fixtures, file), JSON.stringify({ format, cases: own }))
    const group = { from: manifest.formats[format].from, files: [file], expectedFails: { js: [], php: [], rs: [] } }
    writeFileSync(join(fixtures, 'manifest.json'), JSON.stringify({ version: 1, formats: { [format]: group } }))
    const result = run('cargo', ['test', '-q', '--test', 'import_html', 'shared_html_import_cases', '--', '--nocapture'],
      { cwd: clone, env: cargoEnv() })
    git(clone, 'checkout', '-q', '--', 'spec-conformance/import/manifest.json')
    const output = result.stdout + result.stderr
    if (!output.includes(`shared ${format} import: `)) throw new Error(`harvest: carve-rs runner failed\n${output.slice(-4000)}`)
    for (const match of output.matchAll(/^=== ([a-z0-9-]+)/gm)) fails.add(match[1])
  }
  return fails
}

// --- Cases ---------------------------------------------------------------------------------------------------

function clausesOf(format, entry) {
  if (format === 'html') return entry.expected.refusal === 'render-loss' ? ['C2-M-082', 'C2-H-130'] : ['C2-M-001']
  if (format === 'bbcode') {
    const loss = ['strictLosses', 'allowLosses', 'maxLosses'].some(name => name in entry.options)
    return entry.expected.refusal || loss || /[\r\0]/.test(entry.input) ? ['C2-T-077', 'C2-T-078'] : ['C2-T-077']
  }
  return ['C2-T-003']
}

export function serialize(format, cases) {
  const lines = cases.map(entry => '    ' + JSON.stringify(entry))
  return `{\n  "format": ${JSON.stringify(format)},\n  "cases": [\n${lines.join(',\n')}\n  ]\n}\n`
}

function build() {
  const calls = loadCalls()
  log(`${calls.length} import calls captured`)
  const { list, stats } = candidates(calls)
  const expected = jsExpected(list)
  const cases = []
  for (const [index, entry] of list.entries()) {
    if (expected[index].error) { stats['carve-js threw'] = (stats['carve-js threw'] ?? 0) + 1; continue }
    const exp = expected[index]
    if (exp.tree) exp.tree = sortKeys(exp.tree)
    // An incomplete loss list is a lower bound, so a code outside the catalog (C2-W-106) is left out rather than pinned.
    if (!exp.lossesComplete) exp.losses = exp.losses.filter(loss => catalog.has(loss.code))
    cases.push({ format: entry.format, input: entry.input, options: entry.options, expected: exp, tests: entry.tests })
  }
  const committed = new Map()
  for (const format of Object.keys(manifest.formats)) {
    const path = join(dir, format, 'tests.json')
    if (!existsSync(path)) continue
    for (const entry of read(path).cases) committed.set(caseKey(format, entry.input, entry.options), entry)
  }
  const out = []
  for (const entry of cases) {
    const old = committed.get(caseKey(entry.format, entry.input, entry.options))
    const id = old?.id ?? mintId(entry.format, entry.input, entry.options)
    // carve-js is the oracle except where the manifest records it failing a committed case.
    const jsFails = old && manifest.formats[entry.format].expectedFails.js.includes(old.id)
    const expectedResult = jsFails ? old.expected : entry.expected
    const clauses = old?.clauses ?? clausesOf(entry.format, { ...entry, expected: expectedResult })
    out.push({ id, format: entry.format, input: entry.input, options: entry.options, expected: expectedResult, clauses, origin: { tests: entry.tests } })
  }
  // The agreement rule admits new HTML and BBCode cases; a committed case stays, its engine gaps are in the manifest.
  const fresh = out.filter(entry => !committed.has(caseKey(entry.format, entry.input, entry.options)) && !manifest.formats[entry.format].outsideSpec)
  const php = phpFails(fresh)
  const rs = rsFails(fresh)
  log(`${fresh.length} new HTML and BBCode cases: carve-php fails ${php.size}, carve-rs fails ${rs.size}`)
  const agreed = out.filter(entry => !php.has(entry.id) || !rs.has(entry.id))
  stats['carve-js disagrees with carve-php and carve-rs'] = out.length - agreed.length
  // Engines delete local tests once a shared case covers them, so a committed case whose calls are gone stays as committed.
  const harvested = new Set(out.map(entry => entry.id))
  const kept = [...committed.values()].filter(entry => !harvested.has(entry.id))
  log(`${kept.length} committed cases no engine test calls any more, kept as committed`)
  agreed.push(...kept)
  log(`dropped: ${JSON.stringify(stats)}`)
  const heads = Object.fromEntries(ENGINES.map(engine => [engine, git(checkout[engine], 'rev-parse', '--short=12', 'HEAD')]))
  log(`engine heads: ${JSON.stringify(heads)}`)
  return agreed
}

function main() {
  configure()
  if (args.prepare) {
    log(`carve-rs clone: ${rustClone()}`)
    return
  }
  if (args.capture) {
    for (const engine of args.capture.split(',')) {
      writeFileSync(join(work, `calls-${engine}.jsonl`), '')
      capture[engine](join(work, `calls-${engine}.jsonl`))
    }
    return
  }
  const cases = build()
  let differences = 0
  for (const format of Object.keys(manifest.formats)) {
    const own = cases.filter(entry => entry.format === format).sort((a, b) => cmp(a.id, b.id))
    const path = join(dir, format, 'tests.json')
    const text = serialize(format, own)
    if (!args.check) {
      writeFileSync(path, text)
      log(`${format}: ${own.length} cases written`)
      continue
    }
    const before = existsSync(path) ? read(path).cases : []
    const now = new Map(own.map(entry => [entry.id, entry]))
    const old = new Map(before.map(entry => [entry.id, entry]))
    const report = { added: [], removed: [], expected: [], origin: [] }
    for (const id of now.keys()) if (!old.has(id)) report.added.push(id)
    for (const id of old.keys()) if (!now.has(id)) report.removed.push(id)
    for (const [id, entry] of now) {
      if (!old.has(id)) continue
      if (JSON.stringify(sortKeys(entry.expected)) !== JSON.stringify(sortKeys(old.get(id).expected))) report.expected.push(id)
      if (JSON.stringify(entry.origin) !== JSON.stringify(old.get(id).origin)) report.origin.push(id)
    }
    const changed = Object.values(report).reduce((sum, ids) => sum + ids.length, 0)
    differences += changed
    writeFileSync(join(work, `check-${format}.json`), JSON.stringify(report, null, 1))
    writeFileSync(join(work, `harvested-${format}.json`), text)
    log(`${format}: ${own.length} cases, ${before.length} committed; added ${report.added.length}, removed ${report.removed.length}, `
      + `expected changed ${report.expected.length}, origin changed ${report.origin.length}`)
  }
  if (args.check && differences > 0) {
    log(`details in ${work}/check-<format>.json`)
    process.exitCode = 1
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main()
