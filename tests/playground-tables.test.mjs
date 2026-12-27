import assert from 'node:assert/strict'
import { test } from 'node:test'
import { history, redo, undo } from '@codemirror/commands'
import { EditorState } from '@codemirror/state'
import { formatTable, isUnfinishedRow, nextCell, unfinishedRow } from '../docs/.vitepress/theme/editor/carve-tables.ts'

/** An editor on `text`, whose `¦` is the cursor. */
function editor(text) {
  const at = text.indexOf('¦')
  const view = {
    state: EditorState.create({ doc: text.replace('¦', ''), selection: { anchor: at }, extensions: [unfinishedRow, history()] }),
    dispatch(spec) { view.state = (spec.state ? spec : view.state.update(spec)).state },
    text() {
      const doc = view.state.doc.toString()
      const { head } = view.state.selection.main
      return `${doc.slice(0, head)}¦${doc.slice(head)}`
    },
    unfinished() { return isUnfinishedRow(view.state, view.state.doc.lineAt(view.state.selection.main.head).number) },
  }
  return view
}

test('Tab past the last cell adds a row, and past an unfinished one ends the table', () => {
  const view = editor('| a | b¦ |')
  nextCell(view)
  assert.equal(view.text(), '| a | b |\n| ¦  |   |')
  assert.ok(view.unfinished())
  nextCell(view)
  assert.equal(view.text(), '| a | b |\n|   | ¦  |')
  assert.ok(view.unfinished())
  nextCell(view)
  assert.equal(view.text(), '| a | b |\n\n¦')
})

test('a row with content is no longer unfinished, also after the content is gone', () => {
  const view = editor('| a | b¦ |')
  nextCell(view)
  const { head } = view.state.selection.main
  view.dispatch({ changes: { from: head, insert: 'x' } })
  assert.ok(!view.unfinished())
  view.dispatch({ changes: { from: head, to: head + 1 } })
  assert.ok(!view.unfinished())
})

test('undo brings the unfinished row back as unfinished', () => {
  const view = editor('| a | b¦ |')
  for (let tabs = 0; tabs < 3; tabs++) nextCell(view)
  assert.equal(view.text(), '| a | b |\n\n¦')
  undo(view)
  assert.equal(view.state.doc.toString(), '| a | b |\n|   |   |')
  assert.ok(isUnfinishedRow(view.state, 2))
})

test('undo and redo of a cell move or a format keep the row unfinished', () => {
  const view = editor('| a | b¦ |')
  nextCell(view)
  nextCell(view)
  undo(view)
  assert.ok(isUnfinishedRow(view.state, 2))
  redo(view)
  assert.ok(isUnfinishedRow(view.state, 2))
  view.dispatch({ changes: { from: 2, insert: 'long' } })
  formatTable(view)
  undo(view)
  assert.ok(isUnfinishedRow(view.state, 2))
})

test('a blank row pasted over the unfinished one belongs to the author', () => {
  const view = editor('| a | b¦ |')
  nextCell(view)
  const { from, to } = view.state.doc.line(2)
  view.dispatch({ changes: { from, to, insert: '| | |' }, selection: { anchor: from + 4 } })
  assert.ok(!view.unfinished())
  nextCell(view)
  assert.equal(view.state.doc.toString(), '| a | b |\n|   |   |\n|   |   |')
  while (undo(view));
  assert.equal(view.state.doc.toString(), '| a | b |')
  while (redo(view));
  assert.ok(!isUnfinishedRow(view.state, 2))
  assert.ok(isUnfinishedRow(view.state, 3))
})

test('one undo of Tab and typing leaves a blank row of the author unmarked', () => {
  const view = editor('| hello\n|  |  ¦|')
  nextCell(view)
  view.dispatch({ changes: { from: view.state.selection.main.head, insert: ' ' }, userEvent: 'input.type' })
  undo(view)
  assert.equal(view.state.doc.toString(), '| hello\n|  |  |')
  assert.ok(!isUnfinishedRow(view.state, 2))
})

test('an unfinished row stays one without its indentation', () => {
  const view = editor('  | a | b¦ |')
  nextCell(view)
  assert.ok(view.unfinished())
  const { from } = view.state.doc.line(2)
  view.dispatch({ changes: { from, to: from + 2 } })
  assert.ok(view.unfinished())
})

test('a blank row of the author is a table row', () => {
  const view = editor('| A | B |\n|   |   ¦|\n| X | Y |')
  assert.ok(!view.unfinished())
  nextCell(view)
  assert.equal(view.text(), '| A | B |\n|   |   |\n| X¦ | Y |')
  const last = editor('| A | B |\n|   |   ¦|')
  nextCell(last)
  assert.equal(last.text(), '| A | B |\n|   |   |\n| ¦  |   |')
})

test('formatting keeps the unfinished row marked', () => {
  const view = editor('| a | b¦ |')
  nextCell(view)
  view.dispatch({ changes: { from: 2, insert: 'long' } })
  formatTable(view)
  assert.ok(view.state.doc.toString().startsWith('| longa | b |\n|       |   |'))
  assert.ok(view.unfinished())
})

test('a row of hyphens is an ordinary row', () => {
  for (const row of ['|--|--|', '|--|']) {
    const view = editor(`${row}¦`)
    nextCell(view)
    assert.equal(view.state.doc.lines, 2)
    assert.ok(view.unfinished())
  }
})

test('one Tab leaves the cell also where it aligns the table', () => {
  const view = editor('| Long heading | B |\n| a | b¦ |')
  nextCell(view)
  assert.equal(view.text(), '| Long heading | B |\n| a            | b |\n| ¦             |   |')
  const first = editor('| Long heading | B |\n| a¦ | b |')
  nextCell(first)
  assert.equal(first.text(), '| Long heading | B |\n| a            | b¦ |')
})
