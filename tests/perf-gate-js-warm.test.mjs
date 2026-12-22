import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, openSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { JS_CELL_MAX_CALLS, JS_NODE_FLAGS, jsCellCalls } from '../scripts/perf-gate.mjs'

const harness = resolve('scripts/perf-gate-js-warm.mjs')
const directory = mkdtempSync(join(tmpdir(), 'perf-gate-js-warm-'))
const cli = join(directory, 'cli.mjs')
writeFileSync(cli, [
  "import { readFileSync } from 'node:fs'",
  'export function main() {',
  '  const text = readFileSync(process.argv[2], "utf8")',
  '  process.stdout.write(`<p>${text}</p>\\n`)',
  '  return text === "fail" ? 1 : 0',
  '}',
].join('\n'))
for (const [name, text] of [['warm', 'warm'], ['cell', 'cell'], ['fail', 'fail']]) writeFileSync(join(directory, name), text)
const run = (...files) => spawnSync('node', [...JS_NODE_FLAGS, harness, cli, ...files.map(file => join(directory, file))], { encoding: 'utf8' })

test('the warm harness prints only the last rendered document', () => {
  assert.equal(run('warm').stdout, '<p>warm</p>\n')
  const both = run('warm', 'cell')
  assert.equal(both.status, 0, both.stderr)
  assert.equal(both.stdout, '<p>cell</p>\n')
})

test('the warm harness fails when a call fails', () => {
  const failed = run('warm', 'fail')
  assert.notEqual(failed.status, 0)
  assert.match(failed.stderr, /CLI exited 1/)
})

test('the warm harness ends once the whole output is written', () => {
  const pending = join(directory, 'pending.mjs')
  writeFileSync(pending, [
    'export function main() {',
    "  setImmediate(() => process.stderr.write('ran after the output'))",
    "  process.stdout.write('x'.repeat(1 << 20))",
    '  return 0',
    '}',
  ].join('\n'))
  const result = spawnSync('node', [...JS_NODE_FLAGS, harness, pending, join(directory, 'warm')], { encoding: 'utf8', maxBuffer: 4 << 20 })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout.length, 1 << 20)
  assert.equal(result.stderr, '')
})

test('the warm harness fails when the output cannot be written', { skip: !existsSync('/dev/full') }, () => {
  const result = spawnSync('node', [...JS_NODE_FLAGS, harness, cli, join(directory, 'warm')], {
    encoding: 'utf8', stdio: ['ignore', openSync('/dev/full', 'w'), 'pipe'],
  })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /ENOSPC/)
})

test('the warm harness renders every document it is given', () => {
  const counting = join(directory, 'counting.mjs')
  writeFileSync(counting, 'let calls = 0\nexport function main() { process.stdout.write(`${++calls}`); return 0 }\n')
  const files = ['warm', 'cell', 'cell', 'cell'].map(file => join(directory, file))
  assert.equal(spawnSync('node', [...JS_NODE_FLAGS, harness, counting, ...files], { encoding: 'utf8' }).stdout, '4')
})

test('cheap cells repeat the call until the gate can resolve it', () => {
  assert.equal(jsCellCalls(1_056_000_000, 32768), 1)
  assert.equal(jsCellCalls(585_000_000, 8192), 2)
  assert.equal(jsCellCalls(585_000_000, 2048), 7)
  for (const cost of [5_600_000, 0, -100_000]) assert.equal(jsCellCalls(cost, 2048), JS_CELL_MAX_CALLS)
  assert.equal(jsCellCalls(Infinity, 2048), 1)
})
