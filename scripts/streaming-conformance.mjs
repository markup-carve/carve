// Staged conformance runner. An adapter receives one JSON request on stdin per
// source and writes one JSON response on stdout. See docs/streaming-parse.md.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const load = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'))

export const manifest = load('spec/0.2/conformance/streaming.json')
const catalog = load('spec/0.2/conformance/clause-cases.json')
const optionNames = new Set(load('spec/0.2/data/options.json').options
  .filter(option => [option.read_by].flat().some(stage => ['parse', 'resolve', 'render'].includes(stage)))
  .map(option => option.name))

export function adapterFor(engine, status, env = process.env) {
  if (status !== 'supported') return null
  const name = `CARVE_STREAMING_${engine.toUpperCase()}_ADAPTER`
  if (!env[name]) throw Error(`${engine}: supported streaming engine needs ${name}`)
  return env[name]
}

export function sources() {
  const named = manifest.cases.map(({ id, input, options = {}, expected }) => ({ id, bytes: Buffer.from(input).toString('hex'),
    options, files: {}, ...(expected === undefined ? {} : { expected }) }))
  const clauses = catalog.cases.flatMap(c => {
    if (!Object.hasOwn(c, 'input') && !Object.hasOwn(c, 'inputBytes')) return []
    const bytes = Object.hasOwn(c, 'input') ? Buffer.from(c.input).toString('hex') : c.inputBytes.replaceAll(' ', '').toLowerCase()
    const options = Object.fromEntries(Object.entries(c.options ?? {}).filter(([name]) => optionNames.has(name)))
    const refusal = c.expected?.refusal
    const refusedOption = refusal?.path?.split('/')[1]
    if (c.kind === 'render' && refusal && (!refusedOption || Object.hasOwn(options, refusedOption))) return []
    const strictLoss = options.strictLosses === true &&
      (c.expected?.diagnostics?.some(diagnostic => diagnostic.severity === 'error') || (c.expected?.suppressed ?? 0) > 0)
    if (c.kind === 'render' && strictLoss) return []
    return [{ id: c.id, bytes, options, files: c.files ?? {} }]
  })
  return [...named, ...clauses]
}

export function splitPlans(byteLength, seed = manifest.seed, randomCount = manifest.randomSplitsPerCase) {
  const plans = []
  if (byteLength === 0) plans.push([])
  for (let split = 0; split <= byteLength; split++) plans.push([split, byteLength - split])
  if (byteLength > 4096) return [...plans, ...boundedChunkPlans(byteLength, seed, randomCount)]
  let state = seed >>> 0
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state }
  for (let i = 0; i < randomCount; i++) {
    if (byteLength === 0) {
      plans.push([0])
      continue
    }
    const chunks = []
    let left = byteLength
    while (left) {
      const take = 1 + random() % Math.min(left, 17)
      chunks.push(take)
      left -= take
    }
    plans.push(chunks)
  }
  return plans
}

function boundedChunkPlans(byteLength, seed, count) {
  let state = seed >>> 0
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state }
  const plans = []
  for (let plan = 0; plan < count; plan++) {
    const offsets = [0, byteLength]
    for (let n = 0; n < 15; n++) offsets.push(1 + random() % (byteLength - 1))
    offsets.sort((a, b) => a - b)
    plans.push(offsets.slice(1).map((offset, index) => offset - offsets[index]))
  }
  return plans
}

export function ciPlans(byteLength) {
  if (byteLength <= 4096) return splitPlans(byteLength)
  const points = new Set([0, 1, 2, Math.floor(byteLength / 4), Math.floor(byteLength / 2), Math.floor(byteLength * 3 / 4), byteLength - 2, byteLength - 1, byteLength])
  let state = manifest.seed >>> 0
  for (let n = 0; n < 32; n++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    points.add(state % (byteLength + 1))
  }
  const pairs = [...points].sort((a, b) => a - b).map(offset => [offset, byteLength - offset])
  return [...pairs, ...boundedChunkPlans(byteLength, manifest.seed, manifest.randomSplitsPerCase)]
}

export function textPlans(hex) {
  const bytes = Buffer.from(hex, 'hex')
  let value
  try { value = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes) } catch { return [] }
  if (!Buffer.from(value).equals(bytes)) return []
  const boundaries = [0]
  for (const point of value) boundaries.push(boundaries.at(-1) + Buffer.byteLength(point))
  const last = boundaries.length - 1
  const indexes = [...new Set([0, Math.min(1, last), Math.floor(last / 2), Math.max(0, last - 1), last])]
  const plans = indexes.map(index => ({ kind: 'text', lengths: [boundaries[index], bytes.length - boundaries[index]] }))
  const chunks = []
  for (let index = 1; index <= Math.min(last, 16); index++) chunks.push(boundaries[index] - boundaries[index - 1])
  if (last > 16) chunks.push(bytes.length - boundaries[16])
  plans.push({ kind: 'text', lengths: chunks.length ? chunks : [0] })
  return plans
}

const BATCH_SIZE = 256
const DIGEST = /^sha256:[0-9a-f]{64}$/
const hash = text => `sha256:${createHash('sha256').update(text).digest('hex')}`

export function checkResponse(request, response) {
  if (!Array.isArray(response.scenarios) || response.scenarios.length !== request.plans.length) throw Error(`${request.id}: scenario count differs`)
  for (const [planIndex, plan] of request.plans.entries()) {
    const scenario = response.scenarios[planIndex]
    const chunks = Array.isArray(plan) ? plan : plan?.lengths
    if (!Array.isArray(chunks) || !Array.isArray(scenario?.steps) || scenario.steps.length !== chunks.length) throw Error(`${request.id}: snapshot count differs at plan ${planIndex}`)
    checkDigestPair(request.id, planIndex, 'initial', scenario.initial, scenario.emptyFull)
    if (!Array.isArray(scenario.initial.changed) || scenario.initial.changed.length) throw Error(`${request.id}: initial snapshot changed blocks at ${planIndex}`)
    let previous = []
    let last = scenario.emptyFull
    for (const [chunkIndex, step] of scenario.steps.entries()) {
      const { append, snapshot, full } = step
      if (!Array.isArray(full?.blocks) || full.blocks.some(digest => !DIGEST.test(digest))) throw Error(`${request.id}: missing block digests at ${planIndex}/${chunkIndex}`)
      checkDigestPair(request.id, planIndex, chunkIndex, append, full)
      checkDigestPair(request.id, planIndex, chunkIndex, snapshot, full)
      if (!Array.isArray(snapshot.changed) || snapshot.changed.length) throw Error(`${request.id}: snapshot changed blocks at ${planIndex}/${chunkIndex}`)
      const expected = []
      for (let n = 0; n < Math.max(previous.length, full.blocks.length); n++) {
        if (previous[n] !== full.blocks[n]) expected.push(n)
      }
      if (!Array.isArray(append.changed) || JSON.stringify(append.changed) !== JSON.stringify(expected)) throw Error(`${request.id}: changed indexes differ at ${planIndex}/${chunkIndex}`)
      previous = full.blocks
      last = full
    }
    if (request.expected !== undefined) {
      if (last.html !== hash(request.expected.html)) throw Error(`${request.id}: pinned HTML differs at ${planIndex}`)
      if (Array.isArray(plan) && plan.length === 2 && plan[0] === request.expected.split &&
          JSON.stringify(scenario.steps[1]?.append.changed) !== JSON.stringify(request.expected.changed)) {
        throw Error(`${request.id}: pinned changed indexes differ at ${planIndex}`)
      }
    }
    checkRetained(request.id, planIndex, scenario, 'retained')
    checkDigestPair(request.id, planIndex, 'finish', scenario.finish, last)
    checkDigestPair(request.id, planIndex, 'finishAgain', scenario.finishAgain, last)
    checkDigestPair(request.id, planIndex, 'afterFinishSnapshot', scenario.afterFinishSnapshot, last)
    checkDigestPair(request.id, planIndex, 'initialAfterFinish', scenario.initialAfterFinish, scenario.emptyFull)
    if (!Array.isArray(scenario.initialAfterFinish.changed) || scenario.initialAfterFinish.changed.length) throw Error(`${request.id}: initial snapshot changed after finish at ${planIndex}`)
    checkRetained(request.id, planIndex, scenario, 'retainedAfterFinish')
    if (!Array.isArray(scenario.finish.changed) || scenario.finish.changed.length || !Array.isArray(scenario.finishAgain.changed) || scenario.finishAgain.changed.length || !Array.isArray(scenario.afterFinishSnapshot.changed) || scenario.afterFinishSnapshot.changed.length) throw Error(`${request.id}: finish changed blocks at ${planIndex}`)
    if (scenario.afterFinishError !== 'CarveOptionError:session') throw Error(`${request.id}: append after finish was not refused at ${planIndex}`)
  }
}

function checkRetained(id, planIndex, scenario, field) {
  const entries = scenario[field]
  if (!Array.isArray(entries) || entries.length !== scenario.steps.length) throw Error(`${id}: ${field} snapshot count differs at ${planIndex}`)
  for (const [chunkIndex, retained] of entries.entries()) {
    const step = scenario.steps[chunkIndex]
    checkDigestPair(id, planIndex, `${field} append ${chunkIndex}`, retained?.append, step.append)
    checkDigestPair(id, planIndex, `${field} snapshot ${chunkIndex}`, retained?.snapshot, step.snapshot)
    if (JSON.stringify(retained.append.changed) !== JSON.stringify(step.append.changed) || JSON.stringify(retained.snapshot.changed) !== JSON.stringify(step.snapshot.changed)) throw Error(`${id}: retained changed indexes mutated at ${planIndex}/${chunkIndex}`)
  }
}

function checkDigestPair(id, planIndex, chunkIndex, actual, full) {
  if (!actual || !DIGEST.test(full?.tree) || !DIGEST.test(full?.html) || actual.tree !== full.tree || actual.html !== full.html) throw Error(`${id}: snapshot differs from full parse at ${planIndex}/${chunkIndex}`)
}

export function* planBatches(plans) {
  for (let start = 0; start < plans.length; start += BATCH_SIZE) yield plans.slice(start, start + BATCH_SIZE)
}

export function runBatch(source, plans, adapter) {
  const request = { ...source, plans }
  const run = spawnSync(adapter, [], { input: JSON.stringify(request), encoding: 'utf8', maxBuffer: 64 << 20 })
  if (run.status !== 0) throw Error(`${source.id}: adapter failed: ${run.stderr}`)
  checkResponse(request, JSON.parse(run.stdout))
}

export function benchmarkRequest() {
  return {
    kind: 'parse-benchmark',
    bytes: Buffer.from('A'.repeat(62) + '\n\n').toString('hex').repeat(2048),
    chunkBytes: 64,
    rounds: 3,
  }
}

export function checkBenchmark(request, response) {
  if (response?.bytes !== request.bytes.length / 2 || response.chunkBytes !== request.chunkBytes || response.rounds !== request.rounds ||
      !Number.isFinite(response.streamParseNs) || response.streamParseNs <= 0 || !Number.isFinite(response.fullParseNs) || response.fullParseNs <= 0) {
    throw Error('streaming parse benchmark response is invalid')
  }
  if (response.fullParseNs < 10 * response.streamParseNs) throw Error(`streaming parse speedup is below 10x: ${(response.fullParseNs / response.streamParseNs).toFixed(2)}x`)
}

export function runBenchmark(adapter) {
  const request = benchmarkRequest()
  const run = spawnSync(adapter, [], { input: JSON.stringify(request), encoding: 'utf8', maxBuffer: 8 << 20 })
  if (run.status !== 0) throw Error(`streaming parse benchmark adapter failed: ${run.stderr}`)
  checkBenchmark(request, JSON.parse(run.stdout))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const engine = process.argv[2]
  const adapter = process.argv[3]
  const mode = process.argv[4] ?? '--exhaustive'
  if (!Object.hasOwn(manifest.engines, engine) || !['--ci', '--exhaustive'].includes(mode)) {
    process.stderr.write('usage: node scripts/streaming-conformance.mjs <js|rs|php> <adapter-executable> [--ci|--exhaustive]\n')
    process.exit(2)
  }
  if (manifest.engines[engine] !== 'supported') {
    process.stdout.write(`${engine}: ${manifest.engines[engine]}; no streaming adapter required\n`)
    process.exit(0)
  }
  if (!adapter) {
    process.stderr.write(`usage: ${engine} is supported and needs an adapter executable\n`)
    process.exit(2)
  }
  runBenchmark(adapter)
  for (const source of sources()) {
    const byteLength = source.bytes.length / 2
    const plans = [...(mode === '--ci' ? ciPlans(byteLength) : splitPlans(byteLength)), ...textPlans(source.bytes)]
    for (const batch of planBatches(plans)) runBatch(source, batch, adapter)
  }
  process.stdout.write(`${engine}: ${sources().length} streaming sources passed\n`)
}
