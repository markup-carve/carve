import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { JS_NODE_FLAGS } from '../scripts/perf-gate.mjs'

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
