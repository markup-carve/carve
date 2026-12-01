#!/usr/bin/env node
// Print the per-engine, per-area 0.2 conformance table from the latest published numbers.
//   --file=<conformance.json>  read a local file instead of the conformance-data branch
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { table } from './conformance-publish.mjs'

const url = 'https://raw.githubusercontent.com/markup-carve/carve/conformance-data/conformance.json'
const committed = resolve(dirname(fileURLToPath(import.meta.url)), '../docs/public/conformance.json')
const file = process.argv.find(a => a.startsWith('--file='))?.slice(7)

async function load() {
  if (file) return { summary: JSON.parse(readFileSync(file, 'utf8')), from: file }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return { summary: await response.json(), from: url }
  } catch (error) {
    // Offline or before the first scheduled run: the copy committed with the docs.
    return { summary: JSON.parse(readFileSync(committed, 'utf8')), from: `${committed} (${url} failed: ${error.message})` }
  }
}

const { summary, from } = await load()
console.log(`Source: ${from}\n`)
console.log(table(summary))
