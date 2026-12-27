import { isDeepStrictEqual } from 'node:util'

// The case contract pins geometry per node: an omitted pos skips that node's pos and segments.
export const positionsAsExpected = (actual, expected) => {
  if (Array.isArray(actual)) return actual.map((child, index) => positionsAsExpected(child, expected?.[index]))
  if (actual && typeof actual === 'object') return Object.fromEntries(Object.entries(actual)
    .filter(([key]) => Object.hasOwn(expected ?? {}, 'pos') || !['pos', 'segments'].includes(key))
    .map(([key, child]) => [key, positionsAsExpected(child, expected?.[key])]))
  return actual
}

// CLI diagnostic lists are complete and ordered, while each entry states only the fields it checks.
export const diagnosticLinesMatch = (actual, expected) => Array.isArray(actual) &&
  actual.length === expected.length &&
  expected.every((wanted, index) => Object.entries(wanted).every(([key, value]) =>
    isDeepStrictEqual(actual[index]?.[key], value)))

/** The bytes of a fixture file: a string, `{ text }` or `{ bytes }` in hex; undefined where there is none. */
export function fileSource(file) {
  if (typeof file === 'string') return file
  return file?.text ?? (file?.bytes === undefined ? undefined : Buffer.from(file.bytes.replaceAll(' ', ''), 'hex'))
}

/** The line and column of a byte offset, counted as `pos` counts them (C2-A-141). */
export function point(source, offset) {
  const prefix = Buffer.from(source).subarray(0, offset).toString('utf8')
  const lines = prefix.split('\n')
  const line = lines.length
  const text = line === 1 ? lines[0].replace(/^\uFEFF/u, '') : lines.at(-1)
  return { line, column: [...text].length + 1 }
}

/** An include chain (C2-T-020) matches as a whole: every link by its file and the start of its range in that file. */
export const includeChainMatches = (actual, expected, sourceOfFile) => Array.isArray(actual) &&
  actual.length === expected.length &&
  expected.every((wanted, index) => {
    const { file, range } = actual[index] ?? {}
    if (file !== wanted.file || !Number.isInteger(range?.startOffset) || range.startOffset < 0) return false
    const source = sourceOfFile(file)
    return source !== undefined && range.startOffset <= Buffer.byteLength(source) && isDeepStrictEqual(point(source, range.startOffset), { line: wanted.line, column: wanted.column })
  })

/** The stated entries that no reported entry of their own matches; `matches` compares one reported entry with a stated one. */
export function unreportedDiagnostics(reported, stated, matches) {
  const owner = new Map()
  // A later stated entry may move an earlier one to another report that also fits it.
  const assign = (wanted, tried) => reported.some((entry, at) => {
    if (tried.has(at) || !matches(entry, wanted)) return false
    tried.add(at)
    if (owner.has(at) && !assign(owner.get(at), tried)) return false
    owner.set(at, wanted)
    return true
  })
  return stated.filter(wanted => !assign(wanted, new Set()))
}

/** The failed diagnostic fields of a case, of a result or of the error a refusal raises. */
export function diagnosticFields(expected, reported, matches) {
  const stated = (expected.diagnostics ?? []).map(item => typeof item === 'string' ? { code: item } : item)
  const fields = unreportedDiagnostics(reported, stated, matches).map(wanted => `diagnostic:${wanted.code}`)
  for (const code of expected.notReported ?? []) if (reported.some(entry => entry.code === code)) fields.push(`notReported:${code}`)
  if (expected.diagnosticsComplete && reported.length !== stated.length) fields.push('diagnosticsComplete')
  if (expected.diagnosticsOrdered && !stated.every((wanted, at) => reported[at] && matches(reported[at], wanted))) fields.push('diagnosticsOrdered')
  return fields
}
