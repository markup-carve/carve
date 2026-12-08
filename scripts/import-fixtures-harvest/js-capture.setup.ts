// Vitest setup file: wraps carve-js importDocument and appends one JSON line per call.
import { appendFileSync } from 'node:fs'
import { relative } from 'node:path'
import { expect, vi } from 'vitest'

vi.mock(process.env['HARVEST_JS_INDEX'] as string, async (importOriginal) => {
  const original = await importOriginal<Record<string, unknown>>()
  const inner = original['importDocument'] as (input: string, options: Record<string, unknown>) => unknown
  const record = (input: unknown, options: Record<string, unknown> | undefined, optionError: boolean) => {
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
  return {
    ...original,
    importDocument(input: string, options: Record<string, unknown>) {
      try {
        const result = inner(input, options)
        record(input, options, false)
        return result
      } catch (error) {
        record(input, options, String((error as Error)?.constructor?.name).endsWith('OptionError'))
        throw error
      }
    },
  }
})
