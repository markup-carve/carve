#!/usr/bin/env node
// Instruction-count gate for the long construct families shared with nightly fuzz.
// Each engine receives a file path. Process startup is measured on an empty file
// and subtracted. JS starts its counter after loading the CLI, so startup
// cannot swamp small parsing costs.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LONG } from './lib/fuzz-nightly-gen.mjs'

export const SIZES = [2048, 8192, 32768]
export const GROWTH_LIMIT = 4.8
export const RELEASE_MARGIN = 1.15
export const RELEASE_FLOOR = 200_000
export const JS_COLD_SIGNAL = 50_000_000
export function workInstructions(raw, baseline) { return raw - baseline }
export function needsControlledJsCount(work) { return !Number.isFinite(work) || work < JS_COLD_SIGNAL }
export function exposedJsCliPath(cli) { return `${cli}.perf-gate-exposed.mjs` }

export function verdict(cells) {
  const [small, medium, large] = SIZES.map(size => cells[size])
  if ([small, medium, large].some(n => !Number.isFinite(n) || n <= 0)) return ['invalid instruction count']
  const problems = []
  if (large > medium * GROWTH_LIMIT) problems.push(`32k/8k = ${(large / medium).toFixed(2)} > ${GROWTH_LIMIT}`)
  return problems
}

export function releaseVerdict(main, release) {
  if (!Number.isFinite(main) || !Number.isFinite(release) || main <= 0 || release <= 0) return 'invalid instruction count'
  return main > release * RELEASE_MARGIN + RELEASE_FLOOR
    ? `main/release = ${(main / release).toFixed(2)} > ${RELEASE_MARGIN} plus ${RELEASE_FLOOR} instructions`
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

function measure(command, input, tool, directory) {
  const [program, ...args] = command
  const countFile = join(directory, 'count')
  const controlled = tool === 'perf' && args[0] === resolve('scripts/perf-gate-js-controlled.mjs')
  const controlFile = join(directory, 'control.fifo')
  const ackFile = join(directory, 'ack.fifo')
  if (controlled && !measure.fifosReady) {
    const made = spawnSync('mkfifo', [controlFile, ackFile], { encoding: 'utf8' })
    if (made.status !== 0) throw new Error(`mkfifo: ${made.stderr}`)
    measure.fifosReady = true
  }
  const runner = tool === 'perf'
    ? ['perf', ['stat', ...(controlled ? ['-D', '-1', '--control', `fifo:${controlFile},${ackFile}`] : []), '-e', 'instructions:u', '-x,', '-o', countFile, '--', program, ...args, input]]
    : ['valgrind', ['--tool=callgrind', '--quiet', `--callgrind-out-file=${countFile}`, program, ...args, input]]
  // GNU timeout owns a new process group and stops the measured CLI as well as
  // perf/Callgrind. A spawnSync timeout on perf alone can orphan its child.
  const seconds = tool === 'perf' ? 120 : 180
  const result = spawnSync('timeout', ['--signal=KILL', `${seconds}s`, runner[0], ...runner[1]], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 32 << 20, timeout: (seconds + 10) * 1000,
    env: controlled ? { ...process.env, CARVE_PERF_CONTROL: controlFile, CARVE_PERF_ACK: ackFile } : process.env,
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

function measuredCommand(commands, engine, version, controlled) {
  if (engine !== 'js' || !controlled) return commands[engine][version]
  const cli = commands.js[version][1]
  return ['node', resolve('scripts/perf-gate-js-controlled.mjs'), version,
    version === 'main' ? exposedJsCliPath(cli) : cli]
}

function runsForFamily(commands, engine, files, empty, counter, directory, fixedBaselines) {
  const runs = {}
  let controlled = false
  if (engine === 'js' && counter === 'perf') {
    // Cold CLI counts are trustworthy when the smallest document is well
    // above startup drift. Only small-signal families need the controlled
    // counter, which otherwise changes JIT initialization for large cases.
    try {
      controlled = ['main', 'release'].some(version =>
        needsControlledJsCount(workInstructions(measure(commands.js[version], files[2048], counter, directory).instructions,
          fixedBaselines[`js.${version}`])))
    } catch {
      // Let the ordinary per-cell measurement record the failing CLI.
      controlled = false
    }
  }
  for (const version of ['main', 'release']) {
    const command = measuredCommand(commands, engine, version, controlled)
    const baseline = controlled
      ? measure(command, empty, counter, directory).instructions
      : fixedBaselines[`${engine}.${version}`]
    runs[version] = { command, baseline, controlled }
  }
  return runs
}

function main() {
  const commands = {
    js: {
      main: ['node', resolve(option('js-main', 'engines/carve-js/dist/cli.js'))],
      release: ['node', resolve(option('js-release', 'engines/carve-js-release/dist/cli.js'))],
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
  const familyFilter = option('families', '').split(',').filter(Boolean)
  const families = Object.entries(LONG).filter(([name]) => !familyFilter.length || familyFilter.includes(name))
  if (!families.length || familyFilter.some(name => !(name in LONG))) throw new Error('unknown or empty family selection')
  const engineFilter = option('engines', 'js,php,rs').split(',')
  if (engineFilter.some(name => !(name in commands))) throw new Error('unknown engine selection')
  const directory = mkdtempSync(join(tmpdir(), 'carve-perf-gate-'))
  const empty = join(directory, 'empty.crv')
  writeFileSync(empty, '')
  const requested = option('counter', 'perf')
  if (engineFilter.includes('js') && requested === 'perf') {
    // The current bundle invokes main() at module load. Expose that entry
    // point in a sibling copy so perf can begin immediately before it.
    const jsMainCli = commands.js.main[1]
    const jsSource = readFileSync(jsMainCli, 'utf8')
    const invocation = 'process.exitCode = main();'
    if (!jsSource.trimEnd().endsWith(invocation)) throw new Error('unexpected JS CLI entry point')
    const exposedCli = exposedJsCliPath(jsMainCli)
    writeFileSync(exposedCli, jsSource.trimEnd().slice(0, -invocation.length) + 'export { main };\n')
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
    limits: { growth: GROWTH_LIMIT, releaseMargin: RELEASE_MARGIN, releaseFloor: RELEASE_FLOOR },
    rows: [], failures: [], baselineUnavailable: [],
  }
  const baselines = {}
  if (counter === 'perf' && engineFilter.includes('js')) {
    // Discard the first V8 process after preparing each CLI bundle.
    for (const version of ['main', 'release']) measure(measuredCommand(commands, 'js', version, true), empty, counter, directory)
  }
  for (const engine of engineFilter) for (const version of ['main', 'release']) {
    baselines[`${engine}.${version}`] = measure(commands[engine][version], empty, counter, directory).instructions
  }
  for (const [family, make] of families) {
    const files = Object.fromEntries(SIZES.map(size => {
      const file = join(directory, `${family}-${size}.crv`)
      writeFileSync(file, sourceOf(make, size))
      return [size, file]
    }))
    for (const engine of engineFilter) {
      const runs = runsForFamily(commands, engine, files, empty, counter, directory, baselines)
      const row = { family, engine, bytes: {}, main: {}, release: {}, ratio: {}, sameOutput: {}, failures: [], baselineUnavailable: [], controlled: runs.main.controlled }
      for (const size of SIZES) {
        row.bytes[size] = Buffer.byteLength(readFileSync(files[size]))
        const outputs = {}
        // Interleave main/release so any counter drift affects both versions.
        for (const version of ['main', 'release']) {
          try {
            const run = runs[version]
            const raw = measure(run.command, files[size], counter, directory)
            row[version][size] = workInstructions(raw.instructions, run.baseline)
            outputs[version] = raw.output
          } catch (error) {
            row[version][size] = null
            if (version === 'main') row.failures.push(`${version} ${size}: ${error.message}`)
            else {
              row.baselineUnavailable.push(size)
              report.baselineUnavailable.push({ family, engine, size, reason: error.message })
            }
          }
        }
        row.sameOutput[size] = outputs.main !== undefined && outputs.main === outputs.release
        const problem = row.sameOutput[size] ? releaseVerdict(row.main[size], row.release[size]) : null
        row.ratio[size] = row.release[size] > 0 ? row.main[size] / row.release[size] : null
        if (problem) row.failures.push(`${size}: ${problem}`)
      }
      row.failures.push(...verdict(row.main).map(problem => `main: ${problem}`))
      if (row.failures.length && !SIZES.some(size => row.main[size] === null)) {
        // A candidate must fail twice in three interleaved rounds. Instruction
        // counts ignore host load, but cold runtime and JIT paths can still vary.
        const rounds = [Object.fromEntries(SIZES.map(size => [size, {
          main: row.main[size], release: row.release[size], sameOutput: row.sameOutput[size],
          ratio: row.ratio[size],
        }]))]
        for (let repeat = 0; repeat < 2; repeat++) {
          const sample = {}
          for (const size of SIZES) {
            const values = {}
            for (const version of ['main', 'release']) {
              try {
                const run = runs[version]
                const raw = measure(run.command, files[size], counter, directory)
                values[version] = workInstructions(raw.instructions, run.baseline)
                values[`${version}Output`] = raw.output
              } catch (error) {
                values[version] = null
                if (version === 'main') row.failures.push(`main ${size}: ${error.message}`)
                else report.baselineUnavailable.push({ family, engine, size, reason: error.message })
              }
            }
            sample[size] = {
              main: values.main, release: values.release,
              sameOutput: values.mainOutput !== undefined && values.mainOutput === values.releaseOutput,
              ratio: values.release > 0 ? values.main / values.release : null,
            }
          }
          rounds.push(sample)
        }
        row.rounds = rounds
        const hardFailures = row.failures.filter(problem => problem.startsWith('main') && !problem.includes('32k/8k'))
        const confirmed = [...hardFailures]
        for (const size of SIZES) {
          const votes = rounds.filter(round => round[size].sameOutput && releaseVerdict(round[size].main, round[size].release)).length
          if (votes >= 2) confirmed.push(`${size}: release regression in ${votes}/3 rounds; ratios ${rounds.map(round => round[size].ratio?.toFixed(2) ?? 'n/a').join('/')}`)
        }
        const growthVotes = rounds.filter(round => verdict({
          2048: round[2048].main, 8192: round[8192].main, 32768: round[32768].main,
        }).length > 0).length
        if (growthVotes >= 2) confirmed.push(`main: 32k/8k exceeded ${GROWTH_LIMIT} in ${growthVotes}/3 rounds`)
        row.failures = confirmed
      }
      if (row.failures.length) report.failures.push({ family, engine, problems: row.failures })
      report.rows.push(row)
      console.log(`${engine} ${family}: main ${SIZES.map(s => row.main[s]).join('/')} release ${SIZES.map(s => row.release[s]).join('/')} ratio ${SIZES.map(s => row.ratio[s]?.toFixed(2) ?? 'n/a').join('/')} same-output ${SIZES.map(s => row.sameOutput[s] ? 'yes' : 'no').join('/')} ${row.failures.length ? `FAIL ${row.failures.join('; ')}` : row.baselineUnavailable.length ? `BASELINE UNAVAILABLE ${row.baselineUnavailable.join(',')}` : 'PASS'}`)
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

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '')) {
  try { main() } catch (error) { console.error(`perf-gate: ${error.stack ?? error}`); process.exitCode = 2 }
}
