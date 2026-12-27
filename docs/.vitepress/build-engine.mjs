#!/usr/bin/env node
// Regenerate browser entries from the release pinned in package.json.
import { readFileSync, writeFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const version = pkg.devDependencies['@markup-carve/carve']
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Pin a published Carve version first')

writeFileSync('docs/.vitepress/engine.js',
  "// Use the released engine pinned by package.json in Node and in the playground.\nexport { parse, render, lint, format, fix, fixEdits, fixableRules, encodeTree, VERSION } from '@markup-carve/carve'\n")
console.log(`Playground browser entry uses @markup-carve/carve ${version}`)
