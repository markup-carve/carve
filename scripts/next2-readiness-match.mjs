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
