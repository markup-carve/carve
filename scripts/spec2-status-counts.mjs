#!/usr/bin/env node
// Counts the clause inventory of the 0.2 chapters for the "Documents" table of spec/0.2/STATUS.md.
//
//   node scripts/spec2-status-counts.mjs            print the counts
//   node scripts/spec2-status-counts.mjs --check    fail when the table differs
//   node scripts/spec2-status-counts.mjs --write    rewrite the table rows
//   --ref <commit>                                  count the chapters at a commit instead of the working tree
//
// Clauses and Labeled follow the chapters' own count sections (scripts/spec2-data-check.mjs): a clause is a
// prose paragraph that starts with `**C2-X-NNN**` or `**Exception C2-X-NNN**`. Rules and Exceptions use one
// mechanical rubric, so a recount needs no reading: a rule is a sentence of a clause paragraph, and an
// exception is a rule of a labeled clause or one that names a carve-out
// (except, unless, other than, but not, otherwise, whatever, only when, only if, instead of, may). Sentences split
// after a semicolon and after an end mark or colon before a capital, a digit or a code span.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const STATUS = join(root, 'spec/0.2/STATUS.md')
const CHAPTERS = [
  ['syntax-blocks', 'C2-B'], ['syntax-inline', 'C2-I'], ['ast', 'C2-A'], ['html', 'C2-H'], ['writer', 'C2-W'],
  ['source-layout', 'C2-L'], ['includes', 'C2-N'], ['extensions', 'C2-X'], ['import-html', 'C2-M'], ['tooling', 'C2-T'],
]
const args = process.argv.slice(2)
const ref = args.includes('--ref') ? args[args.indexOf('--ref') + 1] : null

function read(name) {
  if (!ref) return readFileSync(join(root, 'spec/0.2', `${name}.md`), 'utf8')
  return execFileSync('git', ['show', `${ref}:spec/0.2/${name}.md`], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 })
}

/** The lines of a document with every fenced line blanked, as spec2-data-check reads them. */
function prose(text) {
  let open = null
  return text.split('\n').map((line) => {
    const fence = /^\s*(`{3,}|~{3,})/.exec(line)
    if (open) {
      if (fence && fence[1][0] === open[0] && fence[1].length >= open.length && line.trim() === fence[1]) open = null
      return ''
    }
    if (fence) { open = fence[1]; return '' }
    return line
  })
}

// Code spans may hold dots and spaces, so they are masked before a sentence split.
const masked = paragraph => paragraph.replace(/(`+)[^`]*?\1/g, 'CODE')
const sentences = paragraph => masked(paragraph)
  .replace(/\b(e\.g|i\.e|etc|cf|vs)\./g, '$1')
  .split(/(?<=;)\s+|(?<=[.!?:]\)?)\s+(?=[A-Z(*"'0-9]|CODE)/)
  .filter(sentence => /\w/.test(sentence))
const CARVE_OUT = /\b(except|unless|other than|but not|otherwise|whatever|only when|only if|instead of|may)\b/i

function count(text) {
  const row = { clauses: 0, labeled: 0, rules: 0, exceptions: 0, examples: 0 }
  const lines = prose(text)
  for (let at = 0; at < lines.length; at++) {
    if (/^Example \d+ \((generated|unverified|verified)\b/.test(lines[at])) row.examples++
    const clause = /^\*\*(Exception )?C2-[A-Z]-\d{3}\*\*/.exec(lines[at])
    if (!clause) continue
    let end = at
    while (end + 1 < lines.length && lines[end + 1].trim() !== '') end++
    const body = lines.slice(at, end + 1).join(' ').replace(/^\*\*(Exception )?C2-[A-Z]-\d{3}\*\*\s*/, '')
    row.clauses++
    if (clause[1]) row.labeled++
    for (const sentence of sentences(body)) {
      row.rules++
      if (clause[1] || CARVE_OUT.test(sentence)) row.exceptions++
    }
  }
  return row
}

const KEYS = ['clauses', 'rules', 'exceptions', 'labeled', 'examples']
const rows = CHAPTERS.map(([name, prefix]) => ({ name, prefix, ...count(read(name)) }))
const total = Object.fromEntries(KEYS.map(key => [key, rows.reduce((sum, row) => sum + row[key], 0)]))
const number = value => value.toLocaleString('en-US')
const table = [
  ...rows.map(row => `| \`${row.name}.md\` | ${row.prefix} | ${KEYS.map(key => number(row[key])).join(' | ')} |`),
  `| **Total** | | ${KEYS.map(key => `**${number(total[key])}**`).join(' | ')} |`,
]

if (!args.includes('--check') && !args.includes('--write')) {
  console.log(table.join('\n'))
  process.exit(0)
}
const status = readFileSync(STATUS, 'utf8')
const lines = status.split('\n')
const first = lines.findIndex(line => line.startsWith('| `syntax-blocks.md` |'))
const last = lines.findIndex((line, at) => at > first && line.startsWith('| **Total** |'))
if (first < 0 || last < 0) {
  console.error('STATUS.md: the Documents table is missing')
  process.exit(1)
}
const current = lines.slice(first, last + 1)
if (args.includes('--write')) {
  lines.splice(first, last - first + 1, ...table)
  writeFileSync(STATUS, lines.join('\n'))
  process.exit(0)
}
const stale = table.filter((line, at) => line !== current[at])
if (stale.length || current.length !== table.length) {
  console.error(`STATUS.md: the Documents table differs from the chapters; run node scripts/spec2-status-counts.mjs --write\n${stale.join('\n')}`)
  process.exit(1)
}
console.log('STATUS.md Documents table matches the chapters')
