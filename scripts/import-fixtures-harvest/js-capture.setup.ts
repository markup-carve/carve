// Vitest setup file: wraps carve-js importDocument (the import entry and the public HTML entry) and appends one
// JSON line per call.
import { appendFileSync } from 'node:fs'
import { relative } from 'node:path'
import { expect, vi } from 'vitest'

type Import = (input: string, options: Record<string, unknown>) => unknown

function record(input: unknown, options: Record<string, unknown> | undefined, optionError: boolean): void {
  if (typeof input !== 'string' || options === null || typeof options !== 'object') return
  const state = expect.getState()
  const { from, ...rest } = options
  const line = {
    engine: 'js',
    file: state.testPath ? relative(process.env['HARVEST_JS_ROOT'] as string, state.testPath) : null,
    test: state.currentTestName ?? null,
    from,
    input,
    options: rest,
    optionError,
  }
  try {
    appendFileSync(process.env['HARVEST_LOG'] as string, JSON.stringify(line) + '\n')
  } catch {
    // Options that do not serialize (functions, cycles) are plumbing tests, not cases.
  }
}

// Only the outermost call is a test call.
let depth = 0

function wrap(original: Record<string, unknown>): Record<string, unknown> {
  const inner = original['importDocument'] as Import
  return {
    ...original,
    importDocument(input: string, options: Record<string, unknown>) {
      const outer = depth === 0
      depth += 1
      try {
        const result = inner(input, options)
        if (outer) record(input, options, false)
        return result
      } catch (error) {
        if (outer) record(input, options, String((error as Error)?.constructor?.name).endsWith('OptionError'))
        throw error
      } finally {
        depth -= 1
      }
    },
  }
}

vi.mock(process.env['HARVEST_JS_INDEX'] as string, async importOriginal => wrap(await importOriginal()))
vi.mock(process.env['HARVEST_JS_PUBLIC'] as string, async importOriginal => wrap(await importOriginal()))
