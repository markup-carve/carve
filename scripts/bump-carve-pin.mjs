#!/usr/bin/env node
/* Move the docs and Playground to a published @markup-carve/carve release.
 * Usage: node scripts/bump-carve-pin.mjs [version]
 * With no argument, npm's latest published version is used.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const pkgPath = new URL('../package.json', import.meta.url)
const dependency = '@markup-carve/carve'
const requested = process.argv[2] ?? execFileSync('npm', ['view', dependency, 'version'], { encoding: 'utf8' }).trim()
if (!/^\d+\.\d+\.\d+$/.test(requested)) throw new Error(`expected a published version, got ${requested}`)
const published = JSON.parse(execFileSync('npm', ['view', `${dependency}@${requested}`, 'version', '--json'], { encoding: 'utf8' }))
if (!(Array.isArray(published) ? published.includes(requested) : published === requested)) throw new Error(`${dependency}@${requested} is not published`)
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
const before = pkg.devDependencies?.[dependency]
if (before === undefined) throw new Error(`${dependency} is not a devDependency`)
if (before === requested) {
  console.log(`${dependency} already pinned to ${requested}`)
  process.exit(0)
}
pkg.devDependencies[dependency] = requested
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)
console.log(`${dependency}: ${before} -> ${requested}`)
console.log('Now run npm install, node docs/.vitepress/build-engine.mjs, npm test, and npm run docs:build')
