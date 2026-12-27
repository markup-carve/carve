// Pipe-table editing for the playground editor: align a table's columns, and
// move between cells with Tab / Shift+Tab. A row keeps each cell's opener as
// written (`|`, `|=`, `|=>`, `|<^`, a glued `{attrs}`, or `+` on a
// continuation row) and only the padding around cell text changes. A table
// whose render would change is left alone.
import { MapMode, StateEffect, StateField, type EditorState, type Text } from '@codemirror/state'
import type { Command, EditorView } from '@codemirror/view'
import { invertedEffects } from '@codemirror/commands'
import { render } from '../../engine.js'

interface Cell {
  opener: string
  text: string
}
interface Row {
  lead: string
  cells: Cell[]
  tail: string
}

// `|` plus a glued header `=`, alignment and cell attribute block. Alignment
// counts only before a space or `{` (`|<x` is content), and a data cell's lone
// `<` before the closing pipe is a column span, as the grammars read it.
const OPENER = /^\|(?:=(?:(?:[<~>][\^~v]|\?[\^~v]|[<~>])(?=[ \t{]))?|(?:(?:[<~>][\^~v]|\?[\^~v]|[~>]|<(?![ \t]*\|))(?=[ \t{]))?)(?:\{[^}\n]*\})?/

// Offsets of the unescaped `|` outside code spans.
function pipes(line: string): number[] {
  const out: number[] = []
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '\\') {
      i++
    } else if (ch === '`') {
      let run = 1
      while (line[i + run] === '`') run++
      const close = line.indexOf('`'.repeat(run), i + run)
      if (close < 0) {
        i += run - 1
      } else {
        i = close + run - 1
      }
    } else if (ch === '|') {
      out.push(i)
    }
  }
  return out
}

function parseRow(line: string): Row | null {
  const lead = /^[ \t]*/.exec(line)![0]
  const body = line.slice(lead.length)
  const continuation = body.startsWith('+')
  if (!continuation && !body.startsWith('|')) return null
  const at = pipes(body)
  const last = at[at.length - 1]
  if (last === undefined) return null
  const tail = body.slice(last + 1)
  if (!/^(?:\{[^}\n]*\})?[ \t]*$/.test(tail)) return null
  const starts = continuation ? [0, ...at.slice(0, -1)] : at.slice(0, -1)
  if (!starts.length || (!continuation && starts[0] !== 0)) return null
  const cells: Cell[] = []
  for (let i = 0; i < starts.length; i++) {
    const segment = body.slice(starts[i], i + 1 < starts.length ? starts[i + 1] : last)
    const opener = continuation && i === 0 ? '+' : OPENER.exec(segment)![0]
    cells.push({ opener, text: segment.slice(opener.length).trim() })
  }
  return { lead, cells, tail: tail.trimEnd() }
}

/** A complete table row (opening and closing pipe). */
export function isTableRow(line: string): boolean {
  return parseRow(line) !== null
}

function isBlankRow(line: string): boolean {
  const row = parseRow(line)
  return !!row && !row.tail && row.cells.every((cell) => cell.opener === '|' && cell.text === '')
}

const markUnfinishedRow = StateEffect.define<number | null>({ map: (at, changes) => at === null ? null : changes.mapPos(at) })
const openingPipe = (line: { from: number; text: string }): number => line.from + line.text.search(/\S|$/)

/**
 * The opening pipe of the blank row that Tab added and that has no content yet. The preview
 * hides it, and Enter or Tab past its last cell drops it and ends the table. A blank
 * row the author wrote is a table row like any other (C2-B-166), so it is never marked.
 */
export const unfinishedRow = StateField.define<number | null>({
  create: () => null,
  update(value, tr) {
    // A row whose pipe was replaced is the author's, unless the edit marks it again.
    let at = value === null ? null : tr.changes.mapPos(value, 1, MapMode.TrackAfter)
    for (const effect of tr.effects) if (effect.is(markUnfinishedRow)) at = effect.value
    if (at === null) return null
    const line = tr.newDoc.lineAt(at)
    return openingPipe(line) === at && isBlankRow(line.text) ? at : null
  },
  // Undo puts the old text back as a replacement, so every edit records the mark it started from.
  provide: (field) => invertedEffects.of((tr) => {
    const before = tr.startState.field(field, false) ?? null
    const after = tr.state.field(field, false) ?? null
    return tr.docChanged && (before !== null || after !== null) ? [markUnfinishedRow.of(before)] : []
  }),
})

export function isUnfinishedRow(state: EditorState, lineNumber: number): boolean {
  return state.field(unfinishedRow, false) === openingPipe(state.doc.line(lineNumber))
}

function tableAt(doc: Text, lineNumber: number): { first: number; rows: Row[] } | null {
  if (!parseRow(doc.line(lineNumber).text)) return null
  let first = lineNumber
  while (first > 1 && parseRow(doc.line(first - 1).text)) first--
  const rows: Row[] = []
  for (let n = first; n <= doc.lines; n++) {
    const row = parseRow(doc.line(n).text)
    if (!row) break
    rows.push(row)
  }
  return { first, rows }
}

function cellString(cell: Cell): string {
  return cell.text ? `${cell.opener} ${cell.text}` : cell.opener
}

function formatRows(rows: Row[]): string[] {
  const widths: number[] = []
  for (const row of rows) {
    row.cells.forEach((cell, c) => { widths[c] = Math.max(widths[c] ?? 0, cellString(cell).length) })
  }
  return rows.map((row) => {
    const parts = row.cells.map((cell, c) => {
      const width = Math.max(widths[c] ?? 0, 2)
      return cellString(cell).padEnd(width) + ' '
    })
    return row.lead + parts.join('') + '|' + row.tail
  })
}

// Padding only moves whitespace, which HTML text collapses; structure and
// content must match.
function renderSame(before: string, after: string): boolean {
  const html = (text: string) => render(text).replace(/\s+/g, ' ')
  try {
    return html(before) === html(after)
  } catch {
    return false
  }
}

/** The formatted table around `lineNumber`, or null when there is none or it would render differently. */
function formattedTable(doc: Text, lineNumber: number): { from: number; to: number; first: number; lines: string[] } | null {
  const table = tableAt(doc, lineNumber)
  if (!table) return null
  const from = doc.line(table.first).from
  const to = doc.line(table.first + table.rows.length - 1).to
  const before = doc.sliceString(from, to)
  const lines = formatRows(table.rows)
  // Compared without the shared indent: an indented table alone would be a paragraph.
  const indent = Math.min(...table.rows.map((row) => row.lead.length))
  const dedent = (text: string) => text.split('\n').map((l) => l.slice(indent)).join('\n')
  if (lines.join('\n') !== before && !renderSame(dedent(before), dedent(lines.join('\n')))) return null
  return { from, to, first: table.first, lines }
}

// Where each cell's text sits in any row, formatted or not: [start, end) per cell.
function cellTextSpans(line: string): Array<[number, number]> {
  const row = parseRow(line)
  if (!row) return []
  const body = line.slice(row.lead.length)
  const at = pipes(body)
  const marks = body.startsWith('+') ? [0, ...at.slice(0, -1)] : at.slice(0, -1)
  const ends = [...marks.slice(1), at[at.length - 1]]
  return row.cells.map((cell, i) => {
    const segment = body.slice(marks[i] + cell.opener.length, ends[i])
    const start = row.lead.length + marks[i] + cell.opener.length + (segment.length - segment.trimStart().length)
    return [start, start + cell.text.length] as [number, number]
  })
}

// Offset after each cell's opener and the space of a formatted row.
function cellStarts(line: string): number[] {
  const row = parseRow(line)
  if (!row) return []
  const out: number[] = []
  let at = row.lead.length
  const body = line.slice(at)
  const marks = body.startsWith('+') ? [0, ...pipes(body).slice(0, -1)] : pipes(body).slice(0, -1)
  row.cells.forEach((cell, i) => {
    const start = at + marks[i] + cell.opener.length
    out.push(Math.min(start + 1, line.length))
  })
  return out
}

// The table's new lines as one change. `unfinished` is the index of its unfinished row, or -1.
function replaceTable(formatted: { from: number; to: number }, lines: string[], unfinished: number) {
  const from = lines.slice(0, Math.max(unfinished, 0)).reduce((sum, line) => sum + line.length + 1, formatted.from)
  return {
    changes: { from: formatted.from, to: formatted.to, insert: lines.join('\n') },
    effects: unfinished < 0 ? [] : [markUnfinishedRow.of(openingPipe({ from, text: lines[unfinished] }))],
  }
}
function unfinishedIndex(state: EditorState, table: { first: number; lines: string[] }): number {
  return table.lines.findIndex((_, i) => isUnfinishedRow(state, table.first + i))
}

// A row being typed under a table: it starts like a row but has no closing pipe yet.
function openRowUnderTable(doc: Text, lineNumber: number): boolean {
  const text = doc.line(lineNumber).text
  return /^[ \t]*[|+]/.test(text) && !parseRow(text) && lineNumber > 1 && parseRow(doc.line(lineNumber - 1).text) !== null
}

function moveCell(direction: 1 | -1): Command {
  const move: Command = (view: EditorView) => {
    const here = view.state.doc.lineAt(view.state.selection.main.head)
    // Close the row being typed, so it joins the table before the move.
    if (direction === 1 && openRowUnderTable(view.state.doc, here.number)) {
      const text = here.text.replace(/[ \t]+$/, '')
      const end = here.from + text.length
      view.dispatch({
        changes: { from: end, to: here.to, insert: ' |' },
        selection: { anchor: end },
        effects: isBlankRow(`${text} |`) ? [markUnfinishedRow.of(openingPipe(here))] : [],
        userEvent: 'input',
      })
    }
    return moveWithin(view)
  }
  const moveWithin: Command = (view: EditorView) => {
    const state = view.state
    const sel = state.selection.main
    const line = state.doc.lineAt(sel.head)
    const formatted = formattedTable(state.doc, line.number)
    if (!formatted) return false
    const rowIndex = line.number - formatted.first
    const column = sel.head - line.from
    let lines = formatted.lines
    // The cell the cursor is in: the last one starting at or before it.
    // Read from the line as it stands, since formatting moves the cells.
    const starts = cellStarts(line.text)
    let cell = 0
    starts.forEach((start, i) => { if (column >= start - 1) cell = i })

    let unfinished = unfinishedIndex(state, formatted)
    let targetRow = rowIndex
    let targetCell = cell + direction
    // Past the end of a row that is shorter than the table: add the next cell.
    const own = parseRow(lines[rowIndex])!
    const widest = lines.reduce((best, l) => Math.max(best, cellStarts(l).length), 0)
    if (direction === 1 && targetCell >= own.cells.length && own.cells.length < widest) {
      const rows = lines.map((l) => parseRow(l)!)
      rows[rowIndex] = { ...own, cells: [...own.cells, { opener: '|', text: '' }] }
      lines = formatRows(rows)
      targetCell = own.cells.length
    }
    while (true) {
      const here = cellStarts(lines[targetRow] ?? '')
      if (targetCell >= 0 && targetCell < here.length) break
      targetRow += direction
      if (targetRow < 0) return true
      if (targetRow >= lines.length) {
        // Past the last cell of an unfinished last row: drop it and leave the table.
        if (unfinished === lines.length - 1 && lines.length > 1) return endTableAt(view, formatted.first + lines.length - 1)
        // Past the last cell: a new empty row with the widest row's column count.
        const lead = /^[ \t]*/.exec(lines[0])![0]
        lines = formatRows([...lines.map((l) => parseRow(l)!), { lead, cells: Array.from({ length: widest }, () => ({ opener: '|', text: '' })), tail: '' }])
        unfinished = lines.length - 1
        targetCell = 0
        break
      }
      targetCell = direction === 1 ? 0 : cellStarts(lines[targetRow]).length - 1
    }
    let offset = formatted.from
    for (let i = 0; i < targetRow; i++) offset += lines[i].length + 1
    // At the end of the cell's text, so typing continues it.
    const row = parseRow(lines[targetRow])!
    offset += cellStarts(lines[targetRow])[targetCell] + row.cells[targetCell].text.length
    view.dispatch({
      ...replaceTable(formatted, lines, unfinished),
      selection: { anchor: offset },
      scrollIntoView: true,
      userEvent: 'input',
    })
    return true
  }
  return move
}

/** Replace the unfinished row at `lineNumber` with the blank line that closes the table, cursor below it. */
export function endTableAt(view: EditorView, lineNumber: number): boolean {
  const line = view.state.doc.line(lineNumber)
  view.dispatch({ changes: { from: line.from, to: line.to, insert: '\n' }, selection: { anchor: line.from + 1 }, scrollIntoView: true, userEvent: 'input' })
  return true
}

export const nextCell = moveCell(1)
export const previousCell = moveCell(-1)

/** Align the table at the cursor; false when the cursor is not in one. */
export const formatTable: Command = (view) => {
  const state: EditorState = view.state
  const line = state.doc.lineAt(state.selection.main.head)
  const formatted = formattedTable(state.doc, line.number)
  if (!formatted) return false
  const text = formatted.lines.join('\n')
  if (text === state.doc.sliceString(formatted.from, formatted.to)) return true
  const column = state.selection.main.head - line.from
  const row = line.number - formatted.first
  let offset = formatted.from
  for (let i = 0; i < row; i++) offset += formatted.lines[i].length + 1
  // Keep the cursor at the same place in the same cell.
  const before = cellTextSpans(line.text)
  const after = cellTextSpans(formatted.lines[row])
  let target = Math.min(column, formatted.lines[row].length)
  const cell = before.findLastIndex(([start]) => column >= start - 1)
  if (column >= line.text.trimEnd().length) target = formatted.lines[row].length
  else if (cell >= 0 && after[cell]) target = after[cell][0] + Math.max(0, Math.min(column - before[cell][0], after[cell][1] - after[cell][0]))
  view.dispatch({
    ...replaceTable(formatted, formatted.lines, unfinishedIndex(state, formatted)),
    selection: { anchor: offset + target },
    userEvent: 'input',
  })
  return true
}
