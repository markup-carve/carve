import { appendFileSync } from 'node:fs'
import { beforeEach, expect, vi } from 'vitest'

const sourceOf = new WeakMap()
const originOf = new WeakMap()
let calls = []
let recent = []
// Every call of the current test, for telling a literal expected value from a computed one.
let testCalls = []
let assertion = 0
let callIndex = 0
const OUTPUTS = new Set(['carveToHtml', 'carveToCarve', 'carveToMarkdown', 'carveToPlainText', 'carveToAnsi',
  'djotToCarve', 'markdownToCarve', 'htmlToCarve', 'renderHtml', 'renderCarve', 'renderMarkdown',
  'renderPlainText', 'renderAnsi', 'migrateDjot', 'migrateMarkdown', 'migrateHtml', 'carveToAstJson',
  'htmlToAst', 'lintCarve', 'carveToHtmlWithReport', 'renderHtmlWithReport',
  'carveToCarveWithReport', 'renderCarveWithReport', 'carveToMarkdownWithReport',
  'renderMarkdownWithReport', 'carveToPlainTextWithReport', 'renderPlainTextWithReport',
  'carveToAnsiWithReport', 'renderAnsiWithReport', 'selectIncludeRegion'])
const PROPAGATE = new Set(['parse', 'resolve', 'parseWithSourceLayout', 'parseWithProvenance'])

beforeEach(() => { calls = []; recent = []; testCalls = []; assertion = 0; callIndex = 0 })

function stableValue(value, seen = new WeakSet()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
  if (typeof value === 'number') return Number.isFinite(value) ? value : { $number: String(value) }
  if (typeof value === 'undefined') return { $undefined: true }
  if (typeof value === 'bigint') return { $bigint: String(value) }
  if (typeof value !== 'object' || seen.has(value)) return { $unreplayable: 'non-JSON value' }
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) {
    return { $unreplayable: 'non-plain object' }
  }
  seen.add(value)
  const keys = Array.isArray(value) ? Array.from({ length: value.length }, (_, index) => String(index)) :
    Object.keys(value).sort()
  const out = Array.isArray(value) ? [] : {}
  for (const key of keys) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    out[key] = descriptor && 'value' in descriptor ? stableValue(descriptor.value, seen) :
      { $unreplayable: 'accessor or missing element' }
  }
  seen.delete(value)
  return out
}

function rememberOrigin(value, call, path = [], seen = new WeakSet()) {
  if (value === null || typeof value !== 'object' || seen.has(value)) return
  seen.add(value)
  originOf.set(value, originOf.has(value) ? { ambiguous: true } : { index: call.index, path })
  for (const key of Object.keys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    if (descriptor && 'value' in descriptor) rememberOrigin(descriptor.value, call, [...path, key], seen)
  }
}

function copyOption(value, seen = new WeakSet()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'object' || seen.has(value)) throw new Error('non-JSON options')
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) {
    throw new Error('non-plain options')
  }
  seen.add(value)
  const out = Array.isArray(value) ? [] : {}
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== 'string') throw new Error('symbol option')
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    if (!descriptor || !('value' in descriptor)) throw new Error('accessor option')
    out[key] = copyOption(descriptor.value, seen)
  }
  seen.delete(value)
  return out
}

function snapshotOptions(value) {
  if (value === undefined) return null
  try { return copyOption(value) } catch { return { unreplayable: 'non-JSON options' } }
}

vi.mock('./src/index.js', async (importOriginal) => {
  const original = await importOriginal()
  return Object.fromEntries(Object.entries(original).map(([operation, value]) => {
    if (typeof value !== 'function' || (!OUTPUTS.has(operation) && !PROPAGATE.has(operation))) return [operation, value]
    return [operation, (...args) => {
      const result = value(...args)
      const first = args[0]
      const inputKind = typeof first === 'string' ? 'string' : 'tree'
      const input = typeof first === 'string' ? first : first !== null && typeof first === 'object' ? sourceOf.get(first) ?? null : null
      if (result !== null && typeof result === 'object' && input !== null) sourceOf.set(result, input)
      if (OUTPUTS.has(operation)) {
        const output = typeof result === 'string' ? result : result !== null && typeof result === 'object' &&
          'value' in result && typeof result.value === 'string' ? result.value : null
        const options = operation === 'selectIncludeRegion' ? null : snapshotOptions(args[1])
        const call = { index: ++callIndex, operation, input, inputKind, options, output,
          args: operation === 'selectIncludeRegion' ? args.slice(1).map((arg) => stableValue(arg)) : null,
          outputKind: output === null ? 'non-string' : 'string', result: stableValue(result) }
        rememberOrigin(result, call)
        calls.push(call)
        testCalls.push(call)
        recent.push(call)
        if (recent.length > 12) recent.shift()
      }
      return result
    }]
  }))
})

;globalThis.__compat01Expect =
  (file, line, matcher, transform, scalarPath, actual) => {
    const test = expect.getState().currentTestName ?? ''
    const actualText = typeof actual === 'string' ? actual : null
    const event = { file, test, assertion: ++assertion, line, matcher, transform, scalarPath, actual: actualText,
      value: stableValue(actual), sourceCall: actual !== null && typeof actual === 'object' ?
        originOf.get(actual) ?? null : null,
      actualKind: actual === null ? 'null' : Array.isArray(actual) ? 'array' : typeof actual,
      calls: calls.splice(0), recent: recent.slice() }
    appendFileSync(`${process.env.COMPAT01_CAPTURE}-${process.pid}.jsonl`, `${JSON.stringify(event)}\n`)
    return watchMatchers(expect(actual), event, '')
  }

// Records the argument each matcher received, and the public call that produced
// it when it equals one: an output of a call made inside the matcher argument,
// or the input or output of an earlier call other than the one that produced
// the asserted value. Such an assertion compares two engine results, not an
// engine result with a literal.
function watchMatchers(target, event, path) {
  return new Proxy(target, {
    get(object, property, receiver) {
      const value = Reflect.get(object, property, receiver)
      if (property === 'not') return watchMatchers(value, event, `${path}not.`)
      if (typeof value !== 'function' || typeof property !== 'string') return value
      return (...args) => {
        const expected = args[0]
        const own = typeof event.actual === 'string' ?
          testCalls.findLast((call) => call.index <= callIndex - calls.length && call.output === event.actual)?.index : null
        const source = typeof expected !== 'string' ? null : calls.find((call) => call.output === expected) ??
          testCalls.find((call) => call.output === expected && call.index !== own) ??
          testCalls.find((call) => call.input === expected) ?? null
        appendFileSync(`${process.env.COMPAT01_CAPTURE.replace(/capture$/, 'expected')}-${process.pid}.jsonl`,
          `${JSON.stringify({ file: event.file, test: event.test, assertion: event.assertion,
            matcher: `${path}${property}`, expected: stableValue(expected),
            expectedFrom: source ? { index: source.index, operation: source.operation, input: source.input,
              options: source.options } : null })}\n`)
        return value.apply(object, args)
      }
    },
  })
}
