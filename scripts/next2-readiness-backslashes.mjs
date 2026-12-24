// C2-W-166: text that needs a repair may take other backslashes than the output of the case; bare text may not.
import { readFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'

// C2-W-134. A parse warning beside them is no loss; what an import reports is.
const LOSSES = ['field-unspellable', 'structure-unspellable', 'writer-refused']
const codeOf = entry => typeof entry === 'string' ? entry : entry.code
const lossesOf = (entries, kind) => (entries ?? []).filter(entry => kind === 'import' || LOSSES.includes(codeOf(entry)))

const WRITER_KINDS = new Set(['write', 'write-example', 'format', 'import'])

// C2-A-162: equality skips source geometry and resolution results. The span counts of a cell stay: they follow its marks.
const GEOMETRY = ['pos', 'segments', 'srcByteLength']
const RESULTS = JSON.parse(readFileSync(new URL('../spec/0.2/data/ast-results.json', import.meta.url), 'utf8')).nodes

function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable)
  if (!value || typeof value !== 'object') return value
  const results = (RESULTS[value.type] ?? [])
    .filter(({ when }) => when === undefined || (when === 'reference use' && value.key !== undefined)).map(({ field }) => field)
  return Object.fromEntries(Object.entries(value)
    .filter(([name, field]) => field !== undefined && !GEOMETRY.includes(name) && !results.includes(name))
    .map(([name, field]) => [name, comparable(field)]))
}

const ESCAPE = /\\(?=[!-/:-@[-`{-~])/g
const withoutBackslashes = source => source.replace(ESCAPE, '')

// A comment line, a link destination, a quoted attribute value, a code span or a backtick run that nothing closes, or an escape.
const KEPT_OR_ESCAPE = /^[ \t>]*%%[^\n]*|\]\((?:\\.|[^\\)\n])*\)|="(?:\\.|[^\\"\n])*"|(`+)(?!`)(?:[\s\S]*?[^`]\1(?!`))?|\\([!-/:-@[-`{-~])/gm

/** One part without the escapes of its text. A literal backslash, written as two, stays. */
const bareText = text => text.replace(KEPT_OR_ESCAPE, (all, run, mark) => mark === undefined || mark === '\\' ? all : mark)

// C2-B-034 and C2-B-036, after indentation and quote marks.
const ITEM = /^[ \t>]*(?:[-*.]|(?:\d{1,9}|[A-Za-z]|[ivxlcdm]{2,9}|[IVXLCDM]{2,9})[.)])(?:[ \t]|$)/

/** `[first, end)` of each part: a stretch of lines between blank lines, also in a quote, split again before each list item. */
function parts(lines) {
  const out = []
  lines.forEach((line, index) => {
    if (/^[ \t>]*$/.test(line)) return
    if (out.at(-1)?.[1] === index && !ITEM.test(line)) out.at(-1)[1]++
    else out.push([index, index + 1])
  })
  return out
}

/** The expected source with each differing part bare, one at a time, and with all of them bare. */
function bareSources(expected, actual) {
  const wanted = expected.split('\n')
  const written = actual.split('\n')
  const all = parts(wanted)
  const differing = all.filter(([first, end]) => wanted.slice(first, end).some((line, index) => line !== written[first + index]))
  // An escape holds no line end, so the lines keep their places.
  const bareIn = picked => picked.reduce((lines, [first, end]) =>
    lines.toSpliced(first, end - first, ...bareText(wanted.slice(first, end).join('\n')).split('\n')), wanted).join('\n')
  return [...new Set([...differing.map(part => bareIn([part])), bareIn(all)])]
}

/** What the engine has to answer before `actual` can stand for `expected`; null where no answer makes it conform. */
function backslashProbes(expected, actual) {
  if (typeof actual !== 'string' || withoutBackslashes(actual) !== withoutBackslashes(expected)) return null
  const bare = bareSources(expected, actual)
  return bare.includes(expected) ? null : { format: actual, parse: [expected, actual, ...bare] }
}

/** `written` answers `fmt` of the output; the trees answer `parse` of the probes, undefined where the engine refused. */
function backslashesConform(probes, written, [expectedTree, actualTree, ...bareTrees]) {
  return written.carve === probes.format && !lossesOf(written.diagnostics).length && expectedTree !== undefined && isDeepStrictEqual(actualTree, expectedTree) &&
    !bareTrees.some(tree => isDeepStrictEqual(tree, expectedTree))
}

/** Every stated loss is reported once and nothing else is; `matches` compares one reported entry with a stated one. */
function sameLosses(reported, stated, matches) {
  const owner = new Map()
  // A later stated entry may move an earlier one to another report that also fits it.
  const assign = (wanted, tried) => reported.some((entry, at) => {
    if (tried.has(at) || !matches(entry, wanted)) return false
    tried.add(at)
    if (owner.has(at) && !assign(owner.get(at), tried)) return false
    owner.set(at, wanted)
    return true
  })
  return reported.length === stated.length && stated.every(wanted => assign(wanted, new Set()))
}

const pick = (options, names) => Object.fromEntries(Object.entries(options ?? {}).filter(([name]) => names.includes(name)))

/**
 * The compared rows, where a case that fails on its written source alone passes if C2-W-166 allows the difference.
 * `ask` answers a list of `format` and `parse` cases.
 */
export function allowOtherBackslashes({ cases, outputs, compared, matches, ask }) {
  const questions = cases.flatMap((c, i) => {
    if (!WRITER_KINDS.has(c.kind) || compared[i].fields.join() !== 'carve') return []
    if (!sameLosses(lossesOf(outputs[i].diagnostics, c.kind), lossesOf(c.expected.diagnostics, c.kind), (entry, wanted) => matches(entry, wanted, c))) return []
    const probes = backslashProbes(c.expected.carve, outputs[i].carve)
    return probes ? [{ c, i, probes }] : []
  })
  if (!questions.length) return compared
  const answers = ask(questions.flatMap(({ c, probes }) => [
    { kind: 'format', input: probes.format, options: pick(c.options, ['alignTables', 'extensions', 'normalize']) },
    ...probes.parse.map(input => ({ kind: 'parse', input, options: pick(c.options, ['extensions']) })),
  ]))
  const rows = [...compared]
  let next = 0
  for (const { i, probes } of questions) {
    const [written, ...parsed] = answers.slice(next, next += 1 + probes.parse.length)
    const trees = parsed.map(answer => answer.tree && comparable(answer.tree))
    if (backslashesConform(probes, written, trees)) rows[i] = { status: 'pass', fields: [] }
  }
  return rows
}
