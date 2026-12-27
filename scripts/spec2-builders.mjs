// The tree builders of C2-T-082 as a model, and the shared cases of conformance/builders.json.
//   node scripts/spec2-builders.mjs --write   fills expected.children and expected.carve of every case
//   node scripts/spec2-builders.mjs --check   fails when a case is stale or does not read back (C2-T-083)
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, treesEqual, write } from '@markup-carve/carve'
import { isMain } from './lib/is-main.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
export const BUILDERS_PATH = join(root, 'spec/0.2/conformance/builders.json')

const inlines = (children) => (typeof children === 'string' ? [children] : children).map((child) => typeof child === 'string' ? { type: 'text', value: child } : child)
const blocks = (children) => (typeof children === 'string' ? [children] : children).map((child) => typeof child === 'string' ? { type: 'paragraph', children: [{ type: 'text', value: child }] } : child)
const cell = (children, header) => ({ type: 'table_cell', header, children: [{ type: 'cell_paragraph', children: inlines(children) }] })
const row = (cells, header) => ({ type: 'table_row', children: cells.map((children) => cell(children, header)) })

export const MODEL = {
  text: (value) => ({ type: 'text', value }),
  emphasis: (children) => ({ type: 'emphasis', children: inlines(children) }),
  strong: (children) => ({ type: 'strong', children: inlines(children) }),
  code: (value) => ({ type: 'code', value }),
  link: (href, children) => ({ type: 'link', href, children: inlines(children) }),
  paragraph: (children) => ({ type: 'paragraph', children: inlines(children) }),
  heading: (level, children) => ({ type: 'heading', level, children: inlines(children) }),
  listItem: (children) => ({ type: 'list_item', children: blocks(children) }),
  bulletList: (items, options = {}) => ({
    type: 'list',
    marker: { kind: 'bullet', char: '-' },
    spacing: options.spacing ?? 'tight',
    children: items,
  }),
  orderedList: (items, options = {}) => ({
    type: 'list',
    marker: { kind: 'ordered', style: '1', delimiter: '.', ...(options.start !== undefined && options.start !== 1 ? { start: options.start } : {}) },
    spacing: options.spacing ?? 'tight',
    children: items,
  }),
  table: (rows, options = {}) => {
    const head = options.header === true && rows.length > 0 ? [rows[0]] : []
    const body = rows.slice(head.length)
    const width = rows.reduce((widest, cells) => Math.max(widest, cells.length), 0)
    return {
      type: 'table',
      columns: Array.from({ length: width }, () => ({ type: 'table_column' })),
      children: [
        ...(head.length ? [{ type: 'table_head', children: head.map((cells) => row(cells, true)) }] : []),
        ...(body.length ? [{ type: 'table_body', children: body.map((cells) => row(cells, false)) }] : []),
      ],
    }
  },
  codeBlock: (value, language) => ({
    type: 'code_block',
    ...(language === undefined ? {} : { syntax: language }),
    value: value === '' || value.endsWith('\n') ? value : `${value}\n`,
  }),
}

/** Evaluates a call of the fixture: `{ builder, args }`, with calls nested anywhere in its arguments. */
export function evaluate(value, builders = MODEL) {
  if (Array.isArray(value)) return value.map((item) => evaluate(item, builders))
  if (value === null || typeof value !== 'object') return value
  if (typeof value.builder !== 'string') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, evaluate(item, builders)]))
  }
  const builder = builders[value.builder]
  if (!builder) throw new Error(`unknown builder ${value.builder}`)
  return builder(...evaluate(value.args, builders))
}

const documentOf = (children) => ({ type: 'document', astVersion: '3.0', children })

/** The expected result of one case, from the model and the writer. */
export function expectedOf(blocksCall) {
  const children = evaluate(blocksCall)
  return { children, carve: write(documentOf(children)) }
}

/** The problems of one case: a stale expectation, or a source that does not read back as the built tree. */
export function caseProblems(entry) {
  const problems = []
  const { children, carve } = expectedOf(entry.blocks)
  if (JSON.stringify(children) !== JSON.stringify(entry.expected.children)) problems.push('expected.children is stale')
  if (carve !== entry.expected.carve) problems.push('expected.carve is stale')
  if (!treesEqual(parse(entry.expected.carve, { positions: false }), documentOf(entry.expected.children))) {
    problems.push('parse(expected.carve) is not the built document (C2-A-161)')
  }
  return problems
}

if (isMain(import.meta.url)) {
  const file = JSON.parse(readFileSync(BUILDERS_PATH, 'utf8'))
  if (process.argv.includes('--write')) {
    for (const entry of file.cases) entry.expected = expectedOf(entry.blocks)
    writeFileSync(BUILDERS_PATH, `${JSON.stringify(file, null, 2)}\n`)
  }
  const failures = file.cases.flatMap((entry) => caseProblems(entry).map((problem) => `${entry.id}: ${problem}`))
  if (failures.length) {
    console.error(failures.join('\n'))
    process.exit(1)
  }
  console.log(`builders: ${file.cases.length} cases read back`)
}
