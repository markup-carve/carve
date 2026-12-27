// The findings the Lint tab lists. A fix is only looked up when it is asked for:
// fixEdits parses the document again for each finding.
import { fix, fixEdits, fixableRules, lint } from '../../engine.js'
import { applyByteEdits, byteToUtf16, lineAndColumn, type ByteEdit } from './offsets.ts'

export type LintOptions = { headingIds: string }
export type LintDiagnostic = { code: string; severity: string; message: string; range: { startOffset: number; endOffset: number } }
export type Finding = { diagnostic: LintDiagnostic; from: number; to: number; line: number; column: number; fixable: boolean; fixableAlone: boolean }

// fixableRules leaves out fence-title-syntax, which only some fences have a fix for. The line of the
// fence is tried on its own, once per spelling, because fixEdits parses all it is given.
function fenceCheck(source: string): (at: number) => boolean {
  const known = new Map<string, boolean>()
  return (at) => {
    const end = source.indexOf('\n', at)
    const opener = source.slice(source.lastIndexOf('\n', at - 1) + 1, end < 0 ? undefined : end).trim()
    if (!known.has(opener)) {
      known.set(opener, (lint(opener) as LintDiagnostic[]).some((diagnostic) => diagnostic.code === 'fence-title-syntax' && findingEdits(opener, diagnostic).length > 0))
    }
    return known.get(opener)!
  }
}
// fixEdits takes no options and writes the heading ID of the default mode; fix() follows the option.
const isFixableAlone = (diagnostic: LintDiagnostic, options: LintOptions): boolean => diagnostic.code !== 'snippet-in-heading-id' || options.headingIds === 'keep-case'

export function lintFindings(source: string, options: LintOptions): Finding[] {
  const toUtf16 = byteToUtf16(source)
  const position = lineAndColumn(source)
  const fenceHasFix = fenceCheck(source)
  return (lint(source, options) as LintDiagnostic[]).map((diagnostic) => {
    const from = toUtf16(diagnostic.range.startOffset)
    const to = Math.max(from, toUtf16(diagnostic.range.endOffset))
    const { code } = diagnostic
    const fixable = code === 'fence-title-syntax' ? fenceHasFix(from) : (fixableRules as readonly string[]).includes(code)
    return { diagnostic, from, to, ...position(from), fixable, fixableAlone: fixable && isFixableAlone(diagnostic, options) }
  })
}

/** The source with one finding fixed, or null where its fix does not hold. */
export function fixOne(source: string, finding: Finding): string | null {
  const edits = findingEdits(source, finding.diagnostic)
  return edits.length ? applyByteEdits(source, edits).text : null
}

/** fix() applies what it can prove; the fixable findings it leaves get their own quick-fix edits. */
export function fixEvery(source: string, options: LintOptions): { text: string; remaining: number } {
  let text = fix(source, options).output as string
  const edits = lintFindings(text, options).filter((finding) => finding.fixableAlone).flatMap((finding) => findingEdits(text, finding.diagnostic))
  if (edits.length) text = applyByteEdits(text, edits).text
  return { text, remaining: lint(text, options).length }
}

function findingEdits(source: string, diagnostic: LintDiagnostic): ByteEdit[] {
  try { return fixEdits(source, diagnostic) ?? [] } catch { return [] }
}
