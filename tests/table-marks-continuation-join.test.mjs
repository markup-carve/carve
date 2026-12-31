import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from '@markup-carve/carve'

const read = (path) => JSON.parse(readFileSync(new URL(`../spec/0.2/data/${path}`, import.meta.url), 'utf8'))
const row = read('table-marks.json').continuation_fragment

/** The inline nodes of the first cell, adjacent texts merged. */
const cell = (source) => {
  const paragraph = parse(source).children[0].children[0].children[0].children[0].children[0]
  return paragraph.children.reduce((nodes, { type, value }) => {
    const last = nodes.at(-1)
    if (type === 'text' && last?.type === 'text') last.value += value
    else nodes.push(value === undefined ? { type } : { type, value })
    return nodes
  }, [])
}

test('a fragment joins the text above it with `joined_with`', () => {
  assert.deepEqual(cell('| a | x |\n+ b | |\n'), [{ type: 'text', value: `a${row.joined_with}b` }])
})

test('behind a hard break it joins with `joined_with_after_hard_break` (C2-B-184, C2-A-094)', () => {
  assert.equal(typeof row.joined_with_after_hard_break, 'string')
  assert.deepEqual(cell('| a\\ | x |\n+ b | |\n'), [
    { type: 'text', value: 'a' },
    { type: 'hard_break' },
    { type: 'text', value: `${row.joined_with_after_hard_break}b` },
  ])
})

test('the schema refuses a row without the exception', () => {
  const schema = read('schemas/table-marks.schema.json').properties.continuation_fragment
  assert.ok(schema.required.includes('joined_with_after_hard_break'))
  assert.equal(schema.properties.joined_with_after_hard_break.const, '')
})
