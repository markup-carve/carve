import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim()
const pin = git('.', 'rev-parse', '--verify', 'HEAD')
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
    const root = mkdtempSync(join(tmpdir(), 'fleet-pin-'))
    const env = { ...process.env, SPEC_DEFAULT_BRANCH: 'HEAD', FLEET_PIN_EXEMPT_FILE: join(root, 'exempt') }
    for (const [id, legacy] of formats.slice(0, 3)) {
      env[`CARVE_${id}_DIR`] = engine(root, id, id === name ? path : legacy, id === name ? record : undefined)
    }
    const check = ref => spawnSync(process.execPath, ['scripts/fleet-spec-pin-check.mjs', '--ref', ref],
      { env, encoding: 'utf8' })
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
