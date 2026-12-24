import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { readerChecks } from '../scripts/lib/spec2-reader.mjs'

const readerProblems = readerChecks(join(dirname(fileURLToPath(import.meta.url)), '..', 'spec', '0.2'))

test('C2-X-046: the gate reads the place and the body of a tab only when carve.tabs is registered', () => {
  const fallback = [{ type: 'paragraph', children: [{ type: 'text', value: 'x' }] }]
  const node = (name, slots) => ({ type: 'block_extension', name, version: '1', children: [], fallback, slots })
  const extensions = [
    { name: 'carve.tab', version: '1', required: false, slots: ['title', 'body'] },
    { name: 'carve.tabs', version: '1', required: false, slots: ['tabs'] },
  ]
  const problems = (child, registered) => readerProblems({ type: 'document', astVersion: '3.0', extensions, children: [child] }, { registered })
    .map(({ path, clause }) => `${path} ${clause}`)
  const tab = node('carve.tab', { body: fallback })
  const tabs = node('carve.tabs', { tabs: [node('carve.box', { body: fallback })] })
  assert.deepEqual(problems(tab), [])
  assert.deepEqual(problems(tab, ['carve.tabs']), ['/children/0 C2-X-046'])
  assert.ok(!problems(tabs).some(problem => problem.endsWith('C2-X-046')))
  assert.ok(problems(tabs, ['carve.tabs']).includes('/children/0/slots/tabs/0 C2-X-046'))
})
