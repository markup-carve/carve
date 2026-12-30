import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkCompat, DATA_DIR, releaseMode, releaseOptions, serializeData } from '../scripts/compat-01.mjs'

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

test('--release ratchets through 0.2.x and is hard from 0.3.0', () => {
  for (const v of ['0.1.14', '0.2.0-rc.1', '0.2.0', 'v0.2.0', '0.2.1', 'v0.2.1', '0.2.2-rc.1', '0.2.2', 'v0.2.2',
    '0.2.3-rc.1', '0.2.3', 'v0.2.3', '0.2.4-rc.1', '0.2.4', 'v0.2.4', '0.2.10']) assert.equal(releaseMode(v), 'ratchet', v)
  for (const v of ['0.3.0-rc.1', '0.3.0', 'v0.3.0', '1.0.0']) assert.equal(releaseMode(v), 'hard', v)
  assert.throws(() => releaseMode('next'), /not a version/)
})

test('a ratchet release passes open rows under the baseline and checks rows since the last tag', () => {
  const a = { ...row('open', 'unclear'), test: 'a' }
  const b = { ...row('open', 'unclear'), test: 'b' }
  const { root, engines, write } = fixture([a, b])
  writeFileSync(join(root, 'package.json'), '{"version":"0.2.0"}\n')
  const git = (...x) => execFileSync('git', ['-C', root, ...x], { stdio: 'ignore' })
  git('init', '-q')
  git('add', '.')
  git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'base')
  git('tag', '0.1.99')
  const ratchet = releaseOptions({ root })
  assert.deepEqual(ratchet, { version: '0.2.0', mode: 'ratchet', release: false, base: '0.1.99' })
  assert.deepEqual(checkCompat({ root, engines, ...ratchet }).errors, [])
  write({ repo: 'carve-js', tag: '0.1.17', baseline: { open: 1 }, rows: [a, b] })
  assert.match(checkCompat({ root, engines, ...ratchet }).errors[0], /2 open rows, baseline allows 1/)
  write({ repo: 'carve-js', tag: '0.1.17', baseline: { open: 2 }, rows: [a] })
  assert.match(checkCompat({ root, engines, ...ratchet }).errors[0], /row removed since base: test\/x.test.ts b/)
})

test('a hard release fails on any open row', () => {
  const { root, engines } = fixture([row('open', 'unclear')])
  const hard = releaseOptions({ root, version: '0.3.0' })
  assert.deepEqual(hard, { version: '0.3.0', mode: 'hard', release: true, base: null })
  assert.match(checkCompat({ root, engines, ...hard }).errors[0], /1 open rows block a release/)
})

test('a ratchet release falls back to the commit that added the ledger when the tag predates it', () => {
  const { root, engines, write } = fixture([{ ...row('open', 'unclear'), test: 'a' }, { ...row('open', 'unclear'), test: 'b' }])
  const git = (...x) => execFileSync('git', ['-C', root, ...x], { encoding: 'utf8' }).trim()
  const commit = (m) => git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', m)
  git('init', '-q')
  writeFileSync(join(root, 'package.json'), '{"version":"0.2.0"}\n')
  git('add', 'package.json')
  commit('old')
  git('tag', '0.1.99')
  git('add', '.')
  commit('ledger')
  const ledger = git('rev-parse', 'HEAD')
  const opts = releaseOptions({ root })
  assert.equal(opts.base, ledger)
  write({ repo: 'carve-js', tag: '0.1.17', baseline: { open: 2 }, rows: [{ ...row('open', 'unclear'), test: 'a' }] })
  assert.match(checkCompat({ root, engines, ...opts }).errors[0], /row removed since base/)
})

test('audited input corrections preserve the ratchet without allowing unrelated deletions', () => {
  const oldInput = '5287e335dd66af94'
  const newInput = 'ab930b0957682034'
  const original = { file: '(Private-use sentinel assertion groups)', test: 'Sentinel 15. U+E003 in attribute value', input: oldInput, status: 'open', ref: 'unpinned' }
  const { root, engines, write } = fixture([original])
  const git = (...x) => execFileSync('git', ['-C', root, ...x], { stdio: 'ignore' })
  git('init', '-q')
  git('add', '.')
  git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'base')
  const corrected = { ...original, input: newInput, status: 'ported', ref: 'carve-js:test/a.test.ts::keeps the item tight' }
  write({ repo: 'carve-js', tag: '0.1.17', baseline: { open: 0 }, rows: [corrected] })
  assert.match(checkCompat({ root, engines, base: 'HEAD' }).errors[0], /row removed since base/)
})

test('audited sentinel correction matches the old row exactly once', () => {
  const file = '(Private-use sentinel assertion groups)'
  const name = 'Sentinel 15. U+E003 in attribute value'
  const old = { file, test: name, input: '5287e335dd66af94', status: 'open', ref: 'unpinned' }
  const { root } = fixture([])
  const path = join(root, DATA_DIR, 'carve-rs.json')
  writeFileSync(path, serializeData({ repo: 'carve-rs', tag: '0.1.14', baseline: { open: 1 }, rows: [old] }))
  const git = (...x) => execFileSync('git', ['-C', root, ...x], { stdio: 'ignore' })
  git('init', '-q')
  git('add', '.')
  git('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'base')
  const corrected = { ...old, input: 'ab930b0957682034', status: 'ported', ref: 'carve-rs:tests/compat01_sentinel_batch4_1.rs::compat01_sentinel_15' }
  writeFileSync(path, serializeData({ repo: 'carve-rs', tag: '0.1.14', baseline: { open: 0 }, rows: [corrected] }))
  assert.deepEqual(checkCompat({ root, engines: null, base: 'HEAD' }).errors, [])
  writeFileSync(path, serializeData({ repo: 'carve-rs', tag: '0.1.14', baseline: { open: 0 }, rows: [{ ...corrected, input: 'other' }] }))
  assert.match(checkCompat({ root, engines: null, base: 'HEAD' }).errors[0], /row removed since base/)
})
