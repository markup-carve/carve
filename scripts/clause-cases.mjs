// The clause cases of spec/0.2/conformance/clause-cases/: one file per lead clause, the first id of a case's
// `clauses`. Two branches that add cases for different clauses touch different files. A file is hand-formatted
// inside each case and fixed around them (renderCaseFile), so tools move case texts and never re-serialize them.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { isMain } from './lib/is-main.mjs'

export const CASES_DIR = 'spec/0.2/conformance/clause-cases'
const root = resolve(import.meta.dirname, '..')

/** Spans of the elements of the top-level "cases" array, as [start, end) offsets. */
export function caseSpans(text) {
  const key = text.indexOf('"cases"')
  if (key < 0) throw new Error('no "cases" member')
  let i = text.indexOf('[', key)
  const spans = []
  let depth = 0
  let start = -1
  let inString = false
  for (i += 1; i < text.length; i++) {
    const ch = text[i]
    if (inString) {
      if (ch === '\\') i++
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') inString = true
    else if (ch === '{' || ch === '[') {
      if (depth === 0) start = i
      depth++
    } else if (ch === '}' || ch === ']') {
      if (depth === 0) return spans
      depth--
      if (depth === 0) spans.push([start, i + 1])
    }
  }
  throw new Error('unterminated "cases" array')
}

/** `{ id, file, body }` of each case of one file's text, `file` being the name its lead clause gives it. */
export function parseCases(text) {
  return caseSpans(text).map(([start, end]) => {
    const body = text.slice(start, end)
    const { id, clauses } = JSON.parse(body)
    return { id, file: `${clauses[0]}.json`, body }
  })
}

export const caseNumber = (id) => Number(id.slice(3))

export function renderCaseFile(bodies) {
  return `{\n "$schema": "../schema.json",\n "kind": "clause-cases",\n "cases": [\n  ${bodies.join(',\n  ')}\n ]\n}\n`
}

/** The text of each case file by its name. */
export function readCaseFiles(directory = join(root, CASES_DIR)) {
  return new Map(readdirSync(directory).filter((name) => name.endsWith('.json')).sort()
    .map((name) => [name, readFileSync(join(directory, name), 'utf8')]))
}

/** Every clause case, by the number of its id. */
export function readClauseCases(directory = join(root, CASES_DIR)) {
  return [...readCaseFiles(directory).values()].flatMap((text) => JSON.parse(text).cases)
    .sort((a, b) => caseNumber(a.id) - caseNumber(b.id))
}

/** What is wrong with the layout of the case files: a misplaced case, or a frame other than renderCaseFile's. */
export function caseFileProblems(files) {
  const problems = []
  for (const [name, text] of files) {
    const cases = parseCases(text)
    if (!cases.length) problems.push(`${name}: holds no case; remove the file`)
    for (const { id, file } of cases) if (file !== name) problems.push(`${name} ${id}: its first clause puts it in ${file}`)
    if (text !== renderCaseFile(cases.map(({ body }) => body))) problems.push(`${name}: the text around its cases differs from the other files; run node scripts/clause-cases.mjs --write`)
  }
  return problems
}

/** The files with every case in the file of its lead clause, inside the fixed frame. A file left empty maps to null. */
export function arrangeCases(files) {
  const placed = new Map([...files.keys()].map((name) => [name, []]))
  for (const text of files.values()) {
    for (const { file, body } of parseCases(text)) placed.set(file, [...(placed.get(file) ?? []), body])
  }
  return new Map([...placed].map(([name, bodies]) => [name, bodies.length ? renderCaseFile(bodies) : null]))
}

/** Writes changed files and removes the empty ones; returns the names of both. */
export function writeCaseFiles(files, directory = join(root, CASES_DIR)) {
  const current = readCaseFiles(directory)
  const changed = [...files].filter(([name, text]) => (current.get(name) ?? null) !== text)
  for (const [name, text] of changed) text === null ? rmSync(join(directory, name)) : writeFileSync(join(directory, name), text)
  return changed.map(([name]) => name)
}

if (isMain(import.meta.url)) {
  if (process.argv[2] !== '--write') {
    console.error('usage: node scripts/clause-cases.mjs --write   moves each case to the file of its lead clause')
    process.exit(64)
  }
  const changed = writeCaseFiles(arrangeCases(readCaseFiles()))
  console.log(changed.length ? `clause cases: rewrote ${changed.join(', ')}` : 'clause cases: every case is in place')
}
