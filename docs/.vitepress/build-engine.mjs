#!/usr/bin/env node
// Regenerate the browser entrypoints from the release pinned in package.json.
import { readFileSync, writeFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
const version = pkg.devDependencies['@markup-carve/carve']
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Pin a published Carve version first')

writeFileSync('docs/.vitepress/engine.js',
  "// Use the released engine pinned by package.json in Node and in the playground.\nexport { parse, render, lint, format, fix, fixEdits, encodeTree, VERSION } from '@markup-carve/carve'\n")
writeFileSync('docs/.vitepress/engine-tools.js',
  "// Load the less common tools only when the playground needs them.\nexport { upgrade } from '@markup-carve/carve/upgrade'\nexport { importDocument } from '@markup-carve/carve/import'\nexport { toMarkdown, toPlainText, toAnsi } from '@markup-carve/carve/export'\n")
console.log(`Playground browser entries use @markup-carve/carve ${version}`)
