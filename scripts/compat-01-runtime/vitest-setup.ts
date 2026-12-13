import { appendFileSync } from 'node:fs'
import { beforeEach, expect, vi } from 'vitest'

const sourceOf = new WeakMap()
let calls = []
let recent = []
let assertion = 0
const OUTPUTS = new Set(['carveToHtml', 'carveToCarve', 'carveToMarkdown', 'carveToPlainText', 'carveToAnsi',
  'djotToCarve', 'markdownToCarve', 'htmlToCarve', 'renderHtml', 'renderCarve', 'renderMarkdown',
  'renderPlainText', 'renderAnsi', 'migrateDjot', 'migrateMarkdown', 'migrateHtml', 'carveToAstJson'])
const PROPAGATE = new Set(['parse', 'resolve', 'parseWithSourceLayout', 'parseWithProvenance'])

beforeEach(() => { calls = []; recent = []; assertion = 0 })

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
        const options = snapshotOptions(args[1])
        const call = { operation, input, inputKind, options, output,
          outputKind: output === null ? 'non-string' : 'string' }
        calls.push(call)
        recent.push(call)
        if (recent.length > 12) recent.shift()
      }
      return result
    }]
  }))
})

;globalThis.__compat01Expect =
  (file, line, matcher, actual) => {
    const test = expect.getState().currentTestName ?? ''
    const actualText = typeof actual === 'string' ? actual : null
    const event = { file, test, assertion: ++assertion, line, matcher, actual: actualText,
      actualKind: actual === null ? 'null' : Array.isArray(actual) ? 'array' : typeof actual,
      calls: calls.splice(0), recent: recent.slice() }
    appendFileSync(`${process.env.COMPAT01_CAPTURE}-${process.pid}.jsonl`, `${JSON.stringify(event)}\n`)
    return expect(actual)
  }
