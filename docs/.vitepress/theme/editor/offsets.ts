// The 0.2 engine reports UTF-8 byte offsets; the editor and JS strings use UTF-16 offsets.
export function utf16Offsets(source: string): number[] {
  const positions: number[] = []
  let bytes = 0
  let utf16 = 0
  for (const scalar of source) {
    const codePoint = scalar.codePointAt(0)!
    const width = codePoint < 0x80 ? 1 : codePoint < 0x800 ? 2 : codePoint < 0x10000 ? 3 : 4
    for (let index = 0; index < width; index++) positions[bytes + index] = utf16
    bytes += width
    utf16 += scalar.length
  }
  positions[bytes] = utf16
  return positions
}

/** Maps a UTF-8 byte offset of `source` to its UTF-16 offset, clamped to the text. */
export function byteToUtf16(source: string): (byteOffset: number) => number {
  const offsets = utf16Offsets(source)
  return (byteOffset) => offsets[Math.max(0, Math.min(offsets.length - 1, byteOffset))] ?? source.length
}

/** Maps a UTF-16 offset of `source` to its line and column, both from 1. An emoji is one column, as a reader sees it. */
export function lineAndColumn(source: string): (offset: number) => { line: number; column: number } {
  const lines = new Uint32Array(source.length + 1)
  const columns = new Uint32Array(source.length + 1)
  let line = 1
  let column = 1
  let at = 0
  for (const scalar of source) {
    for (let index = 0; index < scalar.length; index++, at++) {
      lines[at] = line
      columns[at] = column
    }
    if (scalar === '\n') { line++; column = 1 } else column++
  }
  lines[at] = line
  columns[at] = column
  return (offset) => {
    const index = Math.max(0, Math.min(source.length, offset))
    return { line: lines[index], column: columns[index] }
  }
}

export type ByteEdit = { startOffset: number; endOffset: number } & ({ replacement: string } | { text: string })

/** Applies edits given in UTF-8 byte ranges. Edits that overlap an earlier one are skipped. */
export function applyByteEdits(source: string, edits: readonly ByteEdit[]): { text: string; applied: number } {
  const toUtf16 = byteToUtf16(source)
  const sorted = [...edits].sort((a, b) => a.startOffset - b.startOffset || a.endOffset - b.endOffset)
  let text = ''
  let at = 0
  let applied = 0
  for (const edit of sorted) {
    const from = toUtf16(edit.startOffset)
    const to = Math.max(from, toUtf16(edit.endOffset))
    if (from < at) continue
    text += source.slice(at, from) + ('replacement' in edit ? edit.replacement : edit.text)
    at = to
    applied++
  }
  return { text: text + source.slice(at), applied }
}
