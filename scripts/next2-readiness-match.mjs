// The case contract pins geometry per node: an omitted pos skips that node's pos and segments.
export const positionsAsExpected = (actual, expected) => {
  if (Array.isArray(actual)) return actual.map((child, index) => positionsAsExpected(child, expected?.[index]))
  if (actual && typeof actual === 'object') return Object.fromEntries(Object.entries(actual)
    .filter(([key]) => Object.hasOwn(expected ?? {}, 'pos') || !['pos', 'segments'].includes(key))
    .map(([key, child]) => [key, positionsAsExpected(child, expected?.[key])]))
  return actual
}
