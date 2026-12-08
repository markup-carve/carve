import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const slots = JSON.parse(readFileSync(new URL('../spec/0.2/data/node-slots.json', import.meta.url), 'utf8'))
const schema = JSON.parse(readFileSync(new URL('../spec/0.2/data/ast-schema.json', import.meta.url), 'utf8'))

test('every slot of every node type has a kind', () => {
  assert.deepEqual(Object.keys(slots.kinds), Object.keys(slots.nodes))
  for (const [type, paths] of Object.entries(slots.nodes)) assert.deepEqual(Object.keys(slots.kinds[type]), paths, type)
})

test('kinds name inline and block slots outside children', () => {
  assert.equal(slots.kinds.caption.short.kind, 'inlines')
  assert.equal(slots.kinds.caption.children.kind, 'blocks')
  assert.equal(slots.kinds.table_cell.children.kind, 'blocks')
  assert.equal(slots.kinds.definition_term.children.kind, 'inlines')
  assert.equal(slots.kinds.code_block.title.kind, 'inlines')
  assert.equal(slots.kinds['citation']['locator.children'].kind, 'inlines')
  assert.equal(slots.kinds.image.longDescription.kind, 'blocks')
  assert.deepEqual(slots.kinds.table.caption, { kind: 'node', types: ['caption'] })
  assert.deepEqual(slots.kinds.list.children, { kind: 'nodes', types: ['list_item'] })
  assert.equal(slots.kinds.block_extension['slots.*'].kind, 'extension')
  assert.equal(slots.kinds.paragraph['metadata.title'].kind, 'metadata')
})

test('node and nodes kinds name only schema node types', () => {
  for (const paths of Object.values(slots.kinds)) {
    for (const entry of Object.values(paths)) {
      for (const type of entry.types ?? []) assert.ok(type in schema.$defs, type)
    }
  }
})
