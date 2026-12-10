import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { installProblems } from '../scripts/run-tests.mjs'

const GIT = 'git+ssh://git@github.com/markup-carve/carve-js.git#'

function checkout({ hidden, installed }) {
  const root = mkdtempSync(join(tmpdir(), 'carve-run-tests-'))
  const write = (path, value) => writeFileSync(join(root, path), JSON.stringify(value))
  write('package.json', { devDependencies: { '@markup-carve/carve': 'github:markup-carve/carve-js#new', ajv: '^8.0.0' } })
  write('package-lock.json', { packages: {
    'node_modules/@markup-carve/carve': { version: '0.2.0', resolved: `${GIT}new` },
    'node_modules/ajv': { version: '8.20.0', resolved: 'https://registry.npmjs.org/ajv/-/ajv-8.20.0.tgz' },
  } })
  for (const [name, version] of Object.entries(installed)) {
    mkdirSync(join(root, 'node_modules', name), { recursive: true })
    write(`node_modules/${name}/package.json`, { name, version })
  }
  if (hidden) write('node_modules/.package-lock.json', { packages: hidden })
  return root
}

test('npm test names a dependency that is not installed (carve#8012)', () => {
  assert.deepEqual(installProblems(checkout({ installed: {} })), [
    '@markup-carve/carve: not installed',
    'ajv: not installed',
  ])
})

test('npm test names a git dependency installed at another commit', () => {
  const root = checkout({
    installed: { '@markup-carve/carve': '0.2.0', ajv: '8.20.0' },
    hidden: {
      'node_modules/@markup-carve/carve': { version: '0.2.0', resolved: `${GIT}old` },
      'node_modules/ajv': { version: '8.20.0', resolved: 'https://registry.npmjs.org/ajv/-/ajv-8.20.0.tgz' },
    },
  })
  assert.deepEqual(installProblems(root), ['@markup-carve/carve: installed old, package-lock.json pins new'])
})

test('a matching install passes, whatever URL scheme the git dependency came through', () => {
  const root = checkout({
    installed: { '@markup-carve/carve': '0.2.0', ajv: '8.20.0' },
    hidden: {
      'node_modules/@markup-carve/carve': { version: '0.2.0', resolved: 'git+https://github.com/markup-carve/carve-js.git#new' },
      'node_modules/ajv': { version: '8.20.0' },
    },
  })
  assert.deepEqual(installProblems(root), [])
})

test('without the hidden lockfile a git pin cannot be checked and versions are compared', () => {
  const root = checkout({ installed: { '@markup-carve/carve': '0.2.0', ajv: '8.19.0' } })
  assert.deepEqual(installProblems(root), [
    '@markup-carve/carve: installed commit unknown (no node_modules/.package-lock.json), package-lock.json pins new',
    'ajv: installed 8.19.0, package-lock.json pins 8.20.0',
  ])
})
