// Explains one differing recorder row by its own 0.1 and 0.2 outputs and
// returns one ledger anchor, or none when no rule both matches the shape and
// passes its check against the 0.2 engine.
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const SPEC = 'carve:spec/0.2'
export const ANCHORS = {
  finalLineEnding: `${SPEC}/writer.md#C2-W-022`,
  escapes: `${SPEC}/writer.md#C2-W-088`,
  tightListBlankLine: `${SPEC}/writer.md#C2-W-030`,
  siblingBlankLine: `${SPEC}/writer.md#C2-W-017`,
  contentColumn: `${SPEC}/writer.md#C2-W-024`,
  importSoftBreak: `${SPEC}/import-html.md#C2-M-017`,
  emptiedNoteSection: `${SPEC}/import-html.md#C2-M-109`,
  noteKept: `${SPEC}/import-html.md#C2-M-107`,
  djotImport: `${SPEC}/UPGRADING.md#Other Djot input read the djot.js way`,
  djotTrailingAttribute: `${SPEC}/UPGRADING.md#Block attribute at the end of its container`,
  djotDetachedAttribute: `${SPEC}/UPGRADING.md#Block attribute before a blank line`,
  djotCellAttribute: `${SPEC}/UPGRADING.md#Pipe inside an attribute in a table cell`,
  definitionInContainer: `${SPEC}/syntax-blocks.md#C2-B-081`,
  djotEntryPoints: `${SPEC}/UPGRADING.md#| \`migrateDjot\` | Use \`importDocument(source, { from: 'djot' })\``,
  tightList: `${SPEC}/syntax-blocks.md#C2-B-062`,
  tightParagraph: `${SPEC}/html.md#C2-H-034`,
  lazyLine: `${SPEC}/syntax-blocks.md#C2-B-024`,
  hyphenRun: `${SPEC}/syntax-blocks.md#C2-B-160`,
  tildeRun: `${SPEC}/UPGRADING.md#U-116`,
  ownership: `${SPEC}/syntax-blocks.md#C2-B-025`,
  separatorRow: `${SPEC}/UPGRADING.md#U-055`,
}

const WRITERS = new Set(['carveToCarve', 'renderCarve', 'migrateDjot', 'djotToCarve', 'htmlToCarve', 'migrateHtml'])
const HTML = new Set(['carveToHtml', 'renderHtml'])
// A chain is checked by formatting its input, so only a Carve formatter may start it.
const CARVE_WRITERS = new Set(['carveToCarve', 'renderCarve'])
const DJOT = new Set(['migrateDjot', 'djotToCarve'])
const IMPORT_HTML = new Set(['htmlToCarve', 'migrateHtml'])
const REFUSED = new Set(['structure-unspellable', 'field-unspellable'])

export async function makeEngine(current) {
  const load = (path) => import(pathToFileURL(join(current, path)).href)
  const [core, imports] = await Promise.all([load('dist/index.js'), load('dist/import.js')])
  const require = createRequire(resolve(current, 'import/package.json'))
  const loaded = await import(pathToFileURL(require.resolve('@djot/djot')).href)
  const djot = loaded.renderHTML ? loaded : loaded.default?.renderHTML ? loaded.default : loaded.djot
  return {
    render: (source) => core.render(source),
    format: (source) => core.format(source),
    importDocument: (source, options) => imports.importDocument(source, options),
    djotHtml: (source) => djot.renderHTML(djot.parse(source)),
  }
}

const stripFinal = (text) => text.replace(/\n$/, '')
const isBlank = (line) => !line.replace(/[>\s]/g, '')
const blankless = (text) => text.split('\n').filter((line) => !isBlank(line)).join('\n')
const unindented = (text) => text.split('\n').map((line) => line.trimStart()).join('\n')
const softBreaks = (text) => text.replace(/[ \t]*\n[ \t]*/g, ' ').replace(/ {2,}/g, ' ')

// The 0.2 reading of both sides is the same, so only the spelling moved.
function sameReading(engine, before, after) {
  try {
    return engine.render(before) === engine.render(after)
  } catch {
    return false
  }
}

const unquoted = (line) => line.replace(/^(?:> ?)*/, '')
const indent = (line) => line.length - line.trimStart().length

// Both sides render to the same blocks and text under 0.2.
function sameShape(engine, before, after) {
  try {
    return htmlShape(engine.render(before)) === htmlShape(engine.render(after))
  } catch {
    return false
  }
}

// A blank line, present on one side only, between an item's marker line and a
// later line at that item's content column: it stands inside a tight item.
function listBlankLine(before, after) {
  const changed = (a, b) => {
    const lines = a.split('\n')
    return lines.some((line, i) => {
      if (!isBlank(line) || i === 0 || b.includes(lines.slice(i - 1, i + 2).join('\n'))) return false
      const above = lines.slice(0, i).reverse().find((l) => !isBlank(l)) ?? ''
      const below = lines.slice(i + 1).find((l) => !isBlank(l))
      const marker = /^(\s*(?:[-*+]|\d+[.)]) +)/.exec(unquoted(above))
      const column = marker ? marker[1].length : indent(unquoted(above))
      return below !== undefined && column > 0 && indent(unquoted(below)) >= column
    })
  }
  return changed(after, before) || changed(before, after)
}

function explainWriter(context, engine) {
  const { before, after, operation, source, options } = context
  const refusal = IMPORT_HTML.has(operation) ? refused(engine, source, { from: 'html', ...options }) :
    DJOT.has(operation) ? refused(engine, source, { from: 'djot' }) : false
  if (refusal) return null
  const djot = DJOT.has(operation) ? djotReading(engine, source, after) : null
  if (DJOT.has(operation) && !djot) return null
  if (!DJOT.has(operation) && !IMPORT_HTML.has(operation) && !sameReading(engine, source, after)) return null
  if (stripFinal(before) === stripFinal(after)) return ANCHORS.finalLineEnding
  if (IMPORT_HTML.has(operation)) {
    if (!sameShape(engine, before, after)) return null
    const emptied = before.replace(/(^|\n\n)::: footnotes\n\n:::\n\n/, '$1')
    if (emptied !== before && (emptied === after || softBreaks(emptied) === softBreaks(after))) return ANCHORS.emptiedNoteSection
    if (/\n\{loose\}\n\d+\.\{#/.test(before) && !/\{loose\}/.test(after) && /\n\[\^\w+\]: /.test(after)) return ANCHORS.noteKept
    if (softBreaks(before) === softBreaks(after) && before.replace(/\s/g, '') === after.replace(/\s/g, '')) {
      return ANCHORS.importSoftBreak
    }
    return layoutAnchor(engine, before, after)
  }
  if (djot === 'same') return layoutAnchor(engine, before, after) ?? ANCHORS.djotImport
  if (djot === 'trailing-attribute') return ANCHORS.djotTrailingAttribute
  if (djot === 'detached-attribute') return ANCHORS.djotDetachedAttribute
  if (djot === 'cell-attribute') return ANCHORS.djotCellAttribute
  if (DJOT.has(operation)) return null
  if (!sameReading(engine, source, after)) return null
  return layoutAnchor(engine, before, after)
}

function layoutAnchor(engine, before, after) {
  if (!sameReading(engine, before, after)) return null
  if (before.replaceAll('\\', '') === after.replaceAll('\\', '')) return ANCHORS.escapes
  if (blankless(before) === blankless(after)) {
    return listBlankLine(before, after) ? ANCHORS.tightListBlankLine : ANCHORS.siblingBlankLine
  }
  if (unindented(before) === unindented(after)) return ANCHORS.contentColumn
  return null
}

// HTML compared by its blocks, text and classes: djot.js and Carve differ in
// wrappers, ids, the footnote section and the quote marks they choose.
export function htmlShape(html, { classes = true } = {}) {
  return html
    .replace(/<\/?(?:section|tbody|thead)\b[^>]*>/g, '')
    .replace(/<a\b[^>]*role="doc-noteref"[^>]*>[\s\S]*?<\/a>/g, '<noteref>')
    .replace(/<a\b[^>]*role="doc-backlink"[^>]*>[\s\S]*?<\/a>/g, '')
    .replace(/<(\w+)(\s[^>]*?)?(\/?)>/g, (_, name, attrs = '', end) => {
      const classList = /\bclass="([^"]*)"/.exec(attrs)?.[1].split(/\s+/).filter((c) => c && !/^(?:footnote|task)/.test(c)).sort()
      const target = /\b(?:href|src)="([^"]*)"/.exec(attrs)?.[1]
      const start = /\bstart="([^"]*)"/.exec(attrs)?.[1]
      const title = /\btitle="([^"]*)"/.exec(attrs)?.[1]
      const alt = /\balt="([^"]*)"/.exec(attrs)?.[1]
      const where = (target === undefined ? '' : `@${decodeTarget(target)}`) + (start === undefined ? '' : `#${start}`) +
        (/\bchecked\b/.test(attrs) ? '!' : '') + (title === undefined ? '' : `"${title}"`) +
        (alt === undefined ? '' : `'${alt.replace(/\s+/g, ' ')}'`)
      return classes && classList?.length ? `<${name}.${classList.join('.')}${where}${end}>` : `<${name}${where}${end}>`
    })
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replaceAll('&nbsp;', '\u00a0')
    .replace(/[ \t\r\n]+/g, ' ').replace(/ *(<[^>]+>) */g, '$1').trim()
    .replace(/<p>(<img[^>]*>)<\/p>/g, '$1')
    .replace(/<li><p>((?:(?!<\/?p>).)*)<\/p><\/li>/g, '<li>$1</li>')
}

function decodeTarget(value) {
  const text = value.replaceAll('&amp;', '&')
  try {
    return decodeURI(text)
  } catch {
    return text
  }
}

// The writer refused a value of the imported tree: its output cannot stand for the import.
function refused(engine, source, options) {
  try {
    return (engine.importDocument(source, options).diagnostics ?? []).some((d) => REFUSED.has(d.code))
  } catch {
    return true
  }
}

// A dropped group with a blank line on both sides belongs to no container's
// end: the blank line below it dropped it (carve#7402).
function droppedKind(source, dropped) {
  const lines = source.split('\n')
  const blank = (index) => index < 0 || index >= lines.length || isBlank(lines[index])
  const kinds = new Set(dropped.map((d) => typeof d.sourceLine !== 'number' ? null :
    blank(d.sourceLine - 2) && blank(d.sourceLine) ? 'detached-attribute' : 'trailing-attribute'))
  return kinds.size === 1 && !kinds.has(null) ? [...kinds][0] : null
}

// 'same' when the 0.2 output reads as the djot.js HTML of the input;
// 'trailing-attribute' when only classes differ because the importer dropped a
// block attribute that ends its container (carve#7402).
function djotReading(engine, source, after) {
  try {
    const [expected, actual] = [engine.djotHtml(source), engine.render(after)]
    const losses = (engine.importDocument(source, { from: 'djot' }).diagnostics ?? [])
      .filter((d) => d.code === 'import-attribute-dropped')
    // An id or another attribute the comparison ignores may be the loss: never call such a row the same.
    if (!losses.length && htmlShape(expected) === htmlShape(actual)) return 'same'
    const dropped = losses.filter((d) => d.foreignType === 'block_attributes')
    if (dropped.length === losses.length && dropped.length &&
      htmlShape(expected, { classes: false }) === htmlShape(actual, { classes: false })) {
      return droppedKind(source, dropped)
    }
    // djot.js 0.3.2 reads `[x]{a="p|q"}` in a cell as a span; 0.2 follows djot.js main.
    const cell = source.split('\n').some((line) => /^[> \t-]*\|.*\{[^}]*\|/.test(line))
    return cell && htmlShape(expected).replace(/<span>([^<]*)<\/span>\{/g, '[$1]{') === htmlShape(actual) ?
      'cell-attribute' : null
  } catch {
    return null
  }
}

const count = (html, tag) => html.split(tag).length - 1
const tagList = (html) => html.match(/<\/?\w+/g) ?? []
// The order of block tags, without the paragraph wrapper of an item's first
// paragraph (tightness): it moves only when a block moved.
const nesting = (html) => tagList(html.replace(/(<li\b[^>]*>\s*(?:<input[^>]*>\s*)?)<p>([^<]*)<\/p>/g, '$1$2')).join(' ')
// Each opening block tag with its depth, in no order: it changes when a block changed parent, not when
// siblings only moved.
function depths(html) {
  let depth = 0
  const found = []
  for (const tag of tagList(html.replace(/(<li\b[^>]*>\s*(?:<input[^>]*>\s*)?)<p>([^<]*)<\/p>/g, '$1$2'))) {
    if (tag.startsWith('</')) depth--
    else if (!/^<(?:br|hr|img|input)$/.test(tag)) found.push(`${tag}@${depth++}`)
    else found.push(`${tag}@${depth}`)
  }
  return found.sort().join(' ')
}
const tags = (html) => tagList(html).filter((tag) => !/^<\/?(?:p|section|ul|ol)$/.test(tag)).sort().join(' ')
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Source lines whose text 0.2 renders as paragraph text after a line break,
// where 0.1 rendered no such text.
function absorbedLines(source, before, after) {
  return source.split('\n').flatMap((line) => {
    const found = []
    for (let i = 0; i < line.length; i++) {
      if (line[i] === ' ' || (i > 0 && line[i - 1] !== ' ')) continue
      // Only a line that would open a block can become lazy text; plain text moves by ownership.
      if (!/^(?:[#>|[{:^*+=-]|\d+[.)])/.test(line.slice(i))) continue
      const rest = escapeHtml(line.slice(i).trimEnd())
      if (rest && after.includes(`\n${rest}`) && !before.includes(`\n${rest}`)) found.push(line.slice(i))
    }
    return found.slice(0, 1)
  })
}

// A definition-shaped line inside a container that 0.2 renders as its own
// paragraph of text, with nothing else changed.
function definitionText(source, before, after) {
  const lines = source.split('\n')
    .map((line) => /^(?:[> \t]|[-*+] |\d+[.)] |: )+(\[[^\]^][^\]]*\]: .*)$/.exec(line)?.[1]?.trimEnd())
    .filter(Boolean)
  if (!lines.length) return false
  const paragraphs = lines.map((line) => `<p>${escapeHtml(line)}</p>`)
  if (!paragraphs.every((p) => after.includes(p)) || lines.some((line) => before.includes(escapeHtml(line)))) return false
  const rest = paragraphs.reduce((html, p) => html.replace(p, ''), after)
  return text(before) === text(rest)
}

function explainHtml(context, engine) {
  const { before, after, source, pipeline } = context
  if (pipeline && !sameReading(engine, source, pipeline)) return null
  if (before.replace(/<\/?p>/g, '') === after.replace(/<\/?p>/g, '')) {
    return count(before, '<p>') > count(after, '<p>') ? ANCHORS.tightList : ANCHORS.tightParagraph
  }
  const tildes = source.split('\n').filter((line) => /^[>\s]*(?:[-*+] +)?~{3,}/.test(line))
  if (tildes.length && /<pre>/.test(before) && tildes.every((line) => after.includes(escapeHtml(line.trim()))) &&
    count(after, '<pre>') < count(before, '<pre>')) return ANCHORS.tildeRun
  const lines = absorbedLines(source, before, after)
  if (lines.length) {
    if (lines.every((line) => !/^(?:```|:::|%%%|\*\*\*|\|)/.test(line))) return ANCHORS.lazyLine
    return null
  }
  if (definitionText(source, before, after)) return ANCHORS.definitionInContainer
  const separators = source.split('\n').filter((line) => /^[>\s-]*\|(?:\s*:?-+:?\s*\|)+\s*$/.test(line))
  if (separators.length && after.includes('<td>—</td>') && !before.includes('<td>—</td>') &&
    count(after, '<tr>') - count(before, '<tr>') === separators.length) return ANCHORS.separatorRow
  const dashes = source.split('\n').filter((line) => /^\s*-{3,}\s*$/.test(line))
  if (dashes.length && /<hr>/.test(before) && (before.match(/<hr>/g) ?? []).length - (after.match(/<hr>/g) ?? []).length ===
    dashes.length && after.includes('—')) return ANCHORS.hyphenRun
  if (tags(before) === tags(after) && text(before) === text(after) &&
    nesting(before) !== nesting(after) && depths(before) !== depths(after)) return ANCHORS.ownership
  return null
}

// `result` is one recorder result with state `different`; `optionsFor` maps
// recorded 0.1 options to 0.2 ones (the recorder's replayOptions).
export function explainDifference(result, engine, optionsFor = (_operation, options) => options ?? {}) {
  if (result.state !== 'different' || !result.checks?.length || result.checks.length !== result.after?.length) return null
  const kind = assertionKind(result)
  if (kind === 'djot-entry-points') return ANCHORS.djotEntryPoints
  if (kind !== 'literal') return null
  const anchors = result.checks.map((check, i) => {
    const first = check.chain ? check.chain[0] : check.call
    if (first.inputKind !== 'string' || typeof check.expected !== 'string' || typeof result.after[i] !== 'string') return null
    if (check.expected === result.after[i]) return 'same'
    const context = { operation: check.call.operation, source: first.input, before: check.expected, after: result.after[i],
      options: optionsFor(check.call.operation, check.call.options),
      pipeline: check.chain ? safe(() => engine.format(first.input)) : null }
    if (check.chain && !(check.chain.length === 2 && CARVE_WRITERS.has(check.chain[0].operation))) return null
    if (WRITERS.has(context.operation) && !check.chain) return explainWriter(context, engine)
    if (HTML.has(context.operation)) return explainHtml(context, engine)
    return null
  })
  const cited = [...new Set(anchors.filter((anchor) => anchor !== 'same'))]
  return anchors.includes(null) || cited.length !== 1 ? null : cited[0]
}

// One proposal per differing result: its row and its anchor, or null.
export function propose(results, engine, optionsFor) {
  return results.filter((result) => result.state === 'different').map((result) => ({
    row: result.row, ref: explainDifference(result, engine, optionsFor),
  }))
}

const DJOT_ENTRY = new Set(['migrateDjot', 'djotToCarve'])

// What the 0.1 assertion compared against. Only an equality with a literal
// pins the value whose change a clause can explain; an equality with another
// engine result (idempotence, a round trip, two entry points) or a fragment
// check may still hold in 0.2.
export function assertionKind(result) {
  const expectation = result.expectation
  if (!expectation || !['toBe', 'toEqual', 'toStrictEqual'].includes(expectation.matcher)) return 'unknown'
  const call = result.checks[0].call
  if (expectation.expectedFrom) {
    const from = expectation.expectedFrom
    return result.checks.length === 1 && DJOT_ENTRY.has(call.operation) && DJOT_ENTRY.has(from.operation) &&
      from.operation !== call.operation && from.input === call.input && from.options == null && call.options == null ?
      'djot-entry-points' : 'computed'
  }
  return result.checks.length === 1 && expectation.expected === result.checks[0].expected ? 'literal' : 'unknown'
}

function safe(run) {
  try {
    return run()
  } catch {
    return null
  }
}
