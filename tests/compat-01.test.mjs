import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkCompat, DATA_DIR, serializeData } from '../scripts/compat-01.mjs'

function fixture(rows, open = rows.filter((r) => r.status === 'open').length) {
  const top = mkdtempSync(join(tmpdir(), 'compat01-'))
  const root = join(top, 'carve')
  mkdirSync(join(root, DATA_DIR), { recursive: true })
  mkdirSync(join(root, 'spec/0.2'), { recursive: true })
  writeFileSync(join(root, 'spec/0.2/UPGRADING.md'), '| U-001 | a row |\nsee U-002 in prose\n')
  mkdirSync(join(top, 'carve-js/test'), { recursive: true })
  writeFileSync(join(top, 'carve-js/test/a.test.ts'), "it('keeps the item tight', () => {})\n")
  const write = (data) => writeFileSync(join(root, DATA_DIR, 'carve-js.json'), serializeData(data))
  write({ repo: 'carve-js', tag: '0.1.17', baseline: { open }, rows })
  return { root, engines: top, write }
}

const row = (status, ref) => ({ file: 'test/x.test.ts', test: 'x', input: null, status, ref })

test('ported, removed and open rows with valid references pass', () => {
  const { root, engines } = fixture([
    row('ported', 'carve-js:test/a.test.ts::keeps the item tight'),
    row('removed', 'carve:spec/0.2/UPGRADING.md#U-001'),
    row('open', 'not-audited'),
    row('open', 'https://github.com/markup-carve/carve-js/issues/12'),
  ])
  const { errors, summary } = checkCompat({ root, engines })
  assert.deepEqual(errors, [])
  assert.equal(summary[0].open, 2)
})

test('a broken reference fails', () => {
  const { root, engines } = fixture([
    row('ported', 'carve-js:test/a.test.ts::loosens the list'),
    row('ported', 'carve-js:test/gone.test.ts::x'),
    row('ported', 'carve-js:test/a.test.ts'),
    row('removed', 'carve:spec/0.2/UPGRADING.md#U-002'),
    row('open', 'later'),
  ])
  const { errors } = checkCompat({ root, engines })
  assert.equal(errors.length, 5)
  assert.match(errors[0], /has no loosens the list/)
  assert.match(errors[1], /does not exist/)
  assert.match(errors[2], /names no test/)
  assert.match(errors[3], /has no U-002/)
  assert.match(errors[4], /ticket URL/)
})

test('engine references are skipped without engine checkouts', () => {
  const { root } = fixture([row('ported', 'carve-js:test/gone.test.ts::x')])
  assert.deepEqual(checkCompat({ root, engines: null }).errors, [])
})

test('more open rows than the baseline fail, and a release fails on any open row', () => {
  const { root, engines } = fixture([row('open', 'unclear'), row('open', 'unpinned')], 1)
  assert.match(checkCompat({ root, engines }).errors[0], /2 open rows, baseline allows 1/)
  const clean = fixture([row('open', 'unclear')])
  assert.deepEqual(checkCompat({ root: clean.root, engines: clean.engines }).errors, [])
  assert.match(checkCompat({ root: clean.root, engines: clean.engines, release: true }).errors[0], /block a release/)
})

test('the baseline may not rise above the one at --base', () => {
  const { root, engines, write } = fixture([row('open', 'unclear')])
  const git = (...a) => execFileSync('git', ['-C', root, ...a], { stdio: 'ignore' })
  git('init', '-q')
  git('add', '.')
  git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'base')
  write({ repo: 'carve-js', tag: '0.1.17', baseline: { open: 3 }, rows: [row('open', 'unclear')] })
  assert.match(checkCompat({ root, engines, base: 'HEAD' }).errors[0], /rose from 1 to 3/)
})

test('against --base, no row disappears and the open count does not rise', () => {
  const a = { ...row('removed', 'carve:spec/0.2/UPGRADING.md#U-001'), test: 'a' }
  const b = { ...row('open', 'unclear'), test: 'b' }
  const { root, engines, write } = fixture([a, b], 3)
  const git = (...x) => execFileSync('git', ['-C', root, ...x], { stdio: 'ignore' })
  git('init', '-q')
  git('add', '.')
  git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'base')
  write({ repo: 'carve-js', tag: '0.1.17', baseline: { open: 0 }, rows: [a] })
  assert.match(checkCompat({ root, engines, base: 'HEAD' }).errors[0], /row removed since base: test\/x.test.ts b/)
  write({ repo: 'carve-js', tag: '0.1.17', baseline: { open: 3 }, rows: [{ ...a, status: 'open', ref: 'unclear' }, b] })
  assert.match(checkCompat({ root, engines, base: 'HEAD' }).errors[0], /2 open rows, 1 at base/)
  write({ repo: 'carve-js', tag: '0.1.17', baseline: { open: 0 }, rows: [a, { ...b, status: 'removed', ref: a.ref }] })
  assert.deepEqual(checkCompat({ root, engines, base: 'HEAD' }).errors, [])
})

test('the committed data has no broken repo-local reference and keeps its baselines', () => {
  const { errors, summary } = checkCompat({ engines: null })
  assert.deepEqual(errors, [])
  assert.ok(summary.some((s) => s.file === 'carve-js.json'))
})
