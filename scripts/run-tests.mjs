// Runs every tests/*.test.mjs as an explicit, sorted file list: Node's own
// directory and glob arguments differ across the versions CI runs.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isMain } from './lib/is-main.mjs'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..')

export function testFiles(root = repo) {
  return readdirSync(join(root, 'tests'))
    .filter((name) => name.endsWith('.test.mjs'))
    .sort()
    .map((name) => `tests/${name}`)
}

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))

// A git dependency is pinned by the commit after `#`; its URL scheme may differ between installs.
const pin = (entry) => entry?.resolved?.includes('#') ? entry.resolved.slice(entry.resolved.lastIndexOf('#') + 1) : entry?.version

/** The direct dependencies whose install does not match package-lock.json, one line each. */
export function installProblems(root = repo) {
  const lock = readJson(join(root, 'package-lock.json')).packages ?? {}
  const manifest = readJson(join(root, 'package.json'))
  const hiddenPath = join(root, 'node_modules', '.package-lock.json')
  const installed = existsSync(hiddenPath) ? readJson(hiddenPath).packages ?? {} : null
  const names = [...Object.keys(manifest.dependencies ?? {}), ...Object.keys(manifest.devDependencies ?? {})]
  const problems = []
  for (const name of names) {
    const key = `node_modules/${name}`
    const wanted = lock[key]
    if (!wanted) continue
    const packageJson = join(root, key, 'package.json')
    if (!existsSync(packageJson)) {
      problems.push(`${name}: not installed`)
      continue
    }
    if (!installed && pin(wanted) !== wanted.version) {
      problems.push(`${name}: installed commit unknown (no node_modules/.package-lock.json), package-lock.json pins ${pin(wanted)}`)
      continue
    }
    const have = installed ? pin(installed[key]) : readJson(packageJson).version
    const want = installed ? pin(wanted) : wanted.version
    if (have !== want) problems.push(`${name}: installed ${have ?? 'unknown'}, package-lock.json pins ${want}`)
  }
  return problems
}

if (isMain(import.meta.url)) {
  const problems = installProblems()
  if (problems.length) {
    console.error(`npm test: node_modules does not match package-lock.json:\n${problems.map((p) => `  ${p}`).join('\n')}\nRun \`npm ci\` first.`)
    process.exit(1)
  }
  const result = spawnSync(process.execPath, ['--test', ...process.argv.slice(2), ...testFiles()], {
    cwd: repo,
    stdio: 'inherit',
  })
  process.exit(result.status ?? 1)
}
