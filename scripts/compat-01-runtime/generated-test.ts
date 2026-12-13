import { expect, it } from 'vitest'
import { decodeTree, format, formatWithDiagnostics, includeRegion, lint, parse, render, renderWithDiagnostics,
  treesEqual } from '__PUBLIC_PATH__/index.ts'
import { importDocument } from '__PUBLIC_PATH__/formats.ts'
import { toMarkdown, toPlainText, toAnsi } from '__PUBLIC_PATH__/export.ts'
import fixtures from './compat-01-recorder-fixtures.json'

function diagnosticView(value: readonly { code: string, message: string, range?: object }[]) {
  return value.map((entry) => ({ code: entry.code, message: entry.message, range: entry.range ?? null }))
}

type Step = { method: string, args?: readonly (string | { regex: string, flags: string })[] }
type RecordedCheck = { operation: string, route: string, input: string, options: object | null,
  args: readonly string[] | null, path: readonly string[] | null,
  pipeline: readonly { operation: string, options: object }[] | null,
  transform: readonly Step[] | null, expected: string | number | boolean | object }

function transformText(input: string, steps: readonly Step[]): string {
  let value: string | string[] = input
  for (const step of steps) {
    const args = (step.args ?? []).map((arg) => typeof arg === 'string' ? arg : new RegExp(arg.regex, arg.flags))
    if (step.method === 'trim' && typeof value === 'string') value = value.trim()
    else if (step.method === 'split' && typeof value === 'string') value = value.split(String(args[0]))
    else if (step.method === 'join' && Array.isArray(value)) value = value.join(String(args[0]))
    else if (step.method === 'replace' && typeof value === 'string') value = value.replace(args[0] as string | RegExp, String(args[1]))
    else if (step.method === 'replaceAll' && typeof value === 'string') value = value.replaceAll(args[0] as string | RegExp, String(args[1]))
    else if (step.method === 'mapTrim' && Array.isArray(value)) value = value.map((part) => part.trim())
    else if (step.method === 'filterBoolean' && Array.isArray(value)) value = value.filter(Boolean)
    else throw new Error(`unsupported string transform ${step.method}`)
  }
  if (typeof value !== 'string') throw new Error('string transform did not produce text')
  return value
}

function stringResult(operation: string, input: string, options: object): string {
  switch (operation) {
    case 'carveToHtml': case 'renderHtml':
    case 'carveToHtmlWithReport': case 'renderHtmlWithReport':
      return render(input, options as Parameters<typeof render>[1])
    case 'carveToCarve': case 'renderCarve':
    case 'carveToCarveWithReport': case 'renderCarveWithReport':
      return format(input, options as Parameters<typeof format>[1])
    case 'djotToCarve': case 'migrateDjot': return importDocument(input, { from: 'djot', ...options } as Parameters<typeof importDocument>[1]).source
    case 'markdownToCarve': case 'migrateMarkdown': return importDocument(input, { from: 'gfm', ...options } as Parameters<typeof importDocument>[1]).source
    case 'htmlToCarve': case 'migrateHtml': return importDocument(input, { from: 'html', ...options } as Parameters<typeof importDocument>[1]).source
    case 'carveToMarkdown': case 'renderMarkdown':
    case 'carveToMarkdownWithReport': case 'renderMarkdownWithReport':
      return toMarkdown(parse(input), options as Parameters<typeof toMarkdown>[1]).output
    case 'carveToPlainText': case 'renderPlainText':
    case 'carveToPlainTextWithReport': case 'renderPlainTextWithReport':
      return toPlainText(parse(input), options as Parameters<typeof toPlainText>[1]).output
    case 'carveToAnsi': case 'renderAnsi':
    case 'carveToAnsiWithReport': case 'renderAnsiWithReport':
      return toAnsi(parse(input), options as Parameters<typeof toAnsi>[1]).output
    default: throw new Error(`unreplayable ${operation}`)
  }
}

function check(row: (typeof fixtures)[number]) {
  for (const raw of row.checks) {
    const item = raw as RecordedCheck
    const options = item.options ?? {}
    const input = item.input
    let actual: string | number | boolean | object
    if (item.route === 'ast') {
      if (item.operation === 'carveToAstJson') actual = parse(input, options as Parameters<typeof parse>[1])
      else if (item.operation === 'htmlToAst') actual = importDocument(input, { from: 'html', ...options } as Parameters<typeof importDocument>[1]).tree
      else throw new Error(`unreplayable AST route ${item.operation}`)
    } else if (item.route === 'region') {
      if (!item.args) throw new Error('region arguments are absent')
      const args = item.args
      const selected = includeRegion(input, args[0]!, { code: args[1] === 'code' })
      const view = selected.ok ? { ok: true, start: selected.start, end: selected.end } : { ok: false }
      const projection = item.path?.length ? (view as Record<string, boolean | number>)[item.path[0]!] : view
      if (projection === undefined) throw new Error('region field is absent')
      actual = projection
    } else if (item.route === 'diagnostics') {
      if (item.operation === 'lintCarve') actual = lint(input, options as Parameters<typeof lint>[1])
      else if (item.operation === 'migrateDjot') actual = importDocument(input, { from: 'djot', ...options } as Parameters<typeof importDocument>[1]).diagnostics
      else if (item.operation === 'migrateMarkdown') actual = importDocument(input, { from: 'gfm', ...options } as Parameters<typeof importDocument>[1]).diagnostics
      else if (item.operation === 'migrateHtml') actual = importDocument(input, { from: 'html', ...options } as Parameters<typeof importDocument>[1]).diagnostics
      else if (item.operation === 'carveToHtmlWithReport' || item.operation === 'renderHtmlWithReport') actual = renderWithDiagnostics(input, options as Parameters<typeof render>[1]).diagnostics
      else if (item.operation === 'carveToCarveWithReport') actual = formatWithDiagnostics(input, options as Parameters<typeof formatWithDiagnostics>[1]).diagnostics
      else if (item.operation === 'renderCarveWithReport') throw new Error('0.1 tree input cannot be replayed as source')
      else if (item.operation.includes('Markdown')) actual = toMarkdown(parse(input), options as Parameters<typeof toMarkdown>[1]).diagnostics
      else if (item.operation.includes('PlainText')) actual = toPlainText(parse(input), options as Parameters<typeof toPlainText>[1]).diagnostics
      else if (item.operation.includes('Ansi')) actual = toAnsi(parse(input), options as Parameters<typeof toAnsi>[1]).diagnostics
      else throw new Error(`unreplayable diagnostic route ${item.operation}`)
      actual = diagnosticView(actual as { code: string, message: string, range?: object }[])
    } else {
      let value = input
      for (const stage of item.pipeline ?? [{ operation: item.operation, options }]) {
        value = stringResult(stage.operation, value, stage.options ?? {})
      }
      actual = value
    }
    if (item.route === 'ast') {
      expect(treesEqual(decodeTree(JSON.stringify(item.expected)), actual as ReturnType<typeof parse>)).toBe(true)
    } else {
      expect(item.transform ? transformText(actual as string, item.transform) : actual).toEqual(item.expected)
    }
  }
}

// Generated cases are appended below.
