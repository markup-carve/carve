// C2-W-166 for scripts/fuzz-nightly.mjs: engines whose outputs differ only in backslashes the clause allows agree.
import { allowOtherBackslashes } from '../next2-readiness-backslashes.mjs'
import { writerLosses } from './fuzz-nightly-gen.mjs'

const matches = (entry, wanted) => entry.code === wanted.code && (entry.path ?? null) === (wanted.path ?? null)

/** The inputs whose reference source `fmt` of the reference keeps without a loss: no other is a spelling to agree with. */
function settled(indexes, records, ask) {
  const written = ask(indexes.map(i => ({ kind: 'format', input: records[i].carve })))
  return indexes.filter((i, at) => written[at].carve === records[i].carve && !writerLosses(written[at].diagnostics).length)
}

/**
 * The compared source of each engine per input, where an engine that differs from `reference` only in allowed backslashes
 * gets the source of `reference`. `records[engine][i]` is the answer to input `i`; `ask(engine, cases)` answers more cases.
 */
export function agreedSources({ kind, engines, reference, records, ask }) {
  const sources = Object.fromEntries(engines.map(engine => [engine, records[engine].map(record => record?.carve)]))
  const others = engines.filter(engine => engine !== reference)
  const differs = (engine, i) => typeof sources[engine][i] === 'string' && sources[engine][i] !== sources[reference][i]
  const split = sources[reference].flatMap((source, i) => typeof source === 'string' && others.some(engine => differs(engine, i)) ? [i] : [])
  const candidates = split.length ? settled(split, records[reference], cases => ask(reference, cases)) : []
  for (const engine of others) {
    const differing = candidates.filter(i => differs(engine, i))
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
