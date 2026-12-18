import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim()
const root = mkdtempSync(join(tmpdir(), 'fleet-spec-'))
const script = 'scripts/fleet-spec-pin-check.mjs'
git(root, 'init', '-q', '-b', 'main')
mkdirSync(join(root, 'scripts'))
copyFileSync(script, join(root, script))
git(root, 'add', script)
git(root, '-c', 'user.name=fixture', '-c', 'user.email=fixture@invalid', 'commit', '-qm', 'spec')
const pin = git(root, 'rev-parse', 'HEAD')
git(root, 'update-ref', 'refs/remotes/origin/main', pin)
const formats = [
  ['JS', 'spec'],
  ['PHP', 'tests/spec'],
  ['RS', 'tests/spec'],
  ['PHP', 'spec/PINNED', sha => `carve ${sha} spec/0.2`],
  ['RS', 'spec-data/SOURCE_COMMIT', sha => sha],
]

function engine(root, name, path, record) {
  const dir = join(root, name)
  git(root, 'init', '-q', dir)
  if (record) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), record(pin) + '\n')
    git(dir, 'add', path)
  } else {
    writeFileSync(join(dir, '.gitmodules'),
      `[submodule "source"]\npath = ${path}\nurl = https://github.com/markup-carve/carve.git\n`)
    git(dir, 'add', '.gitmodules')
    git(dir, 'update-index', '--add', '--cacheinfo', `160000,${pin},${path}`)
  }
  git(dir, '-c', 'user.name=fixture', '-c', 'user.email=fixture@invalid', 'commit', '-qm', 'pin')
  return dir
}

for (const [name, path, record] of formats) {
  test(`${name} reads ${path} at a revision and from the index`, () => {
    const fleet = mkdtempSync(join(tmpdir(), 'fleet-pin-'))
    const env = { ...process.env, SPEC_DEFAULT_BRANCH: 'main', FLEET_PIN_EXEMPT_FILE: join(root, 'exempt') }
    for (const [id, legacy] of formats.slice(0, 3)) {
      env[`CARVE_${id}_DIR`] = engine(fleet, id, id === name ? path : legacy, id === name ? record : undefined)
    }
    const check = ref => spawnSync(process.execPath, [script, '--ref', ref],
      { cwd: root, env, encoding: 'utf8' })
    for (const ref of ['HEAD', 'worktree']) {
      const result = check(ref)
      assert.equal(result.status, 0, result.stdout + result.stderr)
      assert.ok(result.stdout.includes(`(${path})`))
    }
    if (!record) return
    const dir = env[`CARVE_${name}_DIR`]
    writeFileSync(join(dir, path), record(pin) + ' trailing junk\n')
    git(dir, 'add', path)
    writeFileSync(join(dir, path), record(pin) + '\n')
    const invalid = check('worktree')
    assert.equal(invalid.status, 1)
    assert.match(invalid.stdout, /invalid spec pin/)
    assert.equal(check('HEAD').status, 0)
  })
}

test('one checkout cannot stand in for all three engines', () => {
  const dir = engine(mkdtempSync(join(tmpdir(), 'duplicate-')), 'JS', 'spec')
  const result = spawnSync(process.execPath, [script, '--ref', 'HEAD'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, CARVE_JS_DIR: dir, CARVE_PHP_DIR: dir, CARVE_RS_DIR: dir },
  })
  assert.equal(result.status, 1)
  assert.match(result.stdout, /duplicate engine checkout/)
})
