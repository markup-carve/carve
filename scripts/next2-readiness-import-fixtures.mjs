// Replays the shared import fixtures (spec/0.2/conformance/import) and names the expected failures that pass.
// Only passing entries fail the run: a case an engine fails without an entry is left to that engine's own runner.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'

const read = path => JSON.parse(readFileSync(path, 'utf8'))

// Entries carve-php still needs on its lowest supported installs, though it passes them here (its ImportFixturesTest).
const ENVIRONMENT_FAILURES = {
  php: new Set([
    // PHP before 8.4 has no Dom\HTMLDocument.
    'ticket-carve-7681', 'ticket-carve-7683',
    // league/commonmark before 2.11.2 needs a pipe in a one-column table.
    'test-gfm-114dbf74b5', 'test-gfm-8dfdff64a8', 'test-gfm-92d48992b6', 'test-gfm-cbb0415f00',
  ]),
}

/** The cases some engine is expected to fail, as readiness import cases, each with the engines that list it. */
export function expectedFailureCases(dir) {
  return Object.entries(read(join(dir, 'manifest.json')).formats).flatMap(([format, group]) => {
    const enginesOf = id => Object.keys(group.expectedFails).filter(engine =>
      group.expectedFails[engine].includes(id) && !ENVIRONMENT_FAILURES[engine]?.has(id))
    return group.files.flatMap(file => read(join(dir, file)).cases).flatMap(entry => {
      const engines = enginesOf(entry.id)
      if (!engines.length) return []
      // `constructs` only adds construct assessments, which the fixture contract does not compare.
      const { constructs, ...options } = entry.options
      const input = entry.inputParts?.map(part => part.text.repeat(part.repeat)).join('') ?? entry.input
      return [{ id: entry.id, kind: 'import', area: 'import-fixtures', format, importFormat: group.from ?? format, input, options, engines, expected: entry.expected }]
    })
  })
}

const POSITION_FIELDS = new Set(['pos', 'segments', 'srcByteLength'])
function comparableTree(tree, expected) {
  const plain = JSON.parse(JSON.stringify(tree ?? null, (key, value) => POSITION_FIELDS.has(key) ? undefined : value))
  for (const field of ['extensions', 'data']) if (plain && !Object.hasOwn(expected, field)) delete plain[field]
  return plain
}

function lossesMatch(expected, diagnostics) {
  const remaining = (diagnostics ?? []).filter(entry => entry.channel !== 'import-assessment')
  const detail = loss => Number(loss.path !== undefined) + Number(loss.range !== undefined)
  // The most specific losses choose first, so a loss without a path cannot take the entry another one names.
  for (const loss of [...expected.losses].sort((a, b) => detail(b) - detail(a))) {
    const index = remaining.findIndex(entry => entry.code === loss.code
      && (loss.path === undefined || entry.path === loss.path)
      && (loss.range === undefined || isDeepStrictEqual(entry.range, loss.range)))
    if (index < 0) return false
    remaining.splice(index, 1)
  }
  return !expected.lossesComplete || remaining.length === 0
}

const REFUSALS = {
  'import-input-invalid': ['ImportInputError', 'ImportLimitError', 'BbcodeInputTooLargeError'],
  'import-limit': ['ImportLimitError'],
  'option-invalid': ['CarveOptionError'],
  usage: ['CarveOptionError'],
  'render-loss': ['CarveRenderError'],
}

/** carve-php reports a missing Markdown or Djot parser package with the error of a refused input. */
export const lacksParser = output => / import requires the \S+ package/.test(output?.message ?? '')

/** Whether one engine record meets the runner contract of the import fixtures' README. */
export function meetsFixture(expected, output) {
  if (!output || output.unsupported) return false
  if (lacksParser(output)) return false
  if (expected.refusal !== undefined) {
    const name = String(output.error ?? '').split(/\\|::/).at(-1)
    return (REFUSALS[expected.refusal] ?? []).includes(name) && (expected.refusal !== 'render-loss' || lossesMatch(expected, output.diagnostics))
  }
  if (output.error) return false
  if (expected.tree !== undefined && !isDeepStrictEqual(comparableTree(output.tree, expected.tree), expected.tree)) return false
  if (expected.carve !== undefined && output.carve !== expected.carve) return false
  return lossesMatch(expected, output.diagnostics)
}

/** One line per manifest entry its engine passes. `outputs` holds each engine's records in the order of `cases`. */
export function passingExpectedFailures(cases, outputs) {
  return Object.entries(outputs).flatMap(([engine, records]) => cases.flatMap((c, i) =>
    c.engines.includes(engine) && meetsFixture(c.expected, records[i]) ? [`${engine}/${c.format}/${c.id}`] : []))
}
