import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { readerChecks } from '../scripts/lib/spec2-reader.mjs'

const readerProblems = readerChecks(join(dirname(fileURLToPath(import.meta.url)), '..', 'spec', '0.2'))

test('C2-X-038: the gate reads the required slots of a registered standard extension only', () => {
  const text = [{ type: 'text', value: 'x' }]
  const tree = (node, extensions = []) => ({ type: 'document', astVersion: '3.0', extensions, children: [{ type: 'paragraph', children: [node] }] })
  const swatch = tree({ type: 'inline_extension', name: 'carve.colorSwatch', version: '1', children: [], fallback: text },
    [{ name: 'carve.colorSwatch', version: '1', required: false, slots: ['value'] }])
  assert.deepEqual(readerProblems(swatch), [])
  assert.deepEqual(readerProblems(swatch, { registered: ['carve.colorSwatch'] }).map(({ path, clause }) => `${path} ${clause}`), ['/children/0/children/0 C2-X-038'])
  // An unqualified name has no row and no version.
  assert.deepEqual(readerProblems(tree({ type: 'inline_extension', name: 'kbd', children: text }), { registered: ['kbd'] }), [])
})
