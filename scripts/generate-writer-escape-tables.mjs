// Resolve the parser-linked writer escape catalog into a deterministic table for engine generators.
//   node scripts/generate-writer-escape-tables.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = join(root, 'spec/0.2/data')
const output = join(root, 'spec/0.2/conformance/writer-escape-tables.json')
const read = file => JSON.parse(readFileSync(join(dataDir, file), 'utf8'))
const catalog = read('escape-contexts.json')
const repairTable = read(catalog.rule.repair_table)
// C2-W-090: the parser's opener and the punctuation that takes a backslash can differ.
function escapePlacement(unit, opener, value) {
  if (unit === 'opening_bracket') return { escape_target: '[', escape_offset: opener.indexOf('[') }
  if (unit === 'following_backtick') return { escape_target: '`', escape_offset: value.length }
  if (unit === 'second_hyphen' || (unit === 'first_character_with_hyphen_exception' && value.startsWith('--'))) {
    return { escape_target: '-', escape_offset: 1 }
  }
  return { escape_target: opener[0], escape_offset: 0 }
}
// C2-I-115: an arrow row matches every run of its pattern; its shortest run is the opener a potential arrow starts with.
function shortestRun(pattern) {
  return pattern.replace(/^\^|\$$/g, '').replace(/(.)\{(\d+),\}/g, (_, char, count) => char.repeat(Number(count)))
    .replace(/(.)\+/g, '$1')
}
const kinds = catalog.opener_kinds.map(row => {
  const { file, list, object, field, filter, exclude_names: excluded = [] } = row.parser
  const source = read(file)
  const entries = list ? source[list] : [source[object]]
  const predicates = entries
    .filter(entry => Object.entries(filter ?? {}).every(([key, value]) => entry[key] === value))
    .filter(entry => !excluded.includes(entry.name))
    .filter(entry => Object.hasOwn(entry, field) && (!Array.isArray(entry[field]) || entry[field].length > 0))
    .flatMap(entry => {
      const shortest = entry.pattern && field === 'source' ? shortestRun(entry.pattern) : undefined
      const value = shortest ?? entry[field]
      const baseOpener = shortest ?? entry.mark ?? entry.opener ?? entry.opener_run ?? entry.prefix ?? entry.suffix_opener
        ?? entry.sigil ?? entry.char ?? entry.first ?? entry.source
        ?? (object === 'hyphen_run' ? source.dashes?.[0]?.source?.[0]?.repeat(value) : undefined)
      if (baseOpener === undefined) throw new Error(`${row.name}: parser opener is missing`)
      const parserOpener = row.unit === 'following_backtick' ? `${baseOpener}\``
        : field === 'opener' && entry.prefix ? `${entry.prefix}${baseOpener}` : baseOpener
      const openers = field === 'first' && Array.isArray(value) ? value
        : field === 'marks' && Array.isArray(value) ? value.map(mark => `${parserOpener}${mark}`)
          : [parserOpener]
      return openers.map(opener => {
        const placement = escapePlacement(row.unit, opener, value)
        if (placement.escape_offset < 0 || placement.escape_offset >= opener.length) throw new Error(`${row.name}: escape target is missing from ${opener}`)
        const predicateValue = field === 'first' ? opener : field === 'marks' ? opener.slice(parserOpener.length) : value
        const treeNodeEscape = (row.unit === 'opening_bracket' || row.unit === 'following_backtick') && placement.escape_offset > 0
          ? { when_glued_target_is_tree_node: { escape_target: opener[placement.escape_offset - 1], escape_offset: placement.escape_offset - 1 } } : {}
        return { parser_row: entry.name ?? entry.kind ?? object, opener, ...(entry.prefix ? { prefix: entry.prefix } : {}), value: predicateValue, ...placement, ...treeNodeEscape }
      })
    })
  if (!predicates.length) throw new Error(`${row.name}: no parser predicates`)
  return { name: row.name, unit: row.unit, candidate: row.candidate, parser_file: file, parser_field: field, predicates, clauses: row.clauses }
})
const table = {
  source: 'spec/0.2/data/escape-contexts.json',
  clauses: catalog.rule.clauses,
  contexts: catalog.contexts,
  opener_kinds: kinds,
  repair_source: `spec/0.2/data/${catalog.rule.repair_table}`,
  procedure: repairTable.procedure,
  repairs: repairTable.repairs,
  repair_fallback: repairTable.repair_fallback,
}
const text = `${JSON.stringify(table, null, 2)}\n`
if (process.argv.includes('--check')) {
  if (readFileSync(output, 'utf8') !== text) throw new Error('writer escape tables are stale; run node scripts/generate-writer-escape-tables.mjs')
} else writeFileSync(output, text)
