#!/usr/bin/env node
// The render view has the tree's shape plus transient snippet origins. Keep its
// schema generated from the interchange schema, which continues to reject origin.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isMain } from './lib/is-main.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'spec/0.2/data/ast-schema.json')
const target = join(root, 'spec/0.2/data/render-view-schema.json')

export function renderViewSchema(schema) {
  const view = structuredClone(schema)
  const pos = Object.values(view.$defs).find(node => node.properties?.pos).properties.pos
  const snippetName = view.$defs.snippet_definition.properties.name
  const origin = {
    type: 'object', description: 'Render-view-only snippet copy origin (C2-A-223).',
    properties: {
      kind: { const: 'snippet' }, name: snippetName,
      use: { oneOf: [pos, { type: 'null' }] },
      parent: { $ref: '#/$defs/renderOrigin' },
    },
    required: ['kind', 'name', 'use'], additionalProperties: false,
  }
  view.$id = 'https://markup-carve.github.io/carve/spec/0.2/data/render-view-schema.json'
  view.title = 'Carve 0.2 transient render view'
  view.description = 'C2-A-223 and C2-T-054. A resolved view, not an interchange tree or Carve writer input. The origin placement condition is checked by C2-A-223.'
  delete view.oneOf
  view.$ref = '#/$defs/document'
  view.$defs.renderOrigin = origin
  for (const [type, node] of Object.entries(view.$defs)) {
    if (node.properties?.type?.const === type) node.properties.origin = { $ref: '#/$defs/renderOrigin' }
  }
  return view
}

if (isMain(import.meta.url)) {
  const generated = `${JSON.stringify(renderViewSchema(JSON.parse(readFileSync(source, 'utf8'))), null, 2)}\n`
  if (process.argv[2] === '--write') writeFileSync(target, generated)
  else if (readFileSync(target, 'utf8') !== generated) {
    console.error('render-view-schema.json is stale; run node scripts/spec2-render-view-schema.mjs --write')
    process.exitCode = 1
  } else console.log('render-view-schema.json: current')
}
