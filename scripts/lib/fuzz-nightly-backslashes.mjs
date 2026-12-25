// C2-W-166 for scripts/fuzz-nightly.mjs: engines whose outputs differ only in backslashes the clause allows agree.
import { allowOtherBackslashes } from '../next2-readiness-backslashes.mjs'

const matches = (entry, wanted) => entry.code === wanted.code && (entry.path ?? null) === (wanted.path ?? null)

/**
 * The written source of each engine per input, where an engine that differs from `reference` only in allowed backslashes
 * gets the source of `reference`. `records[engine][i]` is the answer to input `i`; `ask(engine, cases)` answers more cases.
 */
export function agreedSources({ kind, engines, reference, records, ask }) {
  const sources = Object.fromEntries(engines.map(engine => [engine, records[engine].map(record => record?.carve)]))
  for (const engine of engines) {
    if (engine === reference) continue
    const differing = records[reference].flatMap(({ carve } = {}, i) =>
      typeof carve === 'string' && typeof sources[engine][i] === 'string' && sources[engine][i] !== carve ? [i] : [])
    if (!differing.length) continue
    const rows = allowOtherBackslashes({
      cases: differing.map(i => ({ kind, expected: records[reference][i] })),
      outputs: differing.map(i => records[engine][i]),
      compared: differing.map(() => ({ status: 'fail', fields: ['carve'] })),
      matches, ask: cases => ask(engine, cases),
    })
    rows.forEach((row, at) => { if (row.status === 'pass') sources[engine][differing[at]] = records[reference][differing[at]].carve })
  }
  return sources
}
