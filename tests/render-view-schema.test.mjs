import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Ajv2020 } from 'ajv/dist/2020.js'

const sourceSchema = JSON.parse(readFileSync('spec/0.2/data/ast-schema.json', 'utf8'))
const viewSchema = JSON.parse(readFileSync('spec/0.2/data/render-view-schema.json', 'utf8'))
const ajv = new Ajv2020({ strict: true })
const source = ajv.compile(sourceSchema)
const view = ajv.compile(viewSchema)
const origin = { kind: 'snippet', name: 'outer', use: null, parent: { kind: 'snippet', name: 'inner', use: null } }
const tree = { type: 'document', astVersion: '3.0', children: [{ type: 'paragraph', children: [{ type: 'text', value: 'X', origin }] }] }

test('render view origin is separate from the interchange tree', () => {
  assert.equal(view(tree), true)
  assert.equal(source(tree), false)
  assert.equal(view({ astVersion: '3.0', document: tree }), false)
})

test('render view origin names follow the snippet grammar', () => {
  for (const name of ['', 'two words', 'a.b']) {
    const invalid = structuredClone(tree)
    invalid.children[0].children[0].origin.name = name
    assert.equal(view(invalid), false, name)
  }
})
