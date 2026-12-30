#!/usr/bin/env node
// Instruction-count gate for the long construct families shared with nightly fuzz.
// Each engine receives a file path. PHP and Rust subtract process startup
// measured on an empty file. JS reports a warm call instead (jsWarmCell):
// its startup is ~1G instructions and varies by millions, and JIT tier-up
// makes a call's cost depend on how often the code ran before.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isMain } from './lib/is-main.mjs'
import { LONG } from './lib/fuzz-nightly-gen.mjs'

export const SIZES = [2048, 8192, 32768]
export const GROWTH_LIMIT = 4.8
// One garbage collection more or less in the 8k cell can move 32k/8k over the
// limit. Superlinear work grows at least as fast in the next step, so that step decides.
export const GROWTH_CONFIRM_SIZE = 131072
export const OPERATION = 'render'
export const JS_COLD_SIGNAL = 50_000_000
// Two JS runs of ~700M instructions can differ by ~0.5M for reasons other than
// the calls, and one collection costs ~8M. A cell repeats its call until the
// calls add up to JS_CELL_SIGNAL, and reports the average.
export const JS_CELL_SIGNAL = 250_000_000
export const JS_CELL_MAX_CALLS = 64
export function jsCellCalls(largestInstructions, size) {
  const estimate = largestInstructions * size / SIZES.at(-1)
  if (estimate <= 0) return JS_CELL_MAX_CALLS
  return Math.min(JS_CELL_MAX_CALLS, Math.max(1, Math.ceil(JS_CELL_SIGNAL / estimate)))
}
// --predictable makes V8 single-threaded and deterministic (otherwise a run
// varies by ~5M instructions). --jitless keeps tier-up from moving a call's
// cost by up to 2x with call count and code layout; interpreted counts track
// the work done and agree within a few percent across repeated calls.
export const JS_NODE_FLAGS = ['--predictable', '--jitless']
export function workInstructions(raw, baseline) { return raw - baseline }
// Subtraction cannot compare a call cheaper than its empty-file run. Raw
// counts contain version-specific startup, so the ratio is inconclusive.
export function comparedInstructions(main, release, engine) {
  const belowBaseline = engine !== 'js' && (main?.instructions <= 0 || release?.instructions <= 0)
  return {
    main: main?.instructions ?? null,
    release: release?.instructions ?? null,
    accounting: belowBaseline ? 'below-baseline' : 'adjusted',
  }
}
export function needsControlledJsCount(work) { return !Number.isFinite(work) || work < JS_COLD_SIGNAL }
export function exposedJsCliPath(cli) { return `${cli}.perf-gate-exposed.mjs` }

export function verdict(cells) {
  const [small, medium, large] = SIZES.map(size => cells[size])
  if ([small, medium, large].some(n => !Number.isFinite(n) || n <= 0)) return ['invalid instruction count']
  const problems = []
  if (large > medium * GROWTH_LIMIT) problems.push(`32k/8k = ${(large / medium).toFixed(2)} > ${GROWTH_LIMIT}`)
  return problems
}

// `far` is null when the largest document could not be measured: the failure stands.
export function growthConfirmed(large, far) {
  return !(large > 0 && far > 0) || far > large * GROWTH_LIMIT
}

// A confirmed growth is no regression when the release grows as fast between the
// same sizes on the same output. Any missing or invalid count keeps the failure.
export const GROWTH_RELEASE_RATIO = 1.1
export function releaseGrowsAlike(main, release) {
  const counts = [main?.large, main?.far, release?.large, release?.far]
  if (!counts.every(count => Number.isFinite(count) && count > 0)) return false
  if (main.output === undefined || main.output !== release.output) return false
  return main.far / main.large <= release.far / release.large * GROWTH_RELEASE_RATIO
}

// The release's median on the largest regular size, or null unless every round
// measured it on the same output as main.
export function releaseLargeCount(rounds) {
  const cells = rounds.map(round => round[SIZES.at(-1)])
  return cells.every(cell => cell.sameOutput && Number.isFinite(cell.release) && cell.release > 0)
    ? median(cells.map(cell => cell.release)) : null
}

export function releaseLimit(policy, engine, operation = OPERATION) {
  const limits = policy?.limits
  const ratio = limits?.ratioByEngineOperation?.[engine]?.[operation] ?? limits?.ratio
  if (!Number.isFinite(ratio) || ratio <= 0) throw new Error(`invalid ${engine} ${operation} release ratio in benchmark policy`)
  return ratio
}

export function sourceRenderLimit(policy, engine, releaseRender, releaseParse, benchmarkLimit) {
  return benchmarkLimit(policy.limits, engine, OPERATION, releaseRender, releaseParse, 'instructions')
}

export function comparisonLimit(policy, engine, releaseRender, releaseParse, accounting, benchmarkLimit) {
  return accounting === 'below-baseline' ? null
    : sourceRenderLimit(policy, engine, releaseRender, releaseParse, benchmarkLimit)
}

export function growthCounts(adjusted, raw) {
  if ([8192, 32768].some(size => adjusted[size] <= 0)) return raw
  return adjusted[2048] <= 0 ? { ...adjusted, 2048: raw[2048] } : adjusted
}

export function roundGrowthCounts(round) {
  const adjusted = Object.fromEntries(SIZES.map(size => [size, round[size].mainAdjusted]))
  const raw = Object.fromEntries(SIZES.map(size => [size, round[size].mainRaw]))
  return growthCounts(adjusted, raw)
}

export function median(values) {
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
}

export function growthTally(rounds) {
  const problems = rounds.map(round => verdict(roundGrowthCounts(round)))
  return {
    growthVotes: problems.filter(list => list.some(problem => problem.startsWith('32k/8k'))).length,
    invalid: problems.filter(list => list.includes('invalid instruction count')).length,
  }
}

export function releaseVerdict(main, release, limit) {
  if (!Number.isFinite(main) || !Number.isFinite(release) || main <= 0 || release <= 0) return 'invalid instruction count'
  return main > release * limit
    ? `main/release = ${(main / release).toFixed(2)} > ${limit.toFixed(2)}`
    : null
}

export function parsePerf(output) {
  const row = output.split('\n').find(line => line.includes(',instructions:u,'))
  const count = row?.split(',')[0].replaceAll(' ', '')
  const value = Number(count)
  if (!count || !Number.isSafeInteger(value) || value <= 0) throw new Error(`unreadable perf count: ${output.slice(-300)}`)
  return value
}

export function outputFingerprint(output) {
  // Both CLIs may append one presentation newline after the rendered document.
  return createHash('sha256').update(output.replace(/\n$/, '')).digest('hex')
}

function parseCallgrind(file) {
  const summary = readFileSync(file, 'utf8').match(/^summary:\s*(\d+)/m)?.[1]
  const value = Number(summary)
  if (!summary || !Number.isSafeInteger(value) || value <= 0) throw new Error(`unreadable Callgrind count: ${file}`)
  return value
}

function sourceOf(make, target) {
  let lower = 1
  let upper = 1
  while (Buffer.byteLength(make(upper)) < target) {
    lower = upper
    upper *= 2
  }
  while (upper - lower > 1) {
    const middle = Math.floor((upper + lower) / 2)
    if (Buffer.byteLength(make(middle)) < target) lower = middle
    else upper = middle
  }
  return make(upper)
}

function measure(command, input, tool, directory, extra = []) {
  const [program, ...args] = command
  const countFile = join(directory, 'count')
  const runner = tool === 'perf'
    ? ['perf', ['stat', '-e', 'instructions:u', '-x,', '-o', countFile, '--', program, ...args, input, ...extra]]
    : ['valgrind', ['--tool=callgrind', '--quiet', `--callgrind-out-file=${countFile}`, program, ...args, input, ...extra]]
  // GNU timeout owns a new process group and stops the measured CLI as well as
  // perf/Callgrind. A spawnSync timeout on perf alone can orphan its child.
  const seconds = tool === 'perf' ? 120 : 180
  const result = spawnSync('timeout', ['--signal=KILL', `${seconds}s`, runner[0], ...runner[1]], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 << 20, timeout: (seconds + 10) * 1000,
    // A compile cache keeps the 6 MB JS bundle from being reparsed per run.
    env: { ...process.env, NODE_COMPILE_CACHE: join(directory, 'node-compile-cache') },
  })
  if (result.error || result.status !== 0) throw new Error(`${tool} ${command.join(' ')}: ${result.error?.message || result.stderr?.trim().slice(-500) || `exit ${result.status}`}`)
  return {
    instructions: tool === 'perf' ? parsePerf(readFileSync(countFile, 'utf8')) : parseCallgrind(countFile),
    output: outputFingerprint(result.stdout ?? ''),
  }
}

function option(name, fallback) {
  const arg = process.argv.find(item => item.startsWith(`--${name}=`))
  return arg ? arg.slice(name.length + 3) : fallback
}

// The average warm JS call: render the family's smallest document, then the
// cell's document `calls` times, and subtract a run that renders only the
// smallest document. That run is the same for every size, so it is measured
// once per family.
function jsWarmCell(run, warm, file, calls, counter, directory) {
  run.warmOnly ??= measure(run.command, warm, counter, directory).instructions
  const after = measure(run.command, warm, counter, directory, Array(calls).fill(file))
  return { instructions: Math.round((after.instructions - run.warmOnly) / calls), output: after.output }
}

// Both versions of a family use the same call counts, taken from one call of
// main on the largest document. A run that fails is reported by its own cell.
function jsFamilyCalls(run, files, counter, directory) {
  let largest = Infinity
  try { largest = jsWarmCell(run, files[SIZES[0]], files[SIZES.at(-1)], 1, counter, directory).instructions }
  catch {}
  return Object.fromEntries(SIZES.map(size => [size, jsCellCalls(largest, size)]))
}

function measureCell(run, files, size, counter, directory) {
  const file = files[size]
  if (run.engine === 'js') return jsWarmCell(run, files[SIZES[0]], file, run.calls[size], counter, directory)
  const raw = measure(run.command, file, counter, directory)
  return { instructions: workInstructions(raw.instructions, run.baseline), rawInstructions: raw.instructions, output: raw.output }
}

async function main() {
  const policyPath = resolve(option('policy', 'bench-policy/perf/config.json'))
  const policy = JSON.parse(readFileSync(policyPath, 'utf8'))
  const { cellRatioLimit } = await import(pathToFileURL(join(dirname(policyPath), 'gate.mjs')).href)
  const commands = {
    js: {
      main: ['node', ...JS_NODE_FLAGS, resolve('scripts/perf-gate-js-warm.mjs'), exposedJsCliPath(resolve(option('js-main', 'engines/carve-js/dist/cli.js')))],
      release: ['node', ...JS_NODE_FLAGS, resolve('scripts/perf-gate-js-warm.mjs'), exposedJsCliPath(resolve(option('js-release', 'engines/carve-js-release/dist/cli.js')))],
    },
    php: {
      main: ['php', '-d', 'opcache.enable_cli=1', '-d', 'memory_limit=1G', resolve(option('php-main', 'engines/carve-php/bin/carve'))],
      release: ['php', '-d', 'opcache.enable_cli=1', '-d', 'memory_limit=1G', resolve(option('php-release', 'engines/carve-php-release/bin/carve'))],
    },
    rs: {
      main: [resolve(option('rs-main', 'engines/carve-rs/target/release/carve'))],
      release: [resolve(option('rs-release', 'engines/carve-rs-release/target/release/carve'))],
    },
  }
  const phpReleaseDir = resolve(option('php-release', 'engines/carve-php-release/bin/carve'), '..', '..')
  const phpParseRelease = ['php', '-d', 'opcache.enable_cli=1', '-d', 'memory_limit=1G',
    resolve('scripts/perf-gate-php-parse.php'), join(phpReleaseDir, 'vendor/autoload.php')]
  const familyFilter = option('families', '').split(',').filter(Boolean)
  const families = Object.entries(LONG).filter(([name]) => !familyFilter.length || familyFilter.includes(name))
  if (!families.length || familyFilter.some(name => !(name in LONG))) throw new Error('unknown or empty family selection')
  const engineFilter = option('engines', 'js,php,rs').split(',')
  if (engineFilter.some(name => !(name in commands))) throw new Error('unknown engine selection')
  const directory = mkdtempSync(join(tmpdir(), 'carve-perf-gate-'))
  const empty = join(directory, 'empty.crv')
  writeFileSync(empty, '')
  const requested = option('counter', 'perf')
  if (engineFilter.includes('js')) {
    // The bundle invokes main() at module load. Expose that entry point in a
    // sibling copy so the warm harness can call it repeatedly.
    for (const version of ['main', 'release']) {
      const cli = resolve(option(`js-${version}`, `engines/carve-js${version === 'main' ? '' : '-release'}/dist/cli.js`))
      const jsSource = readFileSync(cli, 'utf8')
      const invocation = 'process.exitCode = main();'
      if (!jsSource.trimEnd().endsWith(invocation)) throw new Error(`unexpected JS CLI entry point: ${cli}`)
      writeFileSync(exposedJsCliPath(cli), jsSource.trimEnd().slice(0, -invocation.length) + 'export { main };\n')
    }
  }
  if (!['perf', 'callgrind'].includes(requested)) throw new Error('counter must be perf or callgrind')
  let counter = requested
  if (counter === 'perf') {
    try { measure(['true'], empty, 'perf', directory) }
    catch (error) {
      if (option('fallback', 'callgrind') !== 'callgrind') throw error
      console.error(`perf unavailable; using Callgrind: ${error.message}`)
      counter = 'callgrind'
    }
  }
  const report = {
    counter, sizes: SIZES, refs: { main: option('main-ref', 'unknown'), release: option('release-ref', 'unknown') },
    limits: { growth: GROWTH_LIMIT, operation: OPERATION, releaseRatioByEngine: {} },
    rows: [], failures: [], baselineUnavailable: [],
  }
  const baselines = {}
  if (engineFilter.includes('js')) {
    // The first run of each bundle fills the compile cache; discard it.
    for (const version of ['main', 'release']) measure(commands.js[version], empty, counter, directory)
  }
  for (const engine of engineFilter.filter(name => name !== 'js')) for (const version of ['main', 'release']) {
    baselines[`${engine}.${version}`] = measure(commands[engine][version], empty, counter, directory).instructions
  }
  if (engineFilter.includes('php')) baselines.phpParseRelease = measure(phpParseRelease, empty, counter, directory).instructions
  for (const [family, make] of families) {
    const files = Object.fromEntries(SIZES.map(size => {
      const file = join(directory, `${family}-${size}.crv`)
      writeFileSync(file, sourceOf(make, size))
      return [size, file]
    }))
    for (const engine of engineFilter) {
      const releaseRatio = releaseLimit(policy, engine)
      report.limits.releaseRatioByEngine[engine] = releaseRatio
      const runs = Object.fromEntries(['main', 'release'].map(version =>
        [version, { engine, command: commands[engine][version], baseline: baselines[`${engine}.${version}`] }]))
      if (engine === 'js') runs.release.calls = runs.main.calls = jsFamilyCalls(runs.main, files, counter, directory)
      const row = { family, engine, bytes: {}, calls: runs.main.calls, main: {}, mainAdjusted: {}, mainRaw: {}, release: {}, releaseParse: {}, accounting: {}, limit: {}, ratio: {}, sameOutput: {}, failures: [], baselineUnavailable: [] }
      for (const size of SIZES) {
        row.bytes[size] = Buffer.byteLength(readFileSync(files[size]))
        if (engine === 'php') {
          try {
            row.releaseParse[size] = workInstructions(measure(phpParseRelease, files[size], counter, directory).instructions, baselines.phpParseRelease)
          } catch (error) {
            row.releaseParse[size] = null
            row.baselineUnavailable.push(size)
            report.baselineUnavailable.push({ family, engine, size, reason: `release parse: ${error.message}` })
          }
        }
        const observed = {}
        // Interleave main/release so any counter drift affects both versions.
        for (const version of ['main', 'release']) {
          try {
            observed[version] = measureCell(runs[version], files, size, counter, directory)
          } catch (error) {
            observed[version] = null
            if (version === 'main') row.failures.push(`${version} ${size}: ${error.message}`)
            else {
              row.baselineUnavailable.push(size)
              report.baselineUnavailable.push({ family, engine, size, reason: error.message })
            }
          }
        }
        const counts = comparedInstructions(observed.main, observed.release, engine)
        row.main[size] = counts.main
        row.mainAdjusted[size] = observed.main?.instructions ?? null
        row.mainRaw[size] = observed.main?.rawInstructions ?? counts.main
        row.release[size] = counts.release
        row.accounting[size] = counts.accounting
        row.sameOutput[size] = observed.main?.output !== undefined && observed.main.output === observed.release?.output
        row.limit[size] = comparisonLimit(policy, engine, row.release[size], row.releaseParse[size], counts.accounting, cellRatioLimit)
        const problem = row.sameOutput[size] && counts.accounting !== 'below-baseline'
          ? releaseVerdict(row.main[size], row.release[size], row.limit[size]) : null
        row.ratio[size] = counts.accounting === 'adjusted' && row.main[size] > 0 && row.release[size] > 0
          ? row.main[size] / row.release[size] : null
        if (problem) row.failures.push(`${size}: ${problem}`)
      }
      row.failures.push(...verdict(growthCounts(row.mainAdjusted, row.mainRaw)).map(problem => `main: ${problem}`))
      if (row.failures.length && !SIZES.some(size => row.main[size] === null)) {
        // A candidate must fail twice in three interleaved rounds. Instruction
        // counts ignore host load, but cold runtime and JIT paths can still vary.
        const rounds = [Object.fromEntries(SIZES.map(size => [size, {
          main: row.main[size], release: row.release[size], sameOutput: row.sameOutput[size],
          ratio: row.ratio[size], mainAdjusted: row.mainAdjusted[size], mainRaw: row.mainRaw[size], limit: row.limit[size],
        }]))]
        for (let repeat = 0; repeat < 2; repeat++) {
          const sample = {}
          for (const size of SIZES) {
            const observed = {}
            for (const version of ['main', 'release']) {
              try {
                observed[version] = measureCell(runs[version], files, size, counter, directory)
              } catch (error) {
                observed[version] = null
                if (version === 'main') row.failures.push(`main ${size}: ${error.message}`)
                else report.baselineUnavailable.push({ family, engine, size, reason: error.message })
              }
            }
            const values = comparedInstructions(observed.main, observed.release, engine)
            sample[size] = {
              main: values.main, release: values.release,
              mainAdjusted: observed.main?.instructions ?? null,
              mainRaw: observed.main?.rawInstructions ?? values.main,
              limit: comparisonLimit(policy, engine, values.release, row.releaseParse[size], values.accounting, cellRatioLimit),
              sameOutput: observed.main?.output !== undefined && observed.main.output === observed.release?.output,
              ratio: values.accounting === 'adjusted' && values.main > 0 && values.release > 0
                ? values.main / values.release : null,
            }
          }
          rounds.push(sample)
        }
        row.rounds = rounds
        const hardFailures = row.failures.filter(problem => problem.startsWith('main') && !problem.includes('32k/8k'))
        const confirmed = [...hardFailures]
        for (const size of SIZES) {
          const votes = rounds.filter(round => round[size].sameOutput && round[size].limit !== null && releaseVerdict(round[size].main, round[size].release, round[size].limit)).length
          if (votes >= 2) confirmed.push(`${size}: release regression in ${votes}/3 rounds; limits ${rounds.map(round => round[size].limit?.toFixed(2) ?? 'n/a').join('/')}; ratios ${rounds.map(round => round[size].ratio?.toFixed(2) ?? 'n/a').join('/')}`)
        }
        const { growthVotes, invalid } = growthTally(rounds)
        if (invalid) confirmed.push(`main: invalid instruction count in ${invalid}/3 rounds`)
        if (growthVotes >= 2) {
          const large = median(rounds.map(round => round[SIZES.at(-1)].mainAdjusted))
          const file = join(directory, `${family}-${GROWTH_CONFIRM_SIZE}.crv`)
          writeFileSync(file, sourceOf(make, GROWTH_CONFIRM_SIZE))
          if (engine === 'js') runs.main.calls[GROWTH_CONFIRM_SIZE] = jsCellCalls(large, GROWTH_CONFIRM_SIZE)
          const measureFar = version => {
            try { return measureCell(runs[version], { ...files, [GROWTH_CONFIRM_SIZE]: file }, GROWTH_CONFIRM_SIZE, counter, directory) }
            catch (error) { console.error(`${engine} ${family} ${version} ${GROWTH_CONFIRM_SIZE}: ${error.message}`); return null }
          }
          const farMain = measureFar('main')
          const far = farMain?.instructions ?? null
          const step = far === null ? 'not measured' : (far / large).toFixed(2)
          row.growthConfirm = { size: GROWTH_CONFIRM_SIZE, instructions: far, ratio: far === null ? null : far / large }
          if (growthConfirmed(large, far)) {
            const farRelease = measureFar('release')
            const releaseLarge = releaseLargeCount(rounds)
            const releaseRatio = farRelease === null || releaseLarge === null ? null : farRelease.instructions / releaseLarge
            row.growthConfirm.release = { instructions: farRelease?.instructions ?? null, ratio: releaseRatio }
            const summary = `32k/8k exceeded ${GROWTH_LIMIT} in ${growthVotes}/3 rounds; 128k/32k ${step}, release ${releaseRatio?.toFixed(2) ?? 'not comparable'}`
            if (releaseGrowsAlike({ large, far, output: farMain?.output }, { large: releaseLarge, far: farRelease?.instructions, output: farRelease?.output })) console.log(`${engine} ${family}: ${summary}; the release grows alike`)
            else confirmed.push(`main: ${summary}`)
          } else console.log(`${engine} ${family}: 32k/8k exceeded ${GROWTH_LIMIT} in ${growthVotes}/3 rounds, 128k/32k ${step} is within it`)
        }
        row.failures = confirmed
      }
      if (row.failures.length) report.failures.push({ family, engine, problems: row.failures })
      report.rows.push(row)
      console.log(`${engine} ${family}: main ${SIZES.map(s => row.main[s]).join('/')} release ${SIZES.map(s => row.release[s]).join('/')} ratio ${SIZES.map(s => row.ratio[s]?.toFixed(2) ?? 'n/a').join('/')} limit ${SIZES.map(s => row.limit[s]?.toFixed(2) ?? 'n/a').join('/')} accounting ${SIZES.map(s => row.accounting[s]).join('/')} same-output ${SIZES.map(s => row.sameOutput[s] ? 'yes' : 'no').join('/')} ${row.failures.length ? `FAIL ${row.failures.join('; ')}` : row.baselineUnavailable.length ? `BASELINE UNAVAILABLE ${row.baselineUnavailable.join(',')}` : 'PASS'}`)
    }
  }
  const unavailableCells = new Set(report.baselineUnavailable.map(cell => `${cell.engine}.${cell.family}.${cell.size}`)).size
  if (unavailableCells > report.rows.length * SIZES.length * 0.1) {
    report.failures.push({ family: 'baseline coverage', engine: 'all', problems: [`${unavailableCells} released engine cells could not be measured`] })
  }
  const reportPath = option('report', '')
  if (reportPath) writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n')
  console.log(`perf-gate: ${report.rows.length} families x engines, ${report.failures.length} failing, ${unavailableCells} released cells unavailable; ${counter}`)
  if (report.failures.length) process.exitCode = 1
}

if (isMain(import.meta.url)) {
  main().catch(error => { console.error(`perf-gate: ${error.stack ?? error}`); process.exitCode = 2 })
}
