// Shiki skips empty lines before passing them to TextMate. A single space
// makes it advance the grammar state across a paragraph break. Token ranges
// are mapped back to the unchanged editor document below.
export function sourceForShiki(source) {
  return source.split('\n').map((line) => line === '' ? ' ' : line).join('\n')
}

// Shiki stops a line after 500 ms and returns it with wrong colors, which a slow device
// hits on any line while the grammar compiles. A short line is cheap once compiled, so it
// always finishes; a longer one keeps the limit, as some forms take quadratic time.
const ALWAYS_FINISH_LENGTH = 2000

export function finishShortLines(highlighter) {
  const grammars = new Set(highlighter.getLoadedLanguages().map((name) => highlighter.getLanguage(name)))
  for (const grammar of grammars) {
    for (const method of ['tokenizeLine', 'tokenizeLine2']) {
      const tokenize = grammar[method].bind(grammar)
      grammar[method] = (line, state, limit) => tokenize(line, state, line.length <= ALWAYS_FINISH_LENGTH ? 0 : limit)
    }
  }
  return highlighter
}

export function editorTokens(highlighter, source) {
  return highlighter.codeToTokens(sourceForShiki(source), {
    lang: 'carve',
    themes: { light: 'github-light', dark: 'github-dark' },
    // VS Code stops at the same length.
    tokenizeMaxLineLength: 20000,
  }).tokens
}

export function editorTokenRanges(source, tokenLines) {
  const sourceLines = source.split('\n')
  const ranges = []
  let lineStart = 0
  for (let index = 0; index < sourceLines.length; index++) {
    const sourceLine = sourceLines[index]
    let column = 0
    for (const token of tokenLines[index] ?? []) {
      const end = column + token.content.length
      if (sourceLine.length && end <= sourceLine.length && end > column) {
        ranges.push({ from: lineStart + column, to: lineStart + end, token })
      }
      column = end
    }
    lineStart += sourceLine.length + 1
  }
  return ranges
}

export function insertMarkerOverride(ranges, at, mark) {
  for (let index = ranges.length - 1; index >= 0; index--) {
    const range = ranges[index]
    if (range.from > at || at >= range.to) continue
    ranges.splice(index, 1)
    if (range.from < at) ranges.push({ ...range, to: at })
    if (at + 1 < range.to) ranges.push({ ...range, from: at + 1 })
  }
  ranges.push({ from: at, to: at + 1, mark })
}
