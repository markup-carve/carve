import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { manifest, sources, splitPlans, ciPlans, textPlans, planBatches, checkResponse, adapterFor, benchmarkRequest, checkBenchmark } from '../scripts/streaming-conformance.mjs'
import { readClauseCases } from '../scripts/clause-cases.mjs'

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const digest = value => `sha256:${value.repeat(64)}`
const empty = { tree: digest('0'), html: digest('0') }
const first = { tree: digest('1'), html: digest('1'), blocks: [digest('1'), digest('2')] }
const second = { tree: digest('2'), html: digest('2'), blocks: [digest('3'), digest('2')] }
const step = (full, changed) => ({ append: { tree: full.tree, html: full.html, changed }, snapshot: { tree: full.tree, html: full.html, changed: [] }, full })
const scenario = (steps, full) => ({
  emptyFull: empty,
  initial: { ...empty, changed: [] },
  steps,
  retained: steps.map(({ append, snapshot }) => ({ append: { ...append, changed: [...append.changed] }, snapshot: { ...snapshot, changed: [...snapshot.changed] } })),
  retainedAfterFinish: steps.map(({ append, snapshot }) => ({ append: { ...append, changed: [...append.changed] }, snapshot: { ...snapshot, changed: [...snapshot.changed] } })),
  finish: { tree: full.tree, html: full.html, changed: [] },
  finishAgain: { tree: full.tree, html: full.html, changed: [] },
  afterFinishSnapshot: { tree: full.tree, html: full.html, changed: [] },
  initialAfterFinish: { ...empty, changed: [] },
  afterFinishError: 'CarveOptionError:session',
})

test('staged streaming manifest has a valid schema and all clause sources', () => {
  const schema = read('../spec/0.2/conformance/streaming.schema.json')
  const validate = new Ajv2020({ strict: false }).compile(schema)
  assert.equal(validate(manifest), true, JSON.stringify(validate.errors))
  assert.deepEqual(manifest.clauses, ['C2-T-056', 'C2-T-057', 'C2-T-058', 'C2-T-059', 'C2-T-060'])
  const catalog = { cases: readClauseCases() }
  assert.ok(sources().length > 2000)
  assert.equal(sources().find(source => source.id === 'CC-005').options.profile, 'comment')
  assert.equal(sources().find(source => source.id === 'CC-312').options.headingIds, 'ascii-strict')
  assert.ok(sources().some(source => source.id === 'CC-1293'))
  assert.ok(sources().some(source => source.id === 'CC-506'))
  assert.equal(sources().some(source => source.id === 'CC-511'), false)
  for (const id of ['CC-513', 'CC-1252', 'CC-1266']) assert.equal(sources().some(source => source.id === id), false)
  assert.ok(sources().some(source => source.id === 'CC-1251'))
  assert.equal(sources().find(source => source.id === 'CC-1286').files['a.crv'].text, '```ts\nx\n```\n')
})

test('every byte boundary is covered and batches stay bounded', () => {
  assert.ok(splitPlans(0).some(plan => plan.length === 0))
  const input = Buffer.from('éx')
  const plans = splitPlans(input.length, 6302, 4)
  assert.deepEqual(plans.slice(0, 4), [[0, 3], [1, 2], [2, 1], [3, 0]])
  for (const plan of plans) assert.equal(plan.reduce((a, b) => a + b, 0), 3)
  const large = splitPlans(100_066)
  assert.ok(large.every(plan => plan.length <= 16))
  const batches = [...planBatches(large)]
  assert.ok(batches.length > 1)
  assert.ok(batches.every(batch => batch.length <= 256))
  assert.equal(batches.flat().length, large.length)
  assert.equal(ciPlans(4096).length, splitPlans(4096).length)
  const sampled = ciPlans(100_066)
  assert.ok(sampled.length < 50)
  for (const offset of [0, 1, 2, 50_033, 100_064, 100_065, 100_066]) assert.ok(sampled.some(plan => plan[0] === offset))
  assert.ok(sampled.every(plan => plan.length <= 16 && plan.reduce((sum, length) => sum + length, 0) === 100_066))
  const text = textPlans(input.toString('hex'))
  assert.ok(text.length > 1)
  assert.ok(text.every(plan => plan.kind === 'text' && plan.lengths.reduce((sum, length) => sum + length, 0) === input.length && plan.lengths[0] !== 1))
  assert.deepEqual(textPlans('ff'), [])
})

test('replay requires exactly the changed block indexes', () => {
  const request = { id: 'later-definition', plans: [[2, 2]] }
  const valid = { scenarios: [scenario([step(first, [0, 1]), step(second, [0])], second)] }
  assert.doesNotThrow(() => checkResponse(request, valid))
  const omitted = { scenarios: [scenario([step(first, [0, 1]), step(second, [])], second)] }
  assert.throws(() => checkResponse(request, omitted), /changed indexes differ/)
  const extra = { scenarios: [scenario([step(first, [0, 1]), step(second, [0, 1])], second)] }
  assert.throws(() => checkResponse(request, extra), /changed indexes differ/)
})

test('named streaming cases pin final HTML and the ticket split indexes', () => {
  const html = '<p>new</p>'
  const final = { ...second, html: `sha256:${createHash('sha256').update(html).digest('hex')}` }
  const response = { scenarios: [scenario([step(first, [0, 1]), step(final, [0])], final)] }
  const request = { id: 'pinned', plans: [[2, 2]], expected: { html, split: 2, changed: [0] } }
  assert.doesNotThrow(() => checkResponse(request, response))
  assert.throws(() => checkResponse({ ...request, expected: { ...request.expected, html: '<p>old</p>' } }, response),
    /pinned HTML differs/)
  assert.throws(() => checkResponse({ ...request, expected: { ...request.expected, changed: [1] } }, response),
    /pinned changed indexes differ/)
})

test('replay checks snapshot, finish and refusal after finish', () => {
  assert.doesNotThrow(() => checkResponse({ id: 'empty', plans: [[]] }, { scenarios: [scenario([], empty)] }))
  const request = { id: 'lifecycle', plans: [[1]] }
  const valid = { scenarios: [scenario([step(first, [0, 1])], first)] }
  assert.doesNotThrow(() => checkResponse(request, valid))
  const stale = structuredClone(valid)
  stale.scenarios[0].steps[0].snapshot.changed = [0]
  assert.throws(() => checkResponse(request, stale), /snapshot changed/)
  const open = structuredClone(valid)
  open.scenarios[0].afterFinishError = null
  assert.throws(() => checkResponse(request, open), /not refused/)
  const finish = structuredClone(valid)
  finish.scenarios[0].finishAgain.tree = digest('4')
  assert.throws(() => checkResponse(request, finish), /snapshot differs/)
  const mutated = structuredClone(valid)
  mutated.scenarios[0].retained[0].append.tree = digest('4')
  assert.throws(() => checkResponse(request, mutated), /snapshot differs/)
  const changed = structuredClone(valid)
  changed.scenarios[0].retained[0].append.changed = []
  assert.throws(() => checkResponse(request, changed), /retained changed indexes mutated/)
  const after = structuredClone(valid)
  after.scenarios[0].afterFinishSnapshot = null
  assert.throws(() => checkResponse(request, after), /snapshot differs/)
  const released = structuredClone(valid)
  released.scenarios[0].retainedAfterFinish[0].append.tree = digest('4')
  assert.throws(() => checkResponse(request, released), /snapshot differs/)
  const initial = structuredClone(valid)
  initial.scenarios[0].initialAfterFinish.tree = digest('4')
  assert.throws(() => checkResponse(request, initial), /snapshot differs/)
})

test('a supported engine must configure its CI adapter', () => {
  assert.equal(adapterFor('js', 'staged', {}), null)
  assert.throws(() => adapterFor('js', 'supported', {}), /CARVE_STREAMING_JS_ADAPTER/)
  assert.equal(adapterFor('rs', 'supported', { CARVE_STREAMING_RS_ADAPTER: '/adapter' }), '/adapter')
  const stagedEngine = Object.entries(manifest.engines).find(([, status]) => status === 'staged')?.[0]
  if (stagedEngine) {
    const runner = fileURLToPath(new URL('../scripts/streaming-conformance.mjs', import.meta.url))
    const staged = spawnSync(process.execPath, [runner, stagedEngine], { encoding: 'utf8' })
    assert.equal(staged.status, 0, staged.stderr)
    assert.match(staged.stdout, /staged; no streaming adapter required/)
  }
})

test('parse-phase benchmark requires the specified size and tenfold speedup', () => {
  const request = benchmarkRequest()
  assert.equal(request.bytes.length / 2, 128 * 1024)
  assert.equal(request.chunkBytes, 64)
  const response = { bytes: 128 * 1024, chunkBytes: 64, rounds: 3, streamParseNs: 10, fullParseNs: 100 }
  assert.doesNotThrow(() => checkBenchmark(request, response))
  assert.throws(() => checkBenchmark(request, { ...response, fullParseNs: 99 }), /below 10x/)
  assert.throws(() => checkBenchmark(request, { ...response, bytes: 32 * 1024 }), /invalid/)
})

for (const [engine, status] of Object.entries(manifest.engines)) {
  if (status !== 'supported') continue
  test(`${engine} supported streaming session replays every split`, () => {
    const adapter = adapterFor(engine, status)
    const runner = fileURLToPath(new URL('../scripts/streaming-conformance.mjs', import.meta.url))
    const run = spawnSync(process.execPath, [runner, engine, adapter, '--ci'], { encoding: 'utf8', timeout: 3_600_000, maxBuffer: 8 << 20 })
    assert.equal(run.status, 0, run.stderr || run.stdout || run.error?.message)
  })
}
