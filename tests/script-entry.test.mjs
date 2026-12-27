import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repo = fileURLToPath(new URL('..', import.meta.url))

test('scripts run the same through a symlinked checkout', () => {
  const link = join(mkdtempSync(join(tmpdir(), 'script-entry-')), 'checkout')
  symlinkSync(repo, link, 'dir')
  for (const [script, status, output] of [
    ['scripts/expected-check.mjs', 2, /Exit status: 0 every case/],
    ['scripts/check-pr-closing-keywords.mjs', 1, /Closes #1, #2/],
    ['scripts/engine-gates-report.mjs', 1, /GATES is not set/],
  ]) {
    const [real, linked] = [repo, link].map((root) => {
      const run = spawnSync(process.execPath, [join(root, script)], { encoding: 'utf8', env: { ...process.env, GATES: '', PR_BODY: 'Closes #1, #2' } })
      return { status: run.status, output: run.stdout + run.stderr }
    })
    assert.equal(linked.status, real.status, script)
    assert.equal(linked.status, status, script)
    assert.match(linked.output, output, script)
  }
})

test('the engine gates report repeats the whole entry check', () => {
  const script = join(repo, 'scripts/engine-gates-report.mjs')
  const link = join(mkdtempSync(join(tmpdir(), 'script-entry-')), 'report.mjs')
  symlinkSync(script, link)
  const env = { ...process.env, GATES: '' }
  const kept = spawnSync(process.execPath, ['--preserve-symlinks-main', link], { encoding: 'utf8', env })
  assert.match(kept.stderr, /GATES is not set/)
  const input = `await import(${JSON.stringify(pathToFileURL(script).href)})`
  const imported = spawnSync(process.execPath, ['--input-type=module', '-'], { encoding: 'utf8', env, input })
  assert.deepEqual([imported.status, imported.stderr], [0, ''])
})

test('every script takes its entry check from isMain()', () => {
  // engine-gates.yml checks out the report script alone, so it resolves the link itself.
  const own = new Set(['scripts/lib/is-main.mjs', 'scripts/engine-gates-report.mjs'])
  const found = ['scripts', 'tools'].flatMap((dir) => readdirSync(join(repo, dir), { recursive: true })
    .map((name) => join(dir, name).replaceAll('\\', '/'))
    .filter((path) => path.endsWith('.mjs') && !path.includes('node_modules/') && !own.has(path))
    .filter((path) => /process\.argv\[1\]|import\.meta\.main\b/.test(readFileSync(join(repo, path), 'utf8'))))
  assert.deepEqual(found, [])
})
