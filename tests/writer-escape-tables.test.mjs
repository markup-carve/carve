import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const table = JSON.parse(readFileSync(new URL('../spec/0.2/conformance/writer-escape-tables.json', import.meta.url), 'utf8'))
const staged = JSON.parse(readFileSync(new URL('../spec/0.2/conformance/writer-escape-stage-b.json', import.meta.url), 'utf8'))
const shared = JSON.parse(readFileSync(new URL('../spec/0.2/conformance/clause-cases.json', import.meta.url), 'utf8'))
const predicate = (kind, row) => table.opener_kinds.find(entry => entry.name === kind)?.predicates.find(entry => entry.parser_row === row)

test('C2-W-090 places glued-sigil escapes at the bracket or backtick', () => {
  assert.deepEqual([predicate('bracket_opener', 'image').opener, predicate('bracket_opener', 'image').escape_target, predicate('bracket_opener', 'image').escape_offset], ['![', '[', 1])
  assert.deepEqual(predicate('bracket_opener', 'image').when_glued_target_is_tree_node, { escape_target: '!', escape_offset: 0 })
  assert.deepEqual([predicate('bracket_opener', 'inline_footnote').escape_target, predicate('bracket_opener', 'inline_footnote').escape_offset], ['[', 1])
  assert.deepEqual(predicate('bracket_opener', 'inline_footnote').when_glued_target_is_tree_node, { escape_target: '^', escape_offset: 0 })
  assert.deepEqual([predicate('inline_atom_prefix', 'math_inline').escape_target, predicate('inline_atom_prefix', 'math_inline').escape_offset], ['`', 1])
  assert.deepEqual(predicate('inline_atom_prefix', 'math_inline').when_glued_target_is_tree_node, { escape_target: '$', escape_offset: 0 })
  assert.deepEqual([predicate('inline_atom_prefix', 'math_display').escape_target, predicate('inline_atom_prefix', 'math_display').escape_offset], ['`', 2])
  assert.deepEqual(predicate('inline_atom_prefix', 'math_display').when_glued_target_is_tree_node, { escape_target: '$', escape_offset: 1 })
  assert.deepEqual(predicate('inline_atom_prefix', 'literal_text_span').when_glued_target_is_tree_node, { escape_target: '!', escape_offset: 0 })
  assert.equal(predicate('inline_atom_prefix', 'math_inline').opener, '$`')
})

test('C2-W-088 treats an ordered opener by its delimiter and a comparison sign by its first character', () => {
  assert.equal(predicate('line_first', 'ordered'), undefined)
  assert.equal(predicate('ordered_delimiter', 'dot').escape_target, '.')
  assert.equal(predicate('smart_punctuation_run', 'greater_than_or_equal').escape_target, '>')
  assert.equal(predicate('smart_punctuation_run', 'rightwards_arrow').escape_offset, 1)
  assert.equal(predicate('smart_punctuation_run', 'rightwards_arrow').opener, '-->')
  assert.equal(predicate('hyphen_run', 'hyphen_run').opener, '--')
  assert.deepEqual(table.opener_kinds.find(entry => entry.name === 'smart_dash').predicates.map(entry => entry.opener), ['---', '--'])
  assert.deepEqual(table.opener_kinds.find(entry => entry.name === 'bare_delimiter').predicates.map(entry => entry.opener), ['/', '*'])
  const bullets = table.opener_kinds.find(entry => entry.name === 'line_first').predicates.filter(entry => entry.parser_row === 'bullet')
  assert.deepEqual(bullets.map(entry => entry.escape_target), ['*', '-'])
  const braces = table.opener_kinds.find(entry => entry.name === 'braced_opener').predicates
  assert.ok(braces.some(entry => entry.opener === '{^' && entry.escape_target === '{'))
  assert.ok(braces.some(entry => entry.opener === '{_' && entry.escape_target === '{'))
  assert.equal(predicate('brace_dispatch', 'braced_opener'), undefined)
  assert.ok(table.opener_kinds.every(kind => kind.predicates.every(entry => typeof entry.escape_target === 'string')))
})

test('C2-W-125 exports one ordered repair table with concrete triggers and targets', () => {
  assert.equal(table.repair_source, 'spec/0.2/data/writer-repairs.json')
  assert.equal(table.procedure.bare, 'parse_tree_text_bare_in_document_context')
  assert.equal(table.procedure.verify, 'parse_complete_candidate_once')
  assert.deepEqual(table.repairs.map(row => row.rank), [1, 2, 3, 4, 5, 6, 7, 8, 9])
  assert.ok(table.repairs.every(row => row.when && row.escape_at && row.clause === 'C2-W-125' && !Object.hasOwn(row, 'test')))
  assert.equal(table.procedure.on_failure, 'rebuild_from_bare_with_reported_openers_then_verify_once_then_authored_fallback_or_refuse')
  assert.equal(table.repair_fallback.choice, 'reported_openers_from_bare_and_failed_verify_parses')
})

test('Stage B reference rows match the active shared expectations', () => {
  assert.equal(table.procedure.report, 'all_extra_constructs_in_bare_parse_including_nested_not_on_tree')
  assert.equal(staged.status, 'adopted')
  for (const entry of staged.cases) {
    const current = shared.cases.find(item => item.id === entry.id)
    assert.ok(current, entry.id)
    assert.deepEqual(entry.before, current.expected, entry.id)
    assert.deepEqual(entry.expected, current.expected, entry.id)
  }
  assert.equal(shared.cases.find(entry => entry.id === 'CC-2627').expected.carve,
    '\\{{ src/server.js@region:start \\@code:js }}\n')
  assert.equal(staged.cases.find(entry => entry.id === 'CC-2165').expected.carve,
    shared.cases.find(entry => entry.id === 'CC-2165').expected.carve)
})
